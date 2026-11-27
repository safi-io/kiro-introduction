# Design Document

## Overview

Flappy Kiro is a self-contained browser game delivered as a single HTML file (`app/index.html`). All HTML, CSS, and JavaScript live inline in that file; the only external references are relative paths to the three asset files in `app/assets/`. The game runs entirely on HTML5 Canvas using a `requestAnimationFrame` loop with no frameworks, build tools, or CDN resources.

The player controls Ghosty, a small ghost sprite, through an endless horizontal stream of pipe obstacles. One-button input (spacebar, click, or tap) applies an upward flap impulse; gravity pulls Ghosty down between flaps. The game tracks a score per round and persists a lifetime high score in `localStorage`.

### Key Design Constraints

- **Single-file delivery**: All logic must run from `file://` without a local server.
- **No dependencies**: Canvas 2D API and vanilla JS only.
- **Asset fallbacks**: If any asset fails to load the game must remain fully playable.
- **Responsive canvas**: The canvas resizes to match the viewport on load and on window resize.

---

## Architecture

The game is structured as a small set of cooperating modules, all scoped inside an immediately-invoked function expression (IIFE) to avoid polluting the global namespace.

```
app/index.html
└── <script> (IIFE)
    ├── AssetLoader        — loads images and audio; provides fallback stubs
    ├── AudioManager       — wraps Web Audio / HTMLAudioElement; suppresses errors
    ├── StateManager       — owns the current game state enum and transition logic
    ├── PhysicsEngine      — applies gravity and velocity to Ghosty each frame
    ├── PipeManager        — spawns, scrolls, and removes Pipe_Pairs
    ├── CollisionDetector  — AABB intersection with 2 px inset on Ghosty
    ├── ScoreManager       — tracks Score and High_Score; reads/writes localStorage
    ├── Renderer           — draws each layer in correct order every frame
    └── GameLoop           — requestAnimationFrame driver; ties everything together
```

### Data Flow Per Frame

```
requestAnimationFrame callback
  │
  ├── StateManager.state === PLAYING ?
  │     ├── PhysicsEngine.update(ghosty)
  │     ├── PipeManager.update(pipes, canvas.width)
  │     ├── CollisionDetector.check(ghosty, pipes, canvas) → Dead transition?
  │     └── ScoreManager.checkCrossings(ghosty, pipes)
  │
  └── Renderer.draw(state, ghosty, pipes, score, highScore, canvas)
```

### State Machine

```mermaid
stateDiagram-v2
    [*] --> IDLE : page load
    IDLE --> PLAYING : spacebar / click / tap
    PLAYING --> DEAD : collision or boundary violation
    DEAD --> IDLE : spacebar / click / tap
```

The three states are plain string constants (`"IDLE"`, `"PLAYING"`, `"DEAD"`). StateManager exposes a single `transition(newState)` method that runs the appropriate teardown and setup side-effects (reset velocity, clear pipes, etc.).

---

## Components and Interfaces

### AssetLoader

Loads `ghosty.png`, `jump.wav`, and `game_over.wav` before the first frame. For each asset that fails it substitutes a fallback:

| Asset | Fallback |
|---|---|
| `ghosty.png` | 32×32 white filled circle drawn to an `OffscreenCanvas` |
| `jump.wav` | silent stub `AudioBuffer` |
| `game_over.wav` | silent stub `AudioBuffer` |

```js
// Returned shape
{
  ghostImage: HTMLImageElement | OffscreenCanvas,
  jumpSound:  HTMLAudioElement | null,
  gameOverSound: HTMLAudioElement | null,
}
```

### AudioManager

Wraps `HTMLAudioElement` playback. The `play(sound)` method clones or resets the element's `currentTime` to `0` before calling `.play()`, catching the returned Promise rejection silently. This satisfies the retrigger requirement (Requirement 9.4).

```js
AudioManager.play(assets.jumpSound);   // fire-and-forget, never throws
```

### StateManager

Owns the current state string and exposes:

```js
StateManager.state          // "IDLE" | "PLAYING" | "DEAD"
StateManager.transition(s)  // runs side-effects, then sets .state
```

Transition side-effects:

| Transition | Side-effects |
|---|---|
| `* → IDLE` | Reset ghosty position/velocity, clear all pipes, reset Score to 0 |
| `IDLE → PLAYING` | Apply first flap impulse to ghosty |
| `PLAYING → DEAD` | Freeze physics (no-op flag), play `game_over.wav`, update High_Score |

