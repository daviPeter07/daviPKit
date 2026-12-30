---
description: Commit messages. English, Conventional Commits, one change per commit.
---

# Commits

- Write commit messages in English, using Conventional Commits: `type(scope): summary`.
- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `perf`, `build`, `ci`, `chore`.
- The scope is the module, such as `feat(orders): add partial refund`.
- Write the summary in the imperative, in lower case, with no final period and at most 72 characters.
- Use the body to explain why, when the summary is not enough.
- One commit holds one logical change, and the project builds at every commit.
- Mark a breaking change with `!` and explain it in a `BREAKING CHANGE:` footer.
- The author is the person who owns the work. Do not add AI tools as author or co-author.
- Never commit secrets, `.env` files or generated output.
