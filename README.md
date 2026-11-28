# Spec-Driven Development with Kiro

Hands-on workshop materials from the **Kiro Express** segment of the **re:Invent 2026 Watch & Build Party Faisalabad**, organized by **AWS User Group Faisalabad**.

| | |
|---|---|
| **Date** | Monday, November 30, 2026 |
| **Event** | re:Invent 2026 Watch & Build Party Faisalabad |
| **Organizer** | AWS User Group Faisalabad |
| **Segment** | Kiro Express |
| **Format** | Hands-on, build-along |
| **Project built** | Flappy Kiro, an arcade-style browser game |

![Flappy Kiro UI](img/example-ui.png)

## Overview

Participants used [Kiro](https://kiro.dev), AWS's AI-powered development environment, to build **Flappy Kiro** through spec-driven development. Instead of prompting for code directly, they first defined requirements, then reviewed an AI-generated design, and finally implemented the game from a task list. The game was the vehicle for the workflow.

## Learning Objectives

By the end of the workshop, participants could:

- Explain spec-driven development and how it differs from ad hoc prompting.
- Write requirements as user stories with testable acceptance criteria.
- Review and refine an AI-generated technical design.
- Use a generated task list to implement a feature step by step in the Kiro IDE.
- Guide Kiro's behavior with steering files.
- Fix a defect through a bugfix spec.

## Technologies and Tools

| Tool | Purpose |
|---|---|
| Kiro IDE | Specs, steering, and AI-assisted implementation |
| HTML5 Canvas | Game rendering |
| Vanilla JavaScript (ES6+) | Game logic, with `requestAnimationFrame` loop |
| Web Audio / HTML `<audio>` | Sound effects (WAV) |
| `localStorage` | High score persistence |

The game has no framework, bundler, or package manager.

## Workshop Flow

### 1. Set the context with steering
Steering files in [`.kiro/steering/`](.kiro/steering) give Kiro persistent project knowledge: product intent, tech stack, folder structure, and coding standards.

### 2. Define requirements
Starting from a short game description, Kiro generated [`requirements.md`](.kiro/specs/flappy-kiro/requirements.md). It contains a glossary, user stories, and acceptance criteria written in EARS-style notation (`WHEN ... THE system SHALL ...`). Participants reviewed and edited these before moving on.

### 3. Review the AI-assisted design
Kiro produced [`design.md`](.kiro/specs/flappy-kiro/design.md) from the approved requirements. It covers architecture, game states, components, and correctness properties.

### 4. Implement from tasks
Kiro broke the design into a sequenced list in [`tasks.md`](.kiro/specs/flappy-kiro/tasks.md). Participants ran tasks one at a time and reviewed the generated code in `app/`.

### 5. Fix a bug with a bugfix spec
The sprite initially rendered at its full image size, which made the game unplayable. The [`flappy-size-bug-fix`](.kiro/specs/flappy-size-bug-fix) spec records the defect, the expected behavior, and the behavior that must stay unchanged, then drives the fix.

## Repository Structure

```
.
├── app/
│   ├── index.html        # Game entry point
│   ├── assets/           # ghosty.png, jump.wav, game_over.wav
│   └── tests/            # Unit tests
├── img/                  # Reference screenshot
└── .kiro/
    ├── steering/         # Product, tech, structure, coding standards
    └── specs/
        ├── flappy-kiro/            # requirements, design, tasks
        └── flappy-size-bug-fix/    # bugfix, design, tasks
```

## Run the Game

No build step is required. Open `app/index.html` in a browser, or serve the folder locally:

```bash
python -m http.server --directory app
```

Controls: Space, click, or tap to flap.

## Follow Along

1. Install [Kiro](https://kiro.dev/downloads) and sign in.
2. Clone this repository and open it in the Kiro IDE.
3. Review the steering files, then open the specs under `.kiro/specs/`.
4. To rebuild the game from scratch, delete `app/index.html`, create a new spec from a short game description, and work through the requirements, design, and tasks stages.

## License

See [LICENCE.md](LICENCE.md).
