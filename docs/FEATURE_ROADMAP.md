# Cheops Chess — Feature Roadmap

## Context

Cheops Chess (Kaitain Board) is a 2-player multiplayer Roblox board game inspired by Dune's pyramid chess. The core game engine is functionally complete: all piece movement, combat, stacking, check/checkmate detection, both win conditions (Cheops Victory + standard checkmate), basic matchmaking, and networking are implemented. The game renders a 7x7 diamond board with colored cylinders for pieces, has a working HUD, and supports click-to-move input.

**The goal is to ship this as a public Roblox game** — discoverable by strangers, playable on desktop and mobile, with competitive infrastructure, onboarding for new players, and Dune-themed presentation.

### What's currently broken or missing

- Stack split UI — server supports `MoveType.SplitMove` but client always moves the full stack (`input-controller.ts:104` has `// TODO`)
- No move timer — losing players can stall indefinitely
- No rating/progression system
- No tutorial or in-game rules — strangers can't learn the game
- No reconnection handling — disconnects immediately end the game
- No private matches
- Server architecture is same-server (fixed platforms) — needs migration to reserved servers for scaling
- Visuals are placeholder cylinders, no sound at all
- No mobile optimization

### Key Design Decisions

| Decision | Choice |
|---|---|
| Ship target | Public Roblox game |
| Onboarding | Interactive tutorial + in-game rule cards |
| Platform | Desktop + mobile |
| Stack split UI | Popup choice ("Move All" / "Split One") |
| Lobby | Physical Dune-themed space |
| Retention (launch) | ELO rating + leaderboard |
| Retention (post-launch) | Cosmetic shop (Robux) + earn-through-play paths |
| Timer | Optional per-move timer, two queues (Timed / Casual) |
| Visuals/audio | Themed launch — custom 3D models, ambient music, SFX |
| Disconnection | 30-60s reconnect timeout, then auto-forfeit with rating loss |
| Private matches | Invite codes via MemoryStoreService |
| Rematch | Both players see "Rematch" / "New Game" — rematch swaps colors |
| Server architecture | Reserved servers (Roblox standard for competitive 1v1) |
| Spectators | Post-launch |
| AI opponent | Post-launch |

---

## Phase 1: Core Gameplay Fixes

**Goal:** Make the game mechanically complete — every rule in HOW_TO_PLAY.md is playable.

### 1a. Stack Split UI
- When player taps a guard stack (2-3 guards), show a popup with two buttons: **"Move All"** / **"Split One"**
- "Move All" highlights legal moves for the full stack (existing behavior)
- "Split One" highlights legal moves for a single guard splitting off, then submits a `MoveType.SplitMove` action
- Must work on mobile (large touch-friendly buttons)
- **Files:** `src/client/controllers/input-controller.ts` (add popup trigger at line 104), `src/client/controllers/ui-controller.ts` (add popup UI)
- Server-side `SplitMove` handling already exists in `board-service.ts:moveStack()` and `game-service.ts`

### 1b. Queen vs Stack Comment Cleanup
- The code at `board-service.ts:45-81` is actually correct (queen removes one guard, stays put if guards remain)
- Clean up the contradictory comments — replace with a single clear comment referencing the rule
- No logic changes needed

### 1c. Per-Move Timer System
- Server tracks a per-move countdown (configurable: 30s, 45s, 60s, or none)
- Server fires a network event to sync timer to clients
- Client displays countdown in HUD
- If timer expires, server auto-forfeits that player's turn (they lose the game)
- Timer setting is determined by queue type (Timed queue = timer, Casual queue = no timer)
- **Files:** `src/server/services/game-service.ts` (add timer logic), `src/shared/network.ts` (add timer sync event), `src/shared/types.ts` (add timer to session config), `src/client/controllers/ui-controller.ts` (display timer)

---

## Phase 2: Server Architecture Migration

**Goal:** Migrate from same-server to reserved server architecture (the Roblox standard for competitive 1v1 games).

### 2a. Multi-Place Experience Setup
- Create two Places in the Roblox Experience:
  - **Place 1 (Lobby):** Physical Dune-themed lobby where players spawn, queue, and see leaderboards
  - **Place 2 (Game):** The board game itself — spawned as a reserved server per match
- Configure in Roblox Studio (Game Settings → Places)

### 2b. Cross-Server Matchmaking
- Replace current `MatchmakingService` (simple FIFO array) with `MemoryStoreService` sorted maps
- Two queues: "Timed" and "Casual" — each a separate sorted map
- When 2 players are matched: `TeleportService:ReserveServer()` → teleport both to the reserved game server
- Use `MessagingService` for cross-server coordination (notify non-host servers to teleport their player)
- **Files:** Replace `src/server/services/matchmaking-service.ts` entirely. Split into lobby-side and game-side services.

### 2c. Private Match System (Invite Codes)
- Player creates a private room → server generates a short alphanumeric code
- Code stored in `MemoryStoreService` with a TTL (5-10 minutes)
- Friend enters code → matched with the host → both teleported to reserved server
- Host picks settings: timer on/off, timer duration
- **Files:** New lobby service for room management, UI for code entry/display

