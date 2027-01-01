"""
Creates a user from the terminal. It is how the first administrator is born:

    uv run create-user
    USER_PASSWORD=... uv run create-user --name Ana --email ana@example.com --role admin
"""

import os
import sys
from argparse import ArgumentParser
from getpass import getpass

from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.models import User
from app.auth.passwords import hash_password
from app.auth.schemas import NewUser
from app.shared.database import engine, is_duplicate
from app.shared.problems import message


def main() -> None:
    parser = ArgumentParser(description="Cria um usuário")
    for option in ("name", "email", "role"):
        parser.add_argument(f"--{option}")
    args = parser.parse_args()
    interactive = sys.stdin.isatty()

    def ask(question: str) -> str:
        return input(question) if interactive else ""

    try:
        data = NewUser.model_validate(
            {
                "name": args.name or ask("Nome: "),
                "email": args.email or ask("E-mail: "),
                "role": args.role or ask("Papel (admin, operator ou viewer) [admin]: ") or "admin",
                "password": os.environ.get("USER_PASSWORD")
                or (getpass("Senha: ") if interactive else ""),
            }
        )
    except ValidationError as error:
        lines = [f"  {item['loc'][0]}: {message(item)}" for item in error.errors()]
        sys.exit("\n".join(["Dados inválidos:", *lines]))

    user = User(
        name=data.name,
        email=data.email,
        role=data.role,
        password_hash=hash_password(data.password),
    )
    try:
        with Session(engine) as session, session.begin():
            session.add(user)
    except IntegrityError as error:
        if not is_duplicate(error):
            raise
        sys.exit(f"Já existe um usuário com o e-mail {data.email}.")
    print(f"Usuário {data.email} criado como {data.role}.")
