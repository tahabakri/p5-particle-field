# p5-particle-field

> A full-screen, **cursor-reactive particle field**. Move to stir hundreds of shapes into
> flocking, fluid-like motion; click to send a ripple shockwave; flip on gravity to watch
> them settle and pile. A spatial grid keeps ~600 particles running at 60fps. The live demo
> *is* the documentation.

**[▶ Live demo](https://tahabakri.github.io/p5-particle-field/)** · Built with **[p5.js](https://p5js.org/)**, bundled with **Vite**. MIT — free to fork and reuse.

> Best experienced with a cursor — move it through the field, then click.

<!-- To add a preview here, record a short screen capture of the live demo (a GIF shows the
     stir + ripple best), drop it in docs/, and uncomment: ![p5-particle-field](docs/preview.gif) -->

---

## Features

- **Cursor-reactive flow** — particles are pushed outward near the cursor and swept along with its motion.
- **Click to ripple** — a click sends a falloff shockwave through the field.
- **Gravity toggle** — switch from a suspended fluid field to particles that settle and pile.
- **Emergent, flock-like motion** — pairwise repulsion, overlap separation, and velocity blending, not scripted paths.
- **60fps at ~600 particles** — a spatial grid limits interaction checks to neighbouring cells.
- **Responsive** — re-seeds the field to fill any viewport on resize.
- **Lean** — one runtime dependency (p5.js). No framework.

## How it works

1. **Seed a grid.** The field is filled with a jittered grid of `Particle`s — each a random
   triangle, square, or circle from a small palette.
2. **Spatial-grid neighbours.** Each frame, particles are bucketed into cells the size of
   `interactRadius`, so each one only tests the 9 surrounding cells instead of all ~600 —
   that's what keeps it at 60fps.
3. **Pairwise forces.** Neighbours repel, hard overlaps get separated, and velocities are
   blended a little so the field *flows* instead of jittering.
4. **Cursor & click.** Hovering pushes particles outward and drags them along the cursor's
   motion; a click adds a radial shockwave.
5. **Integrate & draw.** Positions update with damping and edge-bounce, then render in a
   second pass (interpolated between frames) so motion stays smooth.

Built in p5.js **instance mode** (`new p5((p) => …)`) so it bundles cleanly with Vite.

## Configure it

Every feel-knob lives in one `cfg` object at the top of [`src/main.js`](src/main.js) — edit
the values, there's no API to learn. Defaults:

| Option | Default | What it does |
|---|---|---|
| `spacing` | `40` | Grid gap (px) when the field is seeded — smaller = denser. |
| `sizeMin` / `sizeMax` | `9` / `17` | Min/max particle size (px). |
| `maxParticles` | `650` | Hard cap on particle count, to hold 60fps. |
| `gravity` | `0` | `0` = suspended field; `>0` = particles settle and pile (the toggle uses `0.12`). |
| `damping` | `0.95` | Fraction of velocity kept each frame — lower = calmer. |
| `bounce` | `0.55` | Energy retained when a particle hits an edge. |
| `interactRadius` | `40` | Neighbour range for repulsion + flow (also the grid cell size). |
| `repulsion` | `0.9` | How hard crowded particles shove apart. |
| `correction` | `0.22` | Strength of hard-overlap separation. |
| `blend` | `0.10` | Velocity blending between neighbours → smooth, flock-like flow. |
| `mouseRadius` | `175` | Cursor influence range (px). |
| `mousePush` | `1.1` | Outward shove strength near the cursor. |
| `mouseDrag` | `0.10` | How much cursor *motion* sweeps particles along. |
| `rippleRadius` | `260` | Click shockwave range (px). |
| `rippleForce` | `9` | Click shockwave strength. |

## Tech stack

| | |
|---|---|
| Rendering | [p5.js](https://p5js.org/) (instance mode, 2D canvas) |
| App | Vanilla JS (ES modules) |
| Build | [Vite](https://vitejs.dev/) |
| Type | Syne + Instrument Serif + IBM Plex Mono (Google Fonts) |
| Deploy | GitHub Pages via GitHub Actions |

## Run locally

```bash
git clone https://github.com/tahabakri/p5-particle-field.git
cd p5-particle-field
npm install
npm run dev        # http://localhost:5173
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## License

[MIT](LICENSE) © Taha Bakri
