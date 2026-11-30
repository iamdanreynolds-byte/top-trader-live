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
    if (window.TTLShell && window.TTLShell.getData) return window.TTLShell.getData(name, { fresh: true });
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
    const act = window.TTL ? window.TTL.actionStatus(c, m, { live: m != null }) : null;
    if (act && act.kind === "enter") return { k: act.label, cls: "ok", r: nowR, act };
    if (act && act.kind === "skipped") return { k: act.label, cls: "mut", r: nowR, act };
    if (act && act.kind === "open") return { k: act.label, cls: "open", r: nowR, act };
    if (act && act.kind === "pending") return { k: "Open · price updating", cls: "open", r: nowR, act };
    if (act && act.kind === "not_called") return { k: "Not called", cls: "mut", r: nowR, act };
    if (act && act.kind === "tracked") return { k: "Tracked idea", cls: "mut", r: nowR, act };
    return { k: "Open", cls: "open", r: nowR, act };
  }
  function badgeCls(b) { b = (b || "").toUpperCase(); return b === "VALID" || b === "LIVE" ? "ok" : b === "INVALID" || b === "PAUSED" ? "bad" : "warn"; }
  function btLine(c) {
    const f = c.backtest || (D && D.rule) || {};
    const wr = f.win != null ? f.win + "% win" : "no win rate";
    const ar = f.avgR != null ? (f.avgR > 0 ? "+" : "") + Number(f.avgR).toFixed(2) + " avg R" : "no avg R";
    const badge = f.badge || f.status || "NOT YET PROVEN";
    let s = `Backtest: ${esc((f.label || "wallet agreement + 4-hour trend").replace(/TREND4H/g, "4-hour trend"))} · ${f.n || 0} trades, ${esc(wr)}, ${esc(ar)}`;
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
    const act = window.TTL ? window.TTL.actionStatus(c, mid, { live: mid != null }) : null;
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
  const MAJORS = new Set(["BTC", "ETH", "SOL", "HYPE"]);
  function isMajor(c) {
    const n = String(c.coin || "").replace(/^xyz:/, "").toUpperCase();
    return MAJORS.has(n) || !!c.major;
  }
  function bucketOf(c) {
    const s = live(c);
    const k = (s.act && s.act.kind) || "";
    if (/HIT TARGET|STOPPED|EXPIRED/i.test(s.k) || (c.status && c.status !== "open")) return "resolved";
    if (k === "enter") return "act";
    if (k === "open") return "open";
    if (k === "pending") return "pending";
    if (k === "skipped") return "skip";
    if (k === "not_called") return "not_called";
    return "tracked";
  }
  function sortCalls(list) {
    const rank = { act: 0, open: 1, pending: 2, skip: 3, not_called: 4, tracked: 5, resolved: 6 };
    return list.slice().sort((a, b) => {
      const da = rank[bucketOf(a)] - rank[bucketOf(b)];
      if (da) return da;
      const ma = isMajor(b) - isMajor(a);
      if (ma) return ma;
      return b.t - a.t;
    });
  }
  function callFacts(c, act, mid) {
    const sent = (act && act.sentAt) || c.sentAt || c.t;
    const bits = [];
    if (sent) {
      const age = window.TTL && window.TTL.ago ? window.TTL.ago(sent) : "";
      bits.push("Sent " + (age && age !== "now" ? age + " ago" : "just now") + " (" + tK.format(new Date(sent)) + " UK)");
    }
    if (c.entry != null) bits.push("Original entry " + px(c.entry));
    bits.push("Current price " + (mid != null ? px(mid) : "waiting on a live quote"));
    if (c.stop != null) bits.push("Invalidation " + px(c.stop));
    return `<p class="ttl-call-meta">${esc(bits.join(". ") + ".")}</p>`;
  }
  function card(c) {
    const s = live(c), mid = midOf(c);
    const act = window.TTL ? window.TTL.actionStatus(c, mid, { live: mid != null }) : (s.act || null);
    const r = s.r == null ? "—" : `${s.r > 0 ? "+" : s.r < 0 ? "−" : ""}${Math.abs(s.r).toFixed(1)}R`;
    const ap = c.tier === "A+" || c.aPlus;
    const soWhat = (act && act.soWhat) || (c.status !== "open" ? ("Resolved: " + s.k.toLowerCase() + ".") : "");
    const badges = [
      ap ? `<span class="st st-testing" data-term="A+" data-tip="${esc(c.aPlusWhy || "Several independent checks lined up. Position size stays at the usual risk.")}">A+</span>` : "",
      c.weekend ? `<span class="st st-muted" data-term="Weekend" data-tip="The desk rule flags new Saturday or Sunday entries. The flag is informational.">Weekend</span>` : "",
      c.paper ? `<span class="st st-muted" data-tip="The setup is being logged on paper only.">Paper</span>` : ""
    ].join("");
    const coin = esc((c.coin || "").replace(/^xyz:/, ""));
    const xyz = c.coin && c.coin.includes(":") ? '<span class="muted xs"> xyz</span>' : "";
    const stCls = s.cls === "ok" ? "st-enter" : s.cls === "bad" ? "st-skipped" : s.cls === "mut" ? "st-skipped" : "st-wait";
    const essay = `<div class="ct-meta">${btLine(c)}</div><div class="ct-meta">${liveLine(c)}</div><div class="ct-meta ct-wallets">${walletLine(c)}</div>${macroLine(c) ? `<div class="ct-meta ct-macro">${macroLine(c)}</div>` : ""}`;
    return `<article class="ttl-card ttl-call-card${ap ? " is-aplus" : ""}">
      <div class="top">
        <div class="symrow"><span class="sym">${coin}${xyz}</span><span class="st st-${(c.side || "").toLowerCase()}">${esc(c.side)}</span>${badges}</div>
        <div class="when">${esc(tK.format(new Date(c.t)))} UK</div>
      </div>
      <div class="levels">
        <div><span class="k">Entry</span><span class="v num">${px(c.entry)}</span></div>
        <div><span class="k">Stop</span><span class="v num">${px(c.stop)}</span></div>
        <div><span class="k">Target</span><span class="v num">${px(c.target)}</span></div>
        <div><span class="k">Now / R</span><span class="v num ${s.r > 0 ? "pos" : s.r < 0 ? "neg" : ""}">${mid != null ? px(mid) : "—"} · ${r}</span></div>
      </div>
      <div class="status"><span class="st ${stCls}">${esc(s.k)}</span></div>
      ${callFacts(c, act, mid)}
      ${soWhat ? `<p class="ttl-note">${esc(soWhat)}</p>` : ""}
      <details class="ttl-more"><summary>Thesis, wallets and backtest</summary>${essay}</details>
    </article>`;
  }
  function bucketBlock(id, title, note, items) {
    const body = items.length
      ? `<div class="ttl-call-grid">${items.map(card).join("")}</div>`
      : `<div class="ttl-empty"><h3>${esc(title)}</h3><p>${esc(note)}</p></div>`;
    return `<section class="ttl-bucket" id="${id}"><div class="ttl-h"><h2>${esc(title)} · ${items.length}</h2></div>${body}</section>`;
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
      <p class="ct-foot">Every official channel call is scored the same way, with a target of +2R and a stop of −1R. The figures are in R only. A+ is a confluence flag; position size stays at the usual risk.</p></div>`;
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
    const rr = Rp.all && Rp.all.n ? `Historical check of the 90-day wallet-agreement rule, shown for context and not counted as live proof: ${Rp.all.n} resolved, ${Rp.all.win}% win, ${Rp.all.avgRnet > 0 ? "+" : ""}${Number(Rp.all.avgRnet).toFixed(2)} avg R net.` : "";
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
    if (!D) { el.innerHTML = `<div class="ttl-empty"><h3>Calls today unavailable</h3><p>The calls file could not be reached. Check the Record tab for the last scored book. This is not the same as a quiet day with no calls.</p></div>`; return; }
    const ageMin = (now - D.at) / 60e3;
    const list = sortCalls((D.calls || []).filter((c) => dayK.format(new Date(c.t)) === today || ((c.type === "ote" || c.ote) && c.status === "open")));
    const dataDay = dayK.format(new Date(D.at)), stale = ageMin > STALE_MIN || dataDay !== today;
    const act = list.filter((c) => bucketOf(c) === "act");
    const openB = list.filter((c) => bucketOf(c) === "open");
    const pending = list.filter((c) => bucketOf(c) === "pending");
    const skip = list.filter((c) => bucketOf(c) === "skip");
    const notCalled = list.filter((c) => bucketOf(c) === "not_called");
    const tracked = list.filter((c) => bucketOf(c) === "tracked");
    const resolved = list.filter((c) => bucketOf(c) === "resolved");
    const asof = D.at ? `As of ${tK.format(new Date(D.at))} UK` : "";
    const warn = stale ? `<div class="ct-flag">The calls file is ${ageMin >= 90 ? Math.round(ageMin / 60) + " hours" : Math.round(ageMin) + " min"} old${dataDay !== today ? " and comes from a previous day" : ""}. Newer calls may be missing.</div>` : "";
    const head = `<div class="ttl-fresh">${esc(asof)}. ${list.length} call${list.length===1?"":"s"} in today's log, ${act.length} marked enter now.</div>`;
    el.innerHTML = `${head}${warn}
      ${bucketBlock("bucketAct", "Enter now", "There is no official Trade Desk call that is still close to its fill and inside the two-hour window.", act)}
      ${openB.length ? bucketBlock("bucketOpen", "Open", "No official calls are still close to the fill after the two-hour window.", openB) : ""}
      ${pending.length ? bucketBlock("bucketPending", "Price updating", "A live price has not arrived yet. Entry, stop and target are already shown.", pending) : ""}
      ${bucketBlock("bucketSkip", "Skipped", "No official calls were skipped today. A skip means price had already moved away from the fill.", skip)}
      ${notCalled.length ? bucketBlock("bucketNotCalled", "Not called", "No candidates were left unsent today.", notCalled) : ""}
      ${tracked.length ? bucketBlock("bucketTracked", "Tracked ideas", "No tracked ideas today. These were not posted to the Trade Desk channel.", tracked) : ""}
      ${bucketBlock("bucketResolved", "Resolved today", "No official or tracked calls have resolved yet today.", resolved)}
      <p class="ct-foot">Enter now is reserved for official Trade Desk channel calls, still close to the fill, and sent less than about two hours ago. The stop is the invalidation (−1R) and the target is +2R. Place the reduce-only stop first.</p>`;
    const rec = $("callRecordMount");
    if (rec) rec.innerHTML = (recordPanel() || "") + (calibrationPanel() || "") || `<div class="ttl-empty"><h3>No record yet</h3><p>The call record will appear here once calls have been scored.</p></div>`;
  }
  async function load() { if (window.TTL && window.TTL.loadOfficial) await window.TTL.loadOfficial(); const [d, r, c] = await Promise.all([getJSON("calls.json"), getJSON("record.json"), getJSON("calibration.json")]); if (d) D = d; if (r) REC = r; if (c) CAL = c; render(); }
  async function tick() { await getMids(); render(); }
  function start() { if (!$("callsToday")) return; load().then(tick); setInterval(load, 120e3); setInterval(tick, 60e3); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
