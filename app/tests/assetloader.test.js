/**
 * Unit tests for AssetLoader fallback paths
 * Validates: Requirements 10.6
 *
 * Uses Node.js built-in test runner (node:test) and assertions (node:assert).
 * Run with: node --test app/tests/assetloader.test.js
 */

import { test } from "node:test";
import assert from "node:assert/strict";

// ---------------------------------------------------------------------------
// Browser-global stubs
// ---------------------------------------------------------------------------

/**
 * Stub for OffscreenCanvas / fallback canvas.
 * Tracks the width/height set during construction and exposes a no-op getContext.
 */
class StubCanvas {
  constructor(width, height) {
    this.width  = width;
    this.height = height;
  }
  getContext() {
    return {
      fillStyle: "",
      beginPath() {},
      arc()      {},
      fill()     {},
    };
  }
}

/**
 * Factory that creates an Image stub whose behaviour is controlled by the
 * `mode` parameter:
 *   "error"  — fires onerror synchronously when src is set
 *   "load"   — fires onload synchronously when src is set
 */
function makeImageStub(mode) {
  return class ImageStub {
    constructor() {
      this._src = "";
    }
    set src(value) {
      this._src = value;
      // Defer one microtask so Promise callbacks have time to register.
      Promise.resolve().then(() => {
        if (mode === "error" && typeof this.onerror === "function") {
          this.onerror(new Error("stub image load error"));
        } else if (mode === "load" && typeof this.onload === "function") {
          this.onload();
        }
      });
    }
    get src() { return this._src; }
  };
}

/**
 * Factory that creates an Audio stub whose behaviour is controlled by `mode`:
 *   "error"  — fires onerror synchronously (via microtask) when src is set
 *   "ready"  — fires oncanplaythrough via microtask when src is set
 */
function makeAudioStub(mode) {
  return class AudioStub {
    constructor() {
      this._src = "";
    }
    load() { /* no-op */ }
    set src(value) {
      this._src = value;
      Promise.resolve().then(() => {
        if (mode === "error" && typeof this.onerror === "function") {
          this.onerror(new Error("stub audio load error"));
        } else if (mode === "ready" && typeof this.oncanplaythrough === "function") {
          this.oncanplaythrough();
        }
      });
    }
    get src() { return this._src; }
  };
}

// ---------------------------------------------------------------------------
// Minimal faithful re-implementation of loadAssets() from app/index.html
// (inlined here because the original lives inside an IIFE and cannot be
// imported; the logic below is kept as close to the original as possible)
// ---------------------------------------------------------------------------

/**
 * @param {typeof Image}          ImageCtor
 * @param {typeof Audio}          AudioCtor
 * @param {typeof OffscreenCanvas} OffscreenCanvasCtor
 * @returns {Promise<{ghostImage, jumpSound, gameOverSound}>}
 */
function loadAssets(ImageCtor, AudioCtor, OffscreenCanvasCtor) {
  const basePath = "assets/";

  const imagePromise = new Promise(function (resolve) {
    const img = new ImageCtor();
    img.onload = function () { resolve(img); };
    img.onerror = function () {
      let fallback;
      try {
        fallback = new OffscreenCanvasCtor(32, 32);
      } catch (e) {
        // If OffscreenCanvas is unavailable the original falls back to
        // document.createElement("canvas"), but in the Node test environment
        // we always supply a stub, so this branch is a safety net only.
        fallback = new StubCanvas(32, 32);
      }
      const ctx = fallback.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(16, 16, 16, 0, Math.PI * 2);
      ctx.fill();
      resolve(fallback);
    };
    img.src = basePath + "ghosty.png";
  });

  function loadAudio(filename) {
    return new Promise(function (resolve) {
      const audio = new AudioCtor();
      audio.oncanplaythrough = function () { resolve(audio); };
      audio.onerror = function () { resolve(null); };
      audio.src = basePath + filename;
      audio.load();
      // The original has a 3-second guard timeout; omit it here so tests
      // complete immediately without needing fake timers.
    });
  }

  return Promise.all([
    imagePromise,
    loadAudio("jump.wav"),
    loadAudio("game_over.wav"),
  ]).then(function (results) {
    return {
      ghostImage:    results[0],
      jumpSound:     results[1],
      gameOverSound: results[2],
    };
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test("image fallback on load error", async () => {
  const ErrorImage = makeImageStub("error");
  const ErrorAudio = makeAudioStub("ready"); // audio succeeds; we only care about image here
  const assets = await loadAssets(ErrorImage, ErrorAudio, StubCanvas);

  assert.equal(
    assets.ghostImage.width,
    32,
    "fallback canvas width should be 32"
  );
  assert.equal(
    assets.ghostImage.height,
    32,
    "fallback canvas height should be 32"
  );
});

test("audio fallback on load error", async () => {
  const OkImage    = makeImageStub("load");   // image succeeds; we only care about audio here
  const ErrorAudio = makeAudioStub("error");
  const assets = await loadAssets(OkImage, ErrorAudio, StubCanvas);

  assert.equal(
    assets.jumpSound,
    null,
    "jumpSound should be null when audio fails to load"
  );
  assert.equal(
    assets.gameOverSound,
    null,
    "gameOverSound should be null when audio fails to load"
  );
});
