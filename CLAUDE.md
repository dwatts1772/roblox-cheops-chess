# CLAUDE.md

## Project
Kaitain Cheops Board — a 2-player multiplayer strategy board game for Roblox, inspired by Dune's "pyramid chess." Built with roblox-ts + Flamework.

## Tech Stack
- **roblox-ts** — TypeScript-to-Luau compiler
- **Flamework** — Game framework (`@Service`, `@Controller`, networking, DI)
- **Rojo** — File sync to Roblox Studio
- **Package manager**: npm

## Build Commands
- `npx rbxtsc` — compile TypeScript to Luau
- `npx rbxtsc -w` — watch mode (auto-recompile on changes)
- `rojo serve` — sync compiled output to Roblox Studio

## Project Structure
```
src/shared/          → ReplicatedStorage (types, constants, board logic, game logic, networking)
src/server/          → ServerScriptService (services: game, board, validation, matchmaking)
src/client/          → StarterPlayerScripts (controllers: game, board, input, UI)
out/                 → Compiled Luau output (do not edit directly)
```

## Authoritative Documents
- `docs/HOW_TO_PLAY.md` — Finalized game rules
- `docs/DEVELOPMENT_PHASES.md` — Implementation phases (Roblox)
- `docs/FEATURE_ROADMAP.md` — Full feature roadmap for public launch
- `docs/TODOs.md` — Task checklist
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

## Manual Testing
- Whenever changes require manual testing in Roblox Studio, write a test plan document to `docs/test-plans/` named after the GitHub issue (e.g., `docs/test-plans/issue-1-core-gameplay-fixes.md`).
- Each document should cover: setup steps, golden path tests, edge cases, and regression checks.
- Also output the test steps inline so they're visible in the conversation.

## Board Geometry
- 7x7 full grid = 49 cells, rendered rotated 45° as a diamond
- Apex at logical coordinate (3,3)
- White starts at bottom (high rows), Black at top (low rows)
