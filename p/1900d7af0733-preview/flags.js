/* Review flags (3 Dec 2026). Every proposal is ON in this preview and can be switched off one at a time:
   add ?off=P1,P4 to any URL (remembered for the tab) or edit this file. ?off= with nothing resets. */
window.WSA_FLAGS = {
  P1: { on: true, what: "Calls home: one live-call card (or the last closed call + result). Off = all open calls listed on the home page." },
  P2: { on: true, what: "Record: one reconciling ledger + last 20 calls drawn on candle charts. Off = no candle charts (tables only)." },
  P3: { on: true, what: "Insights: compass hero with change since yesterday and since 28 Nov. Off = plain compass table." },
  P4: { on: true, what: "Insights: crowding block (big-book lean, funding, nearby liquidation clusters)." },
  P5: { on: true, what: "Whales: core wallets only, copy record + style + holdings (no raw P&L ranking). Off = also link the full leaderboard on the live site." },
  P6: { on: true, what: "Insights: 3-5 data-backed lessons." },
  P7: { on: true, what: "Dropped from nav: Map, non-core wallets, calendar, rising stars, exit warning, generic charts, bot page. Off = links to the archived live pages in the footer." },
  P8: { on: true, what: "Insights fun blocks: odds board, 24h flips, rekt meter, P&L ticker, most traded, tilt watch, biggest win/loss, hour heatmap." }
};
(function () {
  const q = new URLSearchParams(location.search);
  if (q.has("off")) sessionStorage.setItem("wsa.off", q.get("off"));
  (sessionStorage.getItem("wsa.off") || "").split(",").filter(Boolean).forEach((k) => { if (WSA_FLAGS[k]) WSA_FLAGS[k].on = false; });
  window.flag = (k) => !!(WSA_FLAGS[k] && WSA_FLAGS[k].on);
})();
