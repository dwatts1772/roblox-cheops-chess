# Kaitain Cheops Board: Game Specification

> **IMPORTANT:** This is the original draft specification. The finalized, authoritative documents are:
> - **[docs/HOW_TO_PLAY.md](docs/HOW_TO_PLAY.md)** — Complete game rules (finalized)
> - **[docs/DEVELOPMENT_PHASES.md](docs/DEVELOPMENT_PHASES.md)** — Implementation phases (finalized)
> - **[docs/FEATURE_ROADMAP.md](docs/FEATURE_ROADMAP.md)** — Full feature roadmap for public launch
> - **[docs/RESEARCH.md](docs/RESEARCH.md)** — Research findings from lore, fan reconstructions, and film analysis
>
> Key differences from this draft: center apex (not top), Guard stacking mechanic, bowl/drop deployment system, two win conditions (Cheops Victory + Checkmate), promotion at opponent's back edge.

## Document Overview

This document provides the initial specification and lore context for implementing the Kaitain Cheops Board game from the Dune universe. It includes game lore, visual references, and early design notes. For the finalized rules and development plan, see the documents linked above.

**Intended audience:** LLM assistants, game developers
**Target platform:** Roblox (roblox-ts + Flamework)
**Complexity level:** Low-to-moderate (3/10 for prototype, 5/10 for polished version)

---

## Part 1: Game Definition

### What is Kaitain Cheops Board?

**Kaitain Cheops Board** (also called **Cheops** or **Pyramid Chess**) is an in-universe board game from Frank Herbert's Dune franchise. It appears in the novels, *The Dune Encyclopedia*, and as a visual prop in *Dune: Part Two* (2024 film). In the video game *Dune: Awakening*, it appears as a non-interactable decoration item called "Kaitain Cheops Board."[1][2]

### Lore Description

According to Dune Wiki and *The Dune Encyclopedia*:

\begin{itemize}
\item Cheops is described as "pyramid chess" with nine levels
\item The game has a dual win condition: place your queen at the apex of the pyramid while simultaneously putting the opponent's king in check
\item Characters known to play Cheops include Feyd-Rautha Harkonnen, Leto II, and Ghanima
\item The game is named after the ancient Egyptian pyramid builder Khufu (Greek: Cheops)
\end{itemize}

### Visual References

The *Dune: Part Two* film prop shows a diamond-shaped board with triangular subdivisions, black and white round tokens, and pyramid-shaped pieces representing the king. The board features:[3]

\begin{itemize}
\item Central diamond play area divided into triangular spaces
\item Four outer triangular reserve/capture areas
\item Black and white pieces (approximately 10 per side)
\item One pyramid piece per player (the King)
\item One larger round token per player (the Queen)
\item Multiple smaller round tokens (Guards/pawns)
\end{itemize}

![image:111]

### Design Notes

Since no official complete ruleset exists in canon, this specification provides a **reconstructed playable version** that:

\begin{itemize}
\item Preserves the known dual win condition (queen at apex + king in check)
\item Uses chess-like piece movement for familiarity
\item Adapts the flat diamond board design from the film prop
\item Balances strategic depth with implementation simplicity
\end{itemize}

---

## Part 2: Complete Game Rules

### Game Components

**Players:** 2

**Board:**
\begin{itemize}
\item Diamond-shaped central play area with triangular spaces arranged in a grid pattern
\item Center point designated as the "apex" (win condition location)
\item Four outer triangular areas serve as capture/reserve zones
\item Minimum 49 playable spaces recommended (7x7 diamond grid)
\end{itemize}

**Pieces per player:**
\begin{itemize}
\item 1 Pyramid token = **King**
\item 1 Large round token = **Queen**
\item 8 Small round tokens = **Guards** (pawn-equivalent)
\end{itemize}

### Initial Setup

