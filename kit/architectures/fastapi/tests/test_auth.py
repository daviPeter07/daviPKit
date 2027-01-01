from collections.abc import Callable

import pytest
from conftest import PASSWORD, create_user
from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.auth.access import PUBLIC, check_routes
from app.auth.permissions import Role
from app.shared.database import engine


def execute(sql: str) -> None:
    with engine.begin() as connection:
        connection.execute(text(sql))


def login(http: TestClient, email: str, password: str = PASSWORD) -> int:
    return http.post("/api/auth/login", json={"email": email, "password": password}).status_code


def test_does_not_start_with_a_route_that_forgot_to_say_who_may_use_it() -> None:
    app, api, orders = FastAPI(), APIRouter(prefix="/api"), APIRouter(prefix="/orders")
    orders.get("/open", dependencies=[PUBLIC])(lambda: "hello")
    orders.get("/forgotten")(lambda: "secret")
    api.include_router(orders)
    app.include_router(api)
    with pytest.raises(RuntimeError, match="them: GET /api/orders/forgotten$"):
        check_routes(app)


def test_lets_a_viewer_read_and_not_change(sign_in: Callable[[Role], TestClient]) -> None:
    viewer = sign_in(Role.VIEWER)
    assert viewer.get("/api/products").status_code == 200
    assert viewer.post("/api/products", json={"name": "Café", "price": "1"}).status_code == 403


def test_ends_the_session_of_a_user_who_is_deactivated(http: TestClient) -> None:
    email = create_user(Role.ADMIN)
    assert login(http, email) == 200
    assert http.get("/api/auth/me").json()["email"] == email
    execute("UPDATE users SET active = false")
    assert http.get("/api/auth/me").status_code == 401
    assert login(http, email) == 401


def test_refuses_an_expired_session(sign_in: Callable[[Role], TestClient]) -> None:
    admin = sign_in(Role.ADMIN)
    execute("UPDATE sessions SET expires_at = now() - interval '1 second'")
    assert admin.get("/api/auth/me").status_code == 401


def test_does_not_keep_the_token_or_the_password_in_the_database(http: TestClient) -> None:
    login(http, create_user(Role.ADMIN))
    with engine.begin() as connection:
        token_hash, password_hash = connection.execute(
            text("SELECT token_hash, password_hash FROM sessions JOIN users ON id = user_id")
        ).one()
    assert http.cookies["session"] not in token_hash
    assert password_hash.startswith("$argon2id$")
    assert "argon2" not in http.get("/api/auth/me").text


def test_only_sends_the_cookie_over_https_unless_it_is_development(http: TestClient) -> None:
    response = http.post(
        "/api/auth/login", json={"email": create_user(Role.ADMIN), "password": PASSWORD}
    )
    assert "; Secure" in response.headers["set-cookie"]
    assert "; HttpOnly" in response.headers["set-cookie"]


def test_allows_a_new_attempt_after_the_wait_and_a_login_clears_the_count(http: TestClient) -> None:
    email = create_user(Role.ADMIN)
    assert [login(http, email, "wrong") for _ in range(5)] == [401] * 5
    assert login(http, email) == 429
    execute("UPDATE login_attempts SET expires_at = now() - interval '1 second'")
    assert login(http, email) == 200
    assert [login(http, email, "wrong") for _ in range(5)] == [401] * 5
