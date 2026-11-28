# FARHOME

An interstellar journey game in the browser. Real sky, real Earth, real relativity.
Your Android phone is the wireless flight controller (no app needed).

## Run
```
npm install        # first time only
npm start
```
- Laptop: open **http://localhost:8080/** in Chrome (no certificate warning).
- Phone: same Wi-Fi, scan the QR code on screen (or type the address printed in the terminal), *Advanced → Proceed*, tap **Connect**.
- If Windows Firewall asks about Node.js, allow it on **Private networks**, or the phone can't reach the laptop.

## Controls
Phone (hold sideways): tilt = steer (left turns left), left bar = thrust (top FULL, bottom STOP), hold ALIGN = auto-aim at the target, STOP, VIEW, NEXT (skip story cards), INVERT ↕ if up/down feels backwards.
Keyboard: arrows steer, W/S thrust (or 1–9, 0 = full), Space stop, hold F align, V camera, C phone panel, H hide HUD.

## Game controller (PlayStation / Xbox / USB or Bluetooth pad)
Plug it in (or pair it), open the game in Chrome and press any button: a panel shows the controls for the current mode (click a stick to see it again). Code: `public/js/gamepad.js`.
- **Flying:** left stick steer (forward = nose down), R2 speed up / L2 slow down (stays where you leave it), ○ full stop, □ hold = aim at target, △ camera.
- **Explorer extras:** ✕ warp / land / race, R1 hold = hyperdrive, L1 next target, OPTIONS free flight, SHARE hold = talk to VEGA.
- **Walking:** left stick walk, right stick look, ✕ jump, R1/R2 run, □ plant flag, ○ board ship, D-pad ↑↓ move the Sun.
- **Ring Run:** R2 gas, L2 brake, left stick steer/climb, ✕ or R1 boost, □ respawn, △ horn, OPTIONS quit; results: ✕ race again, ○ leave.
- **Museum:** sticks orbit, ✕/R1 next, L1 previous, ○ leave.
- **Twin USB Gamepad (0810:0001, PS2-style, ANALOG off)** has its own layout, because its right stick *is* buttons 1–4: left stick = steer / walk (up = nose up); right stick only ↑ faster / gas / run and ↓ slower / brake; **R2 = do it** (warp, land, board, race again); **L2 = stop / leave**; R1 = hyperdrive / jump / boost; L1 = next planet / flag / respawn; press left stick = aim at target; press right stick = camera / horn; START = free flight; SELECT hold = talk to VEGA. Button test page: http://localhost:8080/gamepad-test.html

## Story
Prologue → I Departure (Earth, tutorial rings, cruise to the real Saturn) → II The Gate (Saturn's rings, wormhole) → III Erebus (black hole, ocean world Tethys: 1 s = 4 months on Earth) → IV Slingshot (51 years pass) → V Farhome (ending adapts to how many years you lost).
Dev shortcuts: `?ch=0..3` jumps to a chapter, `?ch=2&sling=1` jumps to the slingshot.

## What's real
- **Stars:** 15,598 stars from the HYG catalog (positions, brightness, colour). Run `node tools/build-stars.mjs` to rebuild.
- **Earth, Moon, Sun:** placed at their true positions for the current date. Earth spins at its real rate, so the city lights you see are where it's night right now.
- **Relativity:** aberration and Doppler shift of starlight. Time dilation: Earth's clock runs γ times faster than yours.
- **Radio replies** arrive after the real round-trip light delay.

## Credits
Stars: HYG Database v4.1 (CC BY-SA 4.0) · Textures: Solar System Scope (CC BY 4.0), based on NASA imagery.

## Solar System Explorer (side mode)
Open **http://localhost:8080/explore.html** (or the button on the start screen).
- All 8 planets + the Moon at their real positions today (JPL orbital elements), NASA-based textures, real sizes.
- Pick a destination (1–9, click the list, or phone TARGET ▸), press **E** / phone WARP. The HUD shows real distance, light-time and how long real probes took.
- Land on the **Moon, Mars, Mercury or Venus** (E / phone LAND) at real sites, then walk: WASD + mouse (click to capture), Shift run, Space jump, V first-person, T/G move the Sun (try a Martian sunset — it's blue), E near the ship to take off.
- Real gravity per world (jump 2.1 m on the Moon, 0.9 m on Mars, 0.38 m on Venus), per-world sky, light, fog and terrain.

## Sound
Voices use the browser's built-in speech voices (Chrome on Windows has good "Google" voices). Music is a generated organ score. M = music on/off, N = voices on/off.

## VEGA (assistant + autopilot)
Talk normally (Enter to type, hold R to talk, phone 🎤 ASK VEGA). Typos and free phrasing are fine.
Orders: "bring us down on the red planet", "take me home", "show me Voyager", "plant our flag", "make it sunset", "start the ring race", "get me out of here"...
Answers, in order: live game numbers → hand-checked library → local AI brain (if switched on) → optional Claude brain → "I'm not sure".
- **AI brain (free, on by default):** VEGA's chat personality (space & NASA expert friend). Runs Qwen2.5-3B in the browser on your GPU via WebLLM (~2 GB download, cached). Size: `localStorage.setItem('farhome.brainSize','7B')` (more accurate, needs ~6 GB VRAM) or `'1.5B'` (faster).
- **Robot voice:** eSpeak (meSpeak.js, GPL) through a ring modulator + metal comb filter. Rebuild the bundle: `npx esbuild tools/mespeak-entry.cjs --bundle --format=esm --outfile=public/vendor/mespeak.js --loader:.json=json`.
- **Claude brain (optional, paid):** set `ANTHROPIC_API_KEY` before `npm start`.

## Space museum
Real NASA 3D models (NASA 3D Resources) placed where they really are: ISS & Hubble (orbiting Earth), James Webb (L2), Voyager 1 (~175 AU), Parker Solar Probe, Juno (Jupiter), Cassini memorial (Saturn), Perseverance (on Mars, walk to it), Apollo 11 Eagle (on the Moon). Pick one in the list or ask VEGA.

## Georgian flag
On any surface press F (phone: PLANT FLAG). Flags are saved per world in your browser. No air on the Moon/Mercury → Apollo-style rod; Mars → breeze; Venus → heavy droop.

## Ring Run
At Saturn press E (or "start the ring race"): fly the hover-kart through 14 gates along the golden line. Gas: hold W / phone slider · Brake: S · Steer: A D / ← → / tilt · Climb/dive: ↑ ↓ · Boost: Space / JUMP · Horn: B. Ice is solid: each hit = +1.5 s. Medals: gold < 1:20, silver < 1:45.

## Earth landing
Stepantsminda, Georgia, below Mount Kazbek.

## Free flight
Explorer starts in **Free flight** (key 0 / top of the list): no target, just fly. Hold **Shift** (phone: HYPER) for the hyperdrive — spools up to ~130× light speed and brakes by itself when you head toward a planet. Near any world press E to land (or race at Saturn). VEGA: "free flight".

## Ring Run extras
Purple boost orbs, close-call bonuses for skimming ice, split times vs your best at each gate, a ghost of your best run, wrong-way warning, respawn at last gate (Q / phone RESPAWN), results screen (Enter = race again, Esc = leave).
