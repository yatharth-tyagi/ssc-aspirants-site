// Runs before EVERY request on the site.
// - Students must log in (on /login) to see any page, test, note or data file.
// - The admin page needs an ADMIN login, made only on /admin-login. A student account never works there.
// - Pictures, styles and the two login pages stay open (the login pages need them).
// If the database isn't connected yet, the site stays open and only the admin pages are closed.
import { isStored, serve as serveStored, fetchData } from "./_lib/store.js";
import { currentUser, currentAdmin, json, safeNext } from "./_lib/auth.js";
import { myCourses } from "./_lib/enrol.js";
import { stripTest, isFree } from "./_lib/tests.js";
import { seriesLocks, accessLock } from "./_lib/series.js";
import { notePage } from "./_lib/seo.js";
import { isSsrPage, ssrPage } from "./_lib/ssr-pages.js";
import { siteFlags, freeSeries } from "./_lib/free.js";

const OPEN = [/^\/login(\.html)?\/?$/, /^\/admin-login(\.html)?\/?$/, /^\/api\/auth\//, /^\/assets\/(?!uploads\/)/, /^\/favicon/, /^\/robots\.txt$/, /^\/sitemap\.xml$/, /^\/ads\.txt$/,
  /^\/(about|privacy|terms|contact|disclaimer|copyright)(\.html)?\/?$/, /^\/data\/(site|exams)\.js$/,
  // Jobs Update is open to everyone (it shows Login / Create account buttons to visitors)
  /^\/jobs(\.html)?\/?$/, /^\/data\/(jobs|instructions)\.js$/,
  // Free pages (Admin → Free pages) are open to everyone, with their data files and uploads
  /^\/(free|page|papers|subscribe|exam-guide|cutoffs|physical-test|age-calculator|salary-calculator|current-affairs|quizzes|gk|vocab|formulas|typing-test|calculation-booster|study-planner|blog)(\.html)?\/?$/,
  /^\/data\/(guides|cutoffs|physical|age-rules|pay|ca|quizzes|gk|vocab|formulas|typing|planner|blog|series|calendar|cpages|qtopics|papers|plans)\.js$/, /^\/(series|calendar)(\.html)?\/?$/, /^\/assets\/uploads\/free-[^/]+$/, /^\/assets\/uploads\/series-[^/]+\.(png|jpe?g|gif|webp)$/i,
  // install-as-app files
  // free question pages (functions/q/) and their page design
  /^\/q(\/.*)?$/, /^\/q-page(\.html)?$/,
  /^\/manifest\.webmanifest$/, /^\/sw\.js$/, /^\/offline(\.html)?\/?$/];
