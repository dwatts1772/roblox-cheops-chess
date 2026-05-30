import { Controller, OnStart } from "@flamework/core";
import { Workspace } from "@rbxts/services";
import { BoardController } from "./board-controller";
import { InputController } from "./input-controller";
import { UIController } from "./ui-controller";
import { GlobalEvents } from "shared/network";
import { BOARD_CENTER } from "shared/constants";
import { deserializeGameState } from "shared/board/board-utils";
import {
	CellPosition,
	GameEvent,
	GameResult,
	GameState,
	PlayerAction,
	PlayerColor,
	SerializedGameState,
} from "shared/types";

@Controller()
export class GameController implements OnStart {
	private sessionId?: string;
	private myColor?: PlayerColor;
	private currentState?: GameState;
	private isMyTurn = false;

	constructor(
		private boardController: BoardController,
		private inputController: InputController,
		private uiController: UIController,
	) {}

	onStart(): void {
		print("[Cheops Client] GameController started");
		this.inputController.setGameController(this);

		const client = GlobalEvents.createClient({});

		client.matchFound.connect((sessionId, color, opponentName, serializedState) => {
			this.onMatchFound(sessionId, color, opponentName, serializedState);
		});

		client.stateUpdated.connect((sessionId, newState, events) => {
			this.onStateUpdated(sessionId, newState, events);
		});

		client.moveRejected.connect((sessionId, reason) => {
			this.onMoveRejected(sessionId, reason);
		});

		client.legalMovesResponse.connect((sessionId, pieceId, moves) => {
			this.inputController.onLegalMovesReceived(pieceId, moves);
		});

		client.legalDropsResponse.connect((sessionId, drops) => {
			this.inputController.onLegalDropsReceived(drops);
		});

		client.legalStackMovesResponse.connect((sessionId, col, row, mode, moves) => {
			this.inputController.onLegalStackMovesReceived(col, row, moves);
		});

		client.gameEnded.connect((sessionId, result, winnerColor) => {
			this.onGameEnded(sessionId, result, winnerColor);
		});

		client.drawOffered.connect(() => {
			this.uiController.showDrawOffer();
		});

		client.opponentDisconnected.connect(() => {
			this.uiController.showDisconnected();
		});

		client.timerSync.connect((sessionId, remainingSeconds) => {
			if (sessionId !== this.sessionId) return;
			this.uiController.updateTimer(remainingSeconds);
		});

		client.timerExpired.connect((sessionId) => {
			if (sessionId !== this.sessionId) return;
			this.uiController.updateTimer(0);
		});

		this.uiController.setOnDropMode(() => {
			this.inputController.enterDropMode();
		});

		this.uiController.setOnPlayAgain(() => {
			this.requestMatch();
		});

		this.requestMatch();
	}

	requestMatch(): void {
		const client = GlobalEvents.createClient({});
		client.requestMatch.fire();
		this.uiController.showSearching();
	}

	private onMatchFound(
		sessionId: string,
		color: PlayerColor,
		opponentName: string,
		serializedState: SerializedGameState,
	): void {
		this.sessionId = sessionId;
		this.myColor = color;
		this.currentState = deserializeGameState(serializedState);
		this.isMyTurn = this.currentState.currentTurn === this.myColor;

		this.boardController.buildBoard(this.currentState);
		this.setupCamera(color);
		this.uiController.showGameStart(color, opponentName);
		this.uiController.updateHUD(this.currentState, this.myColor, this.isMyTurn);
	}

	private onStateUpdated(
		sessionId: string,
		serializedState: SerializedGameState,
		events: GameEvent[],
	): void {
		if (sessionId !== this.sessionId) return;

		this.currentState = deserializeGameState(serializedState);
		this.isMyTurn = this.myColor !== undefined && this.currentState.currentTurn === this.myColor;

		this.boardController.applyStateUpdate(this.currentState, events);
		this.uiController.updateHUD(this.currentState, this.myColor!, this.isMyTurn);
		this.inputController.setLocked(false);
	}

	private onMoveRejected(sessionId: string, reason: string): void {
		if (sessionId !== this.sessionId) return;
		this.inputController.setLocked(false);
		this.uiController.showError(reason);
	}

	private onGameEnded(sessionId: string, result: GameResult, winnerColor?: PlayerColor): void {
		if (sessionId !== this.sessionId) return;
		this.uiController.showGameOverScreen(result, winnerColor, this.myColor);
	}

	submitAction(action: PlayerAction): void {
		if (!this.sessionId) return;
		const client = GlobalEvents.createClient({});
		client.submitMove.fire(this.sessionId, action);
		this.inputController.setLocked(true);
	}

	requestLegalMoves(pieceId: string): void {
		if (!this.sessionId) return;
		const client = GlobalEvents.createClient({});
		client.requestLegalMoves.fire(this.sessionId, pieceId);
	}

	requestLegalStackMoves(from: CellPosition, moveAll: boolean): void {
		if (!this.sessionId) return;
		const client = GlobalEvents.createClient({});
		const mode = moveAll ? "moveAll" : "splitOne";
		client.requestLegalStackMoves.fire(this.sessionId, from.col, from.row, mode);
	}

	requestLegalDrops(): void {
		if (!this.sessionId) return;
		const client = GlobalEvents.createClient({});
		client.requestLegalDrops.fire(this.sessionId);
	}

	private setupCamera(color: PlayerColor): void {
		const camera = Workspace.CurrentCamera;
		if (!camera) return;

		camera.CameraType = Enum.CameraType.Scriptable;
		const isWhite = color === PlayerColor.White;
		const camPos = new Vector3(0, 30, isWhite ? 40 : -40);
		camera.CFrame = CFrame.lookAt(camPos, BOARD_CENTER);
	}

	getCurrentState(): GameState | undefined {
		return this.currentState;
	}

	getMyColor(): PlayerColor | undefined {
		return this.myColor;
	}

	getIsMyTurn(): boolean {
		return this.isMyTurn;
	}
}
