// Website-wide switches from data/site.js (Admin → Website → "Free website & sections" and "Student accounts").
//   SITE.allFree      – everything free (default ON): no prices, no "Paid", no buy or subscribe anywhere
//   SITE.courses.on   – Courses section shown (default OFF): /courses and /course go to Home, menu and footer hide it
//   SITE.accounts     – students: true = accounts on; only: "tests" = log in is needed ONLY to attempt tests
// Read on the server every 30 seconds.
import { fetchData } from "./store.js";

let FL = { t: 0, v: { allFree: true, courses: false, accOn: false, testsOnly: false } };
export async function siteFlags(env, request) {
  if (Date.now() < FL.t) return FL.v;
  let v = FL.v;
  try {
    if (env.ASSETS || env.DB) {
      const r = await fetchData(env, new URL(request.url).origin, "data/site.js");
      if (r.ok) {
        const text = await r.text(), mark = "window.SITE = ", i = text.indexOf(mark);
        const S = i < 0 ? {} : JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, "")) || {};
        const acc = S.accounts || {}, accOn = acc.students === true;
        v = { allFree: S.allFree !== false, courses: !!(S.courses && S.courses.on === true), accOn, testsOnly: accOn && acc.only === "tests" };
      }
    }
  } catch (e) { /* keep the last good switches */ }
  FL = { t: Date.now() + 30 * 1000, v };
  return v;
}

// Everything free: every series and item becomes Free, prices and validity are removed.
// (Only what students get is changed – the saved file in Admin keeps your prices for later.)
export function freeSeries(S) {
  if (!S || typeof S !== "object") return S;
  const st = x => (x === "paid" || x === "trial" ? "free" : x);
  return { ...S, openPaid: true, list: (Array.isArray(S.list) ? S.list : []).map(s => {
    if (!s || typeof s !== "object") return s;
    const o = { ...s, status: st(s.status) };
    delete o.price; delete o.mrp; delete o.days;
    o.items = (Array.isArray(s.items) ? s.items : []).map(it => it && typeof it === "object" ? { ...it, status: st(it.status) } : it);
    return o; }) };
}
