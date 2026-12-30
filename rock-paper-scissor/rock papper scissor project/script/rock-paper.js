// Original browser-only demo. Treat local storage as untrusted input.
'use strict';
const moves = ['rock', 'paper', 'scissors'];
const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const maximum = Math.floor(Number.MAX_SAFE_INTEGER / 4);
const count = value => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, maximum) : 0;
function savedScore() {
  try {
    const data = JSON.parse(localStorage.getItem('score'));
    return { wins: count(data?.wins), losses: count(data?.losses), ties: count(data?.ties) };
  } catch { return { wins: 0, losses: 0, ties: 0 }; }
}
let score = savedScore();
function saveScore() {
  try { localStorage.setItem('score', JSON.stringify(score)); } catch { /* Game remains playable. */ }
}
function updateScoreElement() {
  document.querySelector('.js-score').textContent = `Wins: ${score.wins}, Losses: ${score.losses}, Ties: ${score.ties}`;
}
function moveImage(move) {
  const image = document.createElement('img');
  image.className = 'move';
  image.src = `images/${move}.png`;
  image.alt = move;
  return image;
}
function playGame(playerMove) {
  if (!moves.includes(playerMove)) return;
  const computerMove = moves[Math.floor(Math.random() * moves.length)];
  const key = playerMove === computerMove ? 'ties' : beats[playerMove] === computerMove ? 'wins' : 'losses';
  score[key] = Math.min(score[key] + 1, maximum);
  saveScore();
  updateScoreElement();
  document.querySelector('.js-result').textContent = { wins: 'You win.', losses: 'You lose.', ties: 'Tie.' }[key];
  document.querySelector('.js-moves').replaceChildren('You ', moveImage(playerMove), moveImage(computerMove), ' Computer');
}
for (const button of document.querySelectorAll('[data-move]')) {
  button.addEventListener('click', () => playGame(button.dataset.move));
}
document.querySelector('.reset').addEventListener('click', () => {
  score = { wins: 0, losses: 0, ties: 0 };
  try { localStorage.removeItem('score'); } catch { /* Ignore unavailable storage. */ }
  updateScoreElement();
});
updateScoreElement();
