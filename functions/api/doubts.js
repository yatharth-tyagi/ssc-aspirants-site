// "Ask a doubt" box under notes and course lessons.
// GET  /api/doubts?key=note:<chapter> | lesson:<course>:<lesson>  → the student's own doubts on that page
// POST /api/doubts { key, subject, where, text }                    → sends a new doubt (up to 10 a day)
// Answers are written in Admin → Doubts (teachers see only their own subjects).
import { json, sameOrigin } from "../_lib/auth.js";
import { doubtsTable } from "../_lib/doubts.js";

const cleanKey = k => String(k || "").replace(/[^\w:-]/g, "").slice(0, 120);

export async function onRequestGet({ request, env, data }) {
  if (!env.DB || !data.user) return json({ error: "Please log in" }, 401);
  try {
    await doubtsTable(env.DB);
    const key = cleanKey(new URL(request.url).searchParams.get("key"));
    if (!key) return json({ doubts: [] });
    const r = await env.DB.prepare("SELECT id, text, answer, answered_by, created, answered FROM doubts WHERE user = ?1 AND key = ?2 ORDER BY created DESC LIMIT 50").bind(data.user.id, key).all();
    return json({ doubts: (r.results || []).map(d => ({ id: d.id, text: d.text, answer: d.answer || "", by: d.answered_by || "", created: d.created, answered: d.answered })) });
  } catch (e) { return json({ doubts: [] }); }
}

export async function onRequestPost({ request, env, data }) {
  if (!env.DB || !data.user) return json({ error: "Please log in to ask a doubt." }, 401);
  if (!sameOrigin(request)) return json({ error: "Bad request" }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "Bad request" }, 400); }
  const key = cleanKey(b.key), text = String(b.text || "").trim().slice(0, 1000);
  const subject = String(b.subject || "").replace(/[^\w-]/g, "").slice(0, 40), where = String(b.where || "").replace(/[<>]/g, "").trim().slice(0, 160);
  if (!/^(note|lesson):/.test(key) || text.length < 5) return json({ error: "Please write your doubt." }, 400);
  await doubtsTable(env.DB);
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM doubts WHERE user = ?1 AND created > ?2").bind(data.user.id, Date.now() - 864e5).first();
  if ((c.n || 0) >= 10) return json({ error: "You have asked 10 doubts today. Please ask more tomorrow." }, 429);
  await env.DB.prepare("INSERT INTO doubts (user, key, subject, where_text, text, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(data.user.id, key, subject, where, text, Date.now()).run();
  return json({ ok: true });
}
