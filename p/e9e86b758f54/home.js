/* Desk (Home), round 3 (30 Nov 2026, A9/A11/A12/A13/A14). One question: is there a Trade Desk call to act on?
   Order: status line, one-sentence desk note, the call (or the open calls), what would change our mind,
   the record line, positioning, how this works. Desk and channel data only. No copy actions, no lanes. */
(() => {
  const $ = (id) => document.getElementById(id);
  const T = () => window.TTL || {};
  const esc = (...a) => T().esc(...a);
  const ukF = (t) => T().uk.format(new Date(t));
  const hm = (t) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(t));
  const coinName = (c) => T().coinName(c);
  const fmtPx = (p) => T().fmtPx(p);
  const sR = (v, d = 2) => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Number(v)).toFixed(d) + "R";
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  const nWord = (n) => words[n] || String(n);
  let mids = {};

  function sideWord(c) { return String(c.side || "").toLowerCase(); }
  function leftTxt(act) {
    if (!act || !act.sentAt) return "";
    const ms = act.sentAt + T().ENTER_MAX_MS - Date.now();
    if (ms <= 0) return "";
    const m = Math.round(ms / 60000);
    return m >= 60 ? Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0") + "m left" : m + "m left";
  }

  /* Positioning sentence for the desk note (A12 tone: plain, factual, no adjectives that sell). */
  function bookLine(coins) {
    const pool = (coins || []).filter((c) => c.major);
    if (!pool.length) return "The latest graded-wallet read has not arrived yet.";
    const mean = pool.reduce((a, c) => a + (Number(c.size) || 0), 0) / pool.length;
    const top = pool.slice().sort((a, b) => Math.abs(b.size) - Math.abs(a.size))[0];
    const lean = mean < -0.15 ? "net short the majors" : mean > 0.15 ? "net long the majors" : "split across the majors";
    const tail = top && Math.abs(top.size) > 0.3 ? ", most heavily in " + coinName(top.coin) : "";
    return "Graded wallets are " + lean + tail + ".";
  }

  function note(open, featured, act, coins, fresh) {
    const n = open.length;
    if (featured && act && act.kind === "enter") {
      const until = hm(act.sentAt + T().ENTER_MAX_MS);
      return { h: "One channel call is open for entry: " + coinName(featured.coin) + " " + sideWord(featured) + ".",
        s: "Sent to the Trade Desk channel at " + hm(act.sentAt) + " UK. Price is still close to the entry (less than 0.3R against, 0.5R in favour), so a market entry stays valid until " + until + " UK." };
    }
    if (n) {
      const why = n === 1
        ? (fresh ? "It is outside its entry window right now." : "Prices are stale, so it is not marked for entry.")
        : (fresh ? "None is in its entry window right now." : "Prices are stale, so none is marked for entry.");
      return { h: (n === 1 ? "One channel call is open. " : nWord(n) + " channel calls are open. ") + why,
        s: "Open calls stay on this page until the desk scorer resolves them. " + bookLine(coins) };
    }
    return { h: "No channel call is open.", s: bookLine(coins) + " A new call appears here when it is posted to the Trade Desk channel." };
  }

  function pathHtml(act) {
    const { entry, stop, target, mid } = act;
    if (entry == null || stop == null || target == null) return "";
    const pts = [entry, stop, target].concat(mid != null ? [mid] : []);
    const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
    const x = (p) => 4 + ((p - lo) / span) * 92;
    return `<div class="dk-path" aria-hidden="true"><div class="ln"></div>
      <span class="tk" style="left:${x(target)}%"></span><span class="lb" style="left:${x(target)}%">Target</span>
      <span class="tk" style="left:${x(entry)}%"></span><span class="lb" style="left:${x(entry)}%">Entry</span>
      <span class="tk" style="left:${x(stop)}%"></span><span class="lb" style="left:${x(stop)}%">Stop</span>
      ${mid != null ? `<span class="now" style="left:${x(mid)}%" title="Now"></span>` : ""}</div>`;
  }

  function callCard(c, fresh) {
    const mid = fresh ? T().midOf(c, mids) : null;
    const act = T().actionStatus(c, mid, { live: mid != null });
    const enter = act.kind === "enter";
    const chip = enter ? "Enter now · " + leftTxt(act) : act.label;
    const riskPct = act.entry && act.stop ? (Math.abs(act.entry - act.stop) / act.entry * 100).toFixed(1) + "%" : "—";
    const side = String(c.side || "").toUpperCase();
    return `<article class="ttl-card dk-call${enter ? " is-enter" : ""}">
      <div class="dk-call-top"><div class="dk-sym">${esc(coinName(c.coin))} <span class="dk-side ${side === "LONG" ? "up" : "down"}">${side === "LONG" ? "▲" : "▼"} ${esc(side)}</span></div>
        <span class="dk-chip${enter ? " enter" : ""}">${esc(chip)}</span></div>
      <div class="dk-lv"><div><span class="k">Entry</span><span class="v">${esc(fmtPx(c.entry))}</span></div><div><span class="k">Stop</span><span class="v">${esc(fmtPx(c.stop))}</span></div><div><span class="k">Target</span><span class="v">${esc(fmtPx(c.target))}</span></div></div>
      ${pathHtml(act)}
      <div class="dk-lv"><div><span class="k">Now</span><span class="v">${mid != null ? esc(fmtPx(mid)) : "No fresh quote"}</span></div><div><span class="k">Risk to stop</span><span class="v">${esc(riskPct)}</span></div><div><span class="k">Reward : risk</span><span class="v">${c.rr != null ? esc(Number(c.rr).toFixed(1)) + " : 1" : "—"}</span></div></div>
      ${c.r2px != null ? `<p class="dk-meta">Scored at +2R (${esc(fmtPx(c.r2px))}) or the stop, whichever comes first.</p>` : ""}
      <p class="dk-meta">Sent to the channel ${esc(ukF(act.sentAt || c.sentAt || c.t))} UK. ${esc(act.soWhat || "")}</p>
    </article>`;
  }

  function openRow(c, fresh) {
    const mid = fresh ? T().midOf(c, mids) : null;
    const act = T().actionStatus(c, mid, { live: mid != null });
    const side = String(c.side || "").toUpperCase();
    return `<li><span class="c"><b>${esc(coinName(c.coin))}</b> <span class="dk-side ${side === "LONG" ? "up" : "down"}">${esc(side)}</span></span>
      <span class="l mono">${esc(fmtPx(c.entry))} → ${esc(fmtPx(c.target))} · stop ${esc(fmtPx(c.stop))}</span>
      <span class="s">${esc(act.kind === "enter" ? "Enter now" : act.label)}</span><span class="t mono">${esc(ukF(act.sentAt || c.sentAt || c.t))}</span></li>`;
  }

  function counterPanel(c) {
    const k = c && c.counter;
    if (!k) return "";
    const side = String(c.side || "").toUpperCase(), opp = side === "LONG" ? "short" : "long";
    const rows = [];
    rows.push([`4-hour close beyond ${fmtPx(c.stop)}`, "Stop"]);
    if (k.of != null) rows.push([k.opp ? `${nWord(k.opp)} graded wallet${k.opp === 1 ? "" : "s"} now ${opp} ${coinName(c.coin)}` : `No graded wallet is ${opp} ${coinName(c.coin)} yet`, `<span class="${k.opp ? (side === "LONG" ? "down" : "up") : "muted"}">${k.opp || 0} of ${k.of}</span>`]);
    else rows.push([`No graded-wallet read on ${coinName(c.coin)}`, "—"]);
    if (k.fundingApr != null) rows.push([k.crowd || (k.fundingApr >= 0 ? "Longs paying funding" : "Shorts paying funding"), `${k.fundingApr > 0 ? "+" : k.fundingApr < 0 ? "−" : ""}${Math.abs(k.fundingApr).toFixed(1)}% APR`]);
    if (k.topShare != null) rows.push([k.topShare >= 50 ? `One wallet holds most of the tracked ${coinName(c.coin)} position` : `Largest single wallet's share of tracked ${coinName(c.coin)}`, `${k.topShare}%${k.posN ? ` of ${k.posN}` : ""}`]);
    if (k.similar && k.similar.n) rows.push([`Live record of ${k.similar.label}`, `${k.similar.n} resolved · ${sR(k.similar.avgR)} avg`]);
    return `<section class="ttl-card dk-counter" aria-label="What would change our mind"><div class="kicker-h">What would change our mind · ${esc(coinName(c.coin))}</div>
      <ul>${rows.map(([a, b]) => `<li><span>${esc(a)}</span><span class="v">${b}</span></li>`).join("")}</ul></section>`;
  }

  function recordLine(rec) {
    if (!rec || !rec.totals) return `<section class="ttl-card dk-rec"><div class="dk-h"><h2>Record</h2><span class="kicker-h">Channel calls only</span></div><p>The record file could not be reached.</p></section>`;
    const t = rec.totals;
    const first = (rec.calls || [])[0];
    const since = first ? new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short" }).format(new Date(first.sentAt)) : "";
    const body = !t.closed
      ? `${t.n} calls posted${since ? " since " + since : ""}. None resolved yet, so there is no win rate to quote.`
      : `${t.n} calls posted${since ? " since " + since : ""}. ${t.closed} resolved, ${t.open} open: ${sR(t.totalR)} in total after costs.`;
    return `<section class="ttl-card dk-rec"><div class="dk-h"><h2>Record</h2><span class="kicker-h">Channel calls only</span></div>
      <p>${esc(body)} ${t.closed < 30 ? esc("We need 30 resolved calls before the record says anything.") : ""} <a class="ttl-link" href="systems.html">Full record ›</a></p></section>`;
  }

  /* Round 4: daily trail of the long-short lean (graded wallets, size-weighted), restored as a sparkline. */
  function trail(c) {
    const t = (c.trail || []).filter((v) => v != null);
    if (t.length < 2) return "";
    const W = 64, H = 20, X = (i) => 2 + i * (W - 4) / (t.length - 1), Y = (v) => 2 + (1 - (Number(v) + 1) / 2) * (H - 4);
    const d = t.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(" ");
    const last = t[t.length - 1], col = last < 0 ? "#FF6A00" : last > 0 ? "#00FF9C" : "#8B9AAB";
    return `<svg class="dk-spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(coinName(c.coin))} lean over the last ${t.length} days"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#2A3340"/><path d="${d}" fill="none" stroke="${col}" stroke-width="1.5"/><circle cx="${X(t.length - 1)}" cy="${Y(last)}" r="2" fill="${col}"/></svg>`;
  }
  function positioning(coins, at) {
    if (!coins || !coins.length) return `<section class="ttl-card dk-pos"><div class="dk-h"><h2>Positioning</h2></div><p>The latest graded-wallet read has not arrived yet.</p></section>`;
    const rows = coins.map((c) => {
      const tot = (c.ntlL || 0) + (c.ntlS || 0);
      const shortShare = tot ? Math.round(100 * c.ntlS / tot) : 50;
      const lead = shortShare > 50 ? "short" : shortShare < 50 ? "long" : "flat";
      const pct = lead === "short" ? shortShare : 100 - shortShare;
      const sub = `${c.ns || 0} short · ${c.nl || 0} long${c.topShare != null ? ` · largest wallet ${c.topShare}%` : ""}`;
      return `<div class="dk-pos-row"><span class="n">${esc(coinName(c.coin))}</span>
        <span class="bar"><i class="${lead === "short" ? "down" : "up"}" style="width:${Math.max(2, pct)}%"></i></span>
        <span class="p ${lead === "short" ? "down" : "up"}">${pct}% ${lead}</span>${trail(c)}<span class="sub">${esc(sub)}</span></div>`;
    }).join("");
    return `<section class="ttl-card dk-pos"><div class="dk-h"><h2>Positioning</h2><span class="kicker-h">Graded wallets · share of open notional${at ? " · " + esc(hm(at)) + " UK" : ""}</span></div>
      <div class="dk-pos-list">${rows}</div>
      <p class="dk-foot">The small line is the daily lean over the days stored so far (centre line = flat). When one wallet holds most of a coin's notional, the bar is one trader's view, not a crowd.</p></section>`;
  }

  /* A13: permanent four-block explainer. Round 4: every sentence checked against the box code (wallet_board/regrade.py, fast_refresh.py, calls_today.py, calibration.py). */
  function howItWorks() {
    const B = [
      ["Who we follow", 'A graded book of public traders, mostly on Hyperliquid, with a few on Lighter and one exchange lead trader. Each is graded on its own account record: all-time, 30-day and 90-day profit, plus win rate over its last 90 days of closed trades. Core wallets count double, Review once, Demoted half, so a losing wallet counts for less rather than being dropped.'],
      ["What we watch", 'Their open positions, re-read on a rolling schedule: a new read starts 15 minutes after the last one finishes, so it is usually 15 to 30 minutes old. Funding, open interest and the 4-hour trend sit beside each coin.'],
      ["Where calls come from", 'Two written rules: enough graded wallets on one side with the 4-hour trend in agreement, or a new 4-hour trend pulling back to its 62% retracement. Only calls posted to the Trade Desk channel are official; everything else is a tracked idea.'],
      ["How we score", 'Every posted call is scored on 5-minute candles: a win if price reaches +2R (twice the entry-to-stop risk) before the stop, a loss if the stop comes first, marked to market after 7 days, with 0.12% costs. A posted target can sit beyond +2R; the score still uses +2R. Nothing counts as proven before 30 resolved calls.']
    ];
    return `<section class="dk-how" aria-label="How this works"><div class="dk-h"><h2>How this works</h2><a class="ttl-link" href="learn.html">Method ›</a></div>
      <div class="dk-how-grid">${B.map(([h, p]) => `<div class="ttl-card"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div></section>`;
  }

  let DATA = null;
  async function render() {
    const get = window.TTLShell && window.TTLShell.getData;
    if (!get) return;
    if (T().loadOfficial) await T().loadOfficial();
    DATA = await Promise.all([get("glance.json", { fresh: true }), get("calls.json", { fresh: true }), get("record.json", { fresh: true })]);
    paint();                       /* paint straight away without prices, then again once a quote arrives */
    await T().fetchMids(mids);
    paint();
  }
  function paint() {
    if (!DATA) return;
    const [g, calls, rec] = DATA;
    const fresh = T().quoteFresh();
    const coins = (g && g.compass && g.compass.coins) || [];
    const open = ((calls && calls.calls) || []).filter((c) => T().isOpenCall(c) && T().isOfficial(c))
      .sort((a, b) => (b.sentAt || b.t) - (a.sentAt || a.t));
    const featured = T().pickFeatured(open, mids, fresh);
    const act = featured ? T().actionStatus(featured, fresh ? T().midOf(featured, mids) : null, { live: fresh }) : null;
    const dn = note(open, featured, act, coins, fresh);
    const at = (calls && calls.at) || (g && g.at);
    const kick = $("homeKicker"); if (kick) kick.textContent = "Desk note" + (at ? " · " + hm(at) + " UK" : "");
    const h1 = $("homeHeadline"); if (h1) h1.textContent = dn.h;
    const lede = $("homeLede"); if (lede) lede.textContent = dn.s;
    const main = $("homeLiveCall");
    if (main) {
      const others = featured ? open.filter((c) => c !== featured) : open;
      const showFeatured = featured && act && act.kind === "enter";
      main.innerHTML = (showFeatured ? callCard(featured, fresh) + counterPanel(featured) : "")
        + (open.length && !showFeatured ? `<section class="ttl-card dk-open"><div class="dk-h"><h2>Open channel calls · ${open.length}</h2><a class="ttl-link" href="calls.html">All calls ›</a></div><ul>${open.map((c) => openRow(c, fresh)).join("")}</ul><p class="dk-foot">Shown until the desk scorer resolves them: +2R, the stop or 7 days.</p></section>` + counterPanel(open[0])
          : (showFeatured && others.length ? `<section class="ttl-card dk-open"><div class="dk-h"><h2>Also open · ${others.length}</h2></div><ul>${others.map((c) => openRow(c, fresh)).join("")}</ul></section>` : ""))
        + (!open.length ? `<section class="ttl-card dk-open"><div class="dk-h"><h2>No open channel calls</h2><a class="ttl-link" href="calls.html">Calls ›</a></div><p>Nothing to do right now. Logged ideas that were not posted are on the Calls page as tracked ideas.</p></section>` : "");
    }
    const r = $("homeRecord"); if (r) r.innerHTML = recordLine(rec);
    const p = $("homeRegime"); if (p) p.innerHTML = positioning(coins, g && g.at);
    const h = $("homeHow"); if (h && !h.dataset.done) { h.innerHTML = howItWorks(); h.dataset.done = "1"; }
    const st = $("status"); if (st) { st.textContent = "Desk · Trade Desk channel calls and graded-wallet data"; st.className = ""; }
  }

  function start() {
    const go = () => render().catch(() => {});
    let dt = null; document.addEventListener("ttl:data", (e) => { if (/^(glance|calls|record|official)\.json$/.test(e.detail && e.detail.name)) { clearTimeout(dt); dt = setTimeout(go, 150); } });
    if (window.TTLShell) go(); else document.addEventListener("DOMContentLoaded", () => setTimeout(go, 0));
    setInterval(go, 60 * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
