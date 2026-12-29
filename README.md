# Aerie · Sky Garden

Pilot a small explorer through a glass conservatory above the clouds. Walk around the brass projector, call up a winged manta, a sun lotus or a moving orrery, and compare the instrument readings. Play **Sunward** to drive the acoustic display with music.

## Open the garden

1. Open `Aerie.html` in desktop Chrome with WebGL 2 enabled. The single file contains the entire garden, fonts and music. It works offline.
2. Press **M** or select **Sunward**. Hover over the player to change the volume.
3. Click either instrument. The explorer walks over, navigates around the plinth and opens the instrument. Press **Esc** to return to the garden.

| Control | Action |
| --- | --- |
| W A S D or arrow keys | Walk relative to the camera |
| Shift while moving | Run |
| Space | Jump |
| Drag and scroll | Look around and zoom |
| V | Switch between first and third person |
| Click the floor | Walk to that spot. Manual movement takes over at any time |
| E | Operate the closest exhibit in reach |
| 1, 2, 3 | Project the manta, lotus or orrery |
| F | Start a scan |
| M | Play or pause the music |
| H | Hide or restore the interface |
| Home or compass button | Return to the entrance |
| ? | Show controls |

On touchscreens, use the left stick to walk and push it to the edge to run. Drag to look around, pinch to zoom, tap the double chevron to jump and tap an instrument to inspect it.

The left screen shows fictional specimen measurements. The right screen measures the music in 128 frequency bands and displays the strongest frequency. It labels its test signal when playback is paused. It uses no microphone.

## Build from source

Use a recent Node.js and npm. Install Chrome for the browser tests and Chrome with WebCodecs, FFmpeg and FFprobe for the movie. An initial dependency install needs access to npm.

```sh
npm ci
npm test
npm run film
```

The tests run the standalone build and check it offline in Chrome. Use `npm run build` to create just `dist/Aerie.html`. The optional movie export creates `dist/Aerie.mp4`, a 90-second 1920 × 1080 film with the stereo score. The HTML is the playable edition. To export the original loop as a WAV, run `ffmpeg -i assets/sunward.flac Sunward.wav`.

## Credits and recovery

Aerie uses original 3D models built in code, an original generated sky panorama and a new instrumental score created with Sound. The bundle embeds the Three.js MIT license and the font licenses for Cinzel, Manrope and Cormorant Garamond.

For project structure, verification and recovery, see [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md).
