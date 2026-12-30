# Horizon Mission recovery guide

## Current state

[Horizon Mission](https://swc927.github.io/station-07/) is published from the [public repository](https://github.com/swc927/station-07). The source is on `main`. The [v7.2.0 release](https://github.com/swc927/station-07/releases/tag/v7.2.0) carries the ready-to-run offline ZIP. Keep the earlier recovery points available.

| Version | Branch | Recovery point |
| --- | --- | --- |
| Public stock widgets | feature/public-quotes | v7.2.0 |
| Configurable market screens | feature/screen-pickers | v7.1.0 |
| Horizon Mission public release | main | v7.0.0 |
| Horizon Mission offline collection | feature/mission-markets | 8e15d43 |
| Horizon Launch | feature/rocket-flight | fac19c7 |
| Horizon Real Time | feature/real-time | 3f3ddab |
| Horizon Motion | feature/motion-windows | 702933c |
| Horizon and the four rooms | feature/horizon | 5cb0bb5 |
| Relay 09 and the earlier collection | feature/neon-observatory | 3b0ba84 |
| Aerie | feature/aerie-sky-garden | 9f5b634 |
| Station 07 | main | 32ead31 |

## Website and downloads

Run `npm ci` and `npm run build:web` in a clean checkout. Serve `dist/site/` from a static server that supports MP4 byte ranges, then run `node tools/test-site.mjs http://127.0.0.1:8000/` with its actual URL. The online build copies images and audio and loads only the selected video through a native media URL. The offline build still embeds assets and splits the long videos into local parts.

GitHub Pages serves the root of `gh-pages`. Publish only the reviewed contents of `dist/site/`, including `.nojekyll` and the credits. Verify the deployed revision against the branch and run `node tools/test-site.mjs` for an unauthenticated browser check. For offline releases, run `npm test`, zip the complete `dist/Horizon-Mission` directory and verify the download. The generated source ZIP on GitHub requires a build.

The site has no backend or user accounts. The default stock and crypto providers require no key. Keys for optional paid feeds belong to individual users and must never be bundled. The separate Marina Bay project is unchanged.

## Design

Horizon opens on a rebuilt version of the observatory. Raising the ceiling by 2.4 m opens the view to Hong Kong and space. The operator, two instrument desks and two overhead screens, three holographic projections, analysis and both original tracks remain available. The room picker also opens the unmodified Relay 09 environment, Station 07 and Aerie. All previous standalones remain independent.

The default **To orbit** is a 617-second NASA broadcast of GOES-U. C opens chapters that cue the complete frame in Look out. R restarts either launch. Liftoff is at 0:29, side booster separation at 2:57, touchdown around 8:38 and first orbital cutoff around 8:59. G centres the recording independently of the room projection. Open **Choose view** or press O for the 14 thumbnails and optional device file. The first group contains six silent 1× recordings. The older time-lapses, Orion visualisation and four original views remain selectable. U cycles within the group. P pauses independently of music. G hides the interior for the unobstructed view. The camera and operator return to the same position on exit. T relights the room independently of the six long recordings. It still changes the footage in the two earlier city time-lapses.

## Market displays

- Only Horizon loads `neon/markets.html`. The two targets built by `neon/displays.js` and picked by `neon/stage.js` are identified by position. `neon/markets.js` manages two independent lists of one or two tickers each. `neon/market-art.js` draws one full chart or two compact rows on the same texture used for each dialog preview. Editing one row leaves its neighbours running. The phone interface switches between left and right screens.
- `neon/public-quotes.js` embeds TradingView in a separate cross-origin frame only after Connect. The public [US widget feed](https://www.tradingview.com/widget-docs/markets/north-america/) is delayed. A single stock uses a mini chart and a split screen uses the compact single ticker. Keep the TradingView branding, links and delay labels. Prices are displayed by the provider. The app does not extract, store or proxy them.
- `neon/project-screen.js` maps the widget layer to each overhead face after rendering. The same layer moves between the room and the Markets dialog. Browsers without `moveBefore` may reload the frame when it moves. Look out and Hide screens hide the projected widgets. Disconnect, symbol changes and room exit remove the relevant frames. No external resources should load just from opening Markets.
- `tools/test-projection.mjs` compares the projected layer to Three.js points. The browser tests intercept widget requests, check custom US symbols, switching providers, visibility and disconnect. In a separate live check, confirm prices and branding visually for two full charts and a split view with crypto. Check the view while moving, on a phone-sized screen and with the dialog closed. A frame loading does not prove it received data. Blank or unavailable widgets may indicate content blockers, market coverage or a provider embed change.
- `neon/feeds.js` subscribes to Kraken USD trades or requests Twelve Data US [quotes](https://twelvedata.com/docs/market-data/quote) using a header key. Polling pauses on hidden tabs and resumes on a 60-second open or 300-second closed cadence. A single demo Apple request is always marked as a sample. Historical and provider coverage limits are in the README.
- `neon/stock-stream.js` uses the [Massive real-time endpoint](https://massive.com/docs/websocket/quickstart) for [US trades](https://massive.com/docs/websocket/stocks/trades). One socket per active key handles all matching subscriptions. Authentication uses a socket message. Repeated symbols share a subscription with separate first-trade baselines, history and disconnect controls. Only recent trades qualify. Display updates are limited to four per second per stock. A quiet or closed session may stay in Waiting. There is no delayed-feed fallback.
- Connections are opt-in. The app keeps keys in memory, reuses only an active key for the same provider and never includes it in URLs or logs. Closing the panel clears unsubmitted keys. Leaving the room or disconnecting all clears active keys, samples, timers and transports. Do not include credentials, connected captures or market data in Git. Keep access personal to each visitor.
- `npm test` covers the offline rooms, 3D targets and mobile controls. `tools/test-stream.mjs` covers socket state, throttling and rejection. `tools/test-pickers.mjs` intercepts all provider requests in Chrome to test four simultaneous rows, separate updates, removal, provider isolation and custom symbols. Run `node tools/test-online.mjs` deliberately to check changing Kraken trades, concurrent BTC and ETH streams and a Twelve Data demo Apple quote. Both browser market checks accept a URL for a served build.
- Verified public TradingView charts for Apple and Nvidia and compact quotes for Apple, Nvidia and Tesla alongside the live Kraken Bitcoin feed. Also checked Kraken ETH and the closed-market Twelve Data Apple sample. Chrome reached the Massive socket without credentials. Tests for paid real-time stock trades and open-session stock responses used fixtures. Full end-to-end checks with an entitled data key remain outstanding. Never put a key into an automated test or shared report.

## Window playback

- `neon/recordings.js` is the shared list of long clips used by the build, player and chooser. It supplies names, durations, projection settings and the cycle order. `neon/views.js` presents the chooser. Indices 0–3 are original scenes, 4–7 are the earlier clips, 8–13 are the long videos and 14 is an optional local File. The picker and playback controls are in `neon/neon.html` and `neon/main.js`. A device file stays in the active frame, with no upload or persistent storage.
- `assets/realtime/` holds six video-only H.264 excerpts. Charlotte and Manhattan are 1080p, Earth and Helene are 720p. Those four run at 24 fps. The 174-second Falcon Heavy shot runs at 1080p and 30 fps. The new broadcast is 720p at 29.97 fps. All preserve source timing. The rocket shot uses a smaller field on the dome beside the projector, with extended edges. The NASA tracking camera zooms and the plume fades at altitude. See [CREDITS.md](CREDITS.md) for the licences and links. The two city recordings have natural-looking drone motion and editorial cuts. Capture rates are unverified. Earth has a single steady horizon. Helene has several camera angles. The clips restart at their end.
- `build.mjs` packages the long media as local script parts, with their expected sizes in the entry page. This lets a local file work with WebGL without a server. Keep the entire `dist/Horizon-Mission/` folder together. The app is about 733 MiB uncompressed. Its `views/` folder holds 105 media parts, 14 thumbnails and six chapter images. `collection.html` assembles the selected film on demand. A new selection cancels pending loads. Only the last chosen built-in index and long video positions persist in parent memory until page reload.
- The older time-lapses and simulated Orion flight in `assets/motion/` still work as before. The cinema exporter retains its original six inputs. Keep complete source masters, user video selections, test profiles and rendered builds out of Git.

1. `tools/media.mjs` embeds six H.264 video-only clips. `neon/movies.js` makes Blob URLs and Three.js VideoTextures for the selected view. A new recording replaces the previous frozen frame when it has decoded. Unused clips pause, GPU textures are disposed and Blob URLs are revoked. A paused window and the soundtrack have independent controls.
2. `neon/city.js` selects between original panoramas, procedural orbit and video. The latter is projected by direction onto the distant dome. It is visible in the deck reflector and through the windows. The close exterior view hides the interior and rain. The film is a finite camera view with darkened, mirrored side extensions, not a complete 360° recording.
3. `neon/frame-track.js` uses WebCodecs in export only. FFprobe indexes the bundled regular H.264 MP4 inputs. The exporter decodes each keyframe group once and selects by presentation timestamp at 24 fps. This prevents dropped or stuck frames from real-time seeking. Keep the file format and frame rate, and verify that frames are contiguous when replacing an asset.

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
2. Run `npm test`. This rebuilds the offline folder and runs `tools/test.mjs`. Check captures in `dist/` including both times, each projection, the camera turn and room menu.
3. Test manually by playing music, selecting each desk, changing time while walking, switching rooms, then returning to Horizon. The keyboard shortcuts are in the README.
4. For the legacy v5 reel, with FFmpeg and FFprobe on PATH run `npm run film`. Check a full decode with `ffmpeg -v error -xerror -i dist/Horizon-Motion.mp4 -f null -`. The target is 2,160 frames and 90 seconds of stereo audio. Use `git archive --format=zip --prefix=Horizon-Source/ --output=Horizon-Mission-Source.zip HEAD` to package the tested source.

## Verification and limits

The test suite checks 96 routes, 1,024 camera positions and bearings with additional high and low camera angles during jumps, walk and sprint speeds, landing, film poses and a known FFT bin. Browser checks include the 14 thumbnail images and launch replay, decoded frames and pixel differences for all twelve clips, playback against wall time for the six long films, seeking, cancellation, local file choice, speed controls, pause and resume with independent music, disposal, all four rooms, 14 backgrounds, exterior inspection, source links, offline operation, eight viewport sizes, time selection, both desks, keyboard and touch movement, camera modes, playback, navigation and return to the initial room.

The six long clips were decoded end to end with FFmpeg and compared byte for byte with the reassembled local parts. The standalone film combines room capture with the uninterrupted 10:17 NASA timeline and original Night Relay score. Chrome desktop is the verified target. Touch is emulated. Physical phones and other browsers remain unverified. The original far skyline and stars are environmental imagery. Short loops can show overlap during the join, especially the near ferry. Hong Kong switches camera position between day and night. New York uses a fixed view. ISS is a recorded pass. Orion is a simulated flight based on Hubble observations. See [CREDITS.md](CREDITS.md) for licences and source links. The movie includes image attribution in its comment metadata. Keep the credits with shared previews. The airlock is decorative. Lighting is art-directed. Time selection is independent of the system clock. The film is a separate preview, and switching rooms resets movement, track position and time selection.

## Next actions

The main limitations are initial file size and GPU memory on smaller devices. Before any wider release, profile the level on physical phones, particularly reflection cost and initial shader compilation. Preserve the earlier branches. Review all staged paths and check for private data before each public release.
