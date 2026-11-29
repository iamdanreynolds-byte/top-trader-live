/* Home command board. Desk and Grok $200 bot data only. Never render personal book wording. */
(() => {
  const $ = (id) => document.getElementById(id);
  const T = () => window.TTL || {};
  const esc = (...a) => T().esc(...a);
  const uk = (t) => T().uk.format(t);
  const coinName = (c) => T().coinName(c);
  const usd = (n) => T().usd(n);
  const num = (x) => T().num(x);
  const fmtPx = (p) => T().fmtPx(p);
  const R = (n, d) => T().R(n, d);
  const ago = (t, now) => T().ago(t, now);
  const shortPct = (s) => T().shortPct(s);
  const scrub = (s) => T().scrub(s);

  function headline(coins, featured, act) {
    if (!coins || !coins.length) {
      return { h: "Waiting for the latest wallet read.", s: "The board fills in once glance data arrives.", side: "flat" };
    }
    const majors = coins.filter((c) => c.major);
    const pool = majors.length ? majors : coins;
    const avg = pool.reduce((a, c) => a + (Number(c.size) || 0), 0) / pool.length;
    const side = avg < -0.15 ? "short" : avg > 0.15 ? "long" : "split";
    const h = side === "short" ? "Graded wallets are net short the majors."
      : side === "long" ? "Graded wallets are net long the majors."
      : "No clean crowd on the majors.";
    let s;
    if (act && act.kind === "enter" && featured) {
      s = "There is one live desk call worth watching — " + coinName(featured.coin) + " " + String(featured.side || "").toLowerCase() + ", enter now near " + T().fmtPx(act.mid) + ". No system is proven at scale.";
    } else if (act && act.kind === "pending" && featured) {
      s = coinName(featured.coin) + " " + String(featured.side || "").toLowerCase() + " is still open; last price is updating. Entry, stop and target are already shown. No system is proven at scale.";
    } else {
      s = "No live entry is in range of a fill right now. No system is proven at scale.";
    }
    return { h, s, side };
  }

  function renderRegime(coins, at) {
    const el = $("homeRegime"); if (!el) return;
    const list = (coins || []).slice();
    if (!list.length) {
      el.innerHTML = `<div class="kicker-h">Market regime</div><div class="ttl-empty"><h3>No lean yet</h3><p>Waiting for the latest graded-wallet read.</p></div>`;
      return;
    }
    const avg = list.filter((c) => c.major).concat(list).slice(0, 6);
    const pool = list.filter((c) => c.major);
    const mean = (pool.length ? pool : list).reduce((a, c) => a + (Number(c.size) || 0), 0) / (pool.length || list.length);
    const bias = mean < -0.15 ? "Short bias" : mean > 0.15 ? "Long bias" : "Split";
    const rows = list.map((c) => {
      const sp = shortPct(c.size);
      const lead = (Number(c.size) || 0) < 0 ? "short" : (Number(c.size) || 0) > 0 ? "long" : "flat";
      const pct = lead === "flat" ? 50 : (lead === "short" ? sp : 100 - sp);
      const warn = pct < 65 && lead !== "flat";
      const w = Math.max(2, Math.min(100, pct));
      return `<div class="ttl-bias-row">
        <div class="name">${esc(coinName(c.coin))}</div>
        <div class="ttl-bar"><i class="${lead}${warn ? " warn" : ""}" style="width:${w}%"></i></div>
        <div class="pct ${lead}">${lead === "flat" ? "FLAT" : pct + "%"}</div>
      </div>`;
    }).join("");
    const mover = list.filter((c) => c.shift != null).sort((a, b) => Math.abs(b.shift) - Math.abs(a.shift))[0];
    let foot = "Size-weighted lean of graded wallets.";
    if (mover && Math.abs(Number(mover.shift) || 0) >= 0.05) {
      const pts = Math.round(Math.abs(Number(mover.shift) * 100));
      const dir = Number(mover.shift) < 0 ? "shorter" : "longer";
      foot = coinName(mover.coin) + " is the one still moving (" + pts + " pts " + dir + " today).";
    }
    el.innerHTML = `<div class="kicker-h">Market regime</div>
      <div class="ttl-h" style="margin-top:8px"><h2 style="font:600 20px/1.2 var(--sans);letter-spacing:0;text-transform:none;color:var(--hi)">${esc(bias)}</h2>
      <span class="asof">${at ? "As of " + esc(uk(at)) : ""}</span></div>
      <div class="ttl-bias-list">${rows}</div>
      <p class="note-foot">${esc(foot)}</p>`;
  }

  function pathHtml(c, act) {
    const entry = act.entry, stop = act.stop, target = act.target, mid = act.mid;
    if (entry == null || stop == null || target == null) return "";
    const lo = Math.min(entry, stop, target, mid != null ? mid : entry);
    const hi = Math.max(entry, stop, target, mid != null ? mid : entry);
    const span = hi - lo || 1;
    const x = (p) => ((p - lo) / span) * 100;
    const side = act.side;
    const tpX = x(target), stX = x(stop), eX = x(entry);
    const mX = mid != null ? x(mid) : eX;
    return `<div class="ttl-path" aria-hidden="true">
      <div class="end tp"><span class="k">TP</span>${esc(fmtPx(target))}</div>
      <div class="end stop"><span class="k">Stop</span>${esc(fmtPx(stop))}</div>
      <div class="track"></div>
      <div class="box" style="left:${eX}%;width:16px"></div>
      ${mid != null ? `<div class="tick" style="left:${mX}%"></div><div class="cap" style="left:${mX}%;transform:translateX(-50%)">${esc(fmtPx(mid))}</div>` : ""}
    </div>`;
  }

  function distLine(act) {
    const mid = act.mid, entry = act.entry, stop = act.stop, target = act.target;
    const items = [];
    if (mid != null && entry != null) {
      const pct = Math.abs(mid - entry) / Math.abs(entry) * 100;
      items.push({ k: "To fill", v: pct.toFixed(1) + "%", sub: act.kind === "enter" ? "Still near the fill" : "From the fill" });
    } else {
      items.push({ k: "To fill", v: "—", sub: "Waiting on last price" });
    }
    if (mid != null && stop != null) {
      const pct = Math.abs(stop - mid) / Math.abs(mid) * 100;
      const r = act.favR != null && Number.isFinite(act.favR) ? Math.abs(1) : null;
      const room = Math.abs(stop - mid) / Math.abs((entry != null && stop != null) ? (entry - stop) : stop) ;
      items.push({ k: "To stop", v: pct.toFixed(1) + "% " + (act.side === "SHORT" ? "above" : "below"), sub: room ? room.toFixed(2) + "R of room" : "" });
    } else items.push({ k: "To stop", v: stop != null ? fmtPx(stop) : "—", sub: "Invalidation" });
    if (mid != null && target != null) {
      const pct = Math.abs(target - mid) / Math.abs(mid) * 100;
      items.push({ k: "To target", v: pct.toFixed(1) + "% " + (act.side === "SHORT" ? "below" : "above"), sub: "Target is +2R" });
    } else items.push({ k: "To target", v: target != null ? fmtPx(target) : "—", sub: "" });
    return `<div class="ttl-dists">${items.map((it) => `<div><div class="k">${esc(it.k)}</div><div class="v">${esc(it.v)}</div>${it.sub ? `<div class="sub">${esc(it.sub)}</div>` : ""}</div>`).join("")}</div>`;
  }

  function renderLiveCall(featured, mids, at) {
    const el = $("homeLiveCall"); if (!el) return;
    if (!featured) {
      el.classList.remove("ttl-card-accent");
      el.innerHTML = `<div class="kicker-h">Live call</div>
        <div class="ttl-empty">
          <h3>No live entry right now</h3>
          <p>No open desk call is still near a fill. Skipped calls — price already ran from entry — are on the Calls page and are not actionable.</p>
          <p style="margin-top:10px"><a class="ttl-link" href="calls.html">All calls <span aria-hidden="true">›</span></a></p>
        </div>`;
      return;
    }
    const mid = T().midOf(featured, mids);
    const act = T().actionStatus(featured, mid);
    el.classList.add("ttl-card-accent");
    const side = act.side || String(featured.side || "").toUpperCase();
    el.innerHTML = `<div class="kicker-h">Live call · <a class="ttl-link" href="calls.html">All calls ›</a></div>
      <div class="top" style="margin-top:10px">
        <div class="symrow">
          <span class="sym">${esc(coinName(featured.coin))}</span>
          <span class="st ${side === "LONG" ? "st-long" : "st-short"}">${esc(side)}</span>
          <span class="st st-${act.cls}">${esc(act.chip)}</span>
        </div>
        <div class="last">
          <span class="k">Last</span>
          <span class="v">${mid != null ? esc(fmtPx(mid)) : "Updating…"}</span>
        </div>
      </div>
      ${pathHtml(featured, act)}
      ${distLine(act)}
      <div class="ttl-sowhat"><span class="k">So what</span><span class="v">${esc(act.soWhat)}</span></div>`;
  }

  function renderSystems(cal, g, calls, at) {
    const el = $("homeSystems"); if (!el) return;
    const { minN, proven, drops, lanes } = T().systemLanes(cal, g, calls);
    const counts = T().countsFromLanes(lanes);
    const rows = lanes.map((it) => `<div class="row">
      <span class="st st-${it.status === "TOO EARLY" ? "early" : it.status.toLowerCase()}">${esc(it.status)}</span>
      <span class="name">${esc(it.label)}</span>
      <span class="n">${esc(it.n ? (it.n + "/" + minN) : "0")}</span>
      <span class="r ${it.r < 0 ? "neg" : it.r > 0 ? "pos" : ""}">${it.r == null ? "—" : esc(R(it.r, 1))}</span>
    </div>`).join("");
    const title = (!counts.proven && !counts.cut) ? "None proven · none cut" : (counts.proven + " proven · " + counts.cut + " cut");
    el.innerHTML = `<div class="kicker-h">System health</div>
      <div class="ttl-h" style="margin-top:8px"><h2 style="font:600 18px/1.25 var(--sans);letter-spacing:0;text-transform:none;color:var(--hi)">${esc(title)}</h2></div>
      <div class="ttl-sys-mini">${rows}</div>
      <p class="note-foot">A lane is only proven at ${minN} resolved calls and a 95% CI of average net R above 0.${at ? " Calibration " + uk(at) + " UK." : ""}</p>`;
  }

  function collectMoves(live, now) {
    const rows = [];
    for (const a of (live && live.alerts) || []) {
      if (now - a.t > 8 * 3600_000) continue;
      const kind = a.kind || "";
      if (!/copy_exit|top5_closed|invalidation|sizeup/.test(kind)) continue;
      const text = scrub(a.text || "").replace(/xyz:/g, "").replace(/^⚠️\s*/, "");
      if (!text) continue;
      rows.push({ t: a.t, kind, coin: a.coin, text });
    }
    for (const f of (live && live.flips) || []) {
      if (now - f.t > 8 * 3600_000) continue;
      if ((f.ntl || 0) < 100000 && !f.relevant) continue;
      const who = f.who || "Wallet";
      const act = f.kind === "flipped" ? "flipped" : f.kind === "closed" ? "closed" : (f.kind || "moved");
      rows.push({ t: f.t, kind: "flip", coin: f.coin, text: who + " " + act + " a " + String(f.side || "").toLowerCase() + " in " + coinName(f.coin) });
    }
    rows.sort((a, b) => b.t - a.t);
    const seen = new Set(), uniq = [];
    for (const r of rows) {
      const k = r.kind + "|" + r.coin + "|" + Math.round(r.t / 120000);
      if (seen.has(k)) continue; seen.add(k); uniq.push(r);
    }
    return uniq;
  }

  function renderMoves(live, now) {
    const el = $("homeMoves"); if (!el) return;
    const rows = collectMoves(live, now).slice(0, 5);
    const n = collectMoves(live, now).length;
    const lis = rows.length
      ? rows.map((r) => `<li><span class="t">${esc(ago(r.t, now))}</span><span class="tx">${esc(r.text)}</span></li>`).join("")
      : `<li><span class="t"></span><span class="tx">No graded-wallet moves in the last 8 hours.</span></li>`;
    const trims = rows.filter((r) => /trimmed|covering|flipped/i.test(r.text));
    const story = trims.length >= 2
      ? "Biggest story: " + trims[0].text.replace(/\s+/g, " ")
      : "";
    el.innerHTML = `<div class="kicker-h">Fresh moves · ${n} in the last 8 hours</div>
      <ul>${lis}</ul>
      ${story ? `<p class="story">${esc(story)}</p>` : ""}`;
  }

  function renderLearning(g, cal) {
    const el = $("homeLearning"); if (!el) return;
    const minN = (cal && cal.minN) || 30;
    const proven = (cal && cal.proven) || [];
    const drops = (cal && cal.copyDrops) || [];
    const lessons = ((g && g.lessons && g.lessons.cards) || []);
    const live = lessons.find((c) => /live record|too early/i.test(c.t + c.x)) || lessons[lessons.length - 1];
    const parts = [];
    parts.push(`<h3>Treat live results as unproven</h3>`);
    parts.push(`<p>Proof standard still stands: n ≥ ${minN} and a 95% CI of average net R above 0. ${proven.length ? proven.length + " lane(s) meet that bar." : "No lane has been promoted or cut."}</p>`);
    if (lessons[0]) parts.push(`<p>${esc(lessons[0].x)}</p>`);
    if (live && live !== lessons[0]) parts.push(`<p>${esc(live.x)}</p>`);
    parts.push(`<p class="note-foot">Lessons are observations, not a reason to size up.</p>`);
    el.innerHTML = `<div class="kicker-h">What we're learning</div>` + parts.join("");
  }

  let mids = {};

  async function render() {
    const get = window.TTLShell && window.TTLShell.getData;
    if (!get) return;
    const [g, calls, live, cal] = await Promise.all([
      get("glance.json"), get("calls.json"), get("live.json"), get("calibration.json")
    ]);
    const now = Date.now();
    const coins = (g && g.compass && g.compass.coins) || [];
    const open = ((calls && calls.calls) || []).filter((c) => T().isOpenCall(c));
    const featured0 = T().pickFeatured(open, mids);
    const atG = g && g.at;
    const atCal = cal && cal.at;

    const act0 = featured0 ? T().actionStatus(featured0, T().midOf(featured0, mids)) : null;
    const head = headline(coins, featured0, act0);
    const h1 = $("homeHeadline"); if (h1) h1.textContent = head.h;
    const lede = $("homeLede"); if (lede) lede.textContent = head.s;
    const kick = $("homeKicker");
    if (kick) kick.innerHTML = `<span class="dot"></span><span class="lead">Smart money now</span><span> · Updated ${atG ? uk(atG) + " UK" : ""}</span>`;

    renderRegime(coins, atG);
    renderLiveCall(featured0, mids, atG);
    renderMoves(live, now);
    renderSystems(cal, g, calls, atCal);
    renderLearning(g, cal);

    const st = $("status");
    if (st) { st.textContent = "Home · public desk and bot data"; st.className = ""; }
    const chip = $("chip"), ct = $("chipText");
    if (chip && g) { chip.className = "chip live"; if (ct) ct.textContent = "LIVE"; }
    const upd = $("updated");
    if (upd && atG) upd.textContent = uk(atG) + " UK";

    await T().fetchMids(mids);
    if (Object.keys(mids).length) {
      const featured = T().pickFeatured(open, mids);
      const act = featured ? T().actionStatus(featured, T().midOf(featured, mids)) : null;
      const head2 = headline(coins, featured, act);
      if (h1) h1.textContent = head2.h;
      if (lede) lede.textContent = head2.s;
      renderLiveCall(featured, mids, atG);
    }
  }

  function start() {
    const go = () => render();
    if (window.TTLShell) go(); else document.addEventListener("DOMContentLoaded", () => setTimeout(go, 0));
    setInterval(go, 5 * 60 * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
