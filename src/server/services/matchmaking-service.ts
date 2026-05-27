import { Service, OnStart } from "@flamework/core";
import { HttpService, Players } from "@rbxts/services";
import { GameService } from "./game-service";
import { GlobalEvents } from "shared/network";

@Service()
export class MatchmakingService implements OnStart {
	private queue: Player[] = [];

	constructor(private gameService: GameService) {}

	onStart(): void {
		print("[Cheops] MatchmakingService started");
		const server = GlobalEvents.createServer({});

		server.requestMatch.connect((player) => {
			print(`[Cheops] Player ${player.Name} requested match, queue size: ${this.queue.size() + 1}`);
			this.addToQueue(player);
		});

		Players.PlayerRemoving.Connect((player) => {
			this.removeFromQueue(player);
		});
	}

	private addToQueue(player: Player): void {
		if (this.gameService.getSessionForPlayer(player)) return;
		if (this.queue.find((p) => p.UserId === player.UserId)) return;

		this.queue.push(player);
		this.tryMatch();
	}

	private removeFromQueue(player: Player): void {
		this.queue = this.queue.filter((p) => p.UserId !== player.UserId);
	}

	private tryMatch(): void {
		while (this.queue.size() >= 2) {
			const player1 = this.queue.shift()!;
			const player2 = this.queue.shift()!;

			if (!player1.IsDescendantOf(Players) || !player2.IsDescendantOf(Players)) {
				if (player1.IsDescendantOf(Players)) this.queue.unshift(player1);
				if (player2.IsDescendantOf(Players)) this.queue.unshift(player2);
				continue;
			}

			const sessionId = HttpService.GenerateGUID(false);

			const rand = math.random();
			const [white, black] = rand < 0.5 ? [player1, player2] : [player2, player1];

			this.gameService.createGame(sessionId, white, black);
		}
	}
}
