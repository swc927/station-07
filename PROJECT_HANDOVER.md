# Station 07 handover

## State

Version 1.0.0 on main in the private swc927/station-07 repository. This is a standalone viewer and film, separate from the public Marina Bay project. No hosting, deployment or external messaging is configured. The recovery source includes the original sky asset, a rendered loading image, a lossless score master and a compact audio copy. Build products and local browser test files stay out of Git.

## Architecture

- `src/page.html` supplies the accessible controls and display dialogs. `src/main.js` owns camera choice, music controls, touch gestures, keyboard handling and the frame loop.
- `src/render.js` builds the HDR render chain with ACES, bloom and final grading. `src/kit.js` batches fixed mesh parts by material. `src/room.js` handles the architecture, panorama, physical window planes and rain. `src/desk.js` builds the keyboard, monitor housings, projector and planar reflection.
- `src/operator.js` builds the articulated seated android, using a millimetre subassembly inside the metre-based scene. Y is up. The operator faces negative Z. `src/cameras.js` holds the five views, collision checks and 12 timed shots.
- `src/telemetry.js` draws three canvas textures at 1,024 × 640. `src/holo.js` builds the three projections with shaders, particles and an embedded public domain land mask. `src/fft.js` processes the signal for both the live player and offline film. `src/audio.js` connects the embedded track to Web Audio after user input.
- `build.mjs` bundles the viewer with esbuild. `tools/browser.mjs` starts Chrome, using a native launch shim when Node runs under translation on Apple silicon. `src/film.js` steps the scene and offline audio graph. `tools/export.mjs` writes H.264 and uses FFmpeg for explicit 24 fps timestamps, AAC and MP4 output.

## Verification and restoration

Follow the README commands in a clean clone. Source checks cover all 2,160 camera poses, desk, chair, walls and a synthetic 750 Hz FFT bin. The offline Chrome run covered music, enlarged monitors, scan, modes, operator, walk and look input, tour, help and eight viewport layouts from 360 × 720 to 1,440 × 810. The final MP4 was decoded and inspected at 1,920 × 1,080, 24 fps and 90 seconds with matching stereo audio. PCM from the archived FLAC matches the delivered WAV.

## Limits and next work

The city is a panoramic exterior and the walls bound the walkable space. The signal spectrum uses the embedded audio. All other measurements are illustrative. Physical mobile devices and browsers beyond desktop Chrome have yet to be checked. Review performance and touch controls on target hardware before considering public distribution. For new shots, check visibility around the chair and desk and keep the soundtrack loop and the camera timeline aligned. Generate fresh output files and recheck the film timing after changes.
