import { fetchData } from "./store.js";
// Test series (Admin → Test series, saved in data/series.js).
// Works out which tests and notes are locked for students because of a series:
//   "paid" – a paid item (until payments are added; or open to all while "Open paid items free for now" is on)
//   "soon" – marked Coming soon, or its opening date hasn't come yet
// An item that is free in ANY visible series stays open. Admins always see everything.
// When Razorpay is added later, students who bought a series will skip the "paid" lock here.

const istToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

export function locksFrom(S) {
  const out = { tests: {}, notes: {} }, open = { tests: {}, notes: {} };
  if (!S || !Array.isArray(S.list)) return out;
  const today = istToday(), openPaid = !!S.openPaid;
  for (const s of S.list) {
    if (!s || s.hide) continue;
    for (const it of s.items || []) {
      if (!it || !it.ref || !(it.kind === "test" || it.kind === "note")) continue;
      const box = it.kind === "test" ? "tests" : "notes";
      let st = it.status && it.status !== "series" ? it.status : (s.status || "free");
      if (st === "hidden") continue;
      if (it.date && it.date > today) st = "soon";
      if (s.status === "soon") st = "soon";
      const lock = st === "soon" ? "soon" : st === "paid" && !openPaid ? "paid" : "";
      if (!lock) open[box][it.ref] = true;
      else if (!out[box][it.ref] || lock === "soon") out[box][it.ref] = lock;
    }
  }
  for (const b of ["tests", "notes"]) for (const k in open[b]) delete out[b][k];
  return out;
}

let CACHE = { t: 0, locks: { tests: {}, notes: {} } };
export async function seriesLocks(env, request) {
  if (Date.now() < CACHE.t) return CACHE.locks;
  let locks = CACHE.locks;
  try {
    if (env.ASSETS || env.DB) {
      const r = await fetchData(env, new URL(request.url).origin, "data/series.js");
      if (r.ok) { const text = await r.text(), mark = "window.SERIES = ", i = text.indexOf(mark);
        locks = i < 0 ? { tests: {}, notes: {} } : locksFrom(JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, ""))); }
      else locks = { tests: {}, notes: {} };
    }
  } catch (e) { /* keep the last good locks */ }
  CACHE = { t: Date.now() + 30 * 1000, locks };
  return locks;
}
