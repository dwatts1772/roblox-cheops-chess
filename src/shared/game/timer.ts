export interface TimerConfig {
	enabled: boolean;
	moveTimeSeconds: number;
}

export interface TimerSnapshot {
	enabled: boolean;
	remainingSeconds: number;
	activePlayer: string;
}

export interface TickResult {
	snapshot: TimerSnapshot;
	expired: boolean;
}

export function createTimerSnapshot(config: TimerConfig, activePlayer: string): TimerSnapshot {
	return {
		enabled: config.enabled,
		remainingSeconds: config.moveTimeSeconds,
		activePlayer,
	};
}

export function tickTimer(snapshot: TimerSnapshot, deltaSeconds: number): TickResult {
	if (!snapshot.enabled) {
		return { snapshot, expired: false };
	}
	const raw = snapshot.remainingSeconds - deltaSeconds;
	const remaining = raw < 0 ? 0 : raw;
	return {
		snapshot: { ...snapshot, remainingSeconds: remaining },
		expired: remaining <= 0,
	};
}

export function resetTimerForTurn(config: TimerConfig, nextPlayer: string): TimerSnapshot {
	return createTimerSnapshot(config, nextPlayer);
}
