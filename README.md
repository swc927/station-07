# Horizon Motion · Interactive observatory

One offline HTML file opens four 3D rooms. Horizon starts with a moving ferry crossing Victoria Harbour. All four earlier Horizon views are still under **Original**. Choose **Rooms** at the top of the screen to move between them. Each room has **Morning** and **Night** controls. Press **T** for a smooth change from your current viewpoint. On narrow displays the sun and moon icons select the same modes.

| Room | Starting light | What to try |
| --- | --- | --- |
| Horizon | Night | Watch Hong Kong, Manhattan, an aurora seen from the ISS or a flight through Orion. Walk the deck and use the hologram and instruments against each view. |
| Relay 09 | Night | Walk an armoured operator through a high-rise observatory. Check the radar, scan Earth, or watch the spectrum follow the music. Turn around to see the airlock, fans and server racks. |
| Station 07 | Night | Inspect the original seated operator and three-monitor desk. Select a monitor for a closer look or press C to start the cinematic tour. |
| Aerie | Morning | Explore the glass conservatory. Switch to night to see the lanterns and stars behind the sky manta. |

## Open the collection

1. Open `Horizon-Motion.html` in Chrome with WebGL 2. Everything is embedded in this file. A local server and internet connection are unnecessary for playback.
2. In Horizon, choose **Hong Kong**, **New York**, **ISS** or **Orion**. **B** switches between Video and Original, including Harbour, Earth orbit, Carina and Milky Way. Press **U** to cycle through them in place. Press **G** or choose **Look out** to hide the room. Drag to pan and scroll or pinch to zoom. Press **G** again or choose **Back** to return to the operator. **H** toggles the controls.
3. Choose **YouTube & credits** in the unobstructed view to see the original reference links. Only opening those external links needs internet access.
4. Press **M** in Horizon to start **Night Relay**. Click the right desk to walk there and open the live instrument. Use **Esc** to return.
5. Press **Home** to return to the entrance. Select **Morning**, then drag to turn towards the rear wall. Select **Rooms** to visit a different scene. Changing rooms restarts the destination and stops the previous track.

## Moving windows

- **P** pauses or resumes the window independently of music and movement. Select **1×** to cycle through 0.75×, 0.5× and full speed. If autoplay is blocked, use the play button.
- The six silent 1080p video loops are embedded in the HTML. They use footage also published on YouTube, from licensed Wikimedia Commons copies and NASA downloads. The project needs no YouTube player, network access or sign-in. See [CREDITS.md](CREDITS.md) for links and changes.
- **Morning** and **Night** select different footage in each city. In space, they relight the room while the flight continues. The recordings are time-lapses and a scientific visualisation. They are not live streams.
- Allow the file to finish loading. The six videos take the collection to about 115 MiB. Desktop Chrome with hardware acceleration is the verified target.

## Controls

| Action | Horizon, Relay 09 and Aerie | Station 07 |
| --- | --- | --- |
| Walk | WASD, arrows, or click the floor | WASD to move the viewing camera |
| Run and jump | Shift and Space | Seated operator |
| Look and zoom | Drag and scroll | Drag and scroll |
| View | V for first or third person | 1–5 for five camera presets |
| Use equipment | Click or walk up and press E | Click a monitor or projector |
| Change projection | 1–3 | M |
| Scan | F | R |
| Play or pause | M | Space |
| Morning or night | T | T |
| Help, hide interface | ? and H | ? and H |

On touchscreens, push the left stick to its edge to run, tap the chevrons to jump, drag to look and pinch to zoom. In Station 07, select Room for the movement stick.

The 128-band spectrum reads the music playing in the room. While paused, a test signal drives the display. The tracking, radio, terrain, specimen and scan readings are simulated. There is no microphone or live data connection.

## Build and verify

Use a recent Node.js and npm, Chrome and a WebGL 2 capable GPU. Install FFmpeg and FFprobe for movie export. The first dependency install needs access to the npm registry.

```sh
npm ci
npm test
npm run film
```

The tests create `dist/Horizon-Motion.html` and check it offline in Chrome. For just the HTML run `npm run build`. The optional film command exports `dist/Horizon-Motion.mp4`, a 90-second cinematic preview of Horizon at 1920 × 1080 and 24 fps. The interactive controls are in the HTML.

## Artwork, music and credits

- The room geometry, equipment, operator and effects are built in Three.js. The original Harbour view uses two photographs by Benh LIEU SONG. The adjusted panorama is [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Earth and the universe use NASA, ESA, CSA and STScI imagery. See [CREDITS.md](CREDITS.md) for individual credits, changes and links. The three earlier rooms retain their illustrated exterior views.
- Morning in the harbour is simulated from evening photography. Earth combines data from different years. The Carina view uses a colour rendering of infrared data. The universe is a set of explorable views with artistic lighting. The video mode uses the independent video editions documented above. The only music is the original score.
- **Night Relay** in Horizon, Relay 09 and Station 07 and **Sunward** in Aerie are the project's original Sound instrumentals. Both use 90-second stereo loops. MP3 files support offline playback. FLAC files preserve the masters.
- Made with Natural Earth. The globe uses samples from [Natural Earth 110m land v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson), in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/).
- The app embeds the Three.js MIT license and SIL Open Font License notices for Orbitron, IBM Plex Mono, Space Grotesk, Cinzel, Manrope and Cormorant Garamond.

See [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md) for recovery, architecture and test coverage.
