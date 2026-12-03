// Admin saves. Content (data files, pictures, PDFs) is kept on the server – the D1 database
// (see _lib/store.js). The admin page still talks the same "contents" language as before, so all
// editors keep working. Only website code (pages, scripts) still goes to GitHub, using the secret
// GITHUB_TOKEN kept in Cloudflare settings.
// (The middleware already checked that the person asking is an admin.)
import { json, sameOrigin, publicAdmin } from "../../_lib/auth.js";
import { checkTeacherRequest } from "../../_lib/teacher-guard.js";
import * as S from "../../_lib/store.js";

const b64ToBytes = b64 => { const s = atob(String(b64 || "").replace(/\s/g, "")), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const bytesToText = u => new TextDecoder().decode(u);
const shaOf = async text => { const h = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text)); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join(""); };

export async function onRequest({ request, env, params, data }) {
  if (!["GET", "PUT", "DELETE"].includes(request.method)) return json({ message: "Not allowed" }, 405);
  if (request.method !== "GET" && !sameOrigin(request)) return json({ message: "Bad request" }, 403);
  let parts = [].concat(params.path || []);
  if (parts[0] === "repo" && parts.length === 1) parts = []; // the repository itself
  if (request.method === "DELETE" && parts[0] !== "contents") return json({ message: "Not allowed" }, 403);
  const history = parts[0] === "commits" && parts.length <= 2 && request.method === "GET";
  const me = data && data.admin ? publicAdmin(env, data.admin) : null;
  if (history && me && me.role === "teacher") return json({ message: "Only the owner and admins can see the history." }, 403);
  if (parts.length && ((parts[0] !== "contents" && !history) || parts.some(p => p === ".." || p === ""))) return json({ message: "Not allowed" }, 403);

  const src = new URL(request.url), origin = src.origin, filePath = parts.slice(1).join("/");
  const who = me ? (me.name || me.email || "admin") : "admin";
  let bodyText;
  if (request.method !== "GET") bodyText = await request.text();

  // ---------- content on the server ----------
  if (env.DB && parts[0] === "contents" && S.isStored(filePath)) {
    // teacher lock: a teacher may only change their own subjects (rules in _lib/teacher-guard.js)
    const readCurrent = p => S.getText(env, origin, p);
    if (request.method === "GET") {
      const ref = src.searchParams.get("ref") || "", raw = /raw/.test(request.headers.get("Accept") || "");
      if (/^h\d+$/.test(ref)) { const t = await S.versionText(env, origin, filePath, +ref.slice(1)); return t == null ? json({ message: "Not Found" }, 404) : new Response(t, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } }); }
      if (!/\.\w+$/.test(filePath)) { // a folder
        return json((await S.list(env, filePath)).map(p => ({ name: p.split("/").pop(), path: p, type: "file", sha: "d1" })));
      }
      if (/^assets\/uploads\//.test(filePath)) {
        const r = await S.serve(env, new URL("/" + filePath, origin));
        if (r) return raw ? new Response(r.body, { headers: { "Content-Type": r.headers.get("Content-Type"), "Cache-Control": "no-store" } }) : json({ name: filePath.split("/").pop(), path: filePath, sha: "d1-" + filePath.length, size: 0 });
        return toGitHub(env, request, parts, src, bodyText); // older pictures still in GitHub
      }
      const t = await S.getText(env, origin, filePath);
      if (t == null) return json({ message: "Not Found" }, 404);
      if (raw) return new Response(t, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      return json({ name: filePath.split("/").pop(), path: filePath, sha: await shaOf(t), size: t.length });
    }
    let body = {}; try { body = JSON.parse(bodyText || "{}"); } catch (e) { return json({ message: "Bad request" }, 400); }
    if (request.method === "DELETE") {
      if (me && me.role === "teacher") { const stop = await checkTeacherRequest({ admin: me, method: "DELETE", path: filePath, bodyText, readCurrent }); if (stop) return json({ message: stop.error, error: stop.error }, stop.status); }
      await S.remove(env, filePath, who); return json({ commit: { message: body.message || "" } });
    }
    // PUT
    if (/^assets\/uploads\//.test(filePath)) {
      const bytes = b64ToBytes(body.content);
      if (me && me.role === "teacher") { const stop = await checkTeacherRequest({ admin: me, method: "PUT", path: filePath, bodyText, readCurrent }); if (stop) return json({ message: stop.error, error: stop.error }, stop.status); }
      if (bytes.length > S.MAX_BLOB) return json({ message: `This file is ${(bytes.length / 1e6).toFixed(1)} MB. The server keeps files up to 1.9 MB – please make it smaller (compress the picture or PDF) and upload again.` }, 413);
      await S.putBlob(env, filePath, bytes, who);
      return json({ content: { path: filePath, sha: "d1-" + Date.now() } });
    }
    // only the notes / tests that changed (sent by the admin page)
    if (body.patch && S.SPLIT[filePath]) {
      const p = await S.patchSplit(env, origin, filePath, body.patch, who, body.message);
      if (me && me.role === "teacher") {
        const nameN = S.SPLIT[filePath], text = (p.before.head || "") + "window." + nameN + " = " + JSON.stringify(p.after) + ";\n";
        const stop = await checkTeacherRequest({ admin: me, method: "PUT", path: filePath, bodyText: JSON.stringify({ content: btoa(unescape(encodeURIComponent(text))) }), readCurrent });
        if (stop) return json({ message: stop.error, error: stop.error }, stop.status);
      }
      await p.save(); return json({ content: { path: filePath, sha: "d1-" + Date.now() } });
    }
    const text = bytesToText(b64ToBytes(body.content));
    if (me && me.role === "teacher") { const stop = await checkTeacherRequest({ admin: me, method: "PUT", path: filePath, bodyText, readCurrent }); if (stop) return json({ message: stop.error, error: stop.error }, stop.status); }
    if (/^data\/[\w-]+\.js$/.test(filePath) && !/window\.\w+ = /.test(text)) return json({ message: "That doesn't look like a data file." }, 400);
    try { await S.putText(env, origin, filePath, text, who, body.message); }
    catch (e) { return json({ message: "Could not save: " + (e.message === "shape" ? "the file is not in the right format" : e.message) }, 400); }
    return json({ content: { path: filePath, sha: await shaOf(text) } });
  }

  // ---------- history of content saves ----------
  if (history && env.DB) {
    const path = src.searchParams.get("path") || "", n = Math.min(50, +src.searchParams.get("per_page") || 20);
    if (!path || S.isStored(path)) {
      const rows = await S.history(env, path, n);
      if (rows.length || !path) return json(rows.map(r => ({ sha: "h" + r.id, commit: { message: r.msg || "Admin: update " + r.path, author: { name: r.by || "", date: new Date(r.at).toISOString() } } })));
    }
  }
  return toGitHub(env, request, parts, src, bodyText, me);
}

// website code (pages, scripts) – still in GitHub
async function toGitHub(env, request, parts, src, bodyText, me) {
  if (!env.GITHUB_TOKEN) return json({ message: "Add the GITHUB_TOKEN secret in Cloudflare (manual Part 9)." }, 503);
  const owner = env.GITHUB_OWNER || "yatharth-tyagi", repo = env.GITHUB_REPO || "ssc-aspirants-site";
  const gh = { Authorization: "Bearer " + env.GITHUB_TOKEN, "User-Agent": "ssc-aspirants-admin", "X-GitHub-Api-Version": "2022-11-28" };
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
    headers: { ...gh, Accept: request.headers.get("Accept") || "application/vnd.github+json", ...(request.method !== "GET" ? { "Content-Type": "application/json" } : {}) },
    body: request.method !== "GET" ? bodyText : undefined
  });
  return new Response(r.body, { status: r.status, headers: { "Content-Type": r.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" } });
}
