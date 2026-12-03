(async function () {
  const { get, fmt, esc } = WSA;
  const files = ["desk.json", "charts.json", "backtest.json", "whales.json", "insights.json"];
  const [desk, ...rest] = await Promise.all([get("desk.json"), ...files.slice(1).map((f) => get(f)), get("glance.json", true)]);
  const glance = rest[rest.length - 1]; const L = Ledger(desk);
  const ex = desk.audit.excluded;
  const st = [...files.map((f, i) => [f, (i ? rest[i - 1] : desk) || {}, 6 * 3600e3]), ["glance.json (live)", glance || {}, 3 * 3600e3]].map(([f, d, lim]) => { const age = Date.now() - (d.asOf || d.at || 0); return `<tr><td class="mono">${f}</td><td>${fmt.uk(d.asOf || d.at)}</td><td>${esc(d.__host || "")}</td><td>${age > lim ? '<span class="stale-tag">stale</span>' : '<span class="up">ok</span>'}</td></tr>`; }).join("");
  document.getElementById("m").innerHTML = `
  <div class="card"><h2>What counts as a call</h2><p>Only calls posted to the WSA Trade Desk Telegram channel. If it has an entry and a stop on this site, it was posted and you could take it. Everything else is either a <b>paper idea</b> (logged, never posted, shown greyed in Record › Paper after it resolves) or <b>whale activity</b> (plain words in Whales and Insights, no levels).</p>
  <p>Today: ${L.n} posted calls, ${L.closed} closed, ${L.open} open. Not counted: ${ex.map((e) => esc(e.why)).join("; ")}.</p></div>
  <div class="card" style="margin-top:14px"><h2>How calls are scored</h2>${desk.rules.map((r) => `<p><b>${r.v} · ${esc(r.name)}</b> <span class="muted">(${esc(r.from)} → ${esc(r.to || "now")})</span><br>${esc(r.text)}</p>`).join("")}
  <p>Each call is scored with the rule it was posted under, so the record matches what the call told you to do. R = profit in units of the original stop distance, after 0.12% round-trip costs. % figures = R × risk per call, added up (not compounded). Open calls are marked at the price when the data was built and are shown separately from closed ones. Proven needs 30+ closed calls and a 95% range above 0.</p></div>
  <div class="card" style="margin-top:14px" id="changelog"><h2>Rule changelog</h2><table><tbody>${desk.changelog.map(([d, t]) => `<tr><td class="mono muted" style="white-space:nowrap">${esc(d)}</td><td>${esc(t)}</td></tr>`).join("")}</tbody></table></div>
  <div class="card" style="margin-top:14px" id="api"><h2>API</h2><p>Static JSON, free to read. Same files the pages use.</p><table><tbody>
   <tr><td class="mono">data/desk.json</td><td>Posted-call ledger (every call, rule, entry, original stop, current stop, status, R / open R, whale status), headline stats, random-entry baseline, paper ideas, rules and changelog.</td></tr>
   <tr><td class="mono">data/charts.json</td><td>Candles around the last 20 calls ([unix s, o, h, l, c]).</td></tr>
   <tr><td class="mono">data/backtest.json</td><td>Frozen backtest BT-1: stats, BTC split, walk-forward, random-wallet baseline, band.</td></tr>
   <tr><td class="mono">data/whales.json</td><td>Core wallets: copy record, style, live calls, positions.</td></tr>
   <tr><td class="mono">data/insights.json</td><td>Odds board, flips, liquidations, P&amp;L, most traded, tilt, crowding, lessons.</td></tr>
   <tr><td class="mono">data branch: glance.json</td><td>Live compass (raw.githubusercontent.com/wsa-desk/top-trader-live/data/glance.json).</td></tr></tbody></table></div>
  <div class="card" style="margin-top:14px" id="status"><h2>Status</h2><table><thead><tr><th>File</th><th>As of (UK)</th><th>Served from</th><th></th></tr></thead><tbody>${st}</tbody></table><p class="note">A panel whose data is older than its limit shows a "stale" tag instead of pretending to be live.</p></div>
  <div class="card" style="margin-top:14px"><h2>Preview review flags</h2><p class="muted">Each proposal can be switched off: add <span class="mono">?off=P1</span> (comma-separate several) to any page. <a href="?off=">Reset</a>.</p><table><tbody>${Object.entries(WSA_FLAGS).map(([k, v]) => `<tr><td class="mono">${k}</td><td>${v.on ? '<span class="up">on</span>' : '<span class="muted">off</span>'}</td><td>${esc(v.what)}</td></tr>`).join("")}</tbody></table></div>`;
  if (location.hash) setTimeout(() => { const el = document.querySelector(location.hash); if (el) el.scrollIntoView(); }, 50);
})();
