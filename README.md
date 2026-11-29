# ArtyGebra

ArtyGebra converts PNG and JPEG images into monochrome P3 Penrose compositions and exports standalone JavaScript for a GeoGebra Classic button. The interface shows the original image, the actual rhombus geometry, processing statistics and the downloadable script.

![ArtyGebra upload screen](docs/upload.png)

![Original image and Penrose preview shown side by side](docs/results.png)

## Local development

Use Node.js 24 LTS, the version used for CI and Docker. The package also permits Node.js versions from 22.12 that meet Vite's requirements.

```sh
npm install
npm run dev
npm run build
npm run preview
```

Use the URL printed by Vite. Select or drop a file, or paste a copied image with Ctrl+V or Command+V on the upload screen. The browser must supply PNG or JPEG image data on the clipboard. Use a recent browser that supports module workers, worker-side `createImageBitmap` and `OffscreenCanvas`. All decoding and computation happen on the device. Uploaded files stay in browser memory for preview and reprocessing and are released when cleared or when the page closes. Only preferences are stored locally.

## Docker deployment

```sh
docker compose up -d --build
```

Open `http://localhost:8080`. Use `docker compose ps` to check health and `docker compose logs artygebra` to inspect errors. The runtime image serves static assets with Nginx. For public deployment, terminate HTTPS at a reverse proxy. Preserve the security headers and serve the JavaScript and worker from the same origin. Clipboard access generally requires HTTPS or localhost. Bind the published port to loopback in Compose when a reverse proxy on the same host should be the sole public entry point.

GitHub Actions builds the production bundle and container and checks the health endpoint and HTML response on pushes and pull requests.

## Architecture

- `src/components` and `src/App.svelte` provide the Svelte interface and current job lifecycle.
- `src/stores` holds validated preferences and the reactive translator. `src/services` starts workers and exports files.
- `src/workers/processing.js` adapts browser worker messages to `src/core/process.js`. The computational modules accept settings and plain geometry without a Svelte dependency.
- `src/core/image` validates and preprocesses images, detects edges, traces contours and segments regions. `geometry`, `penrose` and `geogebra` handle geometry, tiling and script output respectively.
- Vite bundles the frontend and dedicated JavaScript worker. The worker receives a File and settings once. Pixel arrays stay in the worker. Cancelling terminates the worker, including synchronous calculation.

## Configuration

Copy `.env.example` to `.env` to override the local defaults. Use a numeric port between 1 and 65535.

| Setting | Default | Location |
| --- | --- | --- |
| Development port | 5173 | `DEV_PORT`, read by Vite when it starts |
| Published container port | 8080 | `APP_PORT`, interpolated by Compose at runtime |
| App name, locale, theme and brightness | ArtyGebra, English, Minimal Plexus, dark | `src/config/app.js` |
| Upload formats and limits | PNG, JPG, JPEG, 20 MiB, 24 megapixels | `src/config/app.js` |
| Export filename | artygebra-output.js | `src/config/app.js` |

Vite bundles application defaults at build time. Compose can change the host port without rebuilding the application assets. Preferences override compatible application defaults and can be restored from Settings.

The interface ships two themes, Minimal Plexus (the default) and Solitude, each available in dark and light brightness. Solitude keeps the original monospace, dotted-grid look with softly rounded controls; Minimal Plexus uses a humanist sans and serif with a constellation motif over a monochrome white or black canvas. Style tokens, motifs and the corner radius live together in `src/styles/global.css`, keyed by the `data-theme` and `data-mode` attributes on the root element.

| Preference | Default | Valid values |
| --- | --- | --- |
| Theme | Minimal Plexus | Minimal Plexus or Solitude |
| Brightness | Dark | Dark or light |
| Automatic image settings | On | On or off |
| Processing resolution | 640 px | 128–1280 px on the long side |
| Gaussian sigma | 1.2 px | 0–4 px |
| Edge sensitivity | 1 | 0.25–3 |
| Low and high gradient thresholds | 28 and 65 | 1–254 and 2–255, with low below high |
| Minimum contour size | 12 px | 2–1000 connected pixels |
| Simplification tolerance | 0.8 px | 0–6 px |
| Minimum enclosed area | 60 px² | 4–10,000 px² |
| Small artifact filtering | On | On or off |
| Edge thickness | 2 px | 0–15 px |
| Subdivision depth | 8 | 5–10 |
| Tile scale | 1 | 0.5–2 |
| Tile count limit | 2400 | 50–8000 |
| Boundary tolerance | 0.2 | 0–0.8 tile edge lengths |
| Represent edges and fill interiors | Both on | Independent switches |
| Coordinate scale | 20 | 1–1000 GeoGebra units on the image's long side |
| Batch size and delay | 40 polygons and 12 ms | 1–100 polygons and 0–500 ms |
| GeoGebra polygon border thickness | 2 | 1–13 |
| GeoGebra polygon opacity | 0.8 | 0–1 |
| Auxiliary points | Hidden | Visible or hidden |
| Object prefix | AG | 1–12 ASCII letters or digits, beginning with a letter |

Image and Penrose defaults and bounds live in `src/config/processing.js`. The module also defines the seed margin, target tile edge ratio and floating-point tolerance. GeoGebra defaults, bounds and seven-decimal coordinate precision live in `src/config/geogebra.js`. Invalid saved values fall back to defaults or are constrained to the current ranges.

