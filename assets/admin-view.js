// SSCAspirants_Official – Admin view: an admin browses the website exactly as students see it, with small
// "＋ Add" and "✎ Edit" buttons right where things show. Each button opens the right place in Admin (a new tab).
// Only loaded for logged-in admins and teachers (site.js). The "🛠" button in the top bar turns the buttons on / off.
// Teachers get their own set: My Studio, new notes and chapter tests of their subjects, and ✎ Edit only on what is theirs.
(function () {
  if (window.SSCAdminView) return; window.SSCAdminView = true;
  const A = (go, p) => "admin.html?" + new URLSearchParams({ go, ...p }).toString();
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const file = (location.pathname.split("/").pop() || "home").replace(/\.html$/, "") + ".html";
  const isTeacher = () => ((window.SSC || {}).admin || {}).role === "teacher";
  let on = true; try { on = localStorage.getItem("ssc-admin-view") !== "0"; } catch (e) {}

  document.head.insertAdjacentHTML("beforeend", `<style>
  .av-chip{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 12px;border-radius:999px;border:1.5px dashed #C9962E;background:#FFF8E6;color:#7A5200;font:700 .84rem var(--fb);text-decoration:none;cursor:pointer;white-space:nowrap}
  .av-chip:hover{background:#C9962E;color:#fff;border-style:solid}
  .av-row{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}
  .av-ed{position:absolute;top:8px;right:8px;z-index:5;min-height:28px;padding:0 10px;font-size:.78rem}
  .av-rel{position:relative}
  body:not(.av-on) .av-chip{display:none!important}
  #avBtn[aria-pressed="true"]{background:#FFF8E6;border-color:#C9962E;color:#7A5200}
  </style>`);

  const chip = (href, label, cls) => `<a class="av-chip${cls ? " " + cls : ""}" href="${esc(href)}" target="_blank" rel="noopener" data-av>${esc(label)}</a>`;
  const row = (html) => { const d = document.createElement("div"); d.className = "av-row"; d.dataset.avRow = "1"; d.innerHTML = html; return d; };
  // an "✎ Edit" button in the corner of a card
  function cornerEdit(el, href, label) { if (!el || el.querySelector(":scope > .av-ed")) return; el.classList.add("av-rel"); el.insertAdjacentHTML("afterbegin", chip(href, label || "✎ Edit", "av-ed")); }
  // a row of "＋ Add" buttons at the top of a box (once)
  function topRow(box, html, key) { if (!box || box.querySelector(`:scope > [data-av-row="${key}"]`)) return; const r = row(html); r.dataset.avRow = key; box.prepend(r); }

  // Free pages and other pages → their place in Admin
  const FREE = { "calendar.html": "calendar", "exam-guide.html": "guides", "cutoffs.html": "cutoffs", "physical-test.html": "physical", "age-calculator.html": "age", "salary-calculator.html": "posts",
    "current-affairs.html": "news", "quizzes.html": "quizzes", "gk.html": "gk", "vocab.html": "vocab", "formulas.html": "formulas", "study-planner.html": "planner", "blog.html": "blog",
    "papers.html": "papers", "subscribe.html": "plans", "page.html": "cpages" };
  const NAMES = { calendar: "exam calendar row", guides: "exam guide", cutoffs: "cut-off", physical: "physical standard", age: "age rule", posts: "salary post", news: "current affairs",
    quizzes: "quiz", gk: "GK list", vocab: "word", formulas: "formula", planner: "planner exam", blog: "blog post", papers: "question paper", plans: "subscription plan", cpages: "page" };

  // ---------- teachers: My Studio + their own subjects only ----------
  function teacherPaint(main) {
    const me = (window.SSC || {}).admin || {}, subs = me.subjects || [], P = new URLSearchParams(location.search);
    const T = window.TESTS || {}, N = window.NOTES || {};
    const mineT = id => T[id] && subs.includes(T[id].subject), mineN = id => N[id] && subs.includes(N[id].subject);
    const studio = chip(A("tab", { t: "studio" }), "🏠 My Studio");
    const add = subs.map(sid => { const sb = (window.SUBJECTS || []).find(x => x.id === sid); return chip(A("newnote", { subject: sid }), "＋ Write " + (sb ? sb.name : sid) + " notes"); }).join("")
      + chip(A("newtest", { exam: "all", type: "Chapter test" }), "＋ Add chapter test");
    if (document.getElementById("tabbar")) {
      topRow(document.getElementById("panel-sectional"), studio + chip(A("newtest", { exam: "all", type: "Chapter test" }), "＋ Add chapter test"), "tsec");
      topRow(document.getElementById("panel-notes"), studio + add, "tnotes");
      ["mock", "pyq", "pattern"].forEach(k => topRow(document.getElementById("panel-" + k), studio, "t" + k));
      document.querySelectorAll("[data-tcard]").forEach(c => { if (mineT(c.dataset.tcard)) cornerEdit(c, A("test", { id: c.dataset.tcard })); });
      document.querySelectorAll('#panel-notes a[href^="note.html?id="]').forEach(a => { const id = new URL(a.href).searchParams.get("id"); if (mineN(id)) cornerEdit(a.closest(".topic"), A("note", { id })); });
      return;
    }
    if (file === "notes.html" || file === "series.html") {
      topRow(main, studio + add, "tn");
      document.querySelectorAll('a[href^="note.html?id="]').forEach(a => { const id = new URL(a.href, location.href).searchParams.get("id"); if (mineN(id)) cornerEdit(a.closest(".row") || a.parentElement, A("note", { id })); });
      document.querySelectorAll("[data-tcard]").forEach(c => { if (mineT(c.dataset.tcard)) cornerEdit(c, A("test", { id: c.dataset.tcard })); });
      return;
    }
    if (file === "note.html" && P.get("id")) { topRow(main, studio + (mineN(P.get("id")) ? chip(A("note", { id: P.get("id") }), "✎ Edit these notes") : ""), "tn1"); return; }
    if (file === "test.html" && P.get("id")) { topRow(main, studio + (mineT(P.get("id")) ? chip(A("test", { id: P.get("id") }), "✎ Edit this test") : ""), "tt1"); return; }
    if (file === "home.html" || location.pathname === "/") topRow(main, studio + add, "th");
  }

  function paint() {
    const main0 = document.getElementById("content") || document.querySelector("main");
    if (isTeacher()) { if (main0) teacherPaint(main0); return; }
    const main = document.getElementById("content") || document.querySelector("main"); if (!main) return;
    const exam = document.body.dataset.exam, P = new URLSearchParams(location.search);

    // ---------- exam pages: add tests / notes in each tab, edit each test ----------
    if (document.getElementById("tabbar")) {
      const ex = (window.EXAMS || []).find(e => e.id === (exam || P.get("e"))); if (!ex) return;
      const tierBtn = document.querySelector('.tierbar [aria-pressed="true"]'), tier = tierBtn ? tierBtn.dataset.tier : (P.get("tier") || "t1");
      const nt = type => A("newtest", { exam: ex.id, tier, type });
      topRow(document.getElementById("panel-mock"), chip(nt("Full mock test"), "＋ Add full mock test"), "mock");
      topRow(document.getElementById("panel-sectional"), chip(nt("Section-wise test"), "＋ Add section-wise test") + chip(nt("Chapter test"), "＋ Add chapter test"), "sec");
      topRow(document.getElementById("panel-pyq"), chip(nt("PYQ paper"), "＋ Add full PYQ paper") + chip(nt("PYQ section-wise test"), "＋ Add section-wise PYQ"), "pyq");
      topRow(document.getElementById("panel-notes"), chip(A("newnote", {}), "＋ Write new notes") + chip(A("series", { exam: ex.id }), "🗂 This exam in Admin – series, tests, notes"), "notes");
      topRow(document.getElementById("panel-pattern"), chip(A("tab", { t: "website", w: "exams" }), "✎ Exam pattern – Admin → Website → Exams"), "pat");
      document.querySelectorAll("[data-tcard]").forEach(c => cornerEdit(c, A("test", { id: c.dataset.tcard })));
      document.querySelectorAll('#panel-notes a[href^="note.html?id="]').forEach(a => cornerEdit(a.closest(".topic"), A("note", { id: new URL(a.href).searchParams.get("id"), exam: ex.id })));
      return;
    }
    // ---------- test series page and latest tests ----------
    if (file === "series.html") {
      topRow(main, chip(A("newtest", {}), "＋ Add a test") + chip(A("tab", { t: "series" }), "🗂 Test series – free / paid / price") + chip(A("tab", { t: "website", w: "exams" }), "✎ Exams list"), "ser");
      document.querySelectorAll("[data-tcard]").forEach(c => cornerEdit(c, A("test", { id: c.dataset.tcard })));
      return;
    }
    if (file === "notes.html") {
      topRow(main, chip(A("newnote", {}), "＋ Write new notes") + chip(A("tab", { t: "notes" }), "✎ Subjects and chapters"), "nt");
      document.querySelectorAll('a[href^="note.html?id="]').forEach(a => cornerEdit(a.closest(".row") || a.parentElement, A("note", { id: new URL(a.href, location.href).searchParams.get("id") })));
      return;
    }
    if (file === "note.html" && P.get("id")) { topRow(main, chip(A("note", { id: P.get("id") }), "✎ Edit these notes"), "n1"); return; }
    if (file === "test.html" && P.get("id")) { topRow(main, chip(A("test", { id: P.get("id") }), "✎ Edit this test"), "t1"); return; }
    if (file === "typing-test.html") {
      const sel = document.getElementById("tpsg"), id = sel && sel.value;
      const box = main.querySelector(".card") || main;
      const r = box.querySelector(':scope > [data-av-row="ty"]'); if (r) r.remove();
      topRow(box, chip(A("free", { sec: "typing", new: "1" }), "＋ Add typing test") + (id ? chip(A("free", { sec: "typing", id }), "✎ Edit this passage") : ""), "ty");
      if (sel && !sel.dataset.av) { sel.dataset.av = "1"; sel.addEventListener("change", paint); }
      return;
    }
    if (file === "jobs.html") { topRow(main, chip(A("tab", { t: "jobs" }), "＋ Add job update"), "jb"); return; }
    if (file === "courses.html" || file === "course.html") { topRow(main, chip(A("tab", { t: "courses" }), "＋ Add / ✎ edit courses"), "co"); return; }
    if (file === "live-tests.html") { topRow(main, chip(A("tab", { t: "live" }), "＋ Add live test"), "lv"); return; }
    if (file === "home.html" || location.pathname === "/") { topRow(main, chip(A("tab", { t: "news" }), "＋ What's new") + chip(A("tab", { t: "website" }), "✎ Home page, menu, FAQ, reviews"), "hm"); return; }
    if (file === "free.html") { topRow(main, chip(A("free", { sec: "cpages", new: "1" }), "＋ Create a new free page") + chip(A("tab", { t: "free" }), "✎ All free pages"), "fr"); return; }
    if (/^\/q\//.test(location.pathname)) { topRow(main, chip(A("free", { sec: "qtopics", new: "1" }), "＋ Topic intro") + chip(A("tab", { t: "tests" }), "✎ Questions come from tests, quizzes and notes"), "q"); return; }
    const sec = FREE[file];
    if (sec) {
      const id = file === "page.html" ? P.get("p") : file === "exam-guide.html" ? P.get("e") : "";
      topRow(main, chip(A("free", { sec, new: "1" }), "＋ Add " + NAMES[sec]) + (id ? chip(A("free", { sec, id }), "✎ Edit this " + NAMES[sec]) : chip(A("free", { sec }), "✎ Manage in Admin"))
        + (sec === "posts" ? chip(A("free", { sec: "pay" }), "✎ DA, HRA, TA, tax settings") : ""), "fp");
    }
  }

  // re-paint when a page redraws its cards (tabs, tier switch, filters)
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(paint, 120); };
  function start() {
    document.body.classList.toggle("av-on", on);
    const top = document.querySelector(".top h1");
    if (top && !document.getElementById("avBtn")) {
      const b = document.createElement("button"); b.className = "icon-btn"; b.type = "button"; b.id = "avBtn"; b.title = "Show ＋ Add / ✎ Edit buttons on the pages";
      b.textContent = "🛠"; b.setAttribute("aria-label", "Admin view: show ＋ Add / ✎ Edit buttons"); b.setAttribute("aria-pressed", on);
      b.onclick = () => { on = !on; try { localStorage.setItem("ssc-admin-view", on ? "1" : "0"); } catch (e) {} b.setAttribute("aria-pressed", on); document.body.classList.toggle("av-on", on); };
      const eb = document.getElementById("editPageBtn");
      // keep the top bar on one line: both admin buttons as small icons (the name shows on hover)
      if (eb) { eb.textContent = "✎"; eb.style.cssText = "font-weight:800;color:var(--pri)"; eb.setAttribute("aria-label", "Edit this page (admin)"); }
      (eb || top).after(b);
    }
    paint();
    const main = document.getElementById("content") || document.querySelector("main");
    if (main) new MutationObserver(m => { if (m.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && !n.matches("[data-av],[data-av-row],.av-chip")))) later(); }).observe(main, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
