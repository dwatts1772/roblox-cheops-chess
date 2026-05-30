import { Controller, OnStart } from "@flamework/core";
import { Players } from "@rbxts/services";
import { BoardController } from "./board-controller";
import { UIController } from "./ui-controller";
import { cellKey, getCellPieces, parseKey } from "shared/board/board-utils";
import { CellPosition, MoveType, PieceKind, PlayerAction } from "shared/types";

@Controller()
export class InputController implements OnStart {
	private boardController!: BoardController;
	private uiController!: UIController;
	private gameController!: import("./game-controller").GameController;

	private selectedPieceId?: string;
	private selectedCell?: CellPosition;
	private legalMoves: CellPosition[] = [];
	private legalDrops: CellPosition[] = [];
	private isDropMode = false;
	private isLocked = false;
	private isStackSelection = false;
	private stackMoveAll = true;

	constructor(boardController: BoardController, uiController: UIController) {
		this.boardController = boardController;
		this.uiController = uiController;
	}

	onStart(): void {
		const mouse = Players.LocalPlayer.GetMouse();
		mouse.Button1Down.Connect(() => this.handleClick(mouse));

		this.uiController.setOnSplitChoice((moveAll) => {
			this.handleSplitChoice(moveAll);
		});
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

		if (this.selectedPieceId && this.boardController.isHighlighted(key)) {
			this.executeMove(pos);
			return;
		}

		const pieces = getCellPieces(state.board, pos);
		if (pieces.size() > 0 && pieces[0].owner === myColor) {
			this.selectPiece(pos, pieces);
			return;
		}

		this.clearSelection();
	}

	private selectPiece(pos: CellPosition, pieces: import("shared/types").PieceData[]): void {
		this.clearSelection();
		if (pieces.size() === 0) return;

		this.selectedCell = pos;
		this.selectedPieceId = pieces[0].id;

		if (pieces.size() > 1 && pieces[0].kind === PieceKind.Guard) {
			this.isStackSelection = true;
			this.uiController.showSplitPopup();
		} else {
			this.isStackSelection = false;
			this.gameController.requestLegalMoves(pieces[0].id);
		}
	}

	private handleSplitChoice(moveAll: boolean): void {
		if (!this.selectedCell || !this.isStackSelection) return;

		this.stackMoveAll = moveAll;
		this.gameController.requestLegalStackMoves(this.selectedCell, moveAll);
	}

	private executeMove(target: CellPosition): void {
		if (!this.selectedPieceId || !this.selectedCell) return;

		let action: PlayerAction;

		if (this.isStackSelection && !this.stackMoveAll) {
			action = {
				type: MoveType.SplitMove,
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

	onLegalStackMovesReceived(col: number, row: number, moves: CellPosition[]): void {
		if (!this.selectedCell) return;
		if (this.selectedCell.col !== col || this.selectedCell.row !== row) return;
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
		this.isStackSelection = false;
		this.stackMoveAll = true;
		this.uiController.hideSplitPopup();
		this.boardController.clearHighlights();
	}

	setLocked(locked: boolean): void {
		this.isLocked = locked;
		if (!locked) {
			this.clearSelection();
		}
	}
}
