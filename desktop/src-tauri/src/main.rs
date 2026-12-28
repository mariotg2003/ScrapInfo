#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::{Path, PathBuf};

#[cfg(target_os = "windows")]
static RUNNING: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

#[cfg(target_os = "windows")]
struct RunGuard;

#[cfg(target_os = "windows")]
impl Drop for RunGuard {
    fn drop(&mut self) {
        RUNNING.store(false, std::sync::atomic::Ordering::Release);
    }
}

fn is_scrapinfo_root(path: &Path) -> bool {
    path.join("execution_local").join("main.ipynb").is_file()
}

#[tauri::command]
fn project_path() -> Option<String> {
    let executable = std::env::current_exe().ok();
    let current = std::env::current_dir().ok();
    let manifest = Path::new(env!("CARGO_MANIFEST_DIR"));
    executable
        .iter()
        .chain(current.iter())
        .map(PathBuf::as_path)
        .chain(std::iter::once(manifest))
        .flat_map(Path::ancestors)
        .find(|path| is_scrapinfo_root(path))
        .map(|path| path.to_string_lossy().into_owned())
}

#[tauri::command]
async fn run_scrapinfo(path: String) -> Result<(), String> {
    let root = PathBuf::from(path);
    if !root.is_absolute() || !root.is_dir() {
        return Err("La ruta debe ser una carpeta existente y absoluta.".into());
    }

    #[cfg(target_os = "windows")]
    {
        let command = scrapinfo_command(&root)?;
        if RUNNING.swap(true, std::sync::atomic::Ordering::AcqRel) {
            return Err("ScrapInfo ya está en ejecución.".into());
        }
        let guard = RunGuard;
        tauri::async_runtime::spawn_blocking(move || {
            let _guard = guard;
            wait_for_scrapinfo(command)
        })
        .await
        .map_err(|error| format!("No se pudo supervisar ScrapInfo: {error}"))?
    }
    #[cfg(not(target_os = "windows"))]
    {
        Err("La ejecución de ScrapInfo requiere Windows.".into())
    }
}

#[cfg(target_os = "windows")]
fn scrapinfo_command(root: &Path) -> Result<std::process::Command, String> {
    use std::os::windows::process::CommandExt;

    let notebook_dir = root.join("execution_local");
    let notebook = notebook_dir.join("main.ipynb");
    if !notebook.is_file() {
        return Err(format!(
            "No se encontró el notebook: {}",
            notebook.display()
        ));
    }
    let venv_python = root.join(".venv").join("Scripts").join("python.exe");
    let python = if venv_python.is_file() {
        venv_python
    } else {
        PathBuf::from("python.exe")
    };
    let mut command = std::process::Command::new(python);
    command
        .args([
            "-u",
            "-m",
            "IPython",
            "--colors=NoColor",
            "-c",
            "%run main.ipynb",
        ])
        .env("PYTHONIOENCODING", "utf-8")
        .current_dir(notebook_dir)
        .creation_flags(0x08000000);
    Ok(command)
}

#[cfg(target_os = "windows")]
fn wait_for_scrapinfo(mut command: std::process::Command) -> Result<(), String> {
    let output = command
        .output()
        .map_err(|error| format!("No se pudo iniciar ScrapInfo: {error}"))?;
    if output.status.success() {
        return Ok(());
    }
    let detail = format!(
        "{}\n{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
    let detail = detail.trim();
    if detail.is_empty() {
        Err(format!("ScrapInfo terminó con error: {}.", output.status))
    } else {
        let tail: String = detail
            .chars()
            .rev()
            .take(3000)
            .collect::<Vec<_>>()
            .into_iter()
            .rev()
            .collect();
        Err(format!("ScrapInfo terminó con error:\n{tail}"))
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![project_path, run_scrapinfo])
        .run(tauri::generate_context!())
        .expect("No se pudo iniciar ScrapInfo");
}

#[cfg(all(test, target_os = "windows"))]
mod tests {
    use super::*;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    #[test]
    fn launcher_uses_the_notebook_directory() {
        let unique = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let root =
            std::env::temp_dir().join(format!("scrapinfo-desktop-{}-{unique}", std::process::id()));
        let notebook_dir = root.join("execution_local");
        fs::create_dir_all(&notebook_dir).unwrap();
        assert!(!is_scrapinfo_root(&root));
        assert!(scrapinfo_command(&root).is_err());
        let notebook = notebook_dir.join("main.ipynb");
        fs::write(&notebook, "{}").unwrap();

        assert!(is_scrapinfo_root(&root));
        let command = scrapinfo_command(&root).unwrap();
        assert_eq!(command.get_current_dir(), Some(notebook_dir.as_path()));
        assert!(command.get_args().any(|arg| arg == "%run main.ipynb"));

        fs::remove_file(notebook).unwrap();
        fs::remove_dir(notebook_dir).unwrap();
        fs::remove_dir(root).unwrap();
    }

    #[test]
    fn launcher_reports_a_failed_process() {
        let mut command = std::process::Command::new("cmd.exe");
        command.args(["/C", "exit", "7"]);
        assert!(wait_for_scrapinfo(command).unwrap_err().contains("error"));
    }
}
