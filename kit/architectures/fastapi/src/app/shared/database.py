from collections.abc import Iterator
from datetime import datetime
from typing import Annotated, ClassVar

from fastapi import Depends
from psycopg.errors import UniqueViolation
from sqlalchemy import DateTime, MetaData, create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Session

from app.shared.settings import settings

engine = create_engine(
    str(settings.database_url),
    pool_pre_ping=True,
    connect_args={"options": "-c timezone=utc"},
)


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


def is_duplicate(error: IntegrityError) -> bool:
    """Whether the database refused it because of a UNIQUE, and not for another reason."""
    return isinstance(error.orig, UniqueViolation)
