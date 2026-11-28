# Bugfix Requirements Document

## Introduction

The Flappy Kiro character (ghosty sprite) renders at its full natural image size instead of a fixed game-appropriate size. Because `ghosty.png` has large natural pixel dimensions, the sprite fills most of the canvas, making the game unplayable — the character's face occupies nearly the entire viewport and cannot navigate pipe gaps. The fix must clamp the rendered sprite to a small, fixed size regardless of the source image's natural dimensions.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the ghosty sprite image has natural dimensions larger than the intended game size THEN the system renders the character at the full natural image dimensions, filling most of the canvas.
1.2 WHEN the character is rendered at full natural image size THEN the system makes the game unplayable because the sprite is too large to pass through pipe gaps.

### Expected Behavior (Correct)

2.1 WHEN the ghosty sprite image is loaded regardless of its natural dimensions THEN the system SHALL render the character at a fixed small size suitable for gameplay (e.g., 40×40 pixels).
2.2 WHEN the character is rendered at the fixed game size THEN the system SHALL allow the character to navigate through pipe gaps without filling the canvas.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the sprite image loads successfully THEN the system SHALL CONTINUE TO display the ghosty sprite image (not the fallback circle) for the character.
3.2 WHEN the sprite image fails to load THEN the system SHALL CONTINUE TO display the fallback 32×32 circle as the character.
3.3 WHEN the character is positioned on the canvas THEN the system SHALL CONTINUE TO center the character horizontally at 25% of the canvas width and vertically at 50% of the canvas height on game reset.
3.4 WHEN physics, collision detection, and scoring operate THEN the system SHALL CONTINUE TO use the character's width and height for hitbox calculations and center-point scoring.
