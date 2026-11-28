import { MACHINES, WORLDS, byId } from './data.js';
import { guide, guideMarkup, ECHO_SVG } from './guide.js';
import { createMap, machineState } from './worlds.js';
import { createViewer } from './viewer.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- explorer log (per-viewer convenience; safe if storage is blocked) ----------
const LOG_KEY = 'gm-log-v1';
let log = {};
try { log = JSON.parse(localStorage.getItem(LOG_KEY) || '{}') || {}; } catch { log = {}; }
const saveLog = () => { try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch {} };
function markVisited(id) { log[id] = log[id] || { parts: [] }; saveLog(); renderLogCount(); }
function markPart(mid, pid) { markVisited(mid); if (!log[mid].parts.includes(pid)) { log[mid].parts.push(pid); saveLog(); } }
function renderLogCount() { $('#logCount').textContent = `${Object.keys(log).length} / ${MACHINES.length}`; }
renderLogCount();

// ---------- guides ----------
$('#mapGuideWrap').innerHTML = guideMarkup('mapGuide');
$('#viewerGuideWrap').innerHTML = guideMarkup('viewerGuide');
$('#storyGuideWrap').innerHTML = guideMarkup('storyGuide');
$('#introEcho').innerHTML = ECHO_SVG;
const lastSaid = new Map();
function say(id, text, opts = {}) { const el = document.getElementById(id); lastSaid.set(id, [text, opts]); guide.say(el, text, opts); }
$$('.guide [data-replay]').forEach((b) => b.addEventListener('click', () => { const id = b.closest('.guide').id; const s = lastSaid.get(id); if (s) guide.say(document.getElementById(id), s[0], s[1]); }));
$$('[data-voice-toggle]').forEach((b) => b.addEventListener('click', () => guide.setVoice(!guide.voiceOn)));
guide.setVoice(guide.voiceOn);

function toast(html, ms = 3600) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), ms); }

// ---------- map ----------
const mapScreen = $('#mapScreen');
const map = createMap(mapScreen, { onSelect: openMachine, onHover: showHover });
let currentWorld = 'moon';

function statusLabel(m, year = map.year) {
  const st = machineState(m, year);
  if (st === 'future') return 'Not launched yet';
  if (st === 'active') return m.end == null ? 'Still talking!' : 'Working';
  return m.statusText;
}

function showHover(m, el) {
  const card = $('#hoverCard');
  if (!m) { card.hidden = true; return; }
  card.innerHTML = `<img src="${m.photo}" alt=""><div><b>${m.name}</b><span>${m.when}</span><span class="st st-${machineState(m, map.year)}">${statusLabel(m)}</span><em>${m.model ? 'Explore in 3D' : 'Read its story'} →</em></div>`;
  const r = el.getBoundingClientRect(), pr = $('.map-stage').getBoundingClientRect();
  let x = r.left - pr.left + 22, y = r.top - pr.top - 20;
  if (x + 280 > pr.width) x = r.left - pr.left - 290;
  card.style.left = `${Math.max(8, x)}px`; card.style.top = `${Math.min(Math.max(8, y), pr.height - 140)}px`;
  card.hidden = false;
}

function renderList() {
  const list = $('#machineList');
  const ms = MACHINES.filter((m) => m.world === currentWorld);
  list.innerHTML = `<h3>${WORLDS[currentWorld].name}<small>${WORLDS[currentWorld].distance}</small></h3>` + ms.map((m) => {
    const st = machineState(m, map.year);
    return `<button class="m-card st-${st} ${log[m.id] ? 'visited' : ''}" data-id="${m.id}">
      <img src="${m.photo}" alt="" loading="lazy">
      <span class="m-info"><b>${m.name}</b><span>${m.when}</span><span class="m-status">${statusLabel(m)}</span></span>
      <span class="m-kind">${m.model ? '3D' : 'Story'}</span>
      ${log[m.id] ? '<span class="m-stamp" title="You visited this one">✓</span>' : ''}
    </button>`;
  }).join('');
  $$('.m-card', list).forEach((b) => {
    const m = byId(b.dataset.id);
    b.addEventListener('click', () => openMachine(m));
    b.addEventListener('mouseenter', () => { map.focusMachine(m); $(`.beacon[data-id="${m.id}"]`)?.classList.add('hot'); });
    b.addEventListener('mouseleave', () => $(`.beacon[data-id="${m.id}"]`)?.classList.remove('hot'));
    b.addEventListener('focus', () => map.focusMachine(m));
  });
}

