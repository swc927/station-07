# Station 07 · Night Relay

![Studio camera, showing the operator, three active monitors and a holographic globe](assets/poster.jpg)

A fictional night shift inside a glass-walled signal studio. The room, desk, chair, headset, operator, keyboard, displays and projections render in 3D. A panoramic skyline wraps the windows. Rain and the depth of field vary with the camera.

## Open the room

1. Open `Station-07.html` in Chrome with hardware acceleration. The standalone file embeds the code, type, skyline and audio. It runs offline with WebGL 2.
2. Press **Space** or use the red play button for the original instrumental **Night Relay**. Click **Signal** in the console to read the audio spectrum. The strongest non-DC frequency is shown in Hz while the score plays.
3. Select the globe to cycle through **Orbital**, **Spectrum** and **Topography**. Choose **Scan** for a coordinated 3.75-second sweep. Select a screen or the operator for a closer look.
4. Use **C** for a 90-second camera tour synced to the score. The film button starts playback from the current position. Tap the scene or press **Escape** to leave the tour.

| Input | Action |
| --- | --- |
| 1, 2, 3, 4, 5 | Studio, Console, Hologram, Room, Operator |
| W A S D | Walk with collision boundaries |
| Drag or arrow keys | Look around |
| Scroll or pinch | Adjust field of view |
| M, R | Switch projection, scan |
| Space, C | Toggle music, tour |
| H, F | Hide controls, fullscreen where supported |
| ? or Escape | Help or return |

On a touch device, select **Room** to reveal the movement stick. Use landscape for a wider view. The operator and console have close cameras inside the desk area. Walking from there begins in the nearby aisle.

## Recover and verify

Use Node.js 22 or later, npm, Google Chrome and an available WebGL 2 device. For video export also install FFmpeg and ffprobe and use Chrome with WebCodecs H.264 encoding. Set `CHROME_PATH` when Chrome is installed outside its standard location.

```sh
npm ci
npm test
npm run film
```

- `npm run build` creates `dist/Station-07.html`.
- `npm test` builds the page, checks the camera route, collision boundaries and peak calculation, then exercises the viewer offline in Chrome at eight window sizes. Review the resulting JPEG captures in `dist/`.
- `npm run film` renders 2,160 frames from the scene, muxes the lossless music master into an AAC track and verifies the 24 fps MP4 timing. The resulting file is `dist/Station-07.mp4`. Video encoding can differ by device.
- `ffmpeg -i assets/master.flac Night-Relay.wav` recovers the 48 kHz stereo PCM master. The compact player version is `assets/score.mp3`.

## What the displays measure

The bottom graph on **Signal** reads a Web Audio analyser while the music plays. Its 2,048-sample transform feeds 128 grouped bars. The peak readout is the frequency of the strongest FFT bin excluding DC, so resolution varies with the device sample rate. A test signal takes over while paused. Radar, radio carrier, telemetry values, projected routes, terrain and the scan are simulations. The room never accesses the microphone, network or any private device data.

## Sources and credits

- The [Chill Vibes Music reference](https://www.youtube.com/watch?v=BdlwiKifS30) informed the mood, red-lit workstation and operator silhouette. Only the public title, cover and three preview images were studied. The interior layout, movement, equipment, lighting and android are original designs. No video frames or source audio are included.
- **Night Relay** is an original instrumental generated with Sound. A 96-second take was edited into a 90-second beat-aligned loop at 128 BPM with a short crossfade. The distant skyline is an original generated panorama for this project. The poster is a scene capture.
- Made with Natural Earth. The globe uses samples from [Natural Earth 110m land, version 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson), [public domain](https://www.naturalearthdata.com/about/terms-of-use/).
- Three.js is MIT licensed. Orbitron, Space Grotesk and IBM Plex Mono are supplied by Fontsource under the SIL Open Font License. The offline page includes the notices.
