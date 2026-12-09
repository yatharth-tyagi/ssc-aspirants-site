// SSCAspirants_Official – teacher lock (server side).
//
// WHAT A TEACHER CAN DO
//   - Read website data (same as any admin).
//   - Change notes ONLY for the subjects the owner gave them:
//       data/notes.js, data/subjects.js  -> only their own subjects may change
//       data/slides/<id>.json            -> only slides of their own subjects
//       data/slides/index.json           -> only entries of their own subjects
//       assets/uploads/...               -> add pictures (no deleting)
//       data/docs/<chapter>.html         -> Doc drafts, only for their own subject's chapters
//       data/instructions.js             -> only if the owner ticked "Can edit test instructions" (canInstr)
//       data/site.js                     -> only if the owner ticked "Can edit website pages" (canSite):
//                                           ✎ Edit page – headings, tabs, sub-tabs, sections and texts on any page
//       data/tests.js                    -> only subject-wise / chapter tests whose subject is theirs
//       data/courses.js                  -> only chapters of their own subjects (course details stay as the owner set them)
//       assets/uploads/*.pdf             -> lesson PDFs (same rule as pictures)
//       data/series.js                   -> only test series whose subject is theirs; they can't make a
//                                           series Paid (they ask: approval "paid"), only add their own tests/notes
//   - Nothing else: no tests, website settings, team, students or reports.
//
// Used by api/gh/[[path]].js (the GitHub proxy) before every save a teacher makes.
// Teachers = admins with role "teacher" (set by the owner on the Admin team page).

const ok = null;
const no = (error, status = 403) => ({ status, error });

// stable JSON so that the same data always gives the same text
const canon = v => Array.isArray(v) ? "[" + v.map(canon).join(",") + "]"
  : v && typeof v === "object" ? "{" + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}"
  : JSON.stringify(v === undefined ? null : v);
const same = (a, b) => canon(a) === canon(b);

const b64ToText = b64 => new TextDecoder().decode(Uint8Array.from(atob(String(b64 || "").replace(/\s/g, "")), c => c.charCodeAt(0)));

// data files look like:  // comment\nwindow.NAME = {...};   (saved as JSON by the admin page)
function parseData(text) {
  if (text == null) return { ok: true, value: undefined };
  const i = text.indexOf("="), j = text.lastIndexOf(";");
  if (i < 0) return { ok: false };
  try { return { ok: true, value: JSON.parse(text.slice(i + 1, j > i ? j : undefined)) }; } catch (e) { return { ok: false }; }
}

function checkNotes(oldN, newN, mine) {
  oldN = oldN || {}; newN = newN || {};
  if (typeof newN !== "object" || Array.isArray(newN)) return no("Notes file is not in the right format.", 400);
  for (const id of new Set([...Object.keys(oldN), ...Object.keys(newN)])) {
    const o = oldN[id], n = newN[id];
    if (same(o, n)) continue;
    if (o && !n) return no("Teachers can't delete chapter notes. Ask the owner.");
    if (o && !mine.has(o.subject)) return no("You can only change notes of your own subject.");
    if (n && !mine.has(n.subject)) return no("You can only add notes to your own subject.");
  }
  return ok;
}

// tests: same rule as notes – only tests whose subject is theirs (subject-wise / chapter tests)
function checkTests(oldT, newT, mine) {
  oldT = oldT || {}; newT = newT || {};
  if (typeof newT !== "object" || Array.isArray(newT)) return no("Tests file is not in the right format.", 400);
  for (const id of new Set([...Object.keys(oldT), ...Object.keys(newT)])) {
    const o = oldT[id], n = newT[id];
    if (same(o, n)) continue;
    if (o && !mine.has(o.subject)) return no("You can only change tests of your own subject.");
    if (n && (!mine.has(n.subject) || !/^(Subject-wise test|Chapter test)$/.test(n.type))) return no("Teachers can only make subject-wise or chapter tests of their own subject.");
  }
  return ok;
}

