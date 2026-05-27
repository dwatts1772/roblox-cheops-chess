import {
	BOARD_SIZE,
	DIRECTIONS_8,
	WHITE_FORWARD_DIRECTIONS,
	BLACK_FORWARD_DIRECTIONS,
	WHITE_FORWARD_DIAGONALS,
	BLACK_FORWARD_DIAGONALS,
	CELL_SIZE,
	isWhiteBackRows,
	isBlackBackRows,
	isWhitePromotionRow,
	isBlackPromotionRow,
} from "../constants";
import { CellPosition, PlayerColor } from "../types";

export function isValidCell(pos: CellPosition): boolean {
	return pos.col >= 0 && pos.col < BOARD_SIZE && pos.row >= 0 && pos.row < BOARD_SIZE;
}

export function getNeighbors(pos: CellPosition): CellPosition[] {
	const neighbors: CellPosition[] = [];
	for (const dir of DIRECTIONS_8) {
		const neighbor: CellPosition = { col: pos.col + dir.col, row: pos.row + dir.row };
		if (isValidCell(neighbor)) {
			neighbors.push(neighbor);
		}
	}
	return neighbors;
}

export function getDirection(from: CellPosition, to: CellPosition): CellPosition | undefined {
	const dc = to.col - from.col;
	const dr = to.row - from.row;
	if (dc === 0 && dr === 0) return undefined;

	const absDc = math.abs(dc);
	const absDr = math.abs(dr);

	// Straight line: cardinal or diagonal
	if (dc === 0 || dr === 0 || absDc === absDr) {
		return {
			col: dc === 0 ? 0 : dc > 0 ? 1 : -1,
			row: dr === 0 ? 0 : dr > 0 ? 1 : -1,
		};
	}
	return undefined;
}

export function getCellsInDirection(from: CellPosition, direction: CellPosition): CellPosition[] {
	const cells: CellPosition[] = [];
	let current: CellPosition = { col: from.col + direction.col, row: from.row + direction.row };
	while (isValidCell(current)) {
		cells.push(current);
		current = { col: current.col + direction.col, row: current.row + direction.row };
	}
	return cells;
}

export function getCellsInPath(from: CellPosition, to: CellPosition): CellPosition[] {
	const dir = getDirection(from, to);
	if (dir === undefined) return [];

	const cells: CellPosition[] = [];
	let current: CellPosition = { col: from.col + dir.col, row: from.row + dir.row };
	while (isValidCell(current) && (current.col !== to.col || current.row !== to.row)) {
		cells.push(current);
		current = { col: current.col + dir.col, row: current.row + dir.row };
	}
	return cells;
}

export function getForwardDirections(player: PlayerColor): readonly CellPosition[] {
	return player === PlayerColor.White ? WHITE_FORWARD_DIRECTIONS : BLACK_FORWARD_DIRECTIONS;
}

export function getForwardDiagonals(player: PlayerColor): readonly CellPosition[] {
	return player === PlayerColor.White ? WHITE_FORWARD_DIAGONALS : BLACK_FORWARD_DIAGONALS;
}

export function isPromotionCell(pos: CellPosition, player: PlayerColor): boolean {
	return player === PlayerColor.White ? isWhitePromotionRow(pos) : isBlackPromotionRow(pos);
}

export function isBackTwoRows(pos: CellPosition, player: PlayerColor): boolean {
	return player === PlayerColor.White ? isWhiteBackRows(pos) : isBlackBackRows(pos);
}

/**
 * Converts grid coordinates to 3D world position.
 * The 7x7 grid is rotated 45 degrees to form a diamond layout.
 */
export function gridToWorld(pos: CellPosition): Vector3 {
	const centerOffset = (BOARD_SIZE - 1) / 2;
	const cx = pos.col - centerOffset;
	const cy = pos.row - centerOffset;

	const worldX = (cx - cy) * CELL_SIZE * 0.707;
	const worldZ = (cx + cy) * CELL_SIZE * 0.707;
	return new Vector3(worldX, 0, worldZ);
}

export function cellsEqual(a: CellPosition, b: CellPosition): boolean {
	return a.col === b.col && a.row === b.row;
}

export function oppositeColor(color: PlayerColor): PlayerColor {
	return color === PlayerColor.White ? PlayerColor.Black : PlayerColor.White;
}
