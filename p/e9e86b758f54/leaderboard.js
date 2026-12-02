/* Leaderboard (s3): every tracked HL wallet, ranked by PnL. Renders leaderboard.json (leaderboard/build_leaderboard.py). Public data, read-only. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const usd = (n) => { if (n == null || isNaN(n)) return "n/a"; const a = Math.abs(n), s = n < 0 ? "-" : "";
    return s + "$" + (a >= 1e9 ? (a / 1e9).toFixed(2) + "B" : a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? (a / 1e3).toFixed(1) + "k" : a.toFixed(0)); };
  const sg = (n) => (n == null ? "n/a" : (n > 0 ? "+" : "") + usd(n));
  const pc = (n) => (n == null ? "n/a" : (n > 0 ? "+" : "") + n.toFixed(Math.abs(n) >= 100 ? 0 : 1) + "%");
  const cls = (n) => (n == null ? "mut" : n > 0 ? "up" : n < 0 ? "dn" : "mut");
  const short = (a) => a.slice(0, 6) + "…" + a.slice(-4);
  const TF = [["p24h", "24h"], ["p30d", "30d"], ["p90d", "90d"], ["p1y", "1y"]];
  const S = { doc: null, key: "p30d", by: 0, dir: -1, tf: "p30d" };
  const val = (r, key, by) => key === "av" ? r.av : key === "name" ? r.name.toLowerCase() : (r[key] || [])[by];
  function sorted() {
    const rows = S.doc.rows.slice();
    rows.sort((a, b) => { const x = val(a, S.key, S.by), y = val(b, S.key, S.by);
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (x < y ? -1 : x > y ? 1 : 0) * S.dir; });
    return rows;
  }
  const link = (r) => r.core ? `core.html#/w/${r.addr}` : `https://app.hyperliquid.xyz/explorer/address/${r.addr}`;
  const th = (key, by, lab, extra) => { const on = S.key === key && S.by === by;
    return `<th class="${extra || "r"}"><button type="button" data-k="${key}" data-b="${by}" aria-sort="${on ? (S.dir < 0 ? "descending" : "ascending") : "none"}">${lab}${on ? (S.dir < 0 ? " ↓" : " ↑") : ""}</button></th>`; };
  function render() {
    const d = S.doc; if (!d) return;
    const rows = sorted(), at = new Date(d.at).toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const tfBtns = `<div class="ds-seg lb-tf" role="tablist" aria-label="Window">${TF.map(([k, l]) => `<button type="button" role="tab" data-tf="${k}" aria-selected="${S.tf === k}">${l}</button>`).join("")}</div>`;
    const byBtns = `<div class="ds-seg lb-by" role="tablist" aria-label="Rank by">${[["$", 0], ["%", 1]].map(([l, b]) => `<button type="button" role="tab" data-by="${b}" aria-selected="${S.by === b && S.key === S.tf}">${l}</button>`).join("")}</div>`;
    const head = `<tr><th class="lb-rk">#</th>${th("name", 0, "Wallet", "l")}${th("av", 0, "Account value")}${TF.map(([k, l]) => th(k, 0, l + " PnL") + th(k, 1, l + " %")).join("")}</tr>`;
    const body = rows.map((r, i) => `<tr class="${r.at ? "" : "lb-na"}"><td class="lb-rk">${i + 1}</td>
      <td class="l"><a class="lb-w" href="${link(r)}"${r.core ? "" : ' target="_blank" rel="noopener noreferrer"'} data-nocore><b>${esc(r.name)}</b>${r.core ? '<span class="lb-core">Core</span>' : ""}<small>${short(r.addr)}${r.core ? "" : " ↗"}</small></a></td>
      <td class="r">${usd(r.av)}</td>
      ${TF.map(([k]) => `<td class="r ${cls((r[k] || [])[0])} lb-c-${k}">${sg((r[k] || [])[0])}</td><td class="r ${cls((r[k] || [])[1])} lb-c-${k} lb-pc">${pc((r[k] || [])[1])}</td>`).join("")}</tr>`).join("");
    /* mobile list: one window at a time */
    const mob = rows.map((r, i) => { const v = r[S.tf] || []; return `<a class="lb-m" href="${link(r)}"${r.core ? "" : ' target="_blank" rel="noopener noreferrer"'} data-nocore>
      <span class="lb-rk">${i + 1}</span><span class="lb-mw"><b>${esc(r.name)}${r.core ? ' <span class="lb-core">Core</span>' : ""}</b><small>${short(r.addr)} · ${usd(r.av)}</small></span>
      <span class="lb-mv"><b class="${cls(v[0])}">${sg(v[0])}</b><small class="${cls(v[1])}">${pc(v[1])}</small></span></a>`; }).join("");
    $("#lbMount").innerHTML = `<section class="ds-card lb-card"><div class="lb-bar"><div><span class="ds-label">${d.n} wallets · ${d.read} read so far</span><span class="ds-live${Date.now() - d.at > 3 * 3600e3 ? " stale" : ""}"><i></i>updated ${esc(at)} UK</span></div><div class="lb-ctl">${tfBtns}${byBtns}</div></div>
      <div class="lb-tw"><table class="t lb-t"><thead>${head}</thead><tbody>${body}</tbody></table></div><div class="lb-mlist">${mob}</div></section>`;
    $("#lbFoot").textContent = "Windows: 24h and 30d are Hyperliquid's own day and month PnL; 90d and 1y are read off the all-time PnL history (coarse points, so treat them as approximate). % = PnL over account value at the start of the window, so deposits and withdrawals can distort it. n/a = not read yet, history too short, or the account was too small at the start. Core wallets open their Core profile; others open the Hyperliquid explorer. Information only, not financial advice.";
  }
  document.addEventListener("click", (e) => {
    const h = e.target.closest("[data-k]"); if (h) { const k = h.dataset.k, b = +h.dataset.b; if (S.key === k && S.by === b) S.dir = -S.dir; else { S.key = k; S.by = b; S.dir = k === "name" ? 1 : -1; } if (TF.some((t) => t[0] === k)) S.tf = k; render(); return; }
    const t = e.target.closest("[data-tf]"); if (t) { S.tf = t.dataset.tf; S.key = S.tf; S.dir = -1; render(); return; }
    const b = e.target.closest("[data-by]"); if (b) { S.by = +b.dataset.by; S.key = S.tf; S.dir = -1; render(); }
  });
  async function load() {
    let d = null;
    try { d = await (window.TTLData ? TTLData.get("leaderboard.json") : fetch("leaderboard.json", { cache: "no-store" }).then((r) => r.json())); } catch { /* below */ }
    if (!d || !d.rows) { if (!S.doc) $("#lbMount").innerHTML = '<div class="ds-card ds-empty">The leaderboard is not available right now. It retries every minute.</div>'; return; }
    if (!S.doc || d.at !== S.doc.at) { S.doc = d; render(); }
  }
  document.addEventListener("ttl:data", (e) => { if (e.detail && e.detail.name === "leaderboard.json") load(); });
  load(); setInterval(load, 60e3);
})();
