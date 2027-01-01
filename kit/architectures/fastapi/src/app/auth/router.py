from fastapi import APIRouter, Response

from app.auth import service
from app.auth.access import PUBLIC, SESSION_COOKIE, SIGNED_IN, CurrentUser, TokenDep
from app.auth.models import User
from app.auth.schemas import LoginRequest, Profile
from app.shared.database import SessionDep
from app.shared.settings import settings

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", dependencies=[PUBLIC], response_model=Profile)
def login(body: LoginRequest, response: Response, session: SessionDep) -> User:
    user, token = service.login(session, body.email, body.password)
    set_cookie(response, token, int(service.SESSION_DURATION.total_seconds()))
    return user


@router.post("/logout", dependencies=[PUBLIC], status_code=204)
def logout(response: Response, session: SessionDep, token: TokenDep = None) -> None:
    if token:
        service.logout(session, token)
    set_cookie(response, "", 0)


@router.get("/me", dependencies=[SIGNED_IN], response_model=Profile)
def me(user: CurrentUser) -> User:
    return user


def set_cookie(response: Response, value: str, max_age: int) -> None:
    # JavaScript cannot read it, other sites cannot send it with a form, and
    # outside development it only travels over HTTPS.
    response.set_cookie(
        SESSION_COOKIE,
        value,
        max_age=max_age,
        path="/",
        httponly=True,
        samesite="lax",
        secure=not settings.development,
    )
