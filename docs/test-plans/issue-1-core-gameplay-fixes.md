# Test Plan: Issue #1 — Core Gameplay Fixes

## Setup

1. `npx rbxtsc` to compile
2. `rojo serve` to start sync
3. Connect Roblox Studio to Rojo
4. Start a local 2-player test server (Server + 2 clients)

---

## 1a. Stack Split UI

### Golden Path — Move All
1. Move guards so two friendly guards occupy the same cell (form a stack)
2. Select the guard stack
3. Verify the "Stack Action" popup appears with "Move All" and "Split One" buttons
4. Click "Move All"
5. Verify legal move cells highlight
6. Click a highlighted cell
7. Verify the **entire** stack moves as one unit (all guards, not just one)

### Move All — Stacking onto Friendly
1. Have a guard stack of 2 and a lone friendly guard one cell forward
2. Select the stack, click "Move All"
3. Move the stack onto the friendly guard
4. Verify all 3 guards are now stacked on the target cell and the source cell is empty

### Golden Path — Split One
1. Select a guard stack (2+ guards)
2. Click "Split One" in the popup
3. Verify legal move cells highlight (may differ from "Move All" due to stack size constraints)
4. Click a highlighted cell
5. Verify only one guard splits off and moves; the rest stay behind

### Dismiss Popup
1. Select a guard stack — popup appears
2. Click outside the popup (on the dark overlay)
3. Verify the popup dismisses and selection clears
4. Verify no legal moves are highlighted

### Non-Stack Selection
1. Select a lone guard, king, or queen
2. Verify NO popup appears — legal moves highlight immediately as before

### Mobile Readiness
- Verify the popup buttons are visually large enough (minimum 44pt tall)

---

## 1b. Comment Cleanup

No functional changes. Optionally verify queen-vs-stack behavior is unchanged:

1. Move queen to attack an enemy guard stack of 2+
2. Verify one guard is removed from the stack
3. Verify the queen does NOT move onto the cell (stays in place)
4. Attack the same stack again — verify another guard is removed
5. When the last guard is removed, verify the queen moves onto the cell

---

## 1c. Per-Move Timer

### Timer Appears and Position
1. Start a match
2. Verify a countdown timer (starting at 60s) appears in the bottom-right corner of the HUD
3. Verify the timer does not obstruct the game board

### Timer Counts Down
1. Watch the timer — verify it decrements each second

### Timer Resets on Move
1. Make a valid move
2. Verify the timer resets to 60s for the opponent's turn

### Warning State
1. Let the timer reach below 10 seconds
2. Verify the timer text turns red

### Auto-Forfeit
1. Let the timer reach 0 without making a move
2. Verify the current player is forfeited
3. Verify the game ends with the opponent winning

### Timer Stops on Game End
1. End a game via checkmate or resign
2. Verify the timer stops and does not keep counting

---

## Regression Checks

- [ ] Normal piece movement (king, queen, lone guard) works as before
- [ ] Drop mechanic works (click "Drop Guard", click a valid back-row cell)
- [ ] Draw offer/accept/decline flow works
- [ ] Resign flow works
- [ ] Opponent disconnect shows notification
