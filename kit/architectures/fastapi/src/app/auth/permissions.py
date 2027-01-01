from enum import StrEnum
from typing import Literal


class Role(StrEnum):
    """A new role also needs a migration, because the database checks the values."""

    ADMIN = "admin"
    OPERATOR = "operator"
    VIEWER = "viewer"


# Add the permissions of each new module here, and give them to the roles.
type Permission = Literal["products:read", "products:write"]

PERMISSIONS: dict[Role, list[Permission]] = {
    Role.ADMIN: ["products:read", "products:write"],
    Role.OPERATOR: ["products:read", "products:write"],
    Role.VIEWER: ["products:read"],
}
