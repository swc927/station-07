# Aerie · Sky Garden handover

## Current state

Version 2.0.0 lives on `feature/aerie-sky-garden` in the private `swc927/station-07` repository. The original Station 07 is preserved on `main` at `32ead31`. Use `git log -1 --oneline` on the feature branch for the current Aerie revision.

The delivery is local. It includes a self-contained interactive HTML file, a preview image, a 90-second film, two audio formats and an archive of this branch. There is no hosted deployment, server, account setup or runtime API. The project has no connection to the public Marina Bay site.

## Design and behavior

The new environment is a circular glasshouse with a compass floor, ivory ceramic, brass ribs, planted beds and a violet projector. The original little explorer wears a saffron scarf and carries a seed capsule. The default camera keeps the whole character in view. First person is available for close inspection. The distant islands are a sky texture. Traversal stays inside the garden.

The music starts on a user gesture. Sound supplied the new instrumental recording. The 90-second loop blends the continuation of a 94-second take into the opening over three seconds. The lossless stereo loop is in `assets/sunward.flac`. The browser uses its MP3 counterpart. The left display simulates morphology. The right display measures the decoded music before volume control. Its visual intensity is a scaled average of band levels. It does not measure sound pressure.

## Code map

- `build.mjs` bundles the app, poster, fonts, notices, panorama and music into one HTML file.
- `sky/main.js` joins the keyboard, touch stick, pointer navigation and exhibit dialogs to a single animation loop. Manual movement cancels a queued route. Reset updates the camera matrix immediately so a click in the same frame uses the new view.
- `sky/motion.js` uses metres, Y up and local forward along negative Z. It handles substeps, collision radii, a visibility graph, jumping and nearest exhibit selection. `sky/camera.js` keeps the camera inside the pavilion and raises it near obstacles.
- `sky/explorer.js` animates joints, the scarf and the backpack. Ground distance controls the gait. `sky/garden.js`, `sky/pavilion.js` and `sky/kit.js` build the setting. `sky/stage.js` handles lighting, shadows, glow, picking and rendering.
- `sky/projection.js` animates the three models. `sky/instruments.js` paints the two display textures and enlarged readouts. `sky/audio.js` and `sky/fft.js` use a 2048-point Web Audio analyser. `sky/aerie.html` and `sky/icons.js` contain controls and artwork.
- `sky/reel.js` describes nine ten-second shots. `sky/film.js` samples the music and scene at 24 fps. `tools/export.mjs` encodes with Chrome, muxes with FFmpeg and checks duration and frame count. The film and interactive editions share the models and renderer.

## Rebuild and verify

1. Check out `feature/aerie-sky-garden`. Run `npm ci` with the lockfile and `npm test`. The latter builds and then runs `tools/test.mjs`. Supply a local Chrome executable via `CHROME_PATH` if necessary. The Apple silicon helper in `tools/browser.mjs` runs Chrome natively under a translated Node process.
2. Open `dist/Aerie.html` in Chrome. Move with WASD, run with Shift and jump with Space. Press M and click the right instrument, then Esc and Home. Click the left instrument. Exercise V, 1–3 and F. See the README for the complete control list.
3. With FFmpeg and FFprobe on PATH, run `npm run film`. Review `dist/Aerie.mp4` and verify a full decode with `ffmpeg -v error -i dist/Aerie.mp4 -f null -`.
4. Use `git archive --format=zip --prefix=Aerie/ --output=Aerie-Source.zip HEAD` for a source package. Keep renders, dependency folders and temporary captures outside Git.

## Verification and limits

- Chrome offline checks cover both screens, all three projections, live spectrum changes, manual movement, jumping, mouse orbit, camera modes, the touch pad and eight viewport sizes. The touch test uses an emulated phone, including a landscape check.
- Motion tests cover 96 paths to the instruments and plinth, 1,024 camera and position combinations, walk and sprint speeds, the jump apex, landing and all film poses. The FFT test locates a known 750 Hz bin at 48 kHz.
- The 90-second export has 2,160 frames and stereo sound. Review included sample frames across all nine shots and playback of the encoded audio.
- Desktop Chrome is the verified target. Physical mobile devices, other browsers and lower-end GPUs remain unverified. Scenery outside the rail is decorative. Movement and settings reset on reload.

## Next actions

For a wider release, check touch performance on physical phones first, then decide whether to promote this branch. Keep the original recovery point and private visibility in place until a release is requested.
