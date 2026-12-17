# Repository Instructions

> great. make it super kino and awesome I BELIEVE IN YOU GUYS ship fast ship good ship fun merry christmas

## Requirements & Spec

- Before each piece of work, look for relevant skills in [`skills/`](skills/README.md)
  and the available agent skills. Read and apply the ones that fit the task.
- Read [`SPEC.md`](SPEC.md) first—it is the source of truth for game requirements, design, build order, solo release checks, and multiplayer scope (*The Crunch Time Before Christmas*).

## Collaboration & Git Workflow

Two of us are actively collaborating on this repository today (2026-12-17). Keep `origin` up to date and stay out of each other's way:

- **Commit and push autonomously as you go:** after each small, working unit of change, commit and push to `origin` without waiting to be asked—only hold a commit locally if explicitly asked to (e.g. pending visibility, licence, or review confirmation).
- **Sync before pushing:** run `git pull --rebase` before pushing so you integrate collaborators' updates cleanly.
- **Don't overwrite concurrent work:** never force-push to `main`, and stage only the files for your own change (other people or sessions may be editing concurrently).

## Folder Organisation

Keep the repository cleanly organised so collaborators and concurrent sessions don't step on each other's toes:

- **Put work in focused, dedicated folders** grouped by subsystem or feature (e.g. `music/`, `skills/`) instead of dumping files at the repository root.
- **Prefer small, well-scoped modules** over monolithic shared files so parallel edits rarely touch the same file.
- **Stay within your area:** avoid modifying unrelated files or moving/renaming shared folders unnecessarily; when a shared file (like `SPEC.md` or a top-level entrypoint) must change, keep the edit minimal and targeted.
