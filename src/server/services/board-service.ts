import { Service } from "@flamework/core";
import {
	BoardState,
	CellPosition,
	GameEvent,
	PieceData,
	PieceKind,
	PlayerColor,
} from "shared/types";
import {
	addPieceToCell,
	cellKey,
	cloneBoardState,
	createInitialBoardState,
	getCellPieces,
	removePieceFromCell,
	setCellPieces,
	sliceArray,
} from "shared/board/board-utils";
import { resolveGuardCombat, resolveQueenVsStack } from "shared/game/combat";
import { createBowlGuardId } from "shared/constants";

@Service()
export class BoardService {
	createBoard(): BoardState {
		return createInitialBoardState();
	}

	movePiece(
		board: BoardState,
		from: CellPosition,
		to: CellPosition,
	): { board: BoardState; events: GameEvent[] } {
		const result = cloneBoardState(board);
		const events: GameEvent[] = [];

		const sourcePieces = getCellPieces(result, from);
		if (sourcePieces.size() === 0) return { board: result, events };

		const movingPiece = sourcePieces[0];
		const targetPieces = getCellPieces(result, to);

		if (targetPieces.size() > 0 && targetPieces[0].owner !== movingPiece.owner) {
			// Capture/combat
			if (movingPiece.kind === PieceKind.Queen && targetPieces[0].kind === PieceKind.Guard) {
				const { remainingStack } = resolveQueenVsStack(targetPieces.size());
				const captured = targetPieces[targetPieces.size() - 1];
				events.push({
					type: "captured",
					piece: captured,
					at: to,
					by: movingPiece,
				});
				if (remainingStack > 0) {
					setCellPieces(result, to, sliceArray(targetPieces, 0, remainingStack));
				} else {
					setCellPieces(result, to, []);
				}
				// Queen moves to the target if stack is cleared
				if (remainingStack === 0) {
					removePieceFromCell(result, from, movingPiece.id);
					addPieceToCell(result, to, movingPiece);
					events.push({ type: "moved", pieceId: movingPiece.id, from, to });
				} else {
					// Queen stays if stack not cleared (queen attacks but doesn't move through)
					// Actually per rules, queen captures = stops on that space with remaining stack removed one
					// The queen occupies the space, reducing the stack by 1
					// If stack remains, queen cannot enter — she stops before
					// Re-reading rules: "Queen destroys one Guard per capture (must capture multiple times to clear)"
					// This means the queen stops at the space and removes one guard. If stack remains, the queen doesn't enter.
					// Actually, the queen stops one space before if the stack isn't cleared.
					// Let's re-interpret: Queen slides until hitting a piece. If it's a guard stack, she captures one guard.
					// She doesn't move onto the space if guards remain.
					// We need to NOT move the queen if guards remain on the target.
					events.push({
						type: "stackCombat",
						at: to,
						attackerLost: 0,
						defenderLost: 1,
					});
				}
			} else if (
				movingPiece.kind === PieceKind.Guard &&
				targetPieces[0].kind === PieceKind.Guard
			) {
				const attackerCount = sourcePieces.size();
				const defenderCount = targetPieces.size();
				const combat = resolveGuardCombat(attackerCount, defenderCount);

				events.push({
					type: "stackCombat",
					at: to,
					attackerLost: attackerCount - combat.attackerSurvivors,
					defenderLost: defenderCount - combat.defenderSurvivors,
				});

				// Remove all from source
				setCellPieces(result, from, []);

				if (combat.attackerSurvivors > 0) {
					// Attacker takes the space
					const survivors = sliceArray(sourcePieces, 0, combat.attackerSurvivors);
					setCellPieces(result, to, survivors);
					for (const captured of targetPieces) {
						events.push({ type: "captured", piece: captured, at: to, by: movingPiece });
					}
				} else if (combat.defenderSurvivors > 0) {
					// Defender holds with reduced stack
					setCellPieces(result, to, sliceArray(targetPieces, 0, combat.defenderSurvivors));
					for (const captured of sourcePieces) {
						events.push({
							type: "captured",
							piece: captured,
							at: from,
							by: targetPieces[0],
						});
					}
				} else {
					// Both destroyed
					setCellPieces(result, to, []);
					for (const p of targetPieces) {
						events.push({ type: "captured", piece: p, at: to, by: movingPiece });
					}
					for (const p of sourcePieces) {
						events.push({
							type: "captured",
							piece: p,
							at: from,
							by: targetPieces[0],
						});
					}
				}
			} else {
				// Simple capture (King captures lone piece, Queen captures non-guard, etc.)
				const captured = targetPieces[0];
				events.push({ type: "captured", piece: captured, at: to, by: movingPiece });
				setCellPieces(result, to, []);
				removePieceFromCell(result, from, movingPiece.id);
				addPieceToCell(result, to, movingPiece);
				events.push({ type: "moved", pieceId: movingPiece.id, from, to });
			}
		} else if (
			targetPieces.size() > 0 &&
			targetPieces[0].owner === movingPiece.owner &&
			movingPiece.kind === PieceKind.Guard
		) {
			// Stacking: move guard onto friendly guard stack
			removePieceFromCell(result, from, movingPiece.id);
			addPieceToCell(result, to, movingPiece);
			events.push({ type: "moved", pieceId: movingPiece.id, from, to });
		} else {
			// Simple move to empty cell
			removePieceFromCell(result, from, movingPiece.id);
			addPieceToCell(result, to, movingPiece);
			events.push({ type: "moved", pieceId: movingPiece.id, from, to });
		}

		return { board: result, events };
	}