### PhysicsEngine

Applies one integration step per animation frame while state is `PLAYING`:

```
ghosty.vy += GRAVITY          // 0.5 px/frame²
ghosty.vy  = clamp(ghosty.vy, -Infinity, MAX_FALL_SPEED)   // 10 px/frame cap
ghosty.y  += ghosty.vy
```

Constants (defined once at module top):

| Constant | Value |
|---|---|
| `GRAVITY` | `0.5` |
| `FLAP_VELOCITY` | `-8` (negative = upward in canvas coordinates) |
| `MAX_FALL_SPEED` | `10` |

`flap()` simply sets `ghosty.vy = FLAP_VELOCITY`.

### PipeManager

Maintains an array of active `PipePair` objects. Each frame while `PLAYING`:

1. Move every pipe left by `PIPE_SPEED` (4 px/frame).
2. Remove pipes whose right edge has scrolled past `x = 0`.
3. If the most-recently-spawned pipe's left edge has moved at least `PIPE_SPAWN_INTERVAL` pixels from the right edge of the canvas, spawn a new one (capped at 3 active pipes).

Spawn parameters:

| Constant | Value |
|---|---|
| `PIPE_SPEED` | `4` px/frame |
| `PIPE_SPAWN_INTERVAL` | `200` px (minimum horizontal distance) |
| `MAX_PIPES` | `3` |
| `GAP_HEIGHT` | `120` px |
| `GAP_MARGIN_TOP` | `50` px |
| `GAP_MARGIN_BOTTOM` | `50` px (above Score_Bar top) |
| `PIPE_WIDTH` | `52` px (body width) |
| `CAP_OVERHANG` | `6` px per side (cap is `PIPE_WIDTH + 12` wide) |
| `CAP_HEIGHT` | `12` px |

Gap center y is chosen uniformly at random within the safe range on each spawn.

### CollisionDetector

Uses axis-aligned bounding box (AABB) intersection.

**Ghosty hitbox**: sprite bounding box inset by 2 px on every side.

```
gx1 = ghosty.x + 2,  gy1 = ghosty.y + 2
gx2 = ghosty.x + ghosty.w - 2,  gy2 = ghosty.y + ghosty.h - 2
```

**Pipe hitbox**: the union of the top-pipe rectangle and bottom-pipe rectangle (caps included, since they extend 6 px wider).

Boundary checks:
- `gy1 < 0` → top-of-canvas violation → `DEAD`
- `gy2 > canvas.height - SCORE_BAR_HEIGHT` → Score_Bar floor violation → `DEAD`

### ScoreManager

```js
ScoreManager.score      // current-round Score (integer)
ScoreManager.highScore  // all-time High_Score (integer)

ScoreManager.checkCrossings(ghosty, pipes)   // increments score on crossing
ScoreManager.updateHighScore()               // writes to localStorage if score > highScore
ScoreManager.loadHighScore()                 // reads from localStorage at startup
```

Crossing detection: for each pipe not yet marked `.scored`, when `ghosty.cx >= pipe.x + pipe.width`, mark it `.scored = true` and call `score++`. The same-frame update guarantee comes naturally because scoring runs before `Renderer.draw` in the same `requestAnimationFrame` callback.

`localStorage` calls are wrapped in a `try/catch` so a `SecurityError` (private browsing, quota exceeded) silently falls back to in-memory state.

### Renderer

Draws layers in order every frame, regardless of state:

1. **Background**: solid `#87CEEB` fill + three cloud shapes (arc-based blobs) at fixed canvas-relative positions.
2. **Pipes**: for each `PipePair`, draw top pipe body + cap, bottom pipe body + cap in `#4CAF50` (green).
3. **Ghosty**: `drawImage` of the loaded sprite (or fallback circle) centered on `(ghosty.cx, ghosty.cy)`.
4. **Score_Bar**: dark charcoal (`#333`) rect at bottom, `SCORE_BAR_HEIGHT` tall, with `"Score: N | High: N"` in white monospace text.
5. **State overlays**:
   - `IDLE`: centered white text `"Click or press Space to start"`.
   - `DEAD`: semi-transparent overlay + centered `"Game Over"` heading + score below.

Cloud positions are stored as fractions of canvas dimensions so they rescale automatically on resize.

### GameLoop

```js
function loop(timestamp) {
  update(timestamp);   // physics + pipes + collision + scoring (if PLAYING)
  render();            // always draw
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
```

