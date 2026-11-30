# VIC — website

Site for VoltEdge Innovation Community. Two sections, a playable 3D checkers game in its own part of Home, and an application-first path to the community. Simple interface, no hidden toggles.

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

## Structure

Two navigation sections only: **Home** and **About**.

- **Home** introduces VIC, shows a live device-time timeline, has a distinct **Checkers** section with the 3D board, and lists the four divisions.
- **About** covers what VIC is, mission and vision, the four divisions, peer learning, practical implementation, innovation, collaboration and the VIC card.
- **Checkers** is not a nav page. It sits inside Home as its own section and is reached with **Play checkers**.

There is no other interactive 3D on the site. Only one rich moment: the checkers board. No sound control, no motion control, no floating panels, no grain, no glows, no visible scrollbars. The system `prefers-reduced-motion` setting is respected automatically.

## Checkers game

A full game of American checkers on a real 3D board:

- 12 pieces each, diagonal moves, mandatory captures, multi-jumps and kings.
- Play White against Black. **Casual** is forgiving; **Standard** searches three moves ahead.
- Tap a piece to see its legal destinations, then tap a highlighted square. Multi-jumps play through automatically.
- Drag the board to orbit. Arrow keys also orbit.
- Move, capture, king and win animations.

The Home board is free play. The dialog board is the one that grants access when you win.

## Live timeline

A 24-hour track from 00:00 to 24:00 follows the visitor's device clock. The current time is shown in mono, tabular figures and a small VIC lightning marker sits at the current position. Updates every second.

## Membership flow

1. **Apply** — Apply for Membership opens `https://vic-official.pages.dev/apply` in a new tab.
2. **Confirm** — back on the site, the visitor confirms they submitted it. This is self-confirmation only. Nothing is checked, and it does not mean membership was approved.
3. **Play** — win a match of checkers against Black. Losing just lets you start another game.
4. **Access** — only then do the VIC card and Join VIC Community button appear, linking to `https://joinvicserver.pages.dev`.

The community link is not in navigation or footer. Unlocked state is held in `sessionStorage` for the session.

## Controls

| Element | Action |
| --- | --- |
| Home / About | Switches view and updates the URL hash; browser back/forward works. |
| Logo | Returns to Home. |
| Apply for Membership | Opens the official application page in a new tab. |
| Play checkers | Scrolls to the Checkers section. |
| Already applied? Unlock community | Opens the unlock dialog. Reads community access is open once unlocked. |
| Play White / New game | Starts or restarts a match. |
| Casual / Standard | Sets opponent strength before a match starts. |
| Checkers board | Tap a piece, then a lit square. Drag to orbit. Arrow keys orbit. |
| Play the match | Opens the unlock dialog from About. |
| Close button / Escape | Closes the dialog. |

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home, About, checkers section, live timeline and unlock dialog. |
| `assets/styles.css` | One neutral ramp, one accent, type, layout, 4px spacing and responsive rules. |
| `assets/app.js` | Checkers rules and AI, 3D scene, device-time clock, navigation and membership flow. |
| `assets/vendor/three.module.min.js` | Three.js r160, vendored so nothing loads from a CDN at runtime. |
| `assets/voltedge-logo.svg`, `assets/voltedge-mark.svg` | Official vector logo and favicon. |
| `assets/vic.jpg` | VIC card artwork, shown in About and revealed after the unlock. |

No PNG assets are used in the site. Raster artwork is only used for the original VIC card photo.

## License

MIT. See [LICENSE](./LICENSE). Three.js is included under its own license header.