\begin{enumerate}
\item Place the board so the apex is at the top center
\item Each player controls one side (White starts from bottom, Black from top)
\item Starting positions:
  \begin{itemize}
  \item King: Center space of home edge
  \item Queen: One space to King's right
  \item Guards: 4 on nearest row, 4 on second row, arranged symmetrically
  \end{itemize}
\item White moves first
\end{enumerate}

### Movement Rules

**King (Pyramid piece):**
\begin{itemize}
\item Moves exactly 1 space in any direction along connected lines
\item Cannot move into check
\item Cannot castle (no castle mechanic in Cheops)
\end{itemize}

**Queen (Large round token):**
\begin{itemize}
\item Moves any number of spaces in a straight line along connected paths
\item Cannot jump over pieces
\item Most powerful piece on the board
\end{itemize}

**Guards (Small round tokens):**
\begin{itemize}
\item Move 1 space forward toward opponent's side
\item Capture by moving 1 space diagonally forward
\item Cannot move backward
\item Promote to Queen upon reaching the apex or spaces immediately adjacent to apex
\end{itemize}

### Capture Mechanics

\begin{itemize}
\item Move onto an enemy-occupied space to capture it
\item Captured pieces are removed from play and placed in owner's reserve area
\item Captures are not mandatory unless they resolve check
\end{itemize}

### Check System

A King is **in check** when:
\begin{itemize}
\item An enemy piece could capture it on the next move
\item The player must immediately respond by:
  \begin{itemize}
  \item Moving the King to safety, OR
  \item Blocking the attacking line with another piece, OR
  \item Capturing the attacking piece
  \end{itemize}
\end{itemize}

A King may never move into check or remain in check at turn end.

### Win Condition (Critical Rule)

**Victory is achieved when BOTH conditions are met simultaneously:**

\begin{enumerate}
\item Your Queen occupies the apex (center-top space)
\item The opponent's King is in check
\end{enumerate}

**Important:** Meeting only one condition does not win the game. If your Queen reaches the apex but the enemy King is not in check, play continues. If the enemy King is in check but your Queen is not at the apex, play continues.

### Draw Conditions

The game is a draw if:
\begin{itemize}
\item A player has no legal moves and is not in check (stalemate)
\item The same board position repeats three times
\item Both players agree to a draw
\end{itemize}

### Promotion

\begin{itemize}
\item Guards that reach the apex or any space immediately adjacent to the apex promote to Queen
\item If only one physical Queen token per player exists, mark promoted pieces with a secondary indicator
\item Promoted Queens move immediately with full Queen powers
\end{itemize}

### Turn Structure

\begin{enumerate}
\item Player selects a piece to move
\item Player moves piece according to movement rules
\item If move results in capture, remove captured piece
\item Check for promotion
\item Check for win condition (Queen at apex AND enemy King in check)
\item Check for check/checkmate/stalemate
\item Turn passes to opponent
\end{enumerate}

---

## Part 3: Implementation Guide

> **Note:** This section was originally written for Godot 4.x. The project now targets Roblox with roblox-ts + Flamework. See `docs/DEVELOPMENT_PHASES.md` for the current Roblox implementation plan and `docs/FEATURE_ROADMAP.md` for the full launch roadmap. The architectural principles below still apply, but code examples and project structure are outdated.

### Development Philosophy

Build the game in **layers of increasing complexity:**

\begin{enumerate}
\item Data layer (board state, piece logic)
\item Game rules layer (legal moves, win conditions)
\item UI layer (visual representation, input handling)
\item Polish layer (animations, sound, AI opponent)
\end{enumerate}

### Recommended Project Structure

