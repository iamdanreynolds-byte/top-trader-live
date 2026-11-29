# Top Trader Live — UX/UI brief (29 Nov 2026)

Outcome first: a visitor should know, in five seconds, what graded wallets are doing now and whether there is a desk call to act on. Everything else is one click away. Desk and Grok $200 bot data only — never personal book, PnL, equity or wallets.

## Inspo, and what we took

- **Linear / Vercel**: near-black canvas, hairline borders, one accent, tight type, generous quiet space, micro-motion on every control. No chrome for its own sake.
- **Stripe dashboards**: clear page purpose, tooltips on every metric, tables that sort and filter, status as a chip not a paragraph.
- **Hyperliquid / HyperDash**: live chip, dense numbers in mono, long/short as a semantic colour, the book feels alive without blinking.
- **Nansen / Arkham**: wallet identity as a first-class object (name, grade, hold style), filters before the grid.
- **DefiLlama**: scannable tables, plain-English notes, no decorative junk.

## Information architecture

| Page | Job | On the screen |
|---|---|---|
| **Home** | The decision | One sentence on the crowd, compass for majors, today’s 3–5 calls, four score KPIs, one lesson. Then stop. |
| **Live Calls** | Act | Full call table (filter/sort), alerts, copy queue, record. |
| **Traders** | Who holds what | Roster, open positions (filter/sort), lean, style map, heatmap. |
| **Systems** | Does it work? | Scorecard, rules vs R, edge, backtest, bot, health. In-page segments, not a long scroll of everything. |
| **Learn** | Understand | Lessons, “how to read this”, glossary with a tooltip on every term. |

## Visual system — Midnight Gold

- Background `#0A0E1A`. Surfaces `#12182A` / `#171E33`. Hairlines `rgba(212,175,55,0.14)`.
- Gold `#D4AF37` for brand, key figures, focus. Cyan `#00E5FF` for live / long / interactive. Burgundy `#8B1E3F` (text `#E85A7A`) for short / negative.
- Type: Instrument Sans 14/16/20/28/40, IBM Plex Mono for figures. 8px grid. 16px card radius. Max width 1180.
- Motion (off when `prefers-reduced-motion`): 180ms hover, 90ms press, 500ms page entrance, count-ups, needle ease, sliding segment thumb. Never block a read on an animation.
