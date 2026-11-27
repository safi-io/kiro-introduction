# Implementation Plan: Flappy Kiro

## Overview

Build the complete Flappy Kiro game as a single `app/index.html` file. Each task maps to one or more modules from the design. Tasks are ordered so each step produces runnable, integrated code — no orphaned logic.

## Tasks

- [ ] 1. Scaffold `app/index.html` with canvas, IIFE shell, and constants
  - Create `app/index.html` with an inline `<style>` block that sets `margin: 0` and `overflow: hidden` on `body`, and a `<canvas id="game">` element
  - Inside a `<script>` IIFE, declare all named constants: `GRAVITY`, `FLAP_VELOCITY`, `MAX_FALL_SPEED`, `PIPE_SPEED`, `PIPE_SPAWN_INTERVAL`, `MAX_PIPES`, `GAP_HEIGHT`, `GAP_MARGIN_TOP`, `GAP_MARGIN_BOTTOM`, `PIPE_WIDTH`, `CAP_OVERHANG`, `CAP_HEIGHT`, `SCORE_BAR_HEIGHT`, and the `STATE` enum object
  - Wire the canvas to fill the viewport on load and on `window.resize` (set `canvas.width` / `canvas.height` from `window.innerWidth` / `window.innerHeight`)
  - _Requirements: 1.1, 1.3, 1.4, 10.1, 10.2, 10.3, 10.4_

- [ ] 2. Implement AssetLoader with fallbacks
  - [ ] 2.1 Write the `AssetLoader` module that returns a Promise resolving to `{ ghostImage, jumpSound, gameOverSound }`
    - Load `ghosty.png` via `new Image()`; on error substitute a 32×32 white filled circle drawn to an `OffscreenCanvas` (or plain `<canvas>`)
    - Load `jump.wav` and `game_over.wav` via `new Audio()`; on error set the reference to `null`
    - Resolve only after all three assets settle (success or fallback)
    - _Requirements: 10.6_

  - [ ]* 2.2 Write unit tests for AssetLoader fallback paths
    - Test that a failed image load produces an `OffscreenCanvas` / `<canvas>` fallback with correct dimensions
    - Test that failed audio loads produce `null` references
    - _Requirements: 10.6_

- [ ] 3. Implement AudioManager
  - Write the `AudioManager` module with a single `play(sound)` method
  - If `sound` is `null`, return immediately (no-op)
  - Otherwise reset `sound.currentTime = 0` then call `sound.play()`, catching the returned Promise rejection silently with `.catch(() => {})`
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [ ] 4. Implement PhysicsEngine and Ghosty data model
  - [ ] 4.1 Define the `ghosty` object literal with fields `x`, `y`, `w`, `h`, `vy`, and `cx`/`cy` getters
    - Initial position: `x = canvas.width * 0.25 − w/2`, `y = canvas.height * 0.5 − h/2`, `vy = 0`
    - _Requirements: 2.1_

  - [ ] 4.2 Write `PhysicsEngine.update(ghosty)` applying one integration step: add `GRAVITY` to `vy`, clamp `vy` to `MAX_FALL_SPEED`, add `vy` to `y`
    - Write `PhysicsEngine.flap(ghosty)` setting `ghosty.vy = FLAP_VELOCITY`
    - _Requirements: 4.1, 4.2, 4.4, 4.5_

  - [ ]* 4.3 Write property test for gravity integration with terminal velocity clamping (Property 1)
    - Use `fc.float({min: -20, max: 20})` for initial `vy`; assert new vy equals `Math.min(vy + GRAVITY, MAX_FALL_SPEED)`
    - **Property 1: Gravity integration with terminal velocity clamping**
    - **Validates: Requirements 4.1, 4.4**

  - [ ]* 4.4 Write property test for flap velocity reset (Property 2)
    - Use `fc.float({min: -20, max: 20})` for prior `vy`; assert `ghosty.vy === FLAP_VELOCITY` after `flap()`
    - **Property 2: Flap sets velocity to the flap constant regardless of prior velocity**
    - **Validates: Requirements 4.2**

- [ ] 5. Implement PipeManager and PipePair data model
  - [ ] 5.1 Define the `PipePair` factory and write `PipeManager` with `pipes` array and `update(canvas)` method
    - `update` scrolls all pipes left by `PIPE_SPEED`, removes pipes with `right <= 0`, and spawns a new pipe when the last-spawned pipe's left edge is at least `PIPE_SPAWN_INTERVAL` px from the right edge (capped at `MAX_PIPES`)
    - Gap center y is chosen with `Math.random()` constrained so `gapTop >= GAP_MARGIN_TOP` and `gapTop + GAP_HEIGHT <= canvas.height − SCORE_BAR_HEIGHT − GAP_MARGIN_BOTTOM`
    - Expose `PipeManager.reset()` to clear the array
    - _Requirements: 3.3, 5.1, 5.2, 5.3, 5.5_

  - [ ]* 5.2 Write property test for pipe gap always within safe margins (Property 3)
    - Use `fc.integer({min: 200, max: 1000})` for canvas height; spawn a pipe and assert `gapTop >= 50` and `gapTop + GAP_HEIGHT <= canvasHeight − SCORE_BAR_HEIGHT − 50`
    - **Property 3: Pipe gap always falls within safe margins**
    - **Validates: Requirements 5.3**

  - [ ]* 5.3 Write property test for pipe count cap (Property 4)
    - Drive `PipeManager.update` for up to 500 frames; assert `pipes.length <= MAX_PIPES` after every frame
    - **Property 4: Pipe count never exceeds the cap**
    - **Validates: Requirements 3.3, 5.2**

  - [ ]* 5.4 Write property test for off-screen pipe removal (Property 5)
    - Use `fc.record({x: fc.integer({min: -1000, max: 0}), width: ...})` to construct already-offscreen pipes; after one `update` call assert none remain in the array
    - **Property 5: Off-screen pipes are removed**
    - **Validates: Requirements 5.5**

