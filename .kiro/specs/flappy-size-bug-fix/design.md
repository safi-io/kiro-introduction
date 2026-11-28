# Flappy Size Bug Fix — Bugfix Design

## Overview

The ghosty sprite is rendered at its full natural image dimensions because the bootstrap code
assigns `ghosty.w = imgW` and `ghosty.h = imgH` directly. For large source images this fills
the entire canvas, making the game unplayable. The fix replaces those two assignments with a
pair of fixed constants (`GHOST_W = 40`, `GHOST_H = 40`) so the character is always a small,
bird-sized sprite regardless of what the source PNG's natural dimensions happen to be.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug — the ghosty sprite's natural
  image dimensions are used as the rendered size instead of a fixed game-appropriate size.
- **Property (P)**: The desired behavior when the bug condition holds — the character SHALL be
  rendered at a fixed small size (40×40 px) that fits within pipe gaps and the game canvas.
- **Preservation**: All existing behaviors unrelated to sprite size that must remain unchanged
  after the fix: image display, fallback display, centering logic, hitbox dimensions, and
  physics/collision/scoring correctness.
- **ghosty**: The mutable object in `app/index.html` that tracks the character's position,
  velocity, width (`w`), and height (`h`).
- **imgW / imgH**: The natural pixel dimensions of the loaded `ghosty.png` image element,
  read via `naturalWidth` / `naturalHeight` (or fallback `.width` / `.height`).
- **GHOST_W / GHOST_H**: The proposed fixed constants (40 × 40 px) that replace `imgW`/`imgH`
  as the values for `ghosty.w` and `ghosty.h`.

## Bug Details

### Bug Condition

The bug manifests when `ghosty.png` has natural pixel dimensions larger than the intended
game character size. The bootstrap code inside the `loadAssets().then()` callback sets
`ghosty.w` and `ghosty.h` directly to the image's natural dimensions, so a large source
image produces an oversized character.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input — the loaded ghosty image asset (HTMLImageElement or OffscreenCanvas)
  OUTPUT: boolean

  LET imgW = input.naturalWidth  OR input.width  OR 32
  LET imgH = input.naturalHeight OR input.height OR 32

  RETURN imgW > INTENDED_GAME_SIZE OR imgH > INTENDED_GAME_SIZE
