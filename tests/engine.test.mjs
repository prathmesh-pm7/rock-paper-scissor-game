import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, outcome, computerMove, initialState, round, winner, newMatch, restoreState, winRate, totalRounds, strategyMove } from '../rock-paper-scissor/script/engine.mjs';
const expected = { rock: {rock:'tie',paper:'loss',scissors:'win'}, paper:{rock:'win',paper:'tie',scissors:'loss'}, scissors:{rock:'loss',paper:'win',scissors:'tie'} };
for(const player of MOVES) for(const computer of MOVES) test(player+' vs '+computer,()=>assert.equal(outcome(player,computer),expected[player][computer]));
test('computer move boundaries',()=>{assert.equal(computerMove(()=>0),'rock');assert.equal(computerMove(()=>1/3),'paper');assert.equal(computerMove(()=>2/3),'scissors');assert.equal(computerMove(()=>.999),'scissors')});
test('best of 3: ties do not end match',()=>{let s=initialState('best3');s=round(s,'rock','rock');s=round(s,'rock','scissors');assert.equal(winner(s),null);s=round(s,'paper','rock');assert.equal(winner(s),'player');assert.equal(s.match.ties,1);assert.equal(round(s,'rock','paper'),s)});
test('best of 5: computer wins at three',()=>{let s=initialState('best5');for(let j=0;j<3;j++) s=round(s,'rock','paper');assert.equal(winner(s),'computer');assert.equal(s.stats.losses,3)});
test('endless mode never finishes',()=>{let s=initialState();for(let j=0;j<20;j++)s=round(s,'rock','scissors');assert.equal(winner(s),null);assert.equal(s.stats.wins,20);assert.equal(s.history.length,12)});
test('new match preserves lifetime record and history',()=>{const s=round(initialState(),'paper','rock');const n=newMatch(s,'best5');assert.equal(n.mode,'best5');assert.equal(n.stats.wins,1);assert.equal(n.history.length,1);assert.equal(n.match.wins,0);assert.equal(n.match.last,null)});
test('win streak, ties, and rate',()=>{let s=initialState();s=round(s,'paper','rock');s=round(s,'rock','rock');s=round(s,'paper','rock');assert.equal(s.stats.streak,2);s=round(s,'rock','paper');assert.equal(s.stats.streak,0);assert.equal(s.stats.bestStreak,2);assert.equal(winRate(s.stats),50);assert.equal(totalRounds(s.stats),4)});
test('restore saved match',()=>{let s=round(initialState('best3'),'rock','scissors');assert.deepEqual(restoreState(JSON.parse(JSON.stringify(s))),s)});
test('legacy scores preserved',()=>{const s=restoreState(null,{wins:4,losses:2,ties:1});assert.equal(s.stats.wins,4);assert.equal(s.stats.losses,2);assert.equal(s.stats.ties,1)});
test('malformed storage safe',()=>{const s=restoreState({version:2,mode:'broken',stats:{wins:-2,losses:'x'},history:[null,{result:'bad'}]});assert.equal(s.mode,'endless');assert.equal(s.stats.wins,0);assert.equal(s.history.length,0)});
test('invalid moves rejected',()=>assert.throws(()=>outcome('lizard','rock')));

test('malicious storage cannot coerce a mode object',()=>{const state=restoreState({version:2,mode:{toString:null}});assert.equal(state.mode,'endless')});
test('saved rounds keep only allowlisted fields',()=>{const entry={player:'rock',computer:'scissors',result:'win',extra:'<img src=x onerror=alert(1)>'};const s=restoreState({version:2,match:{last:entry},history:[{player:'<script>',computer:'rock',result:'win'},entry]});const expected={player:'rock',computer:'scissors',result:'win'};assert.deepEqual(s.match.last,expected);assert.deepEqual(s.history,[expected])});
test('huge or malicious saved counts cannot overflow the total',()=>{const max=Number.MAX_SAFE_INTEGER;let s=restoreState({version:2,stats:{wins:max,losses:max,ties:max,streak:max,bestStreak:max},match:{wins:max,losses:max,ties:max}});s=round(s,'rock','scissors');assert.ok(Number.isSafeInteger(totalRounds(s.stats)));assert.ok(Number.isSafeInteger(totalRounds(s.match)));assert.ok(Number.isSafeInteger(s.stats.streak));assert.equal(restoreState(null,{wins:'<img src=x onerror=alert(1)>'}).stats.wins,0)});

test('older v2 records migrate match totals without guessing historic counts',()=>{
  let value=round(initialState('best3'),'rock','scissors');delete value.matchStats;
  const migrated=restoreState(value); assert.equal(migrated.stats.wins,1);
  assert.deepEqual(migrated.matchStats,{wins:0,losses:0});
  const finished=round(migrated,'rock','scissors');assert.deepEqual(finished.matchStats,{wins:1,losses:0});
  assert.equal(round(finished,'rock','scissors'),finished);
  assert.deepEqual(newMatch(finished,'best5').matchStats,{wins:1,losses:0});
});

test('strategy only counters prior moves; cold start and exploration remain random',()=>{
 const history=Array.from({length:4},()=>({player:'rock',computer:'paper',result:'loss'}));
 assert.equal(strategyMove([],()=>0),'rock');
 assert.equal(strategyMove(history,()=>.99),'paper');
 assert.equal(strategyMove(history,()=>0),'rock');
 const tie=[...history.slice(0,2),...Array(2).fill({player:'paper',computer:'rock',result:'win'})];
 assert.equal(strategyMove(tie,()=>.99),'scissors');
});
// Studio is purely a visual treatment; the ordinary and Strategy engines share no scores.
test('strategy prediction cannot change or read an unsubmitted current move',()=>{
 const prior=Array.from({length:8},()=>({player:'paper',computer:'rock',result:'win'}));
 const computer=strategyMove(prior,()=>.95);
 const classic=initialState();
 const strategy=round(initialState(),'paper',computer);
 assert.equal(computer,'scissors');
 assert.equal(strategy.stats.losses,1);
 assert.equal(totalRounds(classic.stats),0);
 assert.equal(prior.length,8);
});

test('corrupt oversized local history is bounded to its first 256 entries',()=>{
 const valid={player:'rock',computer:'scissors',result:'win'};
 const history=Array(50000).fill(null);
 history[1]=valid;
 history[300]={player:'paper',computer:'rock',result:'win'};
 Object.defineProperty(history,256,{get(){throw new Error('History inspection passed bound');}});
 const state=restoreState({version:2,mode:'endless',history});
 assert.deepEqual(state.history,[valid]);
});
