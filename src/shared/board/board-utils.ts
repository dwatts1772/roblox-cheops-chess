import {
	BOARD_SIZE,
	INITIAL_BOWL_COUNT,
	WHITE_STARTING_PIECES,
	BLACK_STARTING_PIECES,
} from "../constants";
import {
	BoardState,
	CellPosition,
	CellState,
	GamePhase,
	GameState,
	PieceData,
	PieceKind,
	PlayerColor,
	PlayerState,
	SerializedBoardState,
	SerializedGameState,
} from "../types";
import { isValidCell } from "./board-geometry";

export function cellKey(pos: CellPosition): string {
	return `${pos.col},${pos.row}`;
}

export function parseKey(key: string): CellPosition {
	const parts = key.split(",");
	return { col: tonumber(parts[0])!, row: tonumber(parts[1])! };
}

export function createEmptyBoard(): BoardState {
	const cells = new Map<string, CellState>();
	for (let col = 0; col < BOARD_SIZE; col++) {
		for (let row = 0; row < BOARD_SIZE; row++) {
			const pos: CellPosition = { col, row };
			if (isValidCell(pos)) {
				cells.set(cellKey(pos), { pieces: [] });
			}
		}
	}
	return { cells };
}

export function createInitialBoardState(): BoardState {
	const board = createEmptyBoard();

	for (const entry of WHITE_STARTING_PIECES) {
		const key = cellKey(entry.pos);
		const cell = board.cells.get(key);
		if (cell) {
			cell.pieces.push({ ...entry.piece });
		}
	}

	for (const entry of BLACK_STARTING_PIECES) {
		const key = cellKey(entry.pos);
		const cell = board.cells.get(key);
		if (cell) {
			cell.pieces.push({ ...entry.piece });
		}
	}

	return board;
}

function createPlayerState(color: PlayerColor): PlayerState {
	return {
		color,
		bowlCount: INITIAL_BOWL_COUNT,
		capturedPieces: [],
	};
}

export function createInitialGameState(): GameState {
	return {
		board: createInitialBoardState(),
		white: createPlayerState(PlayerColor.White),
		black: createPlayerState(PlayerColor.Black),
		currentTurn: PlayerColor.White,
		turnNumber: 1,
		phase: GamePhase.Playing,
		positionHistory: [],
	};
}

export function getPlayerState(state: GameState, color: PlayerColor): PlayerState {
	return color === PlayerColor.White ? state.white : state.black;
}

export function getCellPieces(board: BoardState, pos: CellPosition): PieceData[] {
	const cell = board.cells.get(cellKey(pos));
	return cell ? cell.pieces : [];
}

export function setCellPieces(board: BoardState, pos: CellPosition, pieces: PieceData[]): void {
	const key = cellKey(pos);
	const cell = board.cells.get(key);
	if (cell) {
		cell.pieces = pieces;
	}
}

export function addPieceToCell(board: BoardState, pos: CellPosition, piece: PieceData): void {
	const key = cellKey(pos);
	const cell = board.cells.get(key);
	if (cell) {
		cell.pieces.push(piece);
	}
}

export function removePieceFromCell(
	board: BoardState,
	pos: CellPosition,
	pieceId: string,
): PieceData | undefined {
	const key = cellKey(pos);
	const cell = board.cells.get(key);
	if (!cell) return undefined;

	const idx = cell.pieces.findIndex((p) => p.id === pieceId);
	if (idx === -1) return undefined;

	const removed = cell.pieces[idx];
	const newPieces: PieceData[] = [];
	for (let i = 0; i < cell.pieces.size(); i++) {
		if (i !== idx) newPieces.push(cell.pieces[i]);
	}
	cell.pieces = newPieces;
	return removed;
}

export function findPiece(
	board: BoardState,
	pieceId: string,
): { pos: CellPosition; piece: PieceData } | undefined {
	for (const [key, cell] of board.cells) {
		for (const piece of cell.pieces) {
			if (piece.id === pieceId) {
				return { pos: parseKey(key), piece };
			}
		}
	}
	return undefined;
}

export function findKing(board: BoardState, player: PlayerColor): CellPosition | undefined {
	for (const [key, cell] of board.cells) {
		for (const piece of cell.pieces) {
			if (piece.kind === PieceKind.King && piece.owner === player) {
				return parseKey(key);
			}
		}
	}
	return undefined;
}

