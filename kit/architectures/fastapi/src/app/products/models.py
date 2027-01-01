from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import CheckConstraint, Index, Numeric, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.shared.database import Base
from app.shared.text import normalize


class Product(Base):
    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("price >= 0", name="price"),
        Index("ix_products_sort_name_id", "sort_name", "id"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=text("uuidv7()"))
    name: Mapped[str] = mapped_column(String(120), unique=True)
    sort_name: Mapped[str] = mapped_column(String(240))
    price: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())

    @validates("name")
    def _update_sort_name(self, _: str, name: str) -> str:
        self.sort_name = normalize(name)
        return name
