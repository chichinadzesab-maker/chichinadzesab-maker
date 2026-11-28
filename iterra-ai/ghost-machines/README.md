# Ghost Machines

An interactive 3D guide to the machines humanity left on the Moon, on Mars and in deep space, for kids about 8–12.
Made for NASA Space Apps Challenge 2026: "NASA's Discarded Equipment Storytelling".

## Run it

The page loads 3D models, so it needs a small local web server (opening `index.html` directly won't work):

```
node serve.js
```

Then open http://localhost:8765. No install step is needed: three.js is in `vendor/`.

## What's inside

- **Signal Map**: the Moon and Mars globes, with beacons at the real landing coordinates, plus a deep-space map (not to scale).
- **Time machine**: drag or play from 1966 to 2026. Beacons appear when a machine lands or launches, and turn into amber "ghosts" when it goes silent.
- **3D explorer** (Eagle, Viking 1, InSight, Ingenuity, Dawn, Pioneer 10): tap a numbered pin or the model itself. Echo, the guide, explains the part in simple words and reads it aloud.
- **InSight deploy**: watch the arm put the seismometer, shield and mole on the ground.
- **Diary**: each machine tells its own story in first person (why it was sent, what it did, its last day, where it is now), read in a "robot voice".
- **Real photos**: NASA photos, including each machine's "last signal" image.
- **Story cards** for Surveyor 3, the Apollo 15 Moon buggy, Sojourner, Opportunity, Kepler and Voyager 1.
- **Explorer log**: visited machines and badges for finding every part (saved in the browser).

## Sources

Facts: NASA mission pages and the NSSDCA catalog (linked in the app, on each machine).
3D models: NASA 3D Resources. Photos: NASA Image and Video Library.
Moon and Mars maps: Solar System Scope (CC BY 4.0).

## Files

- `js/data.js`: all machines, parts, diary text and sources. Edit text here.
- `js/worlds.js`: the Signal Map and time machine.
- `js/viewer.js`: the 3D viewer, pins and InSight deploy.
- `js/guide.js`: Echo, the speech bubble and the voice.
