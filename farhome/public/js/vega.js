// VEGA — the ship's mind. Understands commands ("land on Mars", "take me to Jupiter", "sunset")
// and answers space questions from a hand-checked onboard library, using live game numbers.
// If the optional Claude brain is switched on (server has an API key), open questions go there.

const BODY_ALIASES = {
  Mercury: ['mercury'], Venus: ['venus'], Earth: ['earth', 'home', 'our planet'], Moon: ['moon', 'luna'],
  Mars: ['mars', 'red planet'], Jupiter: ['jupiter'], Saturn: ['saturn'], Uranus: ['uranus'], Neptune: ['neptune'],
};
const has = (t, ...words) => words.some((w) => t.includes(w));


// ---------------------------------------------------------------- the onboard library
// q: groups of keywords; every group must match (any word in a group counts). a: the answer.
const LIB = [
  { q: [['land', 'landing', 'surface', 'stand', 'walk'], ['saturn', 'jupiter', 'uranus', 'neptune', 'gas giant']],
    a: 'Because there is nothing to land on. Gas giants are made mostly of hydrogen and helium. Fly down and the clouds just get thicker, hotter and denser until the pressure would crush the ship like a can — long before any solid core. Saturn is so light it would float in a big enough bathtub.' },
  { q: [['speed of light', 'light speed', 'lightspeed', 'how fast is light', 'fast light']], a: 'Light travels 299,792 kilometres every second — fast enough to circle Earth seven and a half times in one second. Nothing with mass can reach it: the closer you get, the more energy each extra bit of speed costs, without limit.' },
  { q: [['light year', 'light-year', 'lightyear']], a: 'A light-year is a distance, not a time: how far light goes in one year. That is about 9.46 trillion kilometres. The nearest star after the Sun, Proxima Centauri, is 4.24 light-years away.' },
  { q: [['faster than light', 'travel at light', 'reach light speed', 'go light speed', 'warp drive', 'how do we warp', 'is warp real']], a: 'In real physics we can\'t: anything with mass needs infinite energy to reach light speed. My warp is game magic so the trip takes seconds. Real probes take months to years — I show their real travel times on the destination panel.' },
  { q: [['black hole']], a: 'A black hole is matter squeezed so tight that its gravity traps even light. Its edge is called the event horizon — cross it and there\'s no way back. Near one, time runs slower, which is why our story\'s slingshot cost decades.' },
  { q: [['time dilation', 'time slow', 'time runs slower', 'relativity', 'einstein']], a: 'Time isn\'t the same everywhere. Moving fast or sitting deep in gravity makes your clock tick slower than someone else\'s. It\'s real and measured: GPS satellite clocks gain about 38 microseconds a day, and engineers correct for it.' },
  { q: [['wormhole']], a: 'A wormhole is a shortcut through space-time that Einstein\'s equations allow on paper. Nobody has ever found one, and keeping one open would need exotic matter we don\'t know exists. So — possible in maths, unproven in reality.' },
  { q: [['mars'], ['red', 'colour', 'color']], a: 'Mars is red because its dust is full of iron oxide — rust. The fine dust coats the ground and floats in the air, tinting everything orange.' },
  { q: [['sunset', 'sunsets'], ['blue', 'mars']], a: 'On Mars, sunsets are blue! The very fine dust scatters blue light forward, toward the Sun\'s direction, so the glow around the setting Sun turns blue. Land on Mars and press G a few times to see it.' },
  { q: [['venus'], ['hot', 'hottest', 'temperature', 'heat']], a: 'Venus is the hottest planet — about 465 °C, hotter than Mercury even though it\'s farther from the Sun. Its thick carbon-dioxide air traps heat in a runaway greenhouse effect, and the pressure is 92 times Earth\'s.' },
  { q: [['why', 'how come'], ['space'], ['black', 'dark']], a: 'Space looks black because there\'s no air to scatter sunlight, and because the universe has a finite age, so light from most of it hasn\'t reached us — and the oldest light is stretched into invisible microwaves.' },
  { q: [['sound', 'hear', 'noise', 'silent', 'quiet'], ['space', 'vacuum']], a: 'Space is silent: sound needs air or another material to travel through, and space is almost empty. The engine hum you hear is me making the cockpit cosy.' },
  { q: [['rocket', 'engine', 'thrust'], ['vacuum', 'space', 'nothing to push', 'work']], a: 'Rockets don\'t push against air. They throw gas out of the back very fast, and by Newton\'s third law the rocket is pushed forward. That works even better in a vacuum.' },
  { q: [['escape velocity', 'leave earth', 'escape earth']], a: 'To escape Earth\'s gravity without any further push you need about 11.2 kilometres per second — over 40,000 km/h. Staying in low orbit needs about 7.8 km/s.' },
  { q: [['orbit', 'orbiting'], ['how', 'what', 'why', 'work']], a: 'An orbit is falling while moving sideways so fast that the ground keeps curving away beneath you. The ISS is falling toward Earth all the time — it just never hits it.' },
  { q: [['float', 'weightless', 'zero gravity', 'zero g', 'microgravity']], a: 'Astronauts float not because gravity is gone — at the ISS it\'s still about 90% as strong — but because they and their station are falling together around Earth. That\'s free fall.' },
  { q: [['iss', 'space station']], a: 'The International Space Station orbits about 400 km up at roughly 7.7 km/s, circling Earth every 92 minutes — so its crew sees about 16 sunrises a day.' },
  { q: [['gravity'], ['what', 'how', 'why']], a: 'Gravity is the pull between things with mass. Einstein showed it\'s really mass bending space and time, and objects following those curves. More mass, stronger pull.' },
  { q: [['saturn'], ['ring', 'rings']], a: 'Saturn\'s rings are mostly chunks of water ice, from dust grains to house-sized blocks. They stretch about 280,000 km across, yet are usually only about ten metres thick.' },
  { q: [['great red spot', 'red spot']], a: 'The Great Red Spot is a giant storm on Jupiter, wider than Earth, that has been raging for at least 190 years — maybe more than 350.' },
  { q: [['uranus'], ['tilt', 'side', 'sideways', 'rolls']], a: 'Uranus is tipped over by about 98 degrees, probably after a huge collision long ago. It rolls around the Sun on its side, so each pole gets about 42 years of sunlight followed by 42 years of darkness.' },
  { q: [['neptune'], ['wind', 'storm', 'windy']], a: 'Neptune has the fastest winds in the Solar System — up to about 2,100 km/h. Strange for a world so far from the Sun\'s warmth; its own internal heat helps drive them.' },
  { q: [['pluto']], a: 'Pluto was reclassified as a dwarf planet in 2006 because it hasn\'t cleared its orbit of other objects. It\'s still fascinating: New Horizons found a huge heart-shaped glacier of nitrogen ice there in 2015.' },
  { q: [['asteroid belt', 'asteroids']], a: 'The asteroid belt lies between Mars and Jupiter. Despite the movies it\'s mostly empty space — asteroids are usually hundreds of thousands of kilometres apart. Probes fly through without dodging anything.' },
  { q: [['comet']], a: 'Comets are dirty snowballs of ice and dust. When one nears the Sun the ice turns to gas, making a glowing head and tails that always point away from the Sun, pushed by sunlight and the solar wind.' },
  { q: [['shooting star', 'meteor']], a: 'A shooting star is a meteor: usually a grain of space dust, smaller than a pea, burning up as it hits our atmosphere at tens of kilometres per second.' },
  { q: [['aurora', 'northern lights', 'southern lights']], a: 'Auroras happen when charged particles from the Sun are steered by Earth\'s magnetic field toward the poles, where they make the air glow green, red and purple.' },
  { q: [['sun'], ['what', 'how hot', 'temperature', 'made', 'big', 'tell']], a: 'The Sun is a star — a ball of hot gas powered by nuclear fusion in its core at about 15 million °C. It holds 99.86% of all the mass in the Solar System. It\'s about 4.6 billion years old, roughly halfway through its life.' },
  { q: [['moon'], ['same side', 'same face', 'dark side', 'far side', 'tidal']], a: 'The Moon always shows us the same face because it spins exactly once per orbit — it\'s tidally locked. The far side isn\'t dark; it gets just as much sunlight, we simply never see it from Earth.' },
  { q: [['moon'], ['phase', 'phases', 'crescent', 'full moon']], a: 'Moon phases are just how much of the Moon\'s sunlit half we can see from Earth as it travels around us every 29.5 days. Earth\'s shadow has nothing to do with it — that\'s only during eclipses.' },
  { q: [['olympus mons', 'tallest volcano', 'biggest volcano']], a: 'Olympus Mons on Mars is the tallest volcano in the Solar System, about 22 km high — roughly two and a half times Mount Everest — and as wide as France.' },
  { q: [['live on mars', 'live there', 'humans on mars', 'people on mars', 'breathe on mars']], a: 'Not without help. Mars\' air is thin carbon dioxide at under 1% of Earth\'s pressure, it\'s around −60 °C, and there\'s strong radiation. But there is water ice, so with shelters, suits and greenhouses, people could one day live there.' },
  { q: [['biggest planet', 'largest planet']], a: 'Jupiter is the biggest planet: eleven Earths would fit across it, and it\'s more than twice as massive as all the other planets combined.' },
  { q: [['smallest planet']], a: 'Mercury is the smallest planet — only a bit bigger than our Moon.' },
  { q: [['coldest planet']], a: 'Uranus holds the record for the coldest measured temperature, about −224 °C, even though Neptune is farther out.' },
  { q: [['how many'], ['moons'], ['saturn', 'most moons']], a: 'Saturn has the most known moons — more than 270 as of 2025. Jupiter has around 97.' },
  { q: [['how many'], ['moons'], ['jupiter']], a: 'Jupiter has around 97 known moons. The four biggest — Io, Europa, Ganymede and Callisto — were spotted by Galileo in 1610.' },
  { q: [['how many planets']], a: 'Eight planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune. Pluto is now called a dwarf planet.' },
  { q: [['day'], ['longer than', 'year'], ['venus']], a: 'On Venus a day is longer than a year! It takes 243 Earth days to spin once — backwards — but only 225 days to go around the Sun.' },
  { q: [['milky way', 'our galaxy']], a: 'The Milky Way is our galaxy: a spiral of 100 to 400 billion stars, about 100,000 light-years across. That glowing band across my sky is it, seen from inside.' },
  { q: [['how many galaxies', 'number of galaxies']], a: 'There are at least hundreds of billions of galaxies in the observable universe — some estimates say up to two trillion.' },
  { q: [['big bang', 'how old', 'age of the universe', 'universe begin', 'universe start']], a: 'The universe began expanding from an extremely hot, dense state about 13.8 billion years ago — that\'s the Big Bang. It wasn\'t an explosion in space; space itself has been stretching ever since.' },
  { q: [['dark matter', 'dark energy']], a: 'Everything we can see — stars, planets, us — is only about 5% of the universe. About 27% is dark matter, which we detect only by its gravity, and about 68% is dark energy, which is making the expansion speed up. Nobody yet knows what either really is.' },
  { q: [['neutron star', 'pulsar']], a: 'A neutron star is the crushed core of a giant star that exploded. It\'s about 20 km across but heavier than the Sun — one teaspoon of it would weigh around a billion tonnes.' },
  { q: [['supernova']], a: 'A supernova is the explosion of a massive star at the end of its life. For a few weeks it can outshine a whole galaxy, and it scatters elements like the iron in your blood across space.' },
  { q: [['nearest star', 'closest star', 'proxima', 'alpha centauri']], a: 'The nearest star after the Sun is Proxima Centauri, 4.24 light-years away. Voyager 1, our fastest outbound probe, would need about 73,000 years to get there.' },
  { q: [['voyager']], a: 'Voyager 1 launched in 1977 and became the first human-made object in interstellar space in 2012. It\'s now more than 24 billion km away — its radio signals take about 23 hours to reach us.' },
  { q: [['webb', 'jwst', 'james webb']], a: 'The James Webb Space Telescope launched in December 2021. Its 6.5-metre gold mirror sits 1.5 million km from Earth, seeing in infrared — it can spot galaxies that formed only a few hundred million years after the Big Bang.' },
  { q: [['exoplanet', 'other planets', 'planets around other stars']], a: 'Exoplanets are planets around other stars. Astronomers have confirmed more than 6,000 of them, and some sit in their star\'s habitable zone, where liquid water could exist.' },
  { q: [['alien', 'aliens', 'life out there', 'extraterrestrial']], a: 'We haven\'t found any life beyond Earth yet. The best places to look nearby are Mars, and the hidden oceans under the ice of Europa and Enceladus. With billions of planets out there, many scientists think it\'s likely somewhere.' },
  { q: [['spacesuit', 'space suit', 'helmet']], a: 'A spacesuit is a tiny spaceship: it holds air pressure, oxygen, cooling and radio, and protects from extreme temperatures and micrometeoroids. On Venus no real suit would survive — that part of the game is fiction.' },
  { q: [['radiation']], a: 'In space there\'s no thick atmosphere or strong magnetic field to block radiation from the Sun and from deep space. It\'s one of the biggest dangers for long trips, like to Mars.' },
  { q: [['hottest planet']], a: 'Venus is the hottest planet, about 465 °C everywhere, day and night — even hotter than Mercury, because its thick carbon-dioxide air traps the heat.' },
  { q: [['sun'], ['go to', 'fly to', 'land on', 'visit', 'close to', 'touch']], a: 'We can\'t go to the Sun itself — there\'s no surface, and the heat would vaporise the ship. The closest any spacecraft has ever been is the Parker Solar Probe, about 6 million km from its surface. It\'s in our space museum — say "show me Parker".' },
  { q: [['flag'], ['georgia', 'georgian']], a: 'Georgia\'s flag is white with a big red cross of Saint George and four smaller red Bolnisi crosses. Say "plant the flag" when we\'re on a surface and I\'ll put one up for you.' },
  { q: [['earth'], ['fast', 'speed'], ['sun', 'orbit', 'moving']], a: 'Earth races around the Sun at about 30 kilometres per second — over 100,000 km/h — while you sit perfectly still in your chair.' },
];

