/* One place that turns desk.json into every public number. Every page uses this, so pages cannot disagree. */
window.Ledger = function (desk) {
  const C = desk.calls, closed = C.filter((c) => c.status === "closed"), open = C.filter((c) => c.status === "open");
  const sum = (a) => a.reduce((s, x) => s + x, 0), r2 = (x) => Math.round(x * 100) / 100;
  const closedR = r2(sum(closed.map((c) => c.R))), openR = r2(sum(open.map((c) => c.Rlive || 0)));
  const wins = closed.filter((c) => c.R > 0).length;
  const S = desk.stats;
  const out = { n: C.length, closed: closed.length, open: open.length, wins, closedR, openR, netR: r2(closedR + openR),
    winRate: closed.length ? Math.round(1000 * wins / closed.length) / 10 : null, be: S.breakEvenWinRate, avgWin: S.avgWinR, avgLoss: S.avgLossR,
    maxDD: S.maxDDR, ci: S.ci, avgR: S.avgR, since: S.since, asOf: desk.asOf, rule: desk.ruleVersion, proofN: S.proofN, base: S.baseline };
  out.ok = Math.abs(out.closedR - S.closedR) < 0.011 && Math.abs(out.openR - S.openR) < 0.011 && out.closed === S.closed && out.open === S.open;
  out.pct = (risk) => r2(out.netR * risk);
  return out;
};