// drafts of notes are only for admins
const ADMIN_FILES = [/^\/data\/docs\//];
// data files that can hold things scheduled for later: hidden from students until their time
const SCHEDULED = { "/data/tests.js": "TESTS", "/data/notes.js": "NOTES", "/data/subjects.js": "SUBJECTS", "/data/live-tests.js": "LIVE_TESTS", "/data/daily.js": "DAILY" };
// Visitors who are NOT logged in may open these pages. What they see inside is limited below:
// notes marked Free in full, every other note only as a short preview, and only tests marked Free.
const GUEST_PAGES = [/^\/(note|test|solutions)(\.html)?\/?$/, /^\/assets\/uploads\/[^/]+\.(png|jpe?g|gif|webp)$/i, /^\/assets\/uploads\/note-[^/]+\.pdf$/i]; // pictures used inside free notes and tests, and chapter PDFs
const GUEST_DATA = { "/data/notes.js": "NOTES", "/data/tests.js": "TESTS", "/data/subjects.js": "SUBJECTS" };
// With student accounts ON, visitors (and Google) can still VIEW these pages, so they stay in Google search.
// Login is asked only when a student does something that needs an account. These are NOT in OPEN on purpose:
// they still go through the locks further down (paid course lessons hidden, scheduled live tests hidden).
const GUEST_VIEW = [/^\/(exam|notes|courses|live-tests|rank-calculator|ssc-[\w-]+|delhi-police-[\w-]+)(\.html)?\/?$/, /^\/data\/(topics|live-tests|courses)\.js$/];
// "Log in only for tests" (Admin → Website → Student accounts): the only pages that ask a visitor to log in
const LOGIN_ONLY = [/^\/(test|solutions|practice|daily-quiz|account|saved|leaderboard|my-progress)(\.html)?\/?$/];
const ADMIN = [...ADMIN_FILES, /^\/admin(\.html)?\/?$/, /^\/admin-team(\.html)?\/?$/, /^\/slide-editor(\.html)?\/?$/, /^\/anim-editor(\.html)?\/?$/, /^\/docs-editor(\.html)?\/?$/, /^\/api\/admin\//, /^\/api\/gh\//];

const page = (title, text, status) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>` +
  `<body style="font:16px/1.6 system-ui;background:#F8F5EE;color:#1E2433;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px">` +
  `<div style="max-width:440px;background:#fff;border:1px solid #E9E2D2;border-radius:16px;padding:28px;text-align:center">` +
  `<img src="/assets/logo.png" alt="" width="72" height="72"><h1 style="font-size:1.3rem">${title}</h1><p>${text}</p>` +
  `<p><a href="/" style="color:#1F3A93;font-weight:600">Go to home</a></p></div>`,
  { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
const go = (url, to) => Response.redirect(new URL(to, url.origin).toString(), 302);

// data/tests.js?lite=1 – the test list without question texts (for pages that only show test cards).
// Each question becomes { section } so counts and sections still work; much smaller and faster on mobile.
export async function onRequest(context) {
  // old address /test-series → the Test Series page (it used to show the login page to Google)
  { const u0 = new URL(context.request.url); if (/^\/test-series(\.html)?\/?$/.test(u0.pathname)) return Response.redirect(new URL("/series" + u0.search, u0.origin).toString(), 301); }
  const res = await handle(context);
  try {
    const u = new URL(context.request.url);
    // a chapter page: the server puts the chapter's text into the page for Google (functions/_lib/seo.js)
    if (context.request.method === "GET" && /^\/note(\.html)?\/?$/.test(u.pathname) && u.searchParams.get("id")) return await notePage(context, res, handle);
    // exam pages and free pages: a copy of their content in the page for Google (functions/_lib/ssr-pages.js)
    if (context.request.method === "GET" && isSsrPage(u.pathname)) return await ssrPage(context, res);
    if (u.pathname === "/data/tests.js" && u.searchParams.has("lite") && res.ok) {
      const text = await res.clone().text(), mark = "window.TESTS = ", i = text.indexOf(mark);
      if (i >= 0) {
        const data = JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, "")), out = {};
        for (const k in data) { const t = data[k]; out[k] = t && Array.isArray(t.questions) ? { ...t, questions: t.questions.map(q => q && q.section ? { section: q.section } : {}) } : t; }
        return new Response(text.slice(0, i) + mark + JSON.stringify(out) + ";\n", { status: 200, headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "private, no-cache" } });
      }
    }
  } catch (e) {}
  return res;
}
async function handle(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  // content saved on the server (D1) is served from there; everything else as before
  const next = request.method === "GET" && env.DB && isStored(url.pathname.slice(1)) ? async () => (await serveStored(env, url, { cache: !/(^|;\s*)asid=/.test(request.headers.get("Cookie") || "") })) || context.next() : context.next;
  const path = url.pathname;
  const isApi = path.startsWith("/api/");
  const isAdmin = ADMIN.some(r => r.test(path));

  if (!env.DB) {
    if (isAdmin) return isApi ? json({ error: "Database not connected yet" }, 503)
      : page("Admin is closed", "The login database isn't connected yet. Follow Part 9 of the manual.", 503);
    return next();
  }

  // Like any normal website, the main address IS the Home page, open to everyone (logged in or not, accounts on or off),
  // so Google indexes sscaspirants-official.in as the home page. /home shows the same page and tells Google the main address is the real one.
  if (/^\/(index(\.html)?)?$/.test(path) || /^\/home(\.html)?\/?$/.test(path)) {
    const r = await env.ASSETS.fetch(new Request(new URL("/home", url)));
    if (!r.ok) return r;
    const h = (await r.text()).replace("</head>", `<link rel="canonical" href="${url.origin}/">\n</head>`);
    return new Response(h, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
  }
  // Student accounts (Admin → Website → Student accounts). While they are OFF, the whole website is open to
  // everyone without logging in, and student log in / sign up do not exist. The admin login always works.
  const off = await accountsOff(env, request);
  context.data.accountsOff = off;
  // Admin → Website → "Free website & sections" (functions/_lib/free.js)
  const F = await siteFlags(env, request);
  context.data.flags = F;
  if (request.method === "GET") {
    // everything free: no subscription page, no prices or "Paid" in the test series
    if (F.allFree && /^\/subscribe(\.html)?\/?$/.test(path)) return go(url, "/series");
    if (F.allFree && path === "/data/series.js") return freeData(await next(), "SERIES", freeSeries);
    if (F.allFree && path === "/data/plans.js") return freeData(await next(), "PLANS", P => ({ ...(P || {}), plans: [] }));
    // Courses switched off: the pages go to Home and students get no courses (admins can still open them)
    if (!F.courses && (/^\/courses?(\.html)?\/?$/.test(path) || path === "/data/courses.js") && !(await currentAdmin(request, env)))
      return path === "/data/courses.js" ? noStore(new Response("window.COURSES = [];\n", { headers: { "Content-Type": "application/javascript; charset=utf-8" } })) : go(url, "/home");
  }
  if (off) {
    if (/^\/login(\.html)?\/?$/.test(path)) return go(url, "/home");
    if (/^\/api\/auth\/(register|login|google-start|google-callback|forgot|reset)\b/.test(path)) return json({ error: "Student accounts are closed right now – everything is free without logging in." }, 403);
  }

  // already logged in → the login page sends you on
  if (/^\/login/.test(path) && await currentUser(request, env)) return go(url, safeNext(url.searchParams.get("next")));
  if (/^\/admin-login/.test(path) && await currentAdmin(request, env)) return go(url, safeNext(url.searchParams.get("next") || "/admin"));
  // typing passages marked Paid / Coming soon: students get the name, not the passage (Admin → Free pages → Typing test)
  if (path === "/data/typing.js" && request.method === "GET" && !(await currentAdmin(request, env))) {
    const res = await next();
    try { if (res.ok) { const text = await res.text(), { head, data } = readData(text, "TYPING"), L = await seriesLocks(env, request);
      const out = (Array.isArray(data) ? data : []).map(p => { const lk = accessLock(p, L); return lk ? { ...p, text: "", locked: lk } : p; });
      return noStore(new Response((head || "") + "window.TYPING = " + JSON.stringify(out) + ";\n", { headers: { "Content-Type": "application/javascript; charset=utf-8" } })); } } catch (e) {}
    return noStore(new Response("window.TYPING = [];\n", { headers: { "Content-Type": "application/javascript; charset=utf-8" } }));
  }
  if (OPEN.some(r => r.test(path))) return next();

  const admin = await currentAdmin(request, env);
  if (isAdmin) {
    if (!admin) return isApi ? json({ error: "Admin login needed" }, 401) : go(url, "/admin-login?next=" + encodeURIComponent(path + url.search));
  } else {
    const user = await currentUser(request, env);
    if (!user && !admin && off) {
      // accounts off: visitors see everything a logged-in student sees; only the answers of a test need this one API
      // (and /api/attempts: saving a test score gives everyone a rank and percentile)
      if (isApi && !/^\/api\/(tests\/key|attempts)$/.test(path)) return json({ error: "Student accounts are off" }, 401);
    } else if (!user && !admin && F.testsOnly) {
      // "Log in only for tests": a visitor reads and uses everything like a student; only attempting a test
      // (test, practice, solutions) and the account pages ask to log in. Other student APIs need a login.
      if (isApi) return json({ error: "Please log in" }, 401);
      if (LOGIN_ONLY.some(r => r.test(path))) return go(url, "/login?next=" + encodeURIComponent(path + url.search));
    } else if (!user && !admin && !isApi) {
      if (GUEST_DATA[path]) { const res = await next(); return guestData(res, GUEST_DATA[path], await seriesLocks(env, request)); }
      if (/^\/data\/slides\/[\w-]+\.json$/.test(path) && await freeDeck(env, url, path)) return noStore(await next());
      if (/^\/data\/anims\/[\w-]+\.json$/.test(path) && await freeDeck(env, url, path, "anim")) return noStore(await next());
      if (GUEST_PAGES.some(r => r.test(path))) return noStore(await next());
    }
    if (!user && !admin && !off && !F.testsOnly && !(!isApi && GUEST_VIEW.some(r => r.test(path)))) return isApi ? json({ error: "Please log in" }, 401) : go(url, "/login?next=" + encodeURIComponent(path + url.search));
    context.data.user = user;
  }
  context.data.admin = admin;

  const res = await next();
  // paid courses: lesson videos, PDFs and live links only go to students who joined (free demo lessons stay open)
  if (!admin && path === "/data/courses.js" && res.ok) { try { return await lockCourses(res.clone(), env, context.data.user); } catch (e) { return noStore(new Response("window.COURSES = [];\n", { headers: { "Content-Type": "application/javascript; charset=utf-8" } })); } }
  if (!admin && SCHEDULED[path] && res.ok) { try { return await hideScheduled(res.clone(), SCHEDULED[path], await seriesLocks(env, request)); } catch (e) {
    // file not in the expected shape: send as it is – except tests, which are never sent with their answers
    if (path === "/data/tests.js") return noStore(new Response("window.TESTS = {};\n", { headers: { "Content-Type": "application/javascript; charset=utf-8" } }));
  } }
  // logged-in pages must not be kept in shared caches
  const out = new Response(res.body, res);
  if (!/^\/assets\//.test(path)) out.headers.set("Cache-Control", "private, no-cache");
  return out;
}

// a data file changed for students (everything free): window.NAME = fix(data)
async function freeData(res, name, fix) {
  if (!res.ok) return res;
  try { const text = await res.text(), { head, data } = readData(text, name);
    return noStore(new Response((head || "") + "window." + name + " = " + JSON.stringify(fix(data)) + ";\n", { status: 200, headers: { "Content-Type": "application/javascript; charset=utf-8" } }));
  } catch (e) { return noStore(new Response("window." + name + " = " + (name === "SERIES" ? '{"openPaid":true,"list":[]}' : "{}") + ";\n", { headers: { "Content-Type": "application/javascript; charset=utf-8" } })); }
}
const noStore = res => { const out = new Response(res.body, res); out.headers.set("Cache-Control", "private, no-cache"); return out; };
const readData = (text, name) => { const mark = "window." + name + " = ", i = text.indexOf(mark); if (i < 0) throw new Error("shape");
  return { head: text.slice(0, i), data: JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, "")) }; };

// The first part of a note (about a third, at most ~3000 letters), cut after a whole paragraph or heading.
function cutHtml(h) {
  h = String(h || ""); const total = h.replace(/<[^>]*>/g, "").length;
  const want = Math.min(Math.max(300, total * 0.3), 3000, total * 0.5);
  let t = 0, i = 0;
  while (i < h.length && t < want) { if (h[i] === "<") { const j = h.indexOf(">", i); i = j < 0 ? h.length : j + 1; } else { t++; i++; } }
  const m = /<\/(p|h[1-6]|ul|ol|table|blockquote|li|div)>/gi; m.lastIndex = i; const r = m.exec(h);
  return h.slice(0, r ? r.index + r[0].length : i);
}
// "Coming soon" in Admin: students see the name only – none of the notes or questions are sent.
// (soonLock marks the cut-down copy; the admin gets the full one and can still open it.)
const soonNote = n => ({ subject: n.subject, title: n.title, read: n.read, exams: n.exams, intro: n.intro, soon: true, soonLock: true });
const soonTest = t => { const o = {}; for (const k in t) if (!["questions", "secs"].includes(k)) o[k] = t[k];
  o.questions = (t.questions || []).map(q => (q && q.section ? { section: q.section } : {})); o.soon = true; o.soonLock = true; return o; };
// locked by a test series (Admin → Test series): only the name is sent, marked why ("paid" or "soon")
const lockNote = (n, why) => ({ ...soonNote(n), seriesLock: why });
const lockTest = (t, why) => ({ ...soonTest(t), seriesLock: why });
const preview = n => {
  const out = { subject: n.subject, title: n.title, read: n.read, exams: n.exams, intro: n.intro, locked: true };
  if (n.html) out.html = cutHtml(n.html);
  if (n.htmlHi) out.htmlHi = cutHtml(n.htmlHi);
  else if (n.phases && n.phases.length) out.phases = [{ ...n.phases[0], items: (n.phases[0].items || []).slice(0, 2) }];
  return out;
};
// What a visitor who is not logged in gets from a data file. If anything goes wrong they get nothing (never the full file).
async function guestData(res, name, locks) {
  const L = locks || { tests: {}, notes: {} };
  const now = Date.now(), later = o => o && o.publishAt && +o.publishAt > now;
  let out = name === "SUBJECTS" ? [] : {}, text = "";
  try {
    if (!res.ok) throw new Error("missing");
    text = await res.text();
    const { data } = readData(text, name);
    if (name === "NOTES") for (const k in data) { const n = data[k], lk = L.notes[k] || accessLock(n, L); if (!later(n)) out[k] = lk ? lockNote(n, lk) : n.soon ? soonNote(n) : n.free ? n : preview(n); }
    if (name === "TESTS") for (const k in data) { const t = data[k], lk = L.tests[k] || accessLock(t, L, k); if (t && lk) out[k] = lockTest(t, lk); else if (t && t.free && !t.soon && !later(t)) out[k] = t; }
    if (name === "SUBJECTS") out = data.map(s => ({ ...s, chapters: s.chapters.map(c => later(c) ? { ...c, ready: false } : c) }));
  } catch (e) {
    // the chapter list holds no notes, so if it can't be read it is sent as it is; notes and tests are never sent unread
    if (name === "SUBJECTS" && text) return new Response("window.SSC_GUEST = true;\n" + text, { status: 200, headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "private, no-cache" } });
  }
  return new Response("window.SSC_GUEST = true;\nwindow." + name + " = " + JSON.stringify(out) + ";\n",
    { status: 200, headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "private, no-cache" } });
}
// Slides open to visitors only when they belong to a note marked Free.
async function freeDeck(env, url, path, key) {
  try {
    const r = await fetchData(env, url.origin, "data/notes.js");
    if (!r.ok) return false;
    const id = path.split("/").pop().slice(0, -5), { data } = readData(await r.text(), "NOTES"), now = Date.now();
    return Object.values(data).some(n => n && n.free && n[key || "deck"] === id && !(n.publishAt && +n.publishAt > now));
  } catch (e) { return false; }
}

// Removes anything whose publishAt time hasn't come yet (admins still see everything).
async function hideScheduled(res, name, locks) {
  const L = locks || { tests: {}, notes: {} };
  const text = await res.text(), mark = "window." + name + " = ", i = text.indexOf(mark);
  if (i < 0) throw new Error("shape");
  const body = text.slice(i + mark.length).trim().replace(/;\s*$/, "");
  const data = JSON.parse(body), now = Date.now(), later = o => o && o.publishAt && +o.publishAt > now;
  let out = data;
  if (name === "NOTES") { out = {}; for (const k in data) if (!later(data[k])) { const lk = L.notes[k] || accessLock(data[k], L); out[k] = data[k] && lk ? lockNote(data[k], lk) : data[k] && data[k].soon ? soonNote(data[k]) : data[k]; } }
  // tests: no answers or solutions for students (they come from /api/tests/key after submitting); Free tests stay complete
  if (name === "TESTS") { out = {}; for (const k in data) if (!later(data[k])) { const t = data[k]; const lk = L.tests[k] || accessLock(t, L, k); out[k] = t && lk ? lockTest(t, lk) : t && t.soon ? soonTest(t) : t && !isFree(t) ? stripTest(t) : t; } }
  // scheduled live tests stay in the list as "Upcoming" (name, time and size only – the test itself opens at its time)
  if (name === "LIVE_TESTS") out = data.map(x => later(x) ? { name: x.name, type: x.type, exams: x.exams, questions: x.questions, minutes: x.minutes, marking: x.marking, publishAt: x.publishAt, upcoming: true } : x);
  if (name === "SUBJECTS") out = data.map(s => ({ ...s, chapters: s.chapters.map(c => later(c) ? { ...c, ready: false } : c) }));
  if (name === "DAILY") { const today = new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10); out = {}; for (const d in data) if (d <= today) out[d] = data[d]; }
  return new Response(text.slice(0, i) + mark + JSON.stringify(out) + ";\n", { status: 200, headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "private, no-cache" } });
}

// Paid courses: students who haven't joined get the lesson list, but not the video id, PDF or live link
// of lessons that aren't free demos. (Free courses are open to every logged-in student.)
async function lockCourses(res, env, user) {
  const text = await res.text(), { head, data } = readData(text, "COURSES");
  const mine = user ? await myCourses(env.DB, user.id).catch(() => []) : [];
  const out = (Array.isArray(data) ? data : []).filter(c => c && !c.hide).map(c => {
    if (!(+c.price > 0) || mine.includes(c.id)) return c;
    return { ...c, chapters: (c.chapters || []).map(ch => ({ ...ch, lessons: (ch.lessons || []).map(l => {
      if (l.free) return l;
      const o = { ...l }; delete o.vid; delete o.link; delete o.pdf; o.locked = true; return o;
    }) })) };
  });
  return new Response(head + "window.COURSES = " + JSON.stringify(out) + ";\n", { status: 200, headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "private, no-cache" } });
}

// Student accounts switch, read from data/site.js (SITE.accounts.students === true means ON). Checked every 30 seconds.
let ACC = { t: 0, off: true };
async function accountsOff(env, request) {
  if (Date.now() < ACC.t) return ACC.off;
  let off = true;
  try { if (env.ASSETS || env.DB) { const r = await fetchData(env, new URL(request.url).origin, "data/site.js"); if (r.ok) { const { data } = readData(await r.text(), "SITE"); off = !(data && data.accounts && data.accounts.students === true); } } } catch (e) { off = ACC.off; }
  ACC = { t: Date.now() + 30 * 1000, off };
  return off;
}