function setWorld(w, { speak = true } = {}) {
  currentWorld = w;
  map.setWorld(w);
  $$('.world-tab').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.world === w)));
  $('#scaleNote').hidden = w !== 'deep';
  renderList();
  if (speak) say('mapGuide', WORLDS[w].echo);
}
$$('.world-tab').forEach((t) => t.addEventListener('click', () => { stopPlay(); setWorld(t.dataset.world); }));

// ---------- time machine ----------
const range = $('#tmRange');
const EVENTS = MACHINES.flatMap((m) => {
  const startVerb = { lander: 'lands', rover: 'starts exploring', helicopter: 'makes its first flight', probe: 'launches', telescope: 'launches' }[m.kind];
  const ev = [{ y: m.start, m, text: `${m.name} ${startVerb}`, kind: 'start' }];
  if (m.end) ev.push({ y: m.end, m, text: m.status === 'helping' ? `${m.name}'s seismometer goes quiet` : `${m.name} goes silent`, kind: 'end' });
  return ev;
}).sort((a, b) => a.y - b.y);
$('#tmTicks').innerHTML = EVENTS.filter((e) => e.kind === 'start').map((e) => `<i style="left:${((e.y - 1966) / (2026.87 - 1966)) * 100}%" class="w-${e.m.world}" title="${Math.floor(e.y)}: ${e.text}"></i>`).join('');

let lastYear = map.year;
function onYear(y, fromPlay = false) {
  map.setYear(y);
  $('#tmYear').textContent = Math.floor(y);
  const latest = EVENTS.filter((e) => e.y <= y).pop();
  $('#tmTicker').innerHTML = latest ? `<b>${Math.floor(latest.y)}</b> ${latest.text}` : '<b>1966</b> No machines yet. Press play!';
  const passed = EVENTS.filter((e) => e.y > lastYear && e.y <= y);
  if (fromPlay && passed.length) {
    const e = passed[passed.length - 1];
    if (e.m.world !== currentWorld) setWorld(e.m.world, { speak: false });
  }
  lastYear = y;
  renderList();
}
range.addEventListener('input', () => { stopPlay(); onYear(+range.value); });

let playing = null;
function stopPlay() { if (playing) { cancelAnimationFrame(playing); playing = null; $('#tmPlay').classList.remove('on'); } }
$('#tmPlay').addEventListener('click', () => {
  if (playing) return stopPlay();
  $('#tmPlay').classList.add('on');
  let y = +range.value >= 2026.5 ? 1966 : +range.value;
  lastYear = y - 0.01;
  say('mapGuide', "Let's travel through time! Watch the machines wake up, do their jobs, and go quiet one by one.");
  let prev = performance.now();
  const step = (now) => {
    y += ((now - prev) / 1000) * 2.1; prev = now;
    if (y >= map.NOW_YEAR) { y = map.NOW_YEAR; range.value = y; onYear(y, true); stopPlay(); say('mapGuide', "And that's today, 2026! The silent ones are still out there, waiting for you to visit."); return; }
    range.value = y; onYear(y, true);
    playing = requestAnimationFrame(step);
  };
  playing = requestAnimationFrame(step);
});

