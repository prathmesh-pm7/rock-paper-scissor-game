import { MOVES, MODES, initialState, restoreState, round, winner, newMatch, totalRounds, winRate } from './engine.mjs';

const $ = id => document.getElementById(id);
const STORAGE = 'rps-game-v2';
const THEME = 'rps-theme-v2';
const moves = document.querySelectorAll('[data-move]');
const modes = document.querySelectorAll('[data-mode]');
const modeNames = { endless: 'Endless', best3: 'Best of 3', best5: 'Best of 5' };
const resultNames = { win: 'You win!', loss: 'Computer wins', tie: 'Tie round' };
const labels = { rock: 'Rock', paper: 'Paper', scissors: 'Scissors' };
function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Play works without storage. */ } }
let state = restoreState(read(STORAGE), read('score'));
let theme = read(THEME);
if (theme !== 'dark' && theme !== 'light') theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
function setTheme(next) {
  theme = next; document.documentElement.dataset.theme = theme;
  $('theme-toggle').setAttribute('aria-pressed', String(theme === 'dark'));
  $('theme-icon').textContent = theme === 'dark' ? '☀' : '☾';
  $('theme-label').textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  write(THEME, theme);
}
function updateChoice(side, move) {
  const image = $(side + '-image'), empty = $(side + '-empty'), label = $(side + '-label');
  image.hidden = !move; empty.hidden = Boolean(move);
  if (move) { image.src = 'images/' + move + '.png'; image.alt = labels[move]; }
  else { image.removeAttribute('src'); image.alt = ''; }
  label.textContent = move ? labels[move] : 'Waiting for move';
}
function renderHistory() {
  const list = $('history-list'); list.replaceChildren();
  $('history-empty').hidden = state.history.length > 0;
  for (const [i, entry] of state.history.entries()) {
    const li = document.createElement('li');
    const number = document.createElement('span'); number.className = 'history-number';
    number.textContent = '#' + (totalRounds(state.stats) - i);
    const match = document.createElement('span'); match.className = 'history-moves';
    match.textContent = labels[entry.player] + ' vs ' + labels[entry.computer];
    const badge = document.createElement('span'); badge.className = 'history-result ' + entry.result;
    badge.textContent = {win:'W', loss:'L', tie:'T'}[entry.result];
    badge.setAttribute('aria-label', {win:'Win', loss:'Loss', tie:'Tie'}[entry.result]);
    li.append(number, match, badge); list.append(li);
  }
}
function render() {
  const { stats, match } = state;
  const ended = winner(state), target = MODES[state.mode];
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
  for (const button of moves) button.disabled = Boolean(ended);
  $('mode-caption').textContent = target ? 'First to ' + target + ' wins. Ties don’t count toward the match.' : 'Play as many rounds as you like.';
  $('match-mode').textContent = modeNames[state.mode];
  $('match-score-you').textContent = match.wins;
  $('match-score-computer').textContent = match.losses;
  $('match-ties').textContent = match.ties + (match.ties === 1 ? ' tie' : ' ties');
  $('round-number').textContent = match.wins + match.losses + match.ties;
  $('wins').textContent = stats.wins; $('losses').textContent = stats.losses; $('ties').textContent = stats.ties;
  $('total-rounds').textContent = totalRounds(stats); $('win-rate').textContent = winRate(stats) + '%';
  $('win-meter').value = winRate(stats);
  $('streak').textContent = stats.streak; $('best-streak').textContent = stats.bestStreak;
  updateChoice('player', match.last?.player); updateChoice('computer', match.last?.computer);
  const result = $('round-result');
  result.dataset.result = match.last?.result || 'idle';
  if (ended) {
    $('result-title').textContent = ended === 'player' ? 'You won the match!' : 'Computer won the match';
    $('result-info').textContent = 'Final score ' + match.wins + '–' + match.losses + '. Start a new match to play again.';
    $('new-match').classList.add('highlight');
  } else {
    $('result-title').textContent = match.last ? resultNames[match.last.result] : 'Ready when you are.';
    $('result-info').textContent = match.last ? labels[match.last.player] + ' vs ' + labels[match.last.computer] : 'Choose rock, paper or scissors below.';
    $('new-match').classList.remove('highlight');
  }
  renderHistory();
}
function saveAndRender() { write(STORAGE, state); render(); }
function play(move) {
  if (!MOVES.includes(move) || winner(state)) return;
  state = round(state, move); saveAndRender();
  const arena = $('arena');
  arena.classList.remove('reveal'); void arena.offsetWidth; arena.classList.add('reveal');
}
function startMatch(mode = state.mode) { state = newMatch(state, mode); saveAndRender(); }
moves.forEach(button => button.addEventListener('click', () => play(button.dataset.move)));
modes.forEach(button => button.addEventListener('click', () => { if (button.dataset.mode !== state.mode) startMatch(button.dataset.mode); }));
$('new-match').addEventListener('click', () => startMatch());
$('theme-toggle').addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));
$('reset-stats').addEventListener('click', () => {
  if (typeof $('reset-dialog').showModal === 'function') $('reset-dialog').showModal();
  else if (window.confirm('Reset all game statistics and history?')) reset();
});
function reset() { state = initialState(state.mode); saveAndRender(); }
$('reset-confirm').addEventListener('click', () => { reset(); $('reset-dialog').close(); });
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || $('reset-dialog').open ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '') || event.target?.isContentEditable) return;
  const key = event.key.toLowerCase();
  const move = {r:'rock',p:'paper',s:'scissors','1':'rock','2':'paper','3':'scissors'}[key];
  if (move && !winner(state)) { event.preventDefault(); play(move); }
  if (key === 'n') { event.preventDefault(); startMatch(); }
});
setTheme(theme); saveAndRender();
