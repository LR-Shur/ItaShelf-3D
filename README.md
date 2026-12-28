# ItaShelf-3D

**An open-source 3D WebGL electronic ita-shelf & collector merch studio.**  
Drag and drop any illustration to transform it instantly into a **58mm double-flash rainbow holo badge**, a **1,200+ particle physics quicksand acrylic block**, a **double-layer beveled acrylic standee**, or a **24K gilded shikishi / clear Polaroid card**—displayed inside an illuminated 3-tier tempered-glass LED vitrine.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Play%20Free%20Online-f0d38c?style=for-the-badge&logo=githubpages&logoColor=090b10)](https://lr-shur.github.io/ItaShelf-3D/)
[![License: MIT](https://img.shields.io/badge/License-MIT-7be0ff?style=for-the-badge)](./LICENSE)
[![Zero Upload](https://img.shields.io/badge/Privacy-100%25%20Client--Side%20WebGL-ff89ba?style=for-the-badge)](#tech-stack)

**[▶ Launch Free Online Demo: https://lr-shur.github.io/ItaShelf-3D/](https://lr-shur.github.io/ItaShelf-3D/)**  
[中文文档 (README_ZH.md)](./README_ZH.md) · MIT License · 100% Client-Side WebGL · Zero Copyrighted Assets

<p align="center">
  <img src="./docs/preview/demo.gif" alt="ItaShelf-3D Live Interactive Demo — 3-Tier Glass Vitrine, Holo Badge & Physics Quicksand" width="100%" />
</p>

## Live WebGL Captures

| 3-Tier Tempered-Glass LED Vitrine | 58mm Double-Flash Rainbow Holo Badge | Physics Gravity Quicksand Acrylic Block |
| :---: | :---: | :---: |
| ![3-Tier Glass Ita-Shelf Overview](./docs/preview/01-shelf-overview.png) | ![58mm Double-Flash Rainbow Holo Badge](./docs/preview/02-holo-badge.png) | ![Physics Quicksand Acrylic Block](./docs/preview/03-quicksand-block.png) |
| *12 drag-to-swap slots · 5 LED strip moods · procedural softbox IBL* | *Custom GLSL dual-axis Fresnel diffraction · starlight micro-glitter · metallic rim* | *18mm beveled crystal slab · 1,200+ tumbling star & hex sequins · shake & gyro gravity* |

---

## Highlights

- **4 Physical 3D Collectible Crafts**
  - **58mm Double-Flash Rainbow Holo Badge**: Custom GLSL dual-axis Fresnel rainbow diffraction grating, micro-glitter starlight flakes, curved enamel dome with aspect-safe UV mapping, crimped metallic tin rim, and a 3D rear safety-pin clasp.
  - **Physics Gravity Quicksand Mahjong Block**: Chunky 18mm beveled acrylic block filled with **1,200–1,500 physical glitter & holographic sequin particles** (fine dust + 4-point diamond stars + tumbling hex sequins) with viscous oil drag, wall collisions, rapid mouse-shake detection, click shake, and mobile gyroscope gravity tilt.
  - **Double-Layer Beveled Acrylic Standee**: Crystal-clear arch or rounded extruded acrylic slab with optical edge shimmer, rear UV white-ink backing, engraved circular pedestal base, and shelf contact shadow.
  - **24K Gold-Foil Shikishi / Clear Polaroid Card**: Switch seamlessly between a cream washi shikishi with raised beveled metallic gold edges & flecked gold backplate, or a translucent frosted acetate Polaroid card with cold-stamped foil caption.
- **Interactive 3-Tier Glass LED Vitrine**
  - **12 free-form slots** with **direct 3D drag-to-swap** inside the vitrine and HTML5 drag-to-reorder in the studio dock.
  - **5 Ambient LED Strip Color Schemes**: Warm Gallery White, Sakura Neon, Deep Starlight Blue, Vintage Amber, and Aurora Cool Frost—each dynamically rebuilding procedural PMREM studio softbox reflections.
  - **4 Collectible Material Finish Filters**: *Double-Flash Prism*, *Crushed Glass Starlight (Voronoi facets)*, *Velvet Matte Pearl*, and *Gilded 24K Holo*.
  - **360° Hero Close-Up Inspector**: Double-click any item to inspect every facet, metallic pin clasp, and flowing fluid chamber at full scale.
- **Built-In 100% Original Procedural Artworks**
  - Ships with 6 copyright-free 1024×1024 Canvas2D artworks (*Celestial Geometry Emblem*, *Lunar Phase Fluid Art*, *Retro C-60 Cassette*, *Solar Prism Arch*, *Botanical Glass Crest*, *Nocturne Vinyl Print*)—zero third-party IP, zero AI character faces, instant offline startup.
- **Social Showcase Capture Suite**
  - **3:4 HD 1080×1440 Studio Poster PNG**: Direct supersampled WebGL snapshot with optional gallery plaque overlay.
  - **10s 60fps Choreographed Showcase Reel (`.webm`)**: Automated camera glide + holo light sweep + timed physical quicksand shake bursts in **3:4 Portrait (900×1200)** or **16:9 Widescreen (1280×720)**.
  - **JSON Shelf Recipes**: Export and import your complete vitrine layout, lighting mood, finishes, and custom artwork safely in one `.json` file.

---

## Controls

| Action | Vitrine Mode | 360° Inspect Mode |
| --- | --- | --- |
| Orbit camera | Drag empty background / frame | Drag anywhere |
| Tilt holo glare & gravity | Move cursor / enable mobile **Gyroscope** | Move cursor / enable **Gyroscope** |
| Shake quicksand physically | Rapidly wiggle mouse left-right or click **Shake Quicksand** | Rapidly wiggle mouse or click **Shake Quicksand** |
| Rearrange shelf slots | Press & drag any item onto another slot (or use sidebar grid) | — |
| Inspect item 360° | Double-click any item | Press `ESC` to return |
| Upload custom art | Drag & drop image files anywhere onto the window | Click **Upload / Replace** in dock |

---

## Tech Stack

- **Three.js + Custom GLSL Shaders** (Fresnel diffraction, Voronoi crushed-glass facets, multi-shape `Points` sequin physics, procedural PMREM softbox IBL)
- **React 19 + TypeScript + Vite + Tailwind CSS v4**
- **100% Privacy-First**: Every uploaded image stays strictly inside your local browser memory (`Canvas2D` + WebGL textures). Nothing is uploaded to any server.

---

## Quick Start

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Build production static bundle (outputs to ./dist)
npm run build
```

## One-Click GitHub Pages Deployment

This repository includes [`.github/workflows/pages.yml`](./.github/workflows/pages.yml).

1. Push this repository to GitHub (`main` branch).
2. Open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Every push to `main` automatically builds and publishes your live public demo!

---

## License

Released under the [MIT License](./LICENSE). Feel free to fork, remix, customize shaders, and share your digital ita-shelves!
