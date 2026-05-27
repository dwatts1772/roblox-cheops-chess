# Handoff: Player Platforms & Camera Setup

## Goal

Position each player's avatar on their own side of the board, looking diagonally down at it. Each player stands on a rectangular platform they can walk around on but cannot leave.

---

## Board Geometry Reference

The board is a 7x7 grid rendered as a diamond via 45° rotation.

**`gridToWorld()` formula** (`src/shared/board/board-geometry.ts:92`):
```
centerOffset = 3
cx = col - 3,  cy = row - 3     (range: -3 to 3)
worldX = (cx - cy) * 4 * 0.707
worldZ = (cx + cy) * 4 * 0.707
```

**Board extents** (computed from corner cells):
| Cell     | worldX  | worldZ  | Description       |
|----------|---------|---------|-------------------|
| (0, 0)   | 0       | -16.97  | Top point (Black) |
| (6, 6)   | 0       | +16.97  | Bottom point (White) |
| (6, 0)   | +16.97  | 0       | Right point       |
| (0, 6)   | -16.97  | 0       | Left point        |
| (3, 3)   | 0       | 0       | Apex (center)     |

The diamond spans roughly **-17 to +17 studs** in both X and Z, centered at origin.

**Player orientation**:
- **White** starts at bottom (high rows, +Z side of diamond)
- **Black** starts at top (low rows, -Z side of diamond)

**Board height**: Cells sit at Y=0 with `CELL_HEIGHT = 0.5`. Pieces sit on top. The board surface is at Y ≈ 0.25.

---

## Implementation

### 1. Player Platforms (Server-side)

Create a new service: **`src/server/services/player-platform-service.ts`**

This service creates the physical platforms and teleports players when a match starts.

**Platform specs:**
- **Size**: `Vector3(20, 1, 10)` — wide enough to walk around, narrow depth
- **Material**: `SmoothPlastic`, color matching Dune palette (dark stone)
- **Position**:
  - White platform: `Vector3(0, -0.5, 28)` — 11 studs beyond the board's bottom point
  - Black platform: `Vector3(0, -0.5, -28)` — 11 studs beyond the board's top point
- **Anchored**: true
- **Invisible walls** around each platform to prevent falling off:
  - 4 wall Parts per platform (front, back, left, right)
  - Size: thin (0.5 studs thick), tall enough to block (8 studs), same width/depth as platform edges
  - **Transparency**: 1 (fully invisible)
  - **CanCollide**: true

**Teleport** each player on match start:
- White player → CFrame at `Vector3(0, 3, 28)` facing toward origin (board center)
- Black player → CFrame at `Vector3(0, 3, -28)` facing toward origin

**Platform creation should happen in `GameService.createGame()`** after the session is created, or delegate to `PlayerPlatformService.setupPlatforms(sessionId, white, black)`.

```
@Service()
export class PlayerPlatformService {
    setupPlatforms(sessionId: string, white: Player, black: Player): void
    cleanupPlatforms(sessionId: string): void
}
```

**Key methods:**
- `createPlatform(position: Vector3, color: Color3): Model` — creates the platform + 4 invisible walls as children of a Model
- `teleportPlayer(player: Player, position: Vector3, lookAt: Vector3): void` — sets character CFrame, with lookAt pointing at `Vector3(0, 0, 0)` (board center)
- Wait for `player.Character` / `CharacterAdded` before teleporting

**Store platforms** in a `Map<sessionId, Model[]>` so they can be cleaned up when the session ends.

### 2. Camera Setup (Client-side)

Modify **`src/client/controllers/game-controller.ts`** — in `onMatchFound()`, after building the board, set the camera.

**Camera behavior:**
- Switch to `Enum.CameraType.Scriptable` so we control it fully
- Position the camera **above and behind** the player's platform, angled down at the board
- White camera: `Vector3(0, 30, 40)` looking at `Vector3(0, 0, 0)`
- Black camera: `Vector3(0, 30, -40)` looking at `Vector3(0, 0, 0)`
- Use `CFrame.lookAt(cameraPos, boardCenter)` for the orientation