END FUNCTION
```

Where `INTENDED_GAME_SIZE` is the maximum dimension that keeps the sprite navigable through
pipe gaps (empirically ≤ ~50 px for a 120 px gap with 2 px inset hitbox).

### Examples

- **Large sprite (bug triggers)**: `ghosty.png` has natural dimensions of 200×200 px.
  `ghosty.w = 200`, `ghosty.h = 200`. The sprite fills most of the 120 px gap, making
  collision almost immediate; actual render size = 200×200 px (expected: 40×40 px).
- **Very large sprite (bug triggers)**: `ghosty.png` is 512×512 px. The character occupies
  most of the viewport width, making the game completely unplayable.
- **Correctly-sized sprite (bug does not trigger)**: `ghosty.png` is exactly 40×40 px.
  The assignment `ghosty.w = 40`, `ghosty.h = 40` happens to equal the intended size, so
  no visual defect appears — but the code is still fragile.
- **Fallback canvas (bug does not trigger)**: Image load fails and the fallback 32×32 canvas
  is returned. `ghosty.w = 32`, `ghosty.h = 32`, which is small enough to be playable.

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- The ghosty sprite image (when loaded successfully) must continue to be drawn on the canvas
  via `ctx.drawImage` — the fix only changes the destination width/height arguments, not
  whether the image is drawn.
- The fallback 32×32 circle canvas must continue to be used when `ghosty.png` fails to load.
- On game reset (`STATE.IDLE` transition), the character must continue to be centered at
  25% of canvas width and 50% of canvas height: `ghosty.x = canvas.width * 0.25 − ghosty.w / 2`
  and `ghosty.y = canvas.height * 0.5 − ghosty.h / 2`.
- Physics, collision detection, and scoring must continue to use `ghosty.w` and `ghosty.h`
  for hitbox calculations (`gx2 = ghosty.x + ghosty.w − 2`, etc.) and `ghosty.cx` for
  score crossing checks — these all derive from `ghosty.w`/`ghosty.h`, so fixing those
  values automatically keeps derived geometry consistent.

**Scope:**
All inputs that do NOT involve the initial sprite size assignment are unaffected. This
includes mouse clicks, spacebar flaps, touch inputs, pipe generation, scoring, and audio.

## Hypothesized Root Cause

Based on the bug description and code inspection, the cause is straightforward:

1. **Direct Assignment of Natural Dimensions**: In the `loadAssets().then()` bootstrap
   callback (bottom of `app/index.html`), `ghosty.w` and `ghosty.h` are set to `imgW` and
   `imgH` respectively — the raw natural pixel dimensions of the loaded image — with no cap
   or fixed override applied.
   - Relevant lines: `w: imgW` and `h: imgH` inside the `ghosty = { … }` object literal.

2. **No Size Constant Defined**: The codebase defines game constants (`GRAVITY`, `PIPE_WIDTH`,
   `GAP_HEIGHT`, etc.) at the top of the IIFE, but there is no `GHOST_W` / `GHOST_H`
   constant. Without a constant, the natural image size propagates unchecked.

3. **Image Source Size Not Controlled**: The source asset `ghosty.png` appears to have
   natural dimensions much larger than 40–50 px. The code has no defensive clamp, so any
   source image larger than the intended game size triggers the bug.

4. **Fallback Happens to Work**: The `onerror` fallback creates a 32×32 canvas, which
   produces a playable size by coincidence. This masks the structural defect when the real
   image is unavailable.

## Correctness Properties

Property 1: Bug Condition — Sprite Rendered at Fixed Game Size

_For any_ loaded ghosty image asset where `isBugCondition` returns true (natural dimensions
exceed the intended game size), the fixed bootstrap code SHALL assign `ghosty.w = GHOST_W`
and `ghosty.h = GHOST_H` (both 40 px), causing the sprite to be drawn at 40×40 px
regardless of the source image's natural dimensions.

**Validates: Requirements 2.1, 2.2**

Property 2: Preservation — Non-Size Behaviors Unchanged

_For any_ input or game event where `isBugCondition` does NOT hold (the sprite size
assignment path is not exercised, or the image is small enough that the fix produces the
same value), the fixed code SHALL produce exactly the same behavior as the original code,
preserving sprite display, fallback display, character centering, hitbox geometry, physics,
collision detection, and scoring.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

## Fix Implementation

### Changes Required

**File**: `app/index.html`

**Location**: The constants block near the top of the IIFE, and the `loadAssets().then()`
bootstrap callback at the bottom.

**Specific Changes**:

1. **Add Size Constants**: In the constants block, add:
   ```js
   const GHOST_W = 40;
   const GHOST_H = 40;
   ```

2. **Replace Natural-Dimension Assignment**: In the `loadAssets().then()` callback, change
   the `ghosty` object literal from:
   ```js
   ghosty = {
     w:  imgW,
     h:  imgH,
     …
   };
   ```
   to:
   ```js
   ghosty = {
     w:  GHOST_W,
     h:  GHOST_H,
     …
   };
   ```

3. **Remove Now-Unused Variables** (optional cleanup): `imgW` and `imgH` are only used to
   set `ghosty.w`/`ghosty.h`. After the fix they are no longer needed. They may be removed
   to avoid dead code, but this is not required for correctness.

No other files or functions require changes. The collision detector, physics engine,
renderer, and score manager all read `ghosty.w`/`ghosty.h` at runtime, so fixing the
assignment point propagates the correct size everywhere automatically.

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that
demonstrate the bug on the unfixed code, then verify that the fix produces the correct
size and preserves all existing behaviors.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the oversized sprite BEFORE implementing
the fix. Confirm or refute the root cause analysis. If refuted, re-hypothesize.

**Test Plan**: Write a test that simulates loading a large image asset (e.g., natural
dimensions of 200×200) and inspect the resulting `ghosty.w` and `ghosty.h` on the unfixed
code. Assert that they equal 40 — this will FAIL on unfixed code, confirming the bug.

**Test Cases**:
1. **Large Image Test**: Create a mock image with `naturalWidth = 200`, `naturalHeight = 200`;
   run the bootstrap; assert `ghosty.w === 40` and `ghosty.h === 40` — fails on unfixed code.
2. **Very Large Image Test**: Mock image with 512×512 natural dimensions; assert sprite
   dimensions are 40×40 — fails on unfixed code.
3. **Exact-Size Image Test**: Mock image with 40×40 natural dimensions; assert sprite
   dimensions are 40×40 — passes on both unfixed and fixed code (no regression introduced).
4. **Fallback Canvas Test**: Simulate image load failure (fallback 32×32 canvas); assert
   `ghosty.w === 40` and `ghosty.h === 40` after fix — fails on unfixed code (unfixed gives 32).

**Expected Counterexamples**:
- `ghosty.w` equals the natural image width (e.g., 200) rather than 40, confirming the
  direct-assignment root cause.

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function
produces the expected behavior.

**Pseudocode:**
```
FOR ALL image WHERE isBugCondition(image) DO
  ghosty := bootstrap_fixed(image)
  ASSERT ghosty.w === GHOST_W   // 40
  ASSERT ghosty.h === GHOST_H   // 40
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed
bootstrap produces the same `ghosty` state as the original.

