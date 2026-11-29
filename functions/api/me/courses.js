// Courses the logged-in student has joined.
// GET  /api/me/courses            → { courses: ["course-id", …] }
// POST /api/me/courses { course } → joins a FREE course (price 0 in data/courses.js) and returns the new list.
// Paid courses are added only after a payment is checked (Razorpay step, coming later).
import { json, sameOrigin } from "../../_lib/auth.js";
import { readData } from "../../_lib/data.js";
import { enrolTable, myCourses } from "../../_lib/enrol.js";

export async function onRequestGet({ env, data }) {
  if (!env.DB || !data.user) return json({ error: "Please log in" }, 401);
  try { return json({ courses: await myCourses(env.DB, data.user.id) }); } catch (e) { return json({ courses: [] }); }
}

export async function onRequestPost({ request, env, data }) {
  if (!env.DB || !data.user) return json({ error: "Please log in" }, 401);
  if (!sameOrigin(request)) return json({ error: "Bad request" }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "Bad request" }, 400); }
  const id = String(b.course || "").replace(/[^\w-]/g, "").slice(0, 80);
  const c = (await readData(env, request, "courses.js", "COURSES", [])).find(x => x && x.id === id && !x.hide);
  if (!c) return json({ error: "Course not found" }, 404);
  if (+c.price > 0) return json({ error: "This is a paid course. Payment is coming soon." }, 402);
  await enrolTable(env.DB);
  await env.DB.prepare("INSERT OR IGNORE INTO enrol (user, course, how, created) VALUES (?1, ?2, 'free', ?3)").bind(data.user.id, id, Date.now()).run();
  return json({ ok: true, courses: await myCourses(env.DB, data.user.id) });
}
