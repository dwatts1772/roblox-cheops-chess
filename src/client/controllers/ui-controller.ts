import { Controller, OnStart } from "@flamework/core";
import { Players } from "@rbxts/services";
import { GameResult, GameState, PlayerColor } from "shared/types";
import { getPlayerState } from "shared/board/board-utils";

@Controller()
export class UIController implements OnStart {
	private screenGui!: ScreenGui;
	private turnLabel!: TextLabel;
	private statusLabel!: TextLabel;
	private whiteBowlLabel!: TextLabel;
	private blackBowlLabel!: TextLabel;
	private timerLabel!: TextLabel;
	private gameOverFrame!: Frame;
	private gameOverText!: TextLabel;
	private searchingLabel!: TextLabel;
	private bowlButton!: TextButton;

	private splitPopupFrame!: Frame;
	private splitPopupOverlay!: TextButton;

	private onDropModeCallback?: () => void;
	private onPlayAgainCallback?: () => void;
	private onSplitChoiceCallback?: (moveAll: boolean) => void;

	onStart(): void {
		this.createUI();
	}

	private createUI(): void {
		this.screenGui = new Instance("ScreenGui");
		this.screenGui.Name = "CheopsUI";
		this.screenGui.ResetOnSpawn = false;
		this.screenGui.Parent = Players.LocalPlayer.WaitForChild("PlayerGui");

		this.turnLabel = this.createLabel("TurnLabel", new UDim2(0.5, -100, 0, 10), new UDim2(0, 200, 0, 40));
		this.turnLabel.TextSize = 22;

		this.statusLabel = this.createLabel("StatusLabel", new UDim2(0.5, -100, 0, 55), new UDim2(0, 200, 0, 30));
		this.statusLabel.TextSize = 18;
		this.statusLabel.TextColor3 = new Color3(1, 0.3, 0.3);
		this.statusLabel.Visible = false;

		this.whiteBowlLabel = this.createLabel(
			"WhiteBowl",
			new UDim2(0, 10, 0.5, -40),
			new UDim2(0, 140, 0, 30),
		);
		this.whiteBowlLabel.TextSize = 16;

		this.blackBowlLabel = this.createLabel(
			"BlackBowl",
			new UDim2(1, -150, 0.5, -40),
			new UDim2(0, 140, 0, 30),
		);
		this.blackBowlLabel.TextSize = 16;

		this.timerLabel = this.createLabel(
			"TimerLabel",
			new UDim2(1, -120, 1, -60),
			new UDim2(0, 100, 0, 40),
		);
		this.timerLabel.TextSize = 24;
		this.timerLabel.Font = Enum.Font.GothamBold;
		this.timerLabel.Visible = false;

		this.bowlButton = new Instance("TextButton");
		this.bowlButton.Name = "DropButton";
		this.bowlButton.Position = new UDim2(0, 10, 0.5, 0);
		this.bowlButton.Size = new UDim2(0, 140, 0, 35);
		this.bowlButton.Text = "Drop Guard";
		this.bowlButton.TextSize = 16;
		this.bowlButton.BackgroundColor3 = new Color3(0.3, 0.5, 0.9);
		this.bowlButton.TextColor3 = new Color3(1, 1, 1);
		this.bowlButton.Visible = false;
		this.bowlButton.Parent = this.screenGui;
		this.bowlButton.MouseButton1Click.Connect(() => {
			if (this.onDropModeCallback) this.onDropModeCallback();
		});

		this.searchingLabel = this.createLabel(
			"Searching",
			new UDim2(0.5, -150, 0.5, -20),
			new UDim2(0, 300, 0, 40),
		);
		this.searchingLabel.Text = "Searching for opponent...";
		this.searchingLabel.TextSize = 20;
		this.searchingLabel.Visible = false;

		this.createGameOverUI();
		this.createSplitPopupUI();

		this.hideAll();
	}

	private createLabel(name: string, position: UDim2, size: UDim2): TextLabel {
		const label = new Instance("TextLabel");
		label.Name = name;
		label.Position = position;
		label.Size = size;
		label.BackgroundTransparency = 0.5;
		label.BackgroundColor3 = new Color3(0.1, 0.1, 0.1);
		label.TextColor3 = new Color3(1, 1, 1);
		label.Font = Enum.Font.GothamBold;
		label.Parent = this.screenGui;
		return label;
	}

