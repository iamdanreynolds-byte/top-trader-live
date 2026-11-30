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

  function mostOneSided(pool) {
    if (!pool || !pool.length) return null;
    return pool.slice().sort((a, b) => Math.abs(Number(b.size) || 0) - Math.abs(Number(a.size) || 0))[0];
  }
  function headline(coins, featured, act) {
    if (!coins || !coins.length) {
      return { h: "Waiting for the latest wallet read.", s: "The board will fill in once the latest desk snapshot arrives.", side: "flat" };
    }
    const majors = coins.filter((c) => c.major);
    const pool = majors.length ? majors : coins;
    const avg = pool.reduce((a, c) => a + (Number(c.size) || 0), 0) / pool.length;
    const side = avg < -0.15 ? "short" : avg > 0.15 ? "long" : "split";
    const top = mostOneSided(pool);
    const tail = top ? ", with " + coinName(top.coin) + " the most one-sided." : ".";
    const h = side === "short" ? "Our tracked funds are positioned short across the majors" + tail
      : side === "long" ? "Our tracked funds are positioned long across the majors" + tail
      : "Our tracked funds are split across the majors, with no clean capital-weighted crowd.";
    let s;
    const coin = featured ? coinName(featured.coin) : "";
    const sd = featured ? String(featured.side || "").toLowerCase() : "";
    const en = featured && featured.entry != null ? T().fmtPx(featured.entry) : "";
    if (act && act.kind === "enter" && featured) {
      s = "The only live call is a " + coin + " " + sd + " from " + en + "; price remains close to that level, so the entry is still valid.";
    } else if (act && act.kind === "open" && featured) {
      s = "The open desk call is a " + coin + " " + sd + " from " + en + ". More than two hours have passed since it was sent, and price is still close to the fill.";
    } else if (act && act.kind === "pending" && featured) {
      s = "The open desk call is a " + coin + " " + sd + " from " + en + ". The last live price is still coming in, so it is not marked as an entry yet.";
    } else {
      s = "There is no live desk call at the moment. Official calls appear here only when they have been sent to the Trade Desk channel and remain close to the fill.";
    }
    return { h, s, side };
  }

  function renderRegime(coins, at) {
    const el = $("homeRegime"); if (!el) return;
    const list = (coins || []).slice();
    if (!list.length) {
      el.innerHTML = `<div class="kicker-h">Positioning</div><div class="ttl-empty"><h3>No lean yet</h3><p>The board will fill in once the latest graded-wallet read arrives.</p></div>`;
      return;
    }
    const avg = list.filter((c) => c.major).concat(list).slice(0, 6);
    const pool = list.filter((c) => c.major);
    const mean = (pool.length ? pool : list).reduce((a, c) => a + (Number(c.size) || 0), 0) / (pool.length || list.length);
    const bias = mean < -0.15 ? "Net short" : mean > 0.15 ? "Net long" : "Split";
    const diverge = [];
    const rows = list.map((c) => {
      const sp = shortPct(c.size);
      const lead = (Number(c.size) || 0) < 0 ? "short" : (Number(c.size) || 0) > 0 ? "long" : "flat";
      const cap = lead === "flat" ? 50 : (lead === "short" ? sp : 100 - sp);
      const vote = c.count != null ? shortPct(c.count) : null;
      const voteLead = c.count == null ? null : (Number(c.count) < -0.05 ? "short" : Number(c.count) > 0.05 ? "long" : "flat");
      const votePct = voteLead == null ? null : (voteLead === "flat" ? 50 : (voteLead === "short" ? vote : 100 - vote));
      if (votePct != null && lead !== "flat" && voteLead && voteLead !== "flat" && (lead !== voteLead || Math.abs(cap - votePct) >= 15)) {
        diverge.push(coinName(c.coin) + " is " + cap + "% " + lead + " by notional and " + votePct + "% " + voteLead + " by grade-weighted votes");
      }
      const warn = cap < 65 && lead !== "flat";
      const w = Math.max(2, Math.min(100, cap));
      const sub = votePct != null && Math.abs((votePct) - cap) >= 20 ? `<div class="votes">${votePct}% by votes</div>` : "";
      return `<div class="ttl-bias-row">
        <div class="name">${esc(coinName(c.coin))}</div>
        <div class="ttl-bar"><i class="${lead}${warn ? " warn" : ""}" style="width:${w}%"></i></div>
        <div class="pct ${lead}">${lead === "flat" ? "FLAT" : cap + "%"}</div>
        ${sub}
      </div>`;
    }).join("");
    const mover = list.filter((c) => c.shift != null).sort((a, b) => Math.abs(b.shift) - Math.abs(a.shift))[0];
    let foot = "Bars show the capital-weighted share of open notional, long versus short. Grade-weighted votes are noted where they diverge from that share.";
    if (mover && Math.abs(Number(mover.shift) || 0) >= 0.05) {
      const shortPts = Math.round(Math.abs(Number(mover.shift) * 50));
      const days = mover.shiftDays != null ? Number(mover.shiftDays) : 7;
      const window = days <= 1 ? "over the past day" : "over the past " + days + " days";
      const dir = Number(mover.shift) < 0 ? "more short notional" : "more long notional";
      foot = coinName(mover.coin) + " has moved about " + shortPts + " percentage points toward " + dir + " " + window + ", measured on the capital-weighted share. " + foot;
    }
    if (diverge.length) foot = diverge[0] + ". " + foot;
    el.innerHTML = `<div class="kicker-h">Positioning</div>
      <div class="ttl-h" style="margin-top:8px"><h2>${esc(bias)}</h2>
      <span class="asof">${at ? "As of " + esc(uk(at)) + " UK" : ""}</span></div>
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
    const anchor = (x) => "left:" + x + "%;transform:translateX(" + (x < 8 ? "0" : x > 92 ? "-100%" : "-50%") + ")";
    return `<div class="ttl-path" aria-hidden="true">
      <div class="end tp" style="${anchor(tpX)}"><span class="k">Target</span>${esc(fmtPx(target))}</div>
      <div class="end stop" style="${anchor(stX)}"><span class="k">Invalidation</span>${esc(fmtPx(stop))}</div>
      <div class="track"></div>
      <div class="box" style="left:${eX}%;width:16px" title="Original entry"></div>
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

  function callMeta(c, act, mid) {
    const sent = (act && act.sentAt) || (c && (c.sentAt || c.t));
    const age = sent && T().ago ? T().ago(sent) : "";
    const bits = [];
    if (sent) bits.push("Sent " + (age && age !== "now" ? age + " ago" : "just now") + " (" + uk(sent) + " UK)");
    if (c && c.entry != null) bits.push("Original entry " + fmtPx(c.entry));
    bits.push("Current price " + (mid != null ? fmtPx(mid) : "waiting on a live quote"));
    if (c && c.stop != null) bits.push("Invalidation " + fmtPx(c.stop));
    return `<p class="ttl-call-meta">${esc(bits.join(". ") + ".")}</p>`;
  }
  function renderLiveCall(featured, mids, at, livePx) {
    const el = $("homeLiveCall"); if (!el) return;
    if (!featured) {
      el.classList.remove("ttl-card-accent");
      el.innerHTML = `<div class="kicker-h">Live call</div>
        <div class="ttl-empty">
          <h3>No live call right now</h3>
          <p>The desk has not posted a Trade Desk channel call that is still close to its fill. Official open and skipped calls are listed on the Calls page.</p>
          <p style="margin-top:10px"><a class="ttl-link" href="calls.html">All calls <span aria-hidden="true">›</span></a></p>
        </div>`;
      return;
    }
    const mid = T().midOf(featured, mids);
    const act = T().actionStatus(featured, mid, { live: !!livePx });
    if (act.kind === "enter") el.classList.add("ttl-card-accent");
    else el.classList.remove("ttl-card-accent");
    const side = act.side || String(featured.side || "").toUpperCase();
    el.innerHTML = `<div class="kicker-h">Live call <a class="ttl-link quiet" href="calls.html">All calls</a></div>
      <div class="top" style="margin-top:10px">
        <div class="symrow">
          <span class="sym">${esc(coinName(featured.coin))}</span>
          <span class="st ${side === "LONG" ? "st-long" : "st-short"}">${esc(side)}</span>
          <span class="st st-${act.cls}">${esc(act.chip)}</span>
        </div>
        <div class="last">
          <span class="k">Last</span>
          <span class="v">${mid != null ? esc(fmtPx(mid)) : "Updating"}</span>
        </div>
      </div>
      ${pathHtml(featured, act)}
      ${distLine(act)}
      ${callMeta(featured, act, mid)}
      <p class="ttl-note">${esc(act.soWhat)}</p>`;
  }

  function renderSystems(cal, g, calls, at) {
    const el = $("homeSystems"); if (!el) return;
    const packed = T().systemLanes(cal, g, calls);
    const minN = packed.minN, lanes = packed.lanes.filter((l) => l.key !== "grok");
    const counts = T().countsFromLanes(lanes);
    const rows = lanes.map((it) => `<div class="row">
      <span class="st st-${it.status === "TOO EARLY" ? "early" : it.status.toLowerCase()}">${esc(it.status)}</span>
      <span class="name">${esc(it.label)}</span>
      <span class="n">${esc(it.n ? (it.n + "/" + minN) : "0")}</span>
      <span class="r ${it.r < 0 ? "neg" : it.r > 0 ? "pos" : ""}">${it.r == null ? "—" : esc(R(it.r, 1))}</span>
    </div>`).join("");
    const title = (!counts.proven && !counts.cut) ? "None proven · none cut" : (counts.proven + " proven · " + counts.cut + " cut");
    el.innerHTML = `<div class="kicker-h">System health</div>
      <div class="ttl-h" style="margin-top:8px"><h2>${esc(title)}</h2></div>
      <div class="ttl-sys-mini">${rows}</div>
      <p class="note-foot">A lane is labelled proven only after ${minN} independent resolved calls and a 95% confidence interval of average net R that sits above zero.${at ? " Calibration as of " + uk(at) + " UK." : ""}</p>`;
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
    el.innerHTML = `<div class="kicker-h">Wallet activity, last 8 hours</div>
      <p class="note-foot" style="margin:0 0 8px">${n ? (n + " notable move" + (n===1?"":"s") + " in the last eight hours.") : "No notable moves in the last eight hours."}</p>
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
    parts.push(`<h3>The live sample is still too small to treat any lane as proven</h3>`);
    parts.push(`<p>The published bar remains ${minN} independent resolved calls and a 95% confidence interval of average net R above zero. ${proven.length ? proven.length + " lane" + (proven.length===1?"":"s") + " currently meet that bar." : "No lane has been promoted or cut."}</p>`);
    if (lessons[0]) parts.push(`<p>${esc(lessons[0].x)}</p>`);
    if (live && live !== lessons[0]) parts.push(`<p>${esc(live.x)}</p>`);
    parts.push(`<p class="note-foot">These notes describe the current sample. They are not a prompt to increase risk.</p>`);
    el.innerHTML = `<div class="kicker-h">What we are learning</div>` + parts.join("");
  }

  let mids = {};

  async function render() {
    const get = window.TTLShell && window.TTLShell.getData;
    if (!get) return;
    if (T().loadOfficial) await T().loadOfficial();
    const [g, calls, live, cal] = await Promise.all([
      get("glance.json", { fresh: true }), get("calls.json", { fresh: true }), get("live.json", { fresh: true }), get("calibration.json", { fresh: true })
    ]);
    const now = Date.now();
    const coins = (g && g.compass && g.compass.coins) || [];
    const open = ((calls && calls.calls) || []).filter((c) => T().isOpenCall(c));
    const live0 = !!(mids && Object.keys(mids).length);
    const featured0 = T().pickFeatured(open, mids, live0);
    const atG = g && g.at;
    const atCal = cal && cal.at;

    const act0 = featured0 ? T().actionStatus(featured0, T().midOf(featured0, mids), { live: live0 }) : null;
    const head = headline(coins, featured0, act0);
    const h1 = $("homeHeadline"); if (h1) h1.textContent = head.h;
    const lede = $("homeLede"); if (lede) lede.textContent = head.s;
    const kick = $("homeKicker");
    if (kick) kick.innerHTML = atG ? `Updated ${uk(atG)} UK` : "";

    renderRegime(coins, atG);
    renderLiveCall(featured0, mids, atG, live0);
    renderMoves(live, now);
    renderSystems(cal, g, calls, atCal);
    renderLearning(g, cal);

    const st = $("status");
    if (st) { st.textContent = "Home · public desk and bot data"; st.className = ""; }
    const chip = $("chip"), ct = $("chipText");
    if (chip && g) { chip.className = "chip live"; if (ct) ct.textContent = "LIVE"; }
    const upd = $("updated");
    if (upd && atG) upd.textContent = uk(atG) + " UK";

    const prevKeys = Object.keys(mids);
    const got = await T().fetchMids({});
    const ok = !!(got && Object.keys(got).length);
    if (ok) {
      mids = got;
    } else {
      mids = {};
    }
    const featured = T().pickFeatured(open, mids, ok);
    const act = featured ? T().actionStatus(featured, T().midOf(featured, mids), { live: ok }) : null;
    const head2 = headline(coins, featured, act);
    if (h1) h1.textContent = head2.h;
    if (lede) lede.textContent = head2.s;
    renderLiveCall(featured, mids, atG, ok);
  }

  function start() {
    const go = () => render();
    if (window.TTLShell) go(); else document.addEventListener("DOMContentLoaded", () => setTimeout(go, 0));
    setInterval(go, 5 * 60 * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
