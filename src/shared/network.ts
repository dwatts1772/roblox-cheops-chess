import { Networking } from "@flamework/networking";
import {
	GameEvent,
	GameResult,
	PlayerColor,
	SerializedCellPosition,
	SerializedGameState,
	SerializedPlayerAction,
} from "./types";

export type StackMoveMode = "moveAll" | "splitOne";

interface ClientToServerEvents {
	requestMatch(): void;
	submitMove(sessionId: string, action: SerializedPlayerAction): void;
	requestLegalMoves(sessionId: string, pieceId: string): void;
	requestLegalDrops(sessionId: string): void;
	requestLegalStackMoves(sessionId: string, col: number, row: number, mode: StackMoveMode): void;
	offerDraw(sessionId: string): void;
	acceptDraw(sessionId: string): void;
	declineDraw(sessionId: string): void;
	resign(sessionId: string): void;
}

interface ServerToClientEvents {
	matchFound(
		sessionId: string,
		playerColor: PlayerColor,
		opponentName: string,
		initialState: SerializedGameState,
	): void;
	stateUpdated(sessionId: string, newState: SerializedGameState, events: GameEvent[]): void;
	moveRejected(sessionId: string, reason: string): void;
	legalMovesResponse(
		sessionId: string,
		pieceId: string,
		moves: SerializedCellPosition[],
	): void;
	legalDropsResponse(sessionId: string, drops: SerializedCellPosition[]): void;
	legalStackMovesResponse(sessionId: string, col: number, row: number, mode: StackMoveMode, moves: SerializedCellPosition[]): void;
	drawOffered(sessionId: string): void;
	drawDeclined(sessionId: string): void;
	gameEnded(sessionId: string, result: GameResult, winnerColor?: PlayerColor): void;
	opponentDisconnected(sessionId: string): void;
	timerSync(sessionId: string, remainingSeconds: number): void;
	timerExpired(sessionId: string): void;
}

interface ClientToServerFunctions {
	getGameState(sessionId: string): SerializedGameState | undefined;
}

interface ServerToClientFunctions {}

export const GlobalEvents = Networking.createEvent<ClientToServerEvents, ServerToClientEvents>();
export const GlobalFunctions = Networking.createFunction<
	ClientToServerFunctions,
	ServerToClientFunctions
>();
