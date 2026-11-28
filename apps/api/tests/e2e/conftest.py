import os
import socket
import subprocess
import sys
import tempfile
import time

import httpx
import pytest

from tests.support.db import run_migrations, truncate_all
from tests.support.paths import API_ROOT


@pytest.fixture(scope="session", autouse=True)
def apply_migrations():
    run_migrations()
    yield


@pytest.fixture(autouse=True)
async def clean_database():
    await truncate_all()
    yield


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


@pytest.fixture(scope="session")
def api_server():
    port = _free_port()
    log = tempfile.TemporaryFile(mode="w+", encoding="utf-8")
    process = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "src.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
            "--log-level",
            "warning",
        ],
        cwd=API_ROOT,
        env=os.environ.copy(),
        stdout=log,
        stderr=subprocess.STDOUT,
        text=True,
    )
    base_url = f"http://127.0.0.1:{port}"
    deadline = time.monotonic() + 25
    while time.monotonic() < deadline:
        if process.poll() is not None:
            log.seek(0)
            raise RuntimeError(f"uvicorn thoát sớm:\n{log.read()}")
        try:
            response = httpx.get(f"{base_url}/openapi.json", timeout=0.5)
        except httpx.HTTPError:
            time.sleep(0.1)
            continue
        if response.status_code == 200:
            break
        time.sleep(0.1)
    else:
        process.terminate()
        log.seek(0)
        raise RuntimeError(f"uvicorn không sẵn sàng:\n{log.read()}")

    yield base_url

    process.terminate()
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait(timeout=10)
    log.close()


@pytest.fixture
async def e2e_client(api_server):
    async with httpx.AsyncClient(base_url=api_server, timeout=10) as client:
        yield client