- [ ] 6. Implement CollisionDetector
  - [ ] 6.1 Write `CollisionDetector.check(ghosty, pipes, canvas)` returning `true` on a hit
    - Compute Ghosty hitbox with 2 px inset on each side
    - Check AABB overlap against each pipe's top-pipe rectangle and bottom-pipe rectangle (caps included, `x − CAP_OVERHANG` to `x + PIPE_WIDTH + CAP_OVERHANG`)
    - Check boundary violations: `gy1 < 0` (top) and `gy2 > canvas.height − SCORE_BAR_HEIGHT` (floor)
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ]* 6.2 Write property test for Ghosty hitbox inset symmetry (Property 9)
    - Use `fc.record({x: fc.integer(), y: fc.integer(), w: fc.integer({min: 10}), h: fc.integer({min: 10})})` and assert hitbox is `(x+2, y+2, w−4, h−4)`
    - **Property 9: Ghosty hitbox inset is symmetric and strictly interior**
    - **Validates: Requirements 7.1**

  - [ ]* 6.3 Write unit tests for CollisionDetector
    - Test exact overlap with top pipe, bottom pipe, left boundary, right boundary, top canvas edge, floor edge
    - Test near-miss coordinates that must NOT trigger collision
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 7. Implement ScoreManager
  - [ ] 7.1 Write `ScoreManager` with `score`, `highScore`, `checkCrossings(ghosty, pipes)`, `updateHighScore()`, and `loadHighScore()` 
    - `checkCrossings`: for each pipe not yet `.scored`, when `ghosty.cx >= pipe.x + PIPE_WIDTH`, set `pipe.scored = true` and increment `score`
    - `updateHighScore`: if `score > highScore`, set `highScore = score` and attempt `localStorage.setItem("flappyKiroHighScore", highScore)` inside a `try/catch`
    - `loadHighScore`: attempt `localStorage.getItem("flappyKiroHighScore")` inside a `try/catch`; default to `0` on error or missing key
    - _Requirements: 6.1, 6.3, 6.4, 6.5, 6.6_

  - [ ]* 7.2 Write property test for scoring idempotence (Property 6)
    - Mark a pipe `.scored = true`, then run `checkCrossings` again with any ghosty position; assert score does not change
    - **Property 6: Scored pipe stays scored (idempotence)**
    - **Validates: Requirements 6.1**

  - [ ]* 7.3 Write property test for high-score round-trip (Property 7)
    - Use `fc.integer({min: 0, max: 999999})`; write via `updateHighScore` and read via `loadHighScore`; assert values match
    - **Property 7: High-score round-trip through localStorage**
    - **Validates: Requirements 6.4, 6.5**

  - [ ]* 7.4 Write property test for high-score monotonicity (Property 8)
    - Use `fc.array(fc.integer({min: 0, max: 1000}), {minLength: 1})` as a sequence of round scores; simulate rounds and assert `highScore` never decreases
    - **Property 8: High score is monotonically non-decreasing across rounds**
    - **Validates: Requirements 6.3**

- [ ] 8. Implement StateManager
  - [ ] 8.1 Write `StateManager` with `state` property (initial `"IDLE"`) and `transition(newState)` method
    - `* → IDLE`: reset `ghosty` position/velocity, call `PipeManager.reset()`, set `ScoreManager.score = 0`
    - `IDLE → PLAYING`: call `PhysicsEngine.flap(ghosty)` to apply the first flap impulse
    - `PLAYING → DEAD`: set a `frozen` flag to prevent further physics, call `AudioManager.play(assets.gameOverSound)`, call `ScoreManager.updateHighScore()`
    - _Requirements: 3.1, 3.2, 7.4, 7.5, 8.1_

  - [ ]* 8.2 Write unit tests for StateManager transitions
    - Test that `IDLE → PLAYING` applies a flap (ghosty.vy equals FLAP_VELOCITY)
    - Test that `PLAYING → DEAD` sets the frozen flag and ghosty state remains unchanged afterwards
    - Test that `DEAD → IDLE` resets score, pipes, and ghosty position
    - _Requirements: 3.1, 3.2, 7.5, 8.1_

