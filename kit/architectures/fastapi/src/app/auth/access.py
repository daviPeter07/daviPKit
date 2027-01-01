"""Who may use each route. Every route says it, or the API does not start."""

from typing import Annotated, Any

from fastapi import Cookie, Depends, FastAPI, HTTPException
from fastapi.dependencies.models import Dependant
from fastapi.routing import APIRoute, iter_route_contexts

from app.auth import service
from app.auth.models import User
from app.auth.permissions import Permission
from app.shared.database import SessionDep

SESSION_COOKIE = "session"

TokenDep = Annotated[str | None, Cookie(alias=SESSION_COOKIE)]


def get_current_user(session: SessionDep, token: TokenDep = None) -> User:
    user = service.find_user(session, token) if token else None
    if user is None:
        raise HTTPException(401, "Entre para continuar")
    return user


# The user of the request: `def list_orders(user: CurrentUser)`.
CurrentUser = Annotated[User, Depends(get_current_user)]


class Access:
    def __init__(self, permission: Permission | None = None) -> None:
        self.permission = permission

    def __call__(self, user: CurrentUser) -> None:
        if self.permission and self.permission not in user.permissions:
            raise HTTPException(403, "Você não tem permissão para fazer isso")


def anyone() -> None:
    pass


def allow(permission: Permission) -> Any:
    """Only who has the permission: `dependencies=[allow("products:read")]`."""
    return Depends(Access(permission))


SIGNED_IN = Depends(Access())
PUBLIC = Depends(anyone)


def check_routes(app: FastAPI) -> None:
    """A route that forgot to say who may use it would be open to everyone."""

    def says(dependant: Dependant) -> bool:
        return any(
            dependency.call is anyone or isinstance(dependency.call, Access)
            for dependency in dependant.dependencies
        )

    forgotten = [
        f"{' '.join(sorted(route.methods or []))} {route.path}"
        # Not app.routes, which does not show what is inside the included routers.
        for route in iter_route_contexts(app.routes)
        if isinstance(route.original_route, APIRoute) and not says(route.dependant)
    ]
    if forgotten:
        raise RuntimeError(f"Routes that do not say who may use them: {', '.join(forgotten)}")
