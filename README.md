# Second Decoction — Filter Coffee Counter

> **How strong do you take it?**  
> A tactile, Three.js-powered static site for a South Indian filter coffee counter in Malleshwaram, Bengaluru — featuring shade-grown beans from Chikkamagaluru.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=222)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?style=flat-square&logo=three.js&logoColor=white)
![Zero Build](https://img.shields.io/badge/Build-Zero%20Step-381f11?style=flat-square)

---

## Highlights

- **WebGL Hero & Interactive 3D Scenes (`three-scenes.js`)** — Vendored Three.js ES module scenes paired with frothy filter-coffee photography (`assets/hero.webp`) and animated steam.
- **Step-by-Step Filter Brew Guide** — Five-step ritual (*Drip first, pour later*) showcasing the brass & steel South Indian coffee filter (`assets/filter.webp`).
- **Chikkamagaluru Estate Story** — Full-bleed mist-lit coffee estate showcase (`assets/estate.webp`).
- **Interactive Bean Orderer (`#beans`)** — Adjust quantities for 250 g bags (e.g., *House blend 80:20 chicory*) with live ARIA quantity readouts and instant feedback.
- **Self-Hosted Display Typography** — Bundled **Besley** and **Figtree** WOFF2 fonts (`assets/fonts/`) for instant rendering.
- **Accessible Navigation & Motion** — Active pill navigation indicator, smooth scroll-reveal transitions, and responsive mobile-first layout.

---

## Project Structure

```text
second-decoction/
├── index.html              # Semantic layout, hero, brew guide, estate & bean ordering
├── styles.css              # Warm cream/espresso palette, layout & animations
├── app.js                  # Bean cart quantities, nav pill & UI interactions
├── three-scenes.js         # Three.js WebGL scenes controller
└── assets/
    ├── hero.webp           # Steel tumbler & davara filter coffee hero
    ├── filter.webp         # Brass & steel South Indian coffee filter
    ├── estate.webp         # Chikkamagaluru coffee estate
    ├── counter.webp        # Malleshwaram counter photography
    ├── fonts/              # Bundled Besley & Figtree WOFF2 fonts
    └── vendor/
        └── three.module.min.js  # Bundled Three.js ES module
```

---

## Run Locally

Because the site uses ES modules for bundled Three.js, serve it over HTTP rather than `file://`:

```bash
# Node.js
npx serve .

# or Python 3
python -m http.server 8000
```

Then open `http://localhost:8000`.

---

## Deploy

100% static site — zero build step, zero backend, zero API keys. Ready for **GitHub Pages**, **Netlify**, **Vercel**, or **Cloudflare Pages**.
