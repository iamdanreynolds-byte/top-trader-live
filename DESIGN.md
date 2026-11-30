# Wall Street Alpha Trading Desk — UX/UI brief (29 Nov 2026)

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

---

# Round 3 (30 Nov 2026) — channel truth and the Terminal system

Approved by Renny on 30 Nov 2026 (items A1–A20 of the audit). This section overrides anything above that conflicts.

## Channel truth (A1–A4)
- **Official = a Trade Desk channel post with a Telegram message id.** Nothing else. The 28 Nov backfill events were marked "not sent" by the logger and are tracked ideas.
- **Every open official call shows on Calls and Desk until it resolves**, whatever day it was sent. Resolved official calls show for 48 hours, then live on Record.
- **The record counts posted calls only** (`record.json`, built by `live_site_notes/site_truth.py`).
- **Status comes from the desk scorer only** (`calibration/scores.json`, first passage on 5-minute candles: +2R or the stop, stop wins a tie, 7-day timeout, 0.12% costs, unfilled in 48h = void). The site never resolves a call from the last price.

## Entry status (A5–A7)
- Enter now: posted less than 2 hours ago, price no more than 0.5R in favour or 0.3R against the entry, on a quote under 120 seconds old. If the quote fetch fails the quotes are cleared and nothing is marked Enter now.
- Each card shows its own reward to risk. No fixed "+2R target" copy.
- Market entries only. No resting-order wording anywhere public (the sanitiser strips it, along with any personal sizing text).

## Tokens (A10)
- Palette: bg `#07090C`, surface `#0E1218`, line `#1E252E`, text `#E6EDF3`, muted `#8B9AAB`, up `#00FF9C`, down `#FF6A00`.
- Accent `#FFD60A` (`--enter`) is used for **Enter now only**. `--gold`, `--cyan`, `--warn` are now neutral aliases.
- `#6A7684` is retired for text (contrast fail); `--sub` now equals muted.
- Type scale 12 / 14 / 16 / 20 / 28 px. Spacing on an 8px grid (`--s1` 8 … `--s5` 48).

## Desk page order (A9)
Status line → one-sentence desk note → the call (or the open calls) → what would change our mind → record line → positioning → how this works.

## Desk-note tone (A12)
Plain sentences, numbers, no selling adjectives, no exclamation marks, no "smart money". Say what is open, what would make us wrong, and what the record says.
- Before: "Smart money is piling into shorts — the desk sees a huge opportunity!" After: "Graded wallets are net short the majors, most heavily in ETH."
- Before: "Live call! Get in now." After: "One channel call is open for entry: XRP short."

## Don't-build list (A19)
No news feed, no indicator stacks, no PnL leaderboards, no chatbot. (The unverified Binance lead-trader table was trimmed from Record → Health.)

## Brand hold (A18)
No WSA brand tie-in on the site until 30 posted calls have resolved.

## Data (A15, A17, A20)
- Graded-wallet actions are archived append-only on the box (`live_site_notes/wallet_actions_archive.jsonl`).
- The site stays public; the sanitiser strips personal sizing and resting-order wording upstream.
- The data branch keeps history (normal commits, `force_push_ok: false`).

## Pages
Desk (`index.html`) · Calls · Wallets (`traders.html`) · Record (`systems.html`) · Method (`learn.html`). `positions.html` redirects to Wallets.