\begin{verbatim}
CheopsBoard/
├── project.godot
├── scenes/
│   ├── main.tscn              # Main game scene
│   ├── board.tscn             # Board representation
│   ├── piece.tscn             # Generic piece (instanced for each type)
│   ├── ui/
│   │   ├── game_hud.tscn      # Turn display, capture count, status
│   │   └── win_screen.tscn    # Victory/draw notification
├── scripts/
│   ├── game_state.gd          # Turn management, win detection
│   ├── board.gd               # Board data structure, space management
│   ├── piece.gd               # Base piece class
│   ├── king.gd                # King movement logic
│   ├── queen.gd               # Queen movement logic
│   ├── guard.gd               # Guard movement and promotion
│   ├── move_validator.gd     # Legal move checking, check detection
│   └── ai_player.gd           # (Optional) Computer opponent
├── assets/
│   ├── textures/
│   │   ├── board_diamond.png
│   │   ├── piece_king.png
│   │   ├── piece_queen.png
│   │   └── piece_guard.png
│   ├── models/                # (Optional for 3D version)
│   └── sounds/
└── README.md
\end{verbatim}

### Scene Hierarchy

\begin{verbatim}
Main (Node2D or Node3D)
├── Board (Node2D/TileMap or Node3D)
│   ├── BoardSpaces (collection of Area2D or MeshInstance3D)
│   └── Pieces (collection of Piece instances)
├── GameState (Node - autoload singleton)
├── MoveValidator (Node - autoload singleton)
└── UI (CanvasLayer)
    ├── GameHUD (Control)
    └── WinScreen (Control)
\end{verbatim}

### Core Data Structures

**GameState.gd:**

\begin{verbatim}
extends Node

enum Player { WHITE, BLACK }
enum PieceType { KING, QUEEN, GUARD }
enum GameStatus { PLAYING, CHECK, CHECKMATE, STALEMATE, DRAW, WHITE_WINS, BLACK_WINS }

var current_player: Player = Player.WHITE
var game_status: GameStatus = GameStatus.PLAYING
var turn_count: int = 0
var move_history: Array = []
var white_captures: Array = []
var black_captures: Array = []
\end{verbatim}

**Board.gd:**

\begin{verbatim}
extends Node2D

var board_spaces: Dictionary = {}  # key: Vector2i, value: Space
var pieces: Dictionary = {}        # key: Vector2i, value: Piece
var apex_position: Vector2i = Vector2i(3, 0)  # Center top

func get_piece_at(pos: Vector2i) -> Piece:
    return pieces.get(pos)

func is_valid_space(pos: Vector2i) -> bool:
    return board_spaces.has(pos)

func move_piece(from: Vector2i, to: Vector2i) -> void:
    var piece = pieces[from]
    pieces.erase(from)
    pieces[to] = piece
    piece.position = board_spaces[to].position
\end{verbatim}

**Piece.gd (base class):**

\begin{verbatim}
extends Node2D
class_name Piece

enum PieceType { KING, QUEEN, GUARD }
enum Player { WHITE, BLACK }

var piece_type: PieceType
var owner_player: Player
var board_position: Vector2i

func get_legal_moves(board: Board) -> Array[Vector2i]:
    # Override in subclasses
    return []

func can_move_to(pos: Vector2i, board: Board) -> bool:
    return pos in get_legal_moves(board)
\end{verbatim}

### Implementation Task List

#### Phase 1: Core Board & Data (Days 1-2)

**Task 1.1: Set up Godot project**
\begin{itemize}
\item Create new Godot 4.x project
\item Configure project settings (window size, rendering mode)
\item Create folder structure
\item Set up version control
\end{itemize}

**Task 1.2: Implement board data structure**
\begin{itemize}
\item Create Board.gd script
\item Define diamond grid coordinates (Vector2i positions)
\item Implement space validation (is\_valid\_space)
\item Mark apex position
\item Create visual board representation (TileMap or GridMap)
\end{itemize}

**Task 1.3: Create piece base class**
\begin{itemize}
\item Create Piece.gd base class
\item Define piece properties (type, owner, position)
\item Implement get\_legal\_moves() stub
\item Create piece scene with sprite/mesh
\end{itemize}

