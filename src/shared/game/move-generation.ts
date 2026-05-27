import { DIRECTIONS_8, MAX_STACK_SIZE } from "../constants";
import {
	getForwardDiagonals,
	getForwardDirections,
	getCellsInDirection,
	isValidCell,
} from "../board/board-geometry";
import {
	cellKey,
	getCellPieces,
	isCellEmpty,
	isCellOwnedBy,
	isCellEnemyOccupied,
} from "../board/board-utils";
import { BoardState, CellPosition, PieceKind, PlayerColor } from "../types";

/**
 * King: 1 space in any 8 directions.
 * Cannot enter a cell occupied by a friendly piece.
 * Cannot enter a cell with an enemy Guard stack of 2+.
 */
export function getKingRawMoves(
	pos: CellPosition,
	board: BoardState,
	player: PlayerColor,
): CellPosition[] {
	const moves: CellPosition[] = [];
	for (const dir of DIRECTIONS_8) {
		const target: CellPosition = { col: pos.col + dir.col, row: pos.row + dir.row };
		if (!isValidCell(target)) continue;
		if (isCellOwnedBy(board, target, player)) continue;

		const targetPieces = getCellPieces(board, target);
		// King cannot attack stacks of 2+
		if (targetPieces.size() >= 2) continue;

		moves.push(target);
	}
	return moves;
}

/**
 * Queen: slides any distance in 8 directions.
 * Stopped by any piece. Can capture first enemy in path.
 */
export function getQueenRawMoves(
	pos: CellPosition,
	board: BoardState,
	player: PlayerColor,
): CellPosition[] {
	const moves: CellPosition[] = [];
	for (const dir of DIRECTIONS_8) {
		const line = getCellsInDirection(pos, dir);
		for (const cell of line) {
			if (isCellOwnedBy(board, cell, player)) break;
			moves.push(cell);
			if (isCellEnemyOccupied(board, cell, player)) break;
		}
	}
	return moves;
}

/**
 * Guard: 1 space in 3 forward directions.
 * - Non-capture: straight forward and forward-diagonals, to empty cells or friendly Guard stacks with room.
 * - Capture: forward-diagonals only, enemy-occupied cells.
 */
export function getGuardRawMoves(
	pos: CellPosition,
	board: BoardState,
	player: PlayerColor,
): CellPosition[] {
	const moves: CellPosition[] = [];
	const forwardDirs = getForwardDirections(player);
	const captureDirs = getForwardDiagonals(player);

	for (const dir of forwardDirs) {
		const target: CellPosition = { col: pos.col + dir.col, row: pos.row + dir.row };
		if (!isValidCell(target)) continue;

		const targetPieces = getCellPieces(board, target);
		const isDiagonal = dir.col !== 0;

		if (targetPieces.size() === 0) {
			// Empty cell: any forward direction (move)
			moves.push(target);
		} else if (targetPieces[0].owner === player) {
			// Friendly: can stack if Guards and room available
			if (
				targetPieces[0].kind === PieceKind.Guard &&
				targetPieces.size() < MAX_STACK_SIZE
			) {
				moves.push(target);
			}
		} else if (isDiagonal) {
			// Enemy on diagonal: capture
			moves.push(target);
		}
		// Enemy on straight-forward: no capture allowed for Guards
	}

	return moves;
}

/**
 * Stack movement: same rules as Guard but for the whole stack.
 * moveAll=true → entire stack moves.
 * moveAll=false → split: one Guard separates and moves.
 */
export function getStackRawMoves(
	pos: CellPosition,
	board: BoardState,
	player: PlayerColor,
	moveAll: boolean,
): CellPosition[] {
	const moves: CellPosition[] = [];
	const forwardDirs = getForwardDirections(player);
	const stackSize = getCellPieces(board, pos).size();

	for (const dir of forwardDirs) {
		const target: CellPosition = { col: pos.col + dir.col, row: pos.row + dir.row };
		if (!isValidCell(target)) continue;

		const targetPieces = getCellPieces(board, target);
		const isDiagonal = dir.col !== 0;

		if (targetPieces.size() === 0) {
			moves.push(target);
		} else if (targetPieces[0].owner === player) {
			// Friendly stacking
			if (targetPieces[0].kind === PieceKind.Guard) {
				const incomingCount = moveAll ? stackSize : 1;
				if (targetPieces.size() + incomingCount <= MAX_STACK_SIZE) {
					moves.push(target);
				}
			}
		} else if (isDiagonal) {
			// Enemy on diagonal: capture
			moves.push(target);
		}
	}

	return moves;
}

/**
 * Dispatches to the correct move generator based on piece kind.
 * For Guards in a stack (stackSize > 1), use getStackRawMoves.
 */
export function getRawMovesForPiece(
	kind: PieceKind,
	pos: CellPosition,
	board: BoardState,
	player: PlayerColor,
): CellPosition[] {
	switch (kind) {
		case PieceKind.King:
			return getKingRawMoves(pos, board, player);
		case PieceKind.Queen:
			return getQueenRawMoves(pos, board, player);
		case PieceKind.Guard: {
			const stackSize = getCellPieces(board, pos).size();
			if (stackSize > 1) {
				// Return union of full-stack and split moves
				const fullMoves = getStackRawMoves(pos, board, player, true);
				const splitMoves = getStackRawMoves(pos, board, player, false);
				// Deduplicate
				const seen = new Set<string>();
				const combined: CellPosition[] = [];
				for (const m of fullMoves) {
					const k = cellKey(m);
					if (!seen.has(k)) {
						seen.add(k);
						combined.push(m);
					}
				}
				for (const m of splitMoves) {
					const k = cellKey(m);
					if (!seen.has(k)) {
						seen.add(k);
						combined.push(m);
					}
				}
				return combined;
			}
			return getGuardRawMoves(pos, board, player);
		}
	}
}

/**
 * Returns all cells that a piece/stack at the given position threatens
 * (for check detection). This differs from raw moves in that it only
 * considers attack squares, not movement-only squares.
 */
export function getThreatenedCells(
	kind: PieceKind,
	pos: CellPosition,
	board: BoardState,
	player: PlayerColor,
): CellPosition[] {
	switch (kind) {
		case PieceKind.King: {
			const cells: CellPosition[] = [];
			for (const dir of DIRECTIONS_8) {
				const target: CellPosition = { col: pos.col + dir.col, row: pos.row + dir.row };
				if (isValidCell(target)) cells.push(target);
			}
			return cells;
		}
		case PieceKind.Queen: {
			const cells: CellPosition[] = [];
			for (const dir of DIRECTIONS_8) {
				const line = getCellsInDirection(pos, dir);
				for (const cell of line) {
					cells.push(cell);
					if (!isCellEmpty(board, cell)) break;
				}
			}
			return cells;
		}
		case PieceKind.Guard: {
			// Guards threaten only on forward diagonals
			const diags = getForwardDiagonals(player);
			const cells: CellPosition[] = [];
			for (const dir of diags) {
				const target: CellPosition = { col: pos.col + dir.col, row: pos.row + dir.row };
				if (isValidCell(target)) cells.push(target);
			}
			return cells;
		}
	}
}
