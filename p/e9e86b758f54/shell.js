/* Shared chrome: nav, clock, tooltips, count-up, table sort, segmented controls. */
(() => {
  const PAGES = [
    { id: "home", href: "index.html", label: "Home", icon: "home" },
    { id: "calls", href: "calls.html", label: "Calls", icon: "calls" },
    { id: "traders", href: "traders.html", label: "Traders", icon: "traders" },
    { id: "systems", href: "systems.html", label: "Systems", icon: "systems" },
    { id: "learn", href: "learn.html", label: "Learn", icon: "learn" },
  ];
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10.5V20h11V10.5"/></svg>',
    calls: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14M5 12h10M5 18h7"/><circle cx="18" cy="18" r="3"/></svg>',
    traders: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/><path d="M14 16.2c1.2-.7 2.6-1 4-1 2 0 3.5.8 4.3 2.8"/></svg>',
    systems: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14.5 8.5 9l3.5 4 3-2.5L20 14.5"/><path d="M4 19h16"/></svg>',
    learn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5 4 9l8 4 8-4-8-4z"/><path d="M6 11.5v4.2c0 .5 2.7 2.3 6 2.3s6-1.8 6-2.3v-4.2"/></svg>',
  };

  const page = document.documentElement.dataset.page || "home";
  const ukFmtS = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const ukFmtM = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hour12: false });

  function links(which) {
    return PAGES.map((p) => {
      const cur = p.id === page ? ' aria-current="page"' : "";
      if (which === "bottom") return `<a href="${p.href}"${cur}>${ICONS[p.icon]}<span>${p.label}</span></a>`;
      return `<a href="${p.href}"${cur}>${p.label}</a>`;
    }).join("");
  }

  function mountChrome() {
    if (document.querySelector(".ttl-top")) return;
    const header = document.createElement("header");
    header.className = "ttl-top";
    header.innerHTML = `<div class="ttl-top-in">
      <a class="ttl-brand" href="index.html"><span class="word">Top Trader</span><span class="live">Live</span></a>
      <nav class="ttl-nav" aria-label="Primary">${links("top")}</nav>
      <div class="ttl-meta">
        <span id="chip" class="chip wait"><span class="dot"></span><span id="chipText">LOADING</span></span>
        <span class="ttl-clock"><span id="clock" class="mono">--:--:--</span><span class="lbl">UK</span></span>
      </div>
    </div>
    <div class="ttl-health" id="ttlHealth">Checking feeds…</div>
    <div class="ttl-status"><span id="status">Starting up…</span><span id="updated" class="mono"></span></div>`;
    const bot = document.createElement("nav");
    bot.className = "ttl-bottom";
    bot.setAttribute("aria-label", "Primary");
    bot.innerHTML = links("bottom");
    document.body.prepend(header);
    document.body.appendChild(bot);
    const skip = document.createElement("a");
    skip.href = "#main"; skip.className = "skip"; skip.textContent = "Skip to content";
    document.body.prepend(skip);
  }

  function tickClock() {
    const el = document.getElementById("clock");
    if (el) el.textContent = (window.matchMedia && matchMedia("(max-width:700px)").matches ? ukFmtM : ukFmtS).format(new Date());
  }

  /* ----- tooltips ----- */
  let tipEl = null, tipFor = null;
  function tip() {
    if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "ttl-tip"; tipEl.role = "tooltip"; document.body.appendChild(tipEl); }
    return tipEl;
  }
  function placeTip(t, ev) {
    const pad = 12, w = t.offsetWidth, h = t.offsetHeight;
    let x = ev.clientX + 14, y = ev.clientY + 16;
    if (x + w > innerWidth - pad) x = ev.clientX - w - 12;
    if (y + h > innerHeight - pad) y = ev.clientY - h - 12;
    t.style.left = Math.max(pad, x) + "px";
    t.style.top = Math.max(pad, y) + "px";
  }
  function bindTips() {
    document.addEventListener("pointerover", (e) => {
      const host = e.target.closest("[data-tip],[title]");
      if (!host) return;
      const text = host.getAttribute("data-tip") || host.getAttribute("title");
      if (!text) return;
      if (host.hasAttribute("title")) { host.setAttribute("data-tip", text); host.removeAttribute("title"); }
      const t = tip(); t.textContent = text; t.classList.add("on"); tipFor = host; placeTip(t, e);
    });
    document.addEventListener("pointermove", (e) => { if (tipEl && tipEl.classList.contains("on")) placeTip(tipEl, e); });
    document.addEventListener("pointerout", (e) => {
      if (!tipFor) return;
      if (e.relatedTarget && tipFor.contains(e.relatedTarget)) return;
      tip().classList.remove("on"); tipFor = null;
    });
  }

  /* ----- count-up ----- */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(el) {
    const raw = el.getAttribute("data-count");
    if (raw == null || el.dataset.counted) return;
    el.dataset.counted = "1";
    const to = Number(raw), prefix = el.dataset.prefix || "", suffix = el.dataset.suffix || "";
    const decimals = Number(el.dataset.decimals || (Math.abs(to) < 10 && String(raw).includes(".") ? 1 : 0));
    const sign = to > 0 && el.dataset.sign === "1" ? "+" : "";
    const fmt = (n) => prefix + sign + n.toLocaleString("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    if (reduce || !Number.isFinite(to)) { el.textContent = fmt(Number.isFinite(to) ? to : 0); return; }
    const t0 = performance.now(), dur = 700;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function runCounts(root) { (root || document).querySelectorAll("[data-count]").forEach(countUp); }

  /* ----- segmented controls ----- */
  function bindSeg(root) {
    (root || document).querySelectorAll(".ttl-seg").forEach((seg) => {
      if (seg.dataset.bound) return; seg.dataset.bound = "1";
      let thumb = seg.querySelector(".ttl-thumb");
      if (!thumb) { thumb = document.createElement("span"); thumb.className = "ttl-thumb"; thumb.setAttribute("aria-hidden", "true"); seg.prepend(thumb); }
      const move = () => {
        const on = seg.querySelector("button[aria-selected=true], button.is-on") || seg.querySelector("button");
        if (!on) return;
        const r = seg.getBoundingClientRect(), b = on.getBoundingClientRect();
        thumb.style.left = (b.left - r.left) + "px";
        thumb.style.width = b.width + "px";
      };
      seg.addEventListener("click", (e) => {
        const btn = e.target.closest("button"); if (!btn || !seg.contains(btn)) return;
        seg.querySelectorAll("button").forEach((b) => { b.setAttribute("aria-selected", String(b === btn)); b.classList.toggle("is-on", b === btn); });
        move();
        const target = btn.dataset.panel;
        if (target) {
          const scope = seg.closest("[data-seg-scope]") || document;
          scope.querySelectorAll(".ttl-panel").forEach((p) => p.classList.toggle("is-on", p.id === target));
        }
        seg.dispatchEvent(new CustomEvent("ttl:seg", { bubbles: true, detail: { id: btn.dataset.panel || btn.dataset.value, btn } }));
      });
      window.addEventListener("resize", move);
      move(); setTimeout(move, 50);
    });
  }

  /* ----- sortable tables ----- */
  function sortTable(table, col, dir) {
    const tbody = table.tBodies[0]; if (!tbody) return;
    const rows = [...tbody.rows];
    const val = (tr) => {
      const cell = tr.cells[col]; if (!cell) return "";
      const n = cell.getAttribute("data-v"); if (n != null && n !== "") return Number(n);
      const t = cell.textContent.replace(/[£$,%\s]/g, "").replace(/[()]/g, "");
      const num = Number(t); return Number.isFinite(num) && t !== "" ? num : cell.textContent.trim().toLowerCase();
    };
    rows.sort((a, b) => {
      const va = val(a), vb = val(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb), "en-GB") * dir;
    });
    rows.forEach((r) => tbody.appendChild(r));
  }
  function bindTables(root) {
    (root || document).querySelectorAll("table.t").forEach((table) => {
      if (table.dataset.sortBound) return; table.dataset.sortBound = "1";
      table.querySelectorAll("thead th").forEach((th, i) => {
        th.tabIndex = 0;
        const go = () => {
          const cur = th.getAttribute("data-sort-dir") === "▲" ? -1 : 1;
          table.querySelectorAll("thead th").forEach((x) => x.removeAttribute("data-sort-dir"));
          th.setAttribute("data-sort-dir", cur === 1 ? "▲" : "▼");
          sortTable(table, i, cur);
        };
        th.addEventListener("click", go);
        th.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      });
    });
  }

  /* ----- data helper used by home and others ----- */
  const BASE = new URL("./", location.href).pathname;
  const HOSTS = [...(window.TTL_DATA || []), BASE];
  const cache = new Map();
  async function getData(name) {
    if (cache.has(name)) return cache.get(name);
    for (const b of HOSTS) {
      try {
        const r = await fetch(b + name + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" });
        if (r.ok) { const o = await r.json(); cache.set(name, o); return o; }
      } catch { /* next */ }
    }
    return null;
  }


  function ukHM(t) {
    if (!t) return "";
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(t));
  }
  function hoursOld(t, now) { return Math.max(0, ((now || Date.now()) - t) / 3600000); }
  async function fillHealthStrip() {
    const el = document.getElementById("ttlHealth");
    if (!el) return;
    const [live, glance, heat] = await Promise.all([getData("live.json"), getData("glance.json"), getData("heatmap.json")]);
    const now = Date.now();
    const deskAt = (glance && glance.at) || (live && live.at);
    const pollAt = live && live.snapAt;
    const liqAt = heat && heat.at;
    const deskBit = !deskAt ? "Desk data unavailable"
      : hoursOld(deskAt, now) < 1 ? "Desk data live"
      : "Desk data as of " + ukHM(deskAt) + " UK";
    const pollBit = pollAt ? "wallet poll saved " + ukHM(pollAt) + " UK" : "wallet poll time unknown";
    let liqBit = "liq levels unavailable", liqCls = "";
    if (liqAt) {
      const h = hoursOld(liqAt, now);
      if (h >= 3) { liqBit = "liq levels " + Math.round(h) + " hours old"; liqCls = "stale"; }
      else liqBit = "liq levels " + ukHM(liqAt) + " UK";
    }
    el.innerHTML = `${deskBit} · ${pollBit} · <span class="${liqCls}">${liqBit}</span>`;
  }

  function start() {
    mountChrome();
    tickClock(); setInterval(tickClock, 1000);
    bindTips(); bindSeg(); bindTables(); runCounts(); fillHealthStrip();
    const mo = new MutationObserver(() => { bindSeg(); bindTables(); runCounts(); });
    mo.observe(document.body, { childList: true, subtree: true });
    const hash = (location.hash || "").replace("#", "");
    const map = { bot: "panelBot", score: "panelScore", status: "panelStatus", rules: "panelRules", edge: "panelEdge", health: "panelHealth",
      today: "panelCallsToday", queue: "panelQueue", alerts: "panelAlerts", record: "panelRecord",
      map: "panelMap", positions: "panelPositions", roster: "panelRoster", lean: "panelLean", styles: "panelStyles" };
    const target = map[hash];
    if (target) {
      const btn = document.querySelector('.ttl-seg button[data-panel="' + target + '"]');
      if (btn) btn.click();
    }
  }

  window.TTLShell = { getData, bindSeg, bindTables, runCounts, page, fillHealthStrip };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