**Alternative — locked overhead angle with mouse orbit:**
- Use `Enum.CameraType.Custom` with `CameraMinZoomDistance` / `CameraMaxZoomDistance` to constrain zoom
- Set `CameraSubject` to an invisible anchored Part at the board center
- This lets players orbit around the board with mouse drag while staying locked to a diagonal-down view

**Recommended approach**: `Scriptable` camera for simplicity in MVP. Position based on `myColor`:

```ts
// In game-controller.ts onMatchFound():
const camera = Workspace.CurrentCamera;
if (camera) {
    camera.CameraType = Enum.CameraType.Scriptable;
    const isWhite = myColor === PlayerColor.White;
    const camPos = new Vector3(0, 30, isWhite ? 40 : -40);
    const lookAt = new Vector3(0, 0, 0);
    camera.CFrame = CFrame.lookAt(camPos, lookAt);
}
```

Adjust Y (height) and Z (distance) to taste. Higher Y = more top-down, farther Z = more angled.

### 3. Movement Constraint (Server-side)

Two approaches — use **invisible walls** (simplest) or a **Humanoid boundary check loop**.

**Approach A — Invisible walls (recommended):**
Already described above in platform creation. The 4 walls form a box around the platform. The player's character collides with them naturally. No scripting needed beyond creating the Parts.

Wall positions relative to platform center at `(px, py, pz)` with platform size `(20, 1, 10)`:
| Wall   | Position offset     | Size             |
|--------|---------------------|------------------|
| Front  | (0, 4, pz - 5.25)  | (20, 8, 0.5)    |
| Back   | (0, 4, pz + 5.25)  | (20, 8, 0.5)    |
| Left   | (-10.25, 4, pz)    | (0.5, 8, 10)    |
| Right  | (10.25, 4, pz)     | (0.5, 8, 10)    |

All walls: `Anchored = true`, `Transparency = 1`, `CanCollide = true`.

**Approach B — Boundary teleport (fallback):**
A server-side `Heartbeat` loop that checks each player's HumanoidRootPart position. If they leave the platform bounds, teleport them back to platform center. More expensive but catches edge cases like exploits.

### 4. Disable Default Spawning

By default, Roblox spawns players at a SpawnLocation or origin. We need to control spawning:

- In `runtime.server.ts` or `PlayerPlatformService.onStart()`:
  - Set `Players.CharacterAutoLoads = false` (optional — only if you want to control spawn timing)
  - Or just teleport players after their character loads (simpler)
- The teleport in step 1 handles positioning after match start
- Before a match is found, the player avatar doesn't matter much (they'll see the "Searching..." UI)

### 5. Remove Default Baseplate

The Workspace baseplate (`Workspace.Baseplate`) should be removed or repositioned so players can't walk off into the void before a match. Options:
- Delete the Baseplate Part in the Rojo project or at runtime
- Or keep it far below (Y = -50) as a safety net

---

## File Changes Summary

| File | Change |
|------|--------|
| **NEW** `src/server/services/player-platform-service.ts` | Create platforms, invisible walls, teleport players |
| `src/server/services/game-service.ts` | Call `PlayerPlatformService.setupPlatforms()` in `createGame()`, call `cleanupPlatforms()` in `cleanupSession()` |
| `src/client/controllers/game-controller.ts` | Set camera in `onMatchFound()` based on player color |
| `src/shared/constants.ts` | Add `WHITE_PLATFORM_POS`, `BLACK_PLATFORM_POS`, `PLATFORM_SIZE` constants |

---

## Implementation Order

1. Add platform position constants to `src/shared/constants.ts`
2. Create `PlayerPlatformService` (server) — platforms, walls, teleport
3. Wire into `GameService.createGame()` and `cleanupSession()`
4. Add camera setup to `GameController.onMatchFound()` (client)
5. Test with 2-player local server in Studio

---

## Testing

1. Start 2-player test in Studio (Test tab → Players: 2 → Start)
2. Both clients should:
   - See "Searching for opponent..." briefly
   - Get teleported to opposite sides of the board
   - Camera snaps to a diagonal-down view of the board
   - Can walk around on the platform but invisible walls prevent leaving
3. Verify the board is visible and centered between both platforms
4. Verify clicking cells on the board still works (raycasting through the new camera angle)
