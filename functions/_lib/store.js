// SSCAspirants_Official – content kept on the server (the D1 database), not in GitHub.
//
// Every data file the admin page saves (data/*.js, data/slides/*.json, data/docs/*.html …) and every
// uploaded picture / PDF (assets/uploads/*) lives in the database. GitHub keeps only the website code.
//
//  • Small files: one row each (cfile).
//  • data/notes.js and data/tests.js: one row per note / test (citem), so a big library stays fast.
//    Pages can ask for less:  data/notes.js?lite=1  (no note text),  data/notes.js?id=<id>  (one note),
//    data/tests.js?lite=1  (no questions),  data/tests.js?id=<id>  (one test).
//  • Pictures and PDFs: one row each (cblob), up to 1.9 MB.
//  • History: every save is kept (chist) – Admin → History can bring back an older version.
//
// Until something is saved for the first time, the file from GitHub is used (nothing is lost when
// switching over). Starting content packs in data/seed/ are added once, automatically.

export const SPLIT = { "data/notes.js": "NOTES", "data/tests.js": "TESTS" };
const KEEP = 25;                // versions kept per file / note / test
export const MAX_BLOB = 1900000; // bytes

const isBlob = p => /^assets\/uploads\//.test(p);
export const isStored = p => /^data\/[\w./-]+$/.test(p) && !p.includes("..") || isBlob(p) && !p.includes("..");

let made = false;
export async function ensure(DB) {
  if (made) return;
  await DB.batch([
    DB.prepare("CREATE TABLE IF NOT EXISTS cfile (path TEXT PRIMARY KEY, body TEXT NOT NULL, split TEXT, at INTEGER NOT NULL, by TEXT)"),
    DB.prepare("CREATE TABLE IF NOT EXISTS citem (file TEXT NOT NULL, id TEXT NOT NULL, ord INTEGER NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL, by TEXT, PRIMARY KEY (file, id))"),
    DB.prepare("CREATE TABLE IF NOT EXISTS chist (id INTEGER PRIMARY KEY AUTOINCREMENT, path TEXT NOT NULL, item TEXT, body TEXT, at INTEGER NOT NULL, by TEXT, msg TEXT)"),
    DB.prepare("CREATE INDEX IF NOT EXISTS chist_path ON chist (path, item, id)"),
    DB.prepare("CREATE TABLE IF NOT EXISTS cblob (path TEXT PRIMARY KEY, type TEXT, data BLOB NOT NULL, at INTEGER NOT NULL, by TEXT)"),
    DB.prepare("CREATE TABLE IF NOT EXISTS cseed (pack TEXT PRIMARY KEY, at INTEGER NOT NULL)")
  ]);
  made = true;
}

// ---- data file text <-> value ----
export function parseData(text, name) {
  const mark = "window." + name + " = ", i = text.indexOf(mark);
  if (i < 0) throw new Error("shape");
  return { head: text.slice(0, i), value: JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, "")) };
}
const nameOf = text => (/window\.(\w+) = /.exec(text) || [])[1];
const build = (head, name, value) => (head || "") + "window." + name + " = " + JSON.stringify(value) + ";\n";

// ---- GitHub copy (the files deployed with the site) ----
async function staticText(env, origin, path) {
  try { if (!env.ASSETS) return null; const r = await env.ASSETS.fetch(new Request(new URL("/" + path, origin))); return r.ok ? await r.text() : null; }
  catch (e) { return null; }
}