// ---------- story card (photo-only machines) ----------
const story = $('#story');
function openStory(m) {
  $('#sImg').src = m.photo; $('#sImg').alt = m.photoCaption; $('#sCap').textContent = m.photoCaption;
  $('#sName').textContent = m.full; $('#sWhen').textContent = m.when;
  const st = machineState(m, 2026.87);
  $('#sStatus').textContent = m.statusText; $('#sStatus').className = `status-chip st-${st}`;
  $('#sFacts').innerHTML = m.facts.map((f, i) => `<li><button class="fact" data-i="${i}"><span class="n">${i + 1}</span>${f}</button></li>`).join('');
  $$('#sFacts .fact').forEach((b) => b.addEventListener('click', () => { $$('#sFacts .fact').forEach((x) => x.classList.remove('active')); b.classList.add('active'); say('storyGuide', m.facts[+b.dataset.i]); }));
  $('#sSrc').innerHTML = 'Source: ' + m.sources.map((s) => `<a href="${s}" target="_blank" rel="noopener">${new URL(s).hostname}</a>`).join(', ');
  story.showModal();
  say('storyGuide', m.intro + ' Tap a fact to hear it!');
  markVisited(m.id); renderList();
}
$$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => { b.closest('dialog').close(); guide.stop(); }));
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) { d.close(); guide.stop(); } }));

// ---------- viewer ----------
const viewerScreen = $('#viewerScreen');
const viewer = createViewer(viewerScreen, { onPart: onPart });
let vm = null;

function onPart(part) {
  say('viewerGuide', part.text, { title: part.name });
  markPart(vm.id, part.id);
  $$('#tabParts .part-row').forEach((r) => r.classList.toggle('active', r.dataset.id === part.id));
  $(`#tabParts .part-row[data-id="${part.id}"]`)?.classList.add('seen');
  updateProgress();
  if (part.deploy && !viewer.deployed) $('#deployBtn').classList.add('pulse');
}

function updateProgress() {
  const found = log[vm.id]?.parts.length || 0, total = vm.parts.length;
  $('#vProgress').innerHTML = `<b>${found}</b> / ${total} parts found`;
  if (found === total && !log[vm.id].badge) {
    log[vm.id].badge = true; saveLog();
    setTimeout(() => { toast(`<b>Badge earned!</b> You discovered every part of ${vm.name}.`); say('viewerGuide', `Wow! You found every part of ${vm.name}. You're a real space explorer! Now read its diary to hear its story.`); }, 4500);
  }
}

$$('.tab').forEach((t) => t.addEventListener('click', () => {
  $$('.tab').forEach((x) => x.setAttribute('aria-selected', String(x === t)));
  $('#tabParts').hidden = t.dataset.tab !== 'parts'; $('#tabDiary').hidden = t.dataset.tab !== 'diary'; $('#tabPhotos').hidden = t.dataset.tab !== 'photos';
  if (t.dataset.tab === 'diary') say('viewerGuide', `This is ${vm.name}'s diary. Tap a page, and ${vm.name} will tell you its story in its own voice.`);
}));

async function openViewer(m) {
  vm = m;
  map.pause(); mapScreen.hidden = true; viewerScreen.hidden = false;
  $('#vName').textContent = m.full; $('#vWhen').textContent = `${m.when} · ${m.statusText}`;
  viewerScreen.dataset.ground = m.ground;
  $('#deployBtn').hidden = m.id !== 'insight'; $('#deployBtn').classList.remove('pulse');
  $('#deployBtn').textContent = 'Watch the arm place the instruments';
  $('#vLoading').hidden = false;
  $$('.tab').forEach((x, i) => x.setAttribute('aria-selected', String(i === 0)));
  $('#tabParts').hidden = false; $('#tabDiary').hidden = true; $('#tabPhotos').hidden = true;
  viewer.start();
  await viewer.load(m);
  $('#vLoading').hidden = true;
  markVisited(m.id);
  const seen = log[m.id]?.parts || [];
  $('#tabParts').innerHTML = `<ol class="part-list">${m.parts.map((p, i) => `<li><button class="part-row ${seen.includes(p.id) ? 'seen' : ''}" data-id="${p.id}"><span class="n">${i + 1}</span><span>${p.name}</span><span class="tick" aria-hidden="true">✓</span></button></li>`).join('')}</ol>`;
  $$('#tabParts .part-row').forEach((b) => b.addEventListener('click', () => viewer.select(b.dataset.id)));
  viewer.parts.forEach((p) => { if (seen.includes(p.id)) p.pin.classList.add('seen'); });
  $('#tabDiary').innerHTML = `<div class="diary">${m.diary.map((d, i) => `<button class="diary-page" data-i="${i}"><span class="pg">Page ${i + 1}</span><b>${d.title}</b><p>${d.text}</p><span class="listen">▶ Listen</span></button>`).join('')}</div>`;
  $$('#tabDiary .diary-page').forEach((b) => b.addEventListener('click', () => { $$('#tabDiary .diary-page').forEach((x) => x.classList.remove('active')); b.classList.add('active'); const d = m.diary[+b.dataset.i]; say('viewerGuide', d.text, { robot: true, title: `${m.name}: "${d.title}"` }); }));
  const photos = [{ src: m.photo, caption: m.photoCaption }]; if (m.lastPhoto && m.lastPhoto.src !== m.photo) photos.push({ ...m.lastPhoto, last: true });
  $('#tabPhotos').innerHTML = photos.map((p) => `<figure class="photo ${p.last ? 'last' : ''}">${p.last ? '<span class="last-tag">Last signal</span>' : ''}<img src="${p.src}" alt="${p.caption}" loading="lazy"><figcaption>${p.caption}</figcaption></figure>`).join('') +
    `<p class="src">Sources: ${m.sources.map((s) => `<a href="${s}" target="_blank" rel="noopener">${new URL(s).hostname}${new URL(s).pathname.slice(0, 30)}…</a>`).join(' · ')}</p>`;
  updateProgress();
  say('viewerGuide', m.intro, { title: `Hi from ${m.name}!` });
}

