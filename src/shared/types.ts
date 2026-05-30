export enum PlayerColor {
	White = "White",
	Black = "Black",
}

export enum PieceKind {
	King = "King",
	Queen = "Queen",
	Guard = "Guard",
}

export enum GamePhase {
	WaitingForPlayers = "WaitingForPlayers",
	Playing = "Playing",
	Finished = "Finished",
}

export enum GameResult {
	WhiteCheops = "WhiteCheops",
	BlackCheops = "BlackCheops",
	WhiteCheckmate = "WhiteCheckmate",
	BlackCheckmate = "BlackCheckmate",
	Stalemate = "Stalemate",
	ThreefoldRepetition = "ThreefoldRepetition",
	DrawByAgreement = "DrawByAgreement",
}

export enum MoveType {
	Move = "Move",
	Drop = "Drop",
	SplitMove = "SplitMove",
}

export interface CellPosition {
	col: number;
	row: number;
}

export interface PieceData {
	id: string;
	kind: PieceKind;
	owner: PlayerColor;
}

export interface CellState {
	pieces: PieceData[];
}

export interface BoardState {
	cells: Map<string, CellState>;
}

export interface PlayerState {
	color: PlayerColor;
	bowlCount: number;
	capturedPieces: PieceData[];
}

export interface GameState {
	board: BoardState;
	white: PlayerState;
	black: PlayerState;
	currentTurn: PlayerColor;
	turnNumber: number;
	phase: GamePhase;
	result?: GameResult;
	isInCheck?: PlayerColor;
	positionHistory: string[];
}

export interface MoveIntent {
	type: MoveType.Move;
	pieceId: string;
	from: CellPosition;
	to: CellPosition;
}

export interface DropIntent {
	type: MoveType.Drop;
	targetCell: CellPosition;
}

export interface SplitMoveIntent {
	type: MoveType.SplitMove;
	from: CellPosition;
	to: CellPosition;
}

export type PlayerAction = MoveIntent | DropIntent | SplitMoveIntent;

export interface PieceMovedEvent {
	type: "moved";
	pieceId: string;
	from: CellPosition;
	to: CellPosition;
}

export interface PieceCapturedEvent {
	type: "captured";
	piece: PieceData;
	at: CellPosition;
	by: PieceData;
}

export interface StackCombatEvent {
	type: "stackCombat";
	at: CellPosition;
	attackerLost: number;
	defenderLost: number;
}

export interface GuardDroppedEvent {
	type: "dropped";
	owner: PlayerColor;
	at: CellPosition;
}

export interface GuardPromotedEvent {
	type: "promoted";
	at: CellPosition;
	owner: PlayerColor;
}

export interface CheckDeclaredEvent {
	type: "check";
	king: PlayerColor;
}

export interface GameOverEvent {
	type: "gameOver";
	result: GameResult;
}

export type GameEvent =
	| PieceMovedEvent
	| PieceCapturedEvent
	| StackCombatEvent
	| GuardDroppedEvent
	| GuardPromotedEvent
	| CheckDeclaredEvent
	| GameOverEvent;

// Network-safe serialized types (arrays instead of Maps)
export interface SerializedCellEntry {
	key: string;
	pieces: PieceData[];
}

export interface SerializedBoardState {
	cells: SerializedCellEntry[];
}

export interface SerializedGameState {
	board: SerializedBoardState;
	white: PlayerState;
	black: PlayerState;
	currentTurn: PlayerColor;
	turnNumber: number;
	phase: GamePhase;
	result?: GameResult;
	isInCheck?: PlayerColor;
	positionHistory: string[];
}

export interface SerializedCellPosition {
	col: number;
	row: number;
}

export type SerializedPlayerAction = PlayerAction;

export interface TimerConfig {
	enabled: boolean;
	moveTimeSeconds: number;
}
