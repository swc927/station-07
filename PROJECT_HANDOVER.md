# Night Shift recovery guide

## Current state

The private repository is `swc927/station-07`. Check out `feature/neon-observatory` for version 3.0.0. Run `git log -1 --oneline` for the latest revision. Keep both earlier recovery points available.

| Version | Branch | Recovery point |
| --- | --- | --- |
| Relay 09 and the collection | feature/neon-observatory | Current branch tip |
| Aerie | feature/aerie-sky-garden | 9f5b634 |
| Station 07 | main | 32ead31 |

The deliverables are local, with private source recovery only. No public deployment, operating system changes, backend, credentials or user account are needed. The separate Marina Bay project is unchanged.

## Design

Relay 09 brings the earlier studio's instrument detail and music into a free-roaming environment. It has its own armoured operator, two interactive desks, a central projection system, a glass observation deck and a rear service wall. Switching to morning fades the rain and neon, changes the skyline exposure and light sources, and alters the reflections and shadows. The same controls also relight the two earlier rooms in the collection. The original standalone versions are preserved separately.

## Architecture

- `build.mjs` bundles the three entry points with esbuild, fonts and licenses. It stores repeated media data once in a shared array. `collection.html` expands one room into a local frame at a time. Navigation accepts known room keys only from that frame. The selected room starts with a fresh renderer and its default lighting.
- `switcher.html` inserts the room menu and time controls into each header. The lighting value interpolates over 1.45 seconds. A new choice starts from the current value. Reduced-motion mode changes light immediately.
- `neon/main.js` integrates keyboard, click-to-walk, a touch stick, camera control, audio and analysis dialogs. `motion.js` uses metres, Y up, forward along negative Z and small simulation steps. A visibility graph routes the player around equipment. Keyboard or stick input cancels a route. `camera.js` lifts over obstacles and caps the camera below the ceiling. `explorer.js` articulates the operator according to actual ground travel and vertical motion.
- `neon/chamber.js` builds the glass bays, projector, layered floor, reflector and lighting. `city.js` projects the matching morning and night panoramas and animates the glass, rain and air traffic. `bays.js` builds the server wall, cooling systems and airlock. `stage.js` coordinates shadows, tone mapping, bloom, ray picking and rendering.
- `neon/instruments.js` models the two desks and attaches the display canvases. `telemetry.js` paints radar, signal and terrain. `holo.js` projects land, frequency ribbons and elevation contours. `audio.js` and `fft.js` feed a 2048-point Web Audio analyser into 128 bands. The music source is analysed before output gain.
- `src/` contains Station 07. Its updated room shader uses the dawn panorama by day and the original rainy skyline at night. Its clock follows simulated station time. `sky/` contains Aerie with the star field and lantern lighting. Both retain their own controls and cameras.
- `neon/reel.js` and `neon/film.js` animate nine camera shots, sampling the music at 24 fps. `tools/export.mjs` uses Chrome WebCodecs for video and FFmpeg to mux the score from `assets/master.flac`. The film follows the same lighting model as live play.

## Restore and test

1. Install dependencies with `npm ci` from this branch. Use desktop Chrome or set `CHROME_PATH` to the Chrome executable. The browser helper handles translated Node on Apple silicon.
2. Run `npm test`. This rebuilds the offline HTML and runs `tools/test.mjs`. Check captures in `dist/` including both times, each projection, the camera turn and room menu.
3. Test manually by playing music, selecting each desk, changing time while walking, switching rooms, then returning to Relay 09. The keyboard shortcuts are in the README.
4. With FFmpeg and FFprobe on PATH run `npm run film`. Check a full decode with `ffmpeg -v error -xerror -i dist/Relay-09.mp4 -f null -`. The target is 2,160 frames and 90 seconds of stereo audio. Use `git archive --format=zip --prefix=Relay-09/ --output=Relay-09-Source.zip HEAD` to package the tested source.

## Verification and limits

The test suite checks 96 routes, 1,024 camera positions and bearings with additional high and low camera angles during jumps, walk and sprint speeds, landing, film poses and a known FFT bin. Browser checks cover offline operation, eight viewport sizes, time selection, both desks, keyboard and touch movement, camera modes, playback, navigation and return to the initial room.

Chrome desktop is the verified target. Touch is emulated. Physical phones and other browsers remain unverified. The skyline and remote clouds are environmental imagery. The airlock is decorative. Lighting is art-directed. Time selection is independent of the system clock. The film is a separate preview, and switching rooms resets movement, track position and time selection.

## Next actions

Before any wider release, profile the level on physical phones, particularly reflection cost and initial shader compilation. Preserve the source branches and private visibility unless publication is requested.
