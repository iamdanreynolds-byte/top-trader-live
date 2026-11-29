/* Home: outcome-first board + compass. Desk and Grok bot data only. Never render personal book wording. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uk = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
  const usd = (n) => { n = Math.abs(Number(n) || 0); if (n >= 1e9) return "$" + (n / 1e9).toFixed(1) + "B"; if (n >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M"; if (n >= 1e3) return "$" + (n / 1e3).toFixed(0) + "k"; return "$" + n.toFixed(0); };
  const coinName = (c) => String(c || "").replace(/^xyz:/, "");
  const R = (n, d = 1) => { n = Number(n); if (!Number.isFinite(n)) return "—"; const s = n > 0 ? "+" : ""; return s + n.toFixed(d) + "R"; };
  const clsR = (n) => !Number.isFinite(Number(n)) ? "" : Number(n) >= 0 ? "pos" : "neg";
  const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : null; };
  const ago = (t, now) => {
    const m = Math.max(0, Math.round((now - t) / 60000));
    if (m < 1) return "now";
    if (m < 60) return m + "m";
    const h = Math.round(m / 60);
    if (h < 24) return h + "h";
    return Math.round(h / 24) + "d";
  };
  /* Public page must never echo personal book phrases that sometimes leak into alert text. */
  function scrub(text) {
    return String(text || "")
      .replace(/\s*You'?re (short|long) [A-Za-z0-9:.]+\.?\s*/gi, " ")
      .replace(/\s*your (book|position|accounts|edge plan|trading)\b/gi, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  function shortPct(size) { return Math.round((1 - (Number(size) || 0)) / 2 * 100); }

  function headline(coins) {
    if (!coins || !coins.length) return { h: "Waiting for the latest wallet read.", s: "The compass fills in once glance data arrives.", side: "flat" };
    const majors = coins.filter((c) => c.major);
    const pool = majors.length ? majors : coins;
    const avg = pool.reduce((a, c) => a + (Number(c.size) || 0), 0) / pool.length;
    const side = avg < -0.15 ? "short" : avg > 0.15 ? "long" : "split";
    const names = pool.map((c) => {
      const size = Number(c.size) || 0;
      const lead = size < 0 ? "short" : "long";
      const pct = lead === "short" ? shortPct(size) : 100 - shortPct(size);
      return `${coinName(c.coin)} ${pct}% ${lead}`;
    });
    if (side === "short") return { h: "Graded wallets are net short the majors.", s: names.join(" · "), side };
    if (side === "long") return { h: "Graded wallets are net long the majors.", s: names.join(" · "), side };
    return { h: "No clean crowd on the majors.", s: names.join(" · "), side };
  }

  function needleAngle(size) { return Math.max(-1, Math.min(1, Number(size) || 0)) * 80; }

  function gauge(c) {
    const size = Number(c.size) || 0;
    const sp = shortPct(size);
    const lead = size < 0 ? "short" : size > 0 ? "long" : "flat";
    const pct = lead === "flat" ? 50 : (lead === "short" ? sp : 100 - sp);
    const ang = needleAngle(size);
    const held = usd((c.ntlL || 0) + (c.ntlS || 0));
    const votes = `${c.nl || 0}L / ${c.ns || 0}S wallets`;
    let shift = "";
    if (c.shift != null && c.shiftFrom) {
      const pts = Math.round((Number(c.shift) || 0) * 100);
      if (pts) {
        const dir = pts < 0 ? "down" : "up";
        const toward = pts < 0 ? "short" : "long";
        shift = `<div class="shift ${dir}">${pts > 0 ? "+" : ""}${pts} pts ${toward}</div>`;
      } else shift = `<div class="shift">Unchanged since ${esc(String(c.shiftFrom).slice(5) || c.shiftFrom)}</div>`;
    }
    const tip = `${coinName(c.coin)}: ${sp}% of graded-wallet size is short. Long ${usd(c.ntlL)} (${c.nl} wallets), short ${usd(c.ntlS)} (${c.ns} wallets). Needle is net long-minus-short notional, from all-short to all-long.`;
    const id = "g-" + coinName(c.coin).replace(/[^A-Za-z0-9]/g, "");
    return `<article class="ttl-gauge" data-tip="${esc(tip)}">
      <div class="coin">${esc(coinName(c.coin))}</div>
      <span class="kind">${c.major ? "Major" : "Most active"}</span>
      <div class="ttl-dial" aria-hidden="true">
        <svg viewBox="0 0 120 70">
          <defs>
            <linearGradient id="${id}" x1="0" x2="1">
              <stop offset="0%" stop-color="#E85A7A"/><stop offset="50%" stop-color="#D4AF37"/><stop offset="100%" stop-color="#00E5FF"/>
            </linearGradient>
          </defs>
          <path d="M10 62 A50 50 0 0 1 110 62" fill="none" stroke="url(#${id})" stroke-width="8" stroke-linecap="round"/>
          <g class="ttl-needle" style="transform:rotate(${ang}deg);transform-origin:60px 62px">
            <line x1="60" y1="62" x2="60" y2="18" stroke="#F7F9FC" stroke-width="2.2" stroke-linecap="round"/>
            <circle cx="60" cy="62" r="3.5" fill="#D4AF37"/>
          </g>
          <text x="12" y="68" fill="#E85A7A" font-size="7" font-family="IBM Plex Mono,monospace">SHORT</text>
          <text x="96" y="68" fill="#00E5FF" font-size="7" font-family="IBM Plex Mono,monospace">LONG</text>
        </svg>
      </div>
      <div class="pct ${lead}">${lead === "flat" ? "SPLIT" : pct + "% " + lead.toUpperCase()}</div>
      <div class="meta">${held} held · ${votes}</div>
      ${shift}
    </article>`;
  }

  function midOf(c, mids) {
    if (!mids) return null;
    const keys = [c.coin, coinName(c.coin), (c.coin || "").replace(/^xyz:/, "")];
    for (const k of keys) { const v = num(mids[k]); if (v != null) return v; }
    return num(c.mark) || num(c.px) || null;
  }

  function timingOf(c, mid) {
    const frozen = typeof c.timing === "object" ? (c.timing.verdict || c.timing.label) : c.timing;
    if (frozen) return String(frozen);
    const lo = num(c.zoneLo), hi = num(c.zoneHi), stop = num(c.stop);
    if (mid == null || lo == null || hi == null) return "open";
    const side = (c.side || "").toUpperCase();
    if (mid >= Math.min(lo, hi) && mid <= Math.max(lo, hi)) return "IN ZONE";
    const atr = Math.abs((num(c.atr) || (stop != null ? Math.abs((lo + hi) / 2 - stop) / 1.5 : 0)));
    if (side === "SHORT") {
      if (mid < Math.min(lo, hi)) return (Math.min(lo, hi) - mid) > 0.5 * (atr || Math.min(lo, hi) * 0.01) ? "CHASE" : "WAIT FOR PULLBACK";
      return "ABOVE ZONE";
    }
    if (mid > Math.max(lo, hi)) return (mid - Math.max(lo, hi)) > 0.5 * (atr || Math.max(lo, hi) * 0.01) ? "CHASE" : "WAIT FOR PULLBACK";
    return "BELOW ZONE";
  }

  function pickFeatured(list, mids) {
    const open = list.filter((c) => {
      const st = String(c.status || "open").toLowerCase();
      return st === "open" || st === "in_zone" || st === "warn";
    });
    if (!open.length) return null;
    const rank = (c) => {
      const mid = midOf(c, mids);
      const lo = num(c.zoneLo), hi = num(c.zoneHi);
      const inZone = mid != null && lo != null && hi != null && mid >= Math.min(lo, hi) && mid <= Math.max(lo, hi);
      const major = /^(BTC|ETH|SOL|HYPE)$/i.test(coinName(c.coin)) ? 1 : 0;
      const ap = (c.tier === "A+" || c.aPlus) ? 1 : 0;
      return (inZone ? 8 : 0) + ap * 4 + major * 2 + (c.t || 0) / 1e15;
    };
    return open.slice().sort((a, b) => rank(b) - rank(a))[0];
  }

  function renderRange(c, mid) {
    const side = (c.side || "").toUpperCase();
    const lo = num(c.zoneLo), hi = num(c.zoneHi), stop = num(c.stop), tp = num(c.target);
    const pts = [lo, hi, stop, tp, mid].filter((x) => x != null);
    if (pts.length < 3) return "";
    const min = Math.min(...pts), max = Math.max(...pts);
    const pad = (max - min) * 0.08 || 1;
    const x = (v) => ((v - (min - pad)) / ((max + pad) - (min - pad))) * 100;
    const z1 = lo != null && hi != null ? Math.min(x(lo), x(hi)) : 0;
    const z2 = lo != null && hi != null ? Math.abs(x(hi) - x(lo)) : 0;
    const mark = mid != null ? `<i class="mark" style="left:${x(mid).toFixed(2)}%" title="Last ${mid}"></i><span class="lbl mid" style="left:${x(mid).toFixed(2)}%">px ${fmtPx(mid)}</span>` : "";
    const stopL = stop != null ? `<span class="lbl ${x(stop) < 12 ? "l" : x(stop) > 88 ? "r" : ""}" style="left:${x(stop).toFixed(2)}%;top:-2px;color:var(--short)">stop ${fmtPx(stop)}</span>` : "";
    const tpL = tp != null ? `<span class="lbl ${x(tp) < 12 ? "l" : x(tp) > 88 ? "r" : ""}" style="left:${x(tp).toFixed(2)}%;top:-2px;color:var(--cyan)">TP ${fmtPx(tp)}</span>` : "";
    return `<div class="ttl-range" data-tip="Gold band is the entry zone. White tick is the last price. Stop is −1R (invalidation). TP is +2R.">
      <div class="track"></div>
      ${lo != null && hi != null ? `<div class="zone" style="left:${z1.toFixed(2)}%;width:${Math.max(z2, 1.2).toFixed(2)}%"></div>` : ""}
      ${mark}${stopL}${tpL}
    </div>`;
  }

  function fmtPx(n) {
    n = Number(n); if (!Number.isFinite(n)) return "—";
    const a = Math.abs(n);
    const d = a >= 1000 ? 1 : a >= 100 ? 2 : a >= 1 ? 3 : 5;
    return n.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function dists(c, mid) {
    const side = (c.side || "").toUpperCase();
    const entry = num(c.entry) != null ? num(c.entry) : (num(c.zoneLo) != null && num(c.zoneHi) != null ? (num(c.zoneLo) + num(c.zoneHi)) / 2 : null);
    const stop = num(c.stop), tp = num(c.target);
    const risk = entry != null && stop != null ? Math.abs(entry - stop) : null;
    const pct = (from, to) => { if (from == null || to == null || !from) return "—"; const p = (to - from) / from * 100; return (p >= 0 ? "+" : "") + p.toFixed(2) + "%"; };
    const rAway = (from, to) => { if (from == null || to == null || !risk) return "—"; return R((to - from) / risk * (side === "SHORT" ? -1 : 1), 2); };
    /* For a short: profit is mid falling. Distance to stop is how much mid can rise. */
    const toStopPct = mid != null && stop != null ? ((stop - mid) / mid) * 100 : null;
    const toTpPct = mid != null && tp != null ? ((tp - mid) / mid) * 100 : null;
    const toEntryPct = mid != null && entry != null ? ((entry - mid) / mid) * 100 : null;
    const stopLabel = side === "SHORT"
      ? (toStopPct == null ? "—" : Math.abs(toStopPct).toFixed(2) + "% above")
      : (toStopPct == null ? "—" : Math.abs(toStopPct).toFixed(2) + "% below");
    const tpLabel = side === "SHORT"
      ? (toTpPct == null ? "—" : Math.abs(toTpPct).toFixed(2) + "% below")
      : (toTpPct == null ? "—" : Math.abs(toTpPct).toFixed(2) + "% above");
    const entryLabel = toEntryPct == null ? "—" : ((side === "SHORT" ? -toEntryPct : toEntryPct) >= 0
      ? Math.abs(toEntryPct).toFixed(2) + "% past entry"
      : Math.abs(toEntryPct).toFixed(2) + "% to entry");
    const stopHot = mid != null && stop != null && Math.abs(mid - stop) / (risk || Math.abs(stop) * 0.01) < 0.35;
    const tpHot = mid != null && tp != null && Math.abs(mid - tp) / (risk || Math.abs(tp) * 0.01) < 0.35;
    return `<div class="ttl-dists">
      <div data-tip="How far the last price is from the middle of the entry zone."><div class="k">Entry</div><div class="v">${entryLabel}</div></div>
      <div data-tip="Distance to the reduce-only stop (−1R). If this is tight, the call is close to being invalidated."><div class="k">To stop</div><div class="v ${stopHot ? "hot" : ""}">${stopLabel}${risk && mid != null && stop != null ? " · " + R(Math.abs(stop - mid) / risk, 2) : ""}</div></div>
      <div data-tip="Distance to the +2R target."><div class="k">To target</div><div class="v ${tpHot ? "ok" : ""}">${tpLabel}${risk && mid != null && tp != null ? " · " + R(Math.abs(tp - mid) / risk, 2) : ""}</div></div>
    </div>`;
  }


  function pulseCell(href, k, v, d) {
    return `<a href="${href}"><span class="k">${esc(k)}</span><span class="v">${v}</span>${d ? `<span class="d">${d}</span>` : ""}</a>`;
  }

  function renderPulse(ctx) {
    const el = $("homePulse"); if (!el) return;
    const { head, coins, featured, mid, live, now, cal, g, calls } = ctx;
    const bias = head.side === "short" ? "Short bias" : head.side === "long" ? "Long bias" : "No clean bias";
    const coinBits = (coins || []).slice(0, 6).map((c) => {
      const size = Number(c.size) || 0;
      const lead = size < 0 ? "short" : size > 0 ? "long" : "flat";
      const pct = lead === "flat" ? 50 : (lead === "short" ? shortPct(size) : 100 - shortPct(size));
      return `${coinName(c.coin)} ${pct}% ${lead}`;
    }).join(" · ");

    let callV = "No open desk call";
    let callD = "Nothing to take";
    if (featured) {
      const side = (featured.side || "").toUpperCase();
      const st = timingOf(featured, mid);
      callV = `${esc(coinName(featured.coin))} ${esc(side)} · ${esc(st)}`;
      const entry = num(featured.entry) != null ? num(featured.entry) : (num(featured.zoneLo) != null && num(featured.zoneHi) != null ? (num(featured.zoneLo) + num(featured.zoneHi)) / 2 : null);
      const stop = num(featured.stop), tp = num(featured.target);
      if (mid != null) {
        const bits = [`Last ${fmtPx(mid)}`];
        if (entry != null) {
          const toE = ((entry - mid) / mid) * 100;
          const past = (side === "SHORT" ? -toE : toE) >= 0;
          bits.push(Math.abs(toE).toFixed(1) + "% " + (past ? "past entry" : "to entry"));
        }
        if (stop != null) bits.push(Math.abs((stop - mid) / mid * 100).toFixed(1) + "% to stop");
        if (tp != null) bits.push(Math.abs((tp - mid) / mid * 100).toFixed(1) + "% to TP");
        callD = bits.join(" · ");
      } else {
        const bits = [];
        if (featured.zoneLo != null) bits.push("Zone " + fmtPx(featured.zoneLo) + "–" + fmtPx(featured.zoneHi));
        if (stop != null) bits.push("Stop " + fmtPx(stop));
        if (tp != null) bits.push("TP " + fmtPx(tp));
        bits.push("Last price updating…");
        callD = bits.join(" · ");
      }
    }

    const moves = collectMoves(live, now);
    const moveV = moves.length ? `${moves.length} in the last 8h` : "No moves in the last 8h";
    const last = moves[0];
    const moveD = last ? `${ago(last.t, now)} · ${esc(last.text)}` : "Tracked graded wallets only";

    const items = systemItems(cal, g, calls);
    const count = (st) => items.filter((it) => it.status === st).length;
    const testing = count("TESTING") + count("TOO EARLY") + count("PAPER") + count("NOT PROVEN");
    const untested = count("UNTESTED");
    const provenN = count("PROVEN");
    const cutN = count("CUT") + count("DROPPED");
    const sysV = [
      testing ? testing + " testing" : null,
      untested ? untested + " untested" : null,
      provenN ? provenN + " proven" : "none proven",
      cutN ? cutN + " cut" : "none cut",
    ].filter(Boolean).join(" · ");
    const sysD = items.map((it) => `<span class="ttl-pulse-sys"><span class="st ${stClass(it.status)}">${esc(it.status)}</span>${esc(it.label.split(" (")[0])}</span>`).join("");

    const minN = (cal && cal.minN) || 30;
    const proven = (cal && cal.proven) || [];
    const drops = (cal && cal.copyDrops) || [];
    const lesson = ((g && g.lessons && g.lessons.cards) || [])[0];
    const learnV = proven.length || drops.length
      ? `${proven.length ? proven.length + " promoted" : "none proven"} · ${drops.length ? drops.length + " cut" : "none cut"}`
      : "None proven or cut yet";
    const learnD = `Proof: ${minN} resolved calls and a 95% CI of average net R above 0.` + (lesson ? " " + esc(lesson.t) + "." : "");

    el.innerHTML = [
      pulseCell("#homeRegime", "Regime", esc(bias), esc(coinBits)),
      pulseCell("#homeLiveCall", "Live call", callV, esc(callD)),
      pulseCell("#homeMoves", "Moves", esc(moveV), moveD),
      pulseCell("#homeSystems", "Systems", esc(sysV), sysD),
      pulseCell("#homeLearning", "Learning", esc(learnV), learnD),
    ].join("");
  }

  function renderRegime(head, coins) {
    const el = $("homeRegime"); if (!el) return;
    const chips = (coins || []).map((c) => {
      const size = Number(c.size) || 0;
      const lead = size < 0 ? "short" : size > 0 ? "long" : "flat";
      const pct = lead === "flat" ? 50 : (lead === "short" ? shortPct(size) : 100 - shortPct(size));
      return `<span class="ttl-chip ${lead}" data-tip="${esc(coinName(c.coin))}: ${pct}% of graded-wallet size is ${lead}."><i></i>${esc(coinName(c.coin))} ${pct}% ${lead}</span>`;
    }).join("");
    const label = head.side === "short" ? "Short bias" : head.side === "long" ? "Long bias" : "No clean bias";
    el.innerHTML = `<div class="ttl-h"><h2>Market regime</h2><span class="note" data-tip="Bias is the average size-weighted lean of graded wallets on the majors. It is a crowd read, not a forecast.">Graded wallets</span></div>
      <div class="ttl-bias"><b>${esc(label)}</b></div>
      <p class="note" style="margin:0 0 8px">${esc(head.h)}</p>
      <div class="ttl-chips">${chips}</div>`;
  }

  function renderLiveCall(list, mids) {
    const el = $("homeLiveCall"); if (!el) return;
    const c = pickFeatured(list, mids);
    if (!c) { el.innerHTML = `<div class="ttl-h"><h2>Live call</h2></div><p class="ttl-wait">No open desk call right now. Nothing to take.</p>`; return; }
    const mid = midOf(c, mids);
    const side = (c.side || "").toUpperCase();
    const st = timingOf(c, mid);
    const tag = /CHASE/i.test(st) ? "tag-warn" : /ZONE/i.test(st) ? "tag-open" : "tag-warn";
    el.innerHTML = `<div class="ttl-call-hero">
      <div class="ttl-h"><h2>Live call</h2><a class="ttl-link" href="calls.html#${esc(c.id || c.coin)}">All calls <span aria-hidden="true">→</span></a></div>
      <div class="symline">
        <span class="sym">${esc(coinName(c.coin))}</span>
        <span class="tag tag-${side === "LONG" ? "long" : "short"}">${esc(side)}</span>
        <span class="tag ${tag}">${esc(st)}</span>
        ${c.tier === "A+" || c.aPlus ? `<span class="tag tag-warn" data-tip="A+ is a confluence flag, not a reason to size up.">A+</span>` : ""}
        ${mid != null ? `<span class="note mono">Last ${fmtPx(mid)}</span>` : `<span class="note">Last price updating…</span>`}
      </div>
      ${renderRange(c, mid)}
      ${mid != null ? dists(c, mid) : `<div class="ttl-dists">
        <div><div class="k">Zone</div><div class="v">${c.zoneLo != null ? esc(fmtPx(c.zoneLo)) + " – " + esc(fmtPx(c.zoneHi)) : "—"}</div></div>
        <div><div class="k">Stop</div><div class="v">${c.stop != null ? esc(fmtPx(c.stop)) : "—"}</div></div>
        <div><div class="k">Target</div><div class="v">${c.target != null ? esc(fmtPx(c.target)) : "—"}</div></div>
      </div>`}
    </div>`;
  }

  function renderMoves(live, now) {
    const el = $("homeMoves"); if (!el) return;
    const top = collectMoves(live, now).slice(0, 5);
    const body = top.length
      ? `<ul class="ttl-moves">${top.map((r) => `<li>
          <span class="ago">${esc(ago(r.t, now))}</span>
          <span class="txt">${esc(r.text)}</span>
          <span class="sz">${r.ntl ? usd(r.ntl) : esc(coinName(r.coin) || "")}</span>
        </li>`).join("")}</ul>`
      : `<p class="ttl-wait">No tracked-wallet moves in the last eight hours.</p>`;
    el.innerHTML = `<div class="ttl-h"><h2>Fresh wallet moves</h2><a class="ttl-link" href="traders.html">Traders <span aria-hidden="true">→</span></a></div>
      <p class="note" style="margin:0 0 8px" data-tip="Adds, cuts, flips and closes from graded wallets in the last eight hours. Desk and public wallet data only.">Last 8 hours · graded wallets</p>${body}`;
  }

  function stClass(v) {
    const s = String(v || "").toUpperCase();
    if (s === "PROVEN") return "st-proven";
    if (s === "CUT" || s === "DROPPED") return "st-cut";
    if (s === "LIVE") return "st-live";
    if (s === "TESTING" || s === "NOT PROVEN" || s === "PAPER" || s === "TOO EARLY") return "st-test";
    return "st-untested";
  }


  function systemItems(cal, g, calls) {
    const live = (cal && cal.live) || {};
    const setup = live.setup || {};
    const copy = (cal && cal.copy) || {};
    const series = (g && g.score && g.score.series) || {};
    const bot = (g && g.rules && g.rules.bot) || {};
    const callRule = (calls && calls.rule) || {};
    const ote = (calls && calls.ote) || {};
    const pack = (label, status, meta, tip) => ({ label, status, meta, tip });
    const fromBucket = (label, b, fallbackStatus, tip) => {
      if (!b || b.n == null) return pack(label, "UNTESTED", "No live sample yet", tip + " Labelled untested until it has a live sample.");
      const v = b.verdict || fallbackStatus;
      const status = v === "PROVEN" ? "PROVEN" : v === "NO DATA" ? "UNTESTED" : (b.n > 0 ? "TESTING" : "UNTESTED");
      const need = b.need != null ? `, ${b.need} more to test at scale` : "";
      const avg = b.avgRnet != null ? ` · ${R(b.avgRnet, 2)} avg` : "";
      return pack(label, status, `n=${b.n}${avg}${need}`, tip);
    };
    const items = [
      fromBucket("Majority (wallets + 4h)", setup.wallet_trend4h, callRule.status === "LIVE" ? "LIVE" : "TESTING",
        "The main desk rule: follow graded-wallet agreement when it lines up with the 4h trend. PROVEN needs 30 independent resolved calls and a 95% confidence interval of average net R above zero."),
      fromBucket("4h trend (OTE)", setup.trend4h_ote, ote.status === "LIVE" ? "LIVE" : "TESTING",
        "ICT 62% retracement entries on a 4h trend. Backtest badge is separate from live proof."),
      pack("Edge engine", (series.edge && series.edge.n) ? "TESTING" : "UNTESTED",
        series.edge && series.edge.n ? `${series.edge.n} resolved · ${R(series.edge.totR, 1)} total` : "No resolved live calls yet",
        "Edge-engine calls on the live book. Untested until there is a meaningful sample; currently not proven at scale."),
      fromBucket("Copy", copy.all, "UNTESTED",
        "Copy-engine ideas, scored the same way but kept in their own bucket. Dropped from Telegram only if n≥30 and the 95% CI of average net R is entirely below zero."),
      pack("A+ flag", (series.aplus && series.aplus.n) ? "TESTING" : "UNTESTED",
        series.aplus && series.aplus.n ? `${series.aplus.n} resolved` : "No A+ calls resolved yet",
        "A+ is a confluence flag, not a size-up. Untested until enough A+ calls have resolved."),
      pack("Grok $200 bot", (bot.main && bot.main.n) || (bot.closedN) ? "TESTING" : "TOO EARLY",
        bot.closedN || (bot.main && bot.main.n) ? `${bot.closedN || bot.main.n} closed` : `${bot.openN || 0} open · none closed yet`,
        "The public bot's own 4h system. Too early to judge until 30 closed trades."),
    ];
    if (ote.status === "LIVE" && items[1].status === "TESTING") items[1].meta = (ote.badge ? ote.badge + " backtest · " : "") + items[1].meta;
    if (callRule.status === "PAPER") items[0].meta = "Paper · " + items[0].meta;
    return items;
  }

  function collectMoves(live, now) {
    const rows = [];
    for (const a of (live && live.alerts) || []) {
      const age = now - a.t;
      if (age > 8 * 3600_000) continue;
      const kind = a.kind || "";
      if (!/copy_exit|top5_closed|invalidation/.test(kind)) continue;
      const text = scrub(a.text || "").replace(/xyz:/g, "");
      if (!text) continue;
      rows.push({ t: a.t, kind, coin: a.coin, text, level: a.level });
    }
    for (const f of (live && live.flips) || []) {
      if (now - f.t > 8 * 3600_000) continue;
      if ((f.ntl || 0) < 100000 && !f.relevant) continue;
      const who = f.who || "Wallet";
      const act = f.kind === "flipped" ? "flipped" : f.kind === "closed" ? "closed" : f.kind;
      rows.push({ t: f.t, kind: "flip", coin: f.coin, text: `${who} ${act} a ${esc(f.side || "").toLowerCase()} in ${coinName(f.coin)}`, ntl: f.ntl });
    }
    rows.sort((a, b) => b.t - a.t);
    const seen = new Set();
    const uniq = [];
    for (const r of rows) {
      const k = r.kind + "|" + r.coin + "|" + Math.round(r.t / 120000);
      if (seen.has(k)) continue; seen.add(k); uniq.push(r);
    }
    return uniq;
  }

  function renderSystems(cal, g, calls) {
    const el = $("homeSystems"); if (!el) return;
    const minN = (cal && cal.minN) || 30;
    const proven = (cal && cal.proven) || [];
    const drops = (cal && cal.copyDrops) || [];
    const items = systemItems(cal, g, calls);

    const rows = items.map((it) => `<div class="ttl-sys-row" data-tip="${esc(it.tip)}">
      <div class="ttl-sys-copy"><div class="name">${esc(it.label)}</div><div class="meta">${esc(it.meta)}</div></div>
      <span class="st ${stClass(it.status)}">${esc(it.status)}</span>
    </div>`).join("");
    const proof = `At-scale proof: ${minN} resolved calls and a 95% CI of average net R above 0. ${proven.length ? proven.length + " proven." : "None proven yet."}${drops.length ? " Cut: " + drops.length + " copy bucket(s)." : " No systems cut."}`;
    el.innerHTML = `<div class="ttl-h"><h2>System health</h2><a class="ttl-link" href="systems.html">Systems <span aria-hidden="true">→</span></a></div>
      <div class="ttl-sys">${rows}</div>
      <p class="note" style="margin:10px 0 0" data-tip="${esc((cal && cal.rules) || proof)}">${esc(proof)}</p>`;
  }

  function renderLearning(g, cal) {
    const el = $("homeLearning"); if (!el) return;
    const cards = [];
    const minN = (cal && cal.minN) || 30;
    const proven = (cal && cal.proven) || [];
    const drops = (cal && cal.copyDrops) || [];
    cards.push({
      t: "At-scale proof standard",
      x: `A system is only labelled PROVEN after ${minN} independent resolved calls and a 95% confidence interval of average net R above zero. ${proven.length ? proven.length + " lane(s) currently meet that bar." : "No lane meets that bar yet — treat live results as unproven."}`,
      src: "Calibration",
    });
    if (drops.length) {
      cards.push({ t: "Systems cut", x: drops.map((d) => (d.label || d.key || d)).join(", ") + " were dropped because the 95% CI of average net R sat entirely below zero at n≥30.", src: "Calibration" });
    } else {
      cards.push({ t: "No systems cut", x: "No copy or desk lane has been dropped. A lane is only cut once it has 30 resolved calls and the 95% CI of average net R is entirely below zero.", src: "Calibration" });
    }
    for (const c of ((g && g.lessons && g.lessons.cards) || [])) cards.push(c);
    el.innerHTML = cards.map((c) => `<article class="ttl-lesson-card">
      <h3>${esc(c.t)}</h3>
      <p>${esc(c.x)}</p>
      <span class="ttl-src">${esc(c.src || "")}</span>
    </article>`).join("");
  }

  function callCard(c) {
    const side = (c.side || "").toUpperCase();
    const st = c.status || "open";
    const zone = (c.zoneLo != null && c.zoneHi != null) ? `${fmtPx(c.zoneLo)} – ${fmtPx(c.zoneHi)}` : (c.entry != null ? fmtPx(c.entry) : "—");
    const tip = `${c.coin} ${side}. Entry zone is where the desk would buy or sell. Stop is −1R (the invalidation). Target is +2R. Status is whether price is still in the zone.`;
    return `<a class="ttl-call" href="calls.html#${esc(c.id || c.coin)}" data-tip="${esc(tip)}">
      <div class="row1">
        <span class="sym">${esc(coinName(c.coin))}</span>
        <span class="tag tag-${side === "LONG" ? "long" : "short"}">${esc(side)}</span>
      </div>
      <div class="row1"><span class="tag tag-open">${esc(String(st).replace(/_/g, " "))}</span>
        ${c.weekend ? `<span class="tag tag-warn">Weekend</span>` : ""}
        ${c.tier === "A+" || c.aPlus ? `<span class="tag tag-warn">A+</span>` : ""}</div>
      <div class="nums">
        <div><div class="k">Zone</div><div class="v">${esc(zone)}</div></div>
        <div><div class="k">Stop</div><div class="v">${c.stop != null ? esc(fmtPx(c.stop)) : "—"}</div></div>
        <div><div class="k">Target</div><div class="v">${c.target != null ? esc(fmtPx(c.target)) : "—"}</div></div>
      </div>
    </a>`;
  }

  function kpi(label, totR, n, tip) {
    const v = Number(totR) || 0;
    return `<div class="ttl-kpi" data-tip="${esc(tip)}">
      <div class="k">${esc(label)}</div>
      <div class="v ${clsR(v)}" data-count="${v.toFixed(1)}" data-decimals="1" data-sign="1" data-suffix="R">${R(v, 1)}</div>
      <div class="d">${n ? n + " resolved call" + (n === 1 ? "" : "s") : "None resolved yet"}</div>
    </div>`;
  }

  let mids = {};
  async function fetchMids(coins) {
    for (let i = 0; i < 2; i++) {
      try {
        const r = await fetch("https://api.hyperliquid.xyz/info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "allMids" }) });
        if (r.status === 429) { await new Promise((res) => setTimeout(res, 1500 * (i + 1))); continue; }
        if (!r.ok) return;
        const o = await r.json();
        if (o && typeof o === "object") { for (const k of Object.keys(o)) mids[k] = o[k]; }
        return;
      } catch { await new Promise((res) => setTimeout(res, 800)); }
    }
  }

  async function render() {
    const get = window.TTLShell && window.TTLShell.getData;
    if (!get) return;
    const [g, calls, live, rec, cal] = await Promise.all([
      get("glance.json"), get("calls.json"), get("live.json"), get("record.json"), get("calibration.json"),
    ]);
    const coins = (g && g.compass && g.compass.coins) || [];
    const head = headline(coins);
    const h1 = $("homeHeadline"), lede = $("homeLede"), kick = $("homeKicker");
    if (h1) h1.textContent = head.h;
    if (lede) lede.textContent = head.s;
    if (kick && g && g.at) kick.innerHTML = `<span class="dot"></span>Smart money now · updated ${uk.format(new Date(g.at))} UK`;

    const now = (live && live.at) || Date.now();
    const list = ((calls && calls.calls) || []).filter((c) => (c.status || "open") !== "cancelled").sort((a, b) => ((b.tier === "A+" || b.aPlus) - (a.tier === "A+" || a.aPlus)) || (b.t - a.t));
    const open = list.filter((c) => { const st = String(c.status || "open").toLowerCase(); return st === "open" || st === "in_zone" || st === "warn"; });

    renderRegime(head, coins);
    renderLiveCall(open, mids);
    renderMoves(live, now);
    renderSystems(cal, g, calls);
    renderLearning(g, cal);
    const featured = pickFeatured(open, mids);
    renderPulse({ head, coins, featured, mid: featured ? midOf(featured, mids) : null, live, now, cal, g, calls });

    const compass = $("homeCompass");
    if (compass) compass.innerHTML = coins.length ? coins.map(gauge).join("") : `<p class="ttl-empty">Compass unavailable — glance data did not load.</p>`;

    const show = (open.length ? open : list).slice(0, 5);
    const box = $("homeCalls");
    const note = $("homeCallsNote");
    if (note) note.textContent = list.length ? `${list.length} logged today · ${open.length} open` : "No calls logged yet today";
    if (box) box.innerHTML = show.length ? show.map(callCard).join("") : `<p class="ttl-empty">No desk calls yet today. Nothing to take.</p>`;

    const S = (g && g.score && g.score.series) || {};
    const kpis = $("homeKpis");
    if (kpis) {
      kpis.innerHTML = [
        kpi("Majority", S.majority && S.majority.totR, S.majority && S.majority.n, "Net R of resolved majority calls (2R-or-stop, 7-day timeout, after 0.12% costs). Open calls are not counted. Under 30 is a small sample, not proof."),
        kpi("4h trend", S.trend4h && S.trend4h.totR, S.trend4h && S.trend4h.n, "Net R of resolved 4-hour trend (OTE) calls, scored the same way as majority."),
        kpi("Edge engine", S.edge && S.edge.totR, S.edge && S.edge.n, "Net R of resolved edge-engine calls. A negative number means this lane has been losing on the live book."),
        kpi("Copy", S.copy && S.copy.totR, S.copy && S.copy.n, "Net R of resolved copy-engine calls. Zero resolved means this lane has not had a completed live trade yet."),
      ].join("");
    }

    const alerts = $("homeAlerts");
    const items = ((live && live.alerts) || []).map((a) => ({ ...a, text: scrub(a.text || a.msg || "") })).filter((a) => a.text).slice(0, 4);
    if (alerts) {
      alerts.innerHTML = items.length
        ? `<ul class="feed">${items.map((a) => `<li>${esc(a.text)}</li>`).join("")}</ul>`
        : `<p class="note pad">No fresh alerts.</p>`;
    }

    const recEl = $("homeRecord");
    if (recEl && rec && rec.totals) {
      const t = rec.totals;
      recEl.innerHTML = `<div class="ttl-kpi" data-tip="Every desk call, scored the same way, for the current week. A+ is a flag, not a reason to size up. Under 30 resolved calls is not proof.">
        <div class="k">Desk week</div>
        <div class="v ${clsR(t.totalR)}" data-count="${Number(t.totalR || 0)}" data-decimals="1" data-sign="1" data-suffix="R">${R(t.totalR, 1)}</div>
        <div class="d">${t.n || 0} logged · ${t.closed || 0} closed · ${t.win != null ? t.win + "% win" : "—"}</div>
      </div>`;
    }

    if (window.TTLShell) window.TTLShell.runCounts();
    const st = $("status"); if (st && st.textContent === "Starting up…") { st.textContent = "Home · public desk and bot data"; st.className = ""; }
    const chip = $("chip"), ct = $("chipText");
    if (chip && g) { chip.className = "chip live"; if (ct) ct.textContent = "LIVE"; }

    /* Second pass: live marks for the featured call, without blocking first paint. */
    await fetchMids(open.map((c) => c.coin));
    if (Object.keys(mids).length) {
      renderLiveCall(open, mids);
      const featured = pickFeatured(open, mids);
      renderPulse({ head, coins, featured, mid: featured ? midOf(featured, mids) : null, live, now, cal, g, calls });
    }
  }

  function start() {
    const go = () => render();
    if (window.TTLShell) go(); else document.addEventListener("DOMContentLoaded", () => setTimeout(go, 0));
    setInterval(go, 5 * 60 * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
