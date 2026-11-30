# VIC — website

Site for VoltEdge Innovation Community. Two sections, a playable 3D checkers game, and an application-first path to the community.

## View it now

Local server is running:

- **http://localhost:8000** — on this machine
- **http://192.168.1.12:8000** — from another device on the same Wi‑Fi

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
| `assets/app.js` | Checkers rules and AI, both WebGL scenes, navigation and the membership flow. |
| `assets/vendor/three.module.min.js` | Three.js r160, vendored so nothing loads from a CDN at runtime. |
| `assets/voltedge-logo.svg`, `assets/voltedge-mark.svg` | Official vector logo and favicon. |
| `assets/vic.jpg` | VIC card artwork, shown in About and revealed after the unlock. |

No PNG assets are used in the site.

## Checkers game

A full game of American checkers on a real 3D board:

- 12 pieces each, diagonal moves, mandatory captures, multi-jumps and kings.
- Play White against Black. **Casual** is deliberately forgiving; **Standard** searches three moves ahead.
- Tap a piece to see its legal destinations, then tap a highlighted square. Multi-jumps play through automatically.
- Drag the board to orbit. Arrow keys also orbit.
- Move, capture and win animations, with optional sound.

The board on Home is free play. The board inside the unlock dialog is the one that grants access when you win.

## Controls

| Element | Action |
| --- | --- |
| Home / About | Switches view, updates the URL hash; browser back/forward works. |
| Logo | Returns to Home. |
| Apply for Membership | Opens `https://vic-official.pages.dev/apply` in a new tab. |
| Already applied? Unlock community | Opens the unlock dialog. Reads "Community access ready" once unlocked. |
| Play White / New game | Starts or restarts a match. |
| Casual / Standard | Sets the opponent strength before a match starts. |
| Checkers board | Tap a piece, then a lit square. Drag to orbit. |
| Division strip (Home) | Opens About with that division selected in the 3D orb. |
| Division rows (About) | Selects a division and rotates the orb toward its orbit. |
| Division orb | Drag to rotate. |
| Start the unlock / Play the match | Opens the unlock dialog from About. |
| Speaker icon | Turns move and capture sounds on or off. Never starts by itself. |
| Motion icon | Switches full/reduced motion; system preference is respected on first visit. |
| Close button / Escape | Closes the dialog. |

## Membership flow

1. **Apply** — the Apply button opens the official application page.
2. **Confirm** — back on the site, the visitor confirms they submitted it. This is self-confirmation only. Nothing is checked, and it does not mean membership was approved.
3. **Play** — win a match of checkers against Black. Losing just lets you start another game.
4. **Access** — only then do the VIC card and Join VIC Community button appear, linking to `https://joinvicserver.pages.dev`.

The community link is not in the navigation, footer or hero. Unlocked state is held in `sessionStorage` for the session.

## Notes

- The game runs on a shared animation loop. Rendering pauses when a canvas is off-screen or its view/dialog is closed.
- Pixel ratio is capped and reduced motion shortens animations for lower-powered devices.
- The card artwork in About is intentionally obscured until the unlock is finished.

## License

MIT. See [LICENSE](./LICENSE). Three.js is included under its own license header.
