// Answers and solutions of tests, for the result, Solutions and Saved-questions pages.
// GET /api/tests/key?test=id1,id2   → { keys: { id1: [{ a, why, whyh }, …] } }
// A test's key is sent only to: admins, anyone for Free tests, and students who have submitted that test.
import { json } from "../../_lib/auth.js";
import { readTests, keyOf, isFree } from "../../_lib/tests.js";

export async function onRequestGet({ request, env, data }) {
  const ids = [...new Set((new URL(request.url).searchParams.get("test") || "").split(",").map(s => s.replace(/[^a-z0-9_-]/gi, "").slice(0, 80)).filter(Boolean))].slice(0, 30);
  if (!ids.length) return json({ keys: {} });
  const T = await readTests(env, request), now = Date.now(), keys = {};
  let done = new Set();
  if (!data.admin && data.user && env.DB) {
    try {
      const r = await env.DB.prepare(`SELECT DISTINCT test FROM attempts WHERE user = ?1 AND test IN (${ids.map((_, i) => "?" + (i + 2)).join(",")})`).bind(data.user.id, ...ids).all();
      done = new Set((r.results || []).map(x => x.test));
    } catch (e) {}
  }
  for (const id of ids) {
    const t = T[id]; if (!t || (t.publishAt && +t.publishAt > now && !data.admin)) continue;
    // while student accounts are off, every visitor practises freely, so the answers come right after the test
    if (data.admin || data.accountsOff || isFree(t) || done.has(id)) keys[id] = keyOf(t);
  }
  return json({ keys });
}
