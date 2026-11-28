# Implementation Plan

## Overview

Fix the ghost sprite size bug in Flappy Kiro. The ghost currently renders at its natural image dimensions (filling roughly half the canvas) instead of the intended 48×48 px fixed size. The fix adds `GHOST_W` and `GHOST_H` constants and replaces the dynamic dimension reads in the Bootstrap section.

## Tasks

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Ghost Renders At Natural Image Dimensions
  - **CRITICAL**: This test MUST FAIL on unfixed code — failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior — it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate that `ghosty.w` and `ghosty.h` are set to the natural image dimensions instead of fixed constants
  - **Scoped PBT Approach**: The bug is deterministic — scope the property to the concrete failing case: any image whose naturalWidth or naturalHeight differs from 48
  - In `app/tests/physics.test.js` (or a new test file), simulate the Bootstrap section with a mock `ghostImage` whose `naturalWidth` and `naturalHeight` are both 200 (a typical large PNG)
  - Assert that after the Bootstrap logic runs, `ghosty.w === 48` and `ghosty.h === 48`
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS with `ghosty.w` being 200, not 48 — this proves the bug exists
  - Document counterexample: `ghosty.w = 200, ghosty.h = 200` instead of `48, 48`
  - Mark task complete when the test is written, run, and the failure is documented
  - _Requirements: 1.1_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Ghost Initial Position Centers On Fixed Size
  - **IMPORTANT**: Follow observation-first methodology
  - Observe: on unfixed code with a 32×32 fallback image (the canvas-drawn circle), `ghosty.w = 32`, `ghosty.h = 32`, `ghosty.x = canvas.width * 0.25 - 16`, `ghosty.y = canvas.height * 0.5 - 16`
  - Write a property-based test: for any canvas dimensions (width, height), after Bootstrap runs with `GHOST_W = 48` and `GHOST_H = 48`, assert `ghosty.x === width * 0.25 - 24` and `ghosty.y === height * 0.5 - 24`
  - Also assert `ghosty.vy === 0` and that `ghosty.cx` / `ghosty.cy` getters return center coordinates correctly
  - Verify tests pass on UNFIXED code when using a 32×32 fallback image (the formula shape is preserved, only the constant changes)
  - **EXPECTED OUTCOME**: Tests PASS on unfixed code for the formula structure — confirms baseline centering behavior to preserve
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 2.1, 2.2_

- [x] 3. Fix ghost sprite size

  - [x] 3.1 Add `GHOST_W` and `GHOST_H` constants to the constants block
    - In `app/index.html`, locate the `// --- Constants ---` block near the top of the IIFE
    - Add `const GHOST_W = 48;` and `const GHOST_H = 48;` after the existing `SCORE_BAR_HEIGHT` constant
    - _Bug_Condition: isBugCondition(assets) where assets.ghostImage.naturalWidth !== 48 or naturalHeight !== 48_
    - _Expected_Behavior: ghosty.w === GHOST_W (48) and ghosty.h === GHOST_H (48) regardless of image natural dimensions_
    - _Preservation: Ghost initial x/y centering formula preserved — x: canvas.width * 0.25 - GHOST_W / 2, y: canvas.height * 0.5 - GHOST_H / 2_
    - _Requirements: 1.1, 2.1, 2.2_

  - [x] 3.2 Replace natural-dimension reads with fixed constants in the Bootstrap section
    - Remove the `var imgW` and `var imgH` variable declarations from the Bootstrap section
    - Replace `w: imgW` with `w: GHOST_W`
    - Replace `h: imgH` with `h: GHOST_H`
    - Replace `x: canvas.width * 0.25 - imgW / 2` with `x: canvas.width * 0.25 - GHOST_W / 2`
    - Replace `y: canvas.height * 0.5  - imgH / 2` with `y: canvas.height * 0.5  - GHOST_H / 2`
    - _Bug_Condition: isBugCondition(assets) where naturalWidth/naturalHeight drives ghosty dimensions_
    - _Expected_Behavior: ghosty.w === 48, ghosty.h === 48 for all loaded images_
    - _Preservation: ghosty.vy, ghosty.cx getter, ghosty.cy getter all unchanged_
    - _Requirements: 1.1, 2.1, 2.2, 3.1_

  - [x] 3.3 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Ghost Renders At Fixed 48×48 Size
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - The test from task 1 asserts `ghosty.w === 48` and `ghosty.h === 48` after Bootstrap
    - When this test passes, it confirms the fix resolves the bug
    - Run bug condition exploration test from step 1 against the fixed code
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 1.1_

  - [x] 3.4 Verify preservation tests still pass
    - **Property 2: Preservation** - Ghost Initial Position Centers On Fixed Size
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Run preservation property tests from step 2 against the fixed code
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions in centering logic or getter behavior)
    - Confirm all tests still pass after fix

- [ ] 4. Checkpoint — Ensure all tests pass
  - Run the full test suite (`npm test` or equivalent) and confirm every test is green
  - Visually verify in the browser that the ghost sprite is small enough to fit through the gap (48 px fits inside the 120 px GAP_HEIGHT)
  - Ensure all tests pass; ask the user if any questions arise

## Notes

- The fix is confined to `app/index.html`. No other files need changes.
- `GHOST_W = 48` and `GHOST_H = 48` were chosen because 48 px is less than half of `GAP_HEIGHT` (120 px), giving the player a comfortable target.
- The exploration test (task 1) is expected to **fail** on unfixed code — that failure is proof the bug exists.
- The preservation test (task 2) is expected to **pass** on unfixed code — it establishes the baseline centering behavior that must survive the fix.