**Pseudocode:**
```
FOR ALL image WHERE NOT isBugCondition(image) DO
  ASSERT bootstrap_original(image).w === bootstrap_fixed(image).w
  ASSERT bootstrap_original(image).h === bootstrap_fixed(image).h
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking
because:
- It generates many image dimension combinations automatically.
- It catches corner cases (e.g., images whose natural size happens to equal GHOST_W).
- It provides strong guarantees that the renderer, hitbox, and centering logic are
  unaffected across the full input domain.

**Test Plan**: Confirm on unfixed code that image display, fallback, centering, and hitbox
logic work correctly, then write property-based tests to verify they still work after the fix.

**Test Cases**:
1. **Sprite Display Preservation**: Verify `ctx.drawImage` is called with the ghosty image
   asset and dimensions `GHOST_W × GHOST_H` after fix; not with raw natural dimensions.
2. **Centering Preservation**: Verify `ghosty.x = canvas.width * 0.25 − GHOST_W / 2` and
   `ghosty.y = canvas.height * 0.5 − GHOST_H / 2` on `IDLE` transition.
3. **Hitbox Preservation**: Verify collision detector reads `ghosty.w = 40` and
   `ghosty.h = 40`, producing hitbox `gx2 = ghosty.x + 38`, `gy2 = ghosty.y + 38`.
4. **Fallback Display Preservation**: Verify that when the image load fails, the fallback
   32×32 circle canvas is still used as the draw source (even though `ghosty.w`/`ghosty.h`
   are now 40 instead of 32).

### Unit Tests

- Test that the bootstrap sets `ghosty.w` and `ghosty.h` to 40 for any image natural size.
- Test that `ghosty.x` and `ghosty.y` are computed from `GHOST_W`/`GHOST_H`, not `imgW`/`imgH`.
- Test edge cases: natural size exactly equals 40, natural size is 0, fallback canvas path.

### Property-Based Tests

- Generate random natural image dimensions (1–2000 px) and verify `ghosty.w === 40` and
  `ghosty.h === 40` after the fix for all of them.
- Generate random canvas sizes and verify the centering formula produces consistent results
  with the fixed sprite size across many viewport configurations.
- Verify that for small natural dimensions (≤ 40) the fixed code and original code would
  have produced the same centering position (since `GHOST_W = 40` for all cases).

### Integration Tests

- Load the actual `app/index.html` in a headless browser and confirm the rendered sprite
  occupies approximately 40×40 px on the canvas, not the full natural image size.
- Run the full game loop for several frames and verify no immediate collision occurs due to
  oversized sprite geometry.
- Verify the score bar, pipe rendering, and cloud rendering are unaffected after the fix.
