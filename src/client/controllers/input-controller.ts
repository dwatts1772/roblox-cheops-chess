import { Controller, OnStart } from "@flamework/core";
import { Players, UserInputService } from "@rbxts/services";
import { BoardController } from "./board-controller";
import { cellKey, getCellPieces, findPiece, getPlayerState } from "shared/board/board-utils";
import { parseKey } from "shared/board/board-utils";
import { CellPosition, GameState, MoveType, PieceKind, PlayerAction, PlayerColor } from "shared/types";

@Controller()
export class InputController implements OnStart {
	private boardController!: BoardController;
	private gameController!: import("./game-controller").GameController;

	private selectedPieceId?: string;
	private selectedCell?: CellPosition;
	private legalMoves: CellPosition[] = [];
	private legalDrops: CellPosition[] = [];
	private isDropMode = false;
	private isLocked = false;

	constructor(boardController: BoardController) {
		this.boardController = boardController;
	}

	onStart(): void {
		const mouse = Players.LocalPlayer.GetMouse();
		mouse.Button1Down.Connect(() => this.handleClick(mouse));
	}

	setGameController(controller: import("./game-controller").GameController): void {
		this.gameController = controller;
	}

	private handleClick(mouse: Mouse): void {
		if (this.isLocked) return;
		if (!this.gameController) return;

		const target = mouse.Target;
		if (!target) {
			this.clearSelection();
			return;
		}

		// Check if we clicked a cell or a child of a cell
		const clickedPart = target.IsA("Part") ? target : target.FindFirstAncestorOfClass("Part");
		if (!clickedPart) {
			this.clearSelection();
			return;
		}

		const key = this.boardController.getCellKeyFromPart(clickedPart);
		if (key === undefined) {
			this.clearSelection();
			return;
		}

		const pos = parseKey(key);
		const state = this.gameController.getCurrentState();
		const myColor = this.gameController.getMyColor();
		if (!state || !myColor || !this.gameController.getIsMyTurn()) return;

		if (this.isDropMode) {
			this.handleDropClick(pos);
			return;
		}

		// If a cell is highlighted (legal move), execute the move
		if (this.selectedPieceId && this.boardController.isHighlighted(key)) {
			this.executeMove(pos);
			return;
		}

		// Check if clicking a cell with our piece
		const pieces = getCellPieces(state.board, pos);
		if (pieces.size() > 0 && pieces[0].owner === myColor) {
			this.selectPiece(pos, pieces, state);
			return;
		}

		this.clearSelection();
	}

	private selectPiece(pos: CellPosition, pieces: import("shared/types").PieceData[], state: GameState): void {
		this.clearSelection();

		if (pieces.size() === 0) return;

		this.selectedCell = pos;
		this.selectedPieceId = pieces[0].id;

		// Request legal moves from server
		this.gameController.requestLegalMoves(pieces[0].id);
	}

	private executeMove(target: CellPosition): void {
		if (!this.selectedPieceId || !this.selectedCell) return;

		const state = this.gameController.getCurrentState();
		if (!state) return;

		const sourcePieces = getCellPieces(state.board, this.selectedCell);

		let action: PlayerAction;

		if (sourcePieces.size() > 1 && sourcePieces[0].kind === PieceKind.Guard) {
			// Stack: for now default to full stack move
			// TODO: Add UI for split choice
			action = {
				type: MoveType.Move,
				pieceId: this.selectedPieceId,
				from: this.selectedCell,
				to: target,
			};
		} else {
			action = {
				type: MoveType.Move,
				pieceId: this.selectedPieceId,
				from: this.selectedCell,
				to: target,
			};
		}

		this.gameController.submitAction(action);
		this.clearSelection();
		this.setLocked(true);
	}

	private handleDropClick(target: CellPosition): void {
		const key = cellKey(target);
		if (!this.boardController.isHighlighted(key)) {
			this.clearSelection();
			return;
		}

		const action: PlayerAction = {
			type: MoveType.Drop,
			targetCell: target,
		};

		this.gameController.submitAction(action);
		this.clearSelection();
		this.setLocked(true);
	}

	enterDropMode(): void {
		this.clearSelection();
		this.isDropMode = true;
		this.gameController.requestLegalDrops();
	}

	onLegalMovesReceived(pieceId: string, moves: CellPosition[]): void {
		if (this.selectedPieceId !== pieceId) return;
		this.legalMoves = moves;
		this.boardController.highlightLegalMoves(moves);
	}

	onLegalDropsReceived(drops: CellPosition[]): void {
		this.legalDrops = drops;
		this.boardController.highlightDropCells(drops);
	}

	clearSelection(): void {
		this.selectedPieceId = undefined;
		this.selectedCell = undefined;
		this.legalMoves = [];
		this.legalDrops = [];
		this.isDropMode = false;
		this.boardController.clearHighlights();
	}

	setLocked(locked: boolean): void {
		this.isLocked = locked;
		if (!locked) {
			this.clearSelection();
		}
	}
}