**Task 1.4: Implement piece subclasses**
\begin{itemize}
\item Create King.gd with 1-space movement
\item Create Queen.gd with line-of-sight movement
\item Create Guard.gd with forward movement and diagonal capture
\item Test movement generation in isolation
\end{itemize}

**Task 1.5: GameState singleton**
\begin{itemize}
\item Create GameState.gd autoload
\item Implement turn tracking
\item Implement player switching
\item Create signals for game events (turn\_changed, piece\_captured, game\_over)
\end{itemize}

#### Phase 2: Game Rules & Logic (Days 2-3)

**Task 2.1: Move validator**
\begin{itemize}
\item Create MoveValidator.gd autoload
\item Implement path-clear checking (for Queen)
\item Implement bounds checking
\item Implement friendly-fire prevention
\end{itemize}

**Task 2.2: Check detection**
\begin{itemize}
\item Implement is\_king\_in\_check(player, board)
\item Implement get\_attacking\_pieces(king\_pos, board)
\item Implement would\_move\_cause\_check(from, to, board)
\item Filter illegal moves that expose King to check
\end{itemize}

**Task 2.3: Win condition**
\begin{itemize}
\item Implement check\_win\_condition()
\item Verify Queen is at apex
\item Verify opponent King is in check
\item Trigger victory when both conditions met
\end{itemize}

**Task 2.4: Promotion system**
\begin{itemize}
\item Detect when Guard reaches promotion zone (apex or adjacent)
\item Replace Guard with Queen
\item Update board state
\item Emit promotion signal
\end{itemize}

**Task 2.5: Draw conditions**
\begin{itemize}
\item Implement stalemate detection (no legal moves, not in check)
\item Implement threefold repetition tracking
\item Add draw offer UI
\end{itemize}

#### Phase 3: User Interface (Days 3-4)

**Task 3.1: Board rendering**
\begin{itemize}
\item Create visual board grid (2D sprites or 3D mesh)
\item Implement space highlighting (legal moves, selected piece)
\item Add coordinate labels (optional)
\item Style for Dune aesthetic (sand colors, black/white contrast)
\end{itemize}

**Task 3.2: Piece rendering**
\begin{itemize}
\item Create King sprite/model (pyramid shape)
\item Create Queen sprite/model (large circle)
\item Create Guard sprite/model (small circle)
\item Differentiate White and Black pieces visually
\end{itemize}

**Task 3.3: Input handling**
\begin{itemize}
\item Implement piece selection (click/tap)
\item Highlight legal moves on selection
\item Implement move execution (click destination)
\item Add move confirmation (optional)
\item Handle deselection (click empty space)
\end{itemize}

**Task 3.4: Game HUD**
\begin{itemize}
\item Display current player turn
\item Show captured pieces count
\item Display game status (playing, check, checkmate)
\item Add move history panel (optional)
\end{itemize}

**Task 3.5: Win/Draw screen**
\begin{itemize}
\item Create victory notification UI
\item Display winner and win condition
\item Add "New Game" and "Quit" buttons
\item Show move count and game statistics
\end{itemize}

#### Phase 4: Polish & Enhancement (Days 5-7+)

**Task 4.1: Animation**
\begin{itemize}
\item Add smooth piece movement (Tween)
\item Animate captures (fade out, move to reserve)
\item Add selection pulse/glow
\item Highlight check with visual indicator
\end{itemize}

**Task 4.2: Sound design**
\begin{itemize}
\item Add piece movement sound
\item Add capture sound
\item Add check notification sound
\item Add victory fanfare
\item Add ambient background music
\end{itemize}

**Task 4.3: AI opponent (optional)**
\begin{itemize}
\item Implement minimax algorithm with alpha-beta pruning
\item Create board evaluation function (piece values, position scoring)
\item Add difficulty levels (search depth)
\item Implement AI turn delay for better UX
\end{itemize}

**Task 4.4: Save/Load system**
\begin{itemize}
\item Serialize game state to JSON
\item Implement save game to file
\item Implement load game from file
\item Add auto-save on exit
\end{itemize}

