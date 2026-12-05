// SSCAspirants_Official – free question pages (sscaspirants-official.in/q/…), like the question-answer
// pages of Testbook / Oliveboard: every question gets its own page with options, answer and solution,
// so students who search a question on Google can land on it.
//
// Which questions are shown:
//   • Topic-wise quizzes (Free pages → Quizzes) and the practice questions at the end of notes – these are free already.
//   • Tests with "Also show each question … as a free page" ticked in Admin → Mock tests (new free tests start ticked).
//     Tests that are "Coming soon" / scheduled, or locked as paid in a test series (unless ticked), are never shown.
//   • Admin → Website → Home & tools can switch all question pages off (SITE.qpages.off).
import { readData } from "./data.js";
import { fetchData } from "./store.js";
import { seriesLocks, accessLock } from "./series.js";

let CACHE = { at: 0, bank: null };
const slugify = s => String(s || "").toLowerCase().replace(/<[^>]+>/g, " ").replace(/[^a-z0-9ऀ-ॿ]+/g, "-").replace(/^-+|-+$/g, "").split("-").filter(Boolean).slice(0, 12).join("-").slice(0, 90) || "question";
async function hash(s) { const h = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s)); return [...new Uint8Array(h)].slice(0, 5).map(b => b.toString(16).padStart(2, "0")).join(""); }

export async function bank(env, request) {
  if (CACHE.bank && Date.now() - CACHE.at < 5 * 60 * 1000) return CACHE.bank;
  const d = (f, n, fb) => readData(env, request, f, n, fb);
  const [site, quizzes, notes, tests, subjects, exams, qtopics] = await Promise.all([d("site.js", "SITE", {}), d("quizzes.js", "QUIZZES", []), d("notes.js", "NOTES", {}),
    d("tests.js", "TESTS", {}), d("subjects.js", "SUBJECTS", []),
    // exams.js is written as JavaScript, so take the exam names from the text
    fetchData(env, new URL(request.url).origin, "data/exams.js").then(r => r.ok ? r.text() : "").then(t => [...t.matchAll(/id:\s*"([\w-]+)"[^\n]*?name:\s*"([^"]+)"/g)].map(m => ({ id: m[1], name: m[2] }))).catch(() => []), d("qtopics.js", "QTOPICS", [])]);
  const out = [], seen = new Set(), now = Date.now(), today = new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10);
  const off = !!(site && site.qpages && site.qpages.off);
  const subName = id => ((subjects || []).find(s => s.id === id) || {}).name || "";
  const exName = id => id === "all" ? "All SSC exams" : ((exams || []).find(e => e.id === id) || {}).name || "";
  const locks = off ? { tests: {}, notes: {} } : await seriesLocks(env, request).catch(() => ({ tests: {}, notes: {} }));
  async function add(q, meta) {
    const text = String(q.q || "").trim(), opts = q.opts || q.o || [];
    if (!text || !Array.isArray(opts) || opts.length < 2 || !(q.a >= 0 && q.a < opts.length) || /<img|\[img/i.test(text)) return;
    const id = await hash(text + "|" + opts.join("|"));
    if (seen.has(id)) return; seen.add(id);
    out.push({ id, slug: slugify(text) + "-" + id, q: text, opts, a: q.a, why: q.why || "", qh: q.qh || "", optsh: q.optsh || null, whyh: q.whyh || "", ...meta });
  }
  if (!off) {
    for (const z of quizzes || []) if (z && !z.hide && Array.isArray(z.questions))
      for (const q of z.questions) await add(q, { subject: z.subject || "General Awareness", topic: z.topic || z.title || "", src: { title: z.title, url: "quizzes.html?q=" + encodeURIComponent(z.id), kind: "Quiz" } });
    for (const [nid, n] of Object.entries(notes || {})) if (n && !n.soon && !(n.publishAt > now) && !(locks.notes && locks.notes[nid]) && !accessLock(n, locks) && Array.isArray(n.quiz))
      for (const q of n.quiz) await add(q, { subject: subName(n.subject) || "General Awareness", topic: n.title || "", src: { title: n.title, url: "note.html?id=" + encodeURIComponent(nid), kind: "Notes" } });
    for (const [tid, t] of Object.entries(tests || {})) {
      if (!t || t.soon || (t.publishAt > now) || !Array.isArray(t.questions)) continue;
      const lock = (locks.tests && locks.tests[tid]) || accessLock(t, locks, tid);
      const pub = t.publicQs === true || (t.publicQs === undefined && !!t.free);
      if (!pub || lock === "soon" || (lock === "paid" && t.publicQs !== true)) continue;
      for (const q of t.questions) await add(q, { subject: q.section || subName(t.subject) || "General", topic: q.topic || q.section || "", exam: exName(t.exam), src: { title: t.title, url: "test.html?id=" + encodeURIComponent(tid), kind: "Test" } });
    }
  }
  // topic intros (Admin → Free pages → Question pages – topic intros)
  const intros = new Map();
  for (const t of Array.isArray(qtopics) ? qtopics : []) if (t && !t.hide && t.topic && t.intro) intros.set(slugify(t.topic), String(t.intro));
  const b = { list: out, byId: new Map(out.map(x => [x.id, x])), topicSlug: slugify, intros, off, today };
  CACHE = { at: Date.now(), bank: b };
  return b;
}