## Image processing and P3 geometry

1. Validate the extension, MIME type when provided, signature and encoded dimensions before decode. Decode with the browser and downsample while preserving the aspect ratio.
2. Composite transparency onto white and calculate weighted luminance. Auto mode samples local gradient strength and residual texture to choose Gaussian blur, sensitivity, and both edge thresholds for the current image. It reports the effective values in Results. Turn off Auto to use the saved manual parameters. Apply a separable Gaussian filter.
3. Calculate Sobel gradients and their direction. Suppress nonmaxima along the quantized direction, apply two thresholds and retain weak pixels connected to strong pixels by hysteresis.
4. Trace edge graph paths between endpoints and junctions and trace remaining closed cycles. Remove small connected components when enabled. Simplify the paths with iterative Ramer–Douglas–Peucker.
5. Flood-fill four-connected spaces behind the eight-connected edge barriers. Use adjacency across the barriers to pick odd nesting levels as foreground. Even levels preserve interior holes. Assign each retained region its own identifier.

The tiling starts with a deterministic wheel of ten acute Robinson triangles. A golden-ratio deflation replaces each acute triangle with one acute and one obtuse triangle, and each obtuse triangle with one acute and two obtuse triangles. At the target depth, matching halves share the same endpoints on the designated diagonal. Pairing them reconstructs the 36° thin and 72° thick rhombuses. Remaining unpaired triangles near the seed boundary are discarded. Bounding-box rejection includes a margin for possible mirror halves. The [Robinson triangle construction](https://homepages.ucl.ac.uk/~ucahjmt/robinson.html) and [P3 explorer](https://homepages.ucl.ac.uk/~ucahjmt/penrose.html?load=InflatedSupertiles) illustrate the tiling family.

Interior selection uses the tile centroid. Edge selection uses the nearest contour segment, with a radius equal to the edge thickness plus a fraction of a tile edge. A spatial grid restricts contour queries. All exported tiles retain their four original vertices. The preview crops only at the canvas viewport. Thin bands, fine holes and close features may need smaller tiles or different detection settings. Complex touching contours can create ambiguous raster nesting. Depth fallback retries at lower depth when tile selection exceeds the configured cap and reports the lower detail. If the minimum depth still exceeds the cap, processing reports an error.

## GeoGebra Classic

1. Open GeoGebra Classic and select its Button tool. Click in Graphics View and create a button.
2. Open the button's settings and go to **Scripting → On Click**. Select **JavaScript** and paste the copied or downloaded script.
3. Close settings and click the button. Zoom out if the geometry lies outside the current graphics view.

The script uses the [GeoGebra Apps API](https://geogebra.github.io/docs/reference/en/GeoGebra_Apps_API/) and the button workflow in the [GeoGebra Scripting manual](https://geogebra.github.io/docs/manual/en/Scripting/). Coordinates are centered and the image Y axis is inverted. Each polygon name contains a deterministic composition fingerprint, an independent region or contour identifier and a tile index.

Start with a few hundred tiles and batches of 20–40, especially on slower machines. Standard GeoGebra polygons can create auxiliary segments and use four points per tile. When a host provides a working `setTimeout`, the script schedules successive batches. Timerless hosts advance one bounded batch per click. The hidden cursor prevents overlapping runs and makes completed reruns a no-op. A name collision stops rendering. If a host discards a scheduled callback, the cursor may remain at `-1`. Use a fresh construction for an interrupted job or generate a different prefix. Keep a finished construction intact when saving and reopening it. Copying and exporting work independently of GeoGebra.

A nine-polygon button script was exercised in GeoGebra Classic Web through the actual On Click handler. The tested handler used one batch per invocation and completed without duplicating polygons or altering an unrelated point. Automatic scheduling was verified against a simulated timer and applet API. GeoGebra Classic Desktop has yet to be exercised. See [TODO.md](TODO.md) for validation status.

## Translations

Copy `src/locales/en.json` to `src/locales/<language-tag>.json`, for example `de.json`. Set `meta.name` to the language's display name and translate the nested values. Preserve keys and interpolation placeholders such as `{size}`. Vite discovers the file automatically and the selector uses its metadata. Missing strings fall back to English. A key missing from both dictionaries is shown as the key. Reload the dev server or rebuild the bundle after adding a locale.

## Troubleshooting and scope

- If no contours are found, try a higher-contrast source, increase sensitivity or lower thresholds.
- If tiles miss details, try smaller tiles or wider edge representation. A contour with gaps remains open and may have no fill.
- If a file fails validation, save it again using a supported encoder. A renamed extension cannot convert an image.
- If clipboard access fails, use the download button or select the script manually.
- See the [development checklist](TODO.md) for outstanding compatibility checks and future features. Color, additional image formats, mobile-specific layouts, history, presets and backend processing are outside this release.

## License

ArtyGebra is licensed under GPL-3.0-only. See [LICENSE](LICENSE). Bundled JetBrains Mono is distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt); bundled Hanken Grotesk and Newsreader carry their own [OFL 1.1](public/fonts/hanken-grotesk-OFL.txt) [licenses](public/fonts/newsreader-OFL.txt). npm dependencies retain their respective licenses.