	private createGameOverUI(): void {
		this.gameOverFrame = new Instance("Frame");
		this.gameOverFrame.Name = "GameOver";
		this.gameOverFrame.Position = new UDim2(0.5, -200, 0.5, -100);
		this.gameOverFrame.Size = new UDim2(0, 400, 0, 200);
		this.gameOverFrame.BackgroundColor3 = new Color3(0.05, 0.05, 0.1);
		this.gameOverFrame.BackgroundTransparency = 0.1;
		this.gameOverFrame.Visible = false;
		this.gameOverFrame.Parent = this.screenGui;

		this.gameOverText = new Instance("TextLabel");
		this.gameOverText.Name = "ResultText";
		this.gameOverText.Position = new UDim2(0, 0, 0, 20);
		this.gameOverText.Size = new UDim2(1, 0, 0, 80);
		this.gameOverText.BackgroundTransparency = 1;
		this.gameOverText.TextColor3 = new Color3(1, 0.85, 0.3);
		this.gameOverText.Font = Enum.Font.GothamBold;
		this.gameOverText.TextSize = 28;
		this.gameOverText.TextWrapped = true;
		this.gameOverText.Parent = this.gameOverFrame;

		const playAgainBtn = new Instance("TextButton");
		playAgainBtn.Name = "PlayAgain";
		playAgainBtn.Position = new UDim2(0.5, -70, 1, -60);
		playAgainBtn.Size = new UDim2(0, 140, 0, 40);
		playAgainBtn.Text = "Play Again";
		playAgainBtn.TextSize = 18;
		playAgainBtn.BackgroundColor3 = new Color3(0.2, 0.7, 0.3);
		playAgainBtn.TextColor3 = new Color3(1, 1, 1);
		playAgainBtn.Font = Enum.Font.GothamBold;
		playAgainBtn.Parent = this.gameOverFrame;
		playAgainBtn.MouseButton1Click.Connect(() => {
			if (this.onPlayAgainCallback) this.onPlayAgainCallback();
		});
	}

	private createSplitPopupUI(): void {
		this.splitPopupOverlay = new Instance("TextButton");
		this.splitPopupOverlay.Name = "SplitOverlay";
		this.splitPopupOverlay.Position = new UDim2(0, 0, 0, 0);
		this.splitPopupOverlay.Size = new UDim2(1, 0, 1, 0);
		this.splitPopupOverlay.BackgroundTransparency = 0.7;
		this.splitPopupOverlay.BackgroundColor3 = new Color3(0, 0, 0);
		this.splitPopupOverlay.Text = "";
		this.splitPopupOverlay.Visible = false;
		this.splitPopupOverlay.ZIndex = 10;
		this.splitPopupOverlay.Parent = this.screenGui;
		this.splitPopupOverlay.MouseButton1Click.Connect(() => {
			this.hideSplitPopup();
		});

		this.splitPopupFrame = new Instance("Frame");
		this.splitPopupFrame.Name = "SplitPopup";
		this.splitPopupFrame.Position = new UDim2(0.5, -110, 0.5, -50);
		this.splitPopupFrame.Size = new UDim2(0, 220, 0, 100);
		this.splitPopupFrame.BackgroundColor3 = new Color3(0.12, 0.12, 0.18);
		this.splitPopupFrame.BackgroundTransparency = 0.05;
		this.splitPopupFrame.Visible = false;
		this.splitPopupFrame.ZIndex = 11;
		this.splitPopupFrame.Parent = this.screenGui;

		const title = new Instance("TextLabel");
		title.Name = "Title";
		title.Position = new UDim2(0, 0, 0, 5);
		title.Size = new UDim2(1, 0, 0, 20);
		title.BackgroundTransparency = 1;
		title.Text = "Stack Action";
		title.TextSize = 14;
		title.TextColor3 = new Color3(0.8, 0.8, 0.8);
		title.Font = Enum.Font.GothamBold;
		title.ZIndex = 12;
		title.Parent = this.splitPopupFrame;

		const moveAllBtn = new Instance("TextButton");
		moveAllBtn.Name = "MoveAll";
		moveAllBtn.Position = new UDim2(0.05, 0, 0, 30);
		moveAllBtn.Size = new UDim2(0.42, 0, 0, 55);
		moveAllBtn.Text = "Move All";
		moveAllBtn.TextSize = 16;
		moveAllBtn.BackgroundColor3 = new Color3(0.2, 0.55, 0.8);
		moveAllBtn.TextColor3 = new Color3(1, 1, 1);
		moveAllBtn.Font = Enum.Font.GothamBold;
		moveAllBtn.ZIndex = 12;
		moveAllBtn.Parent = this.splitPopupFrame;
		moveAllBtn.MouseButton1Click.Connect(() => {
			this.hideSplitPopup();
			if (this.onSplitChoiceCallback) this.onSplitChoiceCallback(true);
		});

		const splitOneBtn = new Instance("TextButton");
		splitOneBtn.Name = "SplitOne";
		splitOneBtn.Position = new UDim2(0.53, 0, 0, 30);
		splitOneBtn.Size = new UDim2(0.42, 0, 0, 55);
		splitOneBtn.Text = "Split One";
		splitOneBtn.TextSize = 16;
		splitOneBtn.BackgroundColor3 = new Color3(0.7, 0.45, 0.2);
		splitOneBtn.TextColor3 = new Color3(1, 1, 1);
		splitOneBtn.Font = Enum.Font.GothamBold;
		splitOneBtn.ZIndex = 12;
		splitOneBtn.Parent = this.splitPopupFrame;
		splitOneBtn.MouseButton1Click.Connect(() => {
			this.hideSplitPopup();
			if (this.onSplitChoiceCallback) this.onSplitChoiceCallback(false);
		});
	}

