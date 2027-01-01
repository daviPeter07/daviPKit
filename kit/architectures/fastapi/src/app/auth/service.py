from datetime import timedelta
from hashlib import sha256
from math import ceil
from secrets import token_urlsafe

from fastapi import HTTPException
from sqlalchemy import delete, func, or_, select, text
from sqlalchemy.orm import Session

from app.auth.models import LoginAttempt, User, UserSession
from app.auth.passwords import check_password
from app.shared.database import engine

SESSION_DURATION = timedelta(days=7)
MAX_ATTEMPTS = 5
ATTEMPTS_MINUTES = 15


def login(session: Session, email: str, password: str) -> tuple[User, str]:
    """The user and the token of the session, which only the browser keeps."""
    count_attempt(email)
    user = session.scalar(select(User).where(User.email == email))
    matches = check_password(user.password_hash if user else None, password)
    # One message for every case, so that it does not tell which e-mails exist.
    if user is None or not matches or not user.active:
        raise HTTPException(401, "E-mail ou senha incorretos")

    token = token_urlsafe(32)
    session.execute(
        delete(LoginAttempt).where(
            or_(LoginAttempt.email == email, LoginAttempt.expires_at < func.now())
        )
    )
    session.execute(delete(UserSession).where(UserSession.expires_at < func.now()))
    session.add(
        UserSession(
            token_hash=hash_token(token),
            user_id=user.id,
            expires_at=func.now() + SESSION_DURATION,
        )
    )
    return user, token


def logout(session: Session, token: str) -> None:
    session.execute(delete(UserSession).where(UserSession.token_hash == hash_token(token)))


def find_user(session: Session, token: str) -> User | None:
    return session.scalar(
        select(User)
        .join(UserSession, UserSession.user_id == User.id)
        .where(
            UserSession.token_hash == hash_token(token),
            UserSession.expires_at > func.now(),
            User.active,
        )
    )


def hash_token(token: str) -> str:
    return sha256(token.encode()).hexdigest()


def count_attempt(email: str) -> None:
    """
    Counts before the password is checked, in a transaction of its own, because
    the one of the request is undone when the login fails. It is one statement,
    so that many requests at the same time do not get extra attempts. By e-mail
    and not by IP, because behind the web server every user has the same IP.
    """
    with engine.begin() as connection:
        count, seconds = connection.execute(
            text("""
                INSERT INTO login_attempts AS a (email, count, expires_at)
                VALUES (:email, 1, now() + make_interval(mins => :minutes))
                ON CONFLICT (email) DO UPDATE SET
                    count = CASE WHEN a.expires_at < now() THEN 1 ELSE a.count + 1 END,
                    expires_at = CASE WHEN a.expires_at < now()
                        THEN excluded.expires_at ELSE a.expires_at END
                RETURNING count, ceil(extract(epoch FROM expires_at - now()))::int
            """),
            {"email": email, "minutes": ATTEMPTS_MINUTES},
        ).one()
    if count > MAX_ATTEMPTS:
        minutes = ceil(seconds / 60)
        unit = "minuto" if minutes == 1 else "minutos"
        raise HTTPException(
            429,
            f"Muitas tentativas. Espere {minutes} {unit} e tente de novo",
            {"Retry-After": str(seconds)},
        )
