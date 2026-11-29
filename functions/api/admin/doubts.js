// Admin → Doubts: students' questions and the answers.
// GET  /api/admin/doubts?status=open|all → { doubts: [...] }   (teachers: only their own subjects)
// POST /api/admin/doubts { id, answer }  → saves the answer; the student sees it under the same note or lesson
import { json, sameOrigin, publicAdmin } from "../../_lib/auth.js";
import { doubtsTable } from "../../_lib/doubts.js";

export async function onRequestGet({ request, env, data }) {
  const me = publicAdmin(env, data.admin);
  await doubtsTable(env.DB);
  const open = new URL(request.url).searchParams.get("status") === "open";
  const subs = me.role === "teacher" ? me.subjects : null;
  if (subs && !subs.length) return json({ doubts: [] });
  const where = [open ? "d.answer IS NULL" : "1 = 1", subs ? `d.subject IN (${subs.map((_, i) => "?" + (i + 1)).join(",")})` : "1 = 1"].join(" AND ");
  const r = await env.DB.prepare(`SELECT d.*, u.name AS uname FROM doubts d LEFT JOIN users u ON u.id = d.user WHERE ${where} ORDER BY (d.answer IS NULL) DESC, d.created DESC LIMIT 300`).bind(...(subs || [])).all();
  return json({ doubts: (r.results || []).map(d => ({ id: d.id, key: d.key, subject: d.subject, where: d.where_text, text: d.text, name: d.uname || "Student", created: d.created, answer: d.answer || "", by: d.answered_by || "", answered: d.answered })) });
}

export async function onRequestPost({ request, env, data }) {
  if (!sameOrigin(request)) return json({ error: "Bad request" }, 403);
  const me = publicAdmin(env, data.admin);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "Bad request" }, 400); }
  const answer = String(b.answer || "").trim().slice(0, 2000);
  if (!answer) return json({ error: "Write the answer first." }, 400);
  await doubtsTable(env.DB);
  const d = await env.DB.prepare("SELECT id, subject FROM doubts WHERE id = ?1").bind(Number(b.id) || 0).first();
  if (!d) return json({ error: "Doubt not found" }, 404);
  if (me.role === "teacher" && !me.subjects.includes(d.subject)) return json({ error: "You can only answer doubts of your own subject." }, 403);
  await env.DB.prepare("UPDATE doubts SET answer = ?2, answered_by = ?3, answered = ?4 WHERE id = ?1").bind(d.id, answer, me.name || "Teacher", Date.now()).run();
  return json({ ok: true });
}
