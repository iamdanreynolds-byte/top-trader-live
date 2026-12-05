/* WSA clean layer v1 · 5 Dec 2026. Presentation only: no data is fetched, changed or hidden permanently.
   1 nav: 4 tabs + More (all three chromes)   2 home hero from the existing state card   3 lists collapse to 5 + "All N"
   4 grade chips on leaderboard rows (from the row's own closes and PnL windows).  Removing the script tag restores the old page. */
(function () {
  "use strict";
  var D = document, page = (D.documentElement.dataset.page || "").toLowerCase();
  var q = function (s, r) { return (r || D).querySelector(s); }, qa = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var busy = false;

  /* ---------- 1 nav ---------- */
  var MAIN = [["index.html", "Calls", ["calls", "home", "desk"]], ["record.html", "Record", ["record", "systems"]], ["t/core.html", "Core", ["core", "traders", "positions"]], ["whales.html", "Whales", ["whales"]]];
  var MORE = [["t/leaderboard.html", "Leaders"], ["insights.html", "Insights"], ["strength.html", "Strength"], ["map.html", "Liquidation map"], ["bot.html", "Grok bot"], ["wallet-changes.html", "Wallet changes"], ["method.html", "How it works"], ["war-room.html", "Watchfloor", "wf"]];
  function rootOf(nav) {
    var a = q('a[href$="index.html"]', nav);
    if (a) return a.getAttribute("href").replace(/index\.html$/, "");
    var b = q("a[href]", nav); if (!b) return "";
    var h = b.getAttribute("href"); return h.replace(/(t\/)?[a-z\-]+\.html.*$/, "");
  }
  function rebuildNav(nav, bottom) {
    if (nav.getAttribute("data-wc")) return;
    var root = rootOf(nav), inT = /\/t\/[^/]*$/.test(location.pathname) || /\/t\/?$/.test(location.pathname);
    if (/^(\.\.\/)/.test(root) === false && inT && !/^https?:|^\//.test(root)) root = "../" + root.replace(/^(\.\/)?/, "");
    var curMain = null;
    MAIN.forEach(function (m) { if (m[2].indexOf(page) >= 0) curMain = m[0]; });
    var html = MAIN.map(function (m) { return '<a href="' + root + m[0] + '"' + (m[0] === curMain ? ' aria-current="page"' : "") + ">" + m[1] + "</a>"; }).join("");
    var pop = MORE.map(function (m) {
      var cur = (m[0].replace(/^t\//, "").replace(/\.html$/, "") === page) || (m[2] === "wf" && page === "war-room");
      return '<a href="' + root + m[0] + '"' + (cur ? ' aria-current="page"' : "") + ">" + (m[2] === "wf" ? '<span class="wf-dot" aria-hidden="true"></span>' : "") + m[1] + "</a>";
    }).join("");
    var moreCur = !curMain;
    html += '<div class="wc-more' + (moreCur ? " cur" : "") + '"><button type="button" aria-haspopup="true" aria-expanded="false">More</button><div class="wc-pop" role="menu">' + pop + "</div></div>";
    nav.innerHTML = html; nav.setAttribute("data-wc", "1");
    var box = q(".wc-more", nav), btn = q("button", box);
    btn.addEventListener("click", function (e) { e.stopPropagation(); var o = box.classList.toggle("open"); btn.setAttribute("aria-expanded", o ? "true" : "false"); });
  }
  D.addEventListener("click", function (e) { qa(".wc-more.open").forEach(function (b) { if (!b.contains(e.target)) { b.classList.remove("open"); var x = q("button", b); if (x) x.setAttribute("aria-expanded", "false"); } }); });
  D.addEventListener("keydown", function (e) { if (e.key === "Escape") qa(".wc-more.open").forEach(function (b) { b.classList.remove("open"); }); });
  function navs() { qa("nav.nav,nav.v4-nav,nav.bnav,nav.v4-bnav").forEach(function (n) { rebuildNav(n, /bnav/.test(n.className)); }); }

  /* ---------- 2 hero ---------- */
  function hero() {
    var prim = q("#primary article.state"), pill = q("#pill"); if (!prim || !pill || !D.body) return;
    var chip = q(".state-h .chip", prim), h2 = q("h2", prim); if (!chip || !h2) return;
    var quiet = /s-none/.test(chip.className);
    D.body.classList.add("wc-on"); D.body.classList.toggle("wc-quiet", quiet);
    var grid = q(".home-grid"); if (!grid) return;
    var h = q(".wc-hero");
    if (!quiet) { if (h) h.remove(); return; }
    var cEl = q('[data-k="closedR"]', pill), oEl = q('[data-k="openR"]', pill);
    var mutes = qa(".muted", pill).map(function (x) { return x.textContent; });
    var nClosed = (mutes.filter(function (t) { return /^\(\d+\)$/.test(t.trim()); })[0] || "").replace(/[()]/g, "").trim();
    var nOpen = (mutes.filter(function (t) { return /^\(\d+\)$/.test(t.trim()); })[1] || "").replace(/[()]/g, "").trim();
    var cls = function (el) { return el && /\bdown\b/.test(el.className) ? "down" : el && /\bup\b/.test(el.className) ? "up" : (el && /^[-−]/.test(el.textContent.trim()) ? "down" : "up"); };
    var bks = qa(".bks .bk", prim).map(function (b) { return qa("span", b).map(function (s) { return s.textContent.trim(); }).join(" · "); });
    var warn = q(".warnline", prim);
    var last = q(".state-h .muted", prim);
    var html = '<p class="wc-eyebrow">' + esc(chip.textContent.trim()) + (last ? " · " + esc(last.textContent.trim()) : "") + "</p>" +
      "<h1>" + esc(h2.textContent.trim()) + "</h1>" +
      '<div class="wc-tiles"><a class="wc-tile" href="record.html"><span class="k">Closed record · banked</span><span class="v ' + cls(cEl) + '">' + esc(cEl ? cEl.textContent.trim() : "–") + '</span><span class="s">' + (nClosed ? nClosed + " posted calls, losses included" : "posted calls") + '</span></a>' +
      '<a class="wc-tile" href="record.html"><span class="k">Open R · not banked</span><span class="v ' + cls(oEl) + '">' + esc(oEl ? oEl.textContent.trim() : "–") + '</span><span class="s">' + (nOpen ? nOpen + " calls still open" : "calls still open") + "</span></a></div>" +
      (bks.length ? '<p class="wc-sub">' + esc(bks.join("  ·  ")) + (warn ? "<br>" + esc(warn.textContent.replace(/^⚠\s*/, "").trim()) : "") + "</p>" : "");
    if (!h) { h = D.createElement("section"); h.className = "wc-hero"; grid.parentNode.insertBefore(h, grid); }
    if (h.getAttribute("data-sig") !== html) { h.innerHTML = html; h.setAttribute("data-sig", html); }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- 3 collapsed lists ---------- */
  var LISTS = [["#open .rows", ".crow", 5, "calls"], [".rows", ".crow", 5, "calls"], [".dials", ".gauge", 6, "coins"], [".cw-list", ".cw-row", 5, "wallets"], [".lb-list", ".lb-r", 5, "wallets"],
    [".feed", ".fi", 5, "moves"], [".grid.g1", ".wallet-row", 5, "wallets"], [".wc-chg", ".wc-chg-row", 8, "changes"]];
  var open = {};
  function collapse() {
    var seen = [];
    LISTS.forEach(function (L, li) {
      qa(L[0]).forEach(function (c, ci) {
        if (seen.indexOf(c) >= 0) return; seen.push(c);
        var items = Array.prototype.filter.call(c.children, function (x) { return x.matches(L[1]); });
        var key = L[0] + "#" + ci + "#" + page, n = L[2];
        var btnRow = c.nextElementSibling && c.nextElementSibling.classList.contains("wc-more-row") && c.nextElementSibling.getAttribute("data-key") === key ? c.nextElementSibling : null;
        if (items.length <= n + 1) { if (btnRow) btnRow.remove(); items.forEach(function (x) { x.classList.remove("wc-hide"); }); c.classList.remove("wc-collapsed"); return; }
        var coll = !open[key];
        items.forEach(function (x, i) { var hide = coll && i >= n; if (hide !== x.classList.contains("wc-hide")) x.classList.toggle("wc-hide", hide); });
        if (coll !== c.classList.contains("wc-collapsed")) c.classList.toggle("wc-collapsed", coll);
        var label = coll ? 'All ' + items.length + ' ' + L[3] + '<span class="n">+' + (items.length - n) + "</span>" : "Show top " + n;
        if (!btnRow) {
          btnRow = D.createElement("div"); btnRow.className = "wc-more-row"; btnRow.setAttribute("data-key", key);
          btnRow.innerHTML = '<button type="button" class="wc-more-btn"></button>';
          btnRow.firstChild.addEventListener("click", function () { open[key] = !open[key]; run(); });
          c.parentNode.insertBefore(btnRow, c.nextSibling);
        }
        var b = btnRow.firstChild; if (b.getAttribute("data-l") !== label) { b.innerHTML = label; b.setAttribute("data-l", label); }
        b.setAttribute("aria-expanded", coll ? "false" : "true");
        if (L[0] === ".lb-list") { c.setAttribute("data-wc-key", key); }
      });
    });
  }
  /* leaderboard: searching or sorting must show every row */
  D.addEventListener("input", function (e) { if (e.target && e.target.closest && e.target.closest(".lb-search")) { qa(".lb-list").forEach(function (c) { var k = c.getAttribute("data-wc-key"); if (k && !open[k]) { open[k] = true; run(); } }); } });
  D.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest(".lb-sort")) { qa(".lb-list").forEach(function (c) { var k = c.getAttribute("data-wc-key"); if (k) open[k] = true; }); setTimeout(run, 50); } });

  /* ---------- 4 grade chips on leaderboard rows ---------- */
  var LBROWS = null;
  function grade(r) {
    /* Proven: profitable all time AND over the last 30 days with 20+ closed trades. Thin record: profitable but fewer than 20 closed trades. Down 30d: 30-day PnL below zero. */
    var w = r.w || {}, all = w.all && w.all[0], d30 = w["30d"] && w["30d"][0], closes = r.wr && r.wr[1];
    if (all == null || closes == null) return null;
    if (d30 != null && d30 < 0) return ["Down 30d", ""];
    if (all > 0 && closes >= 20) return ["Proven", "pr"];
    if (all > 0) return ["Thin record", ""];
    return null;
  }
  function chips() {
    if (page !== "leaderboard" || !D.body) return;
    var rows = qa(".lb-list a.lb-r"); if (!rows.length) return;
    if (!LBROWS) {
      if (LBROWS === false) return; LBROWS = false;
      var get = window.TTLData ? window.TTLData.get("leaderboard.json") : fetch("leaderboard.json").then(function (r) { return r.json(); });
      Promise.resolve(get).then(function (d) { LBROWS = {}; ((d && d.rows) || []).forEach(function (r) { LBROWS[(r.addr || "").toLowerCase()] = r; }); run(); }).catch(function () { LBROWS = false; });
      return;
    }
    rows.forEach(function (a) {
      if (a.querySelector(".wc-grade")) return;
      var m = /0x[0-9a-f]{40}/i.exec(a.getAttribute("href") || ""); if (!m) return;
      var r = LBROWS[m[0].toLowerCase()]; var g = r && grade(r); if (!g) return;
      var who = a.querySelector(".lb-who"); if (!who) return;
      var s = D.createElement("span"); s.className = "wc-grade " + g[1]; s.textContent = g[0]; s.title = g[0] === "Proven" ? "Profitable all time and over 30 days, 20+ closed trades" : g[0] === "Thin record" ? "Profitable, but fewer than 20 closed trades" : "Lost money over the last 30 days";
      (who.querySelector(".lb-nm") || who.lastElementChild || who).appendChild(s);
    });
  }

  function wcLink() {
    if (["core", "leaderboard", "whales"].indexOf(page) < 0 || q(".wc-foot")) return;
    var main = q("main") || D.body, f = q("footer", main) || q("footer") || null, a = D.createElement("p");
    a.className = "wc-foot note"; a.innerHTML = '<a href="' + (/\/t\//.test(location.pathname) ? "../" : "") + 'wallet-changes.html">Wallet changes →</a> <span class="muted">every wallet we add, retire or re-grade, and why</span>';
    (f && f.parentNode ? f.parentNode : main).insertBefore(a, f && f.parentNode ? f : null);
  }
  function run() {
    if (busy) return; busy = true;
    try { if (mo) mo.disconnect(); navs(); hero(); collapse(); chips(); wcLink(); } catch (e) { if (window.console) console.warn("wsa-clean", e); }
    busy = false; if (mo && D.body) mo.observe(D.body, { childList: true, subtree: true });
  }
  var t = null, mo = null;
  function later() { clearTimeout(t); t = setTimeout(run, 120); }
  function start() { mo = new MutationObserver(later); run(); setTimeout(run, 400); setTimeout(run, 1500); }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();
})();
