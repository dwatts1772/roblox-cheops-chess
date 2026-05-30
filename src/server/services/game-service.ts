import { Service, OnStart } from "@flamework/core";
import { Players } from "@rbxts/services";
import { BoardService } from "./board-service";
import { MoveValidationService } from "./move-validation-service";
import { PlayerPlatformService } from "./player-platform-service";
import { TimerService } from "./timer-service";
import { GlobalEvents, GlobalFunctions, StackMoveMode } from "shared/network";
import { createBowlGuardId } from "shared/constants";
import { isPromotionCell, oppositeColor } from "shared/board/board-geometry";
import {
	createInitialGameState,
	findPiece,
	getCellPieces,
	getPlayerState,
	serializeGameState,
} from "shared/board/board-utils";
import { hashBoardState } from "shared/game/state-hash";
import {
	GameEvent,
	CellPosition,
	GamePhase,
	GameResult,
	GameState,
	MoveType,
	PieceKind,
	PlayerColor,
	SerializedPlayerAction,
	TimerConfig,
} from "shared/types";

interface GameSession {
	sessionId: string;
	white: Player;
	black: Player;
	state: GameState;
	drawOfferedBy?: PlayerColor;
	nextGuardIndex: Map<PlayerColor, number>;
}

@Service()
export class GameService implements OnStart {
	private sessions = new Map<string, GameSession>();
	private playerSessions = new Map<number, string>();

	private readonly timerConfig: TimerConfig = { enabled: true, moveTimeSeconds: 60 };

	constructor(
		private boardService: BoardService,
		private moveValidation: MoveValidationService,
		private playerPlatformService: PlayerPlatformService,
		private timerService: TimerService,
	) {}

	onStart(): void {
		const server = GlobalEvents.createServer({});
		const functions = GlobalFunctions.createServer({});

		server.submitMove.connect((player, sessionId, action) => {
			this.handleMove(player, sessionId, action);
		});

		server.requestLegalMoves.connect((player, sessionId, pieceId) => {
			this.handleLegalMoves(player, sessionId, pieceId);
		});

		server.requestLegalDrops.connect((player, sessionId) => {
			this.handleLegalDrops(player, sessionId);
		});

		server.requestLegalStackMoves.connect((player, sessionId, col, row, mode) => {
			this.handleLegalStackMoves(player, sessionId, { col, row }, mode === "moveAll");
		});

		server.resign.connect((player, sessionId) => {
			this.handleResign(player, sessionId);
		});

		server.offerDraw.connect((player, sessionId) => {
			this.handleDrawOffer(player, sessionId);
		});

		server.acceptDraw.connect((player, sessionId) => {
			this.handleDrawAccept(player, sessionId);
		});

		server.declineDraw.connect((player, sessionId) => {
			this.handleDrawDecline(player, sessionId);
		});

		functions.getGameState.setCallback((player, sessionId) => {
			const session = this.sessions.get(sessionId);
			if (!session) return undefined;
			return serializeGameState(session.state);
		});

		Players.PlayerRemoving.Connect((player) => {
			this.handlePlayerLeave(player);
		});

		this.timerService.onExpired((sessionId, expiredPlayer) => {
			this.handleTimerExpired(sessionId, expiredPlayer as PlayerColor);
		});
	}

	createGame(sessionId: string, white: Player, black: Player): void {
		const state = createInitialGameState();
		const session: GameSession = {
			sessionId,
			white,
			black,
			state,
			nextGuardIndex: new Map<PlayerColor, number>([
				[PlayerColor.White, 3],
				[PlayerColor.Black, 3],
			]),
		};

		this.sessions.set(sessionId, session);
		this.playerSessions.set(white.UserId, sessionId);
		this.playerSessions.set(black.UserId, sessionId);

		this.playerPlatformService.setupPlatforms(sessionId, white, black);

		const serialized = serializeGameState(state);
		const server = GlobalEvents.createServer({});
		server.matchFound.fire(white, sessionId, PlayerColor.White, black.Name, serialized);
		server.matchFound.fire(black, sessionId, PlayerColor.Black, white.Name, serialized);

		this.timerService.startTimer(sessionId, this.timerConfig, PlayerColor.White, white, black);
	}

	private getSession(sessionId: string): GameSession | undefined {
		return this.sessions.get(sessionId);
	}

	private getColorForPlayer(session: GameSession, player: Player): PlayerColor | undefined {
		if (player.UserId === session.white.UserId) return PlayerColor.White;
		if (player.UserId === session.black.UserId) return PlayerColor.Black;
		return undefined;
	}

	private getPlayerForColor(session: GameSession, color: PlayerColor): Player {
		return color === PlayerColor.White ? session.white : session.black;
	}

	private fireToSession(eventName: string, session: GameSession, ...args: unknown[]): void {
		const server = GlobalEvents.createServer({});
		const eventMap = server as unknown as Record<string, { fire(player: Player, ...args: unknown[]): void }>;
		eventMap[eventName].fire(session.white, ...args);
		eventMap[eventName].fire(session.black, ...args);
	}

