import { Service } from "@flamework/core";
import { Workspace } from "@rbxts/services";
import {
	PLATFORM_SIZE,
	WHITE_PLATFORM_POS,
	BLACK_PLATFORM_POS,
	WHITE_SPAWN_POS,
	BLACK_SPAWN_POS,
	BOARD_CENTER,
} from "shared/constants";

@Service()
export class PlayerPlatformService {
	private platformModels = new Map<string, Model[]>();

	setupPlatforms(sessionId: string, white: Player, black: Player): void {
		const whitePlatform = this.createPlatform(
			WHITE_PLATFORM_POS,
			Color3.fromRGB(88, 76, 62),
		);
		const blackPlatform = this.createPlatform(
			BLACK_PLATFORM_POS,
			Color3.fromRGB(88, 76, 62),
		);

		whitePlatform.Name = `Platform_White_${sessionId}`;
		blackPlatform.Name = `Platform_Black_${sessionId}`;
		whitePlatform.Parent = Workspace;
		blackPlatform.Parent = Workspace;

		this.platformModels.set(sessionId, [whitePlatform, blackPlatform]);

		this.teleportPlayer(white, WHITE_SPAWN_POS, BOARD_CENTER);
		this.teleportPlayer(black, BLACK_SPAWN_POS, BOARD_CENTER);
	}

	cleanupPlatforms(sessionId: string): void {
		const models = this.platformModels.get(sessionId);
		if (!models) return;

		for (const model of models) {
			model.Destroy();
		}
		this.platformModels.delete(sessionId);
	}

	private createPlatform(position: Vector3, color: Color3): Model {
		const model = new Instance("Model");

		const floor = new Instance("Part");
		floor.Name = "Floor";
		floor.Size = PLATFORM_SIZE;
		floor.Position = position;
		floor.Anchored = true;
		floor.Material = Enum.Material.SmoothPlastic;
		floor.Color = color;
		floor.Parent = model;
		model.PrimaryPart = floor;

		const wallHeight = 8;
		const wallThickness = 0.5;
		const px = position.X;
		const py = position.Y;
		const pz = position.Z;
		const halfW = PLATFORM_SIZE.X / 2;
		const halfD = PLATFORM_SIZE.Z / 2;

		const walls: [string, Vector3, Vector3][] = [
			["Front", new Vector3(px, py + wallHeight / 2 + PLATFORM_SIZE.Y / 2, pz - halfD - wallThickness / 2), new Vector3(PLATFORM_SIZE.X, wallHeight, wallThickness)],
			["Back", new Vector3(px, py + wallHeight / 2 + PLATFORM_SIZE.Y / 2, pz + halfD + wallThickness / 2), new Vector3(PLATFORM_SIZE.X, wallHeight, wallThickness)],
			["Left", new Vector3(px - halfW - wallThickness / 2, py + wallHeight / 2 + PLATFORM_SIZE.Y / 2, pz), new Vector3(wallThickness, wallHeight, PLATFORM_SIZE.Z)],
			["Right", new Vector3(px + halfW + wallThickness / 2, py + wallHeight / 2 + PLATFORM_SIZE.Y / 2, pz), new Vector3(wallThickness, wallHeight, PLATFORM_SIZE.Z)],
		];

		for (const [wallName, wallPos, wallSize] of walls) {
			const wall = new Instance("Part");
			wall.Name = wallName;
			wall.Size = wallSize;
			wall.Position = wallPos;
			wall.Anchored = true;
			wall.Transparency = 1;
			wall.CanCollide = true;
			wall.Parent = model;
		}

		return model;
	}

	private teleportPlayer(player: Player, position: Vector3, lookAt: Vector3): void {
		const character = player.Character ?? player.CharacterAdded.Wait()[0];
		const root = character.WaitForChild("HumanoidRootPart") as BasePart;
		root.CFrame = CFrame.lookAt(position, lookAt);
	}
}
