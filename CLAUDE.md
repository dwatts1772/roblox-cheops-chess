# CLAUDE.md

## Project
Kaitain Cheops Board — a 2-player strategy game built in Godot 4.x (2D), inspired by Dune's "pyramid chess."

## Authoritative Documents
- `docs/HOW_TO_PLAY.md` — Finalized game rules
- `docs/DEVELOPMENT_PHASES.md` — Implementation plan (Phases 1-3 for prototype)
- `docs/RESEARCH.md` — Lore and research findings

## Workflow
- **GitHub Issues are the source of truth for task tracking.** Use `gh issue list` and `gh issue view` to check current work.
- When starting work on an issue, reference it by number.
- When work is complete, close the issue with `gh issue close <number>`.
- Do not create new issues without user approval.
- Commit messages should reference the issue number (e.g., "Implement board data structure (#2)").

## Branching
- **Use a git worktree (branch) for each issue.** Branch naming: `issue/<number>-<short-description>` (e.g., `issue/2-board-data-structure`).
- When work is complete, create a pull request that references the issue (e.g., "Closes #2" in the PR body).
- PRs should target `main`.

## Repository
- Remote: git@github.com:dwatts1772/cheops-chess.git
- Branch: main

## Environment Variables
Some environment variables are located in the `.env` file in this project including the GODOT Executable