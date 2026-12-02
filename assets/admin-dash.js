// SSCAspirants_Official – Admin dashboard (owner and admins), the search box in the admin menu,
// and History / undo (every save is kept on GitHub – any file can go back to an older version).
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const ago = d => { const s = (Date.now() - new Date(d)) / 1000; return s < 90 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : s < 86400 * 30 ? Math.round(s / 86400) + " days ago" : new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };
  const FILES = [["data/notes.js", "Notes"], ["data/subjects.js", "Subjects & chapters"], ["data/tests.js", "Mock tests"], ["data/series.js", "Test series"], ["data/courses.js", "Courses"],
    ["data/live-tests.js", "Live tests"], ["data/daily.js", "Daily quiz"], ["data/jobs.js", "Jobs update"], ["data/whats-new.js", "What's new"], ["data/instructions.js", "Test instructions"], ["data/exams.js", "Exams"], ["data/topics.js", "Topic tests"], ["data/site.js", "Website settings"],
    ["data/guides.js", "Free: Exam guides"], ["data/cutoffs.js", "Free: Cut-offs"], ["data/physical.js", "Free: Physical test"], ["data/age-rules.js", "Free: Age rules"], ["data/pay.js", "Free: Salary"], ["data/ca.js", "Free: Current affairs"],
    ["data/quizzes.js", "Free: Quizzes"], ["data/gk.js", "Free: Static GK"], ["data/vocab.js", "Free: Word of the day"], ["data/formulas.js", "Free: Formulas"], ["data/typing.js", "Free: Typing test"], ["data/planner.js", "Free: Study planner"], ["data/blog.js", "Free: Blog"]];
  const fileName = p => (FILES.find(f => f[0] === p) || [p, p.replace(/^data\//, "")])[1];
  let X = { series: null, blog: [], vocab: [], ca: null };

  document.head.insertAdjacentHTML("beforeend", `<style>
    .db-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:14px 0}
    .db-tile{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:14px 16px;text-align:left;color:var(--ink);cursor:pointer;display:flex;flex-direction:column;gap:2px}
    .db-tile:hover{border-color:var(--pri)}.db-tile b{font:800 1.7rem var(--fh);color:var(--pri);line-height:1.1}.db-tile span{color:var(--muted);font-size:.86rem;font-weight:600}
    .db-new{display:flex;gap:8px;flex-wrap:wrap}.db-cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}@media(max-width:900px){.db-cols{grid-template-columns:1fr}}
    .db-li{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line);font-size:.93rem}.db-li:last-child{border-bottom:0}.db-li .t{flex:1;min-width:0}.db-li .t small{display:block;color:var(--muted)}
    .db-li .btn{min-height:34px;padding:4px 10px;font-size:.84rem}
    .adm-search{position:relative;margin-bottom:10px}.adm-search input{width:100%;min-height:40px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);font:inherit;font-size:14px;padding:0 10px 0 32px;box-sizing:border-box}
    .adm-search::before{content:"⌕";position:absolute;left:11px;top:8px;color:var(--muted);font-size:1.05rem}
    .adm-res{position:absolute;left:0;right:0;top:44px;z-index:30;background:var(--surface);border:1px solid var(--line);border-radius:10px;box-shadow:var(--shadow);max-height:60vh;overflow:auto;padding:4px;width:min(420px,80vw)}
    .adm-res button{display:flex;flex-direction:column;align-items:flex-start;width:100%;text-align:left;border:0;background:transparent;color:var(--ink);padding:8px 10px;border-radius:8px;cursor:pointer;font-size:.9rem}
    .adm-res button:hover,.adm-res button:focus{background:var(--pri-soft)}.adm-res small{color:var(--muted);font-size:.76rem}</style>`);

  // ---------- search (owner and admins) ----------
  function index() {
    const { D } = A(), L = [];
    Object.entries(D.NOTES || {}).forEach(([id, n]) => n && L.push({ k: "Notes", t: n.title || id, go: () => A().openNote(id) }));
    Object.entries(D.TESTS || {}).forEach(([id, t]) => t && L.push({ k: "Mock test", t: t.title || id, go: () => { A().openTab("tests"); ["mfExam", "mfTier", "mfType"].forEach(x => { const s = $(x); if (s && s.value) { s.value = ""; s.dispatchEvent(new Event("change")); } }); setTimeout(() => { const b = document.querySelector(`#tList [data-edit="${CSS.escape(id)}"]`); if (b) b.click(); }, 50); } }));
    (D.COURSES || []).forEach(c => c && L.push({ k: "Course", t: c.title, go: () => { A().openTab("courses"); setTimeout(() => { const b = document.querySelector(`[data-c="edit"][data-id="${CSS.escape(c.id)}"]`); if (b) b.click(); }, 50); } }));
    (D.JOBS || []).forEach(j => j && L.push({ k: "Jobs update", t: j.title, go: () => { A().openTab("jobs"); setTimeout(() => { const b = document.querySelector(`[data-j="edit"][data-id="${CSS.escape(j.id)}"]`); if (b) b.click(); }, 50); } }));
    ((X.series && X.series.list) || []).forEach((s, i) => L.push({ k: "Test series", t: s.title, go: async () => { A().openTab("series"); if (window.AdminSeries) await AdminSeries.init(); const b = document.querySelector(`[data-sr="edit"][data-i="${i}"]`); if (b) b.click(); } }));
    (D.EXAMS || []).forEach(x => L.push({ k: "Exam", t: x.name, go: () => { A().openTab("website"); document.querySelector('#atabs [data-t="website"]').click(); } }));
    (X.blog || []).forEach(p => L.push({ k: "Blog", t: p.title, go: () => A().openTab("free") }));
    [...document.querySelectorAll("#atabs [data-t]")].filter(b => !b.hidden).forEach(b => L.push({ k: "Section", t: b.textContent.trim(), go: () => b.click() }));
    return L;
  }
  function search() {
    const box = $("admSearch"), res = $("admRes"); if (!box || box.dataset.on) return; box.dataset.on = 1;
    let hits = [];
    const draw = () => { const q = box.value.trim().toLowerCase(); if (!q) { res.hidden = true; return; }
      hits = index().filter(x => x.t && x.t.toLowerCase().includes(q)).slice(0, 14);
      res.innerHTML = hits.length ? hits.map((h, i) => `<button type="button" data-h="${i}">${A().E(h.t)}<small>${A().E(h.k)}</small></button>`).join("") : `<p class="muted" style="margin:8px 10px">Nothing found.</p>`; res.hidden = false; };
    box.addEventListener("input", draw); box.addEventListener("focus", draw);
    box.addEventListener("keydown", e => { if (e.key === "Enter" && hits[0]) { hits[0].go(); box.value = ""; res.hidden = true; } if (e.key === "Escape") { box.value = ""; res.hidden = true; } });
    res.addEventListener("click", e => { const b = e.target.closest("[data-h]"); if (!b) return; hits[+b.dataset.h].go(); box.value = ""; res.hidden = true; window.scrollTo({ top: 0, behavior: "smooth" }); });
    document.addEventListener("click", e => { if (!e.target.closest(".adm-search")) res.hidden = true; });
    document.addEventListener("keydown", e => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { e.preventDefault(); box.focus(); } });
  }

  // ---------- dashboard ----------
  const tile = (n, label, tab) => `<button class="db-tile" type="button" data-go="${tab}"><b>${n}</b><span>${label}</span></button>`;
  const NEW = [["＋ Mock test", "tests", "#tNew"], ["📥 Test from Excel", "tests", "#tNew", "#tFile"], ["📥 Test from Word", "tests", "#tNew", "#tDocx"], ["＋ Test series", "series", '[data-sr="new"]'], ["＋ Jobs update", "jobs", '[data-j="new"]'],
    ["＋ Live test", "live", "#lNew"], ["＋ Free page item", "free", null], ["＋ Course", "courses", '[data-c="new"]']];
  function draw() {
    const { D, E } = A(), T = Object.values(D.TESTS || {}), now = Date.now(), td = today();
    const chapters = (D.SUBJECTS || []).reduce((a, s) => a + (s.chapters || []).length, 0), notes = Object.keys(D.NOTES || {}).length;
    const S = (X.series && X.series.list) || [];
    const later = [];
    Object.entries(D.TESTS || {}).forEach(([, t]) => { if (t && +t.publishAt > now) later.push([+t.publishAt, "Mock test", t.title]); });
    Object.entries(D.NOTES || {}).forEach(([, n]) => { if (n && +n.publishAt > now) later.push([+n.publishAt, "Notes", n.title]); });
    S.forEach(s => (s.items || []).forEach(it => { if (it.date && it.date > td) later.push([new Date(it.date + "T00:00:00+05:30").getTime(), "Series: " + s.title, it.title]); }));
    (X.blog || []).forEach(p => { if (p.date > td) later.push([new Date(p.date + "T00:00:00+05:30").getTime(), "Blog", p.title]); });
    (X.vocab || []).forEach(v => { if (v.date > td) later.push([new Date(v.date + "T00:00:00+05:30").getTime(), "Word of the day", v.word]); });
    later.sort((a, b) => a[0] - b[0]);
    const me = (A().me() || {}).name || "Owner", h = new Date().getHours();
    $("dashBody").innerHTML = `<div class="sec-head" style="display:block"><h2>${h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, ${E(me.split(" ")[0])}</h2><p>Your website at a glance. Press <b>/</b> anywhere to search.</p></div>
      <div class="db-tiles">${tile(notes, "Notes chapters", "notes")}${tile(T.length, "Mock tests", "tests")}${tile(S.length, "Test series", "series")}${tile((D.COURSES || []).length, "Courses", "courses")}${tile((D.LIVE || []).length, "Live tests", "live")}${tile((D.JOBS || []).length, "Jobs updates", "jobs")}${tile(chapters, "Chapters in the menu", "notes")}${tile(Object.keys(D.DAILY || {}).length, "Daily quiz days", "daily")}</div>
      <p style="margin:0 0 8px;font-weight:700">Create</p><div class="db-new">${NEW.map((n, i) => `<button class="btn btn-out btn-sm" type="button" data-new="${i}">${n[0]}</button>`).join("")}</div>
      <div class="db-cols"><div class="card" style="box-shadow:none"><h3 style="margin:0 0 6px;font:700 1.05rem var(--fh)">Coming up</h3>${later.length ? later.slice(0, 8).map(([t, k, n]) => `<div class="db-li"><span class="t">${E(n || "")}<small>${E(k)}</small></span><span class="pill soon">${new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></div>`).join("") : `<p class="muted" style="margin:6px 0">Nothing scheduled. Give a date to a test, note, blog post or series item to plan ahead.</p>`}</div>
        <div class="card" style="box-shadow:none"><h3 style="margin:0 0 6px;font:700 1.05rem var(--fh)">Recent changes</h3><div id="dbRecent"><p class="muted">Loading…</p></div></div></div>
      <div class="card" style="box-shadow:none;margin-top:16px"><h3 style="margin:0 0 4px;font:700 1.05rem var(--fh)">History / undo</h3><p class="muted" style="margin:0 0 10px;font-size:.9rem">Every save is kept. Pick a file to see its older versions and bring one back.</p>
        <div class="form"><label class="f">File<select id="hFile">${FILES.map(f => `<option value="${f[0]}">${E(f[1])}</option>`).join("")}</select></label></div><div id="hList" style="margin-top:10px"></div></div>`;
    recent();
  }
  async function recent() {
    const { E } = A();
    try { const r = await A().gh("/commits?per_page=12"), L = await r.json();
      $("dbRecent").innerHTML = (Array.isArray(L) ? L : []).map(c => { const m = (c.commit && c.commit.message) || "", f = (/(data\/[\w.-]+\.js)/.exec(m) || [])[1];
        return `<div class="db-li"><span class="t">${E(f ? fileName(f) : m.replace(/^Admin:\s*/, "").slice(0, 70))}<small>${E(ago(c.commit && c.commit.author && c.commit.author.date))}${c.commit && c.commit.author ? " · " + E(c.commit.author.name || "") : ""}</small></span>${f ? `<button class="btn btn-out" type="button" data-hist="${E(f)}">History</button>` : ""}</div>`; }).join("") || `<p class="muted">No changes yet.</p>`; }
    catch (e) { $("dbRecent").innerHTML = `<p class="muted">Could not load: ${E(e.message)}</p>`; }
  }
  let hv = [];
  async function hist(path) {
    const { E } = A(); $("hFile").value = path; $("hList").innerHTML = `<p class="muted">Loading…</p>`;
    try { const r = await A().gh("/commits?per_page=20&path=" + encodeURIComponent(path)); hv = await r.json(); if (!Array.isArray(hv)) hv = [];
      $("hList").innerHTML = hv.length ? hv.map((c, i) => `<div class="db-li"><span class="t">${i === 0 ? "<b>Now</b> – " : ""}${new Date(c.commit.author.date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}<small>${E(c.commit.message || "")} · ${E(ago(c.commit.author.date))}</small></span>${i ? `<button class="btn btn-out" type="button" data-restore="${i}">↶ Bring back this version</button>` : `<span class="pill">Current</span>`}</div>`).join("") : `<p class="muted">No saved versions of this file yet.</p>`; }
    catch (e) { $("hList").innerHTML = `<p class="muted">Could not load: ${E(e.message)}</p>`; }
  }
  async function restore(i) {
    const c = hv[i], path = $("hFile").value, { say, confirmBox, writeB64 } = A(); if (!c) return;
    const when = new Date(c.commit.author.date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    if (!confirmBox(`Bring back "${fileName(path)}" as it was on ${when}?\n\nThe version you have now is not lost – it stays in the history and you can bring it back the same way.`)) return;
    try { say("Bringing back the older version…", "info", true);
      const r = await A().gh(`/contents/${path}?ref=${encodeURIComponent(c.sha)}`, { headers: { Accept: "application/vnd.github.raw+json" } }), text = await r.text();
      if (/^data\/.+\.js$/.test(path) && !/window\.\w+ = /.test(text)) throw new Error("That version doesn't look like a data file.");
      const b64 = (() => { const bytes = new TextEncoder().encode(text); let s = ""; for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(k, k + 0x8000)); return btoa(s); })();
      await writeB64(path, b64, `Admin: bring back ${path} from ${when}`);
      say("Done. The website shows it in about a minute. Reload this admin page to edit it.", "ok", true); hist(path);
    } catch (e) { say("Could not bring it back: " + e.message, "err"); }
  }
  let bound = false;
  async function init() {
    if (!$("dashBody")) return; search();
    draw();
    const { readData } = A();
    try { const [s, b, v] = await Promise.all([readData("data/series.js", "SERIES", null), readData("data/blog.js", "BLOG", []), readData("data/vocab.js", "VOCAB", [])]); X = { series: s, blog: b || [], vocab: v || [] }; draw(); } catch (e) { }
    if (bound) return; bound = true;
    $("dashBody").addEventListener("click", async e => {
      const g = e.target.closest("[data-go]"); if (g) { document.querySelector(`#atabs [data-t="${g.dataset.go}"]`).click(); return; }
      const n = e.target.closest("[data-new]"); if (n) { const [, tab, sel, file] = NEW[+n.dataset.new]; document.querySelector(`#atabs [data-t="${tab}"]`).click();
        if (tab === "series" && window.AdminSeries) await AdminSeries.init(); if (tab === "free" && window.AdminFree) await AdminFree.init();
        setTimeout(() => { const b = sel && document.querySelector(sel); if (b) b.click(); if (file) setTimeout(() => { const f = $(file.slice(1)); if (f) f.click(); }, 80); }, 60); return; }
      const h = e.target.closest("[data-hist]"); if (h) { hist(h.dataset.hist); $("hList").scrollIntoView({ block: "center", behavior: "smooth" }); return; }
      const r = e.target.closest("[data-restore]"); if (r) restore(+r.dataset.restore);
    });
    $("dashBody").addEventListener("change", e => { if (e.target.id === "hFile") hist(e.target.value); });
  }
  window.AdminDash = { init };
})();
