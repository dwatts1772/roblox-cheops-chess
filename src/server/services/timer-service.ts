import { Service } from "@flamework/core";
import { RunService } from "@rbxts/services";
import { GlobalEvents } from "shared/network";
import { PlayerColor, TimerConfig } from "shared/types";
import {
	createTimerSnapshot,
	resetTimerForTurn,
	tickTimer,
	TimerSnapshot,
} from "shared/game/timer";

const SYNC_INTERVAL = 1;

interface SessionTimer {
	config: TimerConfig;
	snapshot: TimerSnapshot;
	lastTick: number;
	sinceSyncSeconds: number;
	white: Player;
	black: Player;
}

@Service()
export class TimerService {
	private timers = new Map<string, SessionTimer>();
	private onExpiredCallbacks: Array<(sessionId: string, expiredPlayer: string) => void> = [];

	constructor() {
		RunService.Heartbeat.Connect((dt) => this.update(dt));
	}

	startTimer(
		sessionId: string,
		config: TimerConfig,
		startingPlayer: PlayerColor,
		white: Player,
		black: Player,
	): void {
		if (!config.enabled) return;

		const timer: SessionTimer = {
			config,
			snapshot: createTimerSnapshot(config, startingPlayer),
			lastTick: os.clock(),
			sinceSyncSeconds: 0,
			white,
			black,
		};
		this.timers.set(sessionId, timer);
		this.syncToClients(sessionId, timer);
	}

	resetForTurn(sessionId: string, nextPlayer: PlayerColor): void {
		const timer = this.timers.get(sessionId);
		if (!timer) return;

		timer.snapshot = resetTimerForTurn(timer.config, nextPlayer);
		timer.lastTick = os.clock();
		timer.sinceSyncSeconds = 0;
		this.syncToClients(sessionId, timer);
	}

	stopTimer(sessionId: string): void {
		this.timers.delete(sessionId);
	}

	onExpired(callback: (sessionId: string, expiredPlayer: string) => void): void {
		this.onExpiredCallbacks.push(callback);
	}

	private update(dt: number): void {
		for (const [sessionId, timer] of this.timers) {
			const result = tickTimer(timer.snapshot, dt);
			timer.snapshot = result.snapshot;

			if (result.expired) {
				this.timers.delete(sessionId);
				const server = GlobalEvents.createServer({});
				server.timerExpired.fire(timer.white, sessionId);
				server.timerExpired.fire(timer.black, sessionId);
				for (const cb of this.onExpiredCallbacks) {
					cb(sessionId, timer.snapshot.activePlayer);
				}
				continue;
			}

			timer.sinceSyncSeconds += dt;
			if (timer.sinceSyncSeconds >= SYNC_INTERVAL) {
				timer.sinceSyncSeconds = 0;
				this.syncToClients(sessionId, timer);
			}
		}
	}

	private syncToClients(sessionId: string, timer: SessionTimer): void {
		const server = GlobalEvents.createServer({});
		server.timerSync.fire(timer.white, sessionId, timer.snapshot.remainingSeconds);
		server.timerSync.fire(timer.black, sessionId, timer.snapshot.remainingSeconds);
	}
}
