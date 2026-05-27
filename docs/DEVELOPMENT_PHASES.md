# Cheops Chess — Development Phases (Playable Prototype)

## Scope

This document covers Phases 1-3: enough to produce a **playable multiplayer prototype** with complete rules enforcement and basic UI. Polish, AI, save/load, and audio are deferred to future phases. See `docs/FEATURE_ROADMAP.md` for the full launch plan.

**Target Platform:** Roblox (roblox-ts + Flamework)

---

## Phase 1: Core Data Layer

Build the board state, piece logic, and game state management. No visuals yet — pure data and logic.

### 1.1 — Project Setup
- Create Roblox Experience with roblox-ts and Flamework
- Configure `tsconfig.json` and Rojo project file
- Create folder structure:
  ```
  src/shared/       → ReplicatedStorage (types, constants, board logic, game logic)
  src/server/       → ServerScriptService (services)
  src/client/       → StarterPlayerScripts (controllers)
  ```
- Set up Flamework services and controllers with dependency injection

### 1.2 — Board Data Structure
- Implement board utilities in `src/shared/board/` with 7x7 diamond grid
- Define valid spaces using a Map keyed by `"col,row"` strings
- Map the diamond shape: determine which (col, row) coordinates are valid cells
- Mark the apex position at `{col: 3, row: 3}` (center)
- Define player starting zones (back two rows per side) for drop validation
- Define promotion zones (opponent's back edge row)
- Implement neighbor lookup: for any cell, return up to 8 adjacent valid cells
- Implement path checking: for a given direction, return all cells in a line until blocked or off-board

### 1.3 — Piece Data Model
- Create piece types in `src/shared/types.ts`:
  - `PieceKind` enum (King, Queen, Guard)
  - `PlayerColor` enum (White, Black)
  - `PieceData` interface with id, kind, owner
- King: generate 1-space moves in all 8 directions, cannot enter stacked enemy spaces (2+)
- Queen: generate sliding moves along all 8 directions, stopped by any piece in path
- Guard:
  - Generate 3 forward moves (straight + 2 diagonals) based on player direction
  - Capture only on forward-diagonals
  - Cannot move backward

### 1.4 — Stack System
- Extend board data to support multiple Guards on a single space
- Implement stack representation (array of PieceData per cell, max size 3)
- Implement stack movement: whole stack or split-one-off
- Implement stack combat resolution:
  - Single vs single: attacker takes space
  - Single vs stack: attacker destroyed, stack loses 1
  - Stack vs single: stack takes space intact
  - Stack vs equal stack: both destroyed
  - Larger vs smaller: larger wins, loses defenders-count Guards
- Implement Queen vs stack: removes 1 Guard per capture
- Implement King restriction: cannot attack stack of 2+

### 1.5 — Game State Manager
- Create `GameState` interface in `src/shared/types.ts`
- Track: current player, turn count, game phase
- Track: each player's bowl (reserve Guard count, starts at 6)
- Track: captured pieces (removed from play)
- Implement turn switching
- Implement move history (position hashes for threefold repetition)
- Define Flamework networking events in `src/shared/network.ts`:
  - `matchFound(sessionId, color, opponentName, initialState)`
  - `stateUpdated(sessionId, newState, events)`
  - `gameEnded(sessionId, result, winnerColor)`

---

## Phase 2: Rules & Logic Layer

Build all rule enforcement on top of the data layer.

### 2.1 — Move Validator
- Create `MoveValidationService` in `src/server/services/`
- Implement `getLegalMoves(state, pieceId)`:
  - Get raw moves from piece type via `src/shared/game/move-generation.ts`
  - Filter out moves that land on friendly pieces (except Guard stacking)
  - Filter out moves that would leave own King in check
- Implement `getLegalDrops(state, player)`:
  - Position is in player's back two rows
  - Position is empty or contains only friendly Guards (with room in stack)
  - Player has Guards remaining in bowl
- Implement `hasAnyLegalAction(state, player)`: has any legal move or legal drop

### 2.2 — Check Detection
- Implement `isInCheck(board, player)`:
  - Find player's King position
  - Check if any enemy piece (including stacks on forward-diagonals) threatens that position
- Implement `wouldMoveExposeCheck(board, piece, from, to)`:
  - Clone board state and simulate the move
  - Check if own King is in check after
- Implement threatened cell calculation via `getThreatenedCells()` in move-generation.ts

### 2.3 — Win Condition Detection
- Implement `checkGameResult(state)`:
  - **Cheops Victory:** Current player's Queen on apex AND opponent's King in check
  - **Checkmate:** Opponent's King in check AND opponent has no legal moves/drops
  - **Stalemate:** Opponent has no legal moves/drops AND not in check → draw
  - **Threefold Repetition:** Same board state appears 3 times → draw
  - **None:** Game continues
- Call after every move/drop

### 2.4 — Promotion System
- After a Guard moves to the opponent's back edge:
  - Convert the Guard to a Queen (same piece ID) on that space
  - If it was a stack split, only the moving Guard promotes
- Emit "promoted" game event

### 2.5 — Drop System
- Implement drop as an alternative to moving:
  - Player submits `DropIntent` via network
  - Validate target space (back two rows, empty or friendly Guard with stack room)
  - Decrement player's bowl count
  - Place Guard on target space (or add to stack)
  - End turn
- Emit "dropped" game event

### 2.6 — Board Position Hashing
- Implement board state hashing in `src/shared/game/state-hash.ts` for threefold repetition detection
- Hash must include: all piece positions, piece types, stack sizes, current player, bowl counts
- Store hash after each turn in position history

---

## Phase 3: UI & Input Layer

Make it visible and playable.

### 3.1 — Board Rendering
- Create `BoardController` in `src/client/controllers/`
- Render the 7x7 diamond grid as 3D Parts (rotated 45° to form diamond shape)
- Alternate cell colors (light sand / dark bronze) for visual clarity
- Mark the apex space with a distinct visual indicator (gold neon material)
- Style with Dune-inspired palette: sand/gold, dark bronze, cream/ivory

### 3.2 — Piece Rendering
- Create piece Parts (cylinders or MeshParts) in `BoardController`
- **King:** Tall cylinder (pyramid-like), height 3, radius 1.2
- **Queen:** Medium cylinder, height 2.2, radius 1.0
- **Guard:** Small cylinder, height 1.5, radius 0.7
- **White pieces:** Cream colored (0.92, 0.89, 0.82)
- **Black pieces:** Obsidian colored (0.15, 0.12, 0.1)
- **Stacks:** Vertical offset each guard by guard height × 0.8

### 3.3 — Bowl / Reserve Display
- Render each player's bowl count in the HUD via `UIController`
- Show remaining Guard count ("White Bowl: 6" / "Black Bowl: 6")
- Drop button visible when it's the player's turn and they have guards remaining

### 3.4 — Input Handling
- Create `InputController` in `src/client/controllers/`
- **Piece selection:** Click/tap a cell to select a piece. Use ClickDetector on cell Parts.
- **Legal move display:** When a piece is selected, request legal moves from server. Highlight valid destinations (green tint).
- **Move execution:** Click a highlighted cell to submit move via network.
- **Drop mode:** Click drop button to enter drop mode. Highlight valid drop cells (blue tint). Click to deploy.
- **Stack interaction:** When selecting a stack, show popup: "Move All" or "Split One"
- **Deselection:** Click empty non-highlighted cell to deselect
- **Turn enforcement:** Server validates all actions; client only submits intents

### 3.5 — Game HUD
- Create `UIController` in `src/client/controllers/`
- **Turn indicator:** Show whose turn it is with "Your Turn" / "Opponent's Turn"
- **Game status:** Display check warnings, error messages
- **Bowl counters:** Guards remaining in each player's reserve
- **Draw/Resign:** Offer draw and resign buttons

### 3.6 — Check & Win Feedback
- **Check warning:** Status message when a King is in check
- **Cheops Victory screen:** "CHEOPS VICTORY — [Player] Wins!"
- **Checkmate screen:** "[Player] Wins by Checkmate"
- **Draw screen:** "Game Drawn — [Reason]"
- **Play Again button** on all end screens

### 3.7 — Networking & Multiplayer
- Create `GameService` in `src/server/services/` for authoritative game state
- Create `MatchmakingService` for player pairing
- All game logic runs server-side; client submits intents, server validates and broadcasts
- Serialize `GameState` (Maps → arrays) for network transmission
- Client deserializes and renders from server state

### 3.8 — Player Setup
- Create `PlayerPlatformService` for player positioning
- Create platforms with invisible walls for each player
- Set up camera (diagonal-down view, different angle per player color)
- Teleport players to positions on match start

---

## Implementation Order (Recommended)

Within each phase, follow this sequence:

```
Phase 1: 1.1 → 1.2 → 1.3 → 1.4 → 1.5
Phase 2: 2.1 → 2.2 → 2.3 → 2.5 → 2.4 → 2.6
Phase 3: 3.7 → 3.1 → 3.2 → 3.3 → 3.4 → 3.5 → 3.6 → 3.8
```

Note: In Phase 2, drops (2.5) are implemented before promotion (2.4) because drops are simpler and used more frequently. Board hashing (2.6) is last as it's a refinement. In Phase 3, networking (3.7) comes first since all other UI depends on server communication.

---

## Testing Checkpoints

After each phase, verify:

### After Phase 1:
- [ ] Board correctly identifies 49 valid diamond spaces
- [ ] Each piece type generates correct raw moves
- [ ] Stacks form, split, and resolve combat correctly
- [ ] Game state tracks turns, bowls, and captures

### After Phase 2:
- [ ] Legal moves respect check (can't move into check, must escape check)
- [ ] Cheops Victory triggers correctly (Queen on apex + enemy in check)
- [ ] Checkmate detected correctly
- [ ] Stalemate detected correctly
- [ ] Drops validate correctly (back two rows, bowl count)
- [ ] Promotion fires when Guard reaches far edge
- [ ] Threefold repetition detected

### After Phase 3:
- [ ] Board renders as diamond grid with correct cell count
- [ ] Pieces display correctly with player color distinction
- [ ] Click-to-select, click-to-move works
- [ ] Legal moves highlight on selection
- [ ] Drop mode works from button click
- [ ] Stack split/move choice works
- [ ] Check/win/draw screens display correctly
- [ ] Two players can matchmake and play a full game

---

## Future Phases (Not in Prototype Scope)

See `docs/FEATURE_ROADMAP.md` for the full launch plan including:
- **Server architecture migration** (reserved servers, cross-server matchmaking)
- **Competitive infrastructure** (ELO rating, leaderboard)
- **Lobby & onboarding** (Dune-themed lobby, interactive tutorial)
- **Mobile support**
- **Audiovisual polish** (custom 3D models, sound, music)
- **Security & polish** (rate limiting, input validation)

---

*Document created: 2026-03-24*
*Updated: 2026-05-27 — Migrated from Godot to Roblox (roblox-ts + Flamework)*
*Scope: Playable prototype (Phases 1-3)*
