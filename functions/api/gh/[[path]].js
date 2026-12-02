// Admin: passes the admin page's saves on to GitHub, using the secret GITHUB_TOKEN kept in
// Cloudflare settings. The key never reaches anyone's browser.
// (The middleware already checked that the person asking is an admin.)
import { json, sameOrigin, publicAdmin } from "../../_lib/auth.js";
import { checkTeacherRequest } from "../../_lib/teacher-guard.js";

export async function onRequest({ request, env, params, data }) {
  if (!env.GITHUB_TOKEN) return json({ message: "Add the GITHUB_TOKEN secret in Cloudflare (manual Part 9)." }, 503);
  if (!["GET", "PUT", "DELETE"].includes(request.method)) return json({ message: "Not allowed" }, 405);
  if (request.method !== "GET" && !sameOrigin(request)) return json({ message: "Bad request" }, 403);
  let parts = [].concat(params.path || []);
  if (parts[0] === "repo" && parts.length === 1) parts = []; // the repository itself
  if (request.method === "DELETE" && parts[0] !== "contents") return json({ message: "Not allowed" }, 403);
  // history (Admin → History / Dashboard): reading the list of saves is allowed for the owner and admins
  const history = parts[0] === "commits" && parts.length <= 2 && request.method === "GET";
  if (history && data && data.admin && publicAdmin(env, data.admin).role === "teacher") return json({ message: "Only the owner and admins can see the history." }, 403);
  if (parts.length && ((parts[0] !== "contents" && !history) || parts.some(p => p === ".." || p === ""))) return json({ message: "Not allowed" }, 403);

  const owner = env.GITHUB_OWNER || "yatharth-tyagi", repo = env.GITHUB_REPO || "ssc-aspirants-site";
  const gh = { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "ssc-aspirants-admin", "X-GitHub-Api-Version": "2022-11-28" };
  const src = new URL(request.url);

  // Teacher lock: a teacher may only change their own subjects (rules in _lib/teacher-guard.js).
  const me = data && data.admin ? publicAdmin(env, data.admin) : null;
  let bodyText;
  if (request.method !== "GET") bodyText = await request.text();
  if (me && me.role === "teacher" && request.method !== "GET") {
    const filePath = parts.slice(1).join("/");
    const readCurrent = async p => {
      const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${p.split("/").map(encodeURIComponent).join("/")}`, { headers: { ...gh, Accept: "application/vnd.github.raw" } });
      return r.ok ? await r.text() : null;
    };
    const stop = await checkTeacherRequest({ admin: me, method: request.method, path: filePath, bodyText, readCurrent });
    if (stop) return json({ message: stop.error, error: stop.error }, stop.status);
  }
  const target = `https://api.github.com/repos/${owner}/${repo}${parts.length ? "/" + parts.map(encodeURIComponent).join("/") : ""}${src.search}`;
  const r = await fetch(target, {
    method: request.method,
    headers: {
      ...gh,
      Accept: request.headers.get("Accept") || "application/vnd.github+json",
      ...(request.method !== "GET" ? { "Content-Type": "application/json" } : {})
    },
    body: request.method !== "GET" ? bodyText : undefined
  });
  return new Response(r.body, { status: r.status, headers: { "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" } });
}
