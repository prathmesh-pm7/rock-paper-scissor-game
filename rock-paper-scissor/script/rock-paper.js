import { MOVES, MODES, initialState, restoreState, round, winner, newMatch, totalRounds, winRate, decisiveWinRate, strategyMove } from './engine.mjs';

const $ = id => document.getElementById(id);
const STORAGE = 'rps-game-v2';
const THEME = 'rps-theme-v2';
const STRATEGY = 'rps-strategy-v1';
const moves = document.querySelectorAll('[data-move]');
const modes = document.querySelectorAll('[data-mode]');
const opponents = document.querySelectorAll('[data-opponent]');
const modeNames = { endless: 'Endless', best3: 'Best of 3', best5: 'Best of 5' };
const resultNames = { win: 'You win!', loss: 'Computer wins', tie: 'Tie round' };
const labels = { rock: 'Rock', paper: 'Paper', scissors: 'Scissors' };
function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Play works without storage. */ } }
let state = restoreState(read(STORAGE), read('score'));
let strategy = restoreState(read(STRATEGY));
// Pass-and-play lives in memory; unfinished private picks are never persisted.
let local = initialState('best3');
let opponent = 'computer';
let phase = 'p1';
let firstMove = null;
function soloState() { return opponent === 'strategy' ? strategy : state; }
function activeState() { return opponent === 'local' ? local : soloState(); }
function clearLocalTurn() { phase = 'p1'; firstMove = null; }

let theme = read(THEME);
if (theme !== 'dark' && theme !== 'light') theme = 'light';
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
function renderHistory(record) {
  const list = $('history-list'); list.replaceChildren();
  $('history-empty').hidden = record.history.length > 0;
  for (const [i, entry] of record.history.entries()) {
    const li = document.createElement('li');
    const number = document.createElement('span'); number.className = 'history-number';
    number.textContent = '#' + (totalRounds(record.stats) - i);
    const match = document.createElement('span'); match.className = 'history-moves';
    match.textContent = labels[entry.player] + ' vs ' + labels[entry.computer];
    const badge = document.createElement('span'); badge.className = 'history-result ' + entry.result;
    badge.textContent = {win:'W', loss:'L', tie:'T'}[entry.result];
    badge.setAttribute('aria-label', {win:'Win', loss:'Loss', tie:'Tie'}[entry.result]);
    li.append(number, match, badge); list.append(li);
  }
}
function render() {
  const active = activeState(), isLocal = opponent === 'local';
  const record = soloState();
  const { stats } = record, { match } = active;
  const ended = winner(active), target = MODES[active.mode];
  const choosing = !ended && (!isLocal || phase === 'p1' || phase === 'p2');
  const handoff = isLocal && !ended && (phase === 'pass' || phase === 'reveal');
  for (const button of opponents) button.setAttribute('aria-pressed', String(button.dataset.opponent === opponent));
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === active.mode));
  const focusedMove = $('move-choices').contains(document.activeElement);
  for (const button of moves) button.disabled = !choosing;
  $('move-choices').hidden = !choosing;
  $('replay-match').hidden = !ended;
  $('continue-round').hidden = !handoff;
  $('continue-round').textContent = phase === 'pass' ? 'Player 2 is ready →' : 'Next round →';
  if (focusedMove && !choosing) (ended ? $('replay-match') : $('continue-round')).focus({preventScroll:true});
  $('mode-caption').textContent = target ? 'First to ' + target + ' wins. Ties don’t count.' : 'Play as many rounds as you like.';
  $('strategy-info').hidden = opponent !== 'strategy';
  $('stats-title').textContent = opponent === 'strategy' ? 'Strategy record' : 'Lifetime stats';
  $('match-mode').textContent = modeNames[active.mode];
  $('player-name').textContent = isLocal ? 'PLAYER 1' : 'YOU';
  $('computer-name').textContent = isLocal ? 'PLAYER 2' : opponent === 'strategy' ? 'STRATEGY' : 'COMPUTER';
  $('match-score-you').textContent = match.wins;
  $('match-score-computer').textContent = match.losses;
  $('match-ties').textContent = match.ties + (match.ties === 1 ? ' tie' : ' ties');
  $('round-number').textContent = match.wins + match.losses + match.ties;
  $('wins').textContent = stats.wins; $('losses').textContent = stats.losses; $('ties').textContent = stats.ties;
  $('total-rounds').textContent = totalRounds(stats); $('win-rate').textContent = winRate(stats) + '%';
  $('win-meter').value = winRate(stats);
  const decisive = decisiveWinRate(stats);
  $('decisive-win-rate').textContent = decisive === null ? '—' : decisive + '%';
  $('completed-matches').textContent = record.matchStats.wins + ' W / ' + record.matchStats.losses + ' L';
  $('streak').textContent = stats.streak; $('best-streak').textContent = stats.bestStreak;
  const reveal = !isLocal || phase === 'reveal';
  updateChoice('player', reveal ? match.last?.player : null);
  updateChoice('computer', reveal ? match.last?.computer : null);
  if (isLocal && !reveal) {
    $('player-label').textContent = firstMove ? 'Choice concealed' : 'Waiting for move';
    $('computer-label').textContent = 'Waiting for move';
  }
  const result = $('round-result');
  result.dataset.result = reveal ? match.last?.result || 'idle' : 'idle';
  if (ended) {
    $('result-title').textContent = isLocal ? (ended === 'player' ? 'Player 1 wins the match!' : 'Player 2 wins the match!') : (ended === 'player' ? 'You won the match!' : 'Computer won the match');
    $('result-info').textContent = 'Final score ' + match.wins + '–' + match.losses + '. Play again for a rematch.';
    $('new-match').classList.add('highlight');
  } else {
    if (isLocal && phase !== 'reveal') {
      $('result-title').textContent = phase === 'pass' ? 'Pass to Player 2' : phase === 'p2' ? 'Player 2: choose secretly' : 'Player 1: choose secretly';
      $('result-info').textContent = phase === 'pass' ? 'Player 1’s move is hidden. Give the device to Player 2.' : phase === 'p2' ? 'Player 1’s move stays hidden until you pick.' : 'Pick a move without Player 2 seeing your screen.';
    } else {
      $('result-title').textContent = match.last ? (isLocal ? ({win:'Player 1 wins!',loss:'Player 2 wins!',tie:'Tie round'}[match.last.result]) : resultNames[match.last.result]) : 'Ready when you are.';
      if (match.last) {
        const last = match.last;
        $('result-info').textContent = last.result === 'tie' ? labels[last.player] + ' matches ' + labels[last.computer] + '.' : labels[last.result === 'win' ? last.player : last.computer] + ' beats ' + labels[last.result === 'win' ? last.computer : last.player] + '.';
      } else $('result-info').textContent = 'Choose rock, paper or scissors below.';
    }
    $('new-match').classList.remove('highlight');
  }
  renderHistory(record);
}
function saveAndRender() { write(STORAGE, state); write(STRATEGY, strategy); render(); }
function play(move) {
  if (!MOVES.includes(move) || winner(activeState())) return;
  if (opponent === 'local') {
    if (phase === 'p1') { firstMove = move; phase = 'pass'; render(); return; }
    if (phase !== 'p2' || !firstMove) return;
    local = round(local, firstMove, move); firstMove = null; phase = 'reveal'; render();
  } else if (opponent === 'strategy') {
    const next = strategyMove(strategy.history);
    strategy = round(strategy, move, next); saveAndRender();
  } else { state = round(state, move); saveAndRender(); }
  const arena = $('arena');
  arena.classList.remove('reveal'); void arena.offsetWidth; arena.classList.add('reveal');
}
function startMatch(mode = activeState().mode) {
  const active = activeState();
  if (!winner(active) && (totalRounds(active.match) > 0 || (opponent === 'local' && firstMove))) {
    if (!window.confirm('Start a new match? Current match progress will be cleared. Your computer lifetime stats stay saved.')) return;
  }
  if (opponent === 'local') { local = initialState(mode); clearLocalTurn(); render(); }
  else if (opponent === 'strategy') { strategy = newMatch(strategy, mode); saveAndRender(); }
  else { state = newMatch(state, mode); saveAndRender(); }
}
function switchOpponent(next) {
  if (next === opponent || !['computer','strategy','local'].includes(next)) return;
  // Discard an incomplete concealed round when leaving local play.
  if (opponent === 'local' && !winner(local)) clearLocalTurn();
  opponent = next;
  render();
}

