import re
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, Field, StringConstraints

from app.auth.permissions import Role
from app.shared.schemas import ApiModel


def check_email(email: str) -> str:
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ValueError("Informe um e-mail válido")
    return email


Email = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_lower=True, min_length=1, max_length=254),
    AfterValidator(check_email),
]


class LoginRequest(ApiModel):
    email: Email
    # repr=False, so that it never goes to a log.
    password: Annotated[str, Field(min_length=1, max_length=128, repr=False)]


class NewUser(ApiModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    email: Email
    role: Role
    password: Annotated[str, Field(min_length=12, max_length=128, repr=False)]


class Profile(ApiModel):
    """What the client may know about the user."""

    id: UUID
    name: str
    email: str
    role: Role
    permissions: list[str]
