# Vatora — Building Energy Intelligence

Vatora finds energy waste in a building's hourly meter data and turns it into a receipt with an owner, a price in manat and the evidence. Everything runs in the browser: no server, no AI service, and the data never leaves the computer.

Built for the **Energy & AI Hackathon** (BHOS, 11 December 2026, "Söndür, Qazan!").

## Run it

Needs Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173 with hot reload
npm run build      # production build into docs/
npm run preview    # serve the built docs/ on http://localhost:4173
```

`docs/` is the built site, committed with the source. It is fully static, uses relative paths and hash routing, and bundles its fonts, so it works offline and on any static host.

**Deploy to GitHub Pages:** push the repo, then in GitHub go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/docs`. After any code change run `npm run build` and commit `docs/` again.

## Before the demo

- **Team names:** edit `src/content/team.js`. Leave `name` empty to show the role only.
- **Landing page copy:** `src/content/landing.js` (AZ / EN / RU).
- **Tariff, CO₂ factor, COP, boiler efficiency:** Settings page in the app, or the defaults in `DEFAULT_CFG` in `src/store.jsx`.

## Where things live

| Path | What it is |
| --- | --- |
| `src/core/` | Analysis engine, Excel/CSV reader, demo data, translations, exports. **Ported unchanged** from the original single-file app, so results are identical. |
| `src/core/engine.js` | Energy twin (temperature × occupancy × hour), episode detection, cause fingerprints |
| `src/core/solutions.js` | Prevention measures, plan maths, "where & when" analysis |
| `src/core/export.js` | PDF (print) and native `.xlsx` exports |
| `src/store.jsx` | App state; persists to `localStorage` under the original `nebz.*` keys, so saved settings and receipt statuses carry over |
| `src/pages/Landing.jsx` | Public landing page: hero with live numbers, how it works, findings, safety, team, CTA |
| `src/pages/Login.jsx` | Local account (password hashed with SHA-256, stored only in this browser) and demo entry |
| `src/app/` | The app: Overview, Receipts, Solutions, Equipment, Zones, Reports, Data, Settings, Assistant |
| `src/charts.jsx` | SVG/canvas charts and the isometric building |
| `src/ui.jsx` | Shared components: buttons, tabs, panels, modal, reveal-on-scroll, hash router |
| `src/index.css` | Design tokens, texture, motion |

Routes (hash based): `#/` landing, `#/login`, `#/app/<page>/<tab>`, for example `#/app/receipts/1`.

## Design system

"Energy ledger": editorial layout, receipts styled like bills, 1px hairlines and graph-paper grid instead of heavy shadows.

| Token | Hex | Use |
| --- | --- | --- |
| `--bg-primary` | `#F2EEE6` | paper, 60% |
| `--bg-surface` | `#FBF9F5` | panels |
| `--text-primary` | `#14212C` | ink (14.1:1) |
| `--text-muted` | `#56636E` | secondary text (5.3:1) |
| `--accent` | `#0B3B4F` | petrol, 30% (10.4:1) |
| `--signal` | `#F2B705` | volt highlight, 10% |
| `--waste` | `#B83A22` | waste figures (5.0:1) |
| `--ok` | `#1E7A4F` | savings (4.6:1) |

Fonts (bundled via Fontsource, all cover ə, ğ, ı and Cyrillic): **Literata** for headlines and figures, **Onest** for interface text, **JetBrains Mono** for IDs and data labels.

Motion uses `cubic-bezier(0.16, 1, 0.3, 1)` and respects `prefers-reduced-motion`.

## Data input

Drop the hourly consumption Excel/CSV (and optionally the equipment list) on the **Data** page. Columns are recognised automatically: date/time, hour, kWh, outdoor temperature, occupancy, day type. If a column is misread, fix it under **Data → Columns** and recalculate.

Zone occupancy on the **Zones** page is simulated from the building's turnstile count, because the hackathon file has no floor or zone data.
