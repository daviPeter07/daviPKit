# FastAPI with SQLAlchemy and Alembic

```sh
uv add sqlalchemy alembic "psycopg[binary]"
uv add --dev "testcontainers[postgres]"
uv run alembic init migrations
```

`.env` and `.env.example`. The `+psycopg` is required, or SQLAlchemy looks for the old driver:

```
DATABASE_URL=postgresql+psycopg://app:app@localhost:5432/app
```

In `Settings`, with `from pydantic import PostgresDsn`:

```python
    database_url: PostgresDsn

settings = Settings()  # type: ignore[call-arg]  # values come from the environment
```

`src/app/shared/database.py`:

```python
from collections.abc import Iterator
from datetime import datetime
from typing import Annotated, ClassVar

from fastapi import Depends
from sqlalchemy import DateTime, MetaData, create_engine
from sqlalchemy.orm import DeclarativeBase, Session

from app.shared.settings import settings

engine = create_engine(str(settings.database_url), pool_pre_ping=True)


class Base(DeclarativeBase):
    type_annotation_map: ClassVar = {datetime: DateTime(timezone=True)}
    # Named constraints, so that Alembic can change them later.
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(column_0_label)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )


def get_session() -> Iterator[Session]:
    """One transaction per request: commits at the end, rolls back on error."""
    with Session(engine) as session, session.begin():
        yield session


# scope="function" commits before the response is sent.
SessionDep = Annotated[Session, Depends(get_session, scope="function")]
```

## Model

```python
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import Index, Numeric, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.shared.database import Base


class Product(Base):
    __tablename__ = "products"
    __table_args__ = (Index("ix_products_name_id", "name", "id"),)

    # uuidv7() needs PostgreSQL 18.
    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=text("uuidv7()"))
    name: Mapped[str] = mapped_column(String(120))
    price: Mapped[Decimal] = mapped_column(Numeric(14, 2))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())
```

## Alembic

In `alembic.ini`, delete the `sqlalchemy.url` line. In `migrations/env.py`, import the models of **every** module, because Alembic only sees what was imported, and replace `target_metadata = None`:

```python
from app.products import models as products  # noqa: F401
from app.shared.database import Base
from app.shared.settings import settings

target_metadata = Base.metadata
config.set_main_option("sqlalchemy.url", str(settings.database_url).replace("%", "%%"))
```

```sh
uv run alembic revision --autogenerate -m "create products"
uv run alembic upgrade head
uv run alembic check   # the models and the database are equal
```

Alembic does not notice every change, such as a renamed column, which it sees as one deleted and one created. Read the file before you apply it.

## Tests

`tests/conftest.py`:

```python
import os
from collections.abc import Iterator

import pytest
from testcontainers.community.postgres import PostgresContainer

# A disposable database, never the development one. It starts before app is
# imported, because the app reads DATABASE_URL on import.
postgres = PostgresContainer("postgres:18-alpine", driver="psycopg")
postgres.start()
os.environ["DATABASE_URL"] = postgres.get_connection_url()

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.main import app
from app.shared.database import Base, engine

command.upgrade(Config("alembic.ini"), "head")


def pytest_sessionfinish() -> None:
    engine.dispose()
    postgres.stop()


@pytest.fixture
def http() -> Iterator[TestClient]:
    with TestClient(app, raise_server_exceptions=False) as client:
        yield client
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())
```
