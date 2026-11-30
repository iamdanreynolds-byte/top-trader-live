/* Calls today (28 Nov 2026). Renders #callsToday above the alerts: every call logged in the current UK day, newest first.
   Reads calls.json (box: live_site_notes/calls_today.py, snapshot schedule) from the free data host, then the bundled copy.
   Each call shows the rule's cached backtest (n, win, avg R, verdict), the live running record, and graded wallets on that side (grade + 30d PnL).
   The three old gates (weekend / PAPER / trend) are flags, not blocks: every logged call is a call.
   Round 3 (30 Nov 2026): status comes from the desk scorer only (calls.json, first passage on 5m candles); the last price never resolves a call.
   Every open Trade Desk channel call shows until resolved, whatever day it was sent. Enter now needs a quote under two minutes old.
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
    if (window.TTL && window.TTL.fetchMids) { await window.TTL.fetchMids(mids); return; }
    mids = {};
  }
  const fresh = () => !!(window.TTL && window.TTL.quoteFresh && window.TTL.quoteFresh());
  function midOf(c) {
    if (window.TTL) return window.TTL.midOf(c, mids);
    const keys = [c.coin, String(c.coin || "").replace(/^xyz:/, "")];
    for (const k of keys) { const v = Number(mids[k]); if (Number.isFinite(v)) return v; }
    return null;
  }
  function live(c) {
    if (c.status !== "open") {
      const a = window.TTL ? window.TTL.actionStatus(c, null, {}) : null;
      return { k: a ? a.label : String(c.status), cls: c.status === "hit" ? "ok" : c.status === "stopped" ? "bad" : "mut", r: c.R, act: a };
    }
    const m = fresh() ? midOf(c) : null;
    const d = c.side === "LONG" ? 1 : -1, risk = Math.abs((c.entry || 0) - (c.stop || 0));
    const nowR = m != null && risk ? d * (m - c.entry) / risk : null;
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
    if (c.status && c.status !== "open") return "resolved";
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
    const official = !!(act && act.official);
    const sent = official ? ((act && act.sentAt) || c.sentAt || c.t) : c.t;
    const bits = [];
    if (sent) {
      const age = window.TTL && window.TTL.ago ? window.TTL.ago(sent) : "";
      bits.push((official ? "Sent to the channel " : "Logged ") + (age && age !== "now" ? age + " ago" : "just now") + " (" + dayTime(sent) + " UK)");
    }
    if (c.entry != null) bits.push("Original entry " + px(c.entry));
    if (c.status === "open") bits.push(mid != null ? "Current price " + px(mid) : "No price quote in the last two minutes");
    if (c.stop != null) bits.push("Invalidation " + px(c.stop));
    return `<p class="ttl-call-meta">${esc(bits.join(". ") + ".")}</p>`;
  }
  function dayTime(ms) {
    const d = new Date(ms);
    return dayK.format(d) === dayK.format(new Date()) ? tK.format(d) : wdK.format(d) + " " + tK.format(d);
  }
  function rrTxt(c) {
    const a = c.rr != null ? Number(c.rr).toFixed(1) : null;
    return a ? a + " to 1" : "—";
  }
  function card(c) {
    const s = live(c), mid = fresh() ? midOf(c) : null;
    const act = window.TTL ? window.TTL.actionStatus(c, mid, { live: mid != null }) : (s.act || null);
    const r = s.r == null ? "—" : `${s.r > 0 ? "+" : s.r < 0 ? "−" : ""}${Math.abs(s.r).toFixed(1)}R`;
    const ap = c.tier === "A+" || c.aPlus;
    const soWhat = (act && act.soWhat) || "";
    const off = !!(act && act.official);
    const badges = [
      ap ? `<span class="st st-testing" data-term="A+" data-tip="${esc(c.aPlusWhy || "Several independent checks lined up. Position size stays at the usual risk.")}">A+</span>` : "",
      c.weekend ? `<span class="st st-muted" data-term="Weekend" data-tip="The desk rule flags new Saturday or Sunday entries. The flag is informational.">Weekend</span>` : "",
      c.paper ? `<span class="st st-muted" data-tip="The setup is being logged on paper only.">Paper</span>` : ""
    ].join("");
    const coin = esc((c.coin || "").replace(/^xyz:/, ""));
    const xyz = c.coin && c.coin.includes(":") ? '<span class="muted xs"> xyz</span>' : "";
    const resolved = c.status && c.status !== "open";
    const stCls = resolved ? (c.status === "hit" ? "st-up" : c.status === "stopped" ? "st-skipped" : "st-muted")
      : (act && act.kind === "enter") ? "st-enter" : s.cls === "mut" ? "st-muted" : "st-wait";
    const essay = `<div class="ct-meta">${btLine(c)}</div><div class="ct-meta">${liveLine(c)}</div><div class="ct-meta ct-wallets">${walletLine(c)}</div>${macroLine(c) ? `<div class="ct-meta ct-macro">${macroLine(c)}</div>` : ""}`;
    return `<article class="ttl-card ttl-call-card${ap ? " is-aplus" : ""}">
      <div class="top">
        <div class="symrow"><span class="sym">${coin}${xyz}</span><span class="st st-${(c.side || "").toLowerCase()}">${esc(c.side)}</span>${badges}</div>
        <div class="when">${off ? '<span class="st st-official">Channel call</span> ' : ""}${esc(dayTime(off && act.sentAt ? act.sentAt : c.t))} UK</div>
      </div>
      <div class="levels">
        <div><span class="k">Entry</span><span class="v num">${px(c.entry)}</span></div>
        <div><span class="k">Stop</span><span class="v num">${px(c.stop)}</span></div>
        <div><span class="k">Target</span><span class="v num">${px(c.target)}</span>${c.r2px != null ? `<span class="muted xs">scored at +2R ${px(c.r2px)}</span>` : (c.target2 != null ? `<span class="muted xs">then ${px(c.target2)}</span>` : "")}</div>
        <div><span class="k">Reward to risk</span><span class="v num">${esc(rrTxt(c))}</span></div>
        ${resolved ? `<div><span class="k">Result</span><span class="v num ${c.R > 0 ? "pos" : c.R < 0 ? "neg" : ""}">${c.R != null ? (c.R > 0 ? "+" : c.R < 0 ? "−" : "") + Math.abs(c.R).toFixed(2) + "R" : "—"}</span></div>`
          : `<div><span class="k">Now / R</span><span class="v num ${s.r > 0 ? "pos" : s.r < 0 ? "neg" : ""}">${mid != null ? px(mid) + " · " + r : "No quote"}</span></div>`}
      </div>
      <div class="status"><span class="st ${stCls}">${esc(s.k)}</span></div>
      ${callFacts(c, act, mid)}
      ${soWhat ? `<p class="ttl-note">${esc(soWhat)}</p>` : ""}
      <details class="ttl-more"><summary>Why this call: wallets, backtest, macro</summary>${essay}</details>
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
  /* Round 4: cumulative net R, posted calls against every logged idea. Step lines, zero line, no smoothing. */
  function rCurve(B) {
    const P = (B.posted && B.posted.curve) || [], I = (B.ideas && B.ideas.curve) || [];
    if (!P.length && !I.length) return "";
    const svgs = [[880, 220, "rc-d"], [340, 200, "rc-m"]].map(([W, H, cls]) => rSvg(P, I, W, H, cls)).join("");
    return rFig(P, I, svgs);
  }
  function rSvg(P, I, W, H, cls) {
    const pl = 40, pr = cls === "rc-m" ? 104 : 112, pt = 12, pb = 24;
    const all = P.concat(I);
    const t0 = Math.min(...all.map((x) => x[0])), t1 = Math.max(Date.now(), ...all.map((x) => x[0]));
    let y0 = Math.min(0, ...all.map((x) => x[1])), y1 = Math.max(0, ...all.map((x) => x[1]));
    const pad = Math.max(0.5, (y1 - y0) * 0.12); y0 -= pad; y1 += pad;
    const X = (t) => pl + (t - t0) / ((t1 - t0) || 1) * (W - pl - pr), Y = (v) => pt + (y1 - v) / (y1 - y0) * (H - pt - pb);
    let g = "";
    const step = (y1 - y0) > 16 ? 5 : (y1 - y0) > 6 ? 2 : 1;
    for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${v === 0 ? "#2A3340" : "#1E252E"}"/><text x="${pl - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}R</text>`;
    const dK = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short" });
    for (let i = 0; i <= 3; i++) { const t = t0 + (t1 - t0) * i / 3; g += `<text x="${X(t).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === 3 ? "end" : "middle"}">${dK.format(new Date(t))}</text>`; }
    const line = (pts, col, w, lab) => {
      if (!pts.length) return "";
      let d = `M${X(pts[0][0]).toFixed(1)} ${Y(0).toFixed(1)}`;
      for (const [t, v] of pts) d += ` H${X(t).toFixed(1)} V${Y(v).toFixed(1)}`;
      const last = pts[pts.length - 1];
      d += ` H${X(t1).toFixed(1)}`;
      const end = last[1] > 0 ? "#00FF9C" : last[1] < 0 ? "#FF6A00" : col;
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/><circle cx="${X(t1).toFixed(1)}" cy="${Y(last[1]).toFixed(1)}" r="3" fill="${end}"/><text x="${(X(t1) + 6).toFixed(1)}" y="${(Y(last[1]) + 4).toFixed(1)}" class="lab" fill="${col}">${lab} ${last[1] > 0 ? "+" : last[1] < 0 ? "−" : ""}${Math.abs(last[1]).toFixed(1)}R</text>`;
    };
    return `<svg class="rc-svg ${cls}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Cumulative net R: posted channel calls ${P.length ? (P[P.length - 1][1]).toFixed(1) : 0}R after ${P.length}, all logged ideas ${I.length ? (I[I.length - 1][1]).toFixed(1) : 0}R after ${I.length}">${g}${line(I, "#8B9AAB", 1.5, "Ideas")}${line(P, "#E6EDF3", 2, "Posted")}</svg>`;
  }
  function rFig(P, I, svg) {
    return `<figure class="rc"><figcaption><span class="k">Cumulative R after costs</span><span class="lg"><i style="background:#E6EDF3"></i>Posted channel calls (${P.length})</span><span class="lg"><i style="background:#8B9AAB"></i>All logged ideas, posted or not (${I.length})</span></figcaption>${svg}
      <p class="ct-foot">One step per resolved call, in the order they resolved. ${P.length < 30 ? "The posted line has " + P.length + " resolved call" + (P.length === 1 ? "" : "s") + ", far too few to read as an edge." : ""} The ideas line is the whole logged book, including ideas we chose not to post.</p></figure>`;
  }
  function recordPanel() {
    const R = REC;
    if (!R || !R.totals) return "";
    const t = R.totals, B = R.bench || {};
    const sR = (v, d = 2) => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Number(v)).toFixed(d);
    const weeks = (R.weeks || []).slice().reverse().map((w) =>
      `<tr><td data-label="Week">${esc(w.week)}</td><td class="r" data-label="Calls">${w.n||0}</td><td class="r" data-label="Resolved">${w.closed||0}</td><td class="r" data-label="Win">${w.closed && w.win != null ? esc(String(w.win))+"%":"—"}</td><td class="r ${w.totalR>0?"pos":w.totalR<0?"neg":""}" data-label="Total R">${w.closed?sR(w.totalR):"—"}</td></tr>`).join("");
    const calls = (R.calls || []).slice().reverse().map((x) => {
      const st = { hit: "2R reached", stopped: "Stopped", expired: "Timed out", void: "Not filled", open: "Open" }[x.status] || x.status;
      return `<tr><td data-label="Sent (UK)">${esc(dayTime(x.sentAt))}</td><td data-label="Call"><b>${esc(x.coin)}</b> <span class="st st-${esc(String(x.side).toLowerCase())}">${esc(x.side)}</span></td><td data-label="Result">${esc(st)}</td><td class="r ${x.R>0?"pos":x.R<0?"neg":""}" data-label="R">${x.R != null ? sR(x.R) + "R" : "—"}</td></tr>`;
    }).join("");
    const bRow = (b, name) => !b ? "" : `<tr><td data-label="Benchmark" class="ct-rowhead">${esc(name || b.label)}</td><td class="r" data-label="Resolved">${b.closed != null ? b.closed : b.n}</td><td class="r" data-label="Avg R">${b.avgR != null ? sR(b.avgR) : "—"}</td><td class="r" data-label="Profit factor">${b.pf != null ? Number(b.pf).toFixed(2) : "—"}</td><td class="r" data-label="Worst drawdown">${b.maxDD != null ? sR(b.maxDD, 1) + "R" : "—"}</td><td class="r" data-label="Losing streak">${b.maxLossStreak != null ? b.maxLossStreak : "—"}</td><td class="r" data-label="Last 10 avg">${b.rolling10 != null ? sR(b.rolling10) : "—"}</td></tr>`;
    const bench = `<div class="tbl-wrap"><table class="t ct-t ct-rec-t ct-stack"><thead><tr><th>Benchmark</th><th class="r">Resolved</th><th class="r">Avg R</th><th class="r">Profit factor</th><th class="r">Worst drawdown</th><th class="r">Losing streak</th><th class="r hide-m">Last 10 avg</th></tr></thead><tbody>
      ${bRow(B.posted, "Posted channel calls")}${bRow(B.ideas, "All logged ideas (live)")}${bRow(B.baseline, "4-hour trend flips (backtest, " + ((B.baseline && B.baseline.asOf) || "") + ")")}</tbody></table></div>`;
    const at = R.at ? tK.format(new Date(R.at)) + " UK" : "";
    const line = `${t.n} posted call${t.n===1?"":"s"} · ${t.closed} resolved · ${t.open} open${t.closed ? ` · ${t.win}% win · ${sR(t.totalR)}R total` : ""}`;
    return `<div class="ct-card ct-record" id="callRecord"><div class="ct-h"><h2>Channel record</h2><span class="ct-sub">Posted calls only · R after costs${at ? " · updated " + esc(at) : ""}</span></div>
      <p class="ct-rec-tot">${esc(line)}</p>
      ${rCurve(B)}
      ${t.closed < 30 ? `<p class="ttl-note">${30 - t.closed} more resolved calls before this record says anything. Small samples swing hard both ways.</p>` : ""}
      ${calls ? `<div class="tbl-wrap"><table class="t ct-t ct-rec-t ct-stack"><thead><tr><th>Sent (UK)</th><th>Call</th><th>Result</th><th class="r">R</th></tr></thead><tbody>${calls}</tbody></table></div>` : ""}
      ${(R.weeks||[]).length ? `<div class="tbl-wrap"><table class="t ct-t ct-rec-t ct-stack"><thead><tr><th>Week (UK)</th><th class="r">Calls</th><th class="r">Resolved</th><th class="r">Win</th><th class="r">Total R</th></tr></thead><tbody>${weeks}</tbody></table></div>` : ""}
      <h3 class="ct-subh">Against a benchmark</h3>${bench}
      <p class="ct-foot">${esc(R.note || "")} The benchmark is the plain 4-hour trend flip with the same scoring: if the calls cannot beat it after costs, they are not adding anything.</p></div>`;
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
    return `<td class="r" data-label="Resolved">${b.n}${b.open ? `<span class="muted xs"> +${b.open} open</span>` : ""}</td><td class="r" data-label="Win (95%)">${wr}</td><td class="r mono ${b.avgRnet > 0 ? "pos" : b.avgRnet < 0 ? "neg" : ""}" data-label="Avg R net (95%)">${f(b.avgRnet)}${ci}</td><td data-label="Verdict"><span class="ct-badge ${cls}">${esc(v)}</span><span class="muted xs">${esc(need)}</span></td>`;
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
    const rows = dims.map(([k, lab]) => Object.entries(L[k] || {}).map(([v, b]) => `<tr><td class="muted ct-rowhead" data-label="">${esc(lab)}<span class="only-stack">: ${esc(bucketName(k, v))}</span></td><td class="hide-stack">${esc(bucketName(k, v))}</td>${calCell(b)}</tr>`).join("")).join("");
    const rr = Rp.all && Rp.all.n ? `Historical check of the 90-day wallet-agreement rule, shown for context and not counted as live proof: ${Rp.all.n} resolved, ${Rp.all.win}% win, ${Rp.all.avgRnet > 0 ? "+" : ""}${Number(Rp.all.avgRnet).toFixed(2)} avg R net.` : "";
    const proven = (C.proven || []).length ? `<p class="ct-rec-tot">Proven buckets: ${C.proven.map(esc).join(", ")}</p>` : `<p class="ct-rec-tot">No bucket is proven yet. A bucket needs ${C.minN || 30} resolved live calls, ${C.minN || 30} independent signals, and an average R (after costs) whose 95% range sits above zero.</p>`;
    const at = C.at ? tK.format(new Date(C.at)) + " UK" : "";
    return `<div class="ct-card ct-record" id="callCalibration"><div class="ct-h"><h2>Calibration</h2><span class="ct-sub">R only · scored on free candles · 1R, 2R, stop or 7-day timeout${at ? " · updated " + esc(at) : ""}</span></div>
      ${proven}
      <div class="tbl-wrap"><table class="t ct-t ct-rec-t ct-stack"><thead><tr><th></th><th>Bucket</th><th class="r">Resolved</th><th class="r">Win (95%)</th><th class="r">Avg R net (95%)</th><th>Verdict</th></tr></thead><tbody><tr><td class="muted ct-rowhead" data-label="">All<span class="only-stack">: live calls</span></td><td class="hide-stack">live calls</td>${calCell(L.all)}</tr>${rows}</tbody></table></div>
      <p class="ct-foot">Win = net R above 0 after fees and slippage. Stop = −1R; same-candle tie counts as a stop. Timing, macro and crowding only count when they were frozen at the trigger. ${esc(rr)} ${esc(C.multipleTesting || "")}</p></div>`;
  }
  function render() {
    const el = $("callsToday");
    if (!el) { const rec0 = $("callRecordMount"); if (rec0) rec0.innerHTML = (recordPanel() || "") + (calibrationPanel() || "") || `<div class="ttl-empty"><h3>Record unavailable</h3><p>The record file could not be reached.</p></div>`; return; }
    const now = Date.now(), today = dayK.format(new Date(now));
    if (!D) { el.innerHTML = `<div class="ttl-empty"><h3>Calls today unavailable</h3><p>The calls file could not be reached. Check the Record tab for the last scored book. This is not the same as a quiet day with no calls.</p></div>`; return; }
    const ageMin = (now - D.at) / 60e3;
    const isOff = (c) => !!(window.TTL && window.TTL.isOfficial ? window.TTL.isOfficial(c) : c.official);
    const recent = (c) => c.resolvedAt && now - c.resolvedAt < 48 * 3600e3;
    const list = sortCalls((D.calls || []).filter((c) => dayK.format(new Date(c.t)) === today
      || (isOff(c) && (c.status === "open" || recent(c)))
      || ((c.type === "ote" || c.ote) && c.status === "open")));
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
    const offOpen = list.filter((c) => isOff(c) && c.status === "open").length;
    const qa = window.TTL && window.TTL.quoteAge ? window.TTL.quoteAge() : null;
    const head = `<div class="ttl-fresh">${esc(asof)}. ${offOpen} open channel call${offOpen===1?"":"s"}, ${act.length} marked enter now. ${qa != null && qa < 120e3 ? "Prices live." : "Prices stale: no quote in the last two minutes, so nothing is marked enter now."}</div>`;
    el.innerHTML = `${head}${warn}
      ${bucketBlock("bucketAct", "Enter now", "No channel call is inside its two-hour window and still close to its entry. Nothing to do right now.", act)}
      ${openB.length ? bucketBlock("bucketOpen", "Open", "No official calls are still close to the fill after the two-hour window.", openB) : ""}
      ${pending.length ? bucketBlock("bucketPending", "Price updating", "No quote in the last two minutes. Entry, stop and target are shown.", pending) : ""}
      ${bucketBlock("bucketSkip", "Skipped", "No official calls were skipped today. A skip means price had already moved away from the fill.", skip)}
      ${notCalled.length ? bucketBlock("bucketNotCalled", "Not called", "No candidates were left unsent today.", notCalled) : ""}
      ${tracked.length ? bucketBlock("bucketTracked", "Tracked ideas", "No tracked ideas today. These were not posted to the Trade Desk channel.", tracked) : ""}
      ${bucketBlock("bucketResolved", "Resolved", "Nothing has resolved in the last 48 hours.", resolved)}
      <p class="ct-foot">Enter now is reserved for Trade Desk channel calls sent less than two hours ago, with price no more than 0.3R against the entry or 0.5R in its favour, on a quote under two minutes old. The stop is the invalidation (−1R). Each card shows its own reward to risk; the desk scores every call at +2R or the stop.</p>`;
    const rec = $("callRecordMount");
    if (rec) rec.innerHTML = (recordPanel() || "") + (calibrationPanel() || "") || `<div class="ttl-empty"><h3>No record yet</h3><p>The call record will appear here once calls have been scored.</p></div>`;
  }
  async function load() { if (window.TTL && window.TTL.loadOfficial) await window.TTL.loadOfficial(); const [d, r, c] = await Promise.all([getJSON("calls.json"), getJSON("record.json"), getJSON("calibration.json")]); if (d) D = d; if (r) REC = r; if (c) CAL = c; render(); }
  async function tick() { await getMids(); render(); }
  function start() { if (!$("callsToday") && !$("callRecordMount")) return; let dt = null; document.addEventListener("ttl:data", (e) => { if (/^(calls|record|calibration|official)\.json$/.test(e.detail && e.detail.name)) { clearTimeout(dt); dt = setTimeout(load, 150); } }); load().then(tick); setInterval(load, 120e3); setInterval(tick, 60e3); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
