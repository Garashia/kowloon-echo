'use strict';
// node --test relay-test.cjs
// Optional local analysis: PROFILES=1 node relay-test.cjs
// Pure simulation tests. No browser, edits, gameplay hooks or state injection.
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const source = fs.readFileSync(path.join(__dirname, 'src/relay.js'), 'utf8');
const Relay = Function(source + '\nreturn Relay;')();
const inverse = {left:'right', right:'left', up:'down', down:'up'};
const directions = Object.keys(inverse);
const frequencies = [24, 30, 60, 120];

function create(stage=0, score=0, hp=3) {
  const events=[];
  const s=Relay.make(stage, score, hp, (kind, data, sim)=>{
    events.push({kind, time:sim.clock, hp:sim.hp, ...data});
  });
  return {s, events};
}
function check(s) {
  const count=s.nodes.filter(n=>n.has).length;
  assert.equal(s.banked + count + s.cargo.length, s.nodes.length-1, 'Lost or duplicated pickup');
  assert.equal(new Set(s.cargo).size, s.cargo.length);
  assert.equal(s.sum, s.cargo.reduce((v,id)=>{
    const n=s.nodes[id];
    assert.ok(!n.has);
    return v + 100 + n.row*50 + (n.gold?150:0);
  }, 0));
  assert.ok(Number.isFinite(s.score) && s.score>=0 && s.hp>=0 && s.hp<=3);
  for (const m of [s.p,...s.foes]) {
    assert.ok(Number.isFinite(m.x) && Number.isFinite(m.z));
    assert.ok(m.t>=0 && m.t<=1);
    if(m.from!==m.to) assert.equal(s.nodes[m.from].exits[m.dir],m.to);
  }
  for(let i=1;i<s.trail.length;i++) assert.ok(Object.values(s.nodes[s.trail[i-1]].exits).includes(s.trail[i]),
    'Invalid trail '+s.trail.join(' → '));
}
function play(stage, commands, {fps=60, seconds=Infinity, auto=false, score=0, hp=3, validate=false, onTick}={}) {
  const run=create(stage,score,hp), {s}=run;
  let next=0;
  for(let frame=0;frame<Math.ceil(Math.min(seconds,s.zone.limit+1)*fps) && !s.ended;frame++){
    while(commands[next] && frame/fps+1e-6>=commands[next][0]) s.direction(commands[next++][1]);
    s.tick(1/fps);
    if(auto && (s.cargo.length>=Math.min(5,s.zone.goal-s.banked)||s.fuse>0)) s.bank();
    if(validate) check(s);
    if(onTick) onTick(s,frame);
  }
  return run;
}
test('Every floor is connected. All exits work both ways and the quota fits.',()=>{
  for(const [stage,zone] of Relay.zones.entries()){
    const {s}=create(stage);
    assert.ok(zone.goal>0 && zone.goal<=s.nodes.filter(n=>n.has).length);
    assert.ok(s.foes.every(m=>s.nodes[m.spawn]));
    for (const n of s.nodes) {
      const distance = Array(s.nodes.length).fill(Infinity);
      const queue=[n.id];
      distance[n.id]=0;
      for(const from of queue) {
        const exits=s.nodes[from].exits;
        assert.ok(Object.keys(exits).length>0);
        for(const [d,to] of Object.entries(exits)) {
          assert.equal(s.nodes[to].exits[inverse[d]],from);
          if(!Number.isFinite(distance[to])) {
            distance[to]=distance[from]+1;
            queue.push(to);
          }
        }
      }
      assert.equal(queue.length,s.nodes.length);
      assert.deepEqual(n.dist,distance);
    }
  }
});
test('Idle input is safe. Each real reversal preserves location, including the angular seam.',()=>{
  for(const d of ['up','right','left']) {
    const {s,events}=create();
    s.bank();
    s.direction('bogus');
    s.tick(1/60);
    assert.equal(s.clock,0);
    assert.equal(s.time,s.zone.limit);
    assert.equal(events.length,0);
    s.direction(d);
    for(let i=0;i<9;i++) s.tick(1/60);
    const {x,z,from,to}=s.p;
    s.direction(inverse[d]);
    assert.equal(s.p.from,to);
    assert.equal(s.p.to,from);
    assert.ok(Math.hypot(s.p.x-x,s.p.z-z)<1e-6);
    s.tick(1/60);
    assert.ok(Math.hypot(s.p.x-x,s.p.z-z)<0.15);
  }
});
test('Mid-edge U-turns unwind the trail without scoring a false loop',()=>{
  for(const fps of frequencies){
    const {s}=play(0,[[0,'right'],[1.75,'left']],{fps,seconds:3.12});
    assert.equal(s.loops,0);
    assert.equal(s.banked,0);
    assert.equal(s.power,0);
    assert.deepEqual(s.cargo,[1,2,3]);
    assert.deepEqual(s.trail,[1]);
    check(s);
  }
});
test('At a blocked exit a previous lateral tap cannot force a later U-turn',()=>{
  for(const fps of frequencies){
    const {s}=play(1,[[0,'right'],[.7,'up'],[1.3,'right']],{fps,seconds:2.15});
    assert.equal(s.p.from,25);
    assert.equal(s.p.to,24);
    assert.equal(s.p.dir,'left');
  }
});
test('A closed circuit across two bridges pays double, only once, with power',()=>{
  for(const fps of frequencies){
    const {s,events}=play(0,[[0,'up'],[1.1,'up'],[1.9,'left'],[2.4,'down']],{fps,seconds:3.5,validate:true});
    const banks=events.filter(e=>e.kind==='bank');
    assert.equal(banks.length,1);
    assert.deepEqual(banks[0].trail,[24,25,26,27,51,50,49,25]);
    assert.equal(banks[0].loop,true);
    assert.equal(s.loops,1);
    assert.equal(s.banked,7);
    assert.equal(s.bestChain,7);
    assert.equal(banks[0].amount,4800);
    assert.equal(s.ready,false);
    assert.ok(s.power>3.5);
    s.bank();
    assert.equal(s.banked,7);
  }
});
test('Unanswered warnings restore cargo. Banking after a warning kills marked pursuers.',()=>{
  const idle=play(0,[[0,'right']],{seconds:10,validate:true});
  const warning=idle.events.find(e=>e.kind==='warn');
  const cut=idle.events.find(e=>e.kind==='cut');
  assert.ok(warning && cut && cut.time>warning.time && cut.count>0);
  assert.equal(cut.hp,3);
  assert.equal(idle.s.banked,0);
  let tested=false;
  play(0,[[0,'right']],{seconds:10,validate:true,onTick(s){
    if(!s.fuse||tested) return;
    const marked=s.foes.filter(m=>m.marked);
    assert.ok(marked.length);
    const goal=s.cargo.length;
    s.bank();
    assert.ok(marked.every(m=>m.wait>0 && !m.marked));
    assert.equal(s.banked,goal);
    assert.equal(s.fuse,0);
    tested=true;
  }});
  assert.ok(tested);
});
test('Death ends the run once. Later input cannot change lives, time or score.',()=>{
  for(const stage of Relay.zones.keys()){
    const {s,events}=play(stage,[[0,'right']],{validate:true});
    assert.equal(s.ended,'lost');
    assert.equal(s.hp,0);
    const before=[s.hp,s.clock,s.score,s.banked];
    s.direction('left');
    s.tick(1/30);
    s.bank();
    assert.deepEqual([s.hp,s.clock,s.score,s.banked],before);
    assert.equal(events.filter(e=>e.kind==='end').length,1);
  }
});
test('All three floors can be cleared consecutively at multiple frame rates with sparse inputs',()=>{
  const actions=[[[0,'up']],[[0,'left']],[[0,'up'],[13.5,'down']]];
  for(const fps of frequencies){
    let score=0,hp=3;
    for(const [stage,route] of actions.entries()){
      const {s,events}=play(stage,route,{fps,score,hp,auto:true,validate:true});
      assert.equal(s.ended,'clear','Floor '+s.zone.floor+' at '+fps+' Hz');
      assert.ok(s.banked>=s.zone.goal);
      assert.ok(s.hp>0 && s.time>0 && s.score>score);
      assert.equal(events.filter(e=>e.kind==='end').length,1);
      const sent=events.filter(e=>e.kind==='bank');
      assert.equal(s.banked,sent.reduce((v,e)=>v+e.count,0));
      assert.equal(s.score-score,sent.reduce((v,e)=>v+e.amount,0)+300*s.totalKills+Math.ceil(s.time)*10+s.hp*300);
      score=s.score;hp=s.hp;
    }
  }
});
test('Seeded mixed touch inputs preserve valid links and conserve all pickups',()=>{
  for(const stage of Relay.zones.keys()){
    for(let seed=1;seed<=12;seed++) {
      let state=seed;
      function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
      const fps=frequencies[seed%frequencies.length];
      const {s}=play(stage,[[0,directions[seed%4]]],{fps,validate:true,onTick(s){
        if(random()<1.65/fps) s.direction(directions[Math.floor(random()*4)]);
        if(random()<.4/fps) s.bank();
      }});
      assert.ok(['clear','lost','time'].includes(s.ended));
    }
  }
});
if(process.env.PROFILES) {
  const profiles=[];
  for(const stage of Relay.zones.keys()) for(const d of directions){
    const {s}=play(stage,[[0,d]],{auto:true});
    profiles.push({floor:s.zone.floor,start:d,result:s.ended,sent:s.banked,hp:s.hp,seconds:s.clock.toFixed(2)});
  }
  console.table(profiles);
}
test('The value preview uses the advertised 5/10/15 thresholds and matches the payout',()=>{
  const seen=new Set();
  const {s,events}=play(0,[[0,'right']],{seconds:8.1,onTick(s){
    const n=s.cargo.length;
    if(!n)return;
    seen.add(n);
    assert.equal(s.mult,n<5?1:n<10?2:n<15?3:4);
    assert.equal(s.value,s.sum*s.mult);
    if(n===4)assert.ok(s.power>0);
  }});
  assert.ok([4,5,9,10,14,15,16].every(n=>seen.has(n)));
  const preview=s.value;
  s.bank();
  assert.equal(events.at(-1).amount,preview);
  assert.equal(s.mult,1);
  assert.equal(s.value,0);
  check(s);
});
test('Expiry is terminal and cannot bank leftover items',()=>{
  const {s,events}=play(0,[[0,'right']],{seconds:1.5});
  assert.ok(s.ready);
  s.tick(s.time);
  s.bank();
  assert.equal(s.time,0);
  assert.equal(s.banked,0);
  assert.equal(s.ended,'time');
  assert.equal(events.at(-1).result,'time');
});

