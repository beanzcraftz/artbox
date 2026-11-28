# Artbox — Comparison & Collage Studio

A fast, privacy-first, browser-native photo grid and comparison studio. Built to replace subscription collage apps with a clean, zero-watermark web workspace that runs locally, installs as an iOS Home Screen app (PWA), and deploys effortlessly via Docker.

All image processing happens 100% client-side in your browser—your photos never leave your device.

## Features

- **Comparison & Multi-Photo Layouts:** 2-Up (Horizontal/Vertical), 3-Up (Stacked Rows, Top/Bottom Hero, Columns), 4-Up, Split-Line Overlay, and 5-to-9 photo "Photo Dump" grids with a **Shuffle Layout** button.
- **Interactive Grid & Freestyle Modes:**
  - Drag inner grid dividers to resize rows and columns on the fly.
  - **Seamless Grid:** Blend adjacent photo edges smoothly with adjustable feathering.
  - **Scrapbook Mode:** Freeform canvas with draggable, resizable, rotatable cards, optional Polaroid frames, and drop shadows.
- **One-Click Beautify:** Automatically selects the optimal layout and aspect ratio, aligns shared landmarks across before/after shots, balances exposure/contrast, and applies studio spacing in a single undoable step.
- **Precision Alignment & Tone:**
  - Cover-clamped pan, zoom, and fine rotation (`-15°` to `+15°`) with a Cover/Fit toggle.
  - **Onion-Skin Overlay** and **Alignment Guides** (rule-of-thirds + horizon line) for lining up before/after landmarks.
  - Per-cell Brightness, Contrast, and Saturation sliders.
- **Annotations & Styling:** Canvas Header (Title/Subtitle), EXIF-aware cell labels (`Before / After`, `Past / Mid / Present`, `Year Only`, `Full Date`), free-floating text, vector callout arrows, and Blurred Photo / Gradient backgrounds.
- **iPhone & iOS Ready:** Native `.HEIC` / `.HEIF` import, automatic EXIF orientation correction, touch pan/pinch-zoom gestures, iOS PWA Home Screen support, and native iOS Share Sheet export straight to Camera Roll.
- **High-Res & Video Export:** Full-resolution offscreen Canvas export (`PNG` / `JPEG`), Copy to Clipboard, and 3-second animated `.webm` wipe videos for Split layouts.

---

## Quick Start (Local Development)

**Prerequisites:** Node.js `22+`

```bash
git clone https://github.com/beanzcraftz/artbox.git
cd artbox
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Docker Deployment

```bash
docker compose up --build -d
```

Artbox will be served via Nginx on `http://localhost:8080`.

## Keyboard Shortcuts

- `Cmd/Ctrl + O` — Import photos
- `Cmd/Ctrl + E` — Export collage
- `Cmd/Ctrl + Z` / `Cmd/Ctrl + Shift + Z` — Undo / Redo
- `Delete` / `Backspace` — Clear selected cell or annotation
