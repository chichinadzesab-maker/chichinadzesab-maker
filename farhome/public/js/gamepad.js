// Game controller support (PlayStation / Xbox / generic USB or Bluetooth pads) via the browser Gamepad API.
// pollGamepad() is called once per frame; it fills `gp` with sticks, triggers and button edges.
// Button names follow the PlayStation layout (Xbox in brackets):
//   cross(A) circle(B) square(X) triangle(Y) l1 r1 l2 r2 select(View/Share) start(Menu/Options) l3 r3 up down left right home
const NAMES = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'select', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'];
const DEAD = 0.16;
const dz = (v = 0) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

export const gp = {
  live: false, name: '',
  lx: 0, ly: 0, rx: 0, ry: 0, // sticks, -1..1 (ly/ry: up = -1). Flying: stick up = nose up (pitch = -ly)
  rt: 0, lt: 0,              // triggers, 0..1
  held: new Set(), down: new Set(), // down = pressed this frame
};
// Twin USB Gamepad: buttons 1,2,3,4 (Chrome 0-3) sit top, right, bottom, left — the PlayStation △ ○ ✕ □ positions.
const TWIN_NAMES = ['triangle', 'circle', 'cross', 'square', 'l1', 'r1', 'l2', 'r2', 'select', 'start', 'l3', 'r3'];
const isTwin = (g) => /Vendor: 0810 Product: 0001|Twin USB/i.test(g.id) && g.mapping !== 'standard';
// D-pad sent as a "hat" axis (-1..1 in 8 steps; ~3.29 when released)
function hat(v, now) {
  if (v === undefined || v > 1.01 || v < -1.01) return;
  const h = Math.round((v + 1) * 3.5);
  if ([7, 0, 1].includes(h)) now.add('up'); if ([1, 2, 3].includes(h)) now.add('right');
  if ([3, 4, 5].includes(h)) now.add('down'); if ([5, 6, 7].includes(h)) now.add('left');
}
let prev = new Set();
let seenId = '';
const sigs = new Map();
let activeIdx = -1;

export function pollGamepad() {
  gp.down.clear();
  const list = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
  // Twin USB adapters show up as TWO pads (and one may be dead or unplugged), so follow whichever pad was touched last.
  for (const p of list) {
    const sig = p.buttons.map((b) => (b.pressed ? 1 : 0)).join('') + p.axes.map((v) => Math.round(v * 4)).join(',');
    const old = sigs.get(p.index);
    if (old !== undefined && old !== sig && p.buttons.some((b) => b.pressed)) activeIdx = p.index;
    else if (old !== undefined && old !== sig && activeIdx < 0) activeIdx = p.index;
    sigs.set(p.index, sig);
  }
  const g = list.find((p) => p.index === activeIdx) || list.find((p) => p.mapping === 'standard') || list[0];
  if (!g) { gp.live = false; gp.held.clear(); prev = new Set(); gp.lx = gp.ly = gp.rx = gp.ry = gp.rt = gp.lt = 0; return gp; }
  const val = (i) => { const b = g.buttons[i]; return b ? (typeof b === 'object' ? b.value : b) : 0; };
  const now = new Set();
  const twin = isTwin(g);
  (twin ? TWIN_NAMES : NAMES).forEach((n, i) => { if (val(i) > 0.5) now.add(n); });
  const a = g.axes;
  gp.lx = dz(a[0]); gp.ly = dz(a[1]);
  if (twin) {
    // "Twin USB Gamepad" (0810:0001, PS2-style via USB adapter). Measured on the user's pad with ANALOG off:
    // left stick / arrows, as tested in the game: axis 0 = left(-1)/right(+1), axis 1 = down(-1)/up(+1); right stick = buttons 1-4.
    gp.lx = dz(a[0]); gp.ly = -dz(a[1]);
    gp.rx = 0; gp.ry = 0;
    // right stick = buttons 1-4, so it becomes the "pedals": up (btn 1) = speed up / gas, down (btn 3) = slow down / brake
    gp.rt = now.has('triangle') ? 1 : 0; gp.lt = now.has('cross') ? 1 : 0;
    hat(a[9], now);
  } else if (g.mapping === 'standard') { gp.rx = dz(a[2]); gp.ry = dz(a[3]); gp.lt = val(6); gp.rt = val(7); }
  else { // generic DirectInput pads: right stick is usually Z / Rz, triggers often digital buttons
    gp.rx = dz(a[2]); gp.ry = dz(a.length >= 6 ? a[5] : a[3]);
    gp.lt = val(6); gp.rt = val(7);
    hat(a[9], now);
  }
  if (gp.rt < 0.04) gp.rt = 0; if (gp.lt < 0.04) gp.lt = 0;
  for (const n of now) if (!prev.has(n)) gp.down.add(n);
  gp.held = now; prev = now;
  gp.live = true; gp.name = g.id; gp.twin = twin; // twin pad: right stick = buttons 1-4, so walking turns with the left stick
  if (g.id !== seenId) { seenId = g.id; onConnect(g); }
  return gp;
}

// ---------------------------------------------------------------- on-screen help
let helpText = '', helpHead = '<b>🎮 Controller</b>';
export function setHelp(html) { helpText = html; }
function onConnect(g) {
  const short = g.id.replace(/\(.*?\)/g, '').trim() || 'Controller';
  helpHead = `<b>🎮 ${short} connected</b>${g.mapping === 'standard' || isTwin(g) ? '' : '<br><small>Unknown layout: some buttons may be in different places.</small>'}`;
  if (helpText) showHelp();
}
export function showHelp(head = helpHead) {
  if (!helpText) return;
  let el = document.getElementById('gpHelp');
  if (!el) {
    el = document.createElement('div'); el.id = 'gpHelp';
    el.style.cssText = 'position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:60;background:rgba(6,10,20,.88);border:1px solid rgba(140,190,255,.35);border-radius:12px;padding:12px 18px;color:#dfe9ff;font:13px/1.55 system-ui,sans-serif;max-width:560px;pointer-events:none;transition:opacity .6s;box-shadow:0 8px 30px rgba(0,0,0,.5)';
    document.body.appendChild(el);
  }
  const body = `<div style="margin-top:6px;opacity:.9">${helpText}</div>${gp.twin ? '' : '<div style="margin-top:6px;opacity:.55;font-size:11px">Press a stick down to show this again</div>'}`;
  el.innerHTML = head + body;
  el.style.opacity = '1';
  clearTimeout(showHelp.t); showHelp.t = setTimeout(() => { el.style.opacity = '0'; }, 11000);
}
addEventListener('gamepadconnected', () => {}); // Chrome only exposes pads after this listener exists + a button press
