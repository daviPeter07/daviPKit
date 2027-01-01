from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.auth.access import allow # dp:auth
from app.products import service
from app.products.models import Product
from app.products.schemas import CreateProduct, ListProducts, ProductResponse, UpdateProduct
from app.shared.database import SessionDep
from app.shared.schemas import Page

router = APIRouter(prefix="/products", tags=["products"])


@router.get("", dependencies=[allow("products:read")], response_model=Page[ProductResponse]) # dp:auth
# dp:no-auth| @router.get("", response_model=Page[ProductResponse])
def list_products(query: Annotated[ListProducts, Query()], session: SessionDep) -> object:
    items, total = service.find_products(session, query)
    return {"items": items, "page": query.page, "page_size": query.page_size, "total": total}


@router.get("/{id}", dependencies=[allow("products:read")], response_model=ProductResponse) # dp:auth
# dp:no-auth| @router.get("/{id}", response_model=ProductResponse)
def get_product(id: UUID, session: SessionDep) -> Product:
    return service.get_product(session, id)


# dp:auth {
@router.post(
    "", dependencies=[allow("products:write")], response_model=ProductResponse, status_code=201
)
# dp:auth }
# dp:no-auth| @router.post("", response_model=ProductResponse, status_code=201)
def create_product(body: CreateProduct, session: SessionDep) -> Product:
    return service.create_product(session, body)


@router.patch("/{id}", dependencies=[allow("products:write")], response_model=ProductResponse) # dp:auth
# dp:no-auth| @router.patch("/{id}", response_model=ProductResponse)
def update_product(id: UUID, body: UpdateProduct, session: SessionDep) -> Product:
    return service.update_product(session, id, body)


@router.delete("/{id}", dependencies=[allow("products:write")], status_code=204) # dp:auth
# dp:no-auth| @router.delete("/{id}", status_code=204)
def remove_product(id: UUID, session: SessionDep) -> None:
    service.remove_product(session, id)
