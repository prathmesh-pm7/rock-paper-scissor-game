export const MOVES = Object.freeze(['rock', 'paper', 'scissors']);
export const MODES = Object.freeze({ endless: null, best3: 2, best5: 3 });
const winsAgainst = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const totals = value => ({ wins: count(value?.wins), losses: count(value?.losses), ties: count(value?.ties) });
const validMode = mode => Object.hasOwn(MODES, mode);
export function outcome(player, computer) {
  if (!MOVES.includes(player) || !MOVES.includes(computer)) throw new Error('Invalid move');
  return player === computer ? 'tie' : winsAgainst[player] === computer ? 'win' : 'loss';
}
export function computerMove(random = Math.random) {
  return MOVES[Math.min(2, Math.max(0, Math.floor(random() * MOVES.length)))];
}
export function initialState(mode = 'endless', legacy = null) {
  return {
    version: 2, mode: validMode(mode) ? mode : 'endless',
    stats: { ...totals(legacy), streak: 0, bestStreak: 0 },
    match: { wins: 0, losses: 0, ties: 0, last: null }, history: [],
  };
}
function validRound(round) {
  return round && MOVES.includes(round.player) && MOVES.includes(round.computer)
    && round.result === outcome(round.player, round.computer);
}
export function restoreState(data, legacy) {
  if (data?.version !== 2) return initialState('endless', legacy);
  const state = initialState(data.mode);
  const s = { ...totals(data.stats), streak: count(data.stats?.streak), bestStreak: count(data.stats?.bestStreak) };
  s.streak = Math.min(s.streak, s.wins); s.bestStreak = Math.min(s.wins, Math.max(s.streak, s.bestStreak));
  state.stats = s;
  state.match = { ...totals(data.match), last: validRound(data.match?.last) ? data.match.last : null };
  state.history = Array.isArray(data.history) ? data.history.filter(validRound).slice(0,12) : [];
  const target = MODES[state.mode];
  if (target && (state.match.wins > target || state.match.losses > target || (state.match.wins === target && state.match.losses === target))) {
    state.match = initialState(state.mode).match;
  }
  return state;
}
export function winner(state) {
  const target = MODES[state.mode];
  if (target === null) return null;
  if (state.match.wins >= target) return 'player';
  if (state.match.losses >= target) return 'computer';
  return null;
}
export function round(state, player, computer = computerMove()) {
  if (winner(state)) return state;
  const result = outcome(player, computer);
  const key = { win:'wins', loss:'losses', tie:'ties' }[result];
  const stats = { ...state.stats, [key]: state.stats[key] + 1 };
  if (result === 'win') stats.streak += 1;
  if (result === 'loss') stats.streak = 0;
  stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
  const latest = { player, computer, result };
  const match = { ...state.match, [key]: state.match[key] + 1, last: latest };
  return { ...state, stats, match, history: [latest, ...state.history].slice(0,12) };
}
export function newMatch(state, mode = state.mode) {
  if (!validMode(mode)) throw new Error('Invalid mode');
  return { ...state, mode, match: initialState(mode).match };
}
export function totalRounds(stats) { return stats.wins + stats.losses + stats.ties; }
export function winRate(stats) {
  const total = totalRounds(stats);
  return total ? Math.round(stats.wins / total * 100) : 0;
}
