# Rock Paper Scissors

A fast, responsive browser game built with HTML, CSS and JavaScript. Challenge the computer in Endless, Best of 3 or Best of 5 mode.

## View
https://rock-paper-scissor-game-self-delta.vercel.app/

## Features
- Three match modes, randomized computer moves and clear round results
- Lifetime wins, losses, ties, win rate and streaks
- Recent-round history and local browser persistence
- Keyboard controls: R/P/S or 1/2/3, and N for a new match
- Light and dark themes; responsive layout and reduced-motion support
- Tested game engine, without any third-party dependencies

## Run locally
From the repository root, serve the game folder:

```bash
python -m http.server 8000 --directory rock-paper-scissor
```

Open http://localhost:8000/ in your browser. A local server is needed for the JavaScript module imports.

## Tests
With Node.js installed:

```bash
node --test tests/engine.test.mjs
```

Tests cover all nine move combinations, match completion, streaks, persistence and legacy score migration.

## Author
Prathmesh Masurkar
