# Example of a module in FastAPI

`src/app/products/`, with the router included in `api` in `main.py`. Shows create, list and get. Adapt the names and the fields. Import the models in `migrations/env.py`, or Alembic does not see them.

`schemas.py`:

```python
from datetime import datetime
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from pydantic import Field, StringConstraints

from app.shared.schemas import ApiModel, PageQuery


class CreateProduct(ApiModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    price: Annotated[Decimal, Field(ge=0, max_digits=14, decimal_places=2)]


class ProductResponse(ApiModel):
    id: UUID
    name: str
    price: Decimal  # Pydantic writes Decimal as text
    created_at: datetime


class ListProducts(PageQuery):
    search: str = ""
```

`router.py`. When the rules grow, move them to a `service.py` that knows nothing about HTTP:

```python
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import func, select

from app.products.models import Product
from app.products.schemas import CreateProduct, ListProducts, ProductResponse
from app.shared.database import SessionDep
from app.shared.schemas import Page

router = APIRouter(prefix="/products", tags=["products"])


@router.post("", status_code=201, response_model=ProductResponse)
def create_product(body: CreateProduct, session: SessionDep) -> Product:
    product = Product(**body.model_dump())
    session.add(product)
    session.flush()
    session.refresh(product)
    return product


@router.get("", response_model=Page[ProductResponse])
def list_products(query: Annotated[ListProducts, Query()], session: SessionDep) -> object:
    where = Product.name.icontains(query.search, autoescape=True)
    items = session.scalars(
        select(Product)
        .where(where)
        .order_by(Product.name, Product.id)
        .offset((query.page - 1) * query.page_size)
        .limit(query.page_size)
    ).all()
    total = session.scalar(select(func.count()).select_from(Product).where(where))
    return {"items": items, "page": query.page, "page_size": query.page_size, "total": total}


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: UUID, session: SessionDep) -> Product:
    product = session.get(Product, product_id)
    if product is None:
        raise HTTPException(404, "Product not found")
    return product
```

## Duplicates

SQLAlchemy throws `IntegrityError` when a `UNIQUE` is broken. `begin_nested` keeps the transaction of the request usable:

```python
from sqlalchemy.exc import IntegrityError

try:
    with session.begin_nested():
        session.add(product)
except IntegrityError as error:
    raise HTTPException(409, "There is already a product with this name") from error
```

## Test

`tests/test_products.py`:

```python
from fastapi.testclient import TestClient


def test_reports_that_it_is_healthy(http: TestClient) -> None:
    assert http.get("/health").json() == {"status": "ok"}


def test_creates_a_product_and_finds_it_by_name(http: TestClient) -> None:
    created = http.post("/api/products", json={"name": " Coffee ", "price": "10.50"})
    assert created.status_code == 201
    body = http.get("/api/products", params={"search": "cof"}).json()
    assert (body["page"], body["pageSize"], body["total"]) == (1, 20, 1)
    assert body["items"][0]["name"] == "Coffee"
    assert body["items"][0]["price"] == "10.50"


def test_explains_which_field_is_invalid(http: TestClient) -> None:
    response = http.post("/api/products", json={"name": "", "price": "1"})
    assert response.status_code == 422
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["errors"][0]["field"] == "name"


def test_limits_the_page_size(http: TestClient) -> None:
    response = http.get("/api/products", params={"pageSize": 1000})
    assert response.status_code == 422
    assert response.json()["errors"][0]["field"] == "pageSize"


def test_answers_404_for_an_unknown_product(http: TestClient) -> None:
    assert http.get("/api/products/01890a5d-ac96-774b-bcce-b302099a8057").status_code == 404
```
