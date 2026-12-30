---
description: Keep solutions simple. Add an abstraction, dependency or option only for a need that exists now.
---

# Simplicity first

- Write the simplest code that solves the problem in front of you. Do not build for a requirement nobody asked for.
- Prefer a little duplication to the wrong abstraction. Extract on the third use, when the shape is clear.
- Do not add an interface with a single implementation, a wrapper that only forwards calls, or a setting nobody will change.
- Before you add a dependency, check whether the platform, the standard library or something already installed does the job.
- Change only what the task needs. Report unrelated problems instead of fixing them in the same change.
- Remove code that your change made unused. Do not leave it commented out.
- Comment on why, when the reason is not visible in the code. Do not comment on what the code does.

If a solution is hard to explain in two sentences, look for a simpler one before you write it.
