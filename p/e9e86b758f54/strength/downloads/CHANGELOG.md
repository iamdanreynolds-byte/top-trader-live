# CHANGELOG
- v1.0 (2026-12-05): initial frozen method (METHOD.md).
- v1.0a (2026-12-05 08:17 UK, before any ranking): 2022 replay adds top-vs-bottom quintile and 'bottom-period scores -> next 12m' as the headline test (Renny confirmed 08:15 UK). Pending if <100 tokens scorable.
- v1.0b (2026-12-05 08:17 UK, before any ranking): bottom-signal panel approved by Renny (08:16 UK); capitulation = 6 of 9 within a rolling 4-week window. Added section 12 Macro & liquidity context panel (context only, not in stages).
- v1.0c (2026-12-05 08:18 UK, before any ranking): added section 13 cash-flow quality as side data + tagging rule; weights unchanged.
- v1.0d (2026-12-05 ~09:00 UK, implementation of s1 stablecoin exclusion, no weight change): tokens with 90d daily-return std < 0.6% are excluded as stables/yield receipts (caught USX, YLDS etc. that tag rules missed). Listed in data/excluded_price_stable.json.
- v1.0e (2026-12-05 ~09:40 UK, data fallback, no weight change): Bull Readiness positioning uses HL 7d mean funding where fundingHistory was fetched; otherwise the current hourly funding from the daily HL snapshot (labelled 'current hourly'), until 7 days of snapshots accrue. Gateway fundingHistory was ~10s/call this morning.

## 2026-12-05 09:06 UK: published live
Renny approved at 08:57 UK. Page is at https://wsa-desk.github.io/top-trader-live/p/e9e86b758f54/strength.html, with data under strength/data/. Strength tab added to the shared nav (v4chrome.js, v4app.js). The v4e CSS block makes 8 tabs fit: app.css, v4chrome.css, theme.css, and the source copies in site_v3_preview/web. Added a caveat banner (research, not advice; LOW confidence). Method and weights unchanged. To push data: scripts/publish_site.sh.

## v1.2 — LIVE (built 10:20–10:50 UK as PREVIEW; approved by Renny 10:53 UK; published 5 Dec 2026, see end of entry)
- Renny approved this at 10:18 UK: "yes build v1.2 in preview, test first". The live page, site/ and the daily/weekly routines are untouched and still on v1.0. publish_site.sh was not run.
- METHOD_v1_2.md was frozen at 10:31 UK, before testing. The sha256 values are in METHOD_v1_2.sha256 (Appendix A, the indicator test definitions, was added before any test ran).
- The "N of 9 lit" count is replaced by four statuses: (a) Capitulation seen, (b) Absorption seen, (c) Trend repair, (d) Alt rotation (BROAD/NARROW/NONE). It also adds a de-duplicated price-family vote (200W, Mayer and breadth count as one).
- New free data: Coin Metrics community (2010 onwards); checkonchain public charts (SOPR, realised loss, supply in profit, STH cost basis, True Market Mean, miner cost); FRED reserves, SOFR−IORB, SRF, 2y, NFCI, 5y breakeven and DTWEXBGS; Treasury daily TGA; Deribit DVOL and 25d skew; CFTC TFF; CME basis; OI in BTC terms and OI-weighted funding across Binance, Bybit, OKX and HL; stablecoin net issuance; MSTR mNAV (quoted); unlocks for the next 30 days.
- Backtest: reports/v1_2_backtest_20261205.md, covering the 2015, 2018 and 2022 lows plus the 2020 stress case. Confidence is LOW (n = 3). Absorption, trend repair and most macro inputs failed the frozen false-alarm rule and moved to Details. MVRV ≤ p10 was the strongest input (3 of 3 lows, 0 false alarms).
- Preview: site_v1_2_preview/ (served locally only). Screenshots are in preview_shots/v1_2/. Scripts are in scripts/v1_2/. Data is in data_v1_2/ and raw_v1_2/.
- LIVE SWAP (Renny 10:53 UK): statuses shown are (a) Capitulation seen, (b) 20W reclaim after the low (replaces the trend-repair slot; its backtest used hindsight on the low), (c) Alt rotation (description only), (d) Price family. Absorption and the old trend repair moved to Details tagged "failed test". MVRV ≤ 10th percentile kept as the best single input.
- v1.2.1 PAPER: stricter capitulation (MVRV leg only), logged daily in data_v1_2/paper_v1_2_1_log.csv from 2026-12-05, judged on new data only, shown only as a "paper test" line in Details.
- Wiring (no routine prompt change): daily_snapshot.sh now calls scripts/v1_2/daily_v1_2.sh; weekly_rescore.sh calls scripts/v1_2/weekly_v1_2.sh; publish_site.py also ships METHOD_v1_2.md. All steps non-fatal. Pre-change backup: backups/site_pre_v1_2_20261205_1054.tar.gz.
- Page fix: scroll-margin-top 84px on all anchored sections and extra bottom padding on mobile so the fixed nav no longer covers the section.