// courses: course details stay as the owner set them; only chapters of their own subjects may change
function checkCourses(oldC, newC, mine) {
  oldC = oldC || []; newC = newC || [];
  if (!Array.isArray(newC)) return no("Courses file is not in the right format.", 400);
  if (!same(oldC.map(c => c.id), newC.map(c => c.id))) return no("Teachers can't add or remove courses.");
  for (let k = 0; k < oldC.length; k++) {
    const { chapters: oc = [], ...orest } = oldC[k], { chapters: nc = [], ...nrest } = newC[k];
    if (!same(orest, nrest)) return no("Course details (name, price, subjects) are set by the owner.");
    const others = list => list.filter(ch => !mine.has(ch.subject)).map(canon);
    if (!same(others(oc), others(nc))) return no("You can only change chapters of your own subject.");
  }
  return ok;
}

function checkSubjects(oldS, newS, mine) {
  oldS = oldS || []; newS = newS || [];
  if (!Array.isArray(newS)) return no("Subjects file is not in the right format.", 400);
  if (!same(oldS.map(s => s.id), newS.map(s => s.id))) return no("Teachers can't add, remove or reorder subjects.");
  for (let k = 0; k < oldS.length; k++) {
    const o = oldS[k], n = newS[k];
    if (same(o, n)) continue;
    if (!mine.has(o.id)) return no("You can only change chapters of your own subject.");
    const { chapters: oc = [], ...orest } = o, { chapters: nc = [], ...nrest } = n;
    if (!same(orest, nrest)) return no("Teachers can't rename subjects.");
    const kept = new Set(nc.map(c => c.id));
    if (oc.some(c => !kept.has(c.id))) return no("Teachers can't delete chapters. Ask the owner.");
  }
  return ok;
}

// test series: teachers own series with subject = one of theirs. Paid needs the owner's approval.
const TEACHER_ITEM = new Set(["series", "free", "trial", "soon", "hidden"]);
function checkSeries(oldS, newS, mine, tests, notes) {
  oldS = oldS || { list: [] }; newS = newS || {};
  if (!newS || !Array.isArray(newS.list)) return no("Test series file is not in the right format.", 400);
  const ol = Array.isArray(oldS.list) ? oldS.list : [];
  if (!!oldS.openPaid !== !!newS.openPaid) return no("Only the owner can open paid items.");
  const others = l => l.filter(x => !mine.has(x && x.subject)).map(canon);
  if (!same(others(ol), others(newS.list))) return no("You can only change test series of your own subject.");
  const byId = new Map(ol.map(x => [x.id, x]));
  for (const n of newS.list) {
    if (!mine.has(n.subject)) continue;
    const o = byId.get(n.id);
    if (o && !mine.has(o.subject)) return no("This test series belongs to another subject.");
    if (o && same(o, n)) continue;
    if (n.status === "paid" && !(o && o.status === "paid" && o.price === n.price && o.mrp === n.mrp)) return no("Paid series need the owner's approval. Save it as \"Paid (needs approval)\".");
    for (const it of n.items || []) {
      const was = o && (o.items || []).find(x => x.kind === it.kind && x.ref === it.ref && x.status === it.status);
      if (!was && !TEACHER_ITEM.has(it.status || "series")) return no("Teachers can't mark single items Paid. Ask the owner.");
      if (it.ref && it.kind === "test" && !(tests[it.ref] && mine.has(tests[it.ref].subject))) return no("Add only your own subject's tests to your series.");
      if (it.ref && it.kind === "note" && !(notes[it.ref] && mine.has(notes[it.ref].subject))) return no("Add only your own subject's notes to your series.");
    }
  }
  return ok;
}

function checkSlidesIndex(oldI, newI, mine) {
  oldI = oldI || []; newI = newI || [];
  if (!Array.isArray(newI)) return no("Slides list is not in the right format.", 400);
  const others = list => list.filter(x => !mine.has(x && x.subject)).map(canon).sort();
  return same(others(oldI), others(newI)) ? ok : no("You can only change slides of your own subject.");
}

