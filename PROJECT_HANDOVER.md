# Horizon recovery guide

## Current state

The private repository is `swc927/station-07`. Check out `feature/horizon` for version 4.0.0. Run `git log -1 --oneline` for the latest revision. Keep all three earlier recovery points available.

| Version | Branch | Recovery point |
| --- | --- | --- |
| Horizon and the four rooms | feature/horizon | Current branch tip |
| Relay 09 and the earlier collection | feature/neon-observatory | 3b0ba84 |
| Aerie | feature/aerie-sky-garden | 9f5b634 |
| Station 07 | main | 32ead31 |

The deliverables are local, with private source recovery only. No public deployment, operating system changes, backend, credentials or user account are needed. The separate Marina Bay project is unchanged.

## Design

Horizon opens on a rebuilt version of the observatory. Raising the ceiling by 2.4 m opens the view to Hong Kong and space. The operator, two interactive screens, three holographic projections, analysis and both original tracks remain available. The room picker also opens the unmodified Relay 09 environment, Station 07 and Aerie. All previous standalones remain independent.

Use the bottom selector or U to choose Harbour, Earth orbit, Carina or Milky Way. G hides the entire interior for a window view with drag and zoom. G or Back restores the camera and operator at their prior position. The lighting and music keep running while observing. YouTube links are available through the source dialog, with offline play independent of those sites.

## Architecture

- `build.mjs` bundles the four entry points with esbuild, fonts and licenses. It stores repeated media data once in a shared array. Room scripts read the media through parent.roomAsset to avoid copying tens of megabytes into the frame markup. `collection.html` expands one room into a local frame at a time. Navigation accepts known room keys only from that frame. The selected room starts with a fresh renderer and its default lighting.
- `switcher.html` inserts the room menu and time controls into each header. The lighting value interpolates over 1.45 seconds. A new choice starts from the current value. Reduced-motion mode changes light immediately.
- `neon/main.js` integrates keyboard, click-to-walk, a touch stick, camera control, audio and analysis dialogs. `motion.js` uses metres, Y up, forward along negative Z and small simulation steps. A visibility graph routes the player around equipment. Keyboard or stick input cancels a route. `camera.js` lifts over obstacles and caps the camera below the ceiling. `explorer.js` articulates the operator according to actual ground travel and vertical motion.
- `neon/chamber.js` builds the glass bays, projector, layered floor, reflector and lighting. `city.js` projects the matching morning and night panoramas and animates the glass and water. Both views align with a quadratic fit to feature correspondences. Morning uses the Day photograph with warmer light. The far side windows use a mirrored extension. The harbour camera stops before the rear seam. `foreground.js` gives nearby office towers real perspective shifts, simulated room interiors, roof structures and beacons. `bays.js` builds the server wall, cooling systems and airlock. `stage.js` coordinates shadows, tone mapping, bloom, ray picking and rendering.
- `neon/universe.js` renders a directional sky. It intersects the viewing ray with a sphere for Earth, blends terrain with a night lights map, then adds clouds, a narrow atmospheric rim and simulated aurora. Carina is a localised field in the galactic panorama. The physical scale, locations and motion are illustrative. Small displays use smaller maps. The viewer never needs network access for these textures.
- `classic/` holds the v3 entry point, camera, room, skyline and rendering code. It imports the same unchanged operator, instruments, controls library and effects as v3. Preserve those shared modules when refreshing the other rooms.
- `neon/instruments.js` models the two desks and attaches the display canvases. `telemetry.js` paints radar, signal and terrain. `holo.js` projects land, frequency ribbons and elevation contours. `audio.js` and `fft.js` feed a 2048-point Web Audio analyser into 128 bands. The music source is analysed before output gain.
- `src/` contains Station 07. Its updated room shader uses the dawn panorama by day and the original rainy skyline at night. Its clock follows simulated station time. `sky/` contains Aerie with the star field and lantern lighting. Both retain their own controls and cameras.
- `neon/reel.js` and `neon/film.js` animate nine camera shots, sampling the music at 24 fps. `tools/export.mjs` uses Chrome WebCodecs for video and FFmpeg to mux the score from `assets/master.flac`. The film follows the same lighting model as live play.

## Restore and test

1. Install dependencies with `npm ci` from this branch. Use desktop Chrome or set `CHROME_PATH` to the Chrome executable. The browser helper handles translated Node on Apple silicon.
2. Run `npm test`. This rebuilds the offline HTML and runs `tools/test.mjs`. Check captures in `dist/` including both times, each projection, the camera turn and room menu.
3. Test manually by playing music, selecting each desk, changing time while walking, switching rooms, then returning to Horizon. The keyboard shortcuts are in the README.
4. With FFmpeg and FFprobe on PATH run `npm run film`. Check a full decode with `ffmpeg -v error -xerror -i dist/Horizon.mp4 -f null -`. The target is 2,160 frames and 90 seconds of stereo audio. Use `git archive --format=zip --prefix=Horizon/ --output=Horizon-Source.zip HEAD` to package the tested source.

## Verification and limits

The test suite checks 96 routes, 1,024 camera positions and bearings with additional high and low camera angles during jumps, walk and sprint speeds, landing, film poses and a known FFT bin. Browser checks cover all four rooms and destinations, exterior inspection, source links, offline operation, eight viewport sizes, time selection, both desks, keyboard and touch movement, camera modes, playback, navigation and return to the initial room.

Chrome desktop is the verified target. Touch is emulated. Physical phones and other browsers remain unverified. The far skyline and stars are environmental imagery. See [CREDITS.md](CREDITS.md) for licences and source links. The movie includes image attribution in its comment metadata. Keep the credits with shared previews. The airlock is decorative. Lighting is art-directed. Time selection is independent of the system clock. The film is a separate preview, and switching rooms resets movement, track position and time selection.

## Next actions

The main limitation is GPU memory on smaller devices. Before any wider release, profile the level on physical phones, particularly reflection cost and initial shader compilation. Preserve the source branches and private visibility unless publication is requested.
