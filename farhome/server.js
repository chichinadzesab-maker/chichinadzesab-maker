// FARHOME local server
// - Serves the game (laptop) at  https://<your-ip>:8443/
// - Serves the phone controller at https://<your-ip>:8443/pad
// - Relays phone input to the game over a WebSocket (same Wi-Fi, nothing leaves your network)
//
// HTTPS is required because Android Chrome only gives web pages access to the
// motion sensors on secure pages. We create a self-signed certificate on first run.
import https from 'node:https';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8443;
const CERT_DIR = path.join(ROOT, '.cert');

// ---------- network ----------
function lanAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      const virtual = /vethernet|virtualbox|vmware|wsl|docker|hyper-v|loopback/i.test(name);
      const priv = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address);
      out.push({ name, address: a.address, score: (priv ? 2 : 0) + (virtual ? -3 : 0) + (a.address.startsWith('192.168.') ? 1 : 0) });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
// the laptop's Wi-Fi address can change (new network, router restart) — so it's re-checked live
let ips = lanAddresses();
let mainIp = ips[0]?.address || 'localhost';

// ---------- certificate ----------
function findOpenssl() {
  const candidates = ['openssl',
    'C:\\Program Files\\Git\\usr\\bin\\openssl.exe',
    'C:\\Program Files\\Git\\mingw64\\bin\\openssl.exe'];
  for (const c of candidates) {
    try { execFileSync(c, ['version'], { stdio: 'ignore' }); return c; } catch { /* try next */ }
  }
  return null;
}
function ensureCert() {
  const key = path.join(CERT_DIR, 'key.pem');
  const crt = path.join(CERT_DIR, 'cert.pem');
  const ipsFile = path.join(CERT_DIR, 'ips.txt');
  const want = ['127.0.0.1', ...ips.map((i) => i.address)].join(',');
  if (fs.existsSync(key) && fs.existsSync(crt) && fs.existsSync(ipsFile) && fs.readFileSync(ipsFile, 'utf8') === want) {
    return { key: fs.readFileSync(key), cert: fs.readFileSync(crt) };
  }
  const openssl = findOpenssl();
  if (!openssl) {
    console.error('OpenSSL not found. Install Git for Windows (it includes OpenSSL) and run again.');
    process.exit(1);
  }
  fs.mkdirSync(CERT_DIR, { recursive: true });
  const san = ['DNS:localhost', ...want.split(',').map((ip) => `IP:${ip}`)].join(',');
  execFileSync(openssl, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-days', '825',
    '-keyout', key, '-out', crt, '-subj', '/CN=farhome-local', '-addext', `subjectAltName=${san}`], { stdio: 'ignore' });
  fs.writeFileSync(ipsFile, want);
  console.log('Created a local HTTPS certificate in .cert/');
  return { key: fs.readFileSync(key), cert: fs.readFileSync(crt) };
}

// ---------- static files ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.bin': 'application/octet-stream', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary',
};
function sendFile(res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}
function safeJoin(base, rel) {
  const p = path.normalize(path.join(base, rel));
  return p.startsWith(base) ? p : null;
}

let padUrl = `https://${mainIp}:${PORT}/pad`;
// Re-read the network; if the address changed, point the QR code at the new one and renew the certificate
function refreshNetwork() {
  const now = lanAddresses();
  const ip = now[0]?.address || 'localhost';
  if (ip === mainIp && now.length === ips.length) return;
  ips = now; mainIp = ip; padUrl = `https://${mainIp}:${PORT}/pad`;
  try { server.setSecureContext(ensureCert()); } catch (e) { console.error('certificate refresh failed:', e.message); }
  console.log(`  Network changed — phone address is now ${padUrl}`);
}

// ---------- VEGA's optional Claude brain ----------
// Off unless ANTHROPIC_API_KEY (or ANTHROPIC_AUTH_TOKEN) is set when the server starts.
// The key stays on this laptop; the browser only ever talks to this server.
const CLAUDE_MODEL = 'claude-opus-5-5';
let claude = null;
if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  claude = new Anthropic();
}
const BODY_ENUM = ['Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const VEGA_TOOLS = [
  { name: 'warp_to', description: 'Autopilot: fly the ship to a planet or the Moon (takes off first if on a surface).', strict: true,
    input_schema: { type: 'object', properties: { body: { type: 'string', enum: BODY_ENUM } }, required: ['body'], additionalProperties: false } },
  { name: 'land_on', description: 'Autopilot: fly to and land on a solid world. Earth (Stepantsminda, Georgia), Moon, Mars, Mercury and Venus have landing sites.', strict: true,
    input_schema: { type: 'object', properties: { body: { type: 'string', enum: ['Earth', 'Moon', 'Mars', 'Mercury', 'Venus'] } }, required: ['body'], additionalProperties: false } },
  { name: 'take_off', description: 'Walk the astronaut back to the ship and launch to orbit.', strict: true,
    input_schema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'stop_ship', description: 'Cut thrust and stop the ship.', strict: true,
    input_schema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'set_time_of_day', description: 'On a surface, move the Sun to a time of day.', strict: true,
    input_schema: { type: 'object', properties: { time: { type: 'string', enum: ['sunrise', 'morning', 'noon', 'afternoon', 'sunset', 'night'] } }, required: ['time'], additionalProperties: false } },
  { name: 'toggle_view', description: 'Switch camera view (third/first person).', strict: true,
    input_schema: { type: 'object', properties: {}, additionalProperties: false } },
];
const VEGA_SYSTEM = `You are VEGA, the calm, warm mind of the spaceship Ardent in the game FARHOME, speaking out loud to the pilot.
Answer space and science questions accurately in 1-3 short spoken sentences, simple enough for a curious 12-year-old, no markdown or lists.
If you are not sure, say "I'm not sure, but I think..." and give your best honest guess. Never invent numbers you don't know.
When the pilot asks you to do something in the game (fly somewhere, land, take off, stop, change the time of day, change view), call the matching tool and also say one short sentence about what you're doing.
The game's warp drive is fiction; everything else (planet positions, gravity, distances) is real. Game state is given with each message.`;

