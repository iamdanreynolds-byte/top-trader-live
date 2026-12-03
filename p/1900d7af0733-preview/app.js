/* Shared chrome + data for the v3 preview. No libraries. */
(function () {
  "use strict";
  const LIVE = ["https://raw.githubusercontent.com/wsa-desk/top-trader-live/data/", "https://cdn.jsdelivr.net/gh/wsa-desk/top-trader-live@data/"];
  const page = document.documentElement.dataset.page;
  const memo = {};
  /* Bundled files (built for this preview) load from ./data/. Live files try the data branch first, then the bundled copy. */
  async function get(name, live) {
    if (memo[name]) return memo[name];
    const hosts = live ? [...LIVE, "data/"] : ["data/"];
    memo[name] = (async () => {
      for (const h of hosts) {
        try {
          const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), h === "data/" ? 10000 : 5000);
          const r = await fetch(h + name + (h === "data/" ? "" : "?t=" + Math.floor(Date.now() / 60000)), { cache: "no-store", signal: ctl.signal });
          clearTimeout(tm); if (!r.ok) continue; const d = await r.json(); d.__host = h === "data/" ? "bundled" : new URL(h).host; return d;
        } catch (e) { /* next */ }
      }
      return null;
    })();
    return memo[name];
  }
  const fmt = {
    px(v) { if (v == null || !isFinite(v)) return "–"; const a = Math.abs(v); const d = a >= 1000 ? 0 : a >= 100 ? 2 : a >= 1 ? 3 : a >= 0.01 ? 4 : 6; return Number(v).toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }); },
    R(v, d = 2) { return v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d) + "R"; },
    pct(v, d = 1) { return v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d) + "%"; },
    usd(v) { if (v == null) return "–"; const a = Math.abs(v), s = v < 0 ? "−$" : "$"; return a >= 1e9 ? s + (a / 1e9).toFixed(2) + "B" : a >= 1e6 ? s + (a / 1e6).toFixed(1) + "M" : a >= 1e3 ? s + (a / 1e3).toFixed(0) + "k" : s + a.toFixed(0); },
    uk(ms, o) { return ms ? new Date(ms).toLocaleString("en-GB", Object.assign({ timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }, o || {})) : "–"; },
    time(ms) { return new Date(ms).toLocaleTimeString("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" }); },
    ago(ms) { const m = Math.round((Date.now() - ms) / 60000); return m < 60 ? m + "m ago" : m < 2880 ? Math.round(m / 60) + "h ago" : Math.round(m / 1440) + "d ago"; },
    coin(c) { return String(c).split(":").pop(); },
    cls(v) { return v > 0 ? "up" : v < 0 ? "down" : "muted"; }
  };
  function logo(c) {
    const b = String(c).replace(":", "_"), s = fmt.coin(c);
    return `<img class="logo" alt="" loading="lazy" src="logos/${b}.svg" onerror="if(!this.dataset.t){this.dataset.t=1;this.src='logos/${s}.svg'}else if(this.dataset.t==1){this.dataset.t=2;this.src='logos/${s}.png'}else{this.style.visibility='hidden'}">`;
  }
  function countUp(el, to, f, ms = 550) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || to == null) { el.textContent = f(to); return; }
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = f(to * e); if (k < 1) requestAnimationFrame(step); else el.textContent = f(to); };
    requestAnimationFrame(step);
  }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* chrome */
  const tabs = [["index.html", "Calls", "calls"], ["record.html", "Record", "record"], ["whales.html", "Whales", "whales"], ["insights.html", "Insights", "insights"]];
  const links = tabs.map(([h, t, p]) => `<a href="${h}"${p === page ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `<header class="top"><div class="top-in"><a class="brand" href="index.html">Wall Street Alpha <span>· Trading Desk</span></a><nav class="nav" aria-label="Main">${links}</nav></div></header>`);
  document.body.insertAdjacentHTML("beforeend", `<nav class="bnav" aria-label="Main">${links}</nav>`);
  const archive = !window.flag || !flag("P7") ? ` · <span>Archived (live site): <a href="../e9e86b758f54/map.html">Map</a> <a href="../e9e86b758f54/leaderboard.html">Leaderboard</a> <a href="../e9e86b758f54/calls.html">Old calls</a> <a href="../e9e86b758f54/bot.html">Bot</a></span>` : "";
  document.body.insertAdjacentHTML("beforeend", `<footer class="foot"><span>Wall Street Alpha Trading Desk · Not financial advice · Public Hyperliquid data · Times UK</span><a href="method.html">Method</a><a href="method.html#changelog">Changelog</a><a href="method.html#api">API</a><a href="method.html#status">Status</a><a href="https://t.me/+hM_rIPAmBCQzYjQ8" rel="noopener">Telegram</a><span class="muted">Preview build${archive}</span></footer>`);
  /* shared: whale status words */
  const whaleWord = { holding: ["Whale holding", "b-hold"], trimmed: ["Whale trimmed", "b-trim"], closed: ["Whale closed → exit", "b-closed"], unknown: ["Whale status unknown", "b-grey"] };
  window.WSA = { get, fmt, logo, countUp, esc, whaleWord, page };
})();
