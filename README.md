# VIC — website

Site for VoltEdge Innovation Community. Two sections, one interactive Chakkar, and an application-first path to the community.

## View it now

Local server is running:

- **http://localhost:8000** — on this machine
- **http://192.168.1.12:8000** — from another device on the same Wi-Fi

Source: <https://github.com/VoltEdge-Innovation-Community/vic-web>

## Run it yourself

No install and no build step.

```bash
cd vic.relybal.com
python -m http.server 8000
```

Then open <http://localhost:8000>. Use a local server rather than opening `index.html` directly — the 3D code is an ES module and needs HTTP.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home and About views, plus the unlock dialog. |
| `assets/styles.css` | Theme, type, layout and responsive rules. |
| `assets/app.js` | Animation clock, both WebGL objects, navigation and the membership flow. |
| `assets/vendor/three.module.min.js` | Three.js r160, vendored so nothing loads from a CDN at runtime. |
| `assets/voltedge-logo.svg`, `assets/voltedge-mark.svg` | Official vector logo and favicon. |
| `assets/vic.jpg` | VIC card artwork, shown in About and revealed after the unlock. |

No PNG assets are used in the site.

## Controls

| Element | Action |
| --- | --- |
| Home / About | Switches view, updates the URL hash; browser back/forward works. |
| Logo | Returns to Home. |
| Apply for Membership | Opens `https://vic-official.pages.dev/apply` in a new tab. |
| Already applied? Unlock community | Opens the unlock dialog. Reads "Community access ready" once unlocked. |
| Chakkar | Drag with mouse or touch to spin with inertia. Click or tap to pulse. |
| Division strip (Home) | Opens About with that division selected in the 3D orb. |
| Division rows (About) | Selects a division and rotates the orb toward its orbit. |
| Division orb | Drag to rotate. |
| Start the unlock / Run the Chakkar | Opens the unlock dialog from About. |
| Speaker icon | Turns beat audio on or off. Never starts by itself. |
| Motion icon | Switches full/reduced motion; system preference is respected on first visit. |
| Close button / Escape | Closes the dialog. |
| Space / Enter | Taps the Chakkar during the rhythm step. |

## Membership flow

1. **Apply** — the Apply button opens the official application page.
2. **Confirm** — back on the site, the visitor confirms they submitted it. This is self-confirmation only. Nothing is checked, and it does not mean membership was approved.
3. **The Chakkar** — tap on four pulses in time. A missed beat restarts the count with no lockout.
4. **Access** — only then do the VIC card and Join VIC Community button appear, linking to `https://joinvicserver.pages.dev`.

The community link is not in the navigation, footer or hero. Unlocked state is held in `sessionStorage` for the session.

## Notes

- Beat: 100 BPM. Audio is generated with the Web Audio API only after sound is enabled.
- Rendering pauses when a canvas is off-screen or its view/dialog is closed. Pixel ratio is capped to keep lower-powered devices smooth.

## License

MIT. See [LICENSE](./LICENSE). Three.js is included under its own license header.
