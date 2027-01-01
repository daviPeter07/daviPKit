from collections.abc import Sequence
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.products.models import Product
from app.products.schemas import CreateProduct, ListProducts, UpdateProduct
from app.shared.database import is_duplicate
from app.shared.text import normalize


def find_products(session: Session, query: ListProducts) -> tuple[Sequence[Product], int]:
    """The products of the page, and how many there are in all pages."""
    # autoescape: who searches for % or _ wants the character.
    where = [Product.sort_name.contains(normalize(query.search.strip()), autoescape=True)]
    if query.active is not None:
        where.append(Product.active.is_(query.active))
    products = session.scalars(
        select(Product)
        .where(*where)
        .order_by(Product.sort_name, Product.id)
        .offset((query.page - 1) * query.page_size)
        .limit(query.page_size)
    ).all()
    total = session.scalar(select(func.count()).select_from(Product).where(*where))
    return products, total or 0


def get_product(session: Session, product_id: UUID) -> Product:
    product = session.get(Product, product_id)
    if product is None:
        raise not_found()
    return product


def create_product(session: Session, data: CreateProduct) -> Product:
    active = data.active is not False
    return save(session, Product(name=data.name, price=Decimal(data.price), active=active))


def update_product(session: Session, product_id: UUID, changes: UpdateProduct) -> Product:
    product = get_product(session, product_id)
    if changes.name is not None:
        product.name = changes.name
    if changes.price is not None:
        product.price = Decimal(changes.price)
    if changes.active is not None:
        product.active = changes.active
    return save(session, product)


def remove_product(session: Session, product_id: UUID) -> None:
    removed = session.execute(delete(Product).where(Product.id == product_id).returning(Product.id))
    if removed.first() is None:
        raise not_found()


def save(session: Session, product: Product) -> Product:
    # The database decides what is a duplicate: checking first and saving later
    # fails when two requests arrive together. The flush brings the error here.
    session.add(product)
    try:
        session.flush()
    except IntegrityError as error:
        if not is_duplicate(error):
            raise
        raise HTTPException(409, "Já existe um produto com este nome") from error
    session.refresh(product)
    return product


def not_found() -> HTTPException:
    return HTTPException(404, "Produto não encontrado")
