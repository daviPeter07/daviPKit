---
description: Permissions. Every endpoint checks access in the backend, hiding a button is not security.
---

# Authorization

- Check permission in the backend on every endpoint, including reads, exports, reports and file downloads.
- Hiding a menu or a button only improves the screen. It never replaces the check in the backend.
- Deny by default. A new endpoint with no declared permission must not be reachable.
- Check permissions (`orders:cancel`), not role names (`if role == "admin"`). Roles are groups of permissions.
- Check access to the record too, not only to the screen: the user may edit orders, but is this order theirs to edit?
- Answer 401 when there is no valid session and 403 when permission is missing. For a record of another company, answer 404 so that you do not reveal that it exists.
- Take the user and the company from the session, never from the request body or the URL.
- A user must not be able to give themselves a permission they do not have, or remove the last administrator.

For each endpoint, test one user who may do it and one who may not.
