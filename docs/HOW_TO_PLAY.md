# How to Play: Kaitain Cheops Board

## Overview

**Kaitain Cheops Board** (or simply **Cheops**) is a two-player abstract strategy game inspired by the Dune universe. It is played on a diamond-shaped board where players compete to achieve the prestigious **Cheops Victory** — placing your Queen on the central apex while simultaneously putting the opponent's King in check.

**Players:** 2 (White and Black)
**Objective:** Achieve a Cheops Victory or Checkmate your opponent

---

## The Board

The board is a **7x7 diamond grid** — a square grid rotated 45 degrees, creating a diamond shape with **49 playable spaces**.

```
            ◇                 ← Top point
          ◇ ◇ ◇
        ◇ ◇ ◇ ◇ ◇
      ◇ ◇ ◇ ◇ ◇ ◇ ◇
    ◇ ◇ ◇ ◇ ★ ◇ ◇ ◇ ◇      ← Widest row (★ = APEX at center)
      ◇ ◇ ◇ ◇ ◇ ◇ ◇
        ◇ ◇ ◇ ◇ ◇
          ◇ ◇ ◇
            ◇                 ← Bottom point
```

- The **apex** is the center space of the board (coordinate 3,3)
- **White** starts from the bottom edge
- **Black** starts from the top edge
- Both players are equidistant from the apex
- Each side has a **bowl** for reserve pieces (Guards not yet deployed)

---

## Pieces

Each player has **10 pieces total:**

| Piece | Icon | Count | On Board at Start | In Bowl at Start |
|-------|------|-------|--------------------|------------------|
| **King** (Pyramid token) | ▲ | 1 | 1 | 0 |
| **Queen** (Large round token) | ● | 1 | 1 | 0 |
| **Guard** (Small round token) | ○ | 8 | 2 | 6 |

### Starting Position

Each player begins with **4 pieces on the board** (King, Queen, and 2 Guards) and **6 Guards in their bowl** (reserve).

- **King:** Center of the player's back edge
- **Queen:** One space to the King's right
- **2 Guards:** Flanking the King and Queen

---

## Movement

All pieces move along **8 directions** — orthogonal (up, down, left, right relative to the grid) and diagonal (the four corner-to-corner directions).

### King (▲ Pyramid)

- Moves **1 space** in any of the 8 directions
- **Cannot** move into check (a space attacked by an enemy piece)
- **Cannot** capture an enemy Guard stack of 2 or more
- **Can** capture a single enemy Guard or any lone piece

### Queen (● Large Token)

- Moves **any number of spaces** in a straight line along any of the 8 directions
- **Cannot** jump over pieces — blocked by any piece (friend or enemy) in her path
- **Can** capture the first enemy piece in her path (stops on that space)
- When capturing a Guard stack, the Queen **destroys one Guard per capture** (must capture multiple times to clear a full stack)
- The most powerful piece on the board

### Guard (○ Small Token)

- Moves **1 space forward** toward the opponent's edge
- Has **3 forward-facing directions** available: straight forward, forward-left diagonal, forward-right diagonal
- **Captures** only on the 2 forward-diagonal directions (not straight ahead)
- **Cannot** move backward or sideways
- Can form **stacks** with friendly Guards (see Stacking section)

---

## The Drop Mechanic

Instead of moving a piece already on the board, a player may **deploy a Guard from their bowl** onto the board.

### Drop Rules

- **Costs your entire turn** — you cannot move AND drop in the same turn
- Guards may only be dropped onto **your back two rows** (the two rows nearest your starting edge)
- You may drop onto an **empty space** or onto a **friendly Guard** to form a stack
- You cannot drop onto an enemy-occupied space
- Once all Guards are deployed from the bowl, no more drops are available

The drop mechanic creates a strategic choice each turn: **advance your position** or **reinforce with reserves**.

---

## Guard Stacking

Guards can **stack** on the same space, forming fortified positions.

### Stacking Rules

- **Maximum stack size: 3** Guards
- Stacks are formed by:
  - Moving a Guard (or stack) onto a space occupied by your own Guard(s)
  - Dropping a Guard from your bowl onto an existing friendly Guard
- Stacks move like Guards — 1 space forward in the 3 forward directions

### Moving Stacks

On your turn, you may choose to:
- **Move the entire stack** as one unit to an adjacent forward space
- **Split off one Guard** and move it forward, leaving the rest behind

