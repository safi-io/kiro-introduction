# Requirements Document

## Introduction

Flappy Kiro is a browser-based retro endless scroller game inspired by Flappy Bird. The player controls a ghost character (Ghosty) through an infinite series of pipe obstacles. The game runs entirely client-side as a single HTML file using HTML5 Canvas, with no frameworks or build tools. It features hand-drawn visuals, audio feedback, persistent high scores, and straightforward one-button controls.

## Glossary

- **Game**: The Flappy Kiro browser application rendered in an HTML5 Canvas element.
- **Ghosty**: The player-controlled ghost sprite rendered using the `ghosty.png` asset.
- **Pipe_Pair**: A pair of green pipes — one descending from the top edge and one rising from the bottom edge — with a fixed gap between them through which Ghosty must pass.
- **Gap**: The vertical opening between the top and bottom pipe of a Pipe_Pair.
- **Score**: The count of Pipe_Pairs Ghosty has successfully passed through in the current session.
- **High_Score**: The all-time maximum Score, persisted in `localStorage`.
- **Score_Bar**: The dark charcoal bar rendered at the bottom of the canvas displaying the current Score and High_Score.
- **Idle_State**: The game state before the first player input, where Ghosty hovers and pipes have not yet appeared.
- **Playing_State**: The active game state in which physics, pipe movement, and collision detection are running.
- **Dead_State**: The game state entered when a collision or boundary violation ends the round.
- **Flap**: The upward impulse applied to Ghosty when the player presses spacebar, clicks, or taps.
- **Canvas**: The HTML5 `<canvas>` element that occupies the full browser viewport and renders all game visuals.

---

## Requirements

### Requirement 1: Game Initialization and Layout

**User Story:** As a player, I want the game to load immediately in my browser with a full-screen canvas and a visible score bar, so that I can start playing without any setup.

#### Acceptance Criteria

1. THE Game SHALL render a single HTML5 Canvas whose width and height each match the browser viewport dimensions to within 1 CSS pixel.
2. THE Game SHALL display the Score_Bar as a strip anchored to the bottom of the Canvas, showing "Score: 0 | High: 0" on first run when no stored High_Score exists, and "Score: 0 | High: X" on subsequent runs where X is the stored High_Score.
3. THE Game SHALL load from a single file `app/index.html` with no external dependencies beyond the asset files in `app/assets/`.
4. WHEN the browser window is resized, THE Canvas SHALL update its width and height to match the new viewport dimensions within 100 milliseconds.
5. THE Game SHALL render a background layer covering the full Canvas that is visually distinct from game objects, composed of a solid light-colored fill and at least three non-overlapping cloud shapes rendered using Canvas drawing primitives.

---

### Requirement 2: Idle State

**User Story:** As a player, I want to see the ghost on screen before I start playing, so that I understand what I'm controlling.

#### Acceptance Criteria

1. WHEN the Game first loads, THE Game SHALL enter Idle_State with Ghosty visible at a horizontal position of 25% of the Canvas width and vertically centered at 50% of the Canvas height.
2. WHILE in Idle_State, THE Game SHALL apply a vertical bobbing animation to Ghosty with a displacement of 10 pixels above and below the vertical center and a full cycle duration of 1000 milliseconds.
3. WHILE in Idle_State, THE Game SHALL display a start prompt containing the text "Click or press Space to start" overlaid on the Canvas.
4. WHILE in Idle_State, THE Game SHALL NOT spawn Pipe_Pairs or apply gravity to Ghosty.

---

### Requirement 3: Starting the Game

**User Story:** As a player, I want to start the game with a single input, so that the transition from waiting to playing feels instant.

#### Acceptance Criteria

1. WHEN the player presses the spacebar, clicks the Canvas, or taps the Canvas while in Idle_State, THE Game SHALL transition to Playing_State.
2. WHEN the Game transitions to Playing_State, THE Game SHALL apply the first Flap to Ghosty within the same animation frame as the state change, setting Ghosty's vertical velocity to the Flap_Velocity value.
3. WHEN the Game transitions to Playing_State, THE Game SHALL begin spawning Pipe_Pairs from the right edge of the Canvas at a fixed horizontal interval between 150 and 400 pixels, with no more than 3 Pipe_Pairs present on the Canvas at any time.
4. IF the player presses the spacebar, clicks the Canvas, or taps the Canvas while NOT in Idle_State, THEN THE Game SHALL ignore the input without altering the current state.

---

### Requirement 4: Ghost Physics

**User Story:** As a player, I want the ghost to fall under gravity and flap upward when I press the control, so that the core challenge of timing my inputs feels responsive.

#### Acceptance Criteria

1. WHILE in Playing_State, THE Game SHALL apply a constant downward gravitational acceleration of 0.5 pixels per frame squared to Ghosty each animation frame.
2. WHEN the player presses spacebar, clicks the Canvas, or taps the Canvas while in Playing_State, THE Game SHALL set Ghosty's vertical velocity to an upward value of 8 pixels per frame, replacing any current vertical velocity.
3. WHEN a Flap occurs, THE Game SHALL play the `jump.wav` audio asset.
4. WHILE in Playing_State, THE Game SHALL clamp Ghosty's downward velocity to a maximum of 10 pixels per frame so Ghosty does not accelerate indefinitely.
5. WHILE in Playing_State, THE Game SHALL update Ghosty's vertical position each animation frame based on the current velocity.

---

### Requirement 5: Pipe Obstacles

**User Story:** As a player, I want pipes to continuously scroll toward me, so that the game presents an endless challenge.

#### Acceptance Criteria

