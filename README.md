# VIC — website

Site for VoltEdge Innovation Community. Two sections, no games, no hidden toggles, minimal footer.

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

Then open <http://localhost:8000>.

## Structure

Two navigation sections only: **Home** and **About**.

- **Home** introduces VIC, shows a live device-time timeline and the Apply for Membership action.
- **About** contains the VoltEdge Innovation Community description, mission, four divisions, competition-ready wording, tagline and founded year.
- Footer has copyright, founded year, tagline and a LinkedIn link to `https://www.linkedin.com/company/voltedgeic/` opening in a new tab.

No checkers game, no Chakkar, no 3D, no sound control, no motion control, no visible scrollbars. `prefers-reduced-motion` is respected automatically.

## Live timeline

A 24-hour track from 00:00 to 24:00 follows the visitor's device clock. Current time is shown in mono, tabular figures and a small VIC lightning marker sits at the current position. Updates every second.

## Membership flow

1. **Apply** — Apply for Membership opens `https://vic-official.pages.dev/apply` in a new tab.
2. **Confirm** — Already applied? Confirm opens a dialog. The visitor confirms they submitted it. This is self-confirmation only. Nothing is checked and it does not mean membership has been approved.
3. **Access** — only then does Join VIC Community appear, linking to `https://joinvicserver.pages.dev`.

The community link is not in navigation or footer. Confirmation state is held in `sessionStorage` for the session.

## Content

VoltEdge Innovation Community (VIC) is an emerging, student-driven technology and STEM community built around peer-to-peer learning, collaboration, practical exploration and knowledge sharing.

Four divisions: ERS — Electronics & Robotic Systems; CIS — Computing & Intelligent Sciences; EWO — Events, Workshops & Outreach; OOA — Organizational Operations & Administration.

Mission: make technology and STEM more accessible through peer learning, practical education, collaboration and community-driven innovation.

Tagline: Driven by Volts, Defined by Vision.

Founded in 2026.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home, About, live timeline, confirmation dialog, footer. |
| `assets/styles.css` | One neutral ramp, one accent, type, layout, 4px spacing and responsive rules. |
| `assets/app.js` | Two-view navigation, device-time clock and application confirmation. |
| `assets/voltedge-logo.svg`, `assets/voltedge-mark.svg` | Official vector logo and favicon. |

No PNG assets are used in the site.

## License

MIT. See [LICENSE](./LICENSE).
