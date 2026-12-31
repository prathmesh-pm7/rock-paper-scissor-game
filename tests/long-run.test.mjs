import assert from 'node:assert/strict';
import test from 'node:test';
import { MOVES, MODES, initialState, restoreState, round, winner, newMatch, totalRounds, winRate, computerMove, decisiveWinRate } from '../rock-paper-scissor/script/engine.mjs';

// Reproducible synthetic sessions, not player telemetry, rankings or a behavioral prediction.
function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2**32;
  };
}
const days=process.env.REGRESSION_4Y==='1'?1461:2922;
test('synthetic daily rhythm ('+days+' days)', () => {
  const schedule = rng(days===1461?0x4bdf:0x1bd2026), playerRng = rng(days===1461?0xa7fe:0x12f3), opponentRng = rng(days===1461?0x331c:0xf1ac);
  let state = initialState('best3');
  let total = 0, activeDays = 0, sessions = 0, reloads = 0, resets = 0, matches = 0, maxBytes = 0;
  const moves = { rock:0,paper:0,scissors:0 }, outcomes = {wins:0,losses:0,ties:0};
  let sinceReset = {wins:0,losses:0,ties:0}, streak=0, bestStreak=0;
  let longest=0, morning=0, midday=0, evening=0, localGames=0, localRounds=0, offlineSessions=0;
  let savedMatchTotals={wins:0,losses:0};
  const sessionModes = {endless:0,best3:0,best5:0}, matchWins={player:0,computer:0};
  const results = { rock:{rock:'ties',paper:'losses',scissors:'wins'}, paper:{rock:'wins',paper:'ties',scissors:'losses'}, scissors:{rock:'losses',paper:'wins',scissors:'ties'} };
  for(let day=0;day<days;day++){
    if (day>0 && day%365===0) {
      state=initialState(state.mode); sinceReset={wins:0,losses:0,ties:0}; streak=0; bestStreak=0; savedMatchTotals={wins:0,losses:0}; resets++;
      assert.equal(totalRounds(state.stats),0);
      assert.equal(state.history.length,0);
    }
    if(schedule()<.32) continue;
    activeDays++;
    const dailySessions=1+(schedule()<.23?1:0)+(schedule()<.04?1:0);
    if(schedule()<.13){
      localGames++;let local=initialState('best3');
      const before=JSON.stringify(state);
      while(!winner(local)){local=round(local,computerMove(playerRng),computerMove(opponentRng));localRounds++;}
      assert.equal(JSON.stringify(state),before);
    }
    for(let session=0;session<dailySessions;session++){
      sessions++; if(session===0) morning++; else if(session===1) midday++; else evening++; if(schedule()<.2)offlineSessions++;
      const modeKey=Object.keys(MODES)[Math.floor(schedule()*3)];
      state=newMatch(state,modeKey); sessionModes[modeKey]++;
      const count=1+Math.floor(schedule()*20);
      for(let i=0;i<count;i++){
        const p=playerRng(), player=p<.42?'rock':p<.74?'paper':'scissors';
        const computer=computerMove(opponentRng), result=results[player][computer];
        moves[computer]++; outcomes[result]++; sinceReset[result]++; total++;
        if(result==='wins')streak++;else if(result==='losses')streak=0;
        bestStreak=Math.max(streak,bestStreak);longest=Math.max(longest,bestStreak);
        state=round(state,player,computer);
        assert.deepEqual(state.stats,{...sinceReset,streak,bestStreak});
        assert.equal(totalRounds(state.stats),Object.values(sinceReset).reduce((a,b)=>a+b,0));
        assert.equal(winRate(state.stats),Math.round(100*sinceReset.wins/totalRounds(state.stats)));
        assert.equal(decisiveWinRate(state.stats),sinceReset.wins+sinceReset.losses?Math.round(100*sinceReset.wins/(sinceReset.wins+sinceReset.losses)):null);
        assert(state.history.length<=12);
        assert.equal(state.history[0].player,player);
        assert.equal(state.history[0].computer,computer);
        const target=MODES[state.mode];
        if(target && winner(state)){
          const w=winner(state); matchWins[w]++; matches++; savedMatchTotals[w==='player'?'wins':'losses']++; assert.deepEqual(state.matchStats,savedMatchTotals);
          assert.equal(w==='player'?state.match.wins:state.match.losses,target);
          assert.equal(round(state,'rock','paper'),state);
          const prior=state.stats;
          state=newMatch(state);assert.deepEqual(state.stats,prior);
        }
      }
      // Every session closes/reopens the app; JSON round-trips must preserve exact state.
      const json=JSON.stringify(state); maxBytes=Math.max(maxBytes,Buffer.byteLength(json));
      assert(maxBytes<2048);
      assert.deepEqual(restoreState(JSON.parse(json)),state);
      state=restoreState(JSON.parse(json));reloads++;
    }
  }
  assert.equal(total,Object.values(outcomes).reduce((a,b)=>a+b,0));
  for(const move of MOVES)assert(Math.abs(moves[move]/total-1/3)<.025);
  for(const result of Object.values(outcomes))assert(Math.abs(result/total-1/3)<.025);
  assert(sessions>800 && total>8000 && matches>500);
  console.log(JSON.stringify({days,activeDays,inactiveDays:days-activeDays,sessions,morning,midday,evening,localGames,localRounds,offlineSessions,rounds:total,outcomes,computerMoves:moves,sessionModes,completedBestOfMatches:matches,matchWins,annualResetExercises:resets,closeReopenChecks:reloads,longestWinStreak:longest,maxSavedRecordBytes:maxBytes,historyBound:12}));
});
