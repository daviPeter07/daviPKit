---
description: Where code goes. Organize by business domain first, by technical layer second.
---

# Organize by domain

- Group code by business domain (`orders`, `customers`, `billing`), not by layer (`controllers`, `services`). Everything a feature needs lives in its module.
- Start with a modular monolith. Split a service out only when there is a concrete reason, such as separate scaling or a separate team, and write that reason down.
- A module exposes a small public interface. Other modules use that interface and never import its internals or read its tables.
- Code moves to a shared folder when a second module needs it, not before. Shared code must not know about any domain.
- No circular dependencies between modules. If two modules need each other, the boundary is wrong: merge them or extract what they share.
- Name things with the words the business uses. One concept has one name in code, database, API and screens.

Before you create a file, look at how the nearest module does it and follow that.
