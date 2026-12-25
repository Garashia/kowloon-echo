// 九龍残響 • Rain on Tin — original 32-bar score in F# minor.
// Instruments are synthesized once. The sequencer only schedules voices.
function createSound() {
  let ctx, master, dry, echo, samples, timer, sleepTimer;
  let enabled = false, state = 'menu', stress = 0, step = 0, next = 0;
  const notes = new Set();
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const sin = x => Math.sin(2 * Math.PI * x);
  const fade = x => Math.exp(-x);
  const min = Math.min;

  function makeSamples() {
    const rate = 32000;
    function render(seconds, synth, channels = 1) {
      const b = ctx.createBuffer(channels, Math.ceil(seconds * rate), rate);
      for (let ch = 0; ch < channels; ch++) {
        const wave = b.getChannelData(ch);
        for (let i = 0; i < wave.length; i++) {
          const t = i / rate;
          wave[i] = synth(t, ch) * min(1, (seconds - t) * 60);
        }
      }
      return b;
    }
    // Malleable string attack, then the inharmonic bridge ringing out.
    const pluck = render(1.65, t => {
      const p = 440 * t + .11 * (1 - fade(110*t)) + .022 * sin(5.3*t);
      return min(1, 850*t) * (.51 * sin(p) * fade(3.7*t) +
        .28 * sin(p * 2.003) * fade(6*t) + .22 * sin(p * 3.004) * fade(10*t) +
        .18 * sin(p * 4.013) * fade(19*t) + .13 * sin(p * 6.12) * fade(62*t));
    });
    const keys = render(1.8, t => {
      const p = 329.63*t;
      return sin(p + .22 * fade(11*t) * sin(2.008*p)) * min(1,t*240) * fade(3.8*t);
    });
    const pad = render(3.6, (t, ch) => {
      const p = 261.626*t;
      return .49 * sin(p + .026 * sin(.7*t)) +
        .32 * sin(p * (ch ? .9965 : 1.0035)) +
        .2 * sin(p * 2.002) + .09 * sin(p * 3.002) + .075 * sin(p * 3.995);
    }, 2);
    const bass = render(1, t => {
      const p = 65.406*t;
      const v = sin(p) + .51 * sin(2*p) + fade(t*7) * (.41*sin(3*p) + .24*sin(4*p));
      return .82 * Math.tanh(1.6*v) * min(1,t*380) * fade(t*1.9);
    });
    const random = () => Math.random()*2-1;
    const kick = render(.43, t => {
      const p = 46.25*t + 2.8*(1-fade(59*t)) + .41*(1-fade(430*t));
      return Math.tanh(1.72*sin(p)) * fade(10*t) + .33*random()*fade(330*t);
    });
    let low = 0;
    const snare = render(.36, t => {
      const w = random();
      low += .3 * (w - low);
      const rattle = fade(t*17) + (t<.031 ? .48 * fade(190*(t%.011)) : 0);
      return .47*sin(188*t + .44 * (1-fade(95*t))) * fade(24*t) +
        .2*sin(334*t)*fade(t*37) + .7*(w-low)*rattle;
    });
    let prev = 0, prev2 = 0;
    const metal = render(.48, t => {
      const w = random(), v = w - 2*prev + prev2;
      prev2 = prev; prev = w;
      return (.23*v + .15*sin(6421*t)*sin(2716*t)) * fade(9*t);
    });
    return {pluck, keys, pad, bass, kick, snare, metal};
  }

  function boot() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -11;
    comp.knee.value = 7;
    comp.ratio.value = 4;
    comp.attack.value = .004;
    comp.release.value = .16;
    dry = ctx.createGain();
    echo = ctx.createGain();
    dry.connect(comp).connect(master).connect(ctx.destination);
    echo.connect(dry);
    const delay = ctx.createDelay(1), dark = ctx.createBiquadFilter();
    const feedback = ctx.createGain();
    dark.type = 'lowpass';
    dark.frequency.value = 3650;
    delay.delayTime.value = 45 / 132;
    feedback.gain.value = .31;
    echo.connect(delay).connect(dark).connect(feedback);
    feedback.connect(dry);
    feedback.connect(delay);
    samples = makeSamples();
  }

  function voice(src, t, gain, length, attack, release, wet) {
    const amp = ctx.createGain(), g = amp.gain;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(gain, t + attack);
    g.setValueAtTime(gain, t + length - release);
    g.linearRampToValueAtTime(0, t + length);
    src.connect(amp).connect(wet ? echo : dry);
    notes.add(src);
    src.onended = () => { notes.delete(src); src.disconnect(); amp.disconnect(); };
    src.start(t);
    src.stop(t + length + .001);
  }
  function play(name, t, gain, pitch = 0, duration = 0, wet = false) {
    const src = ctx.createBufferSource();
    src.buffer = samples[name];
    src.playbackRate.value = 2 ** (pitch/12);
    const len = duration || src.buffer.duration / src.playbackRate.value;
    const soft = name === 'pad';
    voice(src, t, gain, len, soft ? .135 : .0005, min(len*.45,soft ? .41 : .045), wet);
  }
  function sweep(t, a, b, len, gain, kind='sine') {
    const osc = ctx.createOscillator();
    osc.type = kind;
    osc.frequency.setValueAtTime(a,t);
    osc.frequency.exponentialRampToValueAtTime(b,t+len);
    voice(osc, t, gain, len, .005, len*.94, false);
  }

  // Bass, voicing for the left hand, upper colour tone.
  const harmony = [
    [38,54,57,61,64], [40,56,59,61,66], [30,52,57,61,68], [37,52,57,61,64],
    [35,54,57,62,66], [37,52,56,59,64], [30,52,57,61,66], [40,54,56,59,64]
  ];
  // Alternate the question and reply every eight bars. Pairs are step and MIDI pitch.
  const phrase = [
    [0,73, 3,76, 6,78, 10,73, 14,69], [0,71, 6,69, 8,71, 11,73],
    [0,66, 3,69, 6,73, 12,76, 14,73], [2,69, 6,66, 11,64],
    [0,66, 2,69, 3,71, 6,73, 10,69], [0,68, 6,71, 12,73],
    [0,78, 3,76, 6,73, 11,69], [0,71, 8,68, 12,69, 14,71],
    [0,78, 3,81, 6,78, 11,76, 14,73], [0,71, 4,73, 7,76, 10,78],
    [0,73, 6,69, 9,66, 12,69], [0,73, 10,69, 12,71, 14,73],
    [0,74, 3,73, 6,71, 12,69], [0,68, 4,71, 6,73, 11,76],
    [0,78, 6,73, 8,69, 12,66], [2,71, 6,68, 13,64, 15,66]
  ];
  function beat(i, t, tick) {
    const bar = Math.floor(i/16)%32, s = i%16, chord = harmony[bar%8];
    const main = state === 'game', breakBar = bar%8 === 7;
    const bridge = bar>=16 && bar<20;
    const volume = main ? 1 : .77;
    if (!s) {
      for (let k=1; k<=4; k++)
        play('pad', t+.014*k, volume*.044, chord[k]-60, tick*16.75);
      if (!main || bridge) play('keys', t, .112, chord[0]+12-64, tick*15, true);
    }
    const motif = phrase[bar%16];
    const lead = !main || bridge ? -12 : 0;
    for (let j=0; j<motif.length; j+=2) {
      if (motif[j] !== s) continue;
      const vel = j === 0 ? .163 : .131;
      const pitch = motif[j+1]+lead;
      play('pluck', t, vel*volume, pitch-69, tick*6.5, true);
      if (bar>=24 && !j) play('keys', t+.018, .068, pitch-76, tick*8, true);
    }
    if ([2,5,8,12,15].includes(s) && (!breakBar || s<12)) {
      const p = chord[1+((s+bar)%4)] + (s===15 || bridge ? 12 : 0);
      play('keys',t,.052*volume,p-64,tick*3,true);
    }
    if (!main) return;
    if (bridge && bar!==19 && s%4) return;
    const drive = stress > .58 || bar >= 24;
    const kicks = bar%2 ? [0,3,6,10] : [0,6,8,11];
    if (kicks.includes(s) || (drive && s===14 && !breakBar))
      play('kick',t,s===3 ? .19:.36);
    if (s===4 || s===12) play('snare', t,.222);
    if ((bar%2 && s===9) || (breakBar && s>=13)) play('snare',t,.082,3,.095);
    if (!(s%2) || drive || (bar%2 && s===7)) {
      const open = s===6 || (s===14 && !breakBar);
      play('metal',t,(s%2 ? .027 : open ? .091 : .06)*(1+.28*stress),open ? 0:2,open ? .17:.058);
    }
    if ([0,3,6,8,10,14].includes(s)) {
      const octave = s===3 || (s===14 && bar%2);
      play('bass',t + (s%8 ? 0:.028),octave ? .125:.196,
        chord[0]-36 + (octave ? 12:0), tick*(s===10 ? 3.45 : s%8 ? 1.65:2.55));
    }
    if (stress>.24 && s%4===1) {
      play('keys', t,.058*stress, chord[(s>>2)+1]+12-64, tick*.93);
    }
  }
  function schedule() {
    if (!enabled || document.hidden || ctx.state!=='running' ||
        (state!=='game' && state!=='menu')) return;
    const now = ctx.currentTime, tick = 15/(state==='game' ? 132:94);
    if (next < now) next = now + .014;
    while (next < now + .175) {
      beat(step, next + (step%2 ? tick*.065:0), tick);
      step++; next += tick;
    }
  }
  function silence() {
    if (!ctx) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0,now,.009);
    for (const src of notes) src.stop(now+.055);
  }
  function wake() {
    if (!enabled || !ctx || document.hidden) return;
    if (ctx.state !== 'running') ctx.resume().catch(()=>{});
  }
  function visibility() {
    clearTimeout(sleepTimer);
    clearInterval(timer);
    if (!enabled || document.hidden) {
      silence();
      sleepTimer = setTimeout(()=>{
        if (!enabled || document.hidden) ctx.suspend().catch(()=>{});
      },90);
      return;
    }
    wake();
    master.gain.setTargetAtTime(.78,ctx.currentTime,.024);
    next = 0;
    schedule();
    timer = setInterval(schedule,42);
  }
  function enable(on) {
    if (!!on === enabled) { wake(); return; }
    if (!ctx) {
      try { boot(); } catch (_) { ctx = null; return; }
    }
    if (!ctx) return;
    enabled = !!on;
    const method = enabled ? 'addEventListener' : 'removeEventListener';
    document[method]('visibilitychange',visibility);
    document[method]('pointerdown',wake,true);
    document[method]('keydown',wake,true);
    visibility();
  }
  function mode(name) {
    if (name === state) return;
    const resume = state === 'pause' && name === 'game';
    state = name;
    if (!resume && name !== 'pause') step = 0;
    if (!ctx || !enabled || document.hidden) return;
    silence();
    const t = ctx.currentTime + .062;
    next = t;
    master.gain.setTargetAtTime(.78,t,.012);
    if (name==='lost') {
      sweep(t,185,37,.66,.18,'triangle');
      [61,57,56,54].forEach((n,i)=>play('keys',t+.19*i,.18,n-64,1.6,true));
    } else if (name==='clear' || name==='finish') {
      const finale = name==='finish';
      const run = finale ? [66,69,73,76,78,81,85,81,78,76,81] : [66,69,73,78];
      run.forEach((n,i)=>play('pluck',t+i*.099,.19,n-69,.86,true));
      [45,52,57,61,66].forEach(n=>play('pad',t+.14,.081,n-60,finale ? 3.2:1.9));
    }
    schedule();
  }
  function fx(name,n=0) {
    if (!enabled || document.hidden) return;
    const t = ctx.currentTime + .004;
    switch (name) {
      case 'pickup': {
        const p = [73,76,78,81,83,85,88,90][Math.max(0,n-1)%8];
        play('keys',t,.114,p-64,.168);
        sweep(t,hz(p)*1.5,hz(p)*2,.061,.044);
        break;
      }
      case 'bank':
        [69,73,78,81].forEach((p,i)=>play('pluck',t+i*.042,.167,p-69,.45,true));
        play('kick',t,.21,5);
        break;
      case 'kill':
        play('snare',t,.18,-7);
        sweep(t,587,73,.175,.165,'triangle'); break;
      case 'hit':
        play('snare',t,.27,-12);
        sweep(t,156,31,.32,.22,'triangle');
        sweep(t,281,41,.26,.074,'sawtooth'); break;
      case 'jump':
        play('metal',t,.07,-9,.23);
        sweep(t,220,740,.154,.073); break;
      case 'menu':
        play('keys',t,.168,9,.14);
        play('keys',t+.048,.108,14,.18); break;
      case 'power':
        [54,61,66,69,73,78].forEach((p,i)=>play('keys',t+i*.052,.136,p-64,.5,true));
        sweep(t,92,740,.335,.086,'triangle'); break;
      case 'warn':
        sweep(t,880,830,.095,.074,'triangle');
        sweep(t+.134,880,830,.095,.074,'triangle'); break;
    }
  }
  return { enable, mode, tension(n) { stress = Math.max(0,min(1,n||0)); }, fx };
}