1. WHILE in Playing_State, THE Game SHALL scroll all active Pipe_Pairs from right to left at 4 pixels per animation frame.
2. WHEN the most recently spawned Pipe_Pair has scrolled at least 200 pixels from the right edge of the Canvas, THE Game SHALL spawn a new Pipe_Pair at the right edge of the Canvas.
3. THE Game SHALL set the vertical position of each Pipe_Pair's Gap to a randomly selected value such that the top of the Gap is no less than 50 pixels from the top of the Canvas and the bottom of the Gap is no less than 50 pixels from the top of the Ground, with the Gap height fixed at 120 pixels.
4. THE Game SHALL render each pipe as a filled rectangle with a cap rectangle at its open end that is 6 pixels wider on each side and 12 pixels tall.
5. WHEN a Pipe_Pair scrolls fully off the left edge of the Canvas, THE Game SHALL remove it from the active set.

---

### Requirement 6: Scoring

**User Story:** As a player, I want my score to increase each time I clear a pipe gap, so that I have a clear measure of progress.

#### Acceptance Criteria

1. WHEN Ghosty's center x-coordinate crosses the x-coordinate of a Pipe_Pair's right edge for the first time during Playing_State, THE Game SHALL increment Score by 1 and mark that Pipe_Pair as scored for the remainder of that round.
2. THE Score_Bar SHALL display the updated Score within the same rendered frame as each increment.
3. WHEN Score exceeds the stored High_Score, THE Game SHALL update High_Score to equal Score.
4. WHEN High_Score is updated, THE Game SHALL write High_Score to `localStorage` under the key `"flappyKiroHighScore"`.
5. WHEN the Game loads, THE Game SHALL read High_Score from `localStorage` key `"flappyKiroHighScore"` and display it in the Score_Bar; IF no value is stored, High_Score SHALL default to 0.
6. IF `localStorage` is unavailable when the Game attempts to read or write High_Score, THEN THE Game SHALL treat High_Score as 0 for that session without displaying an error to the player.

---

### Requirement 7: Collision Detection and Game Over

**User Story:** As a player, I want the game to end immediately when I hit a pipe or fly off-screen, so that the rules feel fair and clear.

#### Acceptance Criteria

1. WHILE Playing_State is active, WHEN Ghosty's bounding box overlaps any Pipe_Pair's bounding box, THE Game SHALL transition to Dead_State. The bounding box for Ghosty is defined as its sprite's rectangular pixel boundary with a 2-pixel inset on each side.
2. WHILE Playing_State is active, WHEN Ghosty's vertical position moves above the top edge of the Canvas (y < 0), THE Game SHALL transition to Dead_State.
3. WHILE Playing_State is active, WHEN Ghosty's vertical position moves below the top of the Score_Bar (y > Canvas height minus Score_Bar height), THE Game SHALL transition to Dead_State.
4. WHEN the Game transitions to Dead_State, THE Game SHALL play the `game_over.wav` audio asset within 50 milliseconds of the transition.
5. WHEN the Game transitions to Dead_State, THE Game SHALL immediately stop pipe movement and ghost physics on the same frame the transition occurs.
6. WHEN the Game transitions to Dead_State, THE Game SHALL display a "Game Over" overlay centered horizontally and vertically on the Canvas, showing the final Score directly below the "Game Over" text.
7. IF the `game_over.wav` audio asset fails to load or play, THEN THE Game SHALL still transition to Dead_State and display the Game Over overlay without audio.

---

### Requirement 8: Restarting the Game

**User Story:** As a player, I want to restart the game immediately after a game over without reloading the page, so that I can try again quickly.

#### Acceptance Criteria

1. WHEN the player presses spacebar, clicks the Canvas, or taps the Canvas while in Dead_State, THE Game SHALL reset Score to 0, reset Ghosty's velocity to zero, remove all active Pipe_Pairs, reposition Ghosty to the horizontal center-left of the Canvas and vertically centered above the Score_Bar, and transition to Idle_State.
2. WHEN the Game transitions to Idle_State after a restart, THE Game SHALL display the Score_Bar showing "Score: 0 | High: X" where X is the High_Score value retained from the round that just ended, preserving it across any number of restart cycles within the same page load.

---

### Requirement 9: Audio

**User Story:** As a player, I want audio feedback for my actions and game events, so that the game feels responsive and polished.

#### Acceptance Criteria

1. WHEN a Flap occurs, THE Game SHALL play `app/assets/jump.wav` from the beginning.
2. WHEN the game transitions to Dead_State, THE Game SHALL play `app/assets/game_over.wav` from the beginning.
3. IF a sound would play and playback fails for any reason, THEN THE Game SHALL silently suppress the error without surfacing it to the player or interrupting game execution.
4. THE Game SHALL allow the same sound to be retriggered before its previous playback finishes by restarting it from the beginning, such that each Flap in a rapid sequence produces an audible sound.

---

### Requirement 10: Technical Delivery

**User Story:** As a developer, I want the game delivered as a single self-contained HTML file, so that it runs in any modern browser without installation or a server.

#### Acceptance Criteria

1. THE Game SHALL be delivered as `app/index.html`, a single file with HTML, CSS, and JavaScript either inline or referenced only via relative paths to files within `app/`.
2. THE Game SHALL use the HTML5 `<canvas>` API for all game rendering.
3. THE Game SHALL use `requestAnimationFrame` for the main game loop.
4. THE Game SHALL NOT require any server, build tool, npm package, or external CDN resource to function.
5. WHEN opened as a local file via a `file://` URL in the current stable release of Chrome, Firefox, or Safari, THE Game SHALL load and reach a playable state within 5 seconds on a machine meeting minimum hardware requirements, without any browser console errors that halt execution.
6. IF any asset file referenced via a relative path within `app/` is missing or fails to load, THEN THE Game SHALL fall back to a programmatically rendered substitute (such as a solid-color shape) so that the game remains playable without that asset.
