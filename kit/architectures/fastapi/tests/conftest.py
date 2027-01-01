import os
from collections.abc import Callable, Iterator # dp:auth
from uuid import uuid4 # dp:auth
# dp:no-auth| from collections.abc import Iterator

import pytest
from testcontainers.community.postgres import PostgresContainer

# A disposable database, never the development one. It starts before app is
# imported, because the app reads DATABASE_URL on import.
postgres = PostgresContainer("postgres:18-alpine", driver="psycopg")
postgres.start()
os.environ["DATABASE_URL"] = postgres.get_connection_url()
os.environ["DEVELOPMENT"] = "false"

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session # dp:auth

from app.auth.models import User # dp:auth
from app.auth.passwords import hash_password # dp:auth
from app.auth.permissions import Role # dp:auth
from app.main import app
from app.shared.database import Base, engine

# dp:auth {
PASSWORD = "correct horse battery"

# dp:auth }
command.upgrade(Config("alembic.ini"), "head")


def pytest_sessionfinish() -> None:
    engine.dispose()
    postgres.stop()


@pytest.fixture(autouse=True)
def clean_database() -> Iterator[None]:
    yield
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())


# dp:auth {
def client() -> TestClient:
    # https, or the client does not send back a cookie that is only for HTTPS.
    return TestClient(app, base_url="https://testserver", raise_server_exceptions=False)


@pytest.fixture
def http() -> TestClient:
    return client()


def create_user(role: Role) -> str:
    """Returns the e-mail."""
    email = f"{role}-{uuid4()}@example.com"
    with Session(engine) as session, session.begin():
        session.add(User(name=role, email=email, role=role, password_hash=hash_password(PASSWORD)))
    return email


@pytest.fixture
def sign_in() -> Callable[[Role], TestClient]:
    """An HTTP client with the session of a new user with this role."""

    def start(role: Role) -> TestClient:
        http = client()
        response = http.post(
            "/api/auth/login", json={"email": create_user(role), "password": PASSWORD}
        )
        assert response.status_code == 200
        return http

    return start
# dp:auth }
# dp:no-auth| @pytest.fixture
# dp:no-auth| def http() -> TestClient:
# dp:no-auth|     return TestClient(app, raise_server_exceptions=False)