// ---- read ----
// opts: { lite, id }  (only for data/notes.js and data/tests.js)
export async function getText(env, origin, path, opts = {}) {
  if (!env.DB) return staticText(env, origin, path);
  await ensure(env.DB); await seeds(env, origin);
  const row = await env.DB.prepare("SELECT body, split FROM cfile WHERE path = ?").bind(path).first();
  if (!row) return staticText(env, origin, path);
  if (!row.split) return row.body;
  let rs;
  if (opts.id) rs = await env.DB.prepare("SELECT id, body FROM citem WHERE file = ? AND id = ?").bind(path, opts.id).all();
  else rs = await env.DB.prepare("SELECT id, body FROM citem WHERE file = ? ORDER BY ord").bind(path).all();
  const out = {};
  for (const r of rs.results || []) { let v; try { v = JSON.parse(r.body); } catch (e) { continue; } out[r.id] = opts.lite ? lite(row.split, v) : v; }
  return build(row.body, row.split, out);
}
export function lite(name, v) {
  if (!v || typeof v !== "object") return v;
  if (name === "TESTS") return Array.isArray(v.questions) ? { ...v, questions: v.questions.map(q => q && q.section ? { section: q.section } : {}) } : v;
  if (name === "NOTES") { const o = { ...v };
    if (o.html) o.html = "1"; if (o.htmlHi) o.htmlHi = "1";
    if (Array.isArray(o.phases)) o.phases = o.phases.map(p => ({ h: p && p.h, items: [] }));
    for (const k of ["table", "tableHead", "tricks"]) if (Array.isArray(o[k])) o[k] = [];
    return o; }
  return v;
}
// Speed: what students' pages read is kept in memory for a few seconds, so most page loads skip the database.
// Admins (asid cookie) always read fresh; any save on this server clears the memory at once.
const MEM = new Map(), MEM_MS = 20000;
let WRITES = 0;
export const forgetMem = () => { MEM.clear(); WRITES++; };
export const writes = () => WRITES; // goes up on every save (other caches use it to refresh)
// Response for the middleware (null = not stored, use the normal file)
export async function serve(env, url, o = {}) {
  const path = url.pathname.slice(1);
  if (!env.DB || !isStored(path)) return null;
  await ensure(env.DB);
  if (isBlob(path)) {
    const b = await env.DB.prepare("SELECT type, data FROM cblob WHERE path = ?").bind(path).first();
    if (!b) return null;
    return new Response(b.data instanceof ArrayBuffer ? b.data : new Uint8Array(b.data), { headers: { "Content-Type": b.type || typeOf(path), "Cache-Control": "public, max-age=86400" } });
  }
  const opts = SPLIT[path] ? { lite: url.searchParams.has("lite"), id: url.searchParams.get("id") || "" } : {};
  const key = path + "|" + (opts.lite ? 1 : 0) + "|" + (opts.id || ""), hit = o.cache && MEM.get(key);
  let text;
  if (hit && hit.t > Date.now()) text = hit.text;
  else { text = await getText(env, url.origin, path, opts); if (o.cache && text != null) { if (MEM.size > 300) MEM.clear(); MEM.set(key, { text, t: Date.now() + MEM_MS }); } }
  if (text == null) return new Response("Not found", { status: 404 });
  return new Response(text, { headers: { "Content-Type": typeOf(path), "Cache-Control": "private, no-cache" } });
}
export const typeOf = p => ({ js: "application/javascript; charset=utf-8", json: "application/json; charset=utf-8", html: "text/html; charset=utf-8", css: "text/css", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml", pdf: "application/pdf", mp3: "audio/mpeg", txt: "text/plain; charset=utf-8" }[(/\.(\w+)$/.exec(p) || [])[1]] || "application/octet-stream");

// a Response like env.ASSETS.fetch gives (for server code that reads data files)
export async function fetchData(env, origin, path) {
  const text = await getText(env, origin, path.replace(/^\//, ""));
  return text == null ? new Response("Not found", { status: 404 }) : new Response(text);
}

// ---- write ----
async function moveSplitIn(env, origin, path, by) {
  // first save of notes/tests: copy what the website has now into the database
  const name = SPLIT[path], have = await env.DB.prepare("SELECT 1 FROM cfile WHERE path = ?").bind(path).first();
  if (have) return;
  const t = await staticText(env, origin, path); let head = "", value = {};
  if (t) { try { ({ head, value } = parseData(t, name)); } catch (e) {} }
  await putSplit(env, path, head, value, "move to server", "Moved to the server", false, true);
}
async function putSplit(env, path, head, value, by, msg, only, quiet) { MEM.clear(); WRITES++;
  const DB = env.DB, name = SPLIT[path], now = Date.now(), ids = Object.keys(value || {});
  const old = new Map(((await DB.prepare("SELECT id, ord, body FROM citem WHERE file = ?").bind(path).all()).results || []).map(r => [r.id, r]));
  const st = [DB.prepare("INSERT INTO cfile (path, body, split, at, by) VALUES (?, ?, ?, ?, ?) ON CONFLICT(path) DO UPDATE SET body = excluded.body, split = excluded.split, at = excluded.at, by = excluded.by").bind(path, head || "", name, now, by)];
  const changed = [];
  ids.forEach((id, ord) => {
    const body = JSON.stringify(value[id]), o = old.get(id);
    if (o && o.body === body) { if (o.ord !== ord) st.push(DB.prepare("UPDATE citem SET ord = ? WHERE file = ? AND id = ?").bind(ord, path, id)); return; }
    st.push(DB.prepare("INSERT INTO citem (file, id, ord, body, at, by) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(file, id) DO UPDATE SET ord = excluded.ord, body = excluded.body, at = excluded.at, by = excluded.by").bind(path, id, ord, body, now, by));
    changed.push([id, body]);
  });
  if (!only) for (const id of old.keys()) if (!(id in (value || {}))) { st.push(DB.prepare("DELETE FROM citem WHERE file = ? AND id = ?").bind(path, id)); changed.push([id, null]); }
  if (!quiet) for (const [id, body] of changed) {
    const v = body ? JSON.parse(body) : null, t = v && (v.title || v.name) ? " – " + String(v.title || v.name).slice(0, 60) : "";
    st.push(DB.prepare("INSERT INTO chist (path, item, body, at, by, msg) VALUES (?, ?, ?, ?, ?, ?)").bind(path, id, body, now, by, (msg || "Admin: update " + path) + (body ? t : " – removed " + id)));
  }
  for (let i = 0; i < st.length; i += 50) await DB.batch(st.slice(i, i + 50));
  if (!quiet) for (const [id] of changed) await prune(DB, path, id);
  return changed.length;
}
async function prune(DB, path, item) {
  await DB.prepare("DELETE FROM chist WHERE path = ? AND item IS ? AND id NOT IN (SELECT id FROM chist WHERE path = ? AND item IS ? ORDER BY id DESC LIMIT " + KEEP + ")").bind(path, item, path, item).run();
}
// whole file text (what the admin page sends)
export async function putText(env, origin, path, text, by, msg) { MEM.clear(); WRITES++;
  await ensure(env.DB);
  if (SPLIT[path]) {
    await moveSplitIn(env, origin, path, by);
    const { head, value } = parseData(text, SPLIT[path]);
    return putSplit(env, path, head, value, by, msg);
  }
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO cfile (path, body, split, at, by) VALUES (?, ?, NULL, ?, ?) ON CONFLICT(path) DO UPDATE SET body = excluded.body, split = NULL, at = excluded.at, by = excluded.by").bind(path, text, now, by),
    env.DB.prepare("INSERT INTO chist (path, item, body, at, by, msg) VALUES (?, NULL, ?, ?, ?, ?)").bind(path, text, now, by, msg || "Admin: update " + path)
  ]);
  await prune(env.DB, path, null);
}
// only the notes/tests that changed: { items: { id: value | null }, order: [ids] }
export async function patchSplit(env, origin, path, patch, by, msg) {
  await ensure(env.DB); await moveSplitIn(env, origin, path, by);
  const cur = parseData(await getText(env, origin, path), SPLIT[path]);
  const next = applyPatch(cur.value, patch);
  return { before: cur, after: next, save: () => putSplit(env, path, cur.head, next, by, msg) };
}
export function applyPatch(value, patch) {
  const out = {}, items = patch.items || {}, order = Array.isArray(patch.order) ? patch.order : null;
  const ids = order ? order.filter(id => id in value || (id in items && items[id])) : Object.keys(value);
  for (const id of Object.keys(items)) if (items[id] && !ids.includes(id)) ids.push(id);
  for (const id of ids) { const v = id in items ? items[id] : value[id]; if (v) out[id] = v; }
  return out;
}
export async function remove(env, path, by) { MEM.clear(); WRITES++;
  await ensure(env.DB);
  if (isBlob(path)) return env.DB.prepare("DELETE FROM cblob WHERE path = ?").bind(path).run();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM cfile WHERE path = ?").bind(path),
    env.DB.prepare("DELETE FROM citem WHERE file = ?").bind(path),
    env.DB.prepare("INSERT INTO chist (path, item, body, at, by, msg) VALUES (?, NULL, NULL, ?, ?, ?)").bind(path, Date.now(), by, "Admin: removed " + path)
  ]);
}
export async function putBlob(env, path, bytes, by) {
  await ensure(env.DB);
  await env.DB.prepare("INSERT INTO cblob (path, type, data, at, by) VALUES (?, ?, ?, ?, ?) ON CONFLICT(path) DO UPDATE SET type = excluded.type, data = excluded.data, at = excluded.at, by = excluded.by").bind(path, typeOf(path), bytes, Date.now(), by).run();
}
export async function has(env, path) {
  await ensure(env.DB);
  if (isBlob(path)) return !!(await env.DB.prepare("SELECT 1 FROM cblob WHERE path = ?").bind(path).first());
  return !!(await env.DB.prepare("SELECT 1 FROM cfile WHERE path = ?").bind(path).first());
}
export async function list(env, dir) {
  await ensure(env.DB); const pre = dir.replace(/\/?$/, "/");
  const a = (await env.DB.prepare("SELECT path FROM cfile WHERE path LIKE ? UNION SELECT path FROM cblob WHERE path LIKE ?").bind(pre + "%", pre + "%").all()).results || [];
  return a.map(r => r.path).filter(p => !p.slice(pre.length).includes("/"));
}

