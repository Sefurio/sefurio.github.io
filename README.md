# sefurio.github.io

Source of [sefurio.github.io](https://sefurio.github.io): one static page in plain HTML, CSS and a little JavaScript. No build step is needed to serve it.

- `index.html`, `assets/`: the site
- `assets/navmesh.js`: the small route solver behind the terrain in the header
- `tools/build-mesh.mjs`: regenerates the synthetic terrain and its static SVG
- `tools/build-diagram.py`: redraws the header lines, the Swiftpath diagram and the problem and fix pictures (run it after `build-mesh.mjs`)
- `tests/`: run with `node --test`

Preview locally with `python3 -m http.server`.

The Overpass fonts are licensed under the SIL Open Font License, see `assets/fonts/`.

The portrait (`assets/sefu*.webp`) is an AI-generated illustration of Sefu. It is not licensed for reuse.
