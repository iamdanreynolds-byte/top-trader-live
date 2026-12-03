/* v4 Insights: compass dials (dollars + wallet counts together), crowding extremes only, lessons with n/date/source. Fun blocks dropped (flips moved to Whales). */
(async function () {
  const { get, fmt, logo, esc } = WSA;
  const [glance, ins] = await Promise.all([get("glance.json", true), get("insights.json")]);
  const coins = (glance && glance.compass && glance.compass.coins || []).filter((c) => c.row === 1 || ["BTC", "ETH", "SOL", "HYPE"].includes(c.coin)).slice(0, 4);
  let mode = "size";
  function gauge(c) {
    const v = mode === "count" ? c.count : c.size, ang = v * 80;
    const pS$ = Math.round(100 * c.ntlS / Math.max(1, c.ntlL + c.ntlS)), sh$ = pS$ >= 50;
    const pSn = Math.round(100 * c.ns / Math.max(1, c.nl + c.ns));
    const head = mode === "count" ? (pSn >= 50 ? `${pSn}% short` : `${100 - pSn}% long`) : (sh$ ? `${pS$}% short` : `${100 - pS$}% long`);
    const headCls = (mode === "count" ? pSn >= 50 : sh$) ? "down" : "up";
    const d24 = c.d24 ? (mode === "count" ? c.d24.pts : c.d24.ntl) : null, since = c.shift != null ? Math.round(c.shift * 100) : null;
    return `<div class="gauge"><svg viewBox="0 0 200 120" aria-hidden="true"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#FF6A00"/><stop offset=".5" stop-color="#2A3340"/><stop offset="1" stop-color="#00FF9C"/></linearGradient></defs>
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="url(#gg)" stroke-width="14" stroke-linecap="round"/>
      <g class="needle" style="transform:rotate(0deg)" data-a="${ang}"><line x1="100" y1="100" x2="100" y2="34" stroke="#F8FBFF" stroke-width="4" stroke-linecap="round"/></g><circle cx="100" cy="100" r="7" fill="#F8FBFF"/></svg>
      <div class="lbl">${c.coin} <span class="${headCls}">${head}</span></div>
      <div class="sub">${mode === "count" ? `by wallets · ${fmt.usd(c.ntlS)} short vs ${fmt.usd(c.ntlL)} long` : `by $ · ${c.ns} of ${c.nl + c.ns} wallets short`}</div>
      <div class="sub">24h ${d24 == null ? "–" : `<span class="${d24 < 0 ? "down" : "up"}">${d24 > 0 ? "+" : ""}${d24} pts</span>`} · since ${esc((c.shiftFrom || "").slice(5).split("-").reverse().join("/"))} ${since == null ? "–" : `<span class="${since < 0 ? "down" : "up"}">${since > 0 ? "+" : ""}${since} pts</span>`}</div></div>`;
  }
  function hero() {
    const H = document.getElementById("hero");
    H.innerHTML = `<div class="hero-h"><div><p class="kicker" style="margin:0">Whale compass</p><b class="hero-t">Where tracked wallets lean right now</b></div><div class="seg" id="mode"><button data-m="size" aria-pressed="${mode === "size"}">Dollars</button><button data-m="count" aria-pressed="${mode === "count"}">Wallets</button></div></div><div class="gauges">${coins.map(gauge).join("") || '<p class="muted">No graded positions read yet.</p>'}</div>
      <p class="small warnline">These are the same wallets our calls come from, so the compass explains a call; it doesn't confirm it.</p>
      <p class="note">Graded wallets' positions ≥ $100k, long-term holders excluded. Needle = ${mode === "size" ? "dollars" : "wallet count"}. Pts = change in lean on a −100 (all short) to +100 (all long) scale. ${glance ? "Data " + fmt.ago(glance.at) + " (" + esc(glance.__host) + ")" : "Compass data unavailable"}.</p>`;
    H.querySelectorAll("#mode button").forEach((b) => b.onclick = () => { mode = b.dataset.m; hero(); });
    requestAnimationFrame(() => setTimeout(() => H.querySelectorAll(".needle").forEach((n) => n.style.transform = `rotate(${n.dataset.a}deg)`), 60));
  }
  hero();
  if (!ins) return;
  /* crowding: baseline funding = normal; liquidation row only when there is something to show */
  const BASE = 10.95, isBase = (a) => a != null && Math.abs(a - BASE) < 1.5, extreme = (a) => a != null && Math.abs(a - BASE) >= 20;
  document.getElementById("crowd").innerHTML = `<div class="sec-h"><h2>Crowding</h2><span class="muted small">extremes highlighted, normal shown as normal</span></div><div class="grid g2">${ins.crowding.map((c) => {
    const lo = c.mark * 0.8, hi = c.mark * 1.2, X = (p) => Math.max(0, Math.min(100, 100 * (p - lo) / (hi - lo)));
    const liqT = c.liq.reduce((s, l) => s + l.ntl, 0), mx = Math.max(1, ...c.liq.map((l) => l.ntl));
    const pS = c.ntlS != null ? Math.round(100 * c.ntlS / Math.max(1, c.ntlL + c.ntlS)) : null;
    const fund = c.fundingApr == null ? "–" : isBase(c.fundingApr) ? `<span class="muted">normal</span>` : `<span class="${extreme(c.fundingApr) ? "enter" : ""}">${fmt.pct(c.fundingApr)}</span>`;
    const fundS = c.fundingApr == null ? "" : isBase(c.fundingApr) ? "Hyperliquid's default rate" : (c.fundingApr > 0 ? "longs pay shorts" : "shorts pay longs") + (extreme(c.fundingApr) ? " · unusual" : "");
    return `<div class="card${extreme(c.fundingApr) ? " hl-card" : ""}"><div class="cmp-h">${logo(c.coin, 1)}<b>${c.coin}</b><span class="mono muted">${fmt.px(c.mark)}</span></div>
      <div class="grid g3 cw"><div class="stat"><div class="k">Big-book lean</div><div class="v sm"><span class="${pS >= 50 ? "down" : "up"}">${pS == null ? "–" : pS >= 50 ? pS + "% short" : 100 - pS + "% long"}</span></div><div class="s">by $</div></div>
      <div class="stat"><div class="k">Funding (yearly)</div><div class="v sm">${fund}</div><div class="s">${fundS}</div></div>
      ${c.liq.length ? `<div class="stat"><div class="k">Liquidations ±20%</div><div class="v sm">${fmt.usd(liqT)}</div><div class="s">${c.liq.length} position${c.liq.length === 1 ? "" : "s"} · tracked wallets only</div></div>` : `<div class="stat"><div class="k">Liquidations ±20%</div><div class="v sm muted">none</div><div class="s">tracked wallets only</div></div>`}</div>
      ${c.liq.length ? `<div class="liqax" aria-label="Liquidation prices">${c.liq.map((l) => `<i title="${esc(l.w)} ${l.side} ${fmt.usd(l.ntl)} liq ${fmt.px(l.px)}" style="left:${X(l.px)}%;height:${12 + 30 * l.ntl / mx}px;background:${l.side === "long" ? "var(--up)" : "var(--down)"}"></i>`).join("")}<span class="now" style="left:50%"></span></div>
      <div class="note axl"><span>${fmt.px(lo)}</span><span>now</span><span>${fmt.px(hi)}</span></div><div class="note">${c.liq.map((l) => `${esc(l.w)} ${l.side} ${fmt.usd(l.ntl)} at ${fmt.px(l.px)}`).join(" · ")}</div>` : ""}</div>`;
  }).join("")}</div><p class="note">Liquidation prices are Hyperliquid's own estimates for tracked wallets only, not the whole market. Funding at Hyperliquid's default (about +11%/yr) is shown as “normal”.</p>`;
  /* lessons with provenance */
  const date = fmt.uk(ins.asOf, { hour: undefined, minute: undefined });
  document.getElementById("lessons").innerHTML = `<div class="sec-h"><h2>What the data says</h2><span class="muted small">each with its sample size and source</span></div><div class="card">${ins.lessons.map((l) => `<div class="lesson${l.early ? " early" : ""}"><b>${esc(l.t)}</b>${l.early ? ' <span class="chip c-early">too early</span>' : ""}<div class="muted">${esc(l.x)}</div><div class="prov mono">n=${l.n} · ${esc(l.basis || "")} · ${date} · <a href="data/${esc(l.src)}">data</a></div></div>`).join("")}<p class="note">Rebuilt from the record and the frozen backtest each time the site data is built. Lessons on fewer than 30 trades are dropped, except the live record, which is labelled too early.</p></div>`;
})();
