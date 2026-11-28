# Tech Stack

## Platform
- Pure browser-based game — no build system or bundler
- Vanilla HTML, CSS, and JavaScript (no frameworks)
- Files are served/opened directly in a browser

## Assets
- Sprites: PNG images
- Audio: WAV files via the Web Audio API or HTML `<audio>` elements

## Conventions
- No npm, no package.json, no transpilation — keep it dependency-free
- A single `index.html` in `app/` is the entry point
- JavaScript should be plain ES6+ (classes, arrow functions, `const`/`let`)
- Use `requestAnimationFrame` for the game loop
- Canvas API (`<canvas>`) is the expected rendering target

## Common Commands
No build step required. Open `app/index.html` in a browser to run the game.

For quick local serving (optional):
```
npx serve app
# or
python -m http.server --directory app
```
