# Cheops Chess — TODOs

## IMPORTANT

See docs/FEATURE_ROADMAP.md for details

## Phase 1: Core Gameplay Fixes

- [ ] **1a. Stack Split UI** — Add popup ("Move All" / "Split One") when tapping a guard stack. Wire "Split One" to `MoveType.SplitMove`. Files: `input-controller.ts`, `ui-controller.ts`
- [ ] **1b. Queen vs Stack Comment Cleanup** — Clean up contradictory comments at `board-service.ts:45-81`. Logic is correct, comments are not.
- [ ] **1c. Per-Move Timer** — Server-side countdown (30/45/60s or none). Sync to client via network event. Auto-forfeit on expiry. Files: `game-service.ts`, `network.ts`, `types.ts`, `ui-controller.ts`

## Phase 2: Server Architecture Migration

- [ ] **2a. Multi-Place Setup** — Create Lobby (Place 1) and Game (Place 2) in Roblox Experience
- [ ] **2b. Cross-Server Matchmaking** — Replace FIFO array with `MemoryStoreService` sorted maps. Two queues: Timed / Casual. `TeleportService:ReserveServer()` for match instances. `MessagingService` for cross-server coordination.
- [ ] **2c. Private Matches** — Invite code generation via `MemoryStoreService` (TTL 5-10 min). Host picks timer settings. Code entry UI.
- [ ] **2d. Reconnection** — 30-60s timeout on disconnect. Persist game state in reserved server. Auto-forfeit + rating loss if timeout expires.
- [ ] **2e. Refactor PlayerPlatformService** — Remove fixed platform positions. Dynamic board/player setup on reserved server start.
- [ ] **2f. Post-Game Flow** — "Rematch" (swap colors, same server) and "Return to Lobby" (teleport back). 10s timeout if only one picks rematch.

## Phase 3: Competitive Infrastructure

- [ ] **3a. Player Data Persistence** — `DataStoreService` for ELO (start 1000), W/L/D, Cheops Victory count, games played. Load on join, save on game end + auto-save.
- [ ] **3b. ELO Rating** — Standard ELO (K=32 new, K=16 established). Timed = rated, Casual = unrated. Disconnect forfeit = loss. Files: new `elo.ts`, `game-service.ts`
- [ ] **3c. Leaderboard** — `OrderedDataStore` top 100 by ELO. Physical display in lobby (SurfaceGui). Update after rated games.
- [ ] **3d. Skill-Based Matchmaking** — Timed queue: prefer ±200 ELO, widen to ±400 after 15s, any after 30s.

## Phase 4: Lobby & Onboarding

- [ ] **4a. Physical Lobby** — Dune-themed (Arrakeen palace). Objects: Ranked terminal, Casual terminal, Private match terminal, Leaderboard wall, Rules terminal, Tutorial start.
- [ ] **4b. In-Game Rule Cards** — "?" button in HUD opens scrollable panel. Piece movement diagrams, stack rules, drop mechanic, win conditions. Doesn't pause the game.
- [ ] **4c. Interactive Tutorial** — 10-step guided solo experience: board intro → King → Queen → Guard → Drop → Stack → Split → Capture → Check → Cheops Victory. Pre-scripted board states.

## Phase 5: Mobile Support

- [ ] **5a. Adaptive UI** — All ScreenGui uses `UDim2` scale values. Test at common phone resolutions.
- [ ] **5b. Touch Input** — Larger touch targets, proximity-based cell selection, 44x44pt minimum for buttons. Pinch-to-zoom consideration.
- [ ] **5c. Mobile Camera** — Fixed/adjustable angle, landscape recommended, verify both orientations.

## Phase 6: Audiovisual Polish

- [ ] **6a. Custom Piece Models** — Blender → MeshParts. King (pyramid), Queen (large disc), Guard (small disc). White/Black material variants. Replace cylinders in `board-controller.ts:createPiecePart()`.
- [ ] **6b. Sound Effects** — Move (stone slide), capture (impact), stack (stacking), check (sting), Cheops Victory (fanfare), checkmate, timer tick (<10s), UI clicks.
- [ ] **6c. Ambient Music** — Lobby: desert winds + percussion. In-game: tension music escalating. Victory/defeat stingers.
- [ ] **6d. Visual Effects** — Capture particles (dust burst), apex glow enhancement, check pulse (red on King), Cheops Victory celebration (golden particles + camera), legal move pulse.

## Phase 7: Security & Polish

- [ ] **7a. Rate Limiting** — `submitMove` max 1/s, `requestLegalMoves` max 2/s, `requestMatch` max 1/5s.
- [ ] **7b. Input Validation** — Verify all network payload types/shapes against exploiters.
- [ ] **7c. Edge Cases** — Both players disconnect, server shutdown mid-game, player leaves during queue.

## Post-Launch

- [ ] Cosmetic Shop (Robux) — Piece skins, board themes, player titles. Earn + purchase paths.
- [ ] Spectator Mode — Watch ongoing matches from lobby. Read-only board view.
- [ ] AI Opponent — Single-player mode, multiple difficulty levels.
- [ ] Match History / Replay — Record and replay past games.
- [ ] Achievements — Milestones (first Cheops Victory, 10-win streak, etc.)