	private handleMove(player: Player, sessionId: string, action: SerializedPlayerAction): void {
		const session = this.getSession(sessionId);
		if (!session || session.state.phase !== GamePhase.Playing) return;

		const color = this.getColorForPlayer(session, player);
		if (color === undefined) return;

		const validationError = this.moveValidation.validateAction(session.state, color, action);
		if (validationError !== undefined) {
			const server = GlobalEvents.createServer({});
			server.moveRejected.fire(player, sessionId, validationError);
			return;
		}

		const allEvents: GameEvent[] = [];
		const server = GlobalEvents.createServer({});

		switch (action.type) {
			case MoveType.Move: {
				const found = findPiece(session.state.board, action.pieceId);
				if (!found) return;

				const { board, events } = this.boardService.movePiece(
					session.state.board,
					action.from,
					action.to,
				);
				session.state.board = board;
				for (const e of events) allEvents.push(e);

				const movedPieces = getCellPieces(board, action.to);
				if (movedPieces.size() > 0) {
					const movedPiece = movedPieces.find((p) => p.id === action.pieceId);
					if (
						movedPiece &&
						movedPiece.kind === PieceKind.Guard &&
						isPromotionCell(action.to, color)
					) {
						const promo = this.boardService.promotePiece(
							session.state.board,
							action.to,
							color,
						);
						session.state.board = promo.board;
						for (const e of promo.events) allEvents.push(e);
					}
				}
				break;
			}
			case MoveType.Drop: {
				const playerState = getPlayerState(session.state, color);
				const guardIndex = session.nextGuardIndex.get(color) ?? 3;
				const guardId = createBowlGuardId(color, guardIndex);
				session.nextGuardIndex.set(color, guardIndex + 1);

				const { board, events } = this.boardService.dropGuard(
					session.state.board,
					color,
					action.targetCell,
					guardId,
				);
				session.state.board = board;
				playerState.bowlCount -= 1;
				for (const e of events) allEvents.push(e);
				break;
			}
			case MoveType.SplitMove: {
				const { board, events } = this.boardService.moveStack(
					session.state.board,
					action.from,
					action.to,
					false,
				);
				session.state.board = board;
				for (const e of events) allEvents.push(e);

				const splitPieces = getCellPieces(board, action.to);
				for (const sp of splitPieces) {
					if (
						sp.kind === PieceKind.Guard &&
						sp.owner === color &&
						isPromotionCell(action.to, color)
					) {
						const promo = this.boardService.promotePiece(
							session.state.board,
							action.to,
							color,
						);
						session.state.board = promo.board;
						for (const e of promo.events) allEvents.push(e);
						break;
					}
				}
				break;
			}
		}

		for (const evt of allEvents) {
			if (evt.type === "captured") {
				const capturingColor = oppositeColor(evt.piece.owner);
				const capturer = getPlayerState(session.state, capturingColor);
				capturer.capturedPieces.push(evt.piece);
			}
		}

		const enemy = oppositeColor(color);
		if (this.moveValidation.isInCheck(session.state.board, enemy)) {
			session.state.isInCheck = enemy;
			allEvents.push({ type: "check", king: enemy });
		} else {
			session.state.isInCheck = undefined;
		}

		session.state.currentTurn = enemy;
		session.state.turnNumber += 1;
		this.timerService.resetForTurn(sessionId, enemy);

		const posHash = hashBoardState(session.state);
		session.state.positionHistory.push(posHash);

		const result = this.moveValidation.checkGameResult(session.state);
		if (result !== undefined) {
			session.state.phase = GamePhase.Finished;
			session.state.result = result;
			allEvents.push({ type: "gameOver", result });

			const winnerColor = this.getWinnerColor(result);
			const serialized = serializeGameState(session.state);
			server.stateUpdated.fire(session.white, sessionId, serialized, allEvents);
			server.stateUpdated.fire(session.black, sessionId, serialized, allEvents);
			server.gameEnded.fire(session.white, sessionId, result, winnerColor);
			server.gameEnded.fire(session.black, sessionId, result, winnerColor);
			this.cleanupSession(sessionId);
			return;
		}

		const serialized = serializeGameState(session.state);
		server.stateUpdated.fire(session.white, sessionId, serialized, allEvents);
		server.stateUpdated.fire(session.black, sessionId, serialized, allEvents);

		session.drawOfferedBy = undefined;
	}

	private handleLegalMoves(player: Player, sessionId: string, pieceId: string): void {
		const session = this.getSession(sessionId);
		if (!session) return;

		const moves = this.moveValidation.getLegalMoves(session.state, pieceId);
		const server = GlobalEvents.createServer({});
		server.legalMovesResponse.fire(player, sessionId, pieceId, moves);
	}

	private handleLegalStackMoves(
		player: Player,
		sessionId: string,
		from: CellPosition,
		moveAll: boolean,
	): void {
		const session = this.getSession(sessionId);
		if (!session) return;

		const moves = this.moveValidation.getLegalStackMoves(session.state, from, moveAll);
		const mode: StackMoveMode = moveAll ? "moveAll" : "splitOne";
		const server = GlobalEvents.createServer({});
		server.legalStackMovesResponse.fire(player, sessionId, from.col, from.row, mode, moves);
	}

