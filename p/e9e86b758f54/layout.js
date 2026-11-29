/* Layout polish (separate module). Re-packs two-column rows into balanced columns (or stacks them when the two cards are
   too different in height), hides cards that have nothing to show, and re-runs when panels render, resize or fold. */
(function () {
  "use strict";
  const MIN_W = 1000, MAX_N = 12;
  const SELECTORS = [".grid-2.top", ".grid-2.even", ".cp-grid", ".ee-grid"];
  const state = new WeakMap(); // container -> [{node, parent, next}]
  let busy = false, timer = null, obs = null;

  const vis = (n) => n.nodeType === 1 && !n.hidden && n.offsetHeight > 0;
  function itemsOf(g) {
    if (g.matches(".grid-2.top")) { const out = []; [...g.children].forEach((k) => (k.classList.contains("col") ? out.push(...k.children) : out.push(k))); return out; }
    return [...g.children];
  }
  function restore(g) {
    const rec = state.get(g) || [];
    rec.forEach((r) => { r.parent.insertBefore(r.node, r.next && r.next.parentNode === r.parent ? r.next : null); });
    g.querySelectorAll(":scope > .lay-col").forEach((c) => c.remove());
    g.querySelectorAll(":scope > .col.lay-hide").forEach((c) => c.classList.remove("lay-hide"));
    g.classList.remove("lay-packed", "lay-stack"); state.delete(g);
  }
  function best(hs, gap) { // brute-force the most even split; item 0 stays in the left column
    const n = hs.length; let bestMask = 0, bestD = Infinity;
    for (let m = 0; m < (1 << (n - 1)); m++) {
      const mask = m << 1; let a = 0, b = 0, na = 1, nb = 0; a = hs[0];
      for (let i = 1; i < n; i++) { if (mask & (1 << i)) { b += hs[i]; nb++; } else { a += hs[i]; na++; } }
      if (!nb) continue;
      const d = Math.abs((a + gap * (na - 1)) - (b + gap * (nb - 1)));
      if (d < bestD) { bestD = d; bestMask = mask; }
    }
    return { mask: bestMask, d: bestD };
  }
  function pack(g) {
    restore(g);
    if (!g.offsetParent && !g.offsetHeight) return;
    if (window.innerWidth < MIN_W) return; // single column on small screens: nothing to balance
    const all = itemsOf(g);
    const items = all.filter(vis);
    if (items.length < 2 || items.length > MAX_N) return;
    const gap = 16, hs = items.map((n) => n.getBoundingClientRect().height), total = hs.reduce((a, b) => a + b, 0);
    const { mask, d } = best(hs, gap);
    const tooUneven = d > Math.max(160, 0.2 * total);
    if (tooUneven) { // e.g. a 150px card next to a 1300px list: stack them, the list then flows into columns itself
      if (g.matches(".grid-2.top")) return;
      g.classList.add("lay-stack"); return;
    }
    const rec = all.map((n) => ({ node: n, parent: n.parentNode, next: n.nextSibling }));
    state.set(g, rec);
    const L = document.createElement("div"), R = document.createElement("div"); L.className = R.className = "lay-col";
    items.forEach((n, i) => ((mask & (1 << i)) ? R : L).appendChild(n));
    g.querySelectorAll(":scope > .col").forEach((c) => c.classList.add("lay-hide"));
    g.classList.add("lay-packed"); g.appendChild(L); g.appendChild(R);
  }
  function packAll() {
    if (busy) return; busy = true; if (obs) obs.disconnect();
    try {
      document.querySelectorAll(SELECTORS.join(",")).forEach((g) => { try { pack(g); } catch (e) { restore(g); } });
      collapseEmpty();
    } finally { busy = false; if (obs) observe(); }
  }
  // cards whose body is just a loading/empty placeholder with no real content collapse instead of leaving a blank box
  function collapseEmpty() {
    document.querySelectorAll("#panel-summary .card").forEach((c) => {
      if (c.closest("details:not([open])")) return;
      const body = [...c.children].filter((k) => !k.classList.contains("card-h") && !k.classList.contains("cp-note"));
      const hasData = body.some((k) => k.innerText && k.innerText.trim().length > 0 || k.querySelector("table,svg,canvas,img,li"));
      if (c.classList.contains("lay-hide")) { if (hasData) c.classList.remove("lay-hide"); return; }
      if (!body.length || !hasData) { if (!c.id || c.id !== "alertsCard") c.classList.add("lay-hide"); }
    });
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(() => requestAnimationFrame(packAll), 350); }
  function observe() { const p = document.getElementById("panel-summary"); if (p) obs.observe(p, { childList: true, subtree: true, characterData: true }); }
  function start() {
    const p = document.getElementById("panel-summary"); if (!p) return;
    obs = new MutationObserver(schedule); observe();
    window.addEventListener("resize", schedule); document.addEventListener("toggle", schedule, true);
    packAll(); setTimeout(packAll, 2500); setTimeout(packAll, 8000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
