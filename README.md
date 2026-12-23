# sefurio.github.io

Source of [sefurio.github.io](https://sefurio.github.io): one static page in English and German, in plain HTML, CSS and a little JavaScript. No build step is needed to serve it.

- `index.html`, `assets/`: the site
- `assets/navmesh.js`: the small route solver behind the Swiftpath terrain
- `assets/signal.js`, `assets/glitch.js`: the dropouts in the portrait, the name and the "Problem" pictures. They stop with the button in the header and stay off for visitors who prefer reduced motion
- `tools/build-mesh.mjs`: regenerates the synthetic terrain and its static SVG
- `tools/build-diagram.py`: redraws the header lines, the Swiftpath diagram and the problem and fix pictures (run it after `build-mesh.mjs`)
- `tools/build-german.mjs`: writes `de/index.html` from `index.html`, run it last
- `404.html`: shown for unknown addresses, in both languages
- `tests/`: run with `node --test`

Preview locally with `python3 -m http.server`.

The Overpass fonts are licensed under the SIL Open Font License, see `assets/fonts/`.

The portrait (`assets/sefu*.webp`) is an AI-generated illustration of Sefu. It is not licensed for reuse.