	moveStack(
		board: BoardState,
		from: CellPosition,
		to: CellPosition,
		moveAll: boolean,
	): { board: BoardState; events: GameEvent[] } {
		if (moveAll) {
			return this.movePiece(board, from, to);
		}

		// Split: move one guard off the stack
		const result = cloneBoardState(board);
		const events: GameEvent[] = [];

		const sourcePieces = getCellPieces(result, from);
		if (sourcePieces.size() < 2) return { board: result, events };

		const splitGuard = sourcePieces[sourcePieces.size() - 1];
		removePieceFromCell(result, from, splitGuard.id);

		const targetPieces = getCellPieces(result, to);
		if (targetPieces.size() > 0 && targetPieces[0].owner !== splitGuard.owner) {
			// Combat with single split guard
			if (targetPieces[0].kind === PieceKind.Guard) {
				const combat = resolveGuardCombat(1, targetPieces.size());
				events.push({
					type: "stackCombat",
					at: to,
					attackerLost: 1 - combat.attackerSurvivors,
					defenderLost: targetPieces.size() - combat.defenderSurvivors,
				});

				if (combat.attackerSurvivors > 0) {
					setCellPieces(result, to, [splitGuard]);
				} else if (combat.defenderSurvivors > 0) {
					setCellPieces(result, to, sliceArray(targetPieces, 0, combat.defenderSurvivors));
				} else {
					setCellPieces(result, to, []);
				}
			} else {
				// Single guard captures lone non-guard piece
				events.push({
					type: "captured",
					piece: targetPieces[0],
					at: to,
					by: splitGuard,
				});
				setCellPieces(result, to, [splitGuard]);
			}
		} else {
			// Move or stack onto friendly
			addPieceToCell(result, to, splitGuard);
		}

		events.push({ type: "moved", pieceId: splitGuard.id, from, to });
		return { board: result, events };
	}

	dropGuard(
		board: BoardState,
		player: PlayerColor,
		target: CellPosition,
		guardId: string,
	): { board: BoardState; events: GameEvent[] } {
		const result = cloneBoardState(board);
		const events: GameEvent[] = [];

		const newGuard: PieceData = {
			id: guardId,
			kind: PieceKind.Guard,
			owner: player,
		};
		addPieceToCell(result, target, newGuard);
		events.push({ type: "dropped", owner: player, at: target });

		return { board: result, events };
	}

	promotePiece(
		board: BoardState,
		pos: CellPosition,
		player: PlayerColor,
	): { board: BoardState; events: GameEvent[] } {
		const result = cloneBoardState(board);
		const events: GameEvent[] = [];

		const pieces = getCellPieces(result, pos);
		const guardIdx = pieces.findIndex(
			(p) => p.kind === PieceKind.Guard && p.owner === player,
		);
		if (guardIdx === -1) return { board: result, events };

		const guard = pieces[guardIdx];
		pieces[guardIdx] = {
			id: guard.id,
			kind: PieceKind.Queen,
			owner: player,
		};
		setCellPieces(result, pos, pieces);
		events.push({ type: "promoted", at: pos, owner: player });

		return { board: result, events };
	}
}
