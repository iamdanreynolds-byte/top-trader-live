(async function () {
  const { get, fmt, logo, esc, whaleWord } = WSA;
  const [desk, glance] = await Promise.all([get("desk.json"), get("glance.json", true)]);
  if (!desk) { document.getElementById("primary").innerHTML = '<div class="card">Data unavailable. Try again shortly.</div>'; return; }
  const L = Ledger(desk);
  const age = (Date.now() - desk.asOf) / 60000, stale = age > 90;
  document.getElementById("status").innerHTML = `<span><span class="dot${stale ? " stale" : ""}"></span>${stale ? "Data stale" : "Live"} · ${fmt.time(Date.now())} UK</span><span>${desk.coreWallets} core wallets</span><span>Rules ${esc(desk.ruleVersion)}</span><span>Calls as of ${fmt.uk(desk.asOf)}${stale ? '<span class="stale-tag">stale</span>' : ""}</span>`;
  document.getElementById("pill").innerHTML = `<span class="muted">Since ${fmt.uk(L.since, { hour: undefined, minute: undefined })} at 1% risk per call</span><b class="${fmt.cls(L.netR)}" data-k="netPct1">${fmt.pct(L.pct(1))}</b><span class="muted" data-k="counts">${L.closed} closed · ${L.open} open</span><span class="muted">→</span>`;
  const take = desk.calls.filter((c) => c.status === "open" && c.takeNow).sort((a, b) => b.postedAt - a.postedAt);
  const open = desk.calls.filter((c) => c.status === "open");
  const ruleTxt = (c) => c.rule === "R2" ? `Exit when ${esc(c.who || "the whale")} closes. Stop to breakeven at +2R, then a 5× 4h ATR trail.` : "Exit at the target or the stop.";
  function card(c, hot) {
    const d = c.side === "LONG" ? 1 : -1, risk = Math.abs(c.entry - c.stop0), tgt2 = c.entry + d * 2 * risk;
    const left = c.windowEndsAt ? Math.max(0, c.windowEndsAt - Date.now()) : 0;
    const zone = [c.entry - 0.5 * risk, c.entry + 0.5 * risk].sort((a, b) => a - b);
    return `<article class="card${hot ? " hot" : ""}" data-call="${esc(c.id)}">
      <div class="call-head">${logo(c.coin)}<div><div class="coin">${fmt.coin(c.coin)} <span class="badge ${d > 0 ? "b-long" : "b-short"}">${c.side}</span></div>
      <div class="muted" style="font-size:13px">Posted ${fmt.uk(c.postedAt)} · signal ${fmt.ago(c.fillAt || c.postedAt)}</div></div>
      ${hot ? `<span class="badge b-take" style="margin-left:auto">TAKE NOW</span>` : ""}</div>
      <div class="levels"><div class="lv"><div class="k">Entry zone</div><div class="v">${fmt.px(zone[0])}–${fmt.px(zone[1])}</div></div>
      <div class="lv"><div class="k">Stop</div><div class="v down">${fmt.px(c.stopNow)}</div></div>
      <div class="lv"><div class="k">Breakeven move at</div><div class="v">${fmt.px(tgt2)} (+2R)</div></div>
      <div class="lv"><div class="k">Window</div><div class="v enter" id="cd">${hot ? Math.floor(left / 3600e3) + "h " + Math.floor(left / 60e3) % 60 + "m left" : "closed"}</div></div></div>
      <p style="margin:6px 0"><b>Exit:</b> ${ruleTxt(c)}</p>
      <p class="muted" style="margin:6px 0">Why: ${esc(c.who)} ${c.trigger === "OPENED" ? "opened" : "added to"} a ${fmt.usd(c.whaleNtl)} ${c.side.toLowerCase()}. Risk ${c.riskPct}% of price to the stop.${c.sizeWords ? " Size: " + esc(c.sizeWords) + "." : ""}</p>
      <a class="btn primary" href="${desk.channel}" rel="noopener">Open on Telegram</a></article>`;
  }
  const P = document.getElementById("primary");
  if (flag("P1")) {
    if (take.length) P.innerHTML = card(take[0], true) + (take.length > 1 ? `<p class="note">${take.length - 1} more call${take.length > 2 ? "s" : ""} in window: see Record.</p>` : "");
    else {
      const last = desk.calls.filter((c) => c.status === "closed").sort((a, b) => b.closedAt - a.closedAt)[0];
      const lastPost = desk.calls[desk.calls.length - 1];
      P.innerHTML = `<p class="muted" style="margin:0 0 10px">No call in its entry window right now. Last call posted ${fmt.ago(lastPost.postedAt)} (${fmt.coin(lastPost.coin)} ${lastPost.side.toLowerCase()}).</p>` +
        (last ? `<article class="card"><p class="kicker">Last closed call</p><div class="call-head">${logo(last.coin)}<div><div class="coin">${fmt.coin(last.coin)} <span class="badge ${last.side === "LONG" ? "b-long" : "b-short"}">${last.side}</span></div><div class="muted" style="font-size:13px">Posted ${fmt.uk(last.postedAt)} · closed ${fmt.uk(last.closedAt)}</div></div><div style="margin-left:auto;text-align:right"><div class="${fmt.cls(last.R)}" style="font:700 26px var(--mono)">${fmt.R(last.R)}</div><div class="muted" style="font-size:12px">${fmt.pct(last.R)} at 1% risk</div></div></div><p class="muted" style="margin:0 0 12px">${esc(last.exitWhy || "")} Entry ${fmt.px(last.entry)}, exit ${fmt.px(last.exitPx)}.</p><a class="btn primary" href="${desk.channel}" rel="noopener">Get the next call on Telegram</a></article>` : "");
    }
    document.getElementById("openLink").innerHTML = open.length ? `<a href="record.html#open">${open.length} earlier calls are still open: see exits and whale status →</a>` : "";
  } else {
    P.innerHTML = open.sort((a, b) => b.postedAt - a.postedAt).map((c) => card(c, c.takeNow)).join('<div style="height:12px"></div>');
  }
  /* compass strip */
  const cs = glance && glance.compass && glance.compass.coins || [];
  document.getElementById("compass").innerHTML = ["BTC", "ETH", "SOL", "HYPE"].map((k) => {
    const g = cs.find((x) => x.coin === k); if (!g) return "";
    const v = g.count, pctS = Math.round(100 * g.ns / Math.max(1, g.nl + g.ns));
    return `<a class="card" href="insights.html" style="text-decoration:none;padding:12px"><div style="display:flex;justify-content:space-between"><b style="color:var(--hi)">${k}</b><span class="${v < 0 ? "down" : "up"} mono">${v < 0 ? pctS + "% short" : (100 - pctS) + "% long"}</span></div>
      <div class="lean" style="margin-top:8px"><i style="left:0;width:${100 - pctS}%;background:var(--up)"></i><i style="right:0;width:${pctS}%;background:var(--down)"></i></div><div class="note">${g.nl} long · ${g.ns} short wallets</div></a>`;
  }).join("");
})();