`update` gates all simulation logic behind `state === "PLAYING"`. Idle bobbing animation uses `Math.sin(timestamp / 500) * 10` to produce the ±10 px, 1-second-cycle displacement required by Requirement 2.2.

---

## Data Models

### Ghosty

```js
{
  x: number,        // left edge of sprite (px)
  y: number,        // top edge of sprite (px)
  w: number,        // sprite width (px), set from loaded image dimensions
  h: number,        // sprite height (px), set from loaded image dimensions
  vy: number,       // vertical velocity (px/frame), positive = downward
  get cx() { return this.x + this.w / 2; },  // center x (read-only)
  get cy() { return this.y + this.h / 2; },  // center y (read-only)
}
```

### PipePair

```js
{
  x: number,        // left edge of pipe body (px)
  gapTop: number,   // y-coordinate of the top of the gap (px)
  gapBottom: number, // y-coordinate of the bottom of the gap = gapTop + GAP_HEIGHT
  scored: boolean,  // true once Ghosty has crossed this pipe's right edge
  get right() { return this.x + PIPE_WIDTH; },
}
```

### GameState

```js
// Enum-like constants
const STATE = { IDLE: "IDLE", PLAYING: "PLAYING", DEAD: "DEAD" };
```

### ScoreState

```js
{
  score: number,      // current-round score (reset to 0 on restart)
  highScore: number,  // all-time high, persisted in localStorage
}
```

### Assets

