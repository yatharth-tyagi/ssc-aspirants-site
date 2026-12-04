import { fetchData } from "./_lib/store.js";
// /sitemap.xml – the list of pages Google should know about. Built from the data files, so new notes,
// tests, test series, blog posts and free pages appear in it by themselves.
import { readData } from "./_lib/data.js";
import { bank } from "./_lib/qbank.js";

const STATIC = ["home", "jobs", "courses", "series", "live-tests", "notes", "rank-calculator", "free", "calendar",
  "exam-guide", "cutoffs", "physical-test", "age-calculator", "salary-calculator", "current-affairs", "quizzes", "gk", "vocab", "formulas",
  "typing-test", "calculation-booster", "papers", "study-planner", "blog", "contact", "privacy", "terms"];
const x = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

export async function onRequestGet({ request, env }) {
  const base = new URL(request.url).origin, urls = new Set(STATIC.map(p => p === "home" ? `${base}/` : `${base}/${p}`));
  const d = (file, name, fb) => readData(env, request, file, name, fb);
  const [notes, tests, series, blog, guides, quizzes, gk, formulas, cpages] = await Promise.all([
    d("notes.js", "NOTES", {}), d("tests.js", "TESTS", {}), d("series.js", "SERIES", {}), d("blog.js", "BLOG", []),
    d("guides.js", "GUIDES", []), d("quizzes.js", "QUIZZES", []), d("gk.js", "GK", []), d("formulas.js", "FORMULAS", []), d("cpages.js", "CPAGES", [])]);
  // exam pages (exams.js is written as JavaScript, so read the page names from the text)
  try { const r = await fetchData(env, new URL(request.url).origin, "data/exams.js"); if (r.ok) for (const m of (await r.text()).matchAll(/page:\s*"([\w.?=-]+)"/g)) urls.add(`${base}/${m[1].replace(/\.html/, "")}`); } catch (e) {}
  const now = Date.now(), t0 = today();
  for (const [id, n] of Object.entries(notes || {})) if (n && !n.soon && !(n.publishAt > now)) urls.add(`${base}/note?id=${encodeURIComponent(id)}`);
  for (const [id, t] of Object.entries(tests || {})) if (t && !t.soon && !(t.publishAt > now)) urls.add(`${base}/test?id=${encodeURIComponent(id)}`);
  for (const s of (series && series.list) || []) if (s && !s.hide) urls.add(`${base}/series?s=${encodeURIComponent(s.id)}`);
  for (const p of blog || []) if (p && !p.hide && (p.date || "") <= t0) urls.add(`${base}/blog?p=${encodeURIComponent(p.id)}`);
  for (const g of guides || []) if (g && !g.hide) urls.add(`${base}/exam-guide?e=${encodeURIComponent(g.id)}`);
  for (const q of quizzes || []) if (q && !q.hide) urls.add(`${base}/quizzes?q=${encodeURIComponent(q.id)}`);
  for (const l of gk || []) if (l && !l.hide) urls.add(`${base}/gk?l=${encodeURIComponent(l.id)}`);
  for (const p of cpages || []) if (p && !p.hide) urls.add(`${base}/page?p=${encodeURIComponent(p.id)}`);
  for (const f of formulas || []) if (f && !f.hide) urls.add(`${base}/formulas?f=${encodeURIComponent(f.id)}`);
  // free question pages (one page per question, and one per topic)
  try { const B = await bank(env, request); if (!B.off) { if (B.list.length) urls.add(`${base}/q/`); const tp = new Set();
    for (const q of B.list.slice(0, 45000)) { urls.add(`${base}/q/${q.slug}`); tp.add(B.topicSlug(q.topic || q.subject)); }
    for (const t of tp) urls.add(`${base}/q/?t=${encodeURIComponent(t)}`); } } catch (e) {}
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls].map(u => `  <url><loc>${x(u)}</loc></url>`).join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
