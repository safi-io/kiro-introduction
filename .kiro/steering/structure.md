# Project Structure

```
kiro-introduction/
├── app/                  # All game source files (the deliverable)
│   ├── assets/
│   │   ├── ghosty.png    # Player sprite
│   │   ├── jump.wav      # Jump sound effect
│   │   └── game_over.wav # Game over sound effect
│   └── index.html        # Game entry point (to be created)
├── img/
│   └── example-ui.png    # Reference screenshot of the target UI
├── .kiro/
│   ├── steering/         # AI steering documents
│   └── specs/            # Spec-driven feature definitions
├── README.md
├── LICENCE.md
└── .gitignore
```

## Key Rules
- All game code belongs inside `app/`. Do not place source files at the repo root.
- `app/assets/` is for static assets only — sprites and audio. Do not add code here.
- `img/` is for documentation screenshots; do not modify it during development.
- The `example-ui.png` in `img/` is the visual reference for the intended look and feel.