export async function checkTeacherRequest({ admin, method, path, bodyText, readCurrent }) {
  if (!admin || admin.role !== "teacher") return ok;            // owner and admins: no limits here
  method = String(method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD") return ok;         // reading is fine
  path = String(path || "").split("?")[0].replace(/^\/+/, "");
  if (path.includes("..")) return no("Not allowed.");
  const mine = new Set(Array.isArray(admin.subjects) ? admin.subjects : (() => { try { return JSON.parse(admin.subjects || "[]"); } catch (e) { return []; } })());
  // test instructions: only teachers the owner allowed (admins.can_instr)
  if (path === "data/instructions.js") return method === "PUT" && admin.canInstr ? ok : no("Ask the owner to let you edit test instructions.");
  // website pages (✎ Edit page): only teachers the owner allowed (admins.can_site)
  if (path === "data/site.js") return method === "PUT" && admin.canSite ? ok : no("Ask the owner to let you edit website pages.");
  if (path.startsWith("assets/uploads/") && admin.canSite && method === "PUT") return ok;
  if (!mine.size) return no("No subject is given to you yet. Ask the owner.");

  if (path.startsWith("assets/uploads/")) return method === "PUT" ? ok : no("Teachers can't delete pictures.");
  // Doc drafts: data/docs/<chapter>.html – only for chapters of their own subject (or a new chapter)
  const dm = /^data\/docs\/([\w-]+)\.html$/.exec(path);
  if (dm) { const sub = parseData(await readCurrent("data/subjects.js")); if (!sub.ok) return no("Not allowed.");
    const owner = (sub.value || []).find(s => (s.chapters || []).some(c => c.id === dm[1]));
    return !owner || mine.has(owner.id) ? ok : no("You can only save drafts for your own subject."); }
  if (method !== "PUT") return no("Not allowed for teachers.");

  let body; try { body = JSON.parse(bodyText || "{}"); } catch (e) { return no("Bad request.", 400); }
  const newText = b64ToText(body.content);

  if (/^data\/(slides|anims)\/[\w-]+\.json$/.test(path) && path !== "data/slides/index.json") {
    let deck; try { deck = JSON.parse(newText); } catch (e) { return no("Slides file is not in the right format.", 400); }
    if (!mine.has(deck.subject)) return no("You can only save slides for your own subject.");
    const cur = await readCurrent(path);
    if (cur != null) { try { if (!mine.has(JSON.parse(cur).subject)) return no("These slides belong to another subject."); } catch (e) { return no("Not allowed."); } }
    return ok;
  }

  if (path === "data/series.js") {
    const o = parseData(await readCurrent(path)), n = parseData(newText), t = parseData(await readCurrent("data/tests.js")), nn = parseData(await readCurrent("data/notes.js"));
    if (!n.ok) return no("File is not in the right format.", 400);
    if (!o.ok || !t.ok || !nn.ok) return no("Not allowed.");
    return checkSeries(o.value, n.value, mine, t.value || {}, nn.value || {});
  }
  const rules = { "data/notes.js": checkNotes, "data/subjects.js": checkSubjects, "data/slides/index.json": checkSlidesIndex, "data/tests.js": checkTests, "data/courses.js": checkCourses };
  const rule = rules[path];
  if (!rule) return no("Not allowed for teachers.");
  const isJson = path.endsWith(".json");
  const cur = await readCurrent(path);
  let oldV, newV;
  if (isJson) { try { oldV = cur == null ? [] : JSON.parse(cur); newV = JSON.parse(newText); } catch (e) { return no("File is not in the right format.", 400); } }
  else {
    const o = parseData(cur), n = parseData(newText);
    if (!o.ok) return no("The owner must publish once from the admin panel before teachers can save.", 409);
    if (!n.ok) return no("File is not in the right format.", 400);
    oldV = o.value; newV = n.value;
  }
  return rule(oldV, newV, mine);
}
