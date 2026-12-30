# ScrapInfo

Proyecto independiente de extracción de productos y consulta mediante una API. La documentación completa está en [docs/Documentacion_ScrapInfo.md](docs/Documentacion_ScrapInfo.md).

## Estructura del proyecto

- `src/main.py`: proceso de extracción.
- `src/functions/`: funciones de extracción y acceso a datos.
- `src/api/`: aplicación FastAPI.
- `src/atomic_update.py`: actualización transaccional usada por el notebook.
- `tests/`: pruebas automatizadas.
- `docs/`: documentación del proyecto.
- `data/`: configuración de categorías y meses.
- `execution_local/`: ejecución local mediante notebook.
- `requirements.txt`: dependencias de Python.

Los archivos de compatibilidad `main.py`, `atomic_update.py`, `api/main.py` y `functions/` mantienen las entradas e importaciones anteriores. WorkPanel sigue ejecutando el notebook desde `execution_local/`.

## Desarrollo

El flujo automatizado usa Python 3.14. En Windows, desde la raíz, puedes preparar y usar el entorno local así:

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest
```

Para levantar la API usa `.\.venv\Scripts\python.exe -m uvicorn api.main:app --reload`. La configuración de la base de datos, la API y el correo se describe en la documentación.

**Importante:** ejecutar `python main.py` o el flujo automatizado modifica la base de datos configurada: elimina los registros existentes antes de cargar los nuevos. No lo ejecutes contra datos que no deban reemplazarse.

## Aplicación de escritorio

La carpeta `desktop/` contiene una aplicación Windows independiente del repositorio web, construida con Tauri. Se abre maximizada, muestra los productos de la API pública `https://scrapinfo.onrender.com` y permite iniciar la misma extracción mediante `execution_local/main.ipynb` que utiliza WorkPanel. El selector de ordenación permite mostrar los productos de cada categoría por precio ascendente o descendente, o recuperar el orden original.

Requiere Node.js, pnpm, Rust y los requisitos de Tauri para Windows (incluido WebView2). Para desarrollarla o generar el instalador:

```powershell
cd desktop
pnpm install
pnpm tauri dev
# Para generar el ejecutable y los instaladores:
pnpm tauri build
```

Los instaladores se generan en `desktop/src-tauri/target/release/bundle/`. La aplicación necesita el proyecto ScrapInfo local con `execution_local/main.ipynb`, el entorno Python y sus dependencias y variables de entorno configurados; el instalador no los incluye. El notebook se ignora en Git y debe estar disponible en la carpeta indicada. Si no se detecta automáticamente el proyecto, introduce su ruta absoluta en la aplicación.

El botón solicita confirmación porque la extracción modifica la base de datos configurada y puede enviar correo. No ejecutes simultáneamente este proceso desde WorkPanel u otra instancia. La vista consulta la API pública: los cambios solo aparecerán en ella si esa API utiliza la misma base de datos.
