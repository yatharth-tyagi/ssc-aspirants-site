// Admin → Status → "Subjects at a glance".
// GET /api/admin/stats → { subjects: { <subject id>: { readers, avg, open } } }
//   readers = students who opened a chapter of that subject in the last 30 days
//   avg     = average score (%) in tests of that subject
//   open    = doubts still waiting for an answer
// Teachers get only their own subjects.
import { json, publicAdmin } from "../../_lib/auth.js";
import { readData } from "../../_lib/data.js";
import { doubtsTable } from "../../_lib/doubts.js";

export async function onRequestGet({ request, env, data }) {
  const me = publicAdmin(env, data.admin);
  const [SUBJECTS, TESTS] = await Promise.all([readData(env, request, "subjects.js", "SUBJECTS", []), readData(env, request, "tests.js", "TESTS", {})]);
  let ids = (SUBJECTS || []).map(s => s.id);
  if (me.role === "teacher") ids = ids.filter(id => me.subjects.includes(id));
  const out = {}; ids.forEach(id => out[id] = { readers: 0, avg: null, open: 0 });
  if (!ids.length) return json({ subjects: out });

  const chapterSub = {}; (SUBJECTS || []).forEach(s => (s.chapters || []).forEach(c => chapterSub[c.id] = s.id));
  const testSub = {}; for (const k in TESTS || {}) if (TESTS[k] && TESTS[k].subject) testSub[k] = TESTS[k].subject;
  const q = async (sql, ...v) => { try { return (await env.DB.prepare(sql).bind(...v).all()).results || []; } catch (e) { return []; } };

  // readers: progress rows are "<chapter>" for notes (R:/L: rows are revision list and course lessons)
  const prog = await q("SELECT DISTINCT user, chapter FROM progress WHERE seen > ?1 AND chapter NOT LIKE '%:%'", Date.now() - 30 * 864e5);
  const seen = {}; prog.forEach(p => { const s = chapterSub[p.chapter]; if (s && out[s]) (seen[s] = seen[s] || new Set()).add(p.user); });
  for (const s in seen) out[s].readers = seen[s].size;

  // average % in that subject's tests (first attempt or not – all attempts with a max)
  const tests = Object.keys(testSub).filter(t => out[testSub[t]]);
  if (tests.length) {
    const rows = await q(`SELECT test, AVG(score * 100.0 / max) AS a FROM attempts WHERE max > 0 AND test IN (${tests.map((_, i) => "?" + (i + 1)).join(",")}) GROUP BY test`, ...tests);
    const acc = {}; rows.forEach(r => { const s = testSub[r.test]; (acc[s] = acc[s] || []).push(r.a); });
    for (const s in acc) out[s].avg = Math.round(acc[s].reduce((x, y) => x + y, 0) / acc[s].length);
  }

  await doubtsTable(env.DB);
  (await q("SELECT subject, COUNT(*) AS n FROM doubts WHERE answer IS NULL GROUP BY subject")).forEach(r => { if (out[r.subject]) out[r.subject].open = r.n; });
  return json({ subjects: out });
}