### Stack Combat

When Guards attack each other, stack size matters:

| Attacker | Defender | Result |
|----------|----------|--------|
| Single Guard | Single Guard | Defender captured, attacker takes the space |
| Single Guard | Stack (2-3) | Attacker destroyed, stack loses 1 Guard |
| Stack | Single Guard | Defender captured, stack takes the space (full stack) |
| Stack | Equal stack | Both completely destroyed |
| Larger stack | Smaller stack | Larger stack wins, loses Guards equal to defender's size |

### Stacks and Other Pieces

- **Queen vs Stack:** Queen captures **one Guard** from the stack per attack (must attack multiple times to clear)
- **King vs Stack:** King **cannot** attack or enter a space with a stack of 2+
- **King vs Single Guard:** King can capture a lone Guard normally
- **Stacks deliver check:** A stack on a forward-diagonal to the enemy King threatens it, regardless of stack size

---

## Check

A King is **in check** when an enemy piece could capture it on the next move.

When in check, you **must** respond immediately by:
1. **Moving** the King to a safe space, OR
2. **Blocking** the attack line with another piece, OR
3. **Capturing** the attacking piece

A King may **never** move into check or remain in check at the end of your turn.

---

## Win Conditions

There are **two ways to win:**

### 1. Cheops Victory (The Prestigious Win)

Both conditions must be true **simultaneously** at the end of your turn:
- **Your Queen occupies the apex** (center space)
- **The opponent's King is in check** (from any of your pieces — not necessarily the Queen)

Meeting only one condition does not win. If your Queen is on the apex but the enemy King is not in check, play continues. If the enemy King is in check but your Queen is not on the apex, play continues.

### 2. Checkmate (The Standard Win)

The opponent's King is in check and has **no legal move** to escape:
- Cannot move to a safe space
- Cannot block the attack
- No friendly piece can capture the attacker

Checkmate wins the game regardless of the apex.

---

## Draw Conditions

The game is a **draw** if:

1. **Stalemate** — The player whose turn it is has no legal moves and is not in check
2. **Threefold Repetition** — The same board position (identical piece placement and turn) occurs three times
3. **Mutual Agreement** — Both players agree to a draw

---

## Guard Promotion

When a Guard reaches the **opponent's back edge** (the farthest row from where it started):

- The Guard is **promoted to a Queen**
- Promotion is immediate — the new Queen has full Queen powers starting next turn
- **Multiple Queens** are allowed on the board simultaneously
- A promoted Queen is another piece eligible to hold the apex for the Cheops Victory

---

## Turn Structure

On each turn, a player does **one** of the following:

1. **Move** a piece on the board according to its movement rules, OR
2. **Drop** a Guard from their bowl onto their back two rows

After the action:
1. Resolve any capture
2. Check for Guard promotion
3. Check for Cheops Victory (Queen at apex + enemy King in check)
4. Check for checkmate or stalemate
5. Turn passes to opponent

**You cannot pass your turn.** You must move or drop.

---

## Strategy Tips

- **The apex is everything** — but don't rush your Queen there unprotected. She'll be captured.
- **Guard stacks** create walls that slow enemy Queens. Use them to fortify the path to the apex.
- **Deploy wisely** — every drop costs a move. Deploy too much and your opponent advances freely. Deploy too little and you lack material.
- **Two fronts** — you need your Queen moving toward the center AND pieces threatening the enemy King. Coordinate both.
- **Promoted Queens** are game-changers. A Guard that reaches the far edge becomes a second Queen that can contest the apex.
- **King safety** — keep your King protected. Even if your opponent hasn't reached the apex, checkmate still loses.

---

## Quick Reference

| Piece | Movement | Capture | Special |
|-------|----------|---------|---------|
| King ▲ | 1 space, any direction | Any lone piece | Cannot enter check, cannot attack stacks |
| Queen ● | Any distance, straight line | First enemy in path | Destroys 1 Guard per attack on stacks |
| Guard ○ | 1 space, 3 forward directions | Forward-diagonals only | Stacks (max 3), promotes at far edge |

**Cheops Victory** = Queen on Apex + Enemy King in Check
**Checkmate** = King has no legal escape from check

---

*Based on Frank Herbert's Dune universe. Rules reconstructed from lore, film props, and original design.*
