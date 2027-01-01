import re
from datetime import datetime
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, StrictBool, StringConstraints

from app.shared.schemas import ApiModel, PageQuery


def check_price(price: str) -> str:
    if not re.fullmatch(r"[0-9]{1,12}(\.[0-9]{1,2})?", price):
        raise ValueError("Informe um valor com até 2 casas decimais")
    return price


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
# Money is text, not number: many clients read a JSON number as floating point.
Price = Annotated[str, AfterValidator(check_price)]


class CreateProduct(ApiModel):
    name: Name
    price: Price
    active: StrictBool | None = None


class UpdateProduct(ApiModel):
    """What is null or absent does not change."""

    name: Name | None = None
    price: Price | None = None
    active: StrictBool | None = None


class ListProducts(PageQuery):
    search: str = ""
    active: bool | None = None


class ProductResponse(ApiModel):
    id: UUID
    name: str
    price: Decimal  # Pydantic writes Decimal as text
    active: bool
    created_at: datetime
    updated_at: datetime