- [ ] 9. Checkpoint — wire update logic and verify core loop
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Implement Renderer
  - [ ] 10.1 Write `Renderer.draw(state, ghosty, pipes, scoreManager, assets, canvas, timestamp)` drawing all layers in order
    - **Layer 1 — Background**: fill `#87CEEB`, draw three cloud blobs using arc-based shapes at positions stored as fractions of canvas dimensions
    - **Layer 2 — Pipes**: for each `PipePair`, fill `#4CAF50` for body rect then draw cap rect (`x − CAP_OVERHANG`, width `PIPE_WIDTH + CAP_OVERHANG * 2`, height `CAP_HEIGHT`) at the open end of each pipe
    - **Layer 3 — Ghosty**: `drawImage` of `assets.ghostImage` (or fallback); in `IDLE` state apply bobbing offset `Math.sin(timestamp / 500) * 10`
    - **Layer 4 — Score_Bar**: `#333` rect at bottom `SCORE_BAR_HEIGHT` tall; white monospace text `"Score: N | High: N"`
    - **Layer 5 — Overlays**: `IDLE` → centered `"Click or press Space to start"`; `DEAD` → semi-transparent rect + `"Game Over"` heading + score below
    - _Requirements: 1.2, 1.5, 2.2, 2.3, 5.4, 6.2, 7.6_

  - [ ]* 10.2 Write unit tests for Renderer overlay text
    - Mock a `CanvasRenderingContext2D` and assert that in `IDLE` state `fillText` is called with the start prompt string
    - Assert that in `DEAD` state `fillText` is called with `"Game Over"`
    - _Requirements: 2.3, 7.6_

- [ ] 11. Implement input handling and wire GameLoop
  - [ ] 11.1 Attach `keydown` (spacebar), `click`, and `touchstart` listeners on the canvas
    - In `IDLE`: call `StateManager.transition("PLAYING")`
    - In `PLAYING`: call `PhysicsEngine.flap(ghosty)` and `AudioManager.play(assets.jumpSound)`
    - In `DEAD`: call `StateManager.transition("IDLE")`
    - Ignore all other states per Requirement 3.4
    - _Requirements: 3.1, 3.4, 4.2, 4.3, 8.1, 9.1_

  - [ ] 11.2 Write the `GameLoop` `loop(timestamp)` function and start it with `requestAnimationFrame`
    - If `state === "PLAYING"` and not `frozen`: call `PhysicsEngine.update`, `PipeManager.update`, `CollisionDetector.check` (transition to `DEAD` on hit), `ScoreManager.checkCrossings`
    - Always call `Renderer.draw`
    - Schedule next frame with `requestAnimationFrame(loop)`
    - _Requirements: 4.1, 4.5, 5.1, 6.1, 7.1, 7.2, 7.3, 10.3_

- [ ] 12. Implement property tests for StateManager and dead-state freeze
  - [ ]* 12.1 Write property test for dead state physics freeze (Property 10)
    - Use `fc.record({y: fc.float(), vy: fc.float()})` as ghosty state at transition; call `PhysicsEngine.update` N times while `frozen`; assert `y` and `vy` are unchanged
    - **Property 10: Dead state freezes physics**
    - **Validates: Requirements 7.5**

  - [ ]* 12.2 Write property test for score bar format after restart (Property 11)
    - Use `fc.integer({min: 0, max: 999999})` for `highScore`; simulate `DEAD → IDLE` transition; assert score bar text contains `"Score: 0 | High: " + highScore`
    - **Property 11: Score bar text format is preserved after restart**
    - **Validates: Requirements 8.2**

- [ ] 13. Final checkpoint — integration smoke tests and format validation
  - Ensure all property-based and unit tests pass, ask the user if questions arise.
  - Verify `app/index.html` opens from `file://` without console errors
  - Verify canvas fills the viewport on load and after programmatic resize
  - Verify Score_Bar shows `"Score: 0 | High: 0"` on first run with no prior `localStorage` key
  - _Requirements: 1.1, 1.4, 1.2, 10.5_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical breaks
- Property tests use **fast-check** as described in the design's Testing Strategy section; each test should be tagged `// Feature: flappy-kiro, Property N: <property_text>`
- Unit tests and property tests are complementary — both are sub-tasks under their parent implementation task
- The game is a single `app/index.html` file; there is no build step or package manager

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3"] },
    { "id": 2, "tasks": ["2.2", "4.1"] },
    { "id": 3, "tasks": ["4.2"] },
    { "id": 4, "tasks": ["4.3", "4.4", "5.1"] },
    { "id": 5, "tasks": ["5.2", "5.3", "5.4", "6.1"] },
    { "id": 6, "tasks": ["6.2", "6.3", "7.1"] },
    { "id": 7, "tasks": ["7.2", "7.3", "7.4", "8.1"] },
    { "id": 8, "tasks": ["8.2"] },
    { "id": 9, "tasks": ["9"] },
    { "id": 10, "tasks": ["10.1"] },
    { "id": 11, "tasks": ["10.2", "11.1"] },
    { "id": 12, "tasks": ["11.2"] },
    { "id": 13, "tasks": ["12.1", "12.2"] },
    { "id": 14, "tasks": ["13"] }
  ]
}
```