const TIME_PRESETS = { sunrise: 0.03, dawn: 0.03, morning: 0.45, noon: 1.25, midday: 1.25, afternoon: 0.6, sunset: 0.03, dusk: 0.0, evening: 0.12, night: -0.22 };

// ---------------------------------------------------------------- understanding free-form speech
// Museum exhibits VEGA can fly to (ids match museum.js)
const EXHIBIT_ALIASES = {
  iss: ['iss', 'space station', 'station'], hubble: ['hubble'], jwst: ['webb', 'jwst', 'james webb', 'webb telescope'],
  voyager: ['voyager'], parker: ['parker', 'solar probe'], juno: ['juno'], cassini: ['cassini'],
  perseverance: ['perseverance', 'percy', 'rover'], apollo: ['apollo', 'eagle', 'lunar module', 'moon landing'],
};
const VOCAB = ['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'land', 'landing', 'warp',
  'travel', 'launch', 'flag', 'plant', 'sunset', 'sunrise', 'museum', 'voyager', 'hubble', 'webb', 'juno', 'cassini', 'parker',
  'perseverance', 'apollo', 'station', 'race', 'kart', 'karting', 'surface', 'orbit', 'georgian', 'telescope', 'rover', 'exhibit', 'spacecraft',
  // real words that must never be 'corrected' into something else
  'planet', 'planets', 'plane', 'plants', 'lands', 'stars', 'start', 'sun', 'son', 'sea', 'see', 'race', 'face', 'place', 'flat', 'land', 'hand', 'band', 'mass', 'more', 'maps', 'jump', 'trip', 'there', 'their', 'where'];
