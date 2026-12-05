# CHANGELOG
- v1.0 (2026-12-05): initial frozen method (METHOD.md).
- v1.0a (2026-12-05 08:17 UK, before any ranking): 2022 replay adds top-vs-bottom quintile and 'bottom-period scores -> next 12m' as the headline test (Renny confirmed 08:15 UK). Pending if <100 tokens scorable.
- v1.0b (2026-12-05 08:17 UK, before any ranking): bottom-signal panel approved by Renny (08:16 UK); capitulation = 6 of 9 within a rolling 4-week window. Added section 12 Macro & liquidity context panel (context only, not in stages).
- v1.0c (2026-12-05 08:18 UK, before any ranking): added section 13 cash-flow quality as side data + tagging rule; weights unchanged.
- v1.0d (2026-12-05 ~09:00 UK, implementation of s1 stablecoin exclusion, no weight change): tokens with 90d daily-return std < 0.6% are excluded as stables/yield receipts (caught USX, YLDS etc. that tag rules missed). Listed in data/excluded_price_stable.json.
- v1.0e (2026-12-05 ~09:40 UK, data fallback, no weight change): Bull Readiness positioning uses HL 7d mean funding where fundingHistory was fetched; otherwise the current hourly funding from the daily HL snapshot (labelled 'current hourly'), until 7 days of snapshots accrue. Gateway fundingHistory was ~10s/call this morning.