**Task 4.5: Settings & options**
\begin{itemize}
\item Add volume controls
\item Add visual theme options (light/dark)
\item Add move hints toggle
\item Add animation speed control
\end{itemize}

**Task 4.6: Tutorial system**
\begin{itemize}
\item Create interactive tutorial scene
\item Explain piece movement
\item Demonstrate win condition
\item Add rule reference screen
\end{itemize}

#### Phase 5: Testing & Bug Fixes (Ongoing)

**Task 5.1: Unit testing**
\begin{itemize}
\item Test piece movement generation
\item Test check detection
\item Test win condition
\item Test edge cases (stalemate, promotion at apex)
\end{itemize}

**Task 5.2: Playtesting**
\begin{itemize}
\item Test complete games to victory
\item Verify rules enforcement
\item Check for soft-locks or infinite loops
\item Gather feedback on UX and clarity
\end{itemize}

**Task 5.3: Performance optimization**
\begin{itemize}
\item Profile move generation performance
\item Optimize board state updates
\item Reduce unnecessary signal emissions
\item Optimize rendering (if 3D)
\end{itemize}

---

## Part 4: Technical Implementation Notes

### Key Algorithms

**Legal Move Generation:**

\begin{verbatim}
func get_legal_moves_for_piece(piece: Piece, board: Board) -> Array[Vector2i]:
    var raw_moves = piece.get_legal_moves(board)
    var legal_moves: Array[Vector2i] = []
    
    for move in raw_moves:
        # Simulate move
        var original_target = board.get_piece_at(move)
        board.move_piece(piece.board_position, move)
        
        # Check if King is safe
        if not is_king_in_check(piece.owner_player, board):
            legal_moves.append(move)
        
        # Undo simulation
        board.move_piece(move, piece.board_position)
        if original_target:
            board.pieces[move] = original_target
    
    return legal_moves
\end{verbatim}

**Check Detection:**

\begin{verbatim}
func is_king_in_check(player: Player, board: Board) -> bool:
    var king = board.find_king(player)
    if not king:
        return false
    
    var opponent = Player.BLACK if player == Player.WHITE else Player.WHITE
    var enemy_pieces = board.get_pieces_for_player(opponent)
    
    for piece in enemy_pieces:
        if king.board_position in piece.get_legal_moves(board):
            return true
    
    return false
\end{verbatim}

**Win Condition Check:**

\begin{verbatim}
func check_win_condition(board: Board) -> GameStatus:
    var white_queen = board.find_queen(Player.WHITE)
    var black_queen = board.find_queen(Player.BLACK)
    
    # Check if White wins
    if white_queen and white_queen.board_position == board.apex_position:
        if is_king_in_check(Player.BLACK, board):
            return GameStatus.WHITE_WINS
    
    # Check if Black wins
    if black_queen and black_queen.board_position == board.apex_position:
        if is_king_in_check(Player.WHITE, board):
            return GameStatus.BLACK_WINS
    
    # Check for checkmate/stalemate
    if has_no_legal_moves(current_player, board):
        if is_king_in_check(current_player, board):
            return GameStatus.CHECKMATE
        else:
            return GameStatus.STALEMATE
    
    # Check if in check
    if is_king_in_check(current_player, board):
        return GameStatus.CHECK
    
    return GameStatus.PLAYING
\end{verbatim}

### Coordinate System Recommendation

Use **axial or offset coordinates** for the diamond grid:

\begin{verbatim}
# Example: 7x7 diamond grid using offset coordinates
# Center apex at (3, 0), player 1 home at (3, 6)

  0 1 2 3 4 5 6
0     . . .       (row 0: 3 spaces)
1   . . . . .     (row 1: 5 spaces)
2 . . . . . . .   (row 2: 7 spaces - widest)
3   . . X . .     (row 3: 5 spaces, X = apex)
4     . . .       (row 4: 3 spaces)
5       .         (row 5: 1 space)
\end{verbatim}

