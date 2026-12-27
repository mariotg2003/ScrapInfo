import importlib
import json
import runpy
import sys
from pathlib import Path
from types import ModuleType

import supabase
from fastapi.testclient import TestClient

from atomic_update import replace_products as legacy_replace_products
from functions.read_params import get_info as legacy_get_info
from src.atomic_update import replace_products
from src.functions.read_params import get_info


ROOT = Path(__file__).resolve().parents[1]


def test_legacy_main_delegates_to_source_without_running_scraping(monkeypatch):
    calls = []
    monkeypatch.setattr(runpy, "run_module", lambda name, **kwargs: calls.append((name, kwargs)))

    runpy.run_path(str(ROOT / "main.py"), run_name="__main__")

    assert calls == [("src.main", {"run_name": "__main__"})]


def test_legacy_imports_still_resolve(monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)
    (tmp_path / "data").mkdir()
    (tmp_path / "data" / "sample.json").write_text(json.dumps({"value": 1}), encoding="utf-8")

    assert legacy_replace_products is replace_products
    assert legacy_get_info("sample") == get_info("sample") == {"value": 1}


def test_legacy_api_entrypoint_exports_source_app(monkeypatch):
    module = ModuleType("src.api.main")
    module.app = object()
    monkeypatch.setitem(sys.modules, "src.api.main", module)

    legacy = runpy.run_path(str(ROOT / "api" / "main.py"))

    assert legacy["app"] is module.app


def test_legacy_api_entrypoint_serves_requests_without_database(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example.invalid")
    monkeypatch.setenv("SUPABASE_KEY", "test-key")
    monkeypatch.setattr(supabase, "create_client", lambda *_args: object())

    app = importlib.import_module("api.main").app
    with TestClient(app) as client:
        response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {"message": "Welcome to ScrapInfo API"}
