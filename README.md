# my-portfolio — Interactive 3D Career Universe

An immersive, single-page 3D portfolio for **Rasika Deodhar** (AI Engineer).
Explore the career journey across four "worlds":

1. **Origin** — a 3D globe with the cities of the journey (Pune → Dublin → St. Cloud → St. Paul)
2. **Skill Galaxy** — a spiral galaxy of skills grouped into six arms, plus certifications
3. **Project System** — a solar system of shipped projects orbiting as planets
4. **Signal Station** — a contact portal (email, LinkedIn, GitHub, phone, résumé)

> This 3D experience was originally prototyped in Google AI Studio and rebuilt
> into this repository as the portfolio. The previous Create React App site
> remains in git history on `main`.

## Tech stack

- **Vite** + **React 19** + **TypeScript**
- **Three.js** (globe, galaxy, solar system, procedural textures)
- **Tailwind CSS v4** (UI overlays)
- `d3-geo` + `topojson-client` + `world-atlas` for the globe's country outlines
- `lucide-react` for icons

## Getting started

```bash
npm install
npm run dev      # dev server at http://localhost:3000
npm run build    # production build → ./build
npm run preview  # serve the production build locally
npm run lint     # type-check (tsc --noEmit)
```

## Controls

- Use the **Flight Path** slider or the **01–04** world buttons to travel.
- Keys **1–4** jump to a world; **arrow keys** scrub the flight path.
- Drag the canvas to look around; click markers/stars/planets for details.
- **Reduce Motion** respects `prefers-reduced-motion`.

## Deployment

Built with Vite to `./build`. A `netlify.toml` sets the build command,
publish directory, and an SPA redirect. Custom domain:
[rasikadeodhar.com](https://rasikadeodhar.com/).
