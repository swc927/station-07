# Horizon Mission · Interactive observatory

[**Play in your browser**](https://swc927.github.io/station-07/) · [Download the offline collection](https://github.com/swc927/station-07/releases/download/v7.2.0/Horizon-Mission.zip) · [View credits](CREDITS.md)

![Horizon flight deck with the Falcon Heavy launch, orbital hologram and market screens](assets/flight-deck.jpg)

Horizon opens on the SpaceX Falcon Heavy launch of GOES-U. Choose from 14 views in the observatory, or select a local MP4 or WebM. The six long videos play at their original speed. All earlier views and all four rooms remain available.

| Room | Starting light | What to try |
| --- | --- | --- |
| Horizon | Night | Choose a city or space recording, an earlier clip or an original view. Walk the deck and use the hologram and instruments against each view. |
| Relay 09 | Night | Walk an armoured operator through a high-rise observatory. Check the radar, scan Earth, or watch the spectrum follow the music. Turn around to see the airlock, fans and server racks. |
| Station 07 | Night | Inspect the original seated operator and three-monitor desk. Select a monitor for a closer look or press C to start the cinematic tour. |
| Aerie | Morning | Explore the glass conservatory. Switch to night to see the lanterns and stars behind the sky manta. |

## Open the collection

1. [Play online](https://swc927.github.io/station-07/) in a WebGL 2 browser. For offline use, download the collection ZIP above and extract the whole folder. Open `Horizon-Mission/index.html` in desktop Chrome with WebGL 2. Keep the `views` folder beside it. No server, sign-in or internet connection is needed for the room.
2. Select **Choose view** or press **O**. Pick a thumbnail, or use **Use my video** to open a local MP4 or WebM supported by Chrome. The local file stays on your device and is released when you leave Horizon. Select **Rooms** to visit the three earlier rooms.
3. Press **U** to cycle within the current group. In **To orbit**, open **Chapters** or press **C**. Pick **Twin landings** for the descent or **First orbit** for the orbital map. **R** restarts the countdown. **Falcon Heavy** remains the shorter fixed-camera option. Choose **Look out** or press **G** to hide the room. Drag to pan and scroll or pinch to zoom. Use **Back** or **G** to return to the operator. **H** toggles the interface.
4. Press **P** to pause or resume video. Drag the timeline to seek. **M** controls the original music separately. Select the right desk for a live spectrum of the score. Press **Esc** to leave the instrument.
5. **Morning** and **Night**, or **T**, change the lighting. Press **Home** to return to the entrance. The long recording continues as you change lighting or move around. The current built-in view and long video positions are remembered until the page reloads.
6. Open **Look out → YouTube & credits** for original releases. The external links need internet access. Detailed attribution is in [CREDITS.md](CREDITS.md).

The online edition loads the selected recording as you play. For a slow or metered connection, use the offline collection for repeated sessions. A desktop browser with hardware acceleration gives the best results.

## Market screens

Press **K**, open **Markets**, or select a screen above the desks. Each screen can show one or two prices. Use the **Left screen** and **Right screen** tabs on a phone.

1. Choose **Crypto** or **US stocks** on either screen. Pick a symbol or choose **Other USD pair** or **Other US ticker** and type the symbol.
2. For a stock, leave **TradingView · Public, no key** selected and press **Connect**. A custom ticker can include the exchange, such as `NYSE:IBM`. For crypto, press **Connect** to use Kraken. No sign-in is required for either. Connections are optional and require internet access.
3. Choose **+ Add ticker** to split a screen. Both rows can use the same market or different markets. For example, put BTC and ETH on the left, then NVDA and SOL on the right. Select a ticker button to edit its row. Changing the symbol or provider stops only that row. Press **Connect** again for its replacement.

| Source | Access and price timing | Percentage change |
| --- | --- | --- |
| [TradingView](https://www.tradingview.com/widget/) | Default for stocks. The [US stock widgets](https://www.tradingview.com/widget-docs/markets/north-america/) show delayed quotes without a key. | Shown by TradingView |
| [Kraken](https://docs.kraken.com/exchange/api-reference/spot-websocket-v2/ticker) | Live trades for supported USD pairs, no key needed | Last 24 hours |
| [Massive](https://massive.com/docs/websocket/stocks/trades) | Live US trades with your own [real-time stock data plan](https://massive.com/pricing). **Waiting** means no new trade has arrived. | Since the first trade received on that row |
| [Twelve Data](https://twelvedata.com/register) | US quotes every minute while open and every five minutes while closed. [Venue coverage](https://support.twelvedata.com/en/articles/9935903-us-stock-market-data), delays and quotas depend on the plan. The Apple sample makes one demo request. | Since the previous close |

TradingView shows a chart for a single stock and compact quotes on a split screen. **Delayed** applies to the TradingView quotes. The price can stay unchanged outside market hours. If a widget is blank, check your internet connection, content blocker and ticker. For live US trade updates, choose Massive and enter a key with the required subscription.

Kraken, Twelve Data and Massive show UTC timestamps. **Closed** shows a last quote. **Stale** marks trades over 90 seconds old and open-session minute quotes over three minutes old. The charts for these providers use up to 100 samples from your connection. **Sample** is separate from a live feed.

Closing the panel or hiding the screens keeps feeds running. An empty key field can reuse an active key for the same provider. Keys stay in memory only. **Disconnect all** or leaving Horizon clears keys and quotes. Use data for [personal viewing](https://support.twelvedata.com/en/articles/18932660-how-you-can-use-the-data). No account is needed for the room itself.

## Window choices

| Normal speed | Duration | What moves |
| --- | --- | --- |
| To orbit | 10:17 | NASA broadcast from countdown to initial orbit, including both side boosters returning |
| Falcon Heavy | 2:54 | One NASA camera follows a SpaceX launch from the pad into the sky |
| Charlotte | 3:39 | Night flight among illuminated towers, with edits |
| Manhattan | 5:01 | Daylight flight between skyscrapers, with edits |
| Earth from ISS | 15:00 | One continuous orbital pass over the coast and clouds |
| Hurricane Helene | 10:18 | Views of Earth and station hardware from multiple ISS cameras |

These are recordings. Each plays forward at 1× and restarts at its end. The two city films and the Helene broadcast have corresponding YouTube releases. The two launch views come from the NASA Kennedy archive. The chapter menu opens the [full YouTube broadcast](https://www.youtube.com/watch?v=F4HH_fL7QVk&t=4414s) in a separate tab for commentary and later satellite deployment. The offline excerpt retains the live camera switches and brief slates around 4:46 and 5:00. The continuous Earth shot comes from the NASA library. The app loads silent copies on demand. It adds no time compression. The original drone camera rates are unverified.

**Earlier clips** contains the original short Hong Kong, New York and ISS time-lapses and the Orion visualisation. Here, Morning and Night switch between city recordings. The speed button cycles through 1×, 0.75× and 0.5×. **Original views** includes Victoria Harbour, Earth orbit, Carina and the Milky Way. **B** switches between these two earlier groups when either is active.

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

The 128-band spectrum reads the music playing in the room. While paused, a test signal drives the display. The tracking, radio, terrain, specimen and scan readings are simulated. These instruments use no microphone or market data.

## Build and verify

Use a recent Node.js and npm, Chrome and a WebGL 2 capable GPU. Install FFmpeg and FFprobe for movie export. The first dependency install needs access to the npm registry.

```sh
npm ci
npm test
npm run film
```

For a static website, run `npm run build:web` and serve `dist/site/` over HTTP with byte ranges enabled for MP4 files. To check the live website, run `node tools/test-site.mjs`. You can pass a local server URL as its first argument.

The tests build `dist/Horizon-Mission/` and check the folder offline in Chrome. Run `npm run build` for the app alone. The optional film command still exports the earlier short-clip reel, `dist/Horizon-Motion.mp4`, a 90-second cinematic preview of Horizon at 1920 × 1080 and 24 fps. Run `node tools/test-online.mjs` separately for real Kraken BTC and ETH trades and a Twelve Data demo Apple quote. It accepts a site URL as an optional argument. The offline suite uses simulated provider responses, including Massive trade messages. The standalone flight film uses room captures and the full-speed broadcast, with the original Night Relay score.

## Artwork, music and credits

- The room geometry, equipment, operator and effects are built in Three.js. The original Harbour view uses two photographs by Benh LIEU SONG. The adjusted panorama is [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Earth and the universe use NASA, ESA, CSA and STScI imagery. See [CREDITS.md](CREDITS.md) for individual credits, changes and links. The three earlier rooms retain their illustrated exterior views.
- Morning in the harbour is simulated from evening photography. Earth combines data from different years. The Carina view uses a colour rendering of infrared data. The universe is a set of explorable views with artistic lighting. The video mode uses the independent video editions documented above. The only music is the original score.
- **Night Relay** in Horizon, Relay 09 and Station 07 and **Sunward** in Aerie are the project's original Sound instrumentals. Both use 90-second stereo loops. MP3 files support offline playback. FLAC files preserve the masters.
- Made with Natural Earth. The globe uses samples from [Natural Earth 110m land v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson), in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/).
- The app embeds the Three.js MIT license and SIL Open Font License notices for Orbitron, IBM Plex Mono, Space Grotesk, Cinzel, Manrope and Cormorant Garamond.

See [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md) for recovery, architecture and test coverage.