// ---- history ----
export async function history(env, path, n = 20) {
  await ensure(env.DB);
  const q = path ? env.DB.prepare("SELECT id, path, item, at, by, msg FROM chist WHERE path = ? ORDER BY id DESC LIMIT ?").bind(path, n)
    : env.DB.prepare("SELECT id, path, item, at, by, msg FROM chist ORDER BY id DESC LIMIT ?").bind(n);
  return (await q.all()).results || [];
}
// the file as it was at history entry h (for notes/tests: today's file with that one note/test as it was then)
export async function versionText(env, origin, path, h) {
  await ensure(env.DB);
  const row = await env.DB.prepare("SELECT path, item, body FROM chist WHERE id = ?").bind(h).first();
  if (!row || row.path !== path) return null;
  if (!SPLIT[path]) return row.body;
  const cur = parseData(await getText(env, origin, path), SPLIT[path]), v = { ...cur.value };
  if (row.body == null) delete v[row.item]; else v[row.item] = JSON.parse(row.body);
  return build(cur.head, SPLIT[path], v);
}

// ---- starting content packs (data/seed/index.json → ["pack-name", …]; data/seed/<pack>.json) ----
// A pack: { "notes": { id: note, … }, "tests": { id: test, … }, "chapters": { subjectId: { groups:[…], chapters:[…] } } }
// Each pack is added once. Notes/tests/chapters that already exist are left as they are.
let seedAt = 0;
export async function seeds(env, origin) {
  if (Date.now() - seedAt < 60000) return; seedAt = Date.now();
  try {
    const idx = await staticText(env, origin, "data/seed/index.json"); if (!idx) return;
    const packs = JSON.parse(idx); if (!Array.isArray(packs) || !packs.length) return;
    const done = new Set(((await env.DB.prepare("SELECT pack FROM cseed").all()).results || []).map(r => r.pack));
    for (const pack of packs) {
      if (done.has(pack) || !/^[\w-]+$/.test(pack)) continue;
      const t = await staticText(env, origin, "data/seed/" + pack + ".json"); if (!t) continue;
      // claim it first so two visitors don't add it twice
      const claim = await env.DB.prepare("INSERT OR IGNORE INTO cseed (pack, at) VALUES (?, ?)").bind(pack, Date.now()).run();
      if (!claim.meta || !claim.meta.changes) continue;
      await addPack(env, origin, JSON.parse(t), "seed " + pack);
    }
  } catch (e) { /* try again in a minute */ seedAt = 0; }
}
async function addPack(env, origin, P, by) {
  for (const [key, path] of [["notes", "data/notes.js"], ["tests", "data/tests.js"]]) {
    if (!P[key]) continue;
    await moveSplitIn(env, origin, path, by);
    const have = new Set(((await env.DB.prepare("SELECT id FROM citem WHERE file = ?").bind(path).all()).results || []).map(r => r.id));
    const add = {}; for (const id in P[key]) if (!have.has(id)) add[id] = P[key][id];
    const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM citem WHERE file = ?").bind(path).first()).n || 0;
    const st = Object.keys(add).flatMap((id, i) => [env.DB.prepare("INSERT OR IGNORE INTO citem (file, id, ord, body, at, by) VALUES (?, ?, ?, ?, ?, ?)").bind(path, id, n + i, JSON.stringify(add[id]), Date.now(), by),
      env.DB.prepare("INSERT INTO chist (path, item, body, at, by, msg) VALUES (?, ?, ?, ?, ?, ?)").bind(path, id, JSON.stringify(add[id]), Date.now(), "Starting content", "Starting content added – " + String(add[id].title || id).slice(0, 60))]);
    for (let i = 0; i < st.length; i += 50) await env.DB.batch(st.slice(i, i + 50));
  }
  // list files (jobs, what's new …): { "lists": { "data/jobs.js": { "name": "JOBS", "add": [ {id …} ], "removeSamples": true } } }
  for (const path in P.lists || {}) {
    const L = P.lists[path]; if (!/^data\/[\w-]+\.js$/.test(path) || !/^[A-Z_]+$/.test(L.name || "")) continue;
    const text = await getTextRaw(env, origin, path); let head = "", value = [];
    if (text) { try { ({ head, value } = parseData(text, L.name)); } catch (e) { continue; } }
    // "root": the list sits inside an object file, e.g. { "root": "list" } for data/series.js (SERIES.list)
    const whole = value; if (L.root) { if (!value || typeof value !== "object") value = {}; value = Array.isArray(value[L.root]) ? value[L.root] : []; }
    if (!Array.isArray(value)) continue;
    if (L.removeSamples) value = value.filter(x => !(x && /^sample-/.test(x.id || "") && /^Sample:/.test(x.title || "")));
    // "fix": replace items with the same id (used to correct an earlier pack), only if the owner has not changed them since
    for (const f of L.fix || []) { const i = value.findIndex(x => x && x.id === f.id); if (i >= 0 && (!f.was || JSON.stringify(value[i].dates) === JSON.stringify(f.was))) value[i] = f.item; }
    const have = new Set(value.map(x => x && x.id));
    // "uniqueBy": skip an item when one with the same value of that field is there already (e.g. one series per exam)
    const taken = L.uniqueBy ? new Set(value.map(x => x && x[L.uniqueBy])) : null;
    const add = (L.add || []).filter(x => x && x.id && !have.has(x.id) && !(taken && taken.has(x[L.uniqueBy])));
    // "append": new items go at the end (e.g. new exams after the existing ones); otherwise newest first
    const list = L.root || L.append ? [...value, ...add] : [...add, ...value];
    if ((L.root || L.append) && !add.length) continue;
    const out = L.root ? { ...(whole && typeof whole === "object" ? whole : {}), [L.root]: list } : list;
    await putText(env, origin, path, build(head, L.name, out), by, "Starting content: " + by);
  }
  // whole files that the owner has not edited on the server yet: { "files": { "data/calendar.js": { "name": "CALENDAR", "value": {…} } } }
  for (const path in P.files || {}) {
    const F = P.files[path]; if (!/^data\/[\w-]+\.js$/.test(path) || !/^[A-Z_]+$/.test(F.name || "") || F.value == null) continue;
    if (await env.DB.prepare("SELECT 1 FROM cfile WHERE path = ?").bind(path).first()) continue; // edited in Admin – keep the owner's version
    const text = await staticText(env, origin, path); let head = "";
    if (text) { try { head = parseData(text, F.name).head; } catch (e) {} }
    await putText(env, origin, path, build(head, F.name, F.value), by, "Starting content: " + by);
  }
  // correct rows inside an object file (e.g. calendar rows), only where the owner has not changed them:
  // { "rowfix": { "data/calendar.js": { "name": "CALENDAR", "root": "rows", "fix": [ { "match": {exam, stage}, "was": {when}, "set": {…} } ] } } }
  for (const path in P.rowfix || {}) {
    const R = P.rowfix[path]; if (!/^data\/[\w-]+\.js$/.test(path) || !/^[A-Z_]+$/.test(R.name || "")) continue;
    const text = await getTextRaw(env, origin, path); if (!text) continue;
    let head, value; try { ({ head, value } = parseData(text, R.name)); } catch (e) { continue; }
    const rows = R.root ? value && value[R.root] : value; if (!Array.isArray(rows)) continue;
    let changed = false;
    // "top": set fields on the whole object once (e.g. { "openPaid": true } in data/series.js)
    if (R.top && value && typeof value === "object" && !Array.isArray(value)) for (const k in R.top) if (value[k] !== R.top[k]) { value[k] = R.top[k]; changed = true; }
    for (const f of R.fix || []) {
      const i = rows.findIndex(x => x && Object.entries(f.match || {}).every(([k, v]) => x[k] === v || (v === null && x[k] == null))); if (i < 0) continue;
      if (Object.entries(f.was || {}).every(([k, v]) => rows[i][k] === v)) { rows[i] = { ...rows[i], ...f.set }; changed = true; }
    }
    if (changed) await putText(env, origin, path, build(head, R.name, value), by, "Correction: " + by);
  }
  if (P.chapters) {
    const path = "data/subjects.js", text = await getTextRaw(env, origin, path); if (!text) return;
    const { head, value } = parseData(text, "SUBJECTS");
    for (const sid in P.chapters) {
      const add = P.chapters[sid]; let s = value.find(x => x.id === sid);
      if (!s) { if (!add.subject) continue; s = { ...add.subject, chapters: [] }; value.push(s); }
      if (add.groups) { s.groups = s.groups || []; for (const g of add.groups) if (!s.groups.some(x => x.id === g.id)) s.groups.push(g); }
      s.chapters = s.chapters || [];
      for (const c of add.chapters || []) { const o = s.chapters.find(x => x.id === c.id); if (!o) s.chapters.push(c); else if (!o.ready && c.ready) { o.ready = true; if (c.group && !o.group) o.group = c.group; } }
    }
    await putText(env, origin, path, build(head, "SUBJECTS", value), by, "Starting content: " + by);
  }
}
async function getTextRaw(env, origin, path) {
  const row = await env.DB.prepare("SELECT body FROM cfile WHERE path = ?").bind(path).first();
  return row ? row.body : staticText(env, origin, path);
}
