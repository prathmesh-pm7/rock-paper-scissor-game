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

## Privacy, terms and app readiness

- [Privacy policy](https://rpsbyprathmesh.vercel.app/privacy.html)
- [Terms & conditions](https://rpsbyprathmesh.vercel.app/terms.html)

Open online once, wait for “Ready offline”, and use your browser’s Install app or Add to Home Screen option. The offline cache contains only public app files. The site keeps its existing local-storage data in the same browser profile.

This is a web release, not an Android store release. Before any store submission, validate the packaged Android build on devices, app-specific Data safety declarations, current target SDK/signing and developer account requirements, store content/ratings and the current privacy/terms language. Confirm minimum functionality under [Google Play’s policies](https://support.google.com/googleplay/android-developer/answer/18977446). Review privacy disclosures against actual hosting settings; no Play Store approval is implied.

### Quick mobile play

Pick a game mode and play the computer, or choose **Two players** for private pass-and-play on the same device. Choose each move separately, pass the phone, reveal both moves, then use Next round or Play again. Local two-player matches never affect the saved computer record. Offline play remains available after the public game shell is cached.

Round win rate includes ties; decisive rate excludes ties. Best-of match totals start with this release; existing round history and scores are kept.

Strategy is an optional local opponent using only the previous 12 completed moves. It explores randomly 30% of the time and uses a separate browser record; Classic remains uniform random.
