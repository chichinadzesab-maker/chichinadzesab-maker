// FARHOME sound: character voices (browser speech synthesis), a generated organ score,
// engine hum and small UI chimes. Everything is made live in the browser — no audio files.

let ctx = null, master, musicBus, sfxBus, reverb;
let engine = null, chordTimer = null, voices = [];
const state = { music: true, voice: true, intensity: 0 };

function loadVoices() { voices = speechSynthesis.getVoices(); }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

// Pick the best-sounding installed English voice that matches a wish list.
function pickVoice(prefs) {
  const en = voices.filter((v) => /^en/i.test(v.lang));
  for (const p of prefs) { const v = en.find((x) => p.test(x.name)); if (v) return v; }
  return en[0] || voices[0] || null;
}
const CAST = {
  VEGA: { prefs: [/Natural.*(Aria|Jenny|Sonia|Libby)/i, /Google UK English Female/i, /Aria|Jenny|Sonia|Hazel|Zira|Samantha/i, /Female/i], rate: 0.93, pitch: 0.92 },
  Theo: { prefs: [/Natural.*(Ana|Guy)/i, /Google US English/i, /Zira|Aria|Jenny/i], rate: 1.02, pitch: 1.45 },
  'Mission Control': { prefs: [/Natural.*(Guy|Ryan|Davis)/i, /Google UK English Male/i, /David|Mark|George|Daniel/i, /Male/i], rate: 1.0, pitch: 0.85 },
};

export const Audio = {
  init() {
    if (ctx) { ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    // a long, soft reverb: the "cathedral" space the organ lives in
    reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 5.5, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    reverb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.55; reverb.connect(wet); wet.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.0; musicBus.connect(reverb); musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
    musicBus.gain.setTargetAtTime(0.16, ctx.currentTime, 3);
    startEngine();
    startScore();
    loadRobot(); // preload the robot voice engine
  },

  /** Speak a line in the character's voice. VEGA: natural voice + a short computer chirp
   *  (the harsh full robot voice is still available: localStorage 'farhome.robotVoice' = '1'). */
  say(who, text) {
    if (!state.voice) return;
    const key = who.startsWith('Theo') ? 'Theo' : CAST[who] ? who : 'VEGA';
    let robot = false; try { robot = localStorage.getItem('farhome.robotVoice') === '1'; } catch { /* default */ }
    if (key === 'VEGA' && ctx && robot) { robotSay(text); return; }
    if (!('speechSynthesis' in window)) return;
    const c = CAST[key];
    speechSynthesis.cancel(); stopRobot();
    if (key === 'VEGA') chirp();
    const u = new SpeechSynthesisUtterance(text.replace(/—/g, ', ').replace(/…/g, '...'));
    u.voice = pickVoice(c.prefs); u.rate = c.rate; u.pitch = c.pitch; u.volume = 1;
    // duck the music under the voice
    if (musicBus) { musicBus.gain.setTargetAtTime(0.07, ctx.currentTime, 0.3); u.onend = () => musicBus.gain.setTargetAtTime(0.16, ctx.currentTime, 1.5); }
    speechSynthesis.speak(u);
  },
  stopVoice() { if ('speechSynthesis' in window) speechSynthesis.cancel(); stopRobot(); },

  /** 0..1 engine power */
  setThrottle(x) {
    if (!engine) return;
    const t = ctx.currentTime;
    engine.gain.gain.setTargetAtTime(0.02 + x * 0.16, t, 0.3);
    engine.filter.frequency.setTargetAtTime(120 + x * 900, t, 0.3);
    engine.osc.frequency.setTargetAtTime(38 + x * 30, t, 0.4);
  },
  /** 0..1 — raises the score's tension (black hole, warp) */
  setIntensity(x) { state.intensity = x; },
  ping(freq = 880) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g); g.connect(sfxBus); g.connect(reverb); o.start(t); o.stop(t + 1.3);
  },
  whoosh(dur = 3) {
    if (!ctx) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    src.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(3000, t + dur * 0.7); f.frequency.exponentialRampToValueAtTime(300, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus); g.connect(reverb); src.start(t);
  },
  thud() {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.4);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.6);
  },
  /** cartoon "boing" for bumping into ice */
  boing() {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.35);
    lfo.frequency.value = 22; lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g); g.connect(sfxBus); o.start(t); lfo.start(t); o.stop(t + 0.55); lfo.stop(t + 0.55);
  },
  /** "meep meep" kart horn */
  horn() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const dt of [0, 0.2]) for (const f of [740, 932]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.07, t + dt + 0.01); g.gain.setValueAtTime(0.07, t + dt + 0.12); g.gain.linearRampToValueAtTime(0, t + dt + 0.15);
      o.connect(g); g.connect(sfxBus); o.start(t + dt); o.stop(t + dt + 0.16);
    }
  },
  toggleMusic() { state.music = !state.music; if (musicBus) musicBus.gain.setTargetAtTime(state.music ? 0.16 : 0, ctx.currentTime, 0.5); return state.music; },
  toggleVoice() { state.voice = !state.voice; if (!state.voice) Audio.stopVoice(); return state.voice; },
};

