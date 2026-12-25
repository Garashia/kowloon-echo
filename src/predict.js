// Replay movement and enemy decisions on a separate simulation. This catches
// converging paths at bridges and ignores enemies stranded across broken spans.
function createPrediction(s) {
  const horizon = 1.65, step = 1 / 90;
  const opposite = {up:'down', down:'up', left:'right', right:'left'};
  let impact;
  const sim = Relay.make(s.stage, 0, 3, (event, data, run) => {
    if (event !== 'hit') return;
    // 'hit' is emitted inside the ordered enemy loop, before later foes move.
    impact = {index: data.index, seconds: Math.min(horizon, run.clock - s.clock), escape: null};
  });
  // Copy mutable, non-derived state. The level graph is constant per floor.
  const fields = ['score','hp','started','ended','clock','time','pending','side','sum',
    'banked','power','shield','fuse','fullFuse','totalKills','loops','bestChain'];
  function replay(direction) {
    impact = null;
    for (const key of fields) sim[key] = s[key];
    Object.assign(sim.p, s.p);
    for (let i = 0; i < s.foes.length; i++) Object.assign(sim.foes[i], s.foes[i]);
    for (let i = 0; i < s.nodes.length; i++) sim.nodes[i].has = s.nodes[i].has;
    sim.trail = s.trail.slice();
    sim.cargo = s.cargo.slice();
    if (direction) sim.direction(direction);
    let moved = false;
    for (let elapsed = 0; elapsed < horizon && !impact && !sim.ended; elapsed += step) {
      sim.tick(Math.min(step, horizon - elapsed));
      if (sim.p.dir === direction) moved = true;
    }
    return moved && !impact && (!sim.ended || sim.ended === 'clear');
  }
  return function predict() {
    if (!s.started || s.ended || s.power > horizon || s.shield > horizon) return null;
    replay();
    const risk = impact;
    if (!risk) return null;
    // Prefer a U-turn. A queued turn only counts if the avatar actually takes it.
    const reverse = opposite[s.p.dir];
    const turns = s.p.dir === 'left' || s.p.dir === 'right' ? ['up','down'] : ['left','right'];
    for (const direction of [reverse, ...turns]) {
      if (direction && replay(direction)) {
        risk.escape = direction;
        break;
      }
    }
    return risk;
  };
}
