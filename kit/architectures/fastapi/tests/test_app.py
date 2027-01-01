from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient


def test_reports_that_it_is_healthy(http: TestClient) -> None:
    assert http.get("/health").json() == {"status": "ok"}


def test_answers_unknown_routes_as_a_problem(http: TestClient) -> None:
    response = http.get("/api/unknown")
    assert response.status_code == 404
    assert response.headers["content-type"] == "application/problem+json"


def test_does_not_publish_the_documentation_outside_development(http: TestClient) -> None:
    assert http.get("/docs").status_code == 404
    assert http.get("/openapi.json").status_code == 404


def test_the_migrations_create_what_the_models_describe() -> None:
    command.check(Config("alembic.ini"))  # raises when something is missing