```js
{
  ghostImage: HTMLImageElement | OffscreenCanvas,
  jumpSound: HTMLAudioElement | null,
  gameOverSound: HTMLAudioElement | null,
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Gravity integration with terminal velocity clamping

*For any* initial vertical velocity `vy`, applying one physics step SHALL produce a new velocity of `Math.min(vy + GRAVITY, MAX_FALL_SPEED)`, where `GRAVITY` is 0.5 and `MAX_FALL_SPEED` is 10. This holds for all values of `vy` including those already at or above the cap.

**Validates: Requirements 4.1, 4.4**

### Property 2: Flap sets velocity to the flap constant regardless of prior velocity

*For any* value of `ghosty.vy` before a flap, calling `flap()` SHALL set `ghosty.vy` to exactly `FLAP_VELOCITY` (−8).

**Validates: Requirements 4.2**

### Property 3: Pipe gap always falls within safe margins

*For any* canvas height and Score_Bar height, every spawned `PipePair` SHALL have `gapTop ≥ 50` and `gapTop + GAP_HEIGHT ≤ canvas.height − SCORE_BAR_HEIGHT − 50`.

**Validates: Requirements 5.3**

### Property 4: Pipe count never exceeds the cap

*For any* number of update frames in `PLAYING` state, the length of the active pipe array SHALL never exceed `MAX_PIPES` (3).

**Validates: Requirements 3.3, 5.2**

### Property 5: Off-screen pipes are removed

*For any* pipe whose right edge (`x + PIPE_WIDTH`) is ≤ 0 after a PipeManager update step, that pipe SHALL NOT appear in the active pipe array.

**Validates: Requirements 5.5**

### Property 6: Scored pipe stays scored (idempotence)

*For any* `PipePair` already marked `scored = true`, re-running `checkCrossings` with any ghosty position SHALL NOT change the Score value or the pipe's `scored` flag.

**Validates: Requirements 6.1**

### Property 7: High-score round-trip through localStorage

*For any* non-negative integer `n`, writing `n` via `ScoreManager.updateHighScore()` and then reading via `ScoreManager.loadHighScore()` SHALL return the integer `n`.

**Validates: Requirements 6.4, 6.5**

### Property 8: High score is monotonically non-decreasing across rounds

*For any* sequence of round scores, the value of `highScore` recorded after each round SHALL be ≥ the value of `highScore` before that round started.

**Validates: Requirements 6.3**

### Property 9: Ghosty hitbox inset is symmetric and strictly interior

*For any* Ghosty sprite rectangle `(x, y, w, h)` with `w > 4` and `h > 4`, the computed collision hitbox SHALL be `(x+2, y+2, w−4, h−4)`, which is strictly contained within the full sprite bounds.

**Validates: Requirements 7.1**

### Property 10: Dead state freezes physics

*For any* `(y, vy)` values at the moment of the `PLAYING → DEAD` transition, calling `PhysicsEngine.update` any number of times while in `DEAD` state SHALL leave `ghosty.y` and `ghosty.vy` unchanged.

**Validates: Requirements 7.5**

### Property 11: Score bar text format is preserved after restart

*For any* non-negative integer `highScore`, after a `DEAD → IDLE` transition the score bar text SHALL contain the substring `"Score: 0 | High: " + highScore`.

**Validates: Requirements 8.2**

---

## Error Handling

### Asset Load Failures (Requirement 10.6)

All asset loads are wrapped in `Promise` chains with `.catch` handlers that substitute fallbacks:

- **Image**: An `OffscreenCanvas` (or regular `<canvas>`) is pre-painted with a 32×32 white filled circle. `drawImage` accepts both types, so the Renderer needs no special-case code.
- **Audio**: The reference is set to `null`. `AudioManager.play(null)` is a no-op.

The game proceeds to `requestAnimationFrame` only after all assets resolve (success or fallback), so the first frame always has valid references.

### localStorage Unavailability (Requirement 6.6)

Both read and write are wrapped in `try/catch`. On failure, `highScore` stays as its current in-memory value. No error is surfaced to the player.

### Audio Playback Errors (Requirement 9.3)

`HTMLAudioElement.play()` returns a `Promise`. All calls do `.catch(() => {})` to prevent unhandled rejection errors in the browser console.

### Resize Timing (Requirement 1.4)

The `resize` event handler calls `canvas.width = window.innerWidth` and `canvas.height = window.innerHeight`. Canvas resize automatically clears the bitmap, so the next `requestAnimationFrame` callback redraws from scratch. No debounce is needed; the game loop already redraws every frame.

---

## Testing Strategy

Flappy Kiro's core logic — physics integration, scoring, collision detection, pipe spawning, and state transitions — is composed of pure or near-pure functions that are well-suited to property-based testing. The rendering and audio layers interact with the DOM and are tested with example-based tests and manual smoke checks.

### Unit Tests (example-based)

- `PhysicsEngine`: concrete examples for gravity accumulation over N frames, flap impulse, terminal velocity clamping.
- `CollisionDetector`: specific overlap and near-miss coordinates for pipes and boundaries.
- `ScoreManager`: score increments, high-score persistence, localStorage unavailability path.
- `StateManager`: valid transitions, side-effects (pipe cleared, velocity reset).
- `PipeManager`: spawn interval logic, removal at left edge.

### Property-Based Tests

Use **fast-check** (JavaScript property-based testing library). Each test runs a minimum of 100 iterations.

| Property | fast-check Arbitraries |
|---|---|
| Property 1: Gravity + terminal clamp | `fc.float({min: -20, max: 20})` for initial `vy` |
| Property 2: Flap velocity reset | `fc.float({min: -20, max: 20})` for prior `vy` |
| Property 3: Pipe gap margins | `fc.integer({min: 200, max: 1000})` for canvas height |
| Property 4: Pipe count cap | `fc.array(fc.constant("frame"), {minLength: 1, maxLength: 500})` |
| Property 5: Off-screen pipe removal | `fc.record({x: fc.integer({min: -1000, max: 0}), width: fc.integer({min: 10, max: 60})})` |
| Property 6: Scoring idempotence | `fc.integer({min: 0, max: 1000})` for initial score + re-run crossing check |
| Property 7: High-score round-trip | `fc.integer({min: 0, max: 999999})` for highScore values |
| Property 8: High score monotone | `fc.array(fc.integer({min: 0, max: 1000}), {minLength: 1})` for sequence of round scores |
| Property 9: Hitbox inset | `fc.record({x: fc.integer(), y: fc.integer(), w: fc.integer({min: 10}), h: fc.integer({min: 10})})` |
| Property 10: Dead state freeze | `fc.record({y: fc.float(), vy: fc.float()})` at transition frame |
| Property 11: Score bar format after restart | `fc.integer({min: 0, max: 999999})` for highScore |

Each test is tagged:
```
// Feature: flappy-kiro, Property N: <property_text>
```

### Integration / Smoke Tests

- Load `app/index.html` via a local server and verify no console errors on startup.
- Verify canvas fills the viewport on load and after programmatic resize.
- Verify Score_Bar renders with correct text on first load (no prior localStorage).
- Verify audio plays on flap and game-over (manual check or headless audio mock).

### Manual Regression Checklist

- Ghost bobs in idle, pipes don't spawn.
- First input starts game and applies flap on the same frame.
- Score increments exactly once per pipe cleared.
- Game over overlay appears on collision; restart returns to idle state.
- High score persists across page reloads.
- Game remains playable if `app/assets/ghosty.png` is removed.
