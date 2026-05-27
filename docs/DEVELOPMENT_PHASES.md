# Cheops Chess — Development Phases (Playable Prototype)

## Scope

This document covers Phases 1-3: enough to produce a **playable 2D prototype** with complete rules enforcement and basic UI. Polish, AI, save/load, and audio are deferred to future phases.

**Target Engine:** Godot 4.x (2D)

---

## Phase 1: Core Data Layer

Build the board state, piece logic, and game state management. No visuals yet — pure data and logic.

### 1.1 — Project Setup
- Create Godot 4.x project with 2D rendering
- Configure window size (recommend 1280x720 or 1024x1024)
- Create folder structure:
  ```
  scenes/
  scripts/
  assets/textures/
  assets/sounds/
  ```
- Set up autoload singletons (GameState, MoveValidator)

### 1.2 — Board Data Structure
- Implement `board.gd` with 7x7 diamond grid
- Define valid spaces using a Dictionary keyed by `Vector2i`
- Map the diamond shape: determine which (col, row) coordinates are valid cells
- Mark the apex position at `Vector2i(3, 3)` (center)
- Define player starting zones (back two rows per side) for drop validation
- Define promotion zones (opponent's back edge row)
- Implement neighbor lookup: for any cell, return up to 8 adjacent valid cells
- Implement path checking: for a given direction, return all cells in a line until blocked or off-board

### 1.3 — Piece Data Model
- Create `piece.gd` base class with:
  - `piece_type` enum (KING, QUEEN, GUARD)
  - `owner_player` enum (WHITE, BLACK)
  - `board_position: Vector2i`
- Create `king.gd`: generate 1-space moves in all 8 directions, cannot enter stacked enemy spaces (2+)
- Create `queen.gd`: generate sliding moves along all 8 directions, stopped by any piece in path
- Create `guard.gd`:
  - Generate 3 forward moves (straight + 2 diagonals) based on player direction
  - Capture only on forward-diagonals
  - Cannot move backward

### 1.4 — Stack System
- Extend board data to support multiple Guards on a single space
- Implement stack representation (array of Guards per cell, max size 3)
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
- Create `game_state.gd` autoload singleton
- Track: current player, turn count, game status
- Track: each player's bowl (reserve Guard count, starts at 6)
- Track: captured pieces (dead, not recyclable)
- Implement turn switching
- Implement move history (list of moves for threefold repetition)
- Define signals:
  - `turn_changed(player)`
  - `piece_moved(from, to)`
  - `piece_captured(piece, position)`
  - `guard_deployed(player, position)`
  - `guard_promoted(position)`
  - `check_declared(player)`
  - `game_over(result)`

---

## Phase 2: Rules & Logic Layer

Build all rule enforcement on top of the data layer.

### 2.1 — Move Validator
- Create `move_validator.gd` autoload singleton
- Implement `get_legal_moves(piece) -> Array[Vector2i]`:
  - Get raw moves from piece type
  - Filter out moves that land on friendly pieces (except Guard stacking)
  - Filter out moves that would leave own King in check
- Implement `is_valid_drop(player, position) -> bool`:
  - Position is in player's back two rows
  - Position is empty or contains only friendly Guards (with room in stack)
  - Player has Guards remaining in bowl
- Implement `can_player_act(player) -> bool`: has any legal move or legal drop

### 2.2 — Check Detection
- Implement `is_king_in_check(player) -> bool`:
  - Find player's King position
  - Check if any enemy piece (including stacks on forward-diagonals) threatens that position
- Implement `would_move_cause_check(piece, from, to) -> bool`:
  - Simulate the move
  - Check if own King is in check after
  - Undo simulation
- Implement `get_attacking_pieces(king_pos) -> Array`: return all enemy pieces/stacks threatening a position

### 2.3 — Win Condition Detection
- Implement `check_game_result() -> GameResult`:
  - **Cheops Victory:** Current player's Queen on apex AND opponent's King in check
  - **Checkmate:** Opponent's King in check AND opponent has no legal moves/drops
  - **Stalemate:** Opponent has no legal moves/drops AND not in check → draw
  - **Threefold Repetition:** Same board state appears 3 times → draw
  - **None:** Game continues
- Call after every move/drop

### 2.4 — Promotion System
- After a Guard moves to the opponent's back edge:
  - Remove the Guard from the board
  - Place a new Queen (same player) on that space
  - If it was a stack, only the moving Guard promotes (if split), or top Guard promotes (if whole stack — remaining Guards stay on previous space? Or all promote?)
  - **Decision for implementation:** Only a single Guard promotes. If a whole stack reaches the edge, the top Guard promotes and the remaining Guards stay on the promotion space as a smaller stack.
- Emit `guard_promoted` signal

### 2.5 — Drop System
- Implement drop as an alternative to moving:
  - Player selects "drop" action
  - Validate target space (back two rows, empty or friendly Guard with stack room)
  - Decrement player's bowl count
  - Place Guard on target space (or add to stack)
  - End turn
- Emit `guard_deployed` signal

### 2.6 — Board Position Hashing
- Implement board state hashing for threefold repetition detection
- Hash must include: all piece positions, piece types, stack sizes, current player
- Store hash after each turn in move history

---

## Phase 3: UI & Input Layer

Make it visible and playable.

### 3.1 — Board Rendering
- Create `board_view.gd` / `board.tscn`
- Render the 7x7 diamond grid as rotated squares (each cell is a diamond shape)
- Alternate cell colors (light/dark) for visual clarity
- Mark the apex space with a distinct visual indicator (glow, different color, star)
- Mark promotion zones subtly (slight highlight on back-edge rows)
- Style with Dune-inspired palette: sand/gold, dark bronze, cream/ivory

### 3.2 — Piece Rendering
- Create `piece_view.gd` / `piece.tscn`
- **King:** Pyramid/triangle shape (▲)
- **Queen:** Large circle (●)
- **Guard:** Small circle (○)
- **White pieces:** Light/cream colored
- **Black pieces:** Dark/obsidian colored
- **Stacks:** Visual stacking indicator (number badge or stacked disc appearance)
- Pieces sized to fit within diamond cells with clear visibility

### 3.3 — Bowl / Reserve Display
- Render each player's bowl on their side of the board
- Show remaining Guard count (number or visual stack of tokens)
- Clickable for initiating a drop action

### 3.4 — Input Handling
- **Piece selection:** Click a piece to select it. Highlight the piece.
- **Legal move display:** When a piece is selected, highlight all legal destination spaces (green tint or border)
- **Move execution:** Click a highlighted space to move. Animate piece to destination.
- **Drop mode:** Click your bowl to enter drop mode. Highlight valid drop spaces (back two rows). Click a space to deploy.
- **Stack interaction:** When selecting a stack, offer choice: "Move all" or "Split one"
- **Deselection:** Click empty non-highlighted space or press Escape to deselect
- **Turn enforcement:** Only allow interaction with current player's pieces

### 3.5 — Game HUD
- **Turn indicator:** Show whose turn it is (White/Black) with clear visual
- **Game status:** Display current state (Playing, Check!, Cheops Victory, Checkmate, Draw)
- **Bowl counters:** Guards remaining in each player's reserve
- **Captured pieces:** Display area showing captured (dead) pieces per side
- **Apex indicator:** Show whether either Queen is on the apex

### 3.6 — Check & Win Feedback
- **Check warning:** Visual alert when a King is in check (highlight King in red, flash warning)
- **Cheops Victory screen:** Celebratory display — "CHEOPS VICTORY — [Player] Wins!"
- **Checkmate screen:** "[Player] Wins by Checkmate"
- **Draw screen:** "Game Drawn — [Reason]"
- **New Game button** on all end screens

### 3.7 — Stack UI
- When a Guard stack is selected, show a small popup or toggle: "Move Stack" / "Split One"
- Display stack size on the cell (number overlay: "×2", "×3")
- When hovering a stack, show tooltip with Guard count

### 3.8 — New Game / Reset
- Main menu or start screen with "New Game" button
- Reset all state: board, bowls, captures, turn counter
- Optional: "Rules" button linking to in-game rule summary

---

## Implementation Order (Recommended)

Within each phase, follow this sequence:

```
Phase 1: 1.1 → 1.2 → 1.3 → 1.4 → 1.5
Phase 2: 2.1 → 2.2 → 2.3 → 2.5 → 2.4 → 2.6
Phase 3: 3.1 → 3.2 → 3.3 → 3.4 → 3.5 → 3.6 → 3.7 → 3.8
```

Note: In Phase 2, drops (2.5) are implemented before promotion (2.4) because drops are simpler and used more frequently. Board hashing (2.6) is last as it's a refinement.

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
- [ ] Drop mode works from bowl click
- [ ] Stack split/move choice works
- [ ] Check/win/draw screens display correctly
- [ ] New game resets everything

---

## Future Phases (Not in Prototype Scope)

- **Phase 4:** Animation & polish (tweens, particles, Dune theming)
- **Phase 5:** Sound design (move, capture, check, victory sounds)
- **Phase 6:** AI opponent (minimax with alpha-beta pruning)
- **Phase 7:** Save/load system
- **Phase 8:** Settings, tutorial, and quality-of-life features

---

*Document created: 2026-03-24*
*Scope: Playable prototype (Phases 1-3)*
