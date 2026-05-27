import { Service } from "@flamework/core";
import { BoardService } from "./board-service";
import { APEX, MAX_STACK_SIZE } from "shared/constants";
import {
	BoardState,
	CellPosition,
	GameResult,
	GameState,
	MoveType,
	PieceKind,
	PlayerAction,
	PlayerColor,
} from "shared/types";
import {
	cellKey,
	cloneBoardState,
	findKing,
	findPiece,
	findQueens,
	getCellPieces,
	getPlayerPieces,
	getPlayerState,
	isCellEmpty,
	isCellOwnedBy,
} from "shared/board/board-utils";
import { cellsEqual, isBackTwoRows, oppositeColor } from "shared/board/board-geometry";
import {
	getKingRawMoves,
	getQueenRawMoves,
	getGuardRawMoves,
	getStackRawMoves,
	getThreatenedCells,
	getRawMovesForPiece,
} from "shared/game/move-generation";
import { isThreefoldRepetition } from "shared/game/state-hash";

@Service()
export class MoveValidationService {
	constructor(private boardService: BoardService) {}

	isInCheck(board: BoardState, player: PlayerColor): boolean {
		const kingPos = findKing(board, player);
		if (!kingPos) return false;

		const enemy = oppositeColor(player);
		const kingKey = cellKey(kingPos);

		for (const { pos, piece } of getPlayerPieces(board, enemy)) {
			const threatened = getThreatenedCells(piece.kind, pos, board, enemy);
			for (const t of threatened) {
				if (cellKey(t) === kingKey) return true;
			}
		}
		return false;
	}

	wouldMoveExposeCheck(
		board: BoardState,
		player: PlayerColor,
		from: CellPosition,
		to: CellPosition,
	): boolean {
		const { board: simBoard } = this.boardService.movePiece(board, from, to);
		return this.isInCheck(simBoard, player);
	}

	getLegalMoves(state: GameState, pieceId: string): CellPosition[] {
		const found = findPiece(state.board, pieceId);
		if (!found) return [];

		const { pos, piece } = found;
		if (piece.owner !== state.currentTurn) return [];

		const rawMoves = getRawMovesForPiece(piece.kind, pos, state.board, piece.owner);

		return rawMoves.filter((target) => {
			return !this.wouldMoveExposeCheck(state.board, piece.owner, pos, target);
		});
	}

	getLegalStackMoves(
		state: GameState,
		from: CellPosition,
		moveAll: boolean,
	): CellPosition[] {
		const pieces = getCellPieces(state.board, from);
		if (pieces.size() < 2) return [];
		if (pieces[0].owner !== state.currentTurn) return [];

		const rawMoves = getStackRawMoves(from, state.board, state.currentTurn, moveAll);

		return rawMoves.filter((target) => {
			const { board: simBoard } = moveAll
				? this.boardService.movePiece(state.board, from, target)
				: this.boardService.moveStack(state.board, from, target, false);
			return !this.isInCheck(simBoard, state.currentTurn);
		});
	}

	getLegalDrops(state: GameState, player: PlayerColor): CellPosition[] {
		const playerState = getPlayerState(state, player);
		if (playerState.bowlCount <= 0) return [];

		const drops: CellPosition[] = [];
		for (const [key, cell] of state.board.cells) {
			const pos = { col: tonumber(key.split(",")[0])!, row: tonumber(key.split(",")[1])! };
			if (!isBackTwoRows(pos, player)) continue;

			if (cell.pieces.size() === 0) {
				drops.push(pos);
			} else if (
				cell.pieces[0].owner === player &&
				cell.pieces[0].kind === PieceKind.Guard &&
				cell.pieces.size() < MAX_STACK_SIZE
			) {
				drops.push(pos);
			}
		}
		return drops;
	}

	hasAnyLegalAction(state: GameState, player: PlayerColor): boolean {
		// Check if any piece has legal moves
		for (const { pos, piece } of getPlayerPieces(state.board, player)) {
			const moves = getRawMovesForPiece(piece.kind, pos, state.board, player);
			for (const target of moves) {
				if (!this.wouldMoveExposeCheck(state.board, player, pos, target)) {
					return true;
				}
			}
		}

		// Check for legal drops
		const drops = this.getLegalDrops(state, player);
		return drops.size() > 0;
	}

	isCheckmate(state: GameState, player: PlayerColor): boolean {
		return this.isInCheck(state.board, player) && !this.hasAnyLegalAction(state, player);
	}

	isStalemate(state: GameState, player: PlayerColor): boolean {
		return !this.isInCheck(state.board, player) && !this.hasAnyLegalAction(state, player);
	}

	checkCheopsVictory(state: GameState, player: PlayerColor): boolean {
		const queenPositions = findQueens(state.board, player);
		const hasQueenOnApex = queenPositions.some((q) => cellsEqual(q, APEX));
		if (!hasQueenOnApex) return false;

		const enemy = oppositeColor(player);
		return this.isInCheck(state.board, enemy);
	}

	checkGameResult(state: GameState): GameResult | undefined {
		const current = state.currentTurn;
		const enemy = oppositeColor(current);

		// Check Cheops Victory for the player who just moved (enemy of current turn)
		if (this.checkCheopsVictory(state, enemy)) {
			return enemy === PlayerColor.White
				? GameResult.WhiteCheops
				: GameResult.BlackCheops;
		}

		// Checkmate: current player is in checkmate
		if (this.isCheckmate(state, current)) {
			return current === PlayerColor.White
				? GameResult.BlackCheckmate
				: GameResult.WhiteCheckmate;
		}

		// Stalemate: current player has no legal moves
		if (this.isStalemate(state, current)) {
			return GameResult.Stalemate;
		}

		// Threefold repetition
		if (isThreefoldRepetition(state)) {
			return GameResult.ThreefoldRepetition;
		}

		return undefined;
	}

	validateAction(
		state: GameState,
		player: PlayerColor,
		action: PlayerAction,
	): string | undefined {
		if (state.currentTurn !== player) {
			return "Not your turn";
		}

		switch (action.type) {
			case MoveType.Move: {
				const found = findPiece(state.board, action.pieceId);
				if (!found) return "Piece not found";
				if (found.piece.owner !== player) return "Not your piece";

				const legalMoves = this.getLegalMoves(state, action.pieceId);
				const isLegal = legalMoves.some((m) => cellsEqual(m, action.to));
				if (!isLegal) return "Illegal move";

				return undefined;
			}
			case MoveType.Drop: {
				const legalDrops = this.getLegalDrops(state, player);
				const isLegal = legalDrops.some((d) => cellsEqual(d, action.targetCell));
				if (!isLegal) return "Illegal drop";

				return undefined;
			}
			case MoveType.SplitMove: {
				const pieces = getCellPieces(state.board, action.from);
				if (pieces.size() < 2) return "Not a stack";
				if (pieces[0].owner !== player) return "Not your stack";

				const legalMoves = this.getLegalStackMoves(state, action.from, false);
				const isLegal = legalMoves.some((m) => cellsEqual(m, action.to));
				if (!isLegal) return "Illegal split move";

				return undefined;
			}
		}
	}
}
