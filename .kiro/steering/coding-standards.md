# Coding Standards

## Class Naming Conventions

| Concept | Convention | Examples |
|---|---|---|
| Game entities | PascalCase noun | `Player`, `Pipe`, `PipePair` |
| Manager/controller classes | PascalCase + role suffix | `GameLoop`, `ScoreTracker`, `InputHandler` |
| Utility/helper classes | PascalCase | `AudioPlayer`, `CollisionDetector` |
| Constants | SCREAMING_SNAKE_CASE | `GRAVITY`, `PIPE_SPEED`, `GAP_SIZE` |
| Instance variables | camelCase | `this.velocityY`, `this.isAlive` |
| Private-by-convention fields | leading underscore | `this._canvas`, `this._ctx` |

## JavaScript Game Patterns

### Game Loop
Use `requestAnimationFrame` with a fixed-timestep or delta-time approach. Pass `delta` to all `update()` calls to keep physics frame-rate independent.

```js
class GameLoop {
  start() {
    this._lastTime = performance.now();
    requestAnimationFrame(this._tick.bind(this));
  }

  _tick(timestamp) {
    const delta = (timestamp - this._lastTime) / 1000; // seconds
    this._lastTime = timestamp;
    this.update(delta);
    this.draw();
    requestAnimationFrame(this._tick.bind(this));
  }
}
```

### Entity Structure
Every game entity should implement the same two-method interface:

```js
class Entity {
  update(delta) { /* mutate state */ }
  draw(ctx)     { /* render only, no state changes */ }
}
```

### Object Pooling for Pipes
Reuse `Pipe` objects instead of allocating new ones each cycle. When a pipe scrolls off screen, reset and re-queue it.

```js
// Recycle instead of: pipes.push(new Pipe(...))
const pipe = this._pool.pop() ?? new Pipe();
pipe.reset(x, gapY);
this._active.push(pipe);
```

### State Machine for Game States
Manage game flow with an explicit state rather than scattered boolean flags.

```js
const STATE = { IDLE: 'idle', PLAYING: 'playing', DEAD: 'dead' };
// switch on this._state inside update() and draw()
```

### Input Handling
Centralise input in one place. Decouple detection from action — record intent, then act on it during `update()`.

```js
class InputHandler {
  constructor() {
    this.jumpPressed = false;
    window.addEventListener('keydown', e => {
      if (e.code === 'Space') this.jumpPressed = true;
    });
    window.addEventListener('pointerdown', () => { this.jumpPressed = true; });
  }
  consume() { const v = this.jumpPressed; this.jumpPressed = false; return v; }
}
```

## Performance Guidelines

### Rendering
- Call `ctx.save()` / `ctx.restore()` around any transform or style change to avoid state bleed.
- Clear only the dirty region when possible; fall back to full `ctx.clearRect(0, 0, w, h)` if the whole canvas changes each frame (which it does here).
- Batch draw calls by type — draw all pipes, then the player, then the HUD. Avoid interleaving state changes.
- Pre-render static or rarely-changing elements (e.g. background clouds) to an offscreen canvas and `drawImage` it each frame.

### Memory
- Avoid creating objects inside the game loop (`new`, array literals `[]`, object literals `{}`). Allocate up front or use pools.
- Prefer typed arrays (`Float32Array`) for large numeric buffers if needed.
- Remove event listeners when they are no longer needed (e.g. on game over screen tear-down).

### Audio
- Load all audio assets once at startup; do not `fetch` or `new Audio()` during gameplay.
- Use the Web Audio API for low-latency sound effects; keep an `AudioContext` singleton.

### General
- Keep `update()` and `draw()` free of DOM queries. Cache element references at init time.
- Use `const` by default; `let` only when reassignment is required. Never use `var`.
- Avoid deep call stacks inside the game loop — keep logic flat and iterative.
