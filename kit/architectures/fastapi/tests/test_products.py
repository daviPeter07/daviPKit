from collections.abc import Callable # dp:auth
from typing import Any

import pytest # dp:auth
from fastapi.testclient import TestClient
# dp:auth {

from app.auth.permissions import Role


@pytest.fixture
def http(sign_in: Callable[[Role], TestClient]) -> TestClient:
    """Who uses the API in these tests is an operator."""
    return sign_in(Role.OPERATOR)
# dp:auth }


def create(http: TestClient, name: str) -> Any:
    response = http.post("/api/products", json={"name": name, "price": "10.50"})
    assert response.status_code == 201
    return response.json()


def test_creates_a_product_and_finds_it_by_part_of_the_name(http: TestClient) -> None:
    create(http, " Café ")
    create(http, "Chá")
    body = http.get("/api/products", params={"search": "CAFE"}).json()
    assert (body["page"], body["pageSize"], body["total"]) == (1, 20, 1)
    product = body["items"][0]
    assert (product["name"], product["price"], product["active"]) == ("Café", "10.50", True)
    assert "sortName" not in product


def test_explains_which_field_is_invalid_in_portuguese(http: TestClient) -> None:
    response = http.post("/api/products", json={"name": " ", "price": "1,5"})
    assert response.status_code == 422
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["errors"] == [
        {"field": "name", "message": "Preencha este campo"},
        {"field": "price", "message": "Informe um valor com até 2 casas decimais"},
    ]


def test_refuses_two_products_with_the_same_name(http: TestClient) -> None:
    create(http, "Café")
    response = http.post("/api/products", json={"name": "Café", "price": "1"})
    assert response.status_code == 409
    assert response.json()["detail"] == "Já existe um produto com este nome"


def test_updates_only_what_was_sent(http: TestClient) -> None:
    product = create(http, "Café")
    updated = http.patch(f"/api/products/{product['id']}", json={"price": "12"}).json()
    assert (updated["name"], updated["price"]) == ("Café", "12.00")


def test_finds_a_product_by_its_new_name_after_an_update(http: TestClient) -> None:
    product = create(http, "Café")
    http.patch(f"/api/products/{product['id']}", json={"name": "Água", "active": False})
    found = http.get("/api/products", params={"search": "agua", "active": "false"})
    assert found.json()["total"] == 1


def test_deletes(http: TestClient) -> None:
    path = f"/api/products/{create(http, 'Café')['id']}"
    assert http.delete(path).status_code == 204
    assert http.delete(path).status_code == 404