export function findQueens(board: BoardState, player: PlayerColor): CellPosition[] {
	const positions: CellPosition[] = [];
	for (const [key, cell] of board.cells) {
		for (const piece of cell.pieces) {
			if (piece.kind === PieceKind.Queen && piece.owner === player) {
				positions.push(parseKey(key));
			}
		}
	}
	return positions;
}

export function getPlayerPieces(
	board: BoardState,
	player: PlayerColor,
): Array<{ pos: CellPosition; piece: PieceData }> {
	const result: Array<{ pos: CellPosition; piece: PieceData }> = [];
	for (const [key, cell] of board.cells) {
		for (const piece of cell.pieces) {
			if (piece.owner === player) {
				result.push({ pos: parseKey(key), piece });
			}
		}
	}
	return result;
}

export function cloneBoardState(board: BoardState): BoardState {
	const newCells = new Map<string, CellState>();
	for (const [key, cell] of board.cells) {
		newCells.set(key, {
			pieces: cell.pieces.map((p) => ({ ...p })),
		});
	}
	return { cells: newCells };
}

export function cloneGameState(state: GameState): GameState {
	return {
		board: cloneBoardState(state.board),
		white: {
			...state.white,
			capturedPieces: state.white.capturedPieces.map((p) => ({ ...p })),
		},
		black: {
			...state.black,
			capturedPieces: state.black.capturedPieces.map((p) => ({ ...p })),
		},
		currentTurn: state.currentTurn,
		turnNumber: state.turnNumber,
		phase: state.phase,
		result: state.result,
		isInCheck: state.isInCheck,
		positionHistory: [...state.positionHistory],
	};
}

export function serializeGameState(state: GameState): SerializedGameState {
	const cells: SerializedBoardState["cells"] = [];
	for (const [key, cell] of state.board.cells) {
		if (cell.pieces.size() > 0) {
			cells.push({ key, pieces: cell.pieces.map((p) => ({ ...p })) });
		}
	}

	return {
		board: { cells },
		white: { ...state.white, capturedPieces: [...state.white.capturedPieces] },
		black: { ...state.black, capturedPieces: [...state.black.capturedPieces] },
		currentTurn: state.currentTurn,
		turnNumber: state.turnNumber,
		phase: state.phase,
		result: state.result,
		isInCheck: state.isInCheck,
		positionHistory: [...state.positionHistory],
	};
}

export function deserializeGameState(data: SerializedGameState): GameState {
	const cells = new Map<string, CellState>();
	// Initialize all cells as empty
	for (let col = 0; col < BOARD_SIZE; col++) {
		for (let row = 0; row < BOARD_SIZE; row++) {
			cells.set(cellKey({ col, row }), { pieces: [] });
		}
	}
	// Fill in pieces from serialized data
	for (const entry of data.board.cells) {
		cells.set(entry.key, { pieces: [...entry.pieces] });
	}

	return {
		board: { cells },
		white: { ...data.white, capturedPieces: [...data.white.capturedPieces] },
		black: { ...data.black, capturedPieces: [...data.black.capturedPieces] },
		currentTurn: data.currentTurn,
		turnNumber: data.turnNumber,
		phase: data.phase,
		result: data.result,
		isInCheck: data.isInCheck,
		positionHistory: [...data.positionHistory],
	};
}

export function isCellEmpty(board: BoardState, pos: CellPosition): boolean {
	const pieces = getCellPieces(board, pos);
	return pieces.size() === 0;
}

export function isCellOwnedBy(board: BoardState, pos: CellPosition, player: PlayerColor): boolean {
	const pieces = getCellPieces(board, pos);
	return pieces.size() > 0 && pieces[0].owner === player;
}

export function isCellEnemyOccupied(
	board: BoardState,
	pos: CellPosition,
	player: PlayerColor,
): boolean {
	const pieces = getCellPieces(board, pos);
	return pieces.size() > 0 && pieces[0].owner !== player;
}

export function getStackSize(board: BoardState, pos: CellPosition): number {
	return getCellPieces(board, pos).size();
}

export function canStackAcceptGuard(board: BoardState, pos: CellPosition): boolean {
	const pieces = getCellPieces(board, pos);
	if (pieces.size() === 0) return true;
	if (pieces[0].kind !== PieceKind.Guard) return false;
	return pieces.size() < 3;
}

export function sliceArray<T extends defined>(arr: T[], start: number, stopAt?: number): T[] {
	const result: T[] = [];
	const limit = stopAt !== undefined ? math.min(stopAt, arr.size()) : arr.size();
	for (let i = start; i < limit; i++) {
		result.push(arr[i]);
	}
	return result;
}
