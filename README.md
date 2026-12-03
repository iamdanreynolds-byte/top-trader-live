# Wall Street Alpha Trading Desk

Public dashboard: [live page](https://wsa-desk.github.io/top-trader-live/p/e9e86b758f54/).

- `main` is the static page (HTML/JS/CSS). It is only updated when the design or code changes. Never force-pushed.
- The `data` branch holds `snapshot.json`, `live.json` and `edge.json`. The page polls those files. That branch is force-pushed so it keeps no history.

3 Dec 2026 (site pass): Home/Calls say "Trade Desk calls" (the posted Telegram calls) and the Calls "Ideas" tab is "Not posted"; new Grok bot page (bot.html, data: bot_monitor.json from bot_monitor/build_bot_monitor.py); Core tab can show display-only "NEW" wallets (core_wallets/core_display_extra.json); leaderboard leaves out vaults, HLP, vault operators, market makers and non-trading holders (leaderboard/build_leaderboard.py).
