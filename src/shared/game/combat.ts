import { PieceData, PieceKind } from "../types";

export interface CombatResult {
	attackerSurvivors: number;
	defenderSurvivors: number;
}

/**
 * Resolves Guard vs Guard stack combat.
 *
 * Single vs Single → attacker wins
 * Single vs Stack → attacker destroyed, stack loses 1
 * Stack vs Single → stack takes space intact
 * Equal stacks → both destroyed
 * Larger vs Smaller → larger wins, loses count equal to smaller
 */
export function resolveGuardCombat(attackerCount: number, defenderCount: number): CombatResult {
	if (attackerCount === 1 && defenderCount === 1) {
		return { attackerSurvivors: 1, defenderSurvivors: 0 };
	}

	if (attackerCount === 1 && defenderCount > 1) {
		return { attackerSurvivors: 0, defenderSurvivors: defenderCount - 1 };
	}

	if (attackerCount > 1 && defenderCount === 1) {
		return { attackerSurvivors: attackerCount, defenderSurvivors: 0 };
	}

	if (attackerCount === defenderCount) {
		return { attackerSurvivors: 0, defenderSurvivors: 0 };
	}

	if (attackerCount > defenderCount) {
		return { attackerSurvivors: attackerCount - defenderCount, defenderSurvivors: 0 };
	}

	// defenderCount > attackerCount
	return { attackerSurvivors: 0, defenderSurvivors: defenderCount - attackerCount };
}

/**
 * Queen captures one Guard from a stack per attack.
 * Queen always survives.
 */
export function resolveQueenVsStack(stackSize: number): {
	queenSurvives: boolean;
	remainingStack: number;
} {
	return { queenSurvives: true, remainingStack: math.max(0, stackSize - 1) };
}

/**
 * King can only capture a single piece, never a stack of 2+.
 */
export function canKingCapture(targetPieces: PieceData[]): boolean {
	if (targetPieces.size() === 0) return false;
	if (targetPieces.size() >= 2) return false;
	return true;
}

/**
 * Determines if a piece can capture the target cell's contents.
 * Returns false if the attacker shouldn't/can't attack.
 */
export function canPieceAttack(attackerKind: PieceKind, targetPieces: PieceData[]): boolean {
	if (targetPieces.size() === 0) return false;

	switch (attackerKind) {
		case PieceKind.King:
			return canKingCapture(targetPieces);
		case PieceKind.Queen:
			return true;
		case PieceKind.Guard:
			return true;
	}
}
