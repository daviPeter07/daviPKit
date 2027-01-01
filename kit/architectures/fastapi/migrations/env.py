import logging

from alembic import context

# Alembic only sees the models that are imported here.
from app.auth import models as auth  # noqa: F401 # dp:auth
from app.products import models as products  # noqa: F401
from app.shared.database import Base, engine

logging.basicConfig(format="%(message)s")
logging.getLogger("alembic").setLevel(logging.INFO)

with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