	showSplitPopup(): void {
		this.splitPopupOverlay.Visible = true;
		this.splitPopupFrame.Visible = true;
	}

	hideSplitPopup(): void {
		this.splitPopupOverlay.Visible = false;
		this.splitPopupFrame.Visible = false;
	}

	setOnSplitChoice(callback: (moveAll: boolean) => void): void {
		this.onSplitChoiceCallback = callback;
	}

	private hideAll(): void {
		this.turnLabel.Visible = false;
		this.statusLabel.Visible = false;
		this.whiteBowlLabel.Visible = false;
		this.blackBowlLabel.Visible = false;
		this.timerLabel.Visible = false;
		this.bowlButton.Visible = false;
		this.gameOverFrame.Visible = false;
		this.searchingLabel.Visible = false;
		this.splitPopupOverlay.Visible = false;
		this.splitPopupFrame.Visible = false;
	}

	showSearching(): void {
		this.hideAll();
		this.searchingLabel.Visible = true;
	}

	showGameStart(myColor: PlayerColor, opponentName: string): void {
		this.hideAll();
		this.turnLabel.Visible = true;
		this.whiteBowlLabel.Visible = true;
		this.blackBowlLabel.Visible = true;
		this.bowlButton.Visible = true;

		this.statusLabel.Text = `You are ${myColor} vs ${opponentName}`;
		this.statusLabel.TextColor3 = new Color3(0.3, 0.9, 0.5);
		this.statusLabel.Visible = true;

		task.delay(3, () => {
			this.statusLabel.Visible = false;
		});
	}

	updateHUD(state: GameState, myColor: PlayerColor, isMyTurn: boolean): void {
		this.turnLabel.Text = isMyTurn ? "Your Turn" : "Opponent's Turn";
		this.turnLabel.TextColor3 = isMyTurn ? new Color3(0.3, 1, 0.3) : new Color3(0.7, 0.7, 0.7);

		const whiteState = getPlayerState(state, PlayerColor.White);
		const blackState = getPlayerState(state, PlayerColor.Black);
		this.whiteBowlLabel.Text = `White Bowl: ${whiteState.bowlCount}`;
		this.blackBowlLabel.Text = `Black Bowl: ${blackState.bowlCount}`;

		// Show/hide drop button
		const myState = getPlayerState(state, myColor);
		this.bowlButton.Visible = isMyTurn && myState.bowlCount > 0;

		if (state.isInCheck !== undefined) {
			this.statusLabel.Text = "CHECK!";
			this.statusLabel.TextColor3 = new Color3(1, 0.2, 0.2);
			this.statusLabel.Visible = true;
		} else {
			this.statusLabel.Visible = false;
		}
	}

	showError(message: string): void {
		this.statusLabel.Text = message;
		this.statusLabel.TextColor3 = new Color3(1, 0.5, 0.2);
		this.statusLabel.Visible = true;
		task.delay(2, () => {
			this.statusLabel.Visible = false;
		});
	}

	showGameOverScreen(result: GameResult, winnerColor?: PlayerColor, myColor?: PlayerColor): void {
		this.gameOverFrame.Visible = true;
		this.bowlButton.Visible = false;

		let resultText: string;
		switch (result) {
			case GameResult.WhiteCheops:
			case GameResult.BlackCheops:
				resultText = `CHEOPS VICTORY!\n${winnerColor} Wins!`;
				break;
			case GameResult.WhiteCheckmate:
			case GameResult.BlackCheckmate:
				resultText = `CHECKMATE!\n${winnerColor} Wins!`;
				break;
			case GameResult.Stalemate:
				resultText = "DRAW\nStalemate";
				break;
			case GameResult.ThreefoldRepetition:
				resultText = "DRAW\nThreefold Repetition";
				break;
			case GameResult.DrawByAgreement:
				resultText = "DRAW\nBy Agreement";
				break;
			default:
				resultText = "Game Over";
		}

		if (myColor && winnerColor) {
			resultText += myColor === winnerColor ? "\nYou Win!" : "\nYou Lose";
		}

		this.gameOverText.Text = resultText;
	}

	updateTimer(remainingSeconds: number): void {
		const seconds = math.ceil(remainingSeconds);
		this.timerLabel.Text = `${seconds}s`;
		this.timerLabel.Visible = true;

		if (seconds <= 10) {
			this.timerLabel.TextColor3 = new Color3(1, 0.2, 0.2);
		} else {
			this.timerLabel.TextColor3 = new Color3(1, 1, 1);
		}
	}

	showDrawOffer(): void {
		this.statusLabel.Text = "Opponent offers a draw";
		this.statusLabel.TextColor3 = new Color3(0.9, 0.8, 0.3);
		this.statusLabel.Visible = true;
	}

	showDisconnected(): void {
		this.statusLabel.Text = "Opponent disconnected";
		this.statusLabel.TextColor3 = new Color3(1, 0.5, 0.2);
		this.statusLabel.Visible = true;
	}

	setOnDropMode(callback: () => void): void {
		this.onDropModeCallback = callback;
	}

	setOnPlayAgain(callback: () => void): void {
		this.onPlayAgainCallback = callback;
	}
}
