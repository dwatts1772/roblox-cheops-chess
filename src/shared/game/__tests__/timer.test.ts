import { describe, it, expect } from "vitest";
import { createTimerSnapshot, tickTimer, resetTimerForTurn, TimerConfig } from "../timer";

describe("timer", () => {
	const timedConfig: TimerConfig = { enabled: true, moveTimeSeconds: 60 };

	describe("createTimerSnapshot", () => {
		it("returns the configured duration and active player", () => {
			const snapshot = createTimerSnapshot(timedConfig, "White");

			expect(snapshot.remainingSeconds).toBe(60);
			expect(snapshot.activePlayer).toBe("White");
		});
	});

	describe("tickTimer", () => {
		it("reduces remaining time by delta", () => {
			const snapshot = createTimerSnapshot(timedConfig, "White");
			const result = tickTimer(snapshot, 10);

			expect(result.snapshot.remainingSeconds).toBe(50);
			expect(result.expired).toBe(false);
		});

		it("expires when remaining time reaches zero", () => {
			const snapshot = createTimerSnapshot(timedConfig, "White");
			const result = tickTimer(snapshot, 60);

			expect(result.snapshot.remainingSeconds).toBe(0);
			expect(result.expired).toBe(true);
		});

		it("expires when remaining time goes past zero", () => {
			const snapshot = createTimerSnapshot(timedConfig, "White");
			const result = tickTimer(snapshot, 65);

			expect(result.expired).toBe(true);
		});

		it("clamps remaining time to zero", () => {
			const snapshot = createTimerSnapshot(timedConfig, "White");
			const result = tickTimer(snapshot, 100);

			expect(result.snapshot.remainingSeconds).toBe(0);
		});
	});

	describe("resetTimerForTurn", () => {
		it("restores full duration for the next player", () => {
			const snapshot = createTimerSnapshot(timedConfig, "White");
			const ticked = tickTimer(snapshot, 30).snapshot;
			const reset = resetTimerForTurn(timedConfig, "Black");

			expect(reset.remainingSeconds).toBe(60);
			expect(reset.activePlayer).toBe("Black");
		});
	});

	describe("disabled timer (casual mode)", () => {
		const casualConfig: TimerConfig = { enabled: false, moveTimeSeconds: 0 };

		it("tick never expires", () => {
			const snapshot = createTimerSnapshot(casualConfig, "White");
			const result = tickTimer(snapshot, 9999);

			expect(result.expired).toBe(false);
		});
	});
});