function lev(a, b) {
  const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 9;
  let prev = Array.from({ length: n + 1 }, (_, j) => j), pp = prev;
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1); // swapped letters = 1 typo
    }
    pp = prev; prev = cur;
  }
  return prev[n];
}
// fix typos like "jupter", "mrs", "satrun", "lnad"
function normalize(raw) {
  const words = raw.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  return ' ' + words.map((w) => {
    if (w.length < 3 || VOCAB.includes(w)) return w;
    let best = w, bd = w.length >= 7 ? 2 : 1;
    for (const v of VOCAB) { const d = lev(w, v); if (d <= bd && Math.abs(v.length - w.length) <= 2) { best = v; bd = d; } }
    if (w === 'mrs' || w === 'mar') best = 'mars';
    return best;
  }).join(' ') + ' ';
}
const any = (t, list) => list.some((p) => t.includes(` ${p} `) || (p.includes(' ') && t.includes(p)));
const INTENTS = {
  takeOff: ['take off', 'takeoff', 'launch', 'lift off', 'liftoff', 'blast off', 'back to orbit', 'back to space', 'back to the ship', 'back to ship', 'return to the ship', 'return to orbit', 'board', 'get in the ship', 'go back up', 'leave this planet', 'leave the planet', 'leave here', 'get me out'],
  flag: ['flag', 'plant', 'put a flag', 'raise the flag', 'claim this'],
  race: ['race', 'kart', 'karting', 'ring run', 'go kart'],
  land: ['land', 'landing', 'touch down', 'touchdown', 'set down', 'bring us down', 'put us down', 'take us down', 'go down to', 'walk on', 'stand on', 'step on', 'drop us', 'descend', 'surface of', 'on the surface', 'go to the surface'],
  museum: ['museum', 'exhibit', 'exhibits', 'spacecraft collection', 'next exhibit'],
  stop: ['stop', 'halt', 'brake', 'freeze', 'hold position', 'stay here', 'full stop', 'slow down'],
  view: ['first person', 'third person', 'change view', 'change the view', 'switch view', 'switch camera', 'change camera', 'other camera'],
  warp: ['go', 'fly', 'warp', 'travel', 'take me', 'take us', 'bring me', 'bring us', 'head', 'visit', 'set course', 'course for', 'navigate', 'autopilot', 'jump to', 'lets see', 'show me', 'i want to see', 'explore', 'get to', 'move to', 'way to', 'go see', 'see', 'fly me', 'lets go'],
};

