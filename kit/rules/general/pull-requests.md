---
description: Size and content of pull requests. Small, focused and complete.
---

# Small pull requests

- One pull request delivers one thing, complete from the database to the screen when the feature needs it.
- Keep refactors, formatting and dependency updates in their own pull requests.
- Finish and merge one pull request before you start the next. Do not stack work that depends on an open review.
- If the change grows past what a person can review in one sitting, split it by behavior, not by layer.
- The description says what changes for the user, why, and how it was tested. Add a screenshot when the interface changes.
- List what you left out on purpose, so the reviewer does not have to guess.
- Do not open a pull request with failing tests, debug output or unfinished code.