const predictorSource=fs.readFileSync(path.join(__dirname,'src/predict.js'),'utf8');
const createPrediction=Function('Relay',predictorSource+'\nreturn createPrediction;')(Relay);
test('The forecast stays quiet at rest and while gold protects the player',()=>{
  const {s}=create();
  const predict=createPrediction(s);
  assert.equal(predict(),null);
  s.direction('right');
  for(let i=0;i<225;i++)s.tick(1/90);
  assert.ok(s.power>1.65);
  assert.equal(predict(),null);
});
test('Prediction identifies the attacker, leaves play untouched and suggests a safe turn',()=>{
  const approach=()=>play(2,[[0,'right']],{fps:90,seconds:1});
  const {s,events}=approach();
  const before=JSON.stringify([s,events]);
  const predict=createPrediction(s),risk=predict();
  assert.ok(risk && risk.seconds>0 && risk.seconds<=1.65);
  assert.deepEqual(predict(),risk);
  assert.equal(JSON.stringify([s,events]),before);

  const start=s.clock;
  for(let i=0;i<149 && s.hp===3;i++)s.tick(1/90);
  assert.equal(s.hp,2);
  assert.ok(Math.abs(s.clock-start-risk.seconds)<1e-6);
  const attacker=s.foes[risk.index];
  assert.ok(Math.hypot(attacker.x-s.p.x,attacker.z-s.p.z)<1.13);

  const alternate=approach().s;
  assert.equal(risk.escape,inverse[alternate.p.dir]);
  alternate.direction(risk.escape);
  for(let i=0;i<149;i++)alternate.tick(1/90);
  assert.equal(alternate.hp,3);
});
