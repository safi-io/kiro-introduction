# Product: Flappy Kiro

A browser-based Flappy Bird clone where the player controls a ghost character ("Kiro") navigating through gaps between green pipes.

## Gameplay
- The ghost falls due to gravity and jumps on player input (click or keypress)
- Pipes scroll from right to left with gaps the player must pass through
- Score increments each time the player clears a pipe pair
- High score is tracked and displayed alongside the current score
- Colliding with a pipe or the ground ends the game

## UI
- Score and high score shown at the bottom: `Score: X | High: X`
- Sketchy/hand-drawn art style background with cloud obstacles
- Ghost sprite: `app/assets/ghosty.png`
- Sound effects: `app/assets/jump.wav` (on jump), `app/assets/game_over.wav` (on death)

## Target Platform
Runs in a web browser. All game files live in the `app/` directory.