function openMachine(m) { stopPlay(); $('#hoverCard').hidden = true; if (m.model) openViewer(m); else openStory(m); }

function backToMap() {
  guide.stop(); viewer.stop(); viewerScreen.hidden = true; mapScreen.hidden = false; map.resume(); renderList();
  say('mapGuide', 'Where to next? Pick another beacon!');
}
$('#backBtn').addEventListener('click', backToMap);
$('#homeBtn').addEventListener('click', () => { if (!viewerScreen.hidden) backToMap(); });
$('#resetBtn').addEventListener('click', () => viewer.resetView());
$('#deployBtn').addEventListener('click', () => {
  if (viewer.deploy()) {
    $('#deployBtn').classList.remove('pulse'); $('#deployBtn').textContent = 'Instruments placed on Mars!';
    say('viewerGuide', "Here we go! On Mars, InSight's arm lifted the seismometer off the deck and set it on the ground. Then it covered it with the shield, and put down the mole. It took weeks, very carefully!");
  }
});

// ---------- explorer log & credits ----------
$('#logBtn').addEventListener('click', () => {
  const visited = MACHINES.filter((m) => log[m.id]);
  toast(visited.length ? `<b>Explorer log:</b> ${visited.map((m) => (log[m.id].badge ? '★ ' : '') + m.name).join(', ')}` : '<b>Explorer log:</b> nothing yet. Visit a machine to collect it!', 5000);
});
$('#creditsBtn').addEventListener('click', () => {
  const all = [...new Set(MACHINES.flatMap((m) => m.sources))];
  $('#creditList').innerHTML = all.map((s) => `<li><a href="${s}" target="_blank" rel="noopener">${s}</a></li>`).join('');
  $('#credits').showModal();
});

// ---------- start ----------
$('#startBtn').addEventListener('click', () => {
  $('#intro').classList.add('leaving');
  setTimeout(() => ($('#intro').hidden = true), 500);
  mapScreen.hidden = false; map.resize();
  setWorld('moon', { speak: false });
  say('mapGuide', "Hi! I'm Echo, a little radio dish. I listen for signals from machines people sent into space. Most are silent now, but they're still out there. Pick a world, then tap a glowing beacon!");
});
const params = new URLSearchParams(location.search);
if (params.has('skip')) { $('#intro').hidden = true; mapScreen.hidden = false; map.resize(); setWorld(params.get('world') || 'moon', { speak: false }); say('mapGuide', WORLDS[params.get('world') || 'moon'].echo); }
if (params.get('open')) { const m = byId(params.get('open')); if (m) openMachine(m); }
window.__app = { viewer, map, openMachine, onYear, setWorld, byId };
window.__ready = true;
