# RPS · Rock Paper Scissors

[Play RPS](https://rpsbyprathmesh.vercel.app/) · [Read the game engine](rock-paper-scissor/script/engine.mjs) · [Explore the tests](tests/engine.test.mjs)

Try a best-of-five match using only the keyboard. A tie keeps your winning streak alive, but it still counts toward the total rounds used to calculate your win rate.

[![Match controls and score display](https://raw.githubusercontent.com/prathmesh-pm7/prathmesh.dev/main/about-me/images/rock-paper-scissors-preview.jpg)](https://rpsbyprathmesh.vercel.app/)

## How to play

| Mode | Finish line |
| --- | --- |
| Best of 3 | First to two wins |
| Best of 5 | First to three wins |
| Endless | Play until you start a new match |

Select a move on screen or use **R / 1** for rock, **P / 2** for paper and **S / 3** for scissors. Press **N** for a new match.

A new match clears the match score and keeps your lifetime record and last 12 rounds. The game saves progress in your browser when local storage is available. You can switch between light and dark themes.

## Run locally

From the repository root, serve the JavaScript modules over HTTP with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory rock-paper-scissor
```

Open [localhost:8000](http://localhost:8000/). No package installation is needed.

## Test the scoring rules

The [browser script](rock-paper-scissor/script/rock-paper.js) handles input, rendering and storage. The engine takes moves and game state as inputs, so Node.js can check the rules without opening a browser.

```sh
node --test tests/engine.test.mjs
```

The suite covers all nine move combinations, match endings, streaks, invalid moves and recovery from older or malformed saves.

## Security and ownership

RPS is a browser-only game; saved scores are local, personal and not a trusted leaderboard or private account. No backend, database or in-app administration exists. The live deployment uses an enforced content security policy, clickjacking and MIME-sniffing protection, restricted browser permissions and HTTPS transport. Site changes are made through the owner’s authenticated GitHub/Vercel workflow; public visitors do not need a Google account or an admin role.
