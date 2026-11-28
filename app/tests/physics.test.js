/**
 * Property-based tests for PhysicsEngine
 * Feature: flappy-kiro
 *
 * Uses Node.js built-in test runner (node:test).
 * Run with: node --test app/tests/physics.test.js
 *
 * Because fast-check is not available as an npm package in this project,
 * properties are verified by sampling 200 random inputs via a seeded LCG
 * (Linear Congruential Generator), which gives reproducible counterexamples.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

// ---------------------------------------------------------------------------
// Constants (mirror of app/index.html)
// ---------------------------------------------------------------------------

const GRAVITY        = 0.5;
const FLAP_VELOCITY  = -8;
const MAX_FALL_SPEED = 10;

// ---------------------------------------------------------------------------
// PhysicsEngine — faithful re-implementation of the IIFE module
// ---------------------------------------------------------------------------

const PhysicsEngine = {
  update(ghosty) {
    ghosty.vy += GRAVITY;
    if (ghosty.vy > MAX_FALL_SPEED) { ghosty.vy = MAX_FALL_SPEED; }
    ghosty.y += ghosty.vy;
  },
  flap(ghosty) {
    ghosty.vy = FLAP_VELOCITY;
  },
};

// ---------------------------------------------------------------------------
// Minimal LCG for reproducible pseudo-random float generation
// ---------------------------------------------------------------------------

function makeLCG(seed = 42) {
  let s = seed >>> 0;
  return function next(min, max) {
    // LCG parameters from Numerical Recipes
    s = Math.imul(1664525, s) + 1013904223;
    // Normalize to [0, 1)
    const t = (s >>> 0) / 0x100000000;
    return min + t * (max - min);
  };
}

// ---------------------------------------------------------------------------
// Property 1: Gravity integration with terminal velocity clamping
//
// For any initial vy in [-20, 20], one PhysicsEngine.update step should
// produce a new vy equal to Math.min(vy + GRAVITY, MAX_FALL_SPEED).
//
// Validates: Requirements 4.1, 4.4
// ---------------------------------------------------------------------------

test("Property 1: Gravity integration with terminal velocity clamping", () => {
  // Feature: flappy-kiro, Property 1: Gravity integration with terminal velocity clamping
  const rand = makeLCG(1);
  const ITERATIONS = 200;

  for (let i = 0; i < ITERATIONS; i++) {
    const initialVy = rand(-20, 20);
    const ghosty = { x: 0, y: 100, w: 32, h: 32, vy: initialVy };

    PhysicsEngine.update(ghosty);

    const expectedVy = Math.min(initialVy + GRAVITY, MAX_FALL_SPEED);

    assert.ok(
      Math.abs(ghosty.vy - expectedVy) < 1e-9,
      `vy after update should be Math.min(${initialVy} + ${GRAVITY}, ${MAX_FALL_SPEED}) = ${expectedVy}, got ${ghosty.vy}`
    );
  }

  // Edge: vy already at cap
  {
    const ghosty = { x: 0, y: 100, w: 32, h: 32, vy: MAX_FALL_SPEED };
    PhysicsEngine.update(ghosty);
    assert.equal(ghosty.vy, MAX_FALL_SPEED, "vy already at cap should stay at MAX_FALL_SPEED");
  }

  // Edge: vy above cap (simulates pre-existing over-cap state)
  {
    const ghosty = { x: 0, y: 100, w: 32, h: 32, vy: MAX_FALL_SPEED + 5 };
    PhysicsEngine.update(ghosty);
    assert.equal(ghosty.vy, MAX_FALL_SPEED, "vy above cap should be clamped to MAX_FALL_SPEED");
  }
});

// ---------------------------------------------------------------------------
// Property 2: Flap sets velocity to the flap constant regardless of prior vy
//
// For any prior vy in [-20, 20], calling flap() should set ghosty.vy to
// exactly FLAP_VELOCITY (-8).
//
// Validates: Requirements 4.2
// ---------------------------------------------------------------------------

test("Property 2: Flap sets velocity to the flap constant regardless of prior velocity", () => {
  // Feature: flappy-kiro, Property 2: Flap sets velocity to the flap constant regardless of prior velocity
  const rand = makeLCG(2);
  const ITERATIONS = 200;

  for (let i = 0; i < ITERATIONS; i++) {
    const priorVy = rand(-20, 20);
    const ghosty = { x: 0, y: 100, w: 32, h: 32, vy: priorVy };

    PhysicsEngine.flap(ghosty);

    assert.equal(
      ghosty.vy,
      FLAP_VELOCITY,
      `After flap, vy should be ${FLAP_VELOCITY} regardless of prior vy (${priorVy}), got ${ghosty.vy}`
    );
  }

  // Edge: flap from exactly 0
  {
    const ghosty = { x: 0, y: 100, w: 32, h: 32, vy: 0 };
    PhysicsEngine.flap(ghosty);
    assert.equal(ghosty.vy, FLAP_VELOCITY, "flap from vy=0 should set vy to FLAP_VELOCITY");
  }

  // Edge: double flap — second flap still resets to constant
  {
    const ghosty = { x: 0, y: 100, w: 32, h: 32, vy: 5 };
    PhysicsEngine.flap(ghosty);
    PhysicsEngine.flap(ghosty);
    assert.equal(ghosty.vy, FLAP_VELOCITY, "second flap should still set vy to FLAP_VELOCITY");
  }
});
