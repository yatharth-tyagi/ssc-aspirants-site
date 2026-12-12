import { fetchData, writes } from "./store.js";
import { siteFlags, freeSeries } from "./free.js";
// Test series (Admin → Test series, saved in data/series.js).
// Works out which tests and notes are locked for students because of a series:
//   "paid" – a paid item (until payments are added; or open to all while "Open paid items free for now" is on)
//   "soon" – marked Coming soon, or its opening date hasn't come yet
// An item that is free in ANY visible series stays open. Admins always see everything.
// When Razorpay is added later, students who bought a series will skip the "paid" lock here.
// Each test, note or typing passage can also be set on its own (its "access": "paid" = needs a subscription,
// "soon" = coming soon) – see accessLock(). "Open paid items free for now" (Admin → Test series) opens every paid item.
// A test of an exam whose own series (Admin → Test series, one per exam) is "Coming soon" is locked too; when that series
// is Paid (and payments are on), its tests lock unless the test is set Free or is a Free item of a series.
export const accessLock = (o, L, id) => { if (!o) return "";
  const own = o.access === "soon" ? "soon" : o.access === "paid" && !(L && L.openPaid) ? "paid" : ""; if (own) return own;
  const ex = L && L.exams && o.exam && L.exams[o.exam];
  if (ex === "soon") return "soon";
  if (ex === "paid" && o.access !== "free" && !(id && L.open && L.open[id])) return "paid";
  return ""; };

const istToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

export function locksFrom(S) {
  const out = { tests: {}, notes: {}, exams: {}, open: {}, openPaid: !!(S && S.openPaid) }, open = { tests: {}, notes: {} };
  if (!S || !Array.isArray(S.list)) return out;
  const today = istToday(), openPaid = !!S.openPaid;
  for (const s of S.list) {
    if (!s || s.hide) continue;
    // the exam's own series (not a teacher's subject series): Coming soon locks the whole exam
    if (s.exam && s.exam !== "all" && !s.subject) out.exams[s.exam] = s.status === "soon" ? "soon" : s.status === "paid" && !openPaid ? "paid" : "";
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
  out.open = open.tests;
  return out;
}

let CACHE = { t: 0, locks: { tests: {}, notes: {} } };
export async function seriesLocks(env, request) {
  if (Date.now() < CACHE.t && CACHE.w === writes()) return CACHE.locks;
  let locks = CACHE.locks;
  try {
    if (env.ASSETS || env.DB) {
      const r = await fetchData(env, new URL(request.url).origin, "data/series.js");
      if (r.ok) { const text = await r.text(), mark = "window.SERIES = ", i = text.indexOf(mark);
        const S = i < 0 ? null : JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, ""));
        // everything free (Admin → Website): nothing is locked as "paid"; "Coming soon" still applies
        const free = (await siteFlags(env, request)).allFree;
        locks = !S ? { tests: {}, notes: {}, openPaid: free } : locksFrom(free ? freeSeries(S) : S); }
      else locks = { tests: {}, notes: {} };
    }
  } catch (e) { /* keep the last good locks */ }
  CACHE = { t: Date.now() + 30 * 1000, locks, w: writes() };
  return locks;
}
