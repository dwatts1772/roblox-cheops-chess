import { Controller, OnStart } from "@flamework/core";
import { Workspace, TweenService } from "@rbxts/services";
import { BOARD_SIZE, CELL_SIZE, CELL_HEIGHT, APEX } from "shared/constants";
import { gridToWorld, cellsEqual } from "shared/board/board-geometry";
import { cellKey, getCellPieces } from "shared/board/board-utils";
import {
	BoardState,
	CellPosition,
	GameEvent,
	GameState,
	PieceData,
	PieceKind,
	PlayerColor,
} from "shared/types";

const LIGHT_CELL_COLOR = new Color3(0.87, 0.78, 0.65); // sand
const DARK_CELL_COLOR = new Color3(0.45, 0.35, 0.25); // dark bronze
const APEX_CELL_COLOR = new Color3(0.85, 0.7, 0.3); // gold
const HIGHLIGHT_COLOR = new Color3(0.2, 0.8, 0.3); // green
const DROP_HIGHLIGHT_COLOR = new Color3(0.3, 0.5, 0.9); // blue

const WHITE_PIECE_COLOR = new Color3(0.92, 0.89, 0.82); // cream
const BLACK_PIECE_COLOR = new Color3(0.15, 0.12, 0.1); // obsidian

const PIECE_HEIGHT = {
	[PieceKind.King]: 3,
	[PieceKind.Queen]: 2.2,
	[PieceKind.Guard]: 1.5,
};

const PIECE_RADIUS = {
	[PieceKind.King]: 1.2,
	[PieceKind.Queen]: 1.0,
	[PieceKind.Guard]: 0.7,
};

@Controller()
export class BoardController implements OnStart {
	private boardFolder?: Folder;
	private cellParts = new Map<string, Part>();
	private pieceParts = new Map<string, Part>();
	private highlightedCells = new Set<string>();
	private originalColors = new Map<string, Color3>();

	onStart(): void {}

	buildBoard(state: GameState): void {
		this.destroy();

		this.boardFolder = new Instance("Folder");
		this.boardFolder.Name = "CheopsBoard";
		this.boardFolder.Parent = Workspace;

		for (let col = 0; col < BOARD_SIZE; col++) {
			for (let row = 0; row < BOARD_SIZE; row++) {
				const pos: CellPosition = { col, row };
				this.createCellPart(pos);
			}
		}

		this.placePiecesFromState(state);
	}

	private createCellPart(pos: CellPosition): Part {
		const part = new Instance("Part");
		part.Name = `Cell_${pos.col}_${pos.row}`;
		part.Size = new Vector3(CELL_SIZE * 0.95, CELL_HEIGHT, CELL_SIZE * 0.95);
		part.Position = gridToWorld(pos);
		part.Anchored = true;
		part.CanCollide = false;

		const isApex = cellsEqual(pos, APEX);
		const isDark = (pos.col + pos.row) % 2 === 0;

		if (isApex) {
			part.Color = APEX_CELL_COLOR;
			part.Material = Enum.Material.Neon;
		} else {
			part.Color = isDark ? DARK_CELL_COLOR : LIGHT_CELL_COLOR;
			part.Material = Enum.Material.SmoothPlastic;
		}

		const key = cellKey(pos);
		this.originalColors.set(key, part.Color);

		const clickDetector = new Instance("ClickDetector");
		clickDetector.MaxActivationDistance = 100;
		clickDetector.Parent = part;

		part.Parent = this.boardFolder;
		this.cellParts.set(key, part);
		return part;
	}

	private createPiecePart(piece: PieceData, worldPos: Vector3): Part {
		const part = new Instance("Part");
		part.Name = `Piece_${piece.id}`;
		part.Shape = Enum.PartType.Cylinder;
		part.Anchored = true;
		part.CanCollide = false;

		const h = PIECE_HEIGHT[piece.kind];
		const r = PIECE_RADIUS[piece.kind];

		// Cylinder is oriented along X axis by default, rotate to stand upright
		part.Size = new Vector3(h, r * 2, r * 2);
		part.CFrame = new CFrame(
			worldPos.X,
			worldPos.Y + CELL_HEIGHT / 2 + h / 2,
			worldPos.Z,
		).mul(CFrame.Angles(0, 0, math.rad(90)));

		part.Color = piece.owner === PlayerColor.White ? WHITE_PIECE_COLOR : BLACK_PIECE_COLOR;
		part.Material = Enum.Material.SmoothPlastic;

		part.Parent = this.boardFolder;
		this.pieceParts.set(piece.id, part);
		return part;
	}

	private placePiecesFromState(state: GameState): void {
		for (const [key, cell] of state.board.cells) {
			if (cell.pieces.size() === 0) continue;

			const pos = {
				col: tonumber(key.split(",")[0])!,
				row: tonumber(key.split(",")[1])!,
			};
			const worldPos = gridToWorld(pos);

			for (let i = 0; i < cell.pieces.size(); i++) {
				const piece = cell.pieces[i];
				const stackOffset = i * PIECE_HEIGHT[PieceKind.Guard] * 0.8;
				const adjustedPos = new Vector3(worldPos.X, worldPos.Y + stackOffset, worldPos.Z);
				this.createPiecePart(piece, adjustedPos);
			}
		}
	}

