import { CellPosition, PieceData, PieceKind, PlayerColor } from "./types";

export const BOARD_SIZE = 7;
export const APEX: CellPosition = { col: 3, row: 3 };
export const MAX_STACK_SIZE = 3;
export const INITIAL_BOWL_COUNT = 6;

export const DIRECTIONS_8: readonly CellPosition[] = [
	{ col: 0, row: -1 }, // N
	{ col: 1, row: -1 }, // NE
	{ col: 1, row: 0 }, // E
	{ col: 1, row: 1 }, // SE
	{ col: 0, row: 1 }, // S
	{ col: -1, row: 1 }, // SW
	{ col: -1, row: 0 }, // W
	{ col: -1, row: -1 }, // NW
];

// White moves toward row 0 (up), Black moves toward row 6 (down)
export const WHITE_FORWARD_DIRECTIONS: readonly CellPosition[] = [
	{ col: -1, row: -1 }, // forward-left
	{ col: 0, row: -1 }, // straight forward
	{ col: 1, row: -1 }, // forward-right
];

export const BLACK_FORWARD_DIRECTIONS: readonly CellPosition[] = [
	{ col: -1, row: 1 }, // forward-left
	{ col: 0, row: 1 }, // straight forward
	{ col: 1, row: 1 }, // forward-right
];

export const WHITE_FORWARD_DIAGONALS: readonly CellPosition[] = [
	{ col: -1, row: -1 },
	{ col: 1, row: -1 },
];

export const BLACK_FORWARD_DIAGONALS: readonly CellPosition[] = [
	{ col: -1, row: 1 },
	{ col: 1, row: 1 },
];

function makePiece(id: string, kind: PieceKind, owner: PlayerColor): PieceData {
	return { id, kind, owner };
}

// White starts at bottom (high rows), Black at top (low rows)
// King at center of back edge, Queen one right, 2 Guards flanking
export const WHITE_STARTING_PIECES: readonly { pos: CellPosition; piece: PieceData }[] = [
	{ pos: { col: 3, row: 6 }, piece: makePiece("w-king", PieceKind.King, PlayerColor.White) },
	{ pos: { col: 4, row: 6 }, piece: makePiece("w-queen", PieceKind.Queen, PlayerColor.White) },
	{ pos: { col: 2, row: 6 }, piece: makePiece("w-guard-1", PieceKind.Guard, PlayerColor.White) },
	{ pos: { col: 5, row: 6 }, piece: makePiece("w-guard-2", PieceKind.Guard, PlayerColor.White) },
];

export const BLACK_STARTING_PIECES: readonly { pos: CellPosition; piece: PieceData }[] = [
	{ pos: { col: 3, row: 0 }, piece: makePiece("b-king", PieceKind.King, PlayerColor.Black) },
	{ pos: { col: 2, row: 0 }, piece: makePiece("b-queen", PieceKind.Queen, PlayerColor.Black) },
	{ pos: { col: 4, row: 0 }, piece: makePiece("b-guard-1", PieceKind.Guard, PlayerColor.Black) },
	{ pos: { col: 1, row: 0 }, piece: makePiece("b-guard-2", PieceKind.Guard, PlayerColor.Black) },
];

// Bowl piece templates (Guards 3-8 for each player, deployed via drop)
export function createBowlGuardId(owner: PlayerColor, index: number): string {
	const prefix = owner === PlayerColor.White ? "w" : "b";
	return `${prefix}-guard-${index}`;
}

// White's back two rows: rows 5 and 6
export function isWhiteBackRows(pos: CellPosition): boolean {
	return pos.row >= 5;
}

// Black's back two rows: rows 0 and 1
export function isBlackBackRows(pos: CellPosition): boolean {
	return pos.row <= 1;
}

// White promotes at Black's back edge (row 0)
export function isWhitePromotionRow(pos: CellPosition): boolean {
	return pos.row === 0;
}

// Black promotes at White's back edge (row 6)
export function isBlackPromotionRow(pos: CellPosition): boolean {
	return pos.row === 6;
}

export const CELL_SIZE = 4;
export const CELL_HEIGHT = 0.5;

export const PLATFORM_SIZE = new Vector3(20, 1, 10);
export const WHITE_PLATFORM_POS = new Vector3(0, -0.5, 28);
export const BLACK_PLATFORM_POS = new Vector3(0, -0.5, -28);
export const WHITE_SPAWN_POS = new Vector3(0, 3, 28);
export const BLACK_SPAWN_POS = new Vector3(0, 3, -28);
export const BOARD_CENTER = new Vector3(0, 0, 0);