// ---- VEGA's robot voice: eSpeak (meSpeak.js) -> ring modulator + metallic comb + radio band-pass
let meSpeak = null, roboLoad = null, roboSrc = null, roboChain = null, roboSeq = 0;
function loadRobot() {
  if (!roboLoad) roboLoad = import('/vendor/mespeak.js').then((m) => { meSpeak = m.default || m; }).catch((e) => { console.warn('robot voice unavailable', e); });
  return roboLoad;
}
function robotChain() {
  if (roboChain) return roboChain;
  const input = ctx.createGain();
  const dry = ctx.createGain(); dry.gain.value = 0.55;
  const ring = ctx.createGain(); ring.gain.value = 0;               // ring modulator: amplitude × 55 Hz sine
  const carrier = ctx.createOscillator(); carrier.frequency.value = 55; carrier.start();
  carrier.connect(ring.gain);
  const ringOut = ctx.createGain(); ringOut.gain.value = 0.6;
  const comb = ctx.createDelay(0.05); comb.delayTime.value = 0.0085; // short delay = tin-can metal
  const fb = ctx.createGain(); fb.gain.value = 0.42; comb.connect(fb); fb.connect(comb);
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
  const presence = ctx.createBiquadFilter(); presence.type = 'peaking'; presence.frequency.value = 2400; presence.gain.value = 5; presence.Q.value = 1;
  const shaper = ctx.createWaveShaper(); const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.2); } shaper.curve = curve;
  const out = ctx.createGain(); out.gain.value = 0.9;
  input.connect(dry); input.connect(ring); ring.connect(ringOut);
  for (const n of [dry, ringOut]) { n.connect(hp); n.connect(comb); }
  comb.connect(hp);
  hp.connect(presence); presence.connect(shaper); shaper.connect(out);
  out.connect(master); out.connect(reverb);
  roboChain = input;
  return input;
}
// soft two-tone "computer" chirp that marks VEGA speaking
function chirp() {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const [f, dt] of [[1320, 0], [1760, 0.08]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.06, t + dt + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.12);
    o.connect(g); g.connect(sfxBus); o.start(t + dt); o.stop(t + dt + 0.14);
  }
}
function stopRobot() { try { roboSrc?.stop(); } catch { /* already stopped */ } roboSrc = null; roboSeq++; }
async function robotSay(text) {
  stopRobot(); if ('speechSynthesis' in window) speechSynthesis.cancel();
  const my = roboSeq;
  await loadRobot();
  if (!meSpeak || my !== roboSeq) { if (!meSpeak) fallbackSay(text); return; }
  const clean = text.replace(/[—–]/g, ', ').replace(/…/g, '...').replace(/°C/g, ' degrees').replace(/km\/s/g, 'kilometres per second').replace(/km/g, 'kilometres').replace(/AU\b/g, 'A U');
  const bytes = meSpeak.speak(clean, { rawdata: 'array', pitch: 34, speed: 162, amplitude: 140, wordgap: 1 });
  if (!bytes || my !== roboSeq) return;
  const buf = await ctx.decodeAudioData(new Uint8Array(bytes).buffer);
  if (my !== roboSeq) return;
  const t = ctx.currentTime;
  // two-tone "computer" chirp before speaking
  for (const [f, dt] of [[1320, 0], [1760, 0.07]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.05, t + dt + 0.005); g.gain.linearRampToValueAtTime(0, t + dt + 0.05);
    o.connect(g); g.connect(sfxBus); o.start(t + dt); o.stop(t + dt + 0.06);
  }
  const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = 0.97;
  src.connect(robotChain()); src.start(t + 0.16);
  roboSrc = src;
  musicBus.gain.setTargetAtTime(0.06, t, 0.3);
  src.onended = () => { if (roboSrc === src) { roboSrc = null; musicBus.gain.setTargetAtTime(state.music ? 0.16 : 0, ctx.currentTime, 1.2); } };
}
function fallbackSay(text) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text); u.voice = pickVoice(CAST.VEGA.prefs); u.rate = 0.9; u.pitch = 0.3;
  speechSynthesis.speak(u);
}