moves.forEach(button => button.addEventListener('click', () => play(button.dataset.move)));
modes.forEach(button => button.addEventListener('click', () => { if (button.dataset.mode !== activeState().mode) startMatch(button.dataset.mode); }));
opponents.forEach(button => button.addEventListener('click', () => switchOpponent(button.dataset.opponent)));
$('new-match').addEventListener('click', () => startMatch());
$('replay-match').addEventListener('click', () => { startMatch(); moves[0].focus({preventScroll:true}); });
$('continue-round').addEventListener('click', () => {
  if (opponent !== 'local') return;
  if (phase === 'pass') phase = 'p2';
  else if (phase === 'reveal') clearLocalTurn();
  else return;
  render();
  moves[0].focus({preventScroll:true});
});
$('theme-toggle').addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));
$('reset-stats').addEventListener('click', () => {
  if (typeof $('reset-dialog').showModal === 'function') $('reset-dialog').showModal();
  else if (window.confirm('Reset all game statistics and history?')) reset();
});
function reset() { if(opponent === 'strategy') strategy = initialState(strategy.mode); else state = initialState(state.mode); saveAndRender(); }
$('reset-confirm').addEventListener('click', () => { reset(); $('reset-dialog').close(); });
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || $('reset-dialog').open ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '') || event.target?.isContentEditable) return;
  const key = event.key.toLowerCase();
  const move = {r:'rock',p:'paper',s:'scissors','1':'rock','2':'paper','3':'scissors'}[key];
  if (move && !$('move-choices').hidden) { event.preventDefault(); play(move); }
  if (key === 'n') { event.preventDefault(); startMatch(); }
});
setTheme(theme); saveAndRender();