### 2d. Reconnection System
- When a player disconnects in a game server, start a 30-60 second countdown
- Game state persists in the reserved server
- If the player reconnects (via `TeleportService` with the reserved server access code stored in `MemoryStoreService`), resume the game
- If timeout expires: disconnected player forfeits, opponent wins, rating adjusted
- **Files:** `src/server/services/game-service.ts` (add disconnect handling with timeout instead of instant forfeit)

### 2e. Refactor PlayerPlatformService
- Remove fixed world-position platforms (`WHITE_PLATFORM_POS`, `BLACK_PLATFORM_POS` in constants)
- Game server dynamically creates the board and player positions on reserved server start
- Players spawn at their respective sides when teleported in
- **Files:** `src/server/services/player-platform-service.ts`, `src/shared/constants.ts`

### 2f. Post-Game Flow
- After game ends: show result screen with "Rematch" and "Return to Lobby" buttons
- **Rematch:** If both players click Rematch, start a new game in the same reserved server with swapped colors
- **Return to Lobby:** Teleport player back to the lobby Place
- If only one player picks Rematch, wait 10 seconds then return both to lobby
- **Files:** `src/client/controllers/game-controller.ts`, `src/server/services/game-service.ts`

---

## Phase 3: Competitive Infrastructure

**Goal:** Give players a reason to keep playing — visible skill rating and leaderboard.

### 3a. Player Data Persistence
- Use `DataStoreService` to persist per-player data:
  - ELO rating (start at 1000)
  - Wins / Losses / Draws
  - Cheops Victory count (prestigious wins tracked separately)
  - Games played
- Load on join, save on game end and periodic auto-save
- **Files:** New `src/server/services/player-data-service.ts`

### 3b. ELO Rating System
- Standard ELO calculation (K-factor 32 for new players, 16 for established)
- Rating updated at end of each rated game (Timed queue = rated, Casual = unrated)
- Disconnection forfeit counts as a loss for rating
- **Files:** New `src/shared/game/elo.ts` (pure calculation), `src/server/services/game-service.ts` (apply after game end)

### 3c. Leaderboard
- `OrderedDataStore` for top 100 players by ELO
- Display in the lobby on a physical leaderboard object (billboard GUI or surface GUI)
- Update after each rated game
- **Files:** New lobby-side leaderboard service, lobby 3D object

### 3d. Matchmaking by Skill
- In the Timed queue, prefer matching players within a rating range (e.g., ±200 ELO)
- Widen the range over time if no match found (after 15s → ±400, after 30s → any)
- **Files:** Modify the `MemoryStoreService` matchmaking to include rating in the queue entry

---

## Phase 4: Lobby & Onboarding

**Goal:** Give players a place to exist, and teach strangers how to play.

### 4a. Physical Lobby Space
- Dune-themed environment (Arrakeen palace aesthetic)
- Key objects:
  - **Queue terminals:** Two physical objects — "Ranked Match" (timed) and "Casual Match"
  - **Private match terminal:** Enter/create invite codes
  - **Leaderboard wall:** Top 100 display
  - **Rules terminal:** Interactive rule cards (see 4b)
  - **Tutorial start:** Object that launches the tutorial
- Players spawn here, walk around, interact with objects to queue
- **Files:** Lobby Place in Roblox Studio (3D environment), lobby-side controller scripts

### 4b. In-Game Rule Cards
- Accessible during matches via a button in the HUD (e.g., "?" icon)
- Opens a scrollable panel with short, visual rule summaries:
  - Piece movement diagrams (King, Queen, Guard)
  - Stack rules (max 3, how to split)
  - Drop mechanic (what it costs, where you can drop)
  - Win conditions (Cheops Victory explained visually, checkmate)
  - Check rules
- Closeable, doesn't pause the game (opponent's timer keeps running)
- **Files:** `src/client/controllers/ui-controller.ts` (new panel), image assets for diagrams

### 4c. Interactive Tutorial
- Scripted single-player experience (no opponent needed — pre-scripted board states)
- Steps:
  1. "This is the board" — highlight the diamond shape and apex
  2. "Move your King" — select King, see highlights, move it
  3. "Your Queen slides" — demonstrate Queen movement
  4. "Guards move forward" — move a Guard, show forward-only restriction
  5. "Drop a Guard from your bowl" — demonstrate the drop mechanic
  6. "Stack your Guards" — stack two guards, explain the limit
  7. "Split a stack" — demonstrate the split popup
  8. "Capture!" — set up a capture scenario
  9. "Check and Checkmate" — demonstrate check
  10. "The Cheops Victory" — demonstrate the dual win condition (the big reveal)
- Each step has a text prompt, highlights the relevant cells/pieces, and waits for the player to perform the action
- Runs in a reserved server (solo) or as a client-side simulation
- **Files:** New tutorial controller, tutorial step definitions, pre-built board states

---

## Phase 5: Mobile Support

**Goal:** Make the game fully playable on phones.

### 5a. Adaptive UI Scaling
- All ScreenGui elements use `UDim2` scale values, not fixed pixel offsets
- Test at common phone resolutions (iPhone SE through iPhone 15 Pro Max)
- HUD elements resize and reposition for portrait-ish aspect ratios
- **Files:** All UI creation in `ui-controller.ts`

