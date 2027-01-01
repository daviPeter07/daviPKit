from fastapi import APIRouter, FastAPI
from sqlalchemy import text

from app.auth.access import PUBLIC, check_routes # dp:auth
from app.auth.router import router as auth # dp:auth
from app.products.router import router as products
from app.shared.database import SessionDep
from app.shared.problems import add_problem_handlers
from app.shared.settings import settings

# The documentation, in /docs, is only for development.
app = FastAPI(title="__NAME__", openapi_url="/openapi.json" if settings.development else None)
add_problem_handlers(app)

api = APIRouter(prefix="/api")
api.include_router(auth) # dp:auth
api.include_router(products)
app.include_router(api)


@app.get("/health", dependencies=[PUBLIC]) # dp:auth
# dp:no-auth| @app.get("/health")
def health(session: SessionDep) -> dict[str, str]:
    session.execute(text("SELECT 1"))
    return {"status": "ok"}
# dp:auth {


check_routes(app)
# dp:auth }