async function vegaBrain(req, res) {
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  if (!claude) return send(503, { enabled: false });
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 20000) return send(413, { error: 'too long' }); }
  let q; try { q = JSON.parse(body); } catch { return send(400, { error: 'bad json' }); }
  const history = (Array.isArray(q.history) ? q.history : []).slice(-8)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (history[0]?.role === 'assistant') history.shift();
  try {
    const response = await claude.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 2048,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: VEGA_SYSTEM,
      tools: VEGA_TOOLS,
      messages: [...history, { role: 'user', content: `Game state: ${JSON.stringify(q.state || {})}\n\nPilot: ${String(q.text || '').slice(0, 1000)}` }],
    });
    if (response.stop_reason === 'refusal') return send(200, { text: 'I\'d rather not answer that one, Captain.', actions: [] });
    const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join(' ').trim();
    const actions = response.content.filter((b) => b.type === 'tool_use').map((b) => ({ name: b.name, input: b.input }));
    send(200, { text, actions });
  } catch (err) {
    if (err instanceof claude.constructor.APIError) console.error(`VEGA brain: API error ${err.status}: ${err.message}`);
    else console.error('VEGA brain:', err.message);
    send(502, { error: 'brain unavailable' });
  }
}
async function handle(req, res) {
  const url = new URL(req.url, 'https://x');
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/index.html';
  if (p === '/pad') p = '/pad.html';
  if (p === '/qr.svg') {
    refreshNetwork();
    const svg = await QRCode.toString(padUrl, { type: 'svg', margin: 1, color: { dark: '#e8f1ff', light: '#0000' } });
    res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(svg); return;
  }
  if (p === '/info.json') { refreshNetwork(); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ padUrl })); return; }
  if (p === '/vega/status') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ enabled: !!claude, model: CLAUDE_MODEL })); return; }
  if (p === '/vega' && req.method === 'POST') { await vegaBrain(req, res); return; }
  if (p === '/vendor/web-llm.js') { sendFile(res, path.join(ROOT, 'node_modules', '@mlc-ai', 'web-llm', 'lib', 'index.js')); return; }
  const file = p.startsWith('/three/')
    ? safeJoin(path.join(ROOT, 'node_modules', 'three'), p.slice('/three/'.length))
    : safeJoin(path.join(ROOT, 'public'), p);
  if (!file) { res.writeHead(403); res.end(); return; }
  sendFile(res, file);
}
const server = https.createServer(ensureCert(), handle);
// Laptop-only plain HTTP (localhost needs no certificate, so no browser warning)
const HTTP_PORT = PORT === 8443 ? 8080 : PORT + 1;
const localServer = http.createServer(handle);

// ---------- realtime relay ----------
// role=game : the laptop screen.  role=pad : a phone controller.
const wss = new WebSocketServer({ noServer: true });
for (const srv of [server, localServer]) srv.on('upgrade', (req, sock, head) => {
  if (!req.url.startsWith('/ws')) return sock.destroy();
  wss.handleUpgrade(req, sock, head, (ws) => wss.emit('connection', ws, req));
});
const games = new Set();
const pads = new Set();
const broadcast = (set, msg) => { for (const c of set) if (c.readyState === 1) c.send(msg); };
const padStatus = () => broadcast(games, JSON.stringify({ t: 'pads', n: pads.size }));

wss.on('connection', (ws, req) => {
  const role = new URL(req.url, 'https://x').searchParams.get('role');
  const mine = role === 'pad' ? pads : games;
  mine.add(ws);
  if (role === 'pad') padStatus(); else ws.send(JSON.stringify({ t: 'pads', n: pads.size }));
  ws.on('message', (data) => {
    const msg = data.toString();
    if (msg.length > 2000) return;
    broadcast(role === 'pad' ? games : pads, msg); // pad -> game input, game -> pad HUD/haptics
  });
  ws.on('close', () => { mine.delete(ws); if (role === 'pad') padStatus(); });
});

localServer.listen(HTTP_PORT, '127.0.0.1');
setInterval(refreshNetwork, 15000); // also notice changes while the game is open
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  FARHOME is running\n');
  console.log(`  Laptop (game):   http://localhost:${HTTP_PORT}/   <- open this in Chrome`);
  console.log(`  Phone (control): ${padUrl}   <- or scan the QR code on the game screen`);
  if (ips.length > 1) console.log(`  Other addresses: ${ips.slice(1).map((i) => i.address).join(', ')}`);
  console.log(claude ? `  VEGA brain: Claude (${CLAUDE_MODEL}) — uses your API key` : '  VEGA brain: built-in (free). Set ANTHROPIC_API_KEY before starting to enable the Claude brain.');
  console.log('\n  On the phone, the browser warns about the certificate once:');
  console.log('  tap "Advanced" -> "Proceed". It is your own laptop, so this is safe.\n');
});