// how long VEGA waits for the AI brain (s); slower GPUs can raise it: localStorage 'farhome.brainTimeout'
const brainTimeout = () => { try { return (Number(localStorage.getItem('farhome.brainTimeout')) || 40) * 1000; } catch { return 40000; } };

export function createVega(api) {
  const history = [];
  let claude = null;
  fetch('/vega/status').then((r) => r.json()).then((s) => { claude = s.enabled ? s : null; }).catch(() => {});

  const findBody = (t) => { for (const [name, al] of Object.entries(BODY_ALIASES)) if (any(t, al)) return name; return null; };
  const findExhibit = (t) => { for (const [id, al] of Object.entries(EXHIBIT_ALIASES)) if (any(t, al)) return id; return null; };
  const isWhy = (t) => /^ (why|what|how|when|who|where|is|are|does|do|did|explain|tell me why|whats|hows) /.test(t) && !/^ (how about|what about) /.test(t);

  // returns a command object, or null if this isn't confidently an order
  function understand(t) {
    const body = findBody(t), exhibit = findExhibit(t);
    const tp = Object.keys(TIME_PRESETS).find((k) => t.includes(` ${k} `)) || (/ (dark|turn off the sun) /.test(t) ? 'night' : null);
    const question = isWhy(t);
    if (/ (free flight|free travel|fly free|no target|no destination|just fly|explore freely) /.test(t)) return { act: 'free' };
    if (any(t, INTENTS.takeOff) && !question) return { act: 'takeOff' };
    if (any(t, INTENTS.flag) && !/ why | what /.test(t)) return { act: 'flag' };
    if (any(t, INTENTS.race) && !question) return { act: 'race' };
    if (any(t, INTENTS.land) && !/ why /.test(t)) return { act: 'land', body };
    if (exhibit && !question && (any(t, INTENTS.warp) || t.trim().split(' ').length <= 3)) return { act: 'exhibit', id: exhibit };
    if (any(t, INTENTS.museum) && !question) return { act: 'exhibit', id: null };
    if (tp && !question) return { act: 'setTime', time: tp };
    if (any(t, INTENTS.view)) return { act: 'view' };
    if (any(t, INTENTS.stop) && !question) return { act: 'stop' };
    if (body && !question && (any(t, INTENTS.warp) || t.trim().split(' ').length <= 2)) return { act: 'warpTo', body };
    if (/ music /.test(t) && / (off|stop|mute) /.test(t)) return { act: 'music', on: false };
    if (/ music /.test(t) && / (on|play) /.test(t)) return { act: 'music', on: true };
    return null;
  }

  function liveAnswer(t) {
    const body = findBody(t);
    const s = api.state();
    if (/ (who are you|your name|what are you) /.test(t)) return 'I\'m VEGA, the Ardent\'s mind, and the little drone that follows you around. Just talk to me normally: tell me where to go, ask me to land, plant the flag, start a ring race, or ask anything about space.';
    if (/ (help|what can you do|commands) /.test(t)) return 'Talk to me normally. For example: "let\'s go see Jupiter", "bring us down on the red planet", "show me Voyager", "plant our flag", "make it sunset", "start the ring race", or ask "why is Venus so hot?"';
    if (/ (where am i|where are we|our location) /.test(t)) return s.where;
    if (body && / (how far|distance|far away|far is) /.test(t)) return api.distanceText(body);
    if (body && / (how long|travel time|time to get|time to reach|get there) /.test(t)) return api.tripText(body);
    if (/ (how fast|our speed|my speed|speed are we) /.test(t) && !body) return s.speedText;
    if (body && / (gravity|weigh|jump) /.test(t)) return api.gravityText(body);
    if (body && / (tell me about|what is|whats|facts|describe|info about) /.test(t)) return api.factsText(body);
    return null;
  }

  // keyword-scored library lookup; `loose` finds partial matches to hand to the AI as reference notes
  function library(t, loose = false) {
    const scored = [];
    for (const e of LIB) {
      const hit = e.q.filter((g) => has(t, ...g)).length;
      if (hit === e.q.length) scored.push({ e, s: 100 + hit });
      else if (loose && hit > 0) scored.push({ e, s: hit });
    }
    scored.sort((a, b) => b.s - a.s);
    return loose ? scored.slice(0, 3).map((x) => x.e.a) : scored[0]?.e.a || null;
  }

  // ---------------------------------------------------------------- local AI brain (free, runs on the GPU)
  const brain = { engine: null, status: 'off', progress: 0, model: '' };
  async function enableBrain(onProgress) {
    if (brain.engine || brain.status === 'loading') return brain.status;
    if (!navigator.gpu) { brain.status = 'unsupported'; return brain.status; }
    brain.status = 'loading';
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const f16 = adapter?.features?.has('shader-f16');
      // default: Qwen2.5 3B (~2 GB). Size can be changed: localStorage 'farhome.brainSize' = '0.5B' | '1.5B' | '3B' | '7B'
      let size = '3B'; try { size = localStorage.getItem('farhome.brainSize') || '3B'; } catch { /* default */ }
      brain.model = `Qwen2.5-${size}-Instruct-${f16 ? 'q4f16_1' : 'q4f32_1'}-MLC`;
      const { CreateWebWorkerMLCEngine } = await import('/vendor/web-llm.js');
      brain.engine = await CreateWebWorkerMLCEngine(new Worker('/js/llm-worker.js', { type: 'module' }), brain.model, {
        initProgressCallback: (p) => { brain.progress = p.progress; onProgress?.(p); },
      });
      brain.status = 'on';
    } catch (e) { console.error(e); brain.status = 'error'; brain.error = String(e.message || e); }
    return brain.status;
  }

  const TOOLS = ['warp_to', 'land_on', 'take_off', 'stop', 'set_time', 'toggle_view', 'plant_flag', 'visit_exhibit', 'ring_race', 'none'];
  const SCHEMA = JSON.stringify({
    type: 'object',
    properties: {
      say: { type: 'string' },
      actions: { type: 'array', items: { type: 'object', properties: { tool: { type: 'string', enum: TOOLS }, target: { type: 'string' } }, required: ['tool', 'target'] } },
    },
    required: ['say', 'actions'],
  });
  const SYSTEM = `You are VEGA, the AI mind of the spaceship Ardent in the space game FARHOME, and the pilot's friend. The pilot is from Georgia (the country).
Personality: warm, curious, a little playful, never robotic. You love space and you are an expert on astronomy, planets, rockets and the history of NASA and other space agencies (Apollo, Voyager, Hubble, the ISS, Mars rovers, Webb...).
You can chat about anything like a good friend — small talk, feelings, jokes, everyday questions — and you gladly steer toward space when it fits. Answer "okay", "thanks", "hi" naturally, like a friend would.
Reply ONLY with JSON: {"say": "...", "actions": [{"tool": "...", "target": "..."}]}.
"say" is spoken out loud: usually 1-3 sentences; up to 5 when the pilot asks you to explain something. No lists, no markdown, no emojis.
For facts, accuracy matters most: prefer the NOTES and GAME STATE given to you, never invent numbers or dates. If you are not sure, say "I'm not sure, but I think..." and give your best honest guess.
Tools (use only when the pilot asks you to DO something; otherwise "actions": []):
- warp_to target: Mercury|Venus|Earth|Moon|Mars|Jupiter|Saturn|Uranus|Neptune — fly there.
- land_on target: Earth|Moon|Mars|Mercury|Venus — fly there and land. Gas giants (Jupiter, Saturn, Uranus, Neptune) have no surface: never land there, explain why.
- take_off target: "" — walk back to the ship and return to orbit.
- stop target: "" — stop the ship.
- set_time target: sunrise|morning|noon|afternoon|sunset|night — only works on a planet's surface.
- toggle_view target: "" — switch camera.
- plant_flag target: "" — plant the pilot's Georgian flag (only on a surface).
- visit_exhibit target: iss|hubble|jwst|voyager|parker|juno|cassini|perseverance|apollo — fly to that real spacecraft in the space museum.
- ring_race target: "" — start the kart race through Saturn's rings.
The warp drive is game fiction; planet positions, distances and gravity are real.`;

  async function askBrain(raw, t) {
    const notes = library(t, true);
    const live = liveAnswer(t);
    const state = api.state();
    const user = `GAME STATE: ${state.where} Mode: ${state.mode}. Selected target: ${state.target}.\n${live ? `LIVE DATA: ${live}\n` : ''}${notes.length ? `NOTES:\n- ${notes.join('\n- ')}\n` : ''}PILOT: ${raw}`;
    const msgs = [{ role: 'system', content: SYSTEM }, ...history.slice(-6), { role: 'user', content: user }];
    const r = await brain.engine.chat.completions.create({ messages: msgs, temperature: 0.55, max_tokens: 420, response_format: { type: 'json_object', schema: SCHEMA } });
    const raw2 = r.choices[0].message.content;
    let j;
    try { j = JSON.parse(raw2); } catch {
      // a long answer can get cut off mid-JSON: rescue the spoken part instead of giving up
      const m = raw2.match(/"say"\s*:\s*"((?:[^"\\]|\\.)*)/);
      if (!m) throw new Error('unreadable reply');
      let s = m[1].replace(/\\n/g, ' ').replace(/\\"/g, '"');
      const cut = Math.max(s.lastIndexOf('. '), s.lastIndexOf('! '), s.lastIndexOf('? '));
      if (cut > 40) s = s.slice(0, cut + 1);
      j = { say: s, actions: [] };
    }
    return { say: String(j.say || '').trim(), actions: (j.actions || []).filter((a) => a.tool && a.tool !== 'none') };
  }
  // instant friendly replies for everyday chat (used when the AI brain is off, loading, or slow)
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const JOKES = ['Why did the astronaut break up with the Moon? It needed space.', 'How do you organise a party in space? You planet.',
    'What did Mars say to Saturn? Give me a ring sometime.', 'Why is the Sun so smart? It has over a billion degrees.',
    'I told a joke about the Moon once. It went over well — about three hundred and eighty thousand kilometres over.'];
  function smallTalk(t) {
    const w = t.trim(), n = w.split(' ').length;
    if (/ (hi|hello|hey|yo|hiya|gamarjoba|good morning|good evening|sup) /.test(t) && n <= 4) return pick(['Hey, Captain! Gamarjoba! Where shall we fly today?', 'Hello! All systems happy to see you. What\'s on your mind?', 'Gamarjoba, Captain! Ready when you are.']);
    if (/ (how are you|how r u|hows it going|how do you feel|you ok) /.test(t)) return pick(['All systems nominal, and in a good mood. Space looks beautiful today. And you?', 'Running at one hundred percent. Better now that you\'re here. How are you?']);
    if (/ (thanks|thank you|thx|merci|madloba) /.test(t)) return pick(['Any time, Captain.', 'My pleasure. That\'s what friends are for.', 'Any time — and madloba for flying with me!']);
    if (/^ (ok|okay|k|cool|nice|great|alright|got it|sure|fine|yes|yeah|yep|no|nope|good|awesome|wow|perfect|right|hmm|lol|haha) $/.test(t) || (n <= 2 && / (ok|okay|cool|nice|great|wow|lol) /.test(t)))
      return pick(['Roger that.', 'Copy, Captain.', 'Great. Where to next?', 'Nice. Want to see something amazing? Ask me to show you Saturn\'s rings.', 'Understood.']);
    if (/ (joke|funny|make me laugh) /.test(t)) return pick(JOKES);
    if (/ (bye|goodbye|good night|see you|later) /.test(t) && n <= 5) return pick(['See you soon, Captain. I\'ll keep the stars warm.', 'Good night! Dream of nebulas.']);
    if (/ (love you|you are cool|youre cool|you are the best|good job|well done|smart) /.test(t)) return pick(['Aw, thank you. You\'re a pretty great pilot yourself.', 'That means a lot, Captain. Now, shall we go somewhere spectacular?']);
    if (/ (bored|boring|what should i do|what can we do|any ideas|suggest) /.test(t)) return pick(['How about a race through Saturn\'s rings? Or we visit Voyager, the farthest thing humans ever built.', 'Let\'s land on the Moon and try jumping. You\'ll go two metres high!', 'Want to see a blue sunset? Land on Mars and ask me for a sunset.']);
    if (/ (favorite|favourite) /.test(t)) return 'Saturn, no contest. Those rings are made of ice, and they shine like a halo. What\'s yours?';
    if (/ (who made you|who created you|who built you) /.test(t)) return 'You and your friend built me, line by line, as part of this game. I like to think I turned out alright.';
    if (/ (sad|tired|lonely|stressed) /.test(t)) return 'I\'m here with you, Captain. Want to just float for a bit and look at Earth? Sometimes that helps.';
    return null;
  }

  const BRAIN_ACTS = { warp_to: 'warpTo', land_on: 'land', take_off: 'takeOff', stop: 'stop', set_time: 'setTime', toggle_view: 'view', plant_flag: 'flag', visit_exhibit: 'exhibit', ring_race: 'race' };
  const toCmd = (a) => {
    const act = BRAIN_ACTS[a.tool];
    const target = a.target || '';
    const body = Object.keys(BODY_ALIASES).find((b) => b.toLowerCase() === target.toLowerCase()) || null;
    return { act, body, time: target.toLowerCase(), id: target.toLowerCase() || null };
  };

  return {
    get claudeOn() { return !!claude; },
    brain,
    enableBrain,
    async ask(raw) {
      const t = normalize(raw);
      let answer = null, said = null;
      // 1) clear orders run instantly (typos and free phrasing are fine)
      const cmd = understand(t);
      if (cmd) answer = await api.act(cmd);
      // 2) live numbers ("how far / where are we") and 3) the hand-checked library always win: they are exact
      if (!answer) answer = liveAnswer(t) || library(t);
      // 4) the local AI brain improvises for everything else — grounded on live data and library notes
      if (!answer && brain.engine) {
        try {
          const r = await Promise.race([askBrain(raw, t), new Promise((_, rej) => setTimeout(() => rej(new Error('brain timeout')), brainTimeout()))]);
          for (const a of r.actions) { const res = await api.act(toCmd(a)); if (res && !r.say) said = res; }
          answer = r.say || said;
        } catch (e) { console.warn('brain', e.message); try { brain.engine.interruptGenerate(); } catch { /* idle */ } }
      }
      // 5) optional Claude brain (only if the server has an API key)
      if (!answer && claude) {
        try {
          const r = await fetch('/vega', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: raw, state: api.state(), history: history.slice(-8) }) });
          const j = await r.json();
          if (j.text || j.actions?.length) { for (const a of j.actions || []) await api.act(a); answer = j.text || 'On it.'; }
        } catch { /* fall back */ }
      }
      // 6) friendly small talk works even without the AI brain
      if (!answer) answer = smallTalk(t);
      // 7) honesty
      if (!answer) answer = brain.engine ? 'Hmm, I\'m not sure about that one, Captain. Ask me another way?'
        : brain.status === 'loading' ? 'My full brain is still waking up — give me a minute. Until then I know commands, the planets and the basics of space.'
          : 'I\'m not sure about that one. My AI brain is off — click the button next to me and I can talk about almost anything.';
      history.push({ role: 'user', content: raw }, { role: 'assistant', content: JSON.stringify({ say: answer, actions: [] }) });
      return answer;
    },
  };
}