// ---- engine: low sawtooth + filtered rumble
function startEngine() {
  const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 40;
  const noise = ctx.createBufferSource(); const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  noise.buffer = b; noise.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 150;
  const gain = ctx.createGain(); gain.gain.value = 0.02;
  const og = ctx.createGain(); og.gain.value = 0.25;
  osc.connect(og); og.connect(filter); noise.connect(filter); filter.connect(gain); gain.connect(sfxBus);
  osc.start(); noise.start();
  engine = { osc, filter, gain };
}

// ---- generative organ score: slow minor-key chords, pipe-organ timbre (fundamental + octaves + fifth)
const PROG = [ // MIDI notes, A minor-ish, long and patient
  [45, 52, 57, 60, 64], [41, 48, 53, 57, 64], [48, 55, 60, 64, 67], [43, 50, 55, 59, 62],
  [45, 52, 57, 60, 64], [38, 45, 53, 57, 62], [41, 48, 53, 60, 65], [40, 47, 52, 56, 64],
];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function organNote(midi, start, dur, vol) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + dur * 0.35);
  g.gain.setValueAtTime(vol, start + dur * 0.7);
  g.gain.linearRampToValueAtTime(0, start + dur + 1.5);
  g.connect(musicBus);
  for (const [mult, amp] of [[1, 1], [2, 0.5], [3, 0.18], [4, 0.22], [8, 0.06]]) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.value = mtof(midi) * mult; o.detune.value = (Math.random() - 0.5) * 6;
    const og = ctx.createGain(); og.gain.value = amp * 0.12;
    o.connect(og); og.connect(g); o.start(start); o.stop(start + dur + 2);
  }
}
function startScore() {
  let i = 0;
  const step = () => {
    const t = ctx.currentTime + 0.1, dur = 9 - state.intensity * 3;
    const chord = PROG[i % PROG.length];
    chord.forEach((n, k) => organNote(n, t + k * 0.05, dur, k === 0 ? 0.9 : 0.6));
    // a slow ticking pulse that grows with tension
    if (state.intensity > 0.2) {
      for (let b = 0; b < dur; b += 1.2 - state.intensity * 0.5) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = mtof(chord[2] + 24); g.gain.setValueAtTime(0, t + b);
        g.gain.linearRampToValueAtTime(0.05 * state.intensity, t + b + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + b + 0.4);
        o.connect(g); g.connect(musicBus); o.start(t + b); o.stop(t + b + 0.5);
      }
      organNote(chord[4] + 12, t + dur * 0.4, dur * 0.6, 0.35 * state.intensity);
    }
    i++;
    chordTimer = setTimeout(step, dur * 1000);
  };
  step();
}
