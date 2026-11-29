/* Shared public-site helpers. Desk and Grok $200 bot data only.
   Chase gate matches wallet_board/fresh_move_check.py (Renny, 29 Nov 2026):
   market entry only while price is still near the fill (≤ 0.5× stop distance
   in favour, ≤ 1.0× against). Otherwise the call is skipped — never a
   rest-and-wait limit / "wait for zone". */
(() => {
  const MAX_FAV = 0.5;
  const MAX_ADV = 1.0;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  const uk = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", day: "numeric", month: "short",
    hour: "2-digit", minute: "2-digit", hour12: false
  });
  const ukLong = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false
  });

  const coinName = (c) => String(c || "").replace(/^xyz:/, "");
  const usd = (n) => {
    n = Math.abs(Number(n) || 0);
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(1) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(0) + "k";
    return "$" + n.toFixed(0);
  };
  const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : null; };
  const fmtPx = (p) => {
    p = num(p);
    if (p == null) return "—";
    if (Math.abs(p) >= 1000) return Math.round(p).toLocaleString("en-GB");
    if (Math.abs(p) >= 100) return p.toFixed(2);
    if (Math.abs(p) >= 1) return p.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
    return p.toPrecision(4).replace(/0+$/, "").replace(/\.$/, "");
  };
  const R = (n, d = 1) => {
    n = Number(n);
    if (!Number.isFinite(n)) return "—";
    return (n > 0 ? "+" : "") + n.toFixed(d) + "R";
  };
  const clsR = (n) => !Number.isFinite(Number(n)) ? "" : Number(n) >= 0 ? "pos" : "neg";
  const ago = (t, now) => {
    const m = Math.max(0, Math.round(((now || Date.now()) - t) / 60000));
    if (m < 1) return "now";
    if (m < 60) return m + "m";
    const h = Math.round(m / 60);
    if (h < 24) return h + "h";
    return Math.round(h / 24) + "d";
  };
  const hoursOld = (t, now) => (Math.max(0, (now || Date.now()) - t) / 3600000);
  const shortPct = (size) => Math.round((1 - (Number(size) || 0)) / 2 * 100);

  function scrub(text) {
    return String(text || "")
      .replace(/\s*You'?re (short|long) [A-Za-z0-9:.]+\.?\s*/gi, " ")
      .replace(/\s*your (book|position|accounts|edge plan|trading)\b/gi, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function midOf(c, mids) {
    if (!c) return null;
    if (mids) {
      const keys = [c.coin, coinName(c.coin), String(c.coin || "").replace(/^xyz:/, "")];
      for (const k of keys) { const v = num(mids[k]); if (v != null) return v; }
    }
    const t = c.timing || {};
    return num(c.mark) || num(c.px) || num(t.mid) || null;
  }

  async function fetchMids(into) {
    const mids = into || {};
    const post = async (body) => {
      for (let i = 0; i < 2; i++) {
        try {
          const r = await fetch("https://api.hyperliquid.xyz/info", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
          });
          if (r.status === 429) { await new Promise((res) => setTimeout(res, 1500 * (i + 1))); continue; }
          if (!r.ok) return;
          const o = await r.json();
          if (o && typeof o === "object") for (const k of Object.keys(o)) mids[k] = o[k];
          return;
        } catch { await new Promise((res) => setTimeout(res, 800)); }
      }
    };
    await Promise.all([post({ type: "allMids" }), post({ type: "allMids", dex: "xyz" })]);
    return mids;
  }

  function isOpenCall(c) {
    const st = String((c && c.status) || "open").toLowerCase();
    return st === "open" || st === "in_zone" || st === "warn";
  }

  /* Public action status. Never returns wait-for-zone / rest-a-limit language. */
  function actionStatus(c, mid) {
    const side = String((c && c.side) || "").toUpperCase();
    const entry = num(c && (c.entry != null ? c.entry : c.fill_px));
    const stop = num(c && c.stop);
    const target = num(c && c.target);
    const px = mid != null ? num(mid) : midOf(c, null);
    const closed = c && !isOpenCall(c);
    const base = {
      side, entry, stop, target, mid: px,
      favR: null, actionable: false, kind: "pending",
      chip: "UPDATING", cls: "wait",
      label: "Price updating…",
      soWhat: "Entry, stop and target are already shown. Last price is still coming in."
    };
    if (closed) {
      const st = String(c.status || "closed").replace(/_/g, " ");
      return Object.assign(base, {
        kind: "closed", chip: st.toUpperCase(), cls: "muted",
        label: st.charAt(0).toUpperCase() + st.slice(1),
        soWhat: "This call is no longer open.",
        actionable: false
      });
    }
    if (px == null || entry == null || stop == null) return base;
    const dist = Math.abs(px - stop);
    if (!dist) {
      return Object.assign(base, {
        kind: "skipped", chip: "SKIPPED", cls: "skipped",
        label: "Skipped: price ran from entry",
        soWhat: "No sensible distance to the stop, so this is not an entry."
      });
    }
    const fav = side === "LONG" ? (px - entry) : (entry - px);
    const favR = fav / dist;
    base.favR = favR;
    const ran = fav > MAX_FAV * dist || -fav > MAX_ADV * dist;
    if (ran) {
      return Object.assign(base, {
        kind: "skipped", chip: "SKIPPED", cls: "skipped",
        label: "Skipped: price ran from entry",
        soWhat: "Price has already run from the fill. Not actionable — do not rest a limit and wait."
      });
    }
    return Object.assign(base, {
      kind: "enter", chip: "ENTER NOW", cls: "enter",
      label: "Enter now near " + fmtPx(px),
      soWhat: "Price is still near the fill. Market entry, not a resting limit.",
      actionable: true
    });
  }

  function pickFeatured(list, mids) {
    const open = (list || []).filter(isOpenCall);
    if (!open.length) return null;
    const rank = (c) => {
      const a = actionStatus(c, midOf(c, mids));
      let s = 0;
      if (a.kind === "enter") s += 100;
      if (a.kind === "pending") s += 40;
      if (c.major) s += 20;
      if (c.tier === "A+" || c.aPlus) s += 5;
      s += (Number(c.t) || 0) / 1e13;
      return s;
    };
    const best = open.slice().sort((a, b) => rank(b) - rank(a))[0];
    const a = actionStatus(best, midOf(best, mids));
    if (a.kind === "skipped") return null;
    return best;
  }

  function laneMeaning(status, n, need, r) {
    if (status === "PROVEN") return "Cleared the published bar. Keep it, and do not treat a single week as the last word.";
    if (status === "CUT") return "Sample is large enough and the 95% CI of average net R sits entirely below zero.";
    if (status === "UNTESTED") return "A confluence flag or a lane with no live sample yet. Untested until calls resolve.";
    if (status === "TOO EARLY") return "The public bot's own system. Too early to judge until 30 closed trades.";
    if (n === 1) return "One closed trade is not a record. Keep labelled testing.";
    if (n && n < 30) {
      if (Number(r) < 0) return "The live book is still too small to cut or promote. Paper until the backtest and the live sample agree.";
      return "A valid sample is not live proof. Still " + (need || (30 - n)) + " short of the bar.";
    }
    return "Still testing. A lane is only labelled PROVEN after 30 independent resolved calls and a 95% CI of average net R above zero.";
  }

  function systemLanes(cal, g, calls) {
    const minN = (cal && cal.minN) || 30;
    const proven = (cal && cal.proven) || [];
    const drops = (cal && cal.copyDrops) || [];
    const setup = (cal && cal.live && cal.live.setup) || {};
    const copy = (cal && cal.copy) || {};
    const series = (g && g.score && g.score.series) || {};
    const bot = (g && g.rules && g.rules.bot) || {};

    const fromBucket = (key, label, b, fallbackN, fallbackR, statusHint, meaning) => {
      const n = b && b.n != null ? b.n : (fallbackN || 0);
      const avg = b && b.avgRnet != null ? b.avgRnet : null;
      const tot = (b && b.totR != null) ? b.totR : (avg != null ? avg * n : (fallbackR != null ? fallbackR : null));
      const needN = b && b.need != null ? b.need : Math.max(0, minN - n);
      let status = "UNTESTED";
      if ((b && b.verdict === "PROVEN") || (proven || []).some((p) => (p.key || p) === key)) status = "PROVEN";
      else if ((drops || []).some((d) => (d.key || d) === key)) status = "CUT";
      else if (statusHint) status = statusHint;
      else if (b && b.verdict && b.verdict !== "NO DATA" && n > 0) status = "TESTING";
      else if (n > 0) status = "TESTING";
      const sample = n ? (n + " resolved") : "0 resolved";
      const need = n ? (needN + " more needed") : "No live sample";
      return {
        key, label, status, n, need: needN, needLabel: need, sample,
        r: tot, avg, meaning: meaning || laneMeaning(status, n, needN, tot)
      };
    };

    const edgeN = series.edge && series.edge.n || 0;
    const edgeR = series.edge && series.edge.totR;
    const aN = series.aplus && series.aplus.n || 0;
    const botN = (bot.main && bot.main.n) || 0;
    const botOpen = bot.openN || 0;

    const lanes = [
      fromBucket("wallet_trend4h", "Majority (wallets + 4-hour)", setup.wallet_trend4h, series.majority && series.majority.n, series.majority && series.majority.totR, null,
        "Paper until the backtest shows an edge. Live sample is too small to judge."),
      fromBucket("trend4h_ote", "4-hour trend (OTE)", setup.trend4h_ote, series.trend4h && series.trend4h.n, series.trend4h && series.trend4h.totR, null,
        "A valid backtest is not live proof. Still short of the bar."),
      fromBucket("edge", "Edge engine", null, edgeN, edgeR, edgeN ? "TESTING" : "UNTESTED",
        "The weakest live book so far — still not a large enough sample to cut or promote."),
      fromBucket("copy", "Copy", copy.all, series.copy && series.copy.n, series.copy && series.copy.totR, null,
        "One closed trade is not a record. Keep labelled testing."),
      fromBucket("aplus", "A+ flag", null, aN, series.aplus && series.aplus.totR, aN ? "TESTING" : "UNTESTED",
        "A+ is a confluence flag, not a size-up. Untested until calls resolve."),
      {
        key: "grok", label: "Grok $200 bot",
        status: botN >= 30 ? "TESTING" : (botN > 0 || botOpen > 0 ? "TOO EARLY" : "UNTESTED"),
        n: botN, need: Math.max(0, minN - botN),
        needLabel: botN ? (Math.max(0, minN - botN) + " more needed") : "No live sample",
        sample: botN ? (botN + " closed") : (botOpen ? (botOpen + " open · none closed") : "0 closed"),
        r: bot.main && bot.main.totR, avg: bot.main && bot.main.avgR,
        meaning: "The public bot's own 4-hour system. Too early to judge until 30 closed trades."
      }
    ];
    // Don't invent a "weakest" meaning when edge is actually the only positive book.
    if (edgeN && (edgeR == null || edgeR >= 0)) {
      lanes[2].meaning = laneMeaning("TESTING", edgeN, Math.max(0, minN - edgeN), edgeR);
    }
    if ((copy.all && copy.all.n > 1) || (series.copy && series.copy.n > 1)) {
      lanes[3].meaning = laneMeaning("TESTING", lanes[3].n, lanes[3].need, lanes[3].r);
    }
    return { minN, proven, drops, lanes };
  }

  function countsFromLanes(lanes) {
    const c = { PROVEN: 0, TESTING: 0, UNTESTED: 0, "TOO EARLY": 0, CUT: 0 };
    for (const l of lanes) c[l.status] = (c[l.status] || 0) + 1;
    return { proven: c.PROVEN, testing: c.TESTING + c["TOO EARLY"], untested: c.UNTESTED, cut: c.CUT };
  }

  window.TTL = {
    MAX_FAV, MAX_ADV, esc, uk, ukLong, coinName, usd, num, fmtPx, R, clsR, ago, hoursOld,
    shortPct, scrub, midOf, fetchMids, isOpenCall, actionStatus, pickFeatured,
    systemLanes, countsFromLanes, laneMeaning
  };
})();