### 5b. Touch-Friendly Input
- Larger cell click targets (or use proximity-based selection: tap near a cell, select the closest one)
- "Tap to select → tap to confirm" pattern (already the flow, but verify cell size is sufficient on mobile)
- Stack split popup buttons must be large enough for thumb taps (minimum 44x44 points)
- Consider pinch-to-zoom on the board

### 5c. Mobile Camera
- Fixed top-down or adjustable angle camera for mobile
- No camera rotation needed (board is static, player views are fixed)
- Verify camera works in both orientations (landscape recommended)

---

## Phase 6: Audiovisual Polish

**Goal:** Dune-themed atmosphere — this is what makes the game memorable, not just functional.

### 6a. Custom 3D Piece Models
- **King:** Pyramid/triangular token (the Cheops shape)
- **Queen:** Large round token (flat disc or sphere)
- **Guard:** Small round token (smaller disc)
- Each piece needs White and Black material variants
- Models created in Blender, imported as MeshParts
- Stack visualization: guards physically stacked with slight offsets (current logic handles Y-offset already)
- **Files:** Replace cylinder creation in `board-controller.ts:createPiecePart()` with MeshPart instantiation

### 6b. Sound Effects
- Move piece (stone sliding on stone)
- Capture (impact + piece removal)
- Stack formation (stacking sound)
- Check warning (dramatic sting)
- Cheops Victory (triumphant fanfare)
- Checkmate (decisive sound)
- Timer warning (ticking when <10 seconds)
- UI clicks (button press sounds)
- **Files:** Sound assets, `board-controller.ts` (play on events), `ui-controller.ts` (button sounds)

### 6c. Ambient Music
- Dune-inspired ambient soundtrack for lobby (desert winds, distant percussion)
- In-game: subtle tension music, escalating as the game progresses
- Victory/defeat stingers
- **Files:** Music assets, lobby audio script, game audio controller

### 6d. Visual Effects
- Particle effects for captures (dust burst)
- Glow effect on apex cell (already has neon material — enhance with particles)
- Check indicator (red pulse on threatened King)
- Cheops Victory celebration (golden particles, dramatic camera)
- Legal move highlights enhanced (subtle pulse animation)
- **Files:** `board-controller.ts` (add particle emitters to events)

---

## Phase 7: Security & Polish

### 7a. Rate Limiting
- Throttle `submitMove` calls (max 1 per second per player)
- Throttle `requestLegalMoves` / `requestLegalDrops` (max 2 per second)
- Throttle `requestMatch` (max 1 per 5 seconds)
- **Files:** `src/server/services/game-service.ts`, `src/server/services/matchmaking-service.ts`

### 7b. Input Validation Hardening
- Verify all network event payloads have expected types/shapes (guard against exploiters sending malformed data)
- The server-authoritative architecture is already correct — this is defense-in-depth

### 7c. Edge Cases
- Handle both players disconnecting simultaneously
- Handle server shutdown during an active game (save state, offer resume?)
- Handle player leaving during matchmaking queue

---

## Post-Launch Features

These are explicitly deferred — not in the launch scope:

1. **Cosmetic Shop (Robux)** — Piece skins, board themes, player titles. Both earn-through-play and Robux-purchase paths.
2. **Spectator Mode** — Watch ongoing matches from the lobby. Read-only board view.
3. **AI Opponent** — Single-player mode against a computer opponent. Multiple difficulty levels.
4. **Match History / Replay** — Record and replay past games.
5. **Achievements** — Track milestones (first Cheops Victory, 10-win streak, etc.)

---

## Verification Plan

### After each phase, verify:
- **Phase 1:** Start a match, select a guard stack, see the split popup, successfully split and move one guard. Verify timer counts down and auto-forfeits.
- **Phase 2:** Queue from the lobby, get teleported to a reserved server, play a full game, rematch or return to lobby. Test private match codes. Test disconnection → reconnection within timeout.
- **Phase 3:** Play rated games, verify ELO changes, check leaderboard updates. Verify casual games don't affect rating.
- **Phase 4:** Fresh player launches the game, completes the tutorial, can reference rule cards during a match.
- **Phase 5:** Play a full game on a phone emulator or real device. Verify all taps register correctly on small screens.
- **Phase 6:** Listen for all sound effects during gameplay. Verify piece models render correctly at all stack sizes. Check ambient music loops without cuts.
- **Phase 7:** Attempt rapid-fire network events, verify rate limiting. Send malformed payloads, verify rejection.

### End-to-end golden path:
1. New player joins → spawns in Dune-themed lobby
2. Taps tutorial terminal → completes interactive tutorial
3. Approaches "Ranked Match" terminal → enters Timed queue
4. Matched with opponent → teleported to reserved game server
5. Plays full game using all mechanics (moves, drops, stacks, splits, captures)
6. Timer runs, check occurs, game ends via Cheops Victory or checkmate
7. Result screen shows ELO change → player picks Rematch or Return to Lobby
8. Back in lobby → leaderboard reflects updated rating
