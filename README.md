# BMW M4 — a light studio page

An independent, scroll-driven look at the BMW M4 in a dark studio. Not an official BMW website.

This version is deliberately small: **no 3D engine, no model files, no web fonts, no trackers**. One compressed photograph carries the whole visual idea, and everything else is type and CSS. It loads in a fraction of a second on a phone, even on a slow connection.

## Run locally

Use Node.js 20.19+ or 22.12+ (Node 22 is recommended).

```sh
npm ci
npm run dev
```

Open the address printed by Vite. Production build and tests:

```sh
npm run build
npm test
npm run preview
```

## What changed from the 3D version

The previous build streamed a 6.4 MB WebGL model (plus a 3.3 MB fallback), a 40 MB source GLB, ~48 MB of extracted textures, three.js, two web-font families and an ambient idle loop. It was beautiful on a desktop and heavy on a phone.

| | before | now |
| --- | --- | --- |
| first load | ~10 MB of models, textures and fonts | **~60 KB of imagery, ~50 KB JS** |
| GPU | WebGL scene, reflections, cloth simulation | none — CSS gradients and transforms |
| fonts | Cormorant + Manrope (2 woff2 families) | system serif and system sans |
| sound | 3 clips, preloaded | 2 clips, **only fetched when tapped** |
| phones | simplified model, lower pixel ratio | same page, smaller image, no canvas |

## The experience

- The studio is one still photograph (`public/images/m4-car.webp`, 36 KB, 21 KB for phones) rendered from the original model and compressed to WebP. It is preloaded with the document so the car is there on the first paint; no spinner, no canvas warm-up, no layout shift.
- The heading, the car and the line "Made to be *felt.*" sit on a CSS stage: a radial glow, a floor pool of light and a soft drop shadow. A few pixels of scroll parallax move the car; `prefers-reduced-motion` removes it.
- **Light** opens a panel with Studio, Dramatic and Warm presets plus an intensity slider. They only change CSS custom properties (`--glow`, `--room`, `--accent`), so switching them costs nothing.
- **Start the Engine** plays a real M4 start recording and then a rev. The two clips are created on the tap itself — nothing is requested before that, so the page stays empty of audio until you ask. **Sound** toggles it off and on.
- Five chapters (The Face, The Profile, The Details, The Rear, The Engine) reveal on scroll. Each chapter frame is the *same* downloaded photograph, re-cropped with `background-position` and a 200% zoom, so the detail tour adds zero bytes. Copy reveals once with an IntersectionObserver.
- The layout is mobile-first: tap targets of 44–50 px, `100svh` sections that survive mobile browser toolbars, safe-area padding in the footer, no horizontal scrolling, and a compact sticky header.
- Accessibility: skip link, landmarks, `aria-pressed` on the controls, a polite live region for sound feedback, visible focus rings, and full respect for reduced motion.

## Structure

```
index.html            preloads the car image, sets the dark theme colour
src/App.jsx           the page: hero, chapters, specs, controls
src/light.js          lighting presets → CSS custom properties (tested)
src/audio.js          the lazy engine player (tested)
src/style.css         all styling; system fonts only
public/images/        m4-car.webp (732px) and m4-car-480.webp (phone)
public/audio/         m4-start.mp3, m4-rev.mp3 + attribution
public/credits.html   licenses
tests/                node:test — asset weight, no 3D, lighting, audio
```

`tests/weight.test.js` is the guard rail: it fails the build if a 3D model, a font file, a WebGL dependency or a public folder over 260 KB comes back.

## Credits

- Car photograph rendered from [BMW M4 Red Eyes by VTDAT23](https://sketchfab.com/3d-models/bmw-m4-red-eyes-d736f41b4123453bae4df68b7b349087), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The footer opens [`public/credits.html`](public/credits.html).
- Audio: [`public/audio/ATTRIBUTION.md`](public/audio/ATTRIBUTION.md) (CC0).
- Engine-family information: [BMW M4 Coupé](https://www.bmwusa.com/vehicles/m-series/bmw-4-series-m-models/bmw-m4-coupe.html). Exact output and performance vary by model, year, market and specification.
