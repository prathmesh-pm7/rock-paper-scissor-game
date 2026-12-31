export const MOVES = Object.freeze(['rock', 'paper', 'scissors']);
export const MODES = Object.freeze({ endless: null, best3: 2, best5: 3 });
const winsAgainst = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const MAX_COUNTER = Math.floor(Number.MAX_SAFE_INTEGER / 4);
const MAX_HISTORY_INSPECTED = 256;
const count = value => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, MAX_COUNTER) : 0;
const increment = value => Math.min(value + 1, MAX_COUNTER);
const totals = value => ({ wins: count(value?.wins), losses: count(value?.losses), ties: count(value?.ties) });
const validMode = mode => typeof mode === 'string' && Object.hasOwn(MODES, mode);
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
    match: { wins: 0, losses: 0, ties: 0, last: null }, matchStats: { wins: 0, losses: 0 }, history: [],
  };
}
function normalizeRound(round) {
  if (!round || !MOVES.includes(round.player) || !MOVES.includes(round.computer)
    || round.result !== outcome(round.player, round.computer)) return null;
  return { player: round.player, computer: round.computer, result: round.result };
}
export function restoreState(data, legacy) {
  if (data?.version !== 2) return initialState('endless', legacy);
  const state = initialState(data.mode);
  const s = { ...totals(data.stats), streak: count(data.stats?.streak), bestStreak: count(data.stats?.bestStreak) };
  s.streak = Math.min(s.streak, s.wins); s.bestStreak = Math.min(s.wins, Math.max(s.streak, s.bestStreak));
  state.stats = s;
  // Earlier builds did not keep match totals; do not reconstruct or invent them.
  state.matchStats = { wins: count(data.matchStats?.wins), losses: count(data.matchStats?.losses) };
  state.match = { ...totals(data.match), last: normalizeRound(data.match?.last) };
  if (Array.isArray(data.history)) {
    // Stored history is local and untrusted; inspect a fixed prefix even if corrupt.
    for (const entry of data.history.slice(0, MAX_HISTORY_INSPECTED)) {
      const normalized = normalizeRound(entry);
      if (normalized) state.history.push(normalized);
      if (state.history.length === 12) break;
    }
  }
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
  const stats = { ...state.stats, [key]: increment(state.stats[key]) };
  if (result === 'win') stats.streak = increment(stats.streak);
  if (result === 'loss') stats.streak = 0;
  stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
  const latest = { player, computer, result };
  const match = { ...state.match, [key]: increment(state.match[key]), last: latest };
  const matchWinner = winner({ ...state, match });
  const matchStats = { ...state.matchStats };
  if (matchWinner) {
    const matchKey = matchWinner === 'player' ? 'wins' : 'losses';
    matchStats[matchKey] = increment(matchStats[matchKey]);
  }
  return { ...state, stats, match, matchStats, history: [latest, ...state.history].slice(0,12) };
}
export function newMatch(state, mode = state.mode) {
  if (!validMode(mode)) throw new Error('Invalid mode');
  return { ...state, mode, match: initialState(mode).match };
}
export function totalRounds(stats) { return stats.wins + stats.losses + stats.ties; }
export function winRate(stats) {
  const total = totalRounds(stats);
  return total ? Math.round(100 * stats.wins / total) : 0;
}

export function decisiveWinRate(stats) {
  const total = stats.wins + stats.losses;
  return total ? Math.round(100 * stats.wins / total) : null;
}

// Strategy observes only already completed moves (at most 12). Random exploration
// remains possible; the player's current choice is never passed to this function.
export function strategyMove(history, random = Math.random) {
  const past = history.slice(0,12).map(normalizeRound).filter(Boolean);
  if (past.length < 3 || random() < 0.30) return computerMove(random);
  const counts = MOVES.map(move => past.filter(entry => entry.player === move).length);
  const top = Math.max(...counts);
  const candidates = MOVES.filter((_,i) => counts[i] === top);
  const predicted = candidates[Math.min(candidates.length-1, Math.max(0, Math.floor(random()*candidates.length)))];
  return MOVES.find(move => winsAgainst[move] === predicted);
}
