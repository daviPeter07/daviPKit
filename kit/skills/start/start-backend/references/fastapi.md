# FastAPI

## Create

```sh
uv init --app --name api apps/api
cd apps/api
uv add "fastapi[standard]" pydantic-settings
uv add --dev pytest httpx ruff mypy
```

Delete `main.py`. The code goes in `src/app`, with an `__init__.py` in each folder: `src/app/main.py`, `src/app/shared/` and one folder per domain. Add to `pyproject.toml`:

```toml
[tool.uv]
package = true

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.hatch.build.targets.wheel]
packages = ["src/app"]

[tool.pytest.ini_options]
testpaths = ["tests"]

[tool.ruff]
line-length = 100

[tool.ruff.lint]
extend-select = ["I", "B", "UP", "SIM"]

[tool.mypy]
strict = true
files = ["src"]
mypy_path = "src"
```

## Files

`src/app/shared/settings.py`. A missing variable stops the app with its name:

```python
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    log_level: str = "INFO"


settings = Settings()
```

`src/app/shared/problems.py`:

```python
import logging
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

logger = logging.getLogger(__name__)


def problem(status: int, detail: str, **extra: object) -> JSONResponse:
    return JSONResponse(
        {"title": HTTPStatus(status).phrase, "status": status, "detail": detail, **extra},
        status_code=status,
        media_type="application/problem+json",
    )


def add_problem_handlers(app: FastAPI) -> None:
    """Every error leaves the API as application/problem+json (RFC 9457)."""

    @app.exception_handler(HTTPException)
    def http_error(_: Request, error: HTTPException) -> JSONResponse:
        return problem(error.status_code, str(error.detail))

    @app.exception_handler(RequestValidationError)
    def invalid(_: Request, error: RequestValidationError) -> JSONResponse:
        # loc starts with where the value came from (body, query, path).
        errors = [
            {"field": ".".join(str(part) for part in item["loc"][1:]), "message": item["msg"]}
            for item in error.errors()
        ]
        return problem(422, "Invalid data", errors=errors)

    @app.exception_handler(Exception)
    def unexpected(_: Request, error: Exception) -> JSONResponse:
        logger.error("Unexpected error", exc_info=error)
        return problem(500, "Unexpected error")
```

`src/app/shared/schemas.py`:

```python
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    """camelCase in JSON, snake_case in Python."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class PageQuery(ApiModel):
    page: Annotated[int, Query(ge=1)] = 1
    page_size: Annotated[int, Query(ge=1, le=100)] = 20


class Page[T](ApiModel):
    items: list[T]
    page: int
    page_size: int
    total: int
```

`src/app/main.py`:

```python
import logging

from fastapi import APIRouter, FastAPI

from app.shared.problems import add_problem_handlers
from app.shared.settings import settings

logging.basicConfig(level=settings.log_level)

app = FastAPI(title="API")
add_problem_handlers(app)

api = APIRouter(prefix="/api")  # include the router of each domain here
app.include_router(api)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
```

## Rules of the framework

- Write routes with `def`, which FastAPI runs in threads. Use `async def` only when everything inside is async: one blocking call there stops the whole server.
- Every route declares its `response_model` or return type.
- Pydantic already writes `Decimal` as text and keeps the decimal places.

## Test

```python
from fastapi.testclient import TestClient

from app.main import app

http = TestClient(app, raise_server_exceptions=False)


def test_reports_that_it_is_healthy() -> None:
    assert http.get("/health").json() == {"status": "ok"}


def test_answers_unknown_routes_as_a_problem() -> None:
    response = http.get("/api/unknown")
    assert response.status_code == 404
    assert response.headers["content-type"] == "application/problem+json"
```

## Check

```sh
uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run pytest
uv run fastapi dev src/app/main.py --port 3001   # http://localhost:3001/health
```
