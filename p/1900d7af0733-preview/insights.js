(async function () {
  const { get, fmt, esc, countUp } = WSA;
  const [glance, ins, desk] = await Promise.all([get("glance.json", true), get("insights.json"), get("desk.json")]);
  const coins = (glance && glance.compass && glance.compass.coins || []).filter((c) => c.row === 1 || ["BTC", "ETH", "SOL", "HYPE"].includes(c.coin)).slice(0, 4);
  let mode = "count";
  function gauge(c) {
    const v = mode === "count" ? c.count : c.size, ang = v * 80, side = v < 0 ? "short" : "long";
    const pS = mode === "count" ? Math.round(100 * c.ns / Math.max(1, c.nl + c.ns)) : Math.round(100 * c.ntlS / Math.max(1, c.ntlL + c.ntlS));
    const d24 = c.d24 ? (mode === "count" ? c.d24.pts : c.d24.ntl) : null, since = c.shift != null ? Math.round(c.shift * 100) : null;
    return `<div class="gauge"><svg viewBox="0 0 200 120" aria-hidden="true"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#FF6A00"/><stop offset=".5" stop-color="#2A3340"/><stop offset="1" stop-color="#00FF9C"/></linearGradient></defs>
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="url(#gg)" stroke-width="14" stroke-linecap="round"/>
      <g class="needle" style="transform:rotate(0deg)" data-a="${ang}"><line x1="100" y1="100" x2="100" y2="34" stroke="#F8FBFF" stroke-width="4" stroke-linecap="round"/></g><circle cx="100" cy="100" r="7" fill="#F8FBFF"/></svg>
      <div class="lbl">${c.coin} <span class="${v < 0 ? "down" : "up"}">${v < 0 ? pS + "% short" : 100 - pS + "% long"}</span></div>
      <div class="sub">${mode === "count" ? `${c.nl} long · ${c.ns} short wallets` : `${fmt.usd(c.ntlL)} long · ${fmt.usd(c.ntlS)} short`}</div>
      <div class="sub">24h: ${d24 == null ? "–" : `<span class="${d24 < 0 ? "down" : "up"}">${d24 > 0 ? "+" : ""}${d24} pts</span>`} · since ${esc(c.shiftFrom || "")}: ${since == null ? "–" : `<span class="${since < 0 ? "down" : "up"}">${since > 0 ? "+" : ""}${since} pts</span>`}</div></div>`;
  }
  function hero() {
    const H = document.getElementById("hero");
    if (!flag("P3")) { H.innerHTML = `<table><tbody>${coins.map((c) => `<tr><td>${c.coin}</td><td>${c.nl} long / ${c.ns} short</td></tr>`).join("")}</tbody></table>`; return; }
    H.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px"><div><p class="kicker" style="margin:0">Whale compass</p><b style="color:var(--hi);font-size:18px">Where tracked wallets lean right now</b></div><div class="seg" id="mode"><button data-m="count" aria-pressed="${mode === "count"}">Wallets</button><button data-m="size" aria-pressed="${mode === "size"}">Dollars</button></div></div><div class="gauges">${coins.map(gauge).join("")}</div><p class="note">Graded wallets' positions ≥ $100k, long-term holders excluded. Pts = change in lean on a −100 (all short) to +100 (all long) scale. ${glance ? "Data " + fmt.ago(glance.at) + " (" + esc(glance.__host) + ")" : "Compass data unavailable"}.</p>`;
    H.querySelectorAll("#mode button").forEach((b) => b.onclick = () => { mode = b.dataset.m; hero(); });
    requestAnimationFrame(() => setTimeout(() => H.querySelectorAll(".needle").forEach((n) => n.style.transform = `rotate(${n.dataset.a}deg)`), 60));
  }
  hero();
  if (!ins) return;
  /* crowding */
  if (flag("P4")) document.getElementById("crowd").innerHTML = `<h2>Crowding</h2><div class="grid g2">${ins.crowding.map((c) => {
    const lo = c.mark * 0.8, hi = c.mark * 1.2, X = (p) => Math.max(0, Math.min(100, 100 * (p - lo) / (hi - lo)));
    const mx = Math.max(1, ...c.liq.map((l) => l.ntl));
    return `<div class="card"><div style="display:flex;justify-content:space-between"><b style="color:var(--hi)">${c.coin}</b><span class="mono">${fmt.px(c.mark)}</span></div>
      <div class="grid g3" style="margin-top:8px;gap:8px"><div class="stat"><div class="k">Big-book lean</div><div class="v" style="font-size:16px"><span class="${(c.leanSize || 0) < 0 ? "down" : "up"}">${c.ntlS != null ? Math.round(100 * c.ntlS / Math.max(1, c.ntlL + c.ntlS)) + "% short $" : "–"}</span></div></div>
      <div class="stat"><div class="k">Funding (yearly)</div><div class="v" style="font-size:16px">${c.fundingApr == null ? "–" : fmt.pct(c.fundingApr)}</div><div class="s">${c.fundingApr == null ? "" : c.fundingApr > 0 ? "longs pay" : c.fundingApr < 0 ? "shorts pay" : "flat"}</div></div>
      <div class="stat"><div class="k">Liq within ±20%</div><div class="v" style="font-size:16px">${fmt.usd(c.liq.reduce((s, l) => s + l.ntl, 0))}</div><div class="s">${c.liq.length} tracked positions</div></div></div>
      <div class="liqax" aria-label="Liquidation prices">${c.liq.map((l) => `<i title="${esc(l.w)} ${l.side} ${fmt.usd(l.ntl)} liq ${fmt.px(l.px)}" style="left:${X(l.px)}%;height:${12 + 30 * l.ntl / mx}px;background:${l.side === "long" ? "var(--up)" : "var(--down)"}"></i>`).join("")}<span class="now" style="left:50%"></span></div>
      <div class="note" style="display:flex;justify-content:space-between"><span>${fmt.px(lo)}</span><span>now</span><span>${fmt.px(hi)}</span></div></div>`;
  }).join("")}</div><p class="note">Liquidation prices are Hyperliquid's own estimates for tracked wallets only, not the whole market. Green = long liquidations below price, orange = short liquidations above.</p>`;
  /* lessons */
  if (flag("P6")) document.getElementById("lessons").innerHTML = `<h2>What the data says</h2><div class="card">${ins.lessons.map((l) => `<div class="lesson"><b>${esc(l.t)}</b><div class="muted">${esc(l.x)}</div></div>`).join("")}<p class="note">Rebuilt from the record and the frozen backtest each time the site data is built.</p></div>`;
  /* fun */
  if (!flag("P8")) return;
  const F = document.getElementById("fun"), add = (h) => F.insertAdjacentHTML("beforeend", `<div class="card">${h}</div>`);
  const odd = (b) => `<div class="odd"><span class="c">${fmt.coin(b.coin)}</span><span class="muted" style="font-size:13px">${b.closes} closes · ${fmt.usd(b.pnl)}</span><span class="w" style="background:${b.side === "long" ? "var(--up-dim)" : "var(--down-dim)"};color:${b.side === "long" ? "var(--up)" : "var(--down)"}">${b.winPct}% won</span></div>`;
  add(`<p class="kicker">Odds board · 30 days</p><h3>Best coins to long</h3><div class="odds">${ins.bestLong.slice(0, 4).map(odd).join("")}</div><h3 style="margin-top:14px">Best coins to short</h3><div class="odds">${ins.bestShort.slice(0, 4).map(odd).join("")}</div><p class="note">Tracked wallets' closing orders, ranked by profit. Win % = share of closes in profit. History, not a prediction.</p>`);
  add(`<p class="kicker">Rekt meter · 30 days</p><div class="flip" data-c="${ins.rekt.usd}">$0</div><div class="muted">liquidated across ${ins.rekt.events} events in tracked wallets</div><div class="meter" style="margin:12px 0"><i data-w="${Math.min(100, ins.rekt.usd / 2e6)}"></i></div>${ins.rekt.biggest ? `<p style="margin:0">Biggest: <b style="color:var(--hi)">${esc(ins.rekt.biggest.w)}</b> on ${fmt.coin(ins.rekt.biggest.coin)}, ${fmt.usd(ins.rekt.biggest.usd)} (${fmt.uk(ins.rekt.biggest.t)})</p>` : ""}<p class="note">${esc(ins.rekt.note)} Meter full = $200M.</p>`);
  add(`<p class="kicker">P&amp;L ticker</p><div class="flip" data-c="${ins.pnl.lb30d}">$0</div><div class="muted">tracked leaderboard wallets, last 30 days (${ins.pnl.lbN} wallets)</div><p style="margin:12px 0 0">Realised this month so far: <b class="${fmt.cls(ins.pnl.mtdRealised)}">${fmt.usd(ins.pnl.mtdRealised)}</b> <span class="muted">(${ins.walletsWithFills} wallets with fill history)</span></p>`);
  const mx = Math.max(...ins.mostTraded.map((m) => m.fills));
  add(`<p class="kicker">Most traded · 30 days</p><div class="bar-race">${ins.mostTraded.map((m) => `<div class="row"><b>${fmt.coin(m.coin)}</b><div class="bar" data-w="${100 * m.fills / mx}"></div><span class="mono muted" style="font-size:12px">${(m.fills / 1000).toFixed(1)}k</span></div>`).join("")}</div><p class="note">Fills by tracked wallets.</p>`);
  add(`<p class="kicker">Flipped in the last 24h</p>${ins.flips24h.length ? ins.flips24h.map((f) => `<p style="margin:6px 0"><b style="color:var(--hi)">${esc(f.w)}</b> flipped <b>${fmt.coin(f.coin)}</b> to <span class="${f.to === "long" ? "up" : "down"}">${f.to}</span> <span class="muted">${fmt.ago(f.t)}</span></p>`).join("") : '<p class="muted">No flips by tracked wallets in the last 24h.</p>'}<p class="note">Activity only. Not a call: no entry or stop.</p>`);
  add(`<p class="kicker">Biggest win / loss this week</p>${ins.bigWin ? `<p style="margin:6px 0"><span class="up mono" style="font-size:20px;font-weight:700">${fmt.usd(ins.bigWin.pnl)}</span> ${esc(ins.bigWin.w)} closing a ${fmt.coin(ins.bigWin.coin)} ${ins.bigWin.side}</p>` : ""}${ins.bigLoss ? `<p style="margin:6px 0"><span class="down mono" style="font-size:20px;font-weight:700">${fmt.usd(ins.bigLoss.pnl)}</span> ${esc(ins.bigLoss.w)} closing a ${fmt.coin(ins.bigLoss.coin)} ${ins.bigLoss.side}</p>` : ""}<p class="note">Single closing orders, after fees.</p>`);
  add(`<p class="kicker">Tilt watch</p>${ins.tilt.length ? ins.tilt.map((t) => `<p style="margin:6px 0"><b style="color:var(--hi)">${esc(t.w)}</b>: ${t.streak} losing closes in a row (${fmt.usd(t.lost)}), then opened ${fmt.usd(t.lastOpen)} in the last 24h</p>`).join("") : '<p class="muted">Nobody on tilt right now.</p>'}<p class="note">Losing streak + bigger-than-usual new position. A warning sign, not a signal.</p>`);
  const hm = ins.heat, hx = Math.max(1, ...hm.flat()), days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  add(`<p class="kicker">When whales trade (UK time, 30 days)</p><div class="heat"><span></span>${Array.from({ length: 24 }, (_, h) => `<span style="text-align:center">${h % 6 ? "" : h}</span>`).join("")}${hm.map((r, d) => `<span>${days[d]}</span>` + r.map((v) => `<i title="${days[d]} ${v} fills" style="background:rgba(255,214,10,${(0.06 + 0.94 * v / hx).toFixed(2)})"></i>`).join("")).join("")}</div><p class="note">Fill counts by hour. Brighter = busier.</p>`);
  const flip = (el) => { const v = +el.dataset.c; let s = ""; const t = fmt.usd(v); el.innerHTML = [...t].map((ch, i) => `<span style="animation-delay:${i * 45}ms">${ch}</span>`).join(""); };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.querySelectorAll(".flip").forEach(flip); e.target.querySelectorAll("[data-w]").forEach((b) => b.style.width = b.dataset.w + "%"); }), { threshold: .2 });
  F.querySelectorAll(".card").forEach((c) => io.observe(c));
})();
