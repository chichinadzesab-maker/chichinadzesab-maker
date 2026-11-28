// Echo: the guide character. Shows a speech bubble and reads it aloud (Web Speech API).
const LS_KEY = 'gm-voice';
let voiceOn = true;
try { voiceOn = localStorage.getItem(LS_KEY) !== 'off'; } catch {}

let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch { voices = []; } }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

function pickVoice() {
  const en = voices.filter((v) => /^en/i.test(v.lang));
  const prefer = [/Aria/i, /Jenny/i, /Google US English/i, /Samantha/i, /Natural/i, /Zira/i];
  for (const p of prefer) { const v = en.find((x) => p.test(x.name)); if (v) return v; }
  return en[0] || voices[0] || null;
}

let typeTimer = null;
let currentEl = null;

export const guide = {
  get voiceOn() { return voiceOn; },
  setVoice(on) {
    voiceOn = on;
    try { localStorage.setItem(LS_KEY, on ? 'on' : 'off'); } catch {}
    if (!on) this.stop();
    document.querySelectorAll('[data-voice-toggle]').forEach((b) => {
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('.vt-label').textContent = on ? 'Voice on' : 'Voice off';
    });
  },
  stop() {
    try { speechSynthesis.cancel(); } catch {}
    document.querySelectorAll('.echo').forEach((e) => e.classList.remove('talking'));
  },
  // el: a .guide element containing .echo and .bubble-text
  say(el, text, { robot = false, title = '' } = {}) {
    if (!el) return;
    currentEl = el;
    const echo = el.querySelector('.echo');
    const bubble = el.querySelector('.bubble-text');
    const head = el.querySelector('.bubble-title');
    if (head) { head.textContent = title; head.hidden = !title; }
    el.classList.toggle('robot-voice', robot);
    // typewriter
    clearInterval(typeTimer);
    bubble.textContent = '';
    const words = text.split(' ');
    let i = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) bubble.textContent = text;
    else typeTimer = setInterval(() => {
      bubble.textContent = words.slice(0, ++i).join(' ');
      if (i >= words.length) clearInterval(typeTimer);
    }, 55);
    bubble.closest('.bubble')?.classList.remove('pop'); void bubble.offsetWidth; bubble.closest('.bubble')?.classList.add('pop');

    this.stop();
    if (!voiceOn || !('speechSynthesis' in window)) { echo?.classList.add('talking'); setTimeout(() => echo?.classList.remove('talking'), Math.min(4000, text.length * 45)); return; }
    const u = new SpeechSynthesisUtterance(text.replace(/−/g, 'minus '));
    const v = pickVoice(); if (v) u.voice = v;
    u.rate = robot ? 0.88 : 1.0;
    u.pitch = robot ? 0.55 : 1.35;
    u.onstart = () => echo?.classList.add('talking');
    u.onend = u.onerror = () => echo?.classList.remove('talking');
    speechSynthesis.speak(u);
  },
};

// SVG for Echo, an original little radio-dish robot.
export const ECHO_SVG = `
<svg class="echo" viewBox="0 0 120 120" aria-hidden="true">
  <g class="echo-waves">
    <path d="M86 18 q10 8 10 20" /><path d="M92 8 q16 12 16 32" />
  </g>
  <g class="echo-dish">
    <path d="M28 40 Q60 6 92 40 Q60 52 28 40Z" class="dish" />
    <line x1="60" y1="40" x2="74" y2="20" class="feed"/><circle cx="76" cy="17" r="4" class="feed-tip"/>
  </g>
  <rect x="56" y="44" width="8" height="12" rx="3" class="neck"/>
  <rect x="26" y="54" width="68" height="50" rx="22" class="body"/>
  <rect x="34" y="62" width="52" height="30" rx="14" class="face"/>
  <g class="eyes"><ellipse cx="50" cy="76" rx="5" ry="6" class="eye"/><ellipse cx="70" cy="76" rx="5" ry="6" class="eye"/></g>
  <path d="M54 86 Q60 90 66 86" class="mouth"/>
  <ellipse cx="60" cy="88" rx="5" ry="2.5" class="mouth-open"/>
  <circle cx="34" cy="96" r="3" class="cheek"/><circle cx="86" cy="96" r="3" class="cheek"/>
</svg>`;

export function guideMarkup(id) {
  return `<div class="guide" id="${id}">
    ${ECHO_SVG}
    <div class="bubble" role="status" aria-live="polite">
      <div class="bubble-title" hidden></div>
      <p class="bubble-text"></p>
      <div class="bubble-actions">
        <button class="mini-btn" data-replay title="Hear it again">↻ Again</button>
      </div>
    </div>
  </div>`;
}
