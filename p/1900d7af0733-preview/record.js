(async function () {
  const { get, fmt, logo, esc, whaleWord, countUp } = WSA;
  const [desk, bt, charts] = await Promise.all([get("desk.json"), get("backtest.json"), get("charts.json")]);
  const L = Ledger(desk); let risk = 1;
  const foot = `n=${L.n} posted calls · rules R1→${esc(desk.ruleVersion)} · as of ${fmt.uk(desk.asOf)} UK`;
  function stats() {
    const S = document.getElementById("stats");
    S.innerHTML = [
      ["Net result", `<span class="${fmt.cls(L.netR)}" data-k="netPct">${fmt.pct(L.pct(risk))}</span>`, `<span data-k="netR">${fmt.R(L.netR)}</span> · closed + open at today's price`],
      ["Closed calls", `<span class="${fmt.cls(L.closedR)}" data-k="closedR">${fmt.R(L.closedR)}</span>`, `<span data-k="closedN">${L.closed}</span> closed · ${fmt.pct(L.closedR * risk)}`],
      ["Open calls (at mark)", `<span class="${fmt.cls(L.openR)}" data-k="openR">${fmt.R(L.openR)}</span>`, `<span data-k="openN">${L.open}</span> open · can still change`],
      ["Win rate", `<span data-k="winRate">${L.winRate == null ? "–" : L.winRate.toFixed(0) + "%"}</span>`, `${L.wins} of ${L.closed} won · ${L.be}% needed to break even`],
      ["Avg win / avg loss", `<span class="up">${fmt.R(L.avgWin)}</span> / <span class="down">${fmt.R(L.avgLoss)}</span>`, "closed calls, after 0.12% costs"],
      ["Avg per closed call", `<span data-k="avgR">${fmt.R(L.avgR)}</span>`, `95% range ${fmt.R(L.ci[0])} to ${fmt.R(L.ci[1])}`],
      ["Max drawdown", `<span class="down" data-k="maxDD">${fmt.R(L.maxDD)}</span>`, `${fmt.pct(L.maxDD * risk)} at ${risk}% risk · closed calls`],
      ["Vs random timing", `<span data-k="basePct">${L.base.percentile}%</span>`, `of random-entry runs did worse (median ${fmt.R(L.base.median, 1)})`]
    ].map(([k, v, s]) => `<div class="card stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join("");
    document.getElementById("proof").innerHTML = `<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b style="color:var(--hi)"><span data-k="proofN">${L.closed}</span>/${L.proofN} closed calls before we call this an edge</b><span class="muted" style="font-size:13px">Proven needs 30+ closed and the 95% range above 0</span></div><div class="proof" style="margin-top:10px"><i style="width:${Math.min(100, 100 * L.closed / L.proofN)}%"></i></div><p class="note">${foot}. ${L.ok ? "" : "<b class='down'>Totals check failed</b>"}</p>`;
  }
  document.querySelectorAll("#risk button").forEach((b) => b.onclick = () => { risk = +b.dataset.r; document.querySelectorAll("#risk button").forEach((x) => x.setAttribute("aria-pressed", x === b)); stats(); });
  stats();
  /* ----- live tab ----- */
  const open = desk.calls.filter((c) => c.status === "open").sort((a, b) => b.postedAt - a.postedAt);
  const closed = desk.calls.filter((c) => c.status === "closed").sort((a, b) => b.closedAt - a.closedAt);
  const row = (c) => `<tr><td>${logo(c.coin).replace('class="logo"', 'class="logo" style="width:22px;height:22px;vertical-align:middle;margin-right:6px"')}<b>${fmt.coin(c.coin)}</b> <span class="badge ${c.side === "LONG" ? "b-long" : "b-short"}">${c.side}</span></td>`;
  let h = `<h2 id="open">Open calls <span class="muted" style="font-size:14px">(${open.length}) · exit when the whale exits</span></h2><div class="card scroll" style="padding:0"><table><thead><tr><th>Call</th><th class="hide-m">Posted</th><th class="r">Entry</th><th class="r">Stop now</th><th class="r">Price</th><th class="r">R now</th><th>Whale</th></tr></thead><tbody>` +
    open.map((c) => { const w = whaleWord[c.whale] || ["Target/stop rule", "b-grey"]; return row(c) + `<td class="muted hide-m">${fmt.uk(c.postedAt)}</td><td class="r">${fmt.px(c.entry)}</td><td class="r">${fmt.px(c.stopNow)}</td><td class="r">${fmt.px(c.mark)}</td><td class="r ${fmt.cls(c.Rlive)}">${fmt.R(c.Rlive)}</td><td><span class="badge ${w[1]}">${w[0]}</span></td></tr>`; }).join("") +
    `</tbody></table></div><p class="note">Open R is at the price when this page was built (${fmt.uk(desk.asOf)} UK), after costs. It is not banked.</p>`;
  h += `<h2 style="margin-top:22px">Closed calls <span class="muted" style="font-size:14px">(${closed.length})</span></h2><div class="card scroll" style="padding:0"><table><thead><tr><th>Call</th><th class="hide-m">Posted</th><th>Closed</th><th class="hide-m">Rule</th><th class="r">Entry</th><th class="r">Exit</th><th class="r">Result</th></tr></thead><tbody>` +
    closed.map((c) => row(c) + `<td class="muted hide-m">${fmt.uk(c.postedAt)}</td><td class="muted">${fmt.uk(c.closedAt)}</td><td class="hide-m">${c.rule}</td><td class="r">${fmt.px(c.entry)}</td><td class="r">${fmt.px(c.exitPx)}</td><td class="r ${fmt.cls(c.R)}"><b>${fmt.R(c.R)}</b></td></tr>`).join("") + `</tbody></table></div>`;
  h += `<h2 style="margin-top:22px">Cumulative R</h2><div class="card">${curveSvg()}</div>`;
  if (flag("P2")) h += `<h2 style="margin-top:22px">Last ${Math.min(20, desk.calls.length)} calls on the chart</h2><p class="muted" style="margin-top:-4px">Gold dashed = entry, red = original stop, white = exit or current price. EMA 9 cyan, EMA 20 white.</p><div class="grid g2" id="charts"></div>`;
  h += `<p class="note">${foot}. Not counted: ${desk.audit.excluded.map((e) => esc(e.why)).join("; ")}. See <a href="method.html">Method</a>.</p>`;
  document.getElementById("live").innerHTML = h;
  function curveSvg() {
    const pts = [[desk.stats.since, 0], ...desk.stats.curve.map((p) => [p[0], p[1]]), [desk.asOf, L.netR]]; const W = 800, H = 180, P = 20;
    const t0 = pts[0][0], t1 = pts[pts.length - 1][0], ys = pts.map((p) => p[1]), lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
    const X = (t) => P + (W - 2 * P) * (t - t0) / (t1 - t0 || 1), Y = (v) => H - P - (H - 2 * P) * (v - lo) / (hi - lo || 1);
    const closedPts = pts.slice(0, -1).map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");
    const last = pts[pts.length - 2];
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Cumulative R"><line x1="${P}" x2="${W - P}" y1="${Y(0)}" y2="${Y(0)}" stroke="#2A3340" stroke-dasharray="4 4"/><polyline fill="none" stroke="#E6EDF3" stroke-width="2" points="${closedPts}"/><line x1="${X(last[0])}" y1="${Y(last[1])}" x2="${X(t1)}" y2="${Y(L.netR)}" stroke="#FFD60A" stroke-width="2" stroke-dasharray="5 4"/><text x="${W - P}" y="${Y(L.netR) - 6}" fill="#FFD60A" font-size="12" text-anchor="end">${fmt.R(L.netR)} incl. open</text><text x="${X(last[0])}" y="${Y(last[1]) + 16}" fill="#8B9AAB" font-size="12">${fmt.R(L.closedR)} closed</text></svg><p class="note">White = closed calls in order of closing. Gold dashed = open calls marked at today's price.</p>`;
  }
  /* candle charts, Midnight Gold palette */
  function ema(v, n) { const k = 2 / (n + 1); let e = v[0]; return v.map((x) => (e = x * k + e * (1 - k))); }
  function drawChart(el, c) {
    const k = (charts.charts[c.id] || {}).k || []; if (!k.length || !window.LightweightCharts) { el.innerHTML = '<p class="muted" style="padding:20px">No candles cached for this coin.</p>'; return; }
    const ch = LightweightCharts.createChart(el, { height: 220, layout: { background: { color: "#0A0E1A" }, textColor: "#9AA4B2", fontSize: 11 }, grid: { vertLines: { color: "#141A2A" }, horzLines: { color: "#141A2A" } }, timeScale: { timeVisible: true, borderColor: "#1E2536" }, rightPriceScale: { borderColor: "#1E2536" }, handleScroll: false, handleScale: false });
    const s = ch.addCandlestickSeries({ upColor: "#D4AF37", downColor: "#8B1E3F", borderUpColor: "#D4AF37", borderDownColor: "#8B1E3F", wickUpColor: "#D4AF37", wickDownColor: "#8B1E3F" });
    s.setData(k.map((b) => ({ time: b[0], open: b[1], high: b[2], low: b[3], close: b[4] })));
    const cl = k.map((b) => b[4]);
    [[9, "#00E5FF"], [20, "#FFFFFF"]].forEach(([n, col]) => { const e = ema(cl, n); ch.addLineSeries({ color: col, lineWidth: 1, priceLineVisible: false, lastValueVisible: false }).setData(k.map((b, i) => ({ time: b[0], value: e[i] }))); });
    s.createPriceLine({ price: c.entry, color: "#D4AF37", lineStyle: 2, lineWidth: 1, title: "entry" });
    s.createPriceLine({ price: c.stop0, color: "#8B1E3F", lineStyle: 0, lineWidth: 1, title: "stop" });
    const ex = c.status === "closed" ? c.exitPx : c.mark; if (ex) s.createPriceLine({ price: ex, color: "#FFFFFF", lineStyle: 1, lineWidth: 1, title: c.status === "closed" ? "exit" : "now" });
    const near = (t) => { let best = k[0][0]; for (const b of k) if (b[0] <= t / 1000) best = b[0]; return best; };
    const m = [{ time: near(c.postedAt), position: c.side === "LONG" ? "belowBar" : "aboveBar", color: "#D4AF37", shape: c.side === "LONG" ? "arrowUp" : "arrowDown", text: "posted" }];
    if (c.status === "closed") m.push({ time: near(c.closedAt), position: "aboveBar", color: "#FFFFFF", shape: "circle", text: fmt.R(c.R, 1) });
    s.setMarkers(m.sort((a, b) => a.time - b.time)); ch.timeScale().fitContent();
  }
  if (flag("P2")) {
    const host = document.getElementById("charts");
    desk.calls.slice(-20).reverse().forEach((c) => {
      const res = c.status === "closed" ? `<b class="${fmt.cls(c.R)}">${fmt.R(c.R)}</b>` : `<span class="${fmt.cls(c.Rlive)}">${fmt.R(c.Rlive)} open</span>`;
      host.insertAdjacentHTML("beforeend", `<div class="card chart-card"><div style="display:flex;justify-content:space-between;margin-bottom:8px"><span><b style="color:var(--hi)">${fmt.coin(c.coin)}</b> <span class="badge ${c.side === "LONG" ? "b-long" : "b-short"}">${c.side}</span> <span class="muted" style="font-size:12px">${fmt.uk(c.postedAt)} · ${(charts.charts[c.id] || {}).tf || ""}</span></span>${res}</div><div class="chart" data-id="${esc(c.id)}"></div></div>`);
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); drawChart(e.target, desk.calls.find((c) => c.id === e.target.dataset.id)); } }), { rootMargin: "200px" });
    const go = () => host.querySelectorAll(".chart").forEach((el) => io.observe(el));
    if (window.LightweightCharts) go(); else window.addEventListener("load", go);
  }
  /* ----- backtest tab ----- */
  const B = bt; const g = B.btc2x2;
  const cell = (k) => `<td class="r ${fmt.cls(g[k].avgR)}">${fmt.R(g[k].avgR)}<div class="muted" style="font-size:11px">n=${g[k].n}</div></td>`;
  const rw = B.randomWallet;
  document.getElementById("bt").innerHTML = `<div class="card"><p class="kicker">${esc(B.version)} · rules box</p><p style="margin:0">${esc(B.rules)}</p><p class="note">Signals ${fmt.uk(B.window[0], { hour: undefined, minute: undefined, year: "numeric" })} to ${fmt.uk(B.window[1], { hour: undefined, minute: undefined, year: "numeric" })}. Same exit as live rule R2. Source file: ${esc(B.source)}.</p></div>
    <div class="grid g4" style="margin-top:14px">${[["Trades", B.n, `${B.independent} independent bets (coin+side+day)`], ["Avg per trade", fmt.R(B.avgR), `95% range ${fmt.R(B.ci[0])} to ${fmt.R(B.ci[1])}`], ["Profit factor", B.pf, `win rate ${B.win}%`], ["Max drawdown", fmt.R(B.maxDD, 1), `total ${fmt.R(B.totalRw, 1)}`], ["Sharpe (1% risk)", B.sharpe, "daily, annualised"], ["Sortino (1% risk)", B.sortino, "daily, annualised"], ["Without best 5 trades", fmt.R(B.avgExTop5), "edge rests on a few runners"], ["Verdict", "Not proven", "range touches 0"]].map(([k, v, s]) => `<div class="card stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join("")}</div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>BTC trend split (all $2M+ signals)</h3><table><thead><tr><th></th><th class="r">BTC up</th><th class="r">BTC down</th></tr></thead><tbody><tr><td>Long</td>${cell("long|BTC up")}${cell("long|BTC down")}</tr><tr><td>Short</td>${cell("short|BTC up")}${cell("short|BTC down")}</tr></tbody></table><p class="note">BTC 4h trend at entry. Not capped to 1 per coin, so n is larger than the portfolio.</p></div>
    <div class="card"><h3>Does picking wallets help?</h3><p style="margin:0"><b>Walk-forward:</b> ${esc(B.walkForward.rule)} Picked wallets ${fmt.R(B.walkForward.selected.avgR)} (n=${B.walkForward.selected.n}) vs every whale ${fmt.R(B.walkForward.all.avgR)} (n=${B.walkForward.all.n}). <b>No improvement.</b></p>${rw ? `<p style="margin:10px 0 0"><b>Random-wallet baseline:</b> today's ${rw.coreWalletsInBacktest} core wallets averaged ${fmt.R(rw.coreAvgR)} over ${rw.coreTrades} copies, better than ${rw.percentile}% of random wallet groups the same size (median ${fmt.R(rw.randomMedian)}). ${esc(rw.note)}</p>` : ""}</div></div>
    <div class="card" style="margin-top:14px"><h3>Is live inside the backtest range?</h3>${bandSvg()}<p class="note">Grey band = 5–95% of 2,000 random sequences drawn from backtest trades. Gold = our posted calls in order (open ones at today's price).</p></div>
    <div class="card" style="margin-top:14px"><h3>Not tested yet</h3><ul>${B.notTested.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="note">Other experiments and old backtests are retired from the public site.</p></div>`;
  function bandSvg() {
    const W = 800, H = 200, P = 24, b = B.band, lv = B.live; const lo = Math.min(...b.map((x) => x[1]), ...lv.map((x) => x[1])), hi = Math.max(...b.map((x) => x[2]), ...lv.map((x) => x[1]));
    const X = (k) => P + (W - 2 * P) * (k - 1) / Math.max(1, b.length - 1), Y = (v) => H - P - (H - 2 * P) * (v - lo) / (hi - lo || 1);
    const area = b.map((x) => `${X(x[0])},${Y(x[2])}`).join(" ") + " " + b.slice().reverse().map((x) => `${X(x[0])},${Y(x[1])}`).join(" ");
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Live vs backtest band"><polygon points="${area}" fill="rgba(139,154,171,.18)"/><line x1="${P}" x2="${W - P}" y1="${Y(0)}" y2="${Y(0)}" stroke="#2A3340" stroke-dasharray="4 4"/><polyline fill="none" stroke="#FFD60A" stroke-width="2.5" points="${lv.map((x) => `${X(x[0])},${Y(x[1])}`).join(" ")}"/><text x="${P}" y="${H - 4}" fill="#8B9AAB" font-size="11">call 1</text><text x="${W - P}" y="${H - 4}" fill="#8B9AAB" font-size="11" text-anchor="end">call ${b.length}</text></svg>`;
  }
  /* ----- paper tab ----- */
  const ps = desk.paperStats;
  document.getElementById("paper").innerHTML = `<div class="card" style="border-style:dashed"><b style="color:var(--hi)">Paper ideas are never calls.</b> <span class="muted">They were logged but not posted to Telegram, so they are not in the record above and there was nothing to take. Shown only after they resolve.</span><p class="note">${ps.n} resolved · avg ${fmt.R(ps.avgR)} (95% range ${fmt.R(ps.ci[0])} to ${fmt.R(ps.ci[1])}) · win rate ${ps.winRate}%</p></div>
    <div class="card scroll" style="padding:0;margin-top:12px"><table><thead><tr><th>Idea</th><th>Logged</th><th>Type</th><th>Outcome</th><th class="r">R</th></tr></thead><tbody>${desk.paper.map((p) => `<tr class="paper"><td>${fmt.coin(p.coin)} ${p.side.toLowerCase()}</td><td>${fmt.uk(p.t)}</td><td>${esc(p.kind)}</td><td>${esc(p.status)}</td><td class="r">${fmt.R(p.R)}</td></tr>`).join("")}</tbody></table></div>`;
  /* tabs */
  document.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => { document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", x === b)); ["live", "bt", "paper"].forEach((t) => document.getElementById(t).hidden = t !== b.dataset.t); });
  if (location.hash === "#open") setTimeout(() => document.getElementById("open").scrollIntoView(), 50);
})();
