from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

# Argon2id with the parameters that OWASP recommends: 19 MiB, 2 iterations, 1 thread.
_hasher = PasswordHasher(time_cost=2, memory_cost=19 * 1024, parallelism=1)
_nobody = _hasher.hash("no user has this password")


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def check_password(password_hash: str | None, password: str) -> bool:
    """Takes the same time whether the user exists or not, so that the time does not tell."""
    try:
        _hasher.verify(password_hash or _nobody, password)
    except VerifyMismatchError:
        return False
    return password_hash is not None
