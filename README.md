# VIC — website

The site for VoltEdge Innovation Community. Two sections, one interactive Chakkar, and a membership flow that puts the application first.

Live: <https://voltedge-innovation-community.github.io/vic-web/>

## Run it locally

No build step, no install.

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>. A local server is needed because the 3D code is loaded as an ES module.

## What is here

- `index.html` — markup for the Home and About views, plus the unlock dialog.
- `assets/styles.css` — the whole visual system: onyx background, VoltEdge gold, type, layout and responsive rules.
- `assets/app.js` — the shared animation clock, both WebGL objects, navigation and the membership flow.
- `assets/vendor/three.module.min.js` — Three.js r160, vendored so the site has no runtime CDN dependency.
- `assets/voltedge-logo.svg` / `assets/voltedge-mark.svg` — the official vector logo and favicon.
- `assets/vic.jpg` — the VIC card artwork, shown in the About section and revealed at the end of the unlock.

There are no PNG assets in the site. Raster artwork is only used for the original VIC card photo.

## Interactions

Everything on the page is wired up:

| Element | What it does |
| --- | --- |
| Home / About | Switches views with a crossfade and updates the URL hash. Browser back/forward works. |
| Logo | Returns to Home. |
| Apply for Membership | Opens the official application page in a new tab and marks the visit so the follow-up step appears. |
| Already applied? Unlock community | Opens the unlock dialog. Once unlocked, this reads "Community access ready". |
| The Chakkar | Drag with mouse or touch to spin it with inertia. Tap or click to pulse it. It keeps a slow idle rotation and pulses on the shared beat. |
| Division strip (Home) | Opens About with the matching division selected in the 3D orb. |
| Division rows (About) | Select a division, highlight its orbit, and rotate the orb toward it. |
| Division orb | Drag to rotate it freely. |
| Start the unlock / Run the Chakkar | Opens the same unlock dialog from the About section. |
| Sound control | Turns the optional beat audio on or off. Never starts on its own; the choice is remembered. |
| Motion control | Switches between full and reduced motion. Also respected from the system setting on first visit. |
| Close / Escape | Closes the unlock dialog. |
| Space / Enter | Taps the Chakkar during the rhythm step. |

## Membership and community access

The community link is deliberately not in the navigation, the footer, or the main hero. The path is:

1. **Apply** — the Apply for Membership button opens `https://vic-official.pages.dev/apply`.
2. **Confirm** — back on the site, the visitor confirms they submitted the application. This is a self-confirmation only. Nothing is checked, and it does not mean membership was approved.
3. **The Chakkar** — tap the Chakkar on four pulses in time. Missed beats just restart the count; there is no penalty and no lockout.
4. **Access** — only then does the VIC card and the Join VIC Community button appear. That link goes to `https://joinvicserver.pages.dev`.

The unlocked state is kept in `sessionStorage`, so reopening the dialog keeps access available for the session without putting the community link anywhere else on the site.

## Notes

- The beat runs at 100 BPM. Audio is generated with the Web Audio API only after the visitor enables sound.
- Rendering pauses when a canvas is off-screen or its view/dialog is closed. Pixel ratio is capped for lower-powered devices.
- The card artwork in About is intentionally obscured until the unlock is finished.

## Deploy

Push to `main`. GitHub Pages can serve the repository root directly — there is no build output to publish.

## License

MIT. See [LICENSE](./LICENSE). Three.js is included under its own license header.
