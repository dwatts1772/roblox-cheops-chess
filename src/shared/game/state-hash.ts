import { BOARD_SIZE } from "../constants";
import { cellKey } from "../board/board-utils";
import { GameState } from "../types";

/**
 * Produces a deterministic string hash of the board state for threefold repetition detection.
 * Includes: all piece positions, types, stack compositions, and current turn.
 */
export function hashBoardState(state: GameState): string {
	const parts: string[] = [];

	// Sort cells by key for deterministic ordering
	const sortedKeys: string[] = [];
	for (let col = 0; col < BOARD_SIZE; col++) {
		for (let row = 0; row < BOARD_SIZE; row++) {
			sortedKeys.push(cellKey({ col, row }));
		}
	}

	for (const key of sortedKeys) {
		const cell = state.board.cells.get(key);
		if (cell && cell.pieces.size() > 0) {
			const pieceStr = cell.pieces
				.map((p) => `${string.sub(p.owner, 1, 1)}${string.sub(p.kind, 1, 1)}`)
				.join("");
			parts.push(`${key}:${pieceStr}`);
		}
	}

	parts.push(`t:${state.currentTurn}`);
	parts.push(`bw:${state.white.bowlCount}`);
	parts.push(`bb:${state.black.bowlCount}`);

	return parts.join("|");
}

/**
 * Checks if the current position has occurred `threshold` times in history.
 */
export function isThreefoldRepetition(state: GameState, threshold = 3): boolean {
	const currentHash = hashBoardState(state);
	let count = 0;
	for (const hash of state.positionHistory) {
		if (hash === currentHash) {
			count++;
			if (count >= threshold) return true;
		}
	}
	return false;
}
