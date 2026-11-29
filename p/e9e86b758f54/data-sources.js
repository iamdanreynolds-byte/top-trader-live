// v5: live data is read from free storage, then a fallback, then the copy bundled with this deploy.
// Primary: raw.githubusercontent.com (data branch). Fallback: jsDelivr (same branch, purged after each publish).
// TTL_MOVED stays empty until a Netlify deploy can carry the "moved to" note.
window.TTL_DATA = [
  "https://raw.githubusercontent.com/iamdanreynolds-byte/top-trader-live/data/",
  "https://cdn.jsdelivr.net/gh/iamdanreynolds-byte/top-trader-live@data/"
];
window.TTL_MOVED = "";