Use Vector2i(x, y) to represent positions. Validate moves by checking if the target coordinate exists in the board\_spaces dictionary.

### Performance Considerations

\begin{itemize}
\item Cache legal moves until board state changes
\item Use signals to notify components of state changes rather than polling
\item For AI, limit search depth to 3-4 moves (alpha-beta pruning recommended)
\item Precompute static board data (neighbor connections, distances to apex)
\end{itemize}

---

## Part 5: Extension Ideas

Once the core game is complete, consider these enhancements:

### Gameplay Variants

\begin{itemize}
\item **Nine-Level 3D Pyramid:** Implement the literal stacked-pyramid version with vertical movement
\item **Fog of War:** Hide opponent pieces until they're adjacent or attacking
\item **Timed Moves:** Add chess clock for competitive play
\item **Custom Piece Sets:** Allow alternate piece configurations
\end{itemize}

### Visual Enhancements

\begin{itemize}
\item **3D Board:** Full 3D environment with camera controls and piece models
\item **Dune Theming:** Add sandstorm effects, Arrakis environment, House sigils
\item **Particle Effects:** Sand particles, glow effects on apex, check warnings
\item **Animated Pieces:** Idle animations, attack animations
\end{itemize}

### Multiplayer

\begin{itemize}
\item **Local Multiplayer:** Hot-seat mode (already included in base implementation)
\item **Online Multiplayer:** Built-in via Roblox networking (Flamework remotes)
\item **Matchmaking:** Ranked play, casual matches
\item **Spectator Mode:** Watch ongoing games
\end{itemize}

### Meta Features

\begin{itemize}
\item **Puzzle Mode:** Pre-set positions with specific win conditions
\item **Campaign:** Series of increasingly difficult AI opponents
\item **Replay System:** Save and watch game replays
\item **Statistics:** Track wins, losses, average moves, favorite pieces
\end{itemize}

---

## References

[1] Dune Wiki. (2026). Cheops. https://dune.fandom.com/wiki/Cheops

[2] Dune Gaming Tools. (2026). Kaitain Cheops Board - Dune Awakening Decorations. https://dune.gaming.tools/buildables/neut_kaitan_cheops_placeable

[3] Reddit. (2024). Cheops Chess Dune: Part Two Custom Ruleset/ Official Release? https://www.reddit.com/r/dune/comments/1c6nayt/cheops_chess_dune_part_two_custom_ruleset/

---

## Appendix A: Quick Reference Card

### Piece Summary

\begin{table}
\begin{tabular}{|l|l|l|}
\hline
Piece & Movement & Special \\
\hline
King (Pyramid) & 1 space any direction & Cannot move into check \\
Queen (Large token) & Any spaces in line & Cannot jump pieces \\
Guard (Small token) & 1 forward, capture diagonal & Promotes at apex area \\
\hline
\end{tabular}
\caption{Piece movement reference}
\end{table}

### Win Condition

$$
\text{Victory} = (\text{Queen at Apex}) \land (\text{Enemy King in Check})
$$

### Development Priority Order

\begin{enumerate}
\item Board data structure and coordinate system
\item Piece movement logic (King, Queen, Guard)
\item Check detection
\item Win condition implementation
\item Basic UI and input handling
\item Visual polish and animation
\item AI opponent (optional)
\end{enumerate}

---

## Document Metadata

**Version:** 1.0  
**Last Updated:** March 24, 2026  
**Author:** Reconstructed from Dune lore and fan analysis  
**Target Platform:** Roblox (roblox-ts + Flamework)  
**License:** Use freely for non-commercial and commercial projects

**Notes for LLM Implementation:**
- This document provides complete context for building the game from scratch
- Follow the task list sequentially for best results
- Prioritize correctness of game rules over visual polish initially
- Test win condition thoroughly—it's the most unique rule
- The diamond board coordinate system requires careful setup but is straightforward once established