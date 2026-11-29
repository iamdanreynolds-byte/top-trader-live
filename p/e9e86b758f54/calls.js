/* Calls today (28 Nov 2026). Renders #callsToday above the alerts: every call logged in the current UK day, newest first.
   Reads calls.json (box: live_site_notes/calls_today.py, snapshot schedule) from the free data host, then the bundled copy.
   Each call shows the rule's cached backtest (n, win, avg R, verdict), the live running record, and graded wallets on that side (grade + 30d PnL).
   The three old gates (weekend / PAPER / trend) are flags, not blocks: every logged call is a call.
   Live price check against HL mids so an open call that has already run to target/stop is flagged "at last price".
   Shows coin, side, entry (fill), stop, target, status and R of the call only. Never his sizes, $ PnL, leverage, liquidation prices or addresses.
   No-limit rule (29 Nov 2026): if price is still near the fill (chase gate) the status is "Enter now near X"; otherwise "Skipped: price ran from entry". Never "wait for zone".
   Fails closed: unreachable/stale data shows a warning, never old calls as current. Remove = delete calls.js, calls.css and the 3 tags in index.html. */
(function () {
  "use strict";
  const BASE = new URL("./", location.href).pathname, STALE_MIN = 40;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dayK = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" });
  const tK = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
  const wdK = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short" });
  const px = (x) => { if (x == null) return "–"; const a = Math.abs(x); return a >= 1000 ? Number(x).toLocaleString("en-GB", { maximumFractionDigits: 0 }) : a >= 10 ? x.toFixed(2) : a >= 1 ? x.toFixed(3) : Number(x.toPrecision(4)).toString(); };
  let D = null, mids = {};
  async function getJSON(name) {
    for (const b of [...(window.TTL_DATA || []), BASE]) { try { const r = await fetch(b + name + "?t=" + Date.now(), { cache: "no-store" }); if (r.ok) return await r.json(); } catch { /* next */ } }
    return null;
  }
  async function getMids() {
    const post = async (body) => { try { const r = await fetch("https://api.hyperliquid.xyz/info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return r.ok ? await r.json() : null; } catch { return null; } };
    const [m, x] = await Promise.all([post({ type: "allMids" }), post({ type: "allMids", dex: "xyz" })]);
    if (m || x) mids = { ...mids, ...(m || {}), ...(x || {}) };
  }
  function midOf(c) {
    if (window.TTL) return window.TTL.midOf(c, mids);
    const keys = [c.coin, String(c.coin || "").replace(/^xyz:/, "")];
    for (const k of keys) { const v = Number(mids[k]); if (Number.isFinite(v)) return v; }
    return null;
  }
  function live(c) {
    if (c.status !== "open") return { k: c.status === "hit" ? "HIT TARGET" : c.status === "stopped" ? "STOPPED" : "EXPIRED", cls: c.status === "hit" ? "ok" : c.status === "stopped" ? "bad" : "mut", r: c.R };
    const m = midOf(c);
    const d = c.side === "LONG" ? 1 : -1, risk = Math.abs((c.entry || m || 0) - (c.stop || 0)) || 1;
    const nowR = m != null ? d * (m - c.entry) / risk : null;
    if (m != null && c.target != null && d * (m - c.target) >= 0) return { k: "HIT TARGET (at last price)", cls: "ok", r: nowR };
    if (m != null && c.stop != null && d * (c.stop - m) >= 0) return { k: "STOPPED (at last price)", cls: "bad", r: nowR };
    const act = window.TTL ? window.TTL.actionStatus(c, m) : null;
    if (act && act.kind === "enter") return { k: act.label, cls: "ok", r: nowR };
    if (act && act.kind === "skipped") return { k: act.label, cls: "mut", r: nowR };
    if (act && act.kind === "pending") return { k: "OPEN · price updating", cls: "open", r: nowR };
    return { k: "OPEN", cls: "open", r: nowR };
  }
  function badgeCls(b) { b = (b || "").toUpperCase(); return b === "VALID" || b === "LIVE" ? "ok" : b === "INVALID" || b === "PAUSED" ? "bad" : "warn"; }
  function btLine(c) {
    const f = c.backtest || (D && D.rule) || {};
    const wr = f.win != null ? f.win + "% win" : "no win rate";
    const ar = f.avgR != null ? (f.avgR > 0 ? "+" : "") + Number(f.avgR).toFixed(2) + " avg R" : "no avg R";
    const badge = f.badge || f.status || "NOT YET PROVEN";
    let s = `Backtest: ${esc(f.label || "wallet agreement + TREND4H")} · ${f.n || 0} trades, ${esc(wr)}, ${esc(ar)}`;
    const sl = f.slice;
    if (sl && sl.n) s += ` · ${esc(sl.scope)}: ${sl.n} trades, ${sl.win != null ? sl.win + "% win" : ""}${sl.avgR != null ? ", " + (sl.avgR > 0 ? "+" : "") + Number(sl.avgR).toFixed(2) + " avg R" : ""}`;
    return s + ` <span class="ct-badge ${badgeCls(badge)}">${esc(badge)}</span>${f.status && f.status !== "LIVE" && f.status !== badge ? ` <span class="ct-badge ${badgeCls(f.status)}">${esc(f.status)}</span>` : ""}`;
  }
  function liveLine(c) {
    const L = c.live || {}, r = L.rule || {}, co = L.coin || {};
    const bit = (x, label) => !x || !x.n ? `${label}: no closed trades yet${x && x.open ? " (" + x.open + " open)" : ""}` : `${label}: ${x.n} closed, ${x.win}% win, ${(x.avgR > 0 ? "+" : "") + Number(x.avgR).toFixed(2)} avg R`;
    return esc(bit(r, "Live") + (co && (co.n || co.open) ? " · " + bit(co, "this coin") : ""));
  }
  function walletLine(c) {
    const ws = c.wallets || [];
    if (!ws.length) return "No graded wallet currently on this side.";
    return "On this side: " + ws.map((w) => `<span class="ct-w"><b>${esc(w.who)}</b> <span class="ct-tier ${esc(w.tier)}">${esc(w.tier || "")}</span>${w.pnl30s ? ` <span class="ct-pnl">${esc(w.pnl30s)} 30d</span>` : " <span class=\"muted\">no 30d</span>"}</span>`).join(" · ");
  }

  function macroLine(c) {
    const m = c.macro || {};
    const verd = m.verdict || "";
    const line = m.line || c.macroLine || "";
    if (!line) return "";
    const badge = verd ? ` <span class="ct-verdict ${esc(verd)}" title="Informational only — never blocks the call.">${esc(verd)}</span>` : "";
    const squeeze = m.lean && m.lean.squeeze ? ` <span class="ct-flagchip ct-squeeze" title="80%+ of the graded roster is already on one side.">SQUEEZE RISK</span>` : "";
    return `Sentiment / macro${badge}${squeeze}<div class="ct-macbody">${esc(line)}</div>`;
  }
  function timingLive(c, mid) {
    const act = window.TTL ? window.TTL.actionStatus(c, mid) : null;
    if (!act) return {};
    if (act.kind === "enter") return { verdict: act.label, why: act.soWhat, cls: "GOOD" };
    if (act.kind === "skipped") return { verdict: act.label, why: act.soWhat, cls: "SKIP" };
    return { verdict: act.label, why: act.soWhat, cls: "WAIT" };
  }
  function timingLine(c) {
    if (c.status !== "open") return "";
    const t = timingLive(c, midOf(c));
    if (!t || !t.verdict) return "";
    const cls = t.cls || "WAIT";
    return `Status: <span class="ct-timing ${cls}">${esc(t.verdict)}</span>${t.why ? " — " + esc(t.why) : ""}`;
  }
  function row(c) {
    const s = live(c), r = s.r == null ? "" : `${s.r > 0 ? "+" : s.r < 0 ? "−" : ""}${Math.abs(s.r).toFixed(1)}R`;
    const entry = px(c.entry);
    const ap = c.tier === "A+" || c.aPlus; const flags = [ap ? `<span class="ct-flagchip ct-aplus" title="${esc(c.aPlusWhy || "Everything adds up. Size stays at the usual risk — no auto-upsizing.")}">A+</span>` : "", c.weekend ? `<span class="ct-flagchip" title="Flagged, not blocked: the desk rule is no new Sat/Sun entries.">WEEKEND</span>` : ""].join("");
    return `<tr class="ct-main${ap ? " ct-aplus-row" : ""}"><td class="mono">${tK.format(new Date(c.t))}</td><td class="tk">${esc((c.coin || "").replace(/^xyz:/, ""))}${c.coin && c.coin.includes(":") ? '<span class="muted xs"> xyz</span>' : ""}${flags}</td>
      <td><span class="pill ${esc(c.side)}">${esc(c.side)}</span></td><td class="r">${entry}</td><td class="r">${px(c.stop)}</td><td class="r">${px(c.target)}${c.target2?`<div class="muted xs">then ${px(c.target2)}</div>`:""}</td>
      <td><span class="ct-st ${s.cls}">${esc(s.k)}</span></td><td class="r mono ${s.r > 0 ? "pos" : s.r < 0 ? "neg" : ""}">${r}</td></tr>
      <tr class="ct-sub"><td colspan="8"><div class="ct-meta">${btLine(c)}</div><div class="ct-meta">${liveLine(c)}</div><div class="ct-meta ct-wallets">${walletLine(c)}</div>${macroLine(c) ? `<div class="ct-meta ct-macro">${macroLine(c)}</div>` : ""}${timingLine(c) ? `<div class="ct-meta ct-timingline">${timingLine(c)}</div>` : ""}</td></tr>`;
  }

  let REC = null;
  function recBits(x) {
    if (!x || !x.n) return "none yet";
    const wr = x.closed ? `${x.win}% win` : "no closed";
    const ar = x.avgR != null ? `${x.avgR > 0 ? "+" : ""}${Number(x.avgR).toFixed(2)} avg R` : "";
    const tr = x.totalR != null && x.closed ? ` · total ${x.totalR > 0 ? "+" : ""}${Number(x.totalR).toFixed(1)}R` : "";
    return `${x.n} call${x.n===1?"":"s"} · ${x.closed||0} closed / ${x.open||0} open · ${wr}${ar ? ", " + ar : ""}${tr}`;
  }
  function recordPanel() {
    const R = REC;
    if (!R || !R.totals) return "";
    const t = R.totals;
    const sR = (v) => v == null ? "—" : (v > 0 ? "+" : "") + Number(v).toFixed(1);
    const weeks = (R.weeks || []).slice().reverse().map((w) => {
      const tiers = Object.entries(w.byTier || {}).map(([k, v]) => `${esc(k)} ${v.n}`).join(", ");
      return `<tr><td>${esc(w.label || w.week)}</td><td class="r">${w.n||0}</td><td class="r">${w.closed||0}</td><td class="r">${w.closed?esc(String(w.win))+"%":"—"}</td><td class="r ${w.totalR>0?"pos":w.totalR<0?"neg":""}">${w.closed?sR(w.totalR):"—"}</td><td class="hide-m">${esc(tiers)}</td></tr>`;
    }).join("");
    const tierL = Object.entries(R.byTier || {}).map(([k, v]) => `<div class="ct-rec-tier"><b>${esc(k)}</b> ${esc(recBits(v))}</div>`).join("");
    const at = R.at ? tK.format(new Date(R.at)) + " UK" : "";
    return `<div class="ct-card ct-record" id="callRecord"><div class="ct-h"><h2>Call record</h2><span class="ct-sub">R only · by week and tier${at ? " · updated " + esc(at) : ""}</span></div>
      <p class="ct-rec-tot">${esc(recBits(t))}</p>${tierL}
      ${(R.weeks||[]).length ? `<div class="tbl-wrap"><table class="t ct-t ct-rec-t"><thead><tr><th>Week (UK)</th><th class="r">Calls</th><th class="r">Closed</th><th class="r">Win</th><th class="r">Total R</th><th class="hide-m">Tiers</th></tr></thead><tbody>${weeks}</tbody></table></div>` : ""}
      <p class="ct-foot">Every call the desk logged, scored the same way (target 2R, stop −1R). R only: no sizes, pounds or addresses. A+ is a confluence flag, not a size-up.</p></div>`;
  }

  let CAL = null;
  function calCell(b) {
    if (!b) return "";
    const f = (v, d = 2) => v == null ? "—" : (v > 0 ? "+" : "") + Number(v).toFixed(d);
    const ci = (b.lo != null && b.hi != null) ? ` <span class="muted xs">(${f(b.lo)} to ${f(b.hi)})</span>` : "";
    const wr = b.n ? `${b.win}%<span class="muted xs"> (${b.winLo}–${b.winHi})</span>` : "—";
    const v = b.verdict || "NO DATA";
    const cls = v === "PROVEN" ? "ok" : v === "PROVEN NEGATIVE" ? "bad" : "warn";
    const need = v === "NOT PROVEN" ? ` · need ${b.need} more` : "";
    return `<td class="r">${b.n}${b.open ? `<span class="muted xs"> +${b.open} open</span>` : ""}</td><td class="r">${wr}</td><td class="r mono ${b.avgRnet > 0 ? "pos" : b.avgRnet < 0 ? "neg" : ""}">${f(b.avgRnet)}${ci}</td><td><span class="ct-badge ${cls}">${esc(v)}</span><span class="muted xs">${esc(need)}</span></td>`;
  }
  function calibrationPanel() {
    const C = CAL;
    if (!C || !C.live || !C.live.all) return "";
    const L = C.live, Rp = C.replay || {};
    const dims = [["setup", "Setup"], ["grade", "Grade"], ["timing", "Timing at fire"], ["macro", "Macro at fire"], ["side", "Side"], ["class", "Coin class"], ["agreement", "Wallet agreement"], ["btc4h", "BTC 4-hour trend"]];
    const bucketName = (k, v) => {
      if (k !== "timing") return v;
      const map = { "TIMING GOOD": "Near the fill (at fire)", "WAIT FOR PULLBACK": "Left the fill (at fire)", "CHASE": "Ran from the fill (at fire)", "CHASING": "Ran from the fill (at fire)" };
      return map[v] || v;
    };
    const rows = dims.map(([k, lab]) => Object.entries(L[k] || {}).map(([v, b]) => `<tr><td class="muted">${esc(lab)}</td><td>${esc(bucketName(k, v))}</td>${calCell(b)}</tr>`).join("")).join("");
    const rr = Rp.all && Rp.all.n ? `Historical check (90-day wallet-agreement rule, not counted as live proof): ${Rp.all.n} resolved, ${Rp.all.win}% win, ${Rp.all.avgRnet > 0 ? "+" : ""}${Number(Rp.all.avgRnet).toFixed(2)} avg R net.` : "";
    const proven = (C.proven || []).length ? `<p class="ct-rec-tot">Proven buckets: ${C.proven.map(esc).join(", ")}</p>` : `<p class="ct-rec-tot">No bucket is proven yet. A bucket needs ${C.minN || 30} resolved live calls, ${C.minN || 30} independent signals, and an average R (after costs) whose 95% range sits above zero.</p>`;
    const at = C.at ? tK.format(new Date(C.at)) + " UK" : "";
    return `<div class="ct-card ct-record" id="callCalibration"><div class="ct-h"><h2>Calibration</h2><span class="ct-sub">R only · scored on free candles · 1R, 2R, stop or 7-day timeout${at ? " · updated " + esc(at) : ""}</span></div>
      ${proven}
      <div class="tbl-wrap"><table class="t ct-t ct-rec-t"><thead><tr><th></th><th>Bucket</th><th class="r">Resolved</th><th class="r">Win (95%)</th><th class="r">Avg R net (95%)</th><th>Verdict</th></tr></thead><tbody><tr><td class="muted">All</td><td>live calls</td>${calCell(L.all)}</tr>${rows}</tbody></table></div>
      <p class="ct-foot">Win = net R above 0 after fees and slippage. Stop = −1R; same-candle tie counts as a stop. Timing, macro and crowding only count when they were frozen at the trigger. ${esc(rr)} ${esc(C.multipleTesting || "")}</p></div>`;
  }
  function render() {
    const el = $("callsToday"); if (!el) return;
    const now = Date.now(), today = dayK.format(new Date(now));
    if (!D) { el.innerHTML = `<div class="ct-card ct-warn"><b>⚠️ Calls today unavailable</b> (calls.json not reachable). Check the scorecard lower down; don't treat this as "no calls".</div>`; return; }
    const ageMin = (now - D.at) / 60e3, list = (D.calls || []).filter((c) => dayK.format(new Date(c.t)) === today || ((c.type === "ote" || c.ote) && c.status === "open")).sort((a, b) => ((b.tier === "A+" || b.aPlus) - (a.tier === "A+" || a.aPlus)) || (b.t - a.t));
    const dataDay = dayK.format(new Date(D.at)), stale = ageMin > STALE_MIN || dataDay !== today;
    const open = list.filter((c) => live(c).cls === "open" || live(c).cls === "warn").length;
    const head = `<div class="ct-h"><h2>Calls today</h2><span class="ct-n">${list.length} call${list.length === 1 ? "" : "s"} · ${open} open</span><span class="ct-sub">${esc(wdK.format(new Date(now)))} ${esc(today)} UK · updated ${tK.format(new Date(D.at))} UK</span></div>`;
    const warn = stale ? `<div class="ct-flag">⚠️ Data is ${ageMin >= 90 ? Math.round(ageMin / 60) + "h" : Math.round(ageMin) + " min"} old${dataDay !== today ? " and from a previous day" : ""}: newer calls may be missing.</div>` : "";
    const body = list.length ? `<div class="tbl-wrap"><table class="t ct-t"><thead><tr><th>Time</th><th>Coin</th><th>Side</th><th class="r">Entry</th><th class="r">Stop</th><th class="r">Target</th><th>Status</th><th class="r">R</th></tr></thead><tbody>${list.map(row).join("")}</tbody></table></div>`
      : `<div class="ct-empty"><b>No calls yet today.</b> Action: nothing to take.</div>`;
    const aN = list.filter((c) => c.tier === "A+" || c.aPlus).length;
    const foot = `<p class="ct-foot">Every call logged today. A+ is a flag only — size stays at the usual risk. Stop = −1R, target = +2R. A call is only actionable when price is still near the fill (the chase gate): then the status is “Enter now near X”. If price has already run from the entry, it is marked skipped and is not a limit-and-wait. Weekend flags are informational, not blocks. Place the reduce-only stop first. “At last price” = the price has already reached that level since the call; confirm on the exchange.</p>`;
    el.innerHTML = `<div class="ct-card">${head}${warn}${body}${foot}</div>${recordPanel()}${calibrationPanel()}`;
  }
  async function load() { const [d, r, c] = await Promise.all([getJSON("calls.json"), getJSON("record.json"), getJSON("calibration.json")]); if (d) D = d; if (r) REC = r; if (c) CAL = c; render(); }
  async function tick() { await getMids(); render(); }
  function start() { if (!$("callsToday")) return; load().then(tick); setInterval(load, 120e3); setInterval(tick, 60e3); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