	private handleLegalDrops(player: Player, sessionId: string): void {
		const session = this.getSession(sessionId);
		if (!session) return;

		const color = this.getColorForPlayer(session, player);
		if (color === undefined) return;

		const drops = this.moveValidation.getLegalDrops(session.state, color);
		const server = GlobalEvents.createServer({});
		server.legalDropsResponse.fire(player, sessionId, drops);
	}

	private handleResign(player: Player, sessionId: string): void {
		const session = this.getSession(sessionId);
		if (!session || session.state.phase !== GamePhase.Playing) return;

		const color = this.getColorForPlayer(session, player);
		if (color === undefined) return;

		const result =
			color === PlayerColor.White ? GameResult.BlackCheckmate : GameResult.WhiteCheckmate;
		session.state.phase = GamePhase.Finished;
		session.state.result = result;

		const winnerColor = oppositeColor(color);
		const server = GlobalEvents.createServer({});
		server.gameEnded.fire(session.white, sessionId, result, winnerColor);
		server.gameEnded.fire(session.black, sessionId, result, winnerColor);
		this.cleanupSession(sessionId);
	}

	private handleDrawOffer(player: Player, sessionId: string): void {
		const session = this.getSession(sessionId);
		if (!session || session.state.phase !== GamePhase.Playing) return;

		const color = this.getColorForPlayer(session, player);
		if (color === undefined) return;

		session.drawOfferedBy = color;
		const opponent = this.getPlayerForColor(session, oppositeColor(color));
		const server = GlobalEvents.createServer({});
		server.drawOffered.fire(opponent, sessionId);
	}

	private handleDrawAccept(player: Player, sessionId: string): void {
		const session = this.getSession(sessionId);
		if (!session || session.state.phase !== GamePhase.Playing) return;

		const color = this.getColorForPlayer(session, player);
		if (color === undefined || session.drawOfferedBy === color) return;

		session.state.phase = GamePhase.Finished;
		session.state.result = GameResult.DrawByAgreement;

		const server = GlobalEvents.createServer({});
		server.gameEnded.fire(session.white, sessionId, GameResult.DrawByAgreement);
		server.gameEnded.fire(session.black, sessionId, GameResult.DrawByAgreement);
		this.cleanupSession(sessionId);
	}

	private handleDrawDecline(player: Player, sessionId: string): void {
		const session = this.getSession(sessionId);
		if (!session) return;

		const color = this.getColorForPlayer(session, player);
		if (color === undefined) return;

		session.drawOfferedBy = undefined;
		const opponent = this.getPlayerForColor(session, oppositeColor(color));
		const server = GlobalEvents.createServer({});
		server.drawDeclined.fire(opponent, sessionId);
	}

	private handlePlayerLeave(player: Player): void {
		const sessionId = this.playerSessions.get(player.UserId);
		if (!sessionId) return;

		const session = this.getSession(sessionId);
		if (!session || session.state.phase !== GamePhase.Playing) return;

		const color = this.getColorForPlayer(session, player);
		if (color === undefined) return;

		const opponent = this.getPlayerForColor(session, oppositeColor(color));
		const server = GlobalEvents.createServer({});
		server.opponentDisconnected.fire(opponent, sessionId);

		session.state.phase = GamePhase.Finished;
		this.cleanupSession(sessionId);
	}

	private handleTimerExpired(sessionId: string, expiredPlayer: PlayerColor): void {
		const session = this.getSession(sessionId);
		if (!session || session.state.phase !== GamePhase.Playing) return;

		const result =
			expiredPlayer === PlayerColor.White ? GameResult.BlackCheckmate : GameResult.WhiteCheckmate;
		session.state.phase = GamePhase.Finished;
		session.state.result = result;

		const winnerColor = oppositeColor(expiredPlayer);
		const server = GlobalEvents.createServer({});
		server.gameEnded.fire(session.white, sessionId, result, winnerColor);
		server.gameEnded.fire(session.black, sessionId, result, winnerColor);
		this.cleanupSession(sessionId);
	}

	private getWinnerColor(result: GameResult): PlayerColor | undefined {
		switch (result) {
			case GameResult.WhiteCheops:
			case GameResult.WhiteCheckmate:
				return PlayerColor.White;
			case GameResult.BlackCheops:
			case GameResult.BlackCheckmate:
				return PlayerColor.Black;
			default:
				return undefined;
		}
	}

	private cleanupSession(sessionId: string): void {
		const session = this.sessions.get(sessionId);
		if (!session) return;

		this.timerService.stopTimer(sessionId);
		this.playerPlatformService.cleanupPlatforms(sessionId);
		this.playerSessions.delete(session.white.UserId);
		this.playerSessions.delete(session.black.UserId);
		this.sessions.delete(sessionId);
	}

	getSessionForPlayer(player: Player): GameSession | undefined {
		const sessionId = this.playerSessions.get(player.UserId);
		if (!sessionId) return undefined;
		return this.sessions.get(sessionId);
	}
}