	applyStateUpdate(newState: GameState, events: GameEvent[]): void {
		// Process events for animations
		for (const evt of events) {
			switch (evt.type) {
				case "moved": {
					const part = this.pieceParts.get(evt.pieceId);
					if (part) {
						const worldPos = gridToWorld(evt.to);
						const h = part.Size.X; // cylinder height is on X
						const targetCFrame = new CFrame(
							worldPos.X,
							worldPos.Y + CELL_HEIGHT / 2 + h / 2,
							worldPos.Z,
						).mul(CFrame.Angles(0, 0, math.rad(90)));

						const tweenInfo = new TweenInfo(0.3, Enum.EasingStyle.Quad);
						const tween = TweenService.Create(part, tweenInfo, {
							CFrame: targetCFrame,
						});
						tween.Play();
					}
					break;
				}
				case "captured": {
					const part = this.pieceParts.get(evt.piece.id);
					if (part) {
						const tweenInfo = new TweenInfo(0.3, Enum.EasingStyle.Quad);
						const tween = TweenService.Create(part, tweenInfo, {
							Transparency: 1,
						});
						tween.Play();
						tween.Completed.Connect(() => {
							part.Destroy();
						});
						this.pieceParts.delete(evt.piece.id);
					}
					break;
				}
				case "dropped": {
					// Will be reconciled by full state sync below
					break;
				}
				case "promoted": {
					// Will be reconciled by full state sync below
					break;
				}
			}
		}

		// Full state reconciliation after animations (safety net)
		task.delay(0.4, () => {
			this.reconcileWithState(newState);
		});
	}

	private reconcileWithState(state: GameState): void {
		// Remove piece parts that no longer exist in state
		const activePieceIds = new Set<string>();
		for (const [, cell] of state.board.cells) {
			for (const piece of cell.pieces) {
				activePieceIds.add(piece.id);
			}
		}

		for (const [pieceId, part] of this.pieceParts) {
			if (!activePieceIds.has(pieceId)) {
				part.Destroy();
				this.pieceParts.delete(pieceId);
			}
		}

		// Create or reposition pieces from state
		for (const [key, cell] of state.board.cells) {
			if (cell.pieces.size() === 0) continue;

			const pos = {
				col: tonumber(key.split(",")[0])!,
				row: tonumber(key.split(",")[1])!,
			};
			const worldPos = gridToWorld(pos);

			for (let i = 0; i < cell.pieces.size(); i++) {
				const piece = cell.pieces[i];
				const stackOffset = i * PIECE_HEIGHT[PieceKind.Guard] * 0.8;
				const adjustedWorldPos = new Vector3(
					worldPos.X,
					worldPos.Y + stackOffset,
					worldPos.Z,
				);

				let part = this.pieceParts.get(piece.id);
				if (!part) {
					part = this.createPiecePart(piece, adjustedWorldPos);
				} else {
					const h = part.Size.X;
					const targetCFrame = new CFrame(
						adjustedWorldPos.X,
						adjustedWorldPos.Y + CELL_HEIGHT / 2 + h / 2,
						adjustedWorldPos.Z,
					).mul(CFrame.Angles(0, 0, math.rad(90)));

					const tweenInfo = new TweenInfo(0.2, Enum.EasingStyle.Quad);
					TweenService.Create(part, tweenInfo, { CFrame: targetCFrame }).Play();
				}
			}
		}
	}

	highlightCells(cells: CellPosition[], color: Color3): void {
		this.clearHighlights();
		for (const pos of cells) {
			const key = cellKey(pos);
			const part = this.cellParts.get(key);
			if (part) {
				part.Color = color;
				this.highlightedCells.add(key);
			}
		}
	}

	highlightLegalMoves(cells: CellPosition[]): void {
		this.highlightCells(cells, HIGHLIGHT_COLOR);
	}

	highlightDropCells(cells: CellPosition[]): void {
		this.highlightCells(cells, DROP_HIGHLIGHT_COLOR);
	}

	clearHighlights(): void {
		for (const key of this.highlightedCells) {
			const part = this.cellParts.get(key);
			const original = this.originalColors.get(key);
			if (part && original) {
				part.Color = original;
			}
		}
		this.highlightedCells.clear();
	}

	getCellPartAtPosition(key: string): Part | undefined {
		return this.cellParts.get(key);
	}

	getCellKeyFromPart(part: Part): string | undefined {
		for (const [key, cellPart] of this.cellParts) {
			if (cellPart === part) return key;
		}
		return undefined;
	}

	isHighlighted(key: string): boolean {
		return this.highlightedCells.has(key);
	}

	destroy(): void {
		if (this.boardFolder) {
			this.boardFolder.Destroy();
			this.boardFolder = undefined;
		}
		this.cellParts.clear();
		this.pieceParts.clear();
		this.highlightedCells.clear();
		this.originalColors.clear();
	}
}
