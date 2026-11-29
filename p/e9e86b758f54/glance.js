/* "At a glance" strip (separate module). Reads glance.json (built on the box from public data in the 5-min / hourly pipeline)
   and renders #atGlance at the top of Summary: smart-money compass, desk scorecard, whale style map, rules vs R, lessons, heatmap.
   Desk and Grok $200 bot data only: nothing about any personal account is in glance.json. Inline SVG, no libraries. */
(function () {
  "use strict";
  const BASE = new URL("./", location.href).pathname;
  const DATA = (window.TTL_DATA && window.TTL_DATA.length ? window.TTL_DATA : []).concat([BASE]);
  const GOLD = "#FFD60A", UP = "#00FF9C", BUR = "#FF6A00", BUR2 = "#FF8A3A", CY = "#FFD60A", IVORY = "#E9E4D4", GREY = "#6E7681", LINE = "#1E252E";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uk = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const ukD = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short" });
  const R = (x, d = 2) => x == null ? "–" : (x > 0 ? "+" : "") + Number(x).toFixed(d) + "R";
  const cls = (x) => x == null || Math.abs(x) < 1e-9 ? "N" : x > 0 ? "L" : "S";
  const usd = (x) => { const a = Math.abs(x); return (x < 0 ? "-" : "") + "$" + (a >= 1e9 ? (a / 1e9).toFixed(1) + "B" : a >= 1e6 ? (a / 1e6).toFixed(1) + "M" : a >= 1e3 ? Math.round(a / 1e3) + "k" : Math.round(a)); };
  const coinName = (c) => String(c || "").replace(/^xyz:/, "");
  let G = null;

  async function getData(name) {
    for (const base of DATA) {
      try {
        const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 9000);
        const r = await fetch(base + name + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store", signal: ctl.signal }); clearTimeout(tm);
        if (r.ok) return await r.json();
      } catch { /* next */ }
    }
    return null;
  }
  function mounts() {
    const found = [...document.querySelectorAll("#atGlance, [data-glance]")];
    const uniq = [];
    found.forEach((el) => { if (!uniq.includes(el)) uniq.push(el); });
    return uniq;
  }
  function wanted(el) {
    const raw = (el.getAttribute("data-glance") || "").trim();
    if (!raw) return null; // all sections
    return raw.split(",").map((s) => s.trim()).filter(Boolean);
  }
  const box = (id, title, note, body, foot) => `<div class="ag-box" id="${id}"><div class="ag-h"><h3>${title}</h3>${note ? `<span class="note">${note}</span>` : ""}</div><div class="ag-body">${body}</div>${foot ? `<div class="ag-foot">${foot}</div>` : ""}</div>`;

  /* ---------- 1. compass ---------- */
  function gauge(c) {
    const W = 160, H = 96, cx = 80, cy = 84, r = 66;
    const pt = (v, rr) => { const a = Math.PI * (1 - (v + 1) / 2); return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };
    const arc = (v0, v1, col, w) => { const [x0, y0] = pt(v0, r), [x1, y1] = pt(v1, r); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="butt"/>`; };
    let s = arc(-1, -0.02, "rgba(139,30,63,.35)", 10) + arc(0.02, 1, "rgba(212,175,55,.28)", 10);
    const v = c.size;
    if (v != null) s += v < 0 ? arc(v, 0, BUR2, 10) : arc(0, v, UP, 10);
    for (const t of [-1, -0.5, 0, 0.5, 1]) { const [a, b] = pt(t, r - 9), [x, y] = pt(t, r + 7); s += `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${t === 0 ? "#3a4250" : LINE}" stroke-width="1"/>`; }
    if (c.count != null) { const [a, b] = pt(c.count, r - 13), [x, y] = pt(c.count, r + 9); s += `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${CY}" stroke-width="2.5"><title>count lean ${(c.count * 100).toFixed(0)}</title></line>`; }
    if (v != null) { const [x, y] = pt(v, r - 18); s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${IVORY}" stroke-width="2" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="${IVORY}"/>`; }
    s += `<text x="8" y="94" font-size="9" fill="${BUR2}" font-family="var(--mono)">SHORT</text><text x="152" y="94" font-size="9" fill="${UP}" text-anchor="end" font-family="var(--mono)">LONG</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(coinName(c.coin))} lean gauge">${s}</svg>`;
  }
  function compass() {
    const C = (G.compass || {}).coins || [];
    if (!C.length) return box("agCompass", "Smart money compass", "", `<div class="ag-ph">No graded positions read yet.</div>`);
    const cards = C.map((c) => {
      const v = c.size, side = v == null ? "N" : v > 0.02 ? "L" : v < -0.02 ? "S" : "N";
      const pct = v == null ? "–" : Math.round(((1 + Math.abs(v)) / 2) * 100) + "% " + (side === "L" ? "LONG" : side === "S" ? "SHORT" : "FLAT");
      const tot = c.ntlL + c.ntlS;
      let sh = `<div class="sh N">7-day shift: building history</div>`;
      if (c.shift != null && c.shiftFrom) {
        const d = c.shift, k = Math.abs(d) < 0.02 ? "N" : d > 0 ? "L" : "S", arrow = k === "N" ? "→" : d > 0 ? "▲" : "▼";
        const span = c.shiftDays >= 7 ? "7d" : `since ${ukD.format(new Date(c.shiftFrom + "T12:00:00Z"))}`;
        sh = `<div class="sh ${k}" title="change in size lean vs ${esc(c.shiftFrom)}">${arrow} ${k === "N" ? "unchanged" : Math.round(Math.abs(d) * 50) + " pts " + (d > 0 ? "toward long" : "toward short")} · ${span}</div>`;
      }
      return `<div class="ag-g"><div class="c">${esc(coinName(c.coin))}<small>${c.major ? "major" : "most active"}</small></div>${gauge(c)}
        <div class="v ${side}">${pct}</div><div class="s">by size · ${usd(tot)} held</div>
        <div class="s"><span style="color:${CY}">┃</span> votes ${c.nl}L / ${c.ns}S wallets</div>${sh}</div>`;
    }).join("");
    return box("agCompass", "Smart money compass", "graded wallets · needle = size-weighted lean · cyan tick = weighted vote count", `<div class="ag-compass">${cards}</div>`, esc((G.compass || {}).note || ""));
  }

  /* ---------- 2. scorecard chart ---------- */
  const SCOL = { majority: GOLD, trend4h: CY, edge: "#B58CFF", copy: "#7FD1AE", aplus: IVORY, replay: GOLD };
  function lineChart(el, series, w) {
    const all = series.flatMap((s) => s.pts);
    if (!all.length) return `<div class="ag-ph">No resolved calls yet.</div>`;
    const H = 210, pl = 36, pr = 10, pt = 10, pb = 22;
    let t0 = Math.min(...all.map((p) => p[0])), t1 = Math.max(...all.map((p) => p[0]), Date.now());
    if (t1 - t0 < 864e5) t0 = t1 - 864e5;
    let y0 = Math.min(0, ...all.map((p) => p[1])), y1 = Math.max(0, ...all.map((p) => p[1])); const pad = Math.max(0.5, (y1 - y0) * 0.1); y0 -= pad; y1 += pad;
    const X = (t) => pl + (t - t0) / (t1 - t0) * (w - pl - pr), Y = (v) => pt + (y1 - v) / (y1 - y0) * (H - pt - pb);
    let s = "";
    const step = (y1 - y0) > 20 ? 10 : (y1 - y0) > 8 ? 4 : (y1 - y0) > 4 ? 2 : 1;
    for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) s += `<line x1="${pl}" x2="${w - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${v === 0 ? "#3a4250" : LINE}" stroke-width="1"/><text x="${pl - 4}" y="${(Y(v) + 3).toFixed(1)}" text-anchor="end">${v > 0 ? "+" : ""}${v}R</text>`;
    const days = (t1 - t0) / 864e5, nt = Math.min(6, Math.max(2, Math.floor(w / 110)));
    for (let i = 0; i <= nt; i++) { const t = t0 + (t1 - t0) * i / nt; s += `<text x="${X(t).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? "start" : i === nt ? "end" : "middle"}">${days > 2 ? ukD.format(new Date(t)) : uk.format(new Date(t)).replace(/^\d+ \w+,? /, "")}</text>`; }
    for (const se of series) {
      if (!se.pts.length) continue;
      const pts = [[se.pts[0][0], 0], ...se.pts]; let d = `M${X(pts[0][0]).toFixed(1)} ${Y(0).toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) d += ` H${X(pts[i][0]).toFixed(1)} V${Y(pts[i][1]).toFixed(1)}`;
      d += ` H${X(t1).toFixed(1)}`;
      s += `<path d="${d}" fill="none" stroke="${se.col}" stroke-width="${se.replay ? 1.5 : 2.2}" ${se.replay ? 'stroke-dasharray="4 4" opacity=".55"' : ""}/>`;
      const last = se.pts[se.pts.length - 1]; s += `<circle cx="${X(last[0]).toFixed(1)}" cy="${Y(last[1]).toFixed(1)}" r="3" fill="${se.col}"><title>${esc(se.label)}: ${R(last[1], 1)} after ${se.pts.length}</title></circle>`;
    }
    return `<svg class="ag-chart" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}">${s}</svg>`;
  }
  function scorecard(w) {
    const S = (G.score || {}).series || {}; const order = ["majority", "trend4h", "edge", "copy", "aplus", "replay"];
    const ser = order.filter((k) => S[k]).map((k) => ({ key: k, ...S[k], col: SCOL[k] }));
    const live = ser.filter((s) => !s.replay), rep = ser.find((s) => s.replay);
    const leg = live.map((s) => `<span class="${s.n ? "" : "muted"}"><i style="background:${s.col}"></i>${esc(s.label)} · ${s.n ? `${R(s.totR, 1)} (${s.n})` : "none resolved yet"}</span>`).join("");
    const repTxt = rep && rep.n ? ` For scale: the 90-day replay of the majority rule made ${R(rep.totR, 1)} over ${rep.n} calls (not drawn).` : "";
    return box("agScore", "Desk scorecard", "cumulative net R per call type · live calls", `<div class="ag-leg">${leg}</div><div id="agScoreChart">${lineChart(null, live, w)}</div>`, "Net R per resolved call (2R-or-stop, 7-day timeout, after 0.12% costs); open calls are not counted. Samples under 30 calls are not proof." + repTxt);
  }

  /* ---------- 3. style map ---------- */
  const STC = { scalper: CY, swing: GOLD, position: IVORY, mixed: GREY };
  function styleMap(w) {
    const st = G.styles || {};
    if (!st.ready || !(st.pts || []).length) return box("agStyle", "Whale style map", "hold time vs win rate", `<div class="ag-ph">${st.ready ? "No profiles to plot yet." : (esc(st.note || "Whale profiling in progress.") )}</div>`);
    const P = st.pts, H = 260, pl = 34, pr = 12, pt = 12, pb = 26;
    const lx0 = Math.log10(0.5), lx1 = Math.log10(3000);
    const X = (h) => pl + (Math.log10(Math.max(0.5, Math.min(3000, h))) - lx0) / (lx1 - lx0) * (w - pl - pr), Y = (v) => pt + (100 - v) / 100 * (H - pt - pb);
    const mx = Math.max(...P.map((p) => Math.abs(p.pnl)), 1), rad = (p) => 4 + 16 * Math.sqrt(Math.abs(p.pnl) / mx);
    let s = "";
    for (const v of [25, 50, 75, 100]) s += `<line x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 50 ? "#3a4250" : LINE}"/><text x="${pl - 4}" y="${Y(v) + 3}" text-anchor="end">${v}%</text>`;
    for (const [h, l] of [[1, "1h"], [24, "1d"], [168, "1w"], [720, "1mo"]]) s += `<line x1="${X(h)}" x2="${X(h)}" y1="${pt}" y2="${H - pb}" stroke="${LINE}" stroke-dasharray="2 3"/><text x="${X(h)}" y="${H - 8}" text-anchor="middle">${l}</text>`;
    /* Region names live in the legend (scalper / swing / position) so they do not collide with bubbles. */
    const niceName = (w) => {
      const raw = String(w || "");
      if (/^whale_?0x/i.test(raw) || /^0x[0-9a-f]/i.test(raw)) return "";
      return raw;
    };
    const sorted = [...P].sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl));
    const placed = [];
    for (const p of sorted) {
      const c = STC[p.style] || GREY, x = X(p.holdH), y = Y(p.win), r = rad(p);
      const addr = String(p.w || "");
      const isAddr = /^whale_?0x/i.test(addr) || /^0x[0-9a-f]/i.test(addr);
      const label = niceName(p.w);
      const tip = (label || (isAddr ? "Wallet " + addr.replace(/^whale_/, "").slice(0, 8) : addr)) + (p.tier ? " (" + p.tier + ")" : "") + " · hover for the short address · " + (p.styleRaw || p.style || "") + " · median hold " + (p.holdH >= 48 ? (p.holdH / 24).toFixed(1) + "d" : p.holdH.toFixed(1) + "h") + " · win " + p.win + "% · 90d PnL " + usd(p.pnl) + (isAddr ? " · " + addr.replace(/^whale_/, "") : "");
      let lab = "";
      if (label) {
        const lx = x + r + 3, ly = y + 3;
        const hit = placed.some((q) => Math.abs(q.x - lx) < 46 && Math.abs(q.y - ly) < 11);
        if (!hit) {
          placed.push({ x: lx, y: ly });
          lab = `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" class="lbl">${esc(label)}</text>`;
        }
      }
      s += `<g style="cursor:pointer"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${p.pnl >= 0 ? c : "none"}" fill-opacity=".28" stroke="${c}" stroke-width="1.5"/>${lab}<title>${esc(tip)}</title></g>`;
    }
    const leg = Object.entries(STC).map(([k, c]) => `<span><i class="dot" style="background:${c}"></i>${k}${k === "scalper" ? " (<24h)" : k === "swing" ? " (1–7d)" : k === "position" ? " (>7d)" : ""}</span>`).join("") + `<span><i class="dot" style="border:1.5px solid ${GREY};background:none"></i>hollow = 90d loss</span>`;
    return box("agStyle", "Whale style map", `${P.length} graded wallets · profiled ${esc(st.generated || "")} UK`, `<div class="ag-leg">${leg}</div><svg class="ag-chart" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}">${s}</svg>`, esc(st.note || ""));
  }

  /* ---------- 4. rules vs R ---------- */
  function bar(v, scale) {
    if (v == null) return `<div class="bar"><span class="z"></span></div>`;
    const f = Math.min(1, Math.abs(v) / scale) * 50;
    return `<div class="bar"><span class="z"></span><b style="${v >= 0 ? `left:50%;width:${f}%;background:${UP}` : `right:50%;width:${f}%;background:${BUR}`}"></b></div>`;
  }
  function rules() {
    const Rr = G.rules || {}, d = Rr.desk || {}, b = Rr.bot || {}, bk = Rr.buckets || {};
    const vals = [d.followed, d.broken, b.main, b.copy, ...Object.values(d.byRule || {}).flatMap((x) => [x.kept, x.broke]), ...Object.values(bk)].map((x) => x && x.avgR).filter((x) => x != null);
    const sc = Math.max(0.5, ...vals.map(Math.abs));
    const row = (k, s) => `<span class="k">${k}</span>${bar(s && s.n ? s.avgR : null, sc)}<span class="r ${cls(s && s.n ? s.avgR : null)}">${s && s.n ? `${R(s.avgR)} avg · n=${s.n}` : "n=0"}</span>`;
    let h = `<div class="ag-sub">Desk calls (live)${(d.followed?.n || 0) + (d.broken?.n || 0) < 30 ? '<span class="ag-warn">SMALL SAMPLE</span>' : ""}</div>
      <div class="ag-bars">${row("All rules kept", d.followed)}${row("1+ rule broken", d.broken)}</div>`;
    if (!(d.followed && d.followed.n)) h += `<div class="ag-foot" style="padding:4px 0 0">No resolved live call has kept all four rules yet, so here is each rule on its own:</div>`;
    const br = Object.entries(d.byRule || {});
    if (br.length) h += `<table class="ag-tbl"><thead><tr><th>Rule</th><th>Kept</th><th>Broken</th></tr></thead><tbody>${br.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="${cls(v.kept.n ? v.kept.avgR : null)}">${v.kept.n ? R(v.kept.avgR) + " · " + v.kept.n : "–"}</td><td class="${cls(v.broke.n ? v.broke.avgR : null)}">${v.broke.n ? R(v.broke.avgR) + " · " + v.broke.n : "–"}</td></tr>`).join("")}</tbody></table>`;
    h += `<div class="ag-sub">Grok $200 bot (closed trades)${((b.main?.n || 0) + (b.copy?.n || 0)) < 30 ? '<span class="ag-warn">TOO EARLY</span>' : ""}</div><div class="ag-bars">${row("Own 4-hour system", b.main)}${row("Copy-channel", b.copy)}</div>`;
    const bks = Object.entries(bk);
    if (bks.length) h += `<div class="ag-sub">Call quality: wallet agreement (90d replay)</div><div class="ag-bars">${bks.map(([k, v]) => row(k + "% agree", v)).join("")}</div>`;
    return box("agRules", "Rules vs R", "desk and Grok bot only · avg net R per call", h, esc(d.rulesText || "") + " " + esc(b.rulesText || "") + " " + esc(Rr.bucketsNote || ""));
  }

  /* ---------- 5. lessons ---------- */
  function lessons() {
    const L = (G.lessons || {}).cards || [];
    const body = L.length ? `<div class="ag-lessons">${L.map((c) => `<div class="ag-lesson"><h4>${esc(c.t)}</h4><p>${esc(c.x)}</p><span class="src">${esc(c.src)}</span></div>`).join("")}</div>` : `<div class="ag-ph">Lessons appear once enough calls have resolved.</div>`;
    return box("agLessons", "This week's lessons", `refreshed weekly · ${esc((G.lessons || {}).week || "")}`, body, "Generated from the scorecard and backtests. Numbers come straight from the data; nothing is advice.");
  }

  /* ---------- 6. heatmap ---------- */
  function heat() {
    const Hm = G.heat || {}, W = Hm.wallets || [], rows = Hm.rows || [];
    if (!rows.length) return box("agHeat", "Who holds what", "", `<div class="ag-ph">No positions read yet.</div>`);
    const mx = Math.max(...rows.flatMap((r) => r.v.map(Math.abs)), 1), lmx = Math.log10(mx), lmn = 4; // $10k floor
    const cell = (v) => { if (!v) return `<td></td>`; const a = Math.max(0.18, Math.min(1, (Math.log10(Math.abs(v)) - lmn) / (lmx - lmn))); const c = v > 0 ? `rgba(0,196,122,${a.toFixed(2)})` : `rgba(204,85,0,${a.toFixed(2)})`; return `<td style="background:${c}" title="${v > 0 ? "LONG" : "SHORT"} ${usd(Math.abs(v))}"></td>`; };
    const head = `<tr><th></th>${W.map((w) => `<th title="${esc(w.w)} (${esc(w.tier)})"><span>${esc(w.w.length > 8 ? w.w.slice(0, 6) : w.w)}</span></th>`).join("")}<th></th></tr>`;
    const body = rows.map((r) => { const n = r.nl + r.ns, f = n ? r.nl / n : 0.5, k = r.nl > r.ns ? "L" : r.ns > r.nl ? "S" : ""; return `<tr><th>${esc(coinName(r.coin))}</th>${r.v.map(cell).join("")}<td class="cons"><span class="m"><b style="width:${(f * 100).toFixed(0)}%"></b></span><span class="${k}">${r.nl}L/${r.ns}S</span></td></tr>`; }).join("");
    return box("agHeat", "Who holds what", "coins × graded wallets · green long · orange short · brighter = bigger · labelled long/short", `<div class="ag-heat-wrap"><table class="ag-heat"><thead>${head}</thead><tbody>${body}</tbody></table></div>`, esc(Hm.note || ""));
  }

  function width(id, fallback) { const el = $(id); const w = el ? el.clientWidth - 32 : 0; return Math.max(280, Math.round(w || fallback)); }
  function renderInto(el) {
    if (!el || !G) return;
    const want = wanted(el);
    const show = (name) => !want || want.includes(name);
    const wide = Math.min(1440, (el.clientWidth || window.innerWidth));
    const one = window.innerWidth <= 900, half = one ? wide - 32 : Math.round(wide * 7 / 12) - 40;
    const parts = [];
    if (!want) parts.push(`<div class="ag-head"><h2>At a <b>glance</b></h2><span class="note">updated ${uk.format(new Date(G.at))} UK · graded wallets, desk calls and the Grok bot only</span></div>`);
    if (show("compass")) parts.push(compass());
    if (show("score") || show("rules")) {
      const s = show("score") ? scorecard(half) : "";
      const r = show("rules") ? rules() : "";
      parts.push((s && r) ? `<div class="ag-row">${s}${r}</div>` : (s || r));
    }
    if (show("styles") || show("lessons")) {
      const s = show("styles") ? styleMap(half) : "";
      const r = show("lessons") ? lessons() : "";
      parts.push((s && r) ? `<div class="ag-row">${s}${r}</div>` : (s || r));
    }
    if (show("heat")) parts.push(heat());
    el.innerHTML = parts.join("");
    const box = el.querySelector("#agScore, #agStyle");
    if (box) {
      const w2 = width("agScore", half), w3 = width("agStyle", half);
      const sc = el.querySelector("#agScore"), st = el.querySelector("#agStyle");
      if (sc && Math.abs(w2 - half) > 8) sc.outerHTML = scorecard(w2);
      if (st && Math.abs(w3 - half) > 8) st.outerHTML = styleMap(w3);
    }
  }
  function render() { mounts().forEach(renderInto); }
  async function load() { const g = await getData("glance.json"); if (g && g.v) { G = g; render(); const chip=$("chip"), ct=$("chipText"); if (chip && ct && chip.classList.contains("wait")) { chip.className="chip live"; ct.textContent="LIVE"; } const st=$("status"); if (st && st.textContent==="Starting up…") st.textContent="Public desk and bot data"; } else if (!G) { mounts().forEach((el) => { el.innerHTML = ""; }); } }
  let rt = null; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(render, 250); });
  function start() { if (!mounts().length) return; load(); setInterval(load, 5 * 60_000); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
