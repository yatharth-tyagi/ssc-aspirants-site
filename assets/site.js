// ---- Sub-subjects (e.g. History → Ancient, Medieval, Modern). A subject may have groups: [{id, name, hi}];
//      each chapter has group: id. Chapters without a (known) group go under "Other chapters". ----
window.SSCGroups = function (s) {
  const G = (s && Array.isArray(s.groups) ? s.groups : []).filter(g => g && g.id && !g.hide), ch = (s && s.chapters) || [];
  if (!G.length) return [{ g: null, chapters: ch }];
  const out = G.map(g => ({ g, chapters: ch.filter(c => c.group === g.id) }));
  const rest = ch.filter(c => !G.some(g => g.id === c.group)); if (rest.length) out.push({ g: { id: "_other", name: "Other chapters", hi: "" }, chapters: rest });
  return out;
};
// ---- Icons (Admin can pick one of these for an exam or subject, or upload a picture) ----
(function () {
  const P = {
    graduation: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 2 3 3.5 6 3.5s6-1.5 6-3.5v-5M22 9v6"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    badge: '<circle cx="12" cy="8" r="5"/><path d="M8.5 12.5L7 22l5-3 5 3-1.5-9.5"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    landmark: '<path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-7 10 7z"/>',
    scroll: '<path d="M8 21h11a2 2 0 0 0 2-2v-1H10v1a2 2 0 0 1-2 2zM8 21a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h11a2 2 0 0 1 2 2v13"/><path d="M10 7h4M10 11h4"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    rupee: '<path d="M6 3h12M6 8h12M6 13h3a5 5 0 0 0 0-10M6 13l9 8"/>',
    flask: '<path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6A2 2 0 0 0 20 19l-6-10V3"/><path d="M7 15h10"/>',
    calculator: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h2M14 19h2"/>',
    brain: '<path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3zM15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3 3 3 0 0 1-3-3"/>',
    abc: '<path d="M3 17l3-10 3 10M4 14h4M12 7h3a2 2 0 0 1 0 4h-3zm0 4h3.5a2 2 0 0 1 0 4H12zM21 9a3 3 0 1 0 0 6"/>',
    hindi: '<path d="M4 6h16M8 6v4a3 3 0 0 0 6 0M15 6v12M11 13c-2 0-3 1-3 3s2 3 4 2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    notes: '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>',
    test: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    run: '<circle cx="14" cy="4" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-4 4 1 3 4 3 1M11 15l-2-4"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    map: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4z"/><path d="M8 2v16M16 6v16"/>',
    keyboard2: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h12M6 14h12"/>',
    gift: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    news: '<path d="M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2"/><path d="M8 8h5M8 12h5M8 16h3"/>',
    police: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M12 8l1.2 2.5 2.8.4-2 2 .5 2.7L12 14.3 9.5 15.6l.5-2.7-2-2 2.8-.4z"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 17l-2 4M15 17l2 4M9 14h.01M15 14h.01"/>'
  };
  const EXAM_DEF = { cgl: ["graduation", "#1E1B6B"], chsl: ["pen", "#B45309"], mts: ["briefcase", "#0F766E"], gd: ["shield", "#9F1239"], cpo: ["police", "#1D4ED8"], steno: ["keyboard", "#7C3AED"], sp: ["clipboard", "#047857"], je: ["gear", "#B91C1C"], dpc: ["police", "#1E3A8A"], dpd: ["police", "#C2410C"], dphcm: ["police", "#15803D"], dpawo: ["police", "#7C3AED"] };
  const SUB_DEF = { polity: ["landmark", "#1E1B6B"], history: ["scroll", "#9A3412"], geography: ["globe", "#0E7490"], economy: ["rupee", "#047857"], science: ["flask", "#7C3AED"], maths: ["calculator", "#B45309"], reasoning: ["brain", "#BE185D"], english: ["abc", "#1D4ED8"], hindi: ["hindi", "#C2410C"] };
  const svg = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.book}</svg>`;
  const okImg = u => /^(https:\/\/|assets\/uploads\/)[^"'<>\s]+$/i.test(u || "");
  const okCol = c => /^#[0-9a-f]{6}$/i.test(c || "");
  // badge: picture if uploaded, else the chosen (or default) icon on the chosen colour
  function badge(o, def, size, cls) {
    const name = (o && o.icon && P[o.icon]) ? o.icon : def[0], col = okCol(o && o.icolor) ? o.icolor : def[1];
    if (o && okImg(o.img)) return `<span class="ic-badge ${cls || ""}" style="width:${size}px;height:${size}px;background:#fff"><img src="${o.img}" alt="" loading="lazy"></span>`;
    return `<span class="ic-badge ${cls || ""}" style="width:${size}px;height:${size}px;background:linear-gradient(135deg,${col},${col}cc)">${svg(name, Math.round(size * .5))}</span>`;
  }
  window.SSCIcons = { names: Object.keys(P), svg,
    exam: (ex, size = 54) => badge(ex, EXAM_DEF[ex && ex.id] || ["book", "#1E1B6B"], size),
    subject: (s, size = 40) => badge(s, SUB_DEF[s && s.id] || ["book", "#1E1B6B"], size),
    named: (name, col, size = 44) => badge({ icon: name, icolor: col }, ["book", "#1E1B6B"], size),
    examColor: id => (EXAM_DEF[id] || [0, "#1E1B6B"])[1], subjectColor: id => (SUB_DEF[id] || [0, "#1E1B6B"])[1] };
})();
// ---- secure tests: answers and solutions come from the server after the student submits (GET /api/tests/key) ----
window.SSCKey = async function (ids) {
  ids = [].concat(ids || []).filter(id => window.TESTS && TESTS[id] && TESTS[id].keyless);
  if (!ids.length) return true;
  try {
    const r = await fetch("/api/tests/key?test=" + ids.map(encodeURIComponent).join(","), { cache: "no-store", credentials: "same-origin" });
    if (!r.ok) return false;
    const d = await r.json(); let all = true;
    ids.forEach(id => { const k = d.keys && d.keys[id]; if (!k) { all = false; return; } TESTS[id].questions.forEach((q, i) => Object.assign(q, k[i] || {})); delete TESTS[id].keyless; });
    return all;
  } catch (e) { return false; }
};
window.__pp = window.__pp || (() => "/api/me/photo?v=" + Date.now());
// SSCAspirants_Official – shared layout (side menu, top bar, reading mode, search)
// Every page has <body data-page="..." data-title="..."> and its content in <main id="content">.
// This script wraps that content with the side menu and top bar, so the menu lives in ONE place.
// Exam tiers (Tier 1 / Tier 2 or Paper 1 / Paper 2). Old exam data without tiers becomes one tier.
window.SSCTiers = function (ex) {
  if (!ex) return [];
  if (ex.tiers && ex.tiers.length) return ex.tiers;
  const m = parseInt(ex.time) || 60;
  return [{ id: "t1", name: ex.stage || "Tier 1", minutes: /hour/i.test(ex.time || "") ? m * 60 : m, plus: 2, minus: 0.5, negative: ex.negative || "", pattern: ex.pattern || [] }];
};
// an exam's page (= that exam's test series); "all" or unknown → the Test series page
window.SSCExamUrl = function (id) { const e = (window.EXAMS || []).find(x => x.id === id); return e ? (e.page || "exam.html?e=" + encodeURIComponent(e.id)) : "series.html"; };
// Where "Back to test series" goes for a test
window.SSCSeriesUrl = function (t) {
  const ex = t && (window.EXAMS || []).find(e => e.id === t.exam);
  // each exam's page is that exam's test series
  return ex ? (ex.page || "exam.html?e=" + encodeURIComponent(ex.id)) : "series.html";
};
// ---- app (PWA): faster repeat visits, works on weak internet, "Install app" ----
(function () {
  const host = location.hostname;
  if ("serviceWorker" in navigator && (/(^|\.)sscaspirants-official\.(in|com)$/.test(host) || /\.pages\.dev$/.test(host)))
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); window.__installEvt = e; document.dispatchEvent(new Event("ssc-installable")); });
})();
// ---- words and colours the owner can change in Admin → Website (Texts & labels, Colours & fonts) ----
// Every label: [group, key, default]. Pages use SSCL("key") in code, or data-l="key" on an element.
window.SSC_LABEL_DEFS = [
  ["Home page", "home.revT", "What students say"], ["Home page", "home.faqT", "Frequently asked questions"],
  ["Test result", "test.fixT", "Topics to fix before your next mock"], ["Test result", "test.fixSub", "Ranked by the marks you lost in this test. Revise these first."], ["Test result", "test.fixNote", "Getting these topics right could add up to {n} marks to your score."],
  ["Practice", "prac.soon", "Practice questions"], ["Practice", "prac.soonSub", "Practice questions will open here very soon. Till then, try the free tests in Test Series."],
  ["Test series", "ser.title", "Test series"], ["Test series", "ser.sub", "Full test series for every SSC exam – free and premium"],
  ["Test series", "ser.free", "Free"], ["Test series", "ser.paid", "Paid"], ["Test series", "ser.soon", "Planned"], ["Test series", "ser.trial", "Free trial"], ["Test series", "ser.opens", "Opens {date}"],
  ["Test series", "ser.buySoon", "Online payment opens later"], ["Test series", "ser.buyNote", "Online payment is starting soon. Free tests inside are open now."], ["Test series", "ser.freeNow", "Free"], ["Test series", "ser.subSoon", "100% Free"], ["Test series", "ser.freeAll", "Enjoy everything free"], ["Test series", "ser.buySeries", "Buy the series"], ["Test series", "ser.examSoon", "The pattern and syllabus are open now"], ["Test series", "ser.examSoonCard", "Mock tests, section-wise tests and PYQs of this exam open when its series starts. The Pattern tab has the full exam pattern, and chapter-wise notes are open in Notes."],
  ["Test series", "ser.validity", "Valid for {days} days"], ["Test series", "ser.items", "{tests} tests · {notes} notes"], ["Test series", "ser.view", "View series"], ["Test series", "ser.empty", "Every exam has its own test series – pick an exam above."],
  ["Test series", "ser.paidTest", "This test is part of the paid subscription. It opens after you subscribe."], ["Test series", "ser.soonTest", "This test is planned in the series and opens on its date. Till then, try the free tests of this exam."],
  ["Test series", "ser.paidNote", "These notes are part of the paid subscription. They open after you subscribe."], ["Test series", "ser.soonNote", "The full notes of this chapter are being written. Here is what the chapter covers:"],
  ["Test series", "ser.seeSeries", "See subscription plans"], ["Test series", "ser.allNotes", "All notes"], ["Test series", "ser.start", "Start"], ["Test series", "ser.open", "Open"],
  ["Home dashboard", "dash.study", "My study"], ["Home dashboard", "dash.streak0", "🔥 Start your streak today"], ["Home dashboard", "dash.streakN", "🔥 {n}-day streak"],
  ["Home dashboard", "dash.studySub", "Small daily steps get the selection."], ["Home dashboard", "dash.live", "Today's live test"], ["Home dashboard", "dash.liveNone", "No live test right now"],
  ["Home dashboard", "dash.liveNoneSub", "New tests are added every week."], ["Home dashboard", "dash.liveBtn0", "See live tests"], ["Home dashboard", "dash.liveBtn", "▶ Start test"],
  ["Home dashboard", "dash.prog", "Notes progress"], ["Home dashboard", "dash.progDone", "{done} of {total} chapters done"], ["Home dashboard", "dash.cont", "Continue reading"],
  ["Home dashboard", "dash.contNone", "Start with Indian Polity"], ["Home dashboard", "dash.contNoneSub", "Chapter-wise notes with memory tricks and a quick check."],
  ["Home dashboard", "dash.contBtn0", "Open notes"], ["Home dashboard", "dash.contBtn", "Continue →"], ["Home dashboard", "dash.contHere", "you stopped here"],
  ["Jobs page", "jobs.title", "Jobs update"], ["Jobs page", "jobs.sub", "Latest govt jobs, admit cards, results and exam dates – with official links"],
  ["Jobs page", "jobs.search", "Search jobs, admit cards, results…"], ["Jobs page", "jobs.all", "All"], ["Jobs page", "jobs.boxJob", "Latest jobs"], ["Jobs page", "jobs.boxAdmit", "Admit card"],
  ["Jobs page", "jobs.boxResult", "Result & answer key"], ["Jobs page", "jobs.empty", "No update in this list right now. Official notices are published on ssc.gov.in."], ["Jobs page", "jobs.cal", "Exam calendar"], ["Jobs page", "jobs.calSub", "Important dates, soonest first"],
  ["Jobs page", "jobs.calEmpty", "No upcoming date is listed right now. SSC publishes its exam calendar on ssc.gov.in."], ["Jobs page", "jobs.back", "← All job updates"], ["Jobs page", "jobs.dates", "Important dates"], ["Jobs page", "jobs.details", "Details"],
  ["Jobs page", "jobs.links", "Important links"], ["Jobs page", "jobs.lastDate", "Last date"], ["Jobs page", "jobs.warn", "Always check the official notification before applying. Dates and details can change."],
  ["Courses", "crs.full", "Complete course"], ["Courses", "crs.subject", "Subject course"], ["Courses", "crs.free", "Free"], ["Courses", "crs.joined", "✓ Joined"],
  ["Courses", "crs.fAll", "All courses"], ["Courses", "crs.fFull", "Complete courses"], ["Courses", "crs.fSubject", "Subject courses"], ["Courses", "crs.fMine", "My courses"],
  ["Courses", "crs.joinFree", "Join free"], ["Courses", "crs.enroll", "Enroll now"], ["Courses", "crs.demo", "Free demo lessons are open – try before you join."],
  ["Courses", "crs.payMsg", "Online payment is starting soon. Follow @SSCAspirants_Official for the launch."], ["Courses", "crs.login", "Please log in to join."],
  ["Courses", "crs.youJoined", "✓ You have joined"], ["Courses", "crs.tabLessons", "Lessons"], ["Courses", "crs.tabLive", "Live classes"], ["Courses", "crs.tabAbout", "About"],
  ["Courses", "crs.markDone", "Mark as done"], ["Courses", "crs.done", "✓ Done"], ["Courses", "crs.next", "Next ›"], ["Courses", "crs.locked", "Join the course to open this lesson"],
  ["Courses", "crs.videoSoon", "Video will be added to this lesson"], ["Courses", "crs.readNotes", "Read notes"], ["Courses", "crs.startTest", "Start test"], ["Courses", "crs.openPdf", "Open PDF"],
  ["Notes page", "note.en", "English"], ["Notes page", "note.hi", "हिन्दी"],
  ["Doubts & revision", "dbt.title", "💬 Ask a doubt"], ["Doubts & revision", "dbt.sub", "Stuck somewhere? Ask here – the subject teacher will answer."], ["Doubts & revision", "dbt.ph", "Write your doubt clearly…"],
  ["Doubts & revision", "dbt.btn", "Ask doubt"], ["Doubts & revision", "dbt.mine", "Your doubts here"], ["Doubts & revision", "dbt.wait", "⏳ Waiting for the teacher's answer"],
  ["Doubts & revision", "dbt.sent", "Sent! You'll see the answer here."], ["Doubts & revision", "dbt.login", "Please log in to ask a doubt."],
  ["Doubts & revision", "rev.add", "☆ Add to revision list"], ["Doubts & revision", "rev.in", "★ In your revision list"], ["Doubts & revision", "note.finish", "Finished this chapter?"],
  ["Doubts & revision", "note.complete", "✓ Mark as complete"], ["Doubts & revision", "note.undo", "↺ Mark as not complete"], ["Doubts & revision", "note.completed", "✓ You have completed this chapter."],
  ["Test screen", "test.online", "SSCAspirants_Official · Online Examination"], ["Test screen", "test.system", "System Name:"], ["Test screen", "test.cand", "Candidate Name"], ["Test screen", "test.subject", "Subject"],
  ["Test screen", "test.roll", "Roll No."], ["Test screen", "test.login", "Login"], ["Test screen", "test.noRank", "Your score, answers and solutions are above. Rank and percentile could not load – check your internet and open this result again."], ["Test screen", "test.practice", "Practice mode – no password needed."], ["Test screen", "test.signin", "Sign In"],
  ["Test screen", "test.thisTest", "This test"], ["Test screen", "test.agree", "I have read the instructions and I am ready to begin."], ["Test screen", "test.begin", "I am ready to begin"],
  ["Test screen", "test.ins", "Instructions"], ["Test screen", "test.qp", "Question Paper"], ["Test screen", "test.pause", "Pause"], ["Test screen", "test.fs", "Full screen"],
  ["Test screen", "test.markNext", "Mark for Review & Next"], ["Test screen", "test.clear", "Clear Response"], ["Test screen", "test.back", "Back"], ["Test screen", "test.saveNext", "Save & Next"],
  ["Test screen", "test.submitTest", "Submit test"], ["Test screen", "test.submitSec", "Submit section & next"], ["Test screen", "test.keep", "Keep working"],
  ["Test screen", "test.nv", "Not visited"], ["Test screen", "test.na", "Not answered"], ["Test screen", "test.a", "Answered"], ["Test screen", "test.m", "Marked for review"],
  ["Test screen", "test.am", "Answered & marked for review (will be evaluated)"]
];
(function () {
  const S = window.SITE || {}, L = S.labels || {}, D = {};
  window.SSC_LABEL_DEFS.forEach(([, k, v]) => D[k] = v);
  // SSCL("key", { n: 3 }) → the owner's text (or the default), with {n} filled in
  window.SSCL = (k, vars) => { let s = (L[k] != null && L[k] !== "" ? L[k] : D[k] != null ? D[k] : k) + ""; if (vars) s = s.replace(/\{(\w+)\}/g, (m, x) => vars[x] != null ? vars[x] : m); return s; };
  window.SSCLabels = root => (root || document).querySelectorAll("[data-l]").forEach(el => { const v = SSCL(el.dataset.l); if (el.dataset.lAttr) el.setAttribute(el.dataset.lAttr, v); else el.textContent = v; });
  // colours and fonts (light mode; exam colours also in dark mode)
  const T = S.theme || {}, hex = c => /^#[0-9a-f]{6}$/i.test(c || "") ? c : "";
  const FONT_OK = ["Plus Jakarta Sans", "Mukta", "Inter", "Poppins", "Hind", "Roboto", "Open Sans", "Lato", "Nunito", "Noto Sans", "Baloo 2", "Montserrat", "Rubik"];
  let css = "";
  const light = { pri: "--pri", gold: "--gold", bg: "--bg", ink: "--ink" }, both = { ans: "--ans", nans: "--nans", mrk: "--mrk" };
  const lv = Object.entries(light).filter(([k]) => hex(T[k])).map(([k, v]) => `${v}:${T[k]}`), bv = Object.entries(both).filter(([k]) => hex(T[k])).map(([k, v]) => `${v}:${T[k]}`);
  const lum = c => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
  if (hex(T.pri)) lv.push(`--pri-soft:${T.pri}1f`, `--pri-d:color-mix(in srgb,${T.pri} 62%,#000000)`);
  // "Side menu" colour: the side menu itself; a dark one also colours the top bars of the test screens
  if (hex(T.side)) { const dk = lum(T.side) < .55;
    lv.push(`--menu:${T.side}`, `--menu-ink:${dk ? "#E4E2FA" : "#2A2560"}`, `--menu-head:${dk ? "#FFFFFF" : "#1A1640"}`, `--menu-hover:${dk ? `color-mix(in srgb,${T.side} 75%,#ffffff)` : `color-mix(in srgb,${T.side} 88%,#4F3BD9)`}`, `--menu-hover-ink:${dk ? "#FFFFFF" : "#2A2560"}`);
    if (dk) lv.push(`--side:${T.side}`, `--side-active:color-mix(in srgb,${T.side} 75%,#ffffff)`); }
  if (lv.length) css += `:root{${lv.join(";")}}`;
  if (bv.length) css += `:root,html[data-read="dark"]{${bv.join(";")}}`;
  const fonts = [T.font, T.head].filter(f => FONT_OK.includes(f) && !/^(Plus Jakarta Sans|Mukta)$/.test(f));
  if (fonts.length) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?" + fonts.map(f => "family=" + f.replace(/ /g, "+") + ":wght@400;500;600;700").join("&") + "&display=swap"; document.head.appendChild(l); }
  // fonts work through --fb (text) and --fh (headings); Mukta stays as the Hindi font
  const fv = [];
  if (FONT_OK.includes(T.font)) fv.push(`--fb:"${T.font}","Mukta",system-ui,sans-serif`);
  if (FONT_OK.includes(T.head)) fv.push(`--fh:"${T.head}","Mukta",sans-serif`);
  if (fv.length) css += `:root{${fv.join(";")}}`;
  if (css) { const st = document.createElement("style"); st.id = "ssc-theme"; st.textContent = css; document.head.appendChild(st); }
  // notes page width: full (whole screen), wide, or reading (narrow). Admin → Website → Notes page
  document.documentElement.dataset.nw = (((window.SITE || {}).notesPage || {}).width) || "full";
  window.SSC_FONTS = FONT_OK;
})();
(function () {
  const IG = "https://www.instagram.com/sscaspirants_official/";
  // Home page FAQ (Admin → Website → Home page: FAQ and student reviews can change it)
  window.SSC_FAQ_DEF = [
    { q: "Is SSCAspirants_Official free?", a: "Yes. Everything on the website is free – notes, mock tests, test series, practice and all free resources. There is no payment anywhere." },
    { q: "Do I need to create an account?", a: (window.SITE && window.SITE.accounts && window.SITE.accounts.students === true) ? "Only to attempt tests. Notes, exam guides, jobs updates and all free resources open without logging in. Log in (or create a free account) when you start a test, so your score, rank and solutions are saved." : "No. Everything opens without logging in." },
    { q: "Are the mock tests like the real SSC exam?", a: "Yes. Tests open in the real exam screen – question palette, timer, mark for review, sections and the same marking (with negative marks) as the exam." },
    { q: "How are my rank and percentile calculated?", a: "From the first attempt of every student who took the same test on this website. A reattempt shows the rank that score would get." },
    { q: "Are notes and tests available in Hindi?", a: "Where a Hindi version has been added, use the English / हिन्दी button on the note or test to switch." },
    { q: "Can I use it on my phone?", a: "Yes. It works in any phone browser. You can also install it like an app: open the browser menu and tap 'Install app' or 'Add to Home screen'." },
    { q: "Where do exam dates and job updates come from?", a: "Only from official notices of SSC and other government departments, with the official link." }];
  const NAV = window.SSC_NAV_DEF = [
    ["home.html", "Home", "home", '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ["jobs.html", "Jobs Update", "jobs", '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'],
    ["courses.html", "Courses", "courses", '<path d="M2 8l10-5 10 5-10 5z"/><path d="M6 10v5c0 2 3 4 6 4s6-2 6-4v-5M22 8v6"/>'],
    ["series.html", "Test Series", "series", '<path d="M4 4h12v16H4zM8 4v16M16 7h4v13h-4"/>'],
    ["practice.html", "Practice", "practice", '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'],
    ["live-tests.html", "Live Tests", "live", '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a12 12 0 0 0 0 17M20.5 3.5a12 12 0 0 1 0 17"/>'],
    ["notes.html", "Notes", "notes", '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>'],
    ["typing-test.html", "Typing Test", "typing", '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>'],
    ["rank-calculator.html", "Rank Calculator", "rank", '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h2M14 19h2"/>'],
    ["free.html", "Free Resources", "free", '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>'],
    ["my-progress.html", "My Progress", "progress", '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>'],
    ["leaderboard.html", "Leaderboard", "leaderboard", '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'],
    ["about.html", "About", "about", '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>']
  ];
  // subjects/chapters hidden in Admin → Website are left out everywhere students look
  if (window.SUBJECTS && !/^(admin|admin-team|slide-editor|docs-editor|anim-editor)(\.html)?$/.test(location.pathname.split("/").pop()))
    window.SUBJECTS = window.SUBJECTS.filter(s => !s.hide).map(s => ({ ...s, chapters: s.chapters.filter(c => !c.hide) }));
  // menu changes made in Admin → Website (labels, hide, order, extra links)
  const SITE = window.SITE || {}, SH = SITE.shell || {};
  // Student accounts (Admin → Website → Student accounts). Off = no student login or sign-up anywhere;
  // everything is open, and the features that need an account are hidden.
  const ACC_ON = !!(SITE.accounts && SITE.accounts.students === true);
  window.SSC_ACC_ON = ACC_ON; document.documentElement.classList.toggle("no-acc", !ACC_ON);
  // Admin → Website → "Free website & sections": Courses shown only when switched on; everything free (default)
  const COURSES_ON = !!(SITE.courses && SITE.courses.on === true), ALL_FREE = SITE.allFree !== false;
  window.SSC_COURSES_ON = COURSES_ON; window.SSC_ALL_FREE = ALL_FREE;
  const LINK_IC = '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>';
  const navItems = () => {
    const nv = SH.nav || {};
    let list = NAV.map(([h, n, id, ic]) => ({ h, n: (nv[h] && nv[h].label) || n, id, ic, hide: (nv[h] && nv[h].hide) || (!ACC_ON && id === "leaderboard") || (!COURSES_ON && id === "courses") }));
    (SH.links || []).forEach(l => list.push({ h: l.href, n: l.label, id: "", ic: LINK_IC, hide: l.hide, ext: /^https?:/i.test(l.href) }));
    if (SH.navOrder) list.sort((a, b) => { const ia = SH.navOrder.indexOf(a.h), ib = SH.navOrder.indexOf(b.h); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    return list.filter(x => !x.hide);
  };
  const shownExams = () => (window.EXAMS || []).filter(e => !e.hide);
  const svg = (p, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const store = {
    get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // ---- reading mode + text size (eye comfort) ----
  const root = document.documentElement;
  let read = store.get("ssc-read", "light") === "dark" ? "dark" : "light";
  let scale = parseFloat(store.get("ssc-scale", "1")) || 1;
  const applyRead = () => { root.dataset.read = read; root.style.setProperty("--scale", scale); };
  applyRead();

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // text typed in "Edit page" keeps only simple formatting (no scripts or styles)
  const KEEP = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, SPAN: 1, SMALL: 1, SUP: 1, SUB: 1, A: 1, S: 1, MARK: 1, WBR: 1 };
  function clean(html) {
    const d = new DOMParser().parseFromString("<div>" + (html || "") + "</div>", "text/html"), root = d.body.firstChild;
    const walk = el => [...el.children].forEach(n => {
      if (!KEEP[n.tagName]) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|IMG|FORM|INPUT)$/i.test(n.tagName)) { n.remove(); return; } walk(n); n.replaceWith(...n.childNodes); return; }
      [...n.attributes].forEach(a => { const v = a.value.trim(); if (a.name === "class" && /^[\w -]*$/.test(v)) return; if (a.name === "href" && /^(https?:\/\/|[\w./#?=&-]+$)/i.test(v) && !/^javascript:/i.test(v)) return; if ((a.name === "target" && v === "_blank") || (a.name === "rel" && v === "noopener")) return; n.removeAttribute(a.name); });
      walk(n);
    });
    walk(root); return root.innerHTML;
  }
  const page = document.body.dataset.page || "";
  const title = document.body.dataset.title || "SSCAspirants_Official";
  const content = document.getElementById("content");
  SSCLabels();
  if (!content || document.body.dataset.shell === "off") { window.SSC = { store, svg, esc, applyRead }; return; }

  // ---- build the shell ----
  const shell = document.createElement("div");
  shell.className = "shell";
  shell.innerHTML = `
    <aside id="side" aria-label="Main menu">
      <a class="brand" href="home.html"><img src="assets/logo-128.webp" width="58" height="58" alt="" decoding="async"><span><b data-shell="brand">${SH.brand ? esc(SH.brand) : "SSCAspirants<wbr>_Official"}</b></span></a>
      <nav aria-label="Main">${navItems().map(x =>
        `<a class="side-link" href="${esc(x.h)}"${x.id && x.id === page ? ' aria-current="page"' : ""}${x.ext ? ' target="_blank" rel="noopener"' : ""}>${svg(x.ic)}<span>${esc(x.n)}</span></a>`).join("")}</nav>
      <div id="sideAcct"></div>
      <a class="side-ig" href="${IG}" target="_blank" rel="noopener">${svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>')}Follow on Instagram</a>
    </aside>
    <div class="overlay" id="overlay"></div>
    <div class="main">
      <header class="top" style="position:sticky">
        <button class="icon-btn" id="ham" type="button" aria-label="Open or close menu" aria-controls="side" aria-expanded="true">${svg('<path d="M4 6h16M4 12h16M4 18h16"/>')}<span class="ham-label">Menu</span></button>
        ${page === "home" ? "" : `<button class="icon-btn nav-ic" id="backNav" type="button" aria-label="Back" title="Back">${svg('<path d="M15 18l-6-6 6-6"/>')}</button>
        <a class="icon-btn nav-ic" id="homeNav" href="home.html" aria-label="Home" title="Home">${svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>')}</a>`}
        <h1>${title}</h1>
        <button class="icon-btn only-compact" id="searchBtn" type="button" aria-label="Search" aria-expanded="false">${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>')}</button>
        <button class="icon-btn only-compact" id="readBtn" type="button" aria-label="Reading mode and text size" aria-expanded="false" title="Light / dark and text size">${svg('<path d="M3 19l5-13 5 13M4.8 14.5h6.4"/><path d="M15 19l3-8 3 8M15.9 16.5h4.2"/>', 22)}</button>
        <label class="search" for="q">${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 18)}
          <input id="q" type="search" placeholder="Search notes, tests, jobs" autocomplete="off"></label>
        <div class="read-ctl">
          <div class="theme-sw" role="group" aria-label="Reading mode">
            <button type="button" data-read="light" title="Light mode" aria-label="Light mode">${svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 18)}<span class="lbl">Light</span></button>
            <button type="button" data-read="dark" title="Dark mode – for night" aria-label="Dark mode">${svg('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', 18)}<span class="lbl">Dark</span></button>
          </div>
          <div class="size-ctl" role="group" aria-label="Text size">
            <button type="button" id="smaller" title="Smaller text" aria-label="Smaller text"><span class="a-sm">A</span><span class="pm">−</span></button>
            <button type="button" id="bigger" title="Bigger text" aria-label="Bigger text"><span class="a-lg">A</span><span class="pm">+</span></button>
          </div>
        </div>
        <a class="avatar" id="avatar" href="account.html" hidden aria-label="Account details"></a>
        <div class="results" id="results" role="listbox" aria-label="Search results"></div>
      </header>
    </div>`;
  // "Install app" appears in the menu when the browser allows installing
  const addInstall = () => { if (!window.__installEvt || document.getElementById("installApp")) return;
    const a = document.createElement("button"); a.type = "button"; a.id = "installApp"; a.className = "side-link"; a.style.cssText = "border:0;background:#ffffff14;width:100%;text-align:left;font:inherit;cursor:pointer;margin-top:8px";
    a.innerHTML = svg('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M12 6v8M9 11l3 3 3-3"/>') + "<span>Install app</span>";
    a.onclick = async () => { const ev = window.__installEvt; if (!ev) return; ev.prompt(); try { await ev.userChoice; } catch (e) {} window.__installEvt = null; a.remove(); };
    const ig = shell.querySelector(".side-ig"); ig.parentNode.insertBefore(a, ig); };
  document.addEventListener("ssc-installable", addInstall); setTimeout(addInstall, 0);
  const main = shell.querySelector(".main");
  document.body.insertBefore(shell, document.body.firstChild);
  // ---- notice bar (Admin → Website → Notice bar) ----
  const NB = SITE.notice;
  if (NB && NB.on && NB.text) { const k = "ssc-nb:" + [...NB.text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
    if (store.get(k, "") !== "x") { const d = document.createElement("div"); d.className = "notice-bar nb-" + (/^(gold|red|green)$/.test(NB.tone) ? NB.tone : "blue"); d.setAttribute("role", "status");
      const lk = NB.link && /^(https?:\/\/|[\w./#?=&-]+$)/i.test(NB.link) ? NB.link : "";
      d.innerHTML = `<span>📢 ${esc(NB.text)}</span>${lk ? `<a href="${esc(lk)}"${/^https?:/i.test(lk) ? ' target="_blank" rel="noopener"' : ""}>${esc(NB.btn || "See more")} →</a>` : ""}<button type="button" aria-label="Close notice">✕</button>`;
      d.querySelector("button").onclick = () => { store.set(k, "x"); d.remove(); }; main.appendChild(d); } }
  main.appendChild(content);
  // ---- footer: about the website, exams, study links, free tools, website & legal links ----
  // Links follow the menu (a page hidden in Admin → Website → Menu is hidden here too); the two text lines
  // at the bottom can be changed with ✎ Edit page.
  const foot = document.createElement("footer");
  foot.className = "foot foot-big"; foot.id = "about";
  const hiddenH = new Set(NAV.map(([h, , id]) => h).filter(h => !navItems().some(x => x.h === h)));
  const fl = (h, n) => hiddenH.has(h) ? "" : `<li><a href="${esc(h)}">${esc(n)}</a></li>`;
  const fcol = (t, items) => { const li = items.join(""); return li ? `<div class="fcol"><h3>${esc(t)}</h3><ul>${li}</ul></div>` : ""; };
  const navName = h => (navItems().find(x => x.h === h) || {}).n;
  const yr = new Date().getFullYear();
  foot.innerHTML = `<div class="foot-grid">
      <div class="fcol fbrand"><a class="fb-logo" href="home.html"><img src="assets/logo-128.webp" width="44" height="44" alt="" loading="lazy" decoding="async"><b>SSCAspirants_Official</b></a>
        <p>Free chapter-wise notes, mock tests in the real exam interface, test series and study tools for SSC CGL, CHSL, MTS, GD, CPO, Stenographer, Selection Post, JE and Delhi Police exams – in English and Hindi.</p>
        <p class="fb-free">✓ Everything is free</p>
        <a class="fb-ig" href="${IG}" target="_blank" rel="noopener">${svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>', 18)}@sscaspirants_official</a></div>
      ${fcol("Exams", shownExams().slice(0, 12).map(e => `<li><a href="${esc(e.page || "exam.html?e=" + encodeURIComponent(e.id))}">${esc(e.name)}</a></li>`))}
      ${fcol("Study", [fl("notes.html", navName("notes.html") || "Notes"), fl("series.html", navName("series.html") || "Test Series"), fl("live-tests.html", navName("live-tests.html") || "Live Tests"), fl("practice.html", navName("practice.html") || "Practice"),
        COURSES_ON ? fl("courses.html", navName("courses.html") || "Courses") : "", `<li><a href="papers.html">Previous Year Papers</a></li>`, `<li><a href="exam-guide.html">Exam Guides</a></li>`, fl("jobs.html", navName("jobs.html") || "Jobs Update"), `<li><a href="current-affairs.html">Current Affairs</a></li>`])}
      ${fcol("Free tools", [fl("rank-calculator.html", "Rank Calculator"), `<li><a href="age-calculator.html">Age Calculator</a></li>`, `<li><a href="salary-calculator.html">Salary Calculator</a></li>`, fl("typing-test.html", "Typing Test"),
        `<li><a href="calculation-booster.html">Calculation Booster</a></li>`, `<li><a href="study-planner.html">Study Planner</a></li>`, `<li><a href="calendar.html">Exam Calendar</a></li>`, `<li><a href="cutoffs.html">Previous Cut-offs</a></li>`, fl("free.html", "All Free Resources")])}
      ${fcol("Website", [`<li><a href="about.html">About Us</a></li>`, `<li><a href="contact.html">Contact Us</a></li>`, `<li><a href="privacy.html">Privacy Policy</a></li>`, `<li><a href="terms.html">Terms of Use</a></li>`,
        `<li><a href="disclaimer.html">Disclaimer</a></li>`, `<li><a href="copyright.html">Copyright Notice</a></li>`, `<li><a href="sitemap.xml">Sitemap</a></li>`])}
    </div>
    <div class="foot-bottom">
      <span data-shell="foot1">${SH.foot1 != null ? clean(SH.foot1) : `© ${yr} SSCAspirants_Official. All rights reserved. · No excuses. Only selection.`}</span>
      <span data-shell="foot2">${SH.foot2 != null ? clean(SH.foot2) : `All notes, questions, solutions and designs on this website are our own work and are protected by copyright. Copying, re-uploading, selling or sharing them anywhere without written permission is not allowed. <a href="copyright.html">Read more</a>`}</span>
      <span class="foot-note">SSCAspirants_Official is an independent website. It is not connected with the Staff Selection Commission (SSC), Delhi Police or any government department. Always check official notices on <a href="https://ssc.gov.in" target="_blank" rel="noopener">ssc.gov.in</a>.</span>
    </div>`;
  main.appendChild(foot);

  // ---- exam boxes everywhere come from data/exams.js (Admin → Website → Exams), with their icons ----
  const examSub = e => { const T = window.SSCTiers ? SSCTiers(e) : e.tiers || [], n = T.map(t => t.name);
    const tiers = n.length > 1 ? (n.every(x => /^Tier\s*/i.test(x)) ? "Tier " + n.map(x => x.replace(/^Tier\s*/i, "")).join(" & ") : n.join(" & ")) : "";
    return [e.card || e.level || "", tiers].filter(Boolean).join(" · "); };
  const examHref = e => e.page || "exam.html?e=" + encodeURIComponent(e.id);
  window.SSC_examHref = examHref;
  // exams with a "group" (e.g. Delhi Police) get their own section after this one where the grid has data-groups
  document.querySelectorAll("[data-exams]").forEach(g => {
    const T = window.TESTS || {}, withN = g.dataset.exams === "count", grouped = g.hasAttribute("data-groups");
    const card = e => { const n = withN ? Object.values(T).filter(t => t && t.exam === e.id && !t.soonLock).length : 0;
      return `<a class="exam" href="${esc(examHref(e))}">${SSCIcons.exam(e, 54)}<span><b>${esc(e.name)}</b><span>${esc(examSub(e))}</span>${withN ? `<span class="ex-count">${n ? n + (n === 1 ? " test" : " tests") : "Pattern & syllabus"}</span>` : ""}</span></a>`; };
    if (grouped) { const all = shownExams(), groups = [...new Set(all.map(e => e.group).filter(Boolean))], sec = g.closest("section") || g;
      g.innerHTML = all.filter(e => !e.group).map(card).join("");
      document.querySelectorAll("[data-exgroup]").forEach(x => x.remove());
      groups.reverse().forEach(name => { const s = document.createElement("section"); s.dataset.exgroup = name;
        s.innerHTML = `<div class="sec-head"><h2>${esc(name)}</h2><p>${esc(name)} exams conducted by SSC – each has its own series</p></div><div class="grid">${all.filter(e => e.group === name).map(card).join("")}</div>`;
        sec.after(s); });
      return; }
    g.innerHTML = shownExams().map(e => { const n = withN ? Object.values(T).filter(t => t && t.exam === e.id && !t.soonLock).length : 0;
      return `<a class="exam" href="${esc(examHref(e))}">${SSCIcons.exam(e, 54)}<span><b>${esc(e.name)}</b><span>${esc(examSub(e))}</span>${withN ? `<span class="ex-count">${n ? n + (n === 1 ? " test" : " tests") : "Pattern & syllabus"}</span>` : ""}</span></a>`; }).join("");
  });
  // ---- join buttons (Admin → Website → Join / notify buttons) where a page has <div data-join> ----
  const JN = SITE.join || {}, okJ = (u, re) => re.test(u || "");
  document.querySelectorAll("[data-join]").forEach(el => {
    const wa = okJ(JN.whatsapp, /^https:\/\/(chat\.whatsapp\.com|whatsapp\.com|www\.whatsapp\.com|wa\.me)\/[^\s"'<>]+$/i) ? JN.whatsapp : "", tg = okJ(JN.telegram, /^https:\/\/(t\.me|telegram\.me)\/[^\s"'<>]+$/i) ? JN.telegram : "";
    if (!wa && !tg) { el.remove(); return; }
    el.className = "card join-box"; el.innerHTML = `<b>🔔 ${esc(JN.text || "Get new tests, notes and job alerts first")}</b><span class="join-btns">${wa ? `<a class="btn join-wa" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${tg ? `<a class="btn join-tg" href="${esc(tg)}" target="_blank" rel="noopener">Telegram</a>` : ""}</span>`;
  });
  document.querySelectorAll("[data-exic]").forEach(el => { const e = (window.EXAMS || []).find(x => x.id === el.dataset.exic); if (e) el.outerHTML = SSCIcons.exam(e, +el.dataset.size || 54); });
  document.querySelectorAll("[data-subic]").forEach(el => { const x = (window.SUBJECTS || []).find(y => y.id === el.dataset.subic); el.outerHTML = SSCIcons.subject(x || { id: el.dataset.subic }, +el.dataset.size || 40); });

  // ---- page edits made with "✎ Edit page" (stored in data/site.js) ----
  const pageId = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") || "index";
  const DYN = new Set(["liveTests", "whatsNew", "subs", "chaps", "list", "note", "pyqList", "slideBox"]);
  const SKIP = /^(STYLE|SCRIPT|SVG|SELECT|OPTION|INPUT|TEXTAREA|NOSCRIPT|TEMPLATE|IMG|path|circle|rect)$/i;
  const isDyn = el => { for (let n = el; n && n !== content; n = n.parentElement) if ((n.id && DYN.has(n.id)) || n.hasAttribute("data-dyn")) return true; return false; };
  const keyOf = el => { const p = []; for (let n = el; n && n !== content; n = n.parentElement) { const same = [...n.parentElement.children].filter(x => x.tagName === n.tagName); p.unshift(n.tagName.toLowerCase() + (same.length > 1 ? same.indexOf(n) : "")); } return p.join("/"); };
  const hasText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
  const ED = { page: pageId, texts: [], imgs: [], links: [], blocks: [], pristine: {}, clean, esc, SITE };
  if (!/^(admin|admin-team)$/.test(pageId) && !window.SSCExam) {
    (function collect(el) { [...el.children].forEach(c => {
      if (SKIP.test(c.tagName) || (c.id && DYN.has(c.id)) || c.hasAttribute("data-dyn")) { if (c.tagName === "IMG" && !isDyn(c)) ED.imgs.push(c); return; }
      if (hasText(c) && c.tagName !== "BUTTON") { ED.texts.push(c); return; }
      collect(c);
    }); })(content);
    content.querySelectorAll("a[href]").forEach(a => { if (!isDyn(a)) ED.links.push(a); });
    ED.blocks = [...content.children].filter(c => !/^(STYLE|SCRIPT)$/.test(c.tagName));
    ED.texts.forEach(el => { const k = keyOf(el); el.dataset.k = k; ED.pristine[k] = el.innerHTML; });
    ED.imgs.forEach(el => { const k = "img:" + keyOf(el); el.dataset.k = k; ED.pristine[k] = el.getAttribute("src"); });
    ED.links.forEach(el => { const k = "a:" + keyOf(el); el.dataset.ka = k; ED.pristine[k] = el.getAttribute("href"); });
    ED.blocks.forEach(el => el.dataset.b = "b:" + keyOf(el));
    const P = (SITE.pages || {})[pageId];
    if (P) applyPage(P);
  }
  function customBlock(c) {
    const el = document.createElement("section"); el.className = "custom-block"; el.dataset.b = "c:" + c.id; el.dataset.custom = c.id;
    const pic = c.img && /^(https:\/\/|assets\/)/i.test(c.img) ? `<img src="${esc(c.img)}" alt="${esc(c.alt || "")}" data-cimg style="max-width:100%;border-radius:14px;display:block">` : "";
    const btn = c.btn ? `<a class="btn btn-pri" data-cbtn href="${esc(/^(https?:\/\/|[\w./#?=&-]+$)/i.test(c.link || "") ? c.link : "#")}"${/^https?:/i.test(c.link || "") ? ' target="_blank" rel="noopener"' : ""}>${esc(c.btn)}</a>` : "";
    el.innerHTML = `${c.title != null ? `<div class="sec-head"><h2 data-ctitle>${clean(c.title)}</h2></div>` : ""}<div class="card" style="display:flex;flex-wrap:wrap;gap:18px;align-items:center">
      ${c.type === "picture" || c.type === "both" ? `<div style="flex:1 1 260px">${pic}</div>` : ""}
      ${c.type !== "picture" ? `<div style="flex:2 1 300px"><div data-chtml>${clean(c.html || "")}</div>${btn ? `<p style="margin:14px 0 0">${btn}</p>` : ""}</div>` : (btn ? `<p style="margin:0">${btn}</p>` : "")}</div>`;
    return el;
  }
  function applyPage(P) {
    ED.texts.forEach(el => { const v = (P.t || {})[el.dataset.k]; if (v != null) el.innerHTML = clean(v); });
    ED.imgs.forEach(el => { const v = (P.img || {})[el.dataset.k]; if (v && /^(https:\/\/|assets\/)/i.test(v)) el.src = v; });
    ED.links.forEach(el => { const v = (P.href || {})[el.dataset.ka]; if (v && /^(https?:\/\/|[\w./#?=&-]+$)/i.test(v)) el.setAttribute("href", v); });
    (P.add || []).forEach(c => content.appendChild(customBlock(c)));
    const all = [...content.querySelectorAll(":scope > [data-b]")];
    if (P.order && P.order.length) { const byKey = {}; all.forEach(b => byKey[b.dataset.b] = b);
      P.order.forEach(k => byKey[k] && content.appendChild(byKey[k])); all.forEach(b => { if (!P.order.includes(b.dataset.b)) content.appendChild(b); }); }
    all.forEach(b => { if ((P.hide || []).includes(b.dataset.b)) { b.hidden = true; b.dataset.hiddenBlock = "1"; } });
  }
  ED.customBlock = customBlock;

  // ---- headings, tabs, sub-tabs and rows drawn from data (lists, cards, exam tabs): renamed or hidden with ✎ Edit page ----
  // data/site.js → pages[<page>].ren { "original text": "new text" } and pages[<page>].hideT ["original text"]
  // (exam pages: pages.__exam for all exams, pages["__exam:<id>"] for one exam)
  const DL_SEL = "h1,h2,h3,h4,[role=tab],[data-sub],.sec-head p,.topic b,.test>b,.card>b,.tc-title,summary";
  const exId = () => window.SSCExam ? window.SSCExam.ex.id : "";
  const dlCfgs = () => { const c = window.SSCDynCfg; if (c) return [c.page, c.all].filter(Boolean);
    const S = SITE.pages || {}, e = exId(); return e ? [S["__exam:" + e], S.__exam].filter(Boolean) : [S[pageId]].filter(Boolean); };
  const tnOf = el => [...el.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim());
  const dlOrig = el => { if (el.dataset.dlo != null) return el.dataset.dlo; const t = tnOf(el); return el.dataset.dlo = t ? t.nodeValue.trim() : ""; };
  // what "hide" removes: a list row / card, a heading's whole section, a group heading with its list
  function dlTargets(el) {
    if (el.matches(".topic b,.test>b,.card>b,.tc-title")) return [el.closest(".topic,.test,.card")];
    if (el.matches("[role=tab],[data-sub]")) return [el];
    const sh = el.closest(".sec-head");
    if (sh) { const sec = sh.parentElement; return sec && sec.tagName === "SECTION" && !sec.classList.contains("panel") && sec !== content && sec.firstElementChild === sh ? [sec] : [sh]; }
    if (/^H[34]$/.test(el.tagName)) { const out = [el]; let n = el.nextElementSibling; while (n && !/^H[1-4]$/.test(n.tagName) && !n.classList.contains("sec-head")) { out.push(n); n = n.nextElementSibling; } return out; }
    return [el];
  }
  function dlApply() {
    const C = dlCfgs(), ed = !!window.SSCEditing; if (!C.length && !ed) return;
    const ren = Object.assign({}, ...C.slice().reverse().map(c => c.ren || {})), hid = new Set(C.flatMap(c => c.hideT || []));
    content.querySelectorAll(DL_SEL).forEach(el => {
      if (el.dataset.k || el.closest(".ep-bar,.ep-tools,.ep-dlg,[data-av-row],.av-chip,.custom-block,[contenteditable=true],.x-tools,.x-body")) return;
      const o = dlOrig(el); if (!o) return;
      const want = ren[o] != null && ren[o] !== "" ? ren[o] : o, t = tnOf(el);
      if (t && t.nodeValue.trim() !== want) t.nodeValue = t.nodeValue.replace(t.nodeValue.trim(), want);
      const h = hid.has(o);
      dlTargets(el).forEach(x => { if (!x) return; if (ed) { x.classList.toggle("ep-hidden-l", h); if (x.dataset.dlHid) { x.hidden = false; delete x.dataset.dlHid; } } else if (h && !x.hidden) { x.hidden = true; x.dataset.dlHid = "1"; } });
      if (ed && !el.querySelector(":scope > .ep-pen")) { const pen = document.createElement("span"); pen.className = "ep-pen"; pen.textContent = "✎"; pen.title = "Rename or hide"; pen.dataset.pen = "1"; el.appendChild(pen); }
    });
  }
  let dlT = 0;
  new MutationObserver(m => { if (m.some(x => [...x.addedNodes].some(n => n.nodeType === 1 && !n.classList.contains("ep-pen")))) { cancelAnimationFrame(dlT); dlT = requestAnimationFrame(dlApply); } }).observe(content, { childList: true, subtree: true });
  dlApply();
  ED.dl = { apply: dlApply, orig: dlOrig, targets: dlTargets, exId };
  // exams hidden in Admin → Website disappear from the exam lists too
  (window.EXAMS || []).filter(e => e.hide).forEach(e => content.querySelectorAll(`a[href="${e.page}"]`).forEach(a => { if (a.classList.contains("exam")) a.hidden = true; }));

  // ---- a test always opens in its own tab, like the real exam window ----
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href^="test.html"]'); if (a && !a.target) { a.target = "_blank"; a.rel = "noopener"; } }, true);

  // ---- back: previous page on this site, otherwise the page this one belongs to ----
  const bk = document.getElementById("backNav");
  if (bk) bk.addEventListener("click", () => {
    let same = false; try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
    if (same && history.length > 1) history.back(); else location.href = document.body.dataset.back || "home.html";
  });

  // ---- hamburger: desktop collapses the menu, phone slides it in ----
  const ham = document.getElementById("ham"), side = document.getElementById("side");
  const mobile = () => window.matchMedia("(max-width:719px)").matches;
  // Home: the side menu stays open on computers and tablets (no hamburger); other pages remember open / closed
  const homeFixed = page === "home";
  if (homeFixed) document.body.classList.add("home-fixed");
  if (!homeFixed && !mobile() && store.get("ssc-nav", "open") === "closed") document.body.classList.add("nav-closed");
  const sync = () => ham.setAttribute("aria-expanded", mobile() ? document.body.classList.contains("nav-open") : !document.body.classList.contains("nav-closed"));
  ham.addEventListener("click", () => {
    if (mobile()) document.body.classList.toggle("nav-open");
    else if (homeFixed) return;
    else { document.body.classList.toggle("nav-closed"); store.set("ssc-nav", document.body.classList.contains("nav-closed") ? "closed" : "open"); }
    sync();
  });
  document.getElementById("overlay").addEventListener("click", () => { document.body.classList.remove("nav-open"); sync(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { document.body.classList.remove("nav-open"); sync(); } });
  sync();

  // ---- compact header (phones and tablets): search and reading controls open on tap ----
  const toggle = (cls, btn, focus) => {
    const on = !document.body.classList.contains(cls);
    document.body.classList.remove("show-search", "show-read");
    document.getElementById("searchBtn").setAttribute("aria-expanded", false);
    document.getElementById("readBtn").setAttribute("aria-expanded", false);
    if (on) { document.body.classList.add(cls); btn.setAttribute("aria-expanded", true); if (focus) focus.focus(); }
  };
  document.getElementById("searchBtn").addEventListener("click", e => toggle("show-search", e.currentTarget, document.getElementById("q")));
  document.getElementById("readBtn").addEventListener("click", e => toggle("show-read", e.currentTarget));
  document.addEventListener("keydown", e => { if (e.key === "Escape") document.body.classList.remove("show-search", "show-read"); });

  // ---- reading mode buttons ----
  const modeBtns = shell.querySelectorAll("[data-read]");
  const paintModes = () => modeBtns.forEach(b => b.setAttribute("aria-pressed", b.dataset.read === read));
  modeBtns.forEach(b => b.addEventListener("click", () => { read = b.dataset.read; store.set("ssc-read", read); applyRead(); paintModes(); }));
  paintModes();
  const size = d => { scale = Math.min(1.3, Math.max(0.9, Math.round((scale + d) * 100) / 100)); store.set("ssc-scale", scale); applyRead(); };
  document.getElementById("smaller").addEventListener("click", () => size(-0.05));
  document.getElementById("bigger").addEventListener("click", () => size(0.05));

  // ---- search everything: pages, exams, notes, tests, test series, free pages, GK, quizzes, blog, jobs ----
  //      (data files a page doesn't have are loaded the first time someone types in the search box)
  const q = document.getElementById("q"), res = document.getElementById("results");
  const NEED = [["subjects", "SUBJECTS"], ["notes", "NOTES"], ["tests", "TESTS"], ["series", "SERIES"], ["jobs", "JOBS"], ["guides", "GUIDES"], ["blog", "BLOG"], ["calendar", "CALENDAR"]];
  let loading = null;
  const loadAll = () => loading = loading || Promise.all(NEED.filter(([, v]) => !window[v]).map(([f]) => new Promise(ok => { const sc = document.createElement("script"); sc.src = "data/" + f + ".js" + (f === "tests" || f === "notes" ? "?lite=1" : ""); sc.onload = sc.onerror = ok; document.head.appendChild(sc); })));
  const index = () => {
    const T0 = new Date(Date.now() + 19800000).toISOString().slice(0, 10), items = [];
    navItems().forEach(n => items.push({ t: n.n, s: "Page", h: n.h, k: "Page" }));
    [["free.html", "Free resources"], ["calculation-booster.html", "Calculation booster – speed maths"], ["practice.html", "Practice questions"], ["papers.html", "Question papers (PDF)"], ["exam-guide.html", "Exam guides"], ["my-progress.html", "My progress"], ["calendar.html", "Exam calendar"], ["age-calculator.html", "Age calculator"], ["salary-calculator.html", "Salary calculator"], ["typing-test.html", "Typing test"], ["current-affairs.html", "Current affairs"], ["cutoffs.html", "Cut-offs"], ["physical-test.html", "Physical test"]]
      .forEach(([h, t]) => items.push({ t, s: "Free resource", h, k: "Page" }));
    shownExams().forEach(e => items.push({ t: e.name, s: (e.full || "") + " · pattern, test series", h: examHref(e), k: "Exam" }));
    (window.SUBJECTS || []).forEach(sub => sub.chapters.forEach(c => items.push({ t: c.title, s: sub.name + (c.sub ? " · " + c.sub : ""), h: (window.NOTES && window.NOTES[c.id]) || c.ready ? "note.html?id=" + c.id : "notes.html#" + sub.id, k: "Notes" })));
    Object.entries(window.TESTS || {}).forEach(([id, t]) => { if (t && t.title) items.push({ t: t.title, s: (t.type || "Test") + " · " + (t.questions || []).length + " questions", h: "test.html?id=" + encodeURIComponent(id), k: "Test" }); });
    ((window.SERIES || {}).list || []).forEach(x => { if (x && !x.hide) items.push({ t: x.title, s: "Test series", h: window.SSCExamUrl(x.exam), k: "Series" }); });
    (window.JOBS || []).forEach(j => { if (j && !j.hide) items.push({ t: j.title, s: "Jobs update", h: "jobs.html", k: "Job" }); });
    (window.GUIDES || []).forEach(g => { if (g && !g.hide) items.push({ t: g.name + " – exam guide", s: g.intro || "", h: "exam-guide.html?e=" + encodeURIComponent(g.id), k: "Guide" }); });
    (window.BLOG || []).forEach(b => { if (b && !b.hide && (b.date || "") <= T0) items.push({ t: b.title, s: "Blog", h: "blog.html?p=" + encodeURIComponent(b.id), k: "Blog" }); });
    (((window.CALENDAR || {}).rows) || []).forEach(r => { if (r && !r.hide) items.push({ t: r.exam, s: "Exam calendar · " + (r.when || ""), h: "calendar.html", k: "Calendar" }); });
    return items;
  };
  const doSearch = () => {
    const v = q.value.trim().toLowerCase();
    if (!v) { res.classList.remove("show"); return; }
    const words = v.split(/\s+/), seen = new Set();
    const hits = index().filter(i => { const x = (i.t + " " + i.s).toLowerCase(); return words.every(w => x.includes(w)) && !seen.has(i.h + i.t) && seen.add(i.h + i.t); })
      .sort((a, b) => (b.t.toLowerCase().startsWith(v) - a.t.toLowerCase().startsWith(v)) || (b.t.toLowerCase().includes(v) - a.t.toLowerCase().includes(v))).slice(0, 10);
    res.innerHTML = hits.length ? hits.map(i => `<a href="${esc(i.h)}">${esc(i.t)}<span>${esc(i.k)} · ${esc(i.s).slice(0, 90)}</span></a>`).join("")
      : `<a href="notes.html">No match for "${esc(q.value)}"<span>Browse all notes</span></a>`;
    res.classList.add("show");
  };
  q.addEventListener("focus", loadAll, { once: true });
  q.addEventListener("input", () => { doSearch(); if (loading) loading.then(doSearch); });
  q.setAttribute("placeholder", "Search notes, tests, GK, jobs…");
  document.addEventListener("click", e => { if (!e.target.closest(".search") && !e.target.closest("#results")) res.classList.remove("show"); });

  // ---- name watermark on notes and course lessons (Admin → Website → Name watermark) ----
  window.SSCWatermark = function () {
    const W = SITE.wm || {}, d = window.__me; if (W.on === false || !d) return;
    const who = d.user || d.admin; if (!who) return;
    const t = String(W.text || "{name} · {email}").replace(/\{name\}/g, who.name || "").replace(/\{email\}/g, who.email || "")
      .replace(/\{date\}/g, new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })).trim();
    if (!t) return;
    const op = { light: .07, medium: .12, strong: .2 }[W.strength] || .12, x = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const svgT = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="200"><text x="170" y="100" text-anchor="middle" transform="rotate(-24 170 100)" font-family="Inter,Arial,sans-serif" font-size="15" font-weight="600" fill="#6b7280" fill-opacity="${op}">${x(t)}</text></svg>`;
    const bg = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgT)}")`;
    const els = []; if (W.notes !== false) els.push(...document.querySelectorAll("article.protected")); if (W.courses !== false) els.push(...document.querySelectorAll("#player"));
    els.forEach(el => { let o = el.querySelector(":scope > .wm-name"); if (!o) { o = document.createElement("div"); o.className = "wm-name"; o.setAttribute("aria-hidden", "true");
      if (getComputedStyle(el).position === "static") el.style.position = "relative"; el.appendChild(o); } o.style.backgroundImage = bg; });
  };
  // lessons and notes redraw their content, so keep the watermark layer in place
  // only on pages that have notes or lessons (not on tests, home, admin…), and only on that box
  const wmBoxes = [...document.querySelectorAll("#note, #cwrap")];
  if (wmBoxes.length) { let wmT; const mo = new MutationObserver(() => { clearTimeout(wmT); wmT = setTimeout(() => { document.querySelectorAll("article.protected,#player").forEach(el => { if (!el.querySelector(":scope > .wm-name")) window.SSCWatermark(); }); }, 150); });
    wmBoxes.forEach(b => mo.observe(b, { childList: true, subtree: true })); }

  // ---- account: who is logged in (student account and/or admin account – separate logins) ----
  const logout = async () => { try { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); } catch (e) {} location.href = "index.html"; };
  const paintAvatar = u => {
    const av = document.getElementById("avatar");
    av.innerHTML = u.photo ? `<img src="${window.__pp()}" alt="">` : esc((u.name || u.email).trim().charAt(0).toUpperCase());
    av.title = u.name + " – Account details"; av.hidden = false;
  };
  fetch("/api/auth/me", { credentials: "same-origin" }).then(r => r.status === 401 ? { out: true } : r.json()).then(d => {
    window.__me = d; window.SSCWatermark && window.SSCWatermark();
    try { const who = d.user ? "u" + d.user.id : d.admin ? "a" + (d.admin.id || d.admin.email) : "g";
      if (localStorage.getItem("ssc-who") !== who) { localStorage.setItem("ssc-who", who); navigator.serviceWorker && navigator.serviceWorker.controller && navigator.serviceWorker.controller.postMessage("clear-data"); } } catch (e) {}
    const sa = document.getElementById("sideAcct");
    if (!ACC_ON) d = { ...d, user: null }; // accounts off: no student account parts anywhere
    if (!d.user && !d.admin) { if (d.out && ACC_ON) sa.innerHTML = `<div class="side-label">Account</div><a class="side-link" href="index.html">${svg('<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>')}Log in</a>`; return; }
    let h = `<div class="side-label">Account</div>`;
    if (d.user) {
      paintAvatar(d.user);
      h += `<a class="side-link" href="account.html"${page === "account" ? ' aria-current="page"' : ""}>${svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')}Account details</a>`;
      h += `<a class="side-link" href="saved.html"${page === "saved" ? ' aria-current="page"' : ""}>${svg('<path d="M6 3h12v18l-6-4-6 4z"/>')}Revision &amp; saved</a>`;
    }
    if (d.admin) h += `<a class="side-link" href="admin.html"${page === "admin" || page === "admin-team" ? ' aria-current="page"' : ""}>${svg('<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>')}Admin panel</a>`;
    if (d.user) h += `<button class="side-link" type="button" id="logoutBtn">${svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>')}Log out</button>`;
    sa.innerHTML = h;
    if (d.user) document.getElementById("logoutBtn").addEventListener("click", logout);
    if (d.admin && (d.admin.role !== "teacher" || d.admin.canSite) && !/^(admin|admin-team)$/.test(pageId)) {
      const eb = document.createElement("button"); eb.className = "icon-btn"; eb.type = "button"; eb.id = "editPageBtn"; eb.title = "Edit this page (admin)"; eb.style.cssText = "width:auto;padding:0 12px;font-weight:700;color:var(--pri)";
      eb.textContent = "✎ Edit page"; document.querySelector(".top h1").after(eb);
      const go = () => { if (window.SSCEditor) return window.SSCEditor.start(); const sc = document.createElement("script"); sc.src = "assets/editpage.js"; sc.onload = () => window.SSCEditor.start(); document.body.appendChild(sc); };
      eb.onclick = go; if (/[?&]edit=1/.test(location.search)) go();
    }
    window.SSC.user = d.user; window.SSC.admin = d.admin;
    // Admin view: ＋ Add / ✎ Edit buttons on the pages students see (admins, and teachers for their own subjects)
    if (d.admin && !/^(admin|admin-team|admin-login|slide-editor|docs-editor|anim-editor)$/.test(pageId)) { const av = document.createElement("script"); av.src = "assets/admin-view.js"; document.body.appendChild(av); }
    document.dispatchEvent(new CustomEvent("ssc:user", { detail: d }));
  }).catch(() => {});


  // ---- test cards: after a test is given, the card shows the last attempt (marks, accuracy, rank,
  //      correct / wrong / skipped), Solution & Analysis, Reattempt and the list of all attempts ----
  const nthW = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  const testQs = key => { if (window.TESTS && TESTS[key]) return TESTS[key].questions;
    if (key === "polity-ch1-4" && window.SUBJECTS && window.NOTES) { const sb = SUBJECTS.find(x => x.id === "polity"), qs = []; if (sb) sb.chapters.forEach(c => (NOTES[c.id] && NOTES[c.id].quiz || []).forEach(q => qs.push(q))); return qs; }
    return null; };
  const tUrl = (key, extra) => (key === "polity-ch1-4" ? "test.html?" : "test.html?id=" + encodeURIComponent(key) + "&") + extra;
  const counts = (key, a) => { const Q = testQs(key); if (!Q || !a.ans || a.ans.length !== Q.length) return null;
    let r = 0, w = 0, sk = 0; a.ans.forEach((x, i) => { if (x == null) sk++; else if (x === Q[i].a) r++; else w++; }); return { r, w, sk }; };
  const fmtN = v => +(+v).toFixed(2);
  function paintCard(el, list) {
    if (!list || !list.length) return;
    list = list.slice().sort((a, b) => (a.n || 0) - (b.n || 0) || a.created - b.created);
    const key = el.dataset.tcard, last = list.reduce((x, y) => (y.created > x.created ? y : x)), c = counts(key, last);
    const title = el.dataset.title || (el.querySelector("b") || {}).textContent || "Test";
    const acc = c && c.r + c.w ? Math.round(c.r / (c.r + c.w) * 100) : null;
    el.classList.add("tc-done");
    el.innerHTML = `<span class="pill ok tc-pill">✓ Attempted${list.length > 1 ? ` · ${list.length} attempts` : ""}</span>
      <b class="tc-title">${esc(title)}</b>
      <div class="tc-stats"><span title="Marks in your last attempt">📝 <b>${fmtN(last.score)}</b>/${fmtN(last.max)}</span>${acc != null ? `<span title="Accuracy">◎ ${acc}%</span>` : ""}${last.rank != null ? `<span title="Rank">🏆 ${last.rank}/${last.total}</span>` : ""}<span class="muted">${nthW(last.n || list.length)} attempt</span></div>
      ${c ? `<div class="tc-bar" aria-hidden="true"><i class="c" style="flex:${c.r}"></i><i class="w" style="flex:${c.w}"></i><i class="s" style="flex:${c.sk}"></i></div>
      <div class="tc-leg"><span><i class="c"></i>${c.r} Correct</span><span><i class="w"></i>${c.w} Wrong</span><span><i class="s"></i>${c.sk} Skipped</span></div>` : ""}
      <div class="tc-btns"><a class="btn btn-pri" href="${tUrl(key, "view=result&n=" + (last.n || list.length))}">Solution &amp; Analysis</a>
        <a class="btn btn-out" href="${tUrl(key, "again=1")}">↻ Reattempt (${nthW(list.length + 1)})</a>
        <button class="btn btn-out" type="button" data-allatt>All attempts (${list.length})</button></div>`;
    el.querySelector("[data-allatt]").addEventListener("click", () => attemptsDialog(key, title, list));
  }
  function attemptsDialog(key, title, list) {
    let dl = document.getElementById("attDlg");
    if (!dl) { dl = document.createElement("dialog"); dl.id = "attDlg"; dl.className = "att-dlg"; document.body.appendChild(dl);
      dl.addEventListener("click", e => { if (e.target === dl || e.target.closest("[data-close]")) dl.close(); }); }
    dl.innerHTML = `<div class="att-h"><div><small>All attempts</small><b>${esc(title)}</b></div><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>
      <div class="att-list">${list.map(a => { const c = counts(key, a), n = a.n || 1;
        return `<div class="att-row${n === 1 ? " off" : ""}"><span class="att-n">${nthW(n)}${n === 1 ? "<small>Official rank</small>" : ""}</span>
          <span class="att-m"><b>${fmtN(a.score)}</b>/${fmtN(a.max)}<small>Marks</small></span>
          <span class="att-m"><b>${a.rank != null ? a.rank + "<i>/" + a.total + "</i>" : "–"}</b><small>Rank</small></span>
          <span class="att-m"><b>${a.pct != null ? fmtN(a.pct) : "–"}</b><small>Percentile</small></span>
          <span class="att-c">${c ? `<em class="c">✓ ${c.r}</em><em class="w">✗ ${c.w}</em><em class="s">– ${c.sk}</em>` : ""}<small>${new Date(a.created).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small></span>
          <span class="att-b"><a class="btn btn-pri" href="${tUrl(key, "view=result&n=" + n)}">Result</a><a class="btn btn-out" href="solutions.html?id=${encodeURIComponent(key)}&n=${n}">Solutions</a></span></div>`; }).join("")}</div>
      <p class="muted att-note">Your official rank always comes from your 1st attempt. Later attempts show the rank that score would get.</p>
      <div class="att-f"><a class="btn btn-pri" href="${tUrl(key, "again=1")}">↻ Reattempt (${nthW(list.length + 1)} attempt)</a></div>`;
    dl.showModal();
  }
  function testCards() {
    const cards = [...document.querySelectorAll("[data-tcard]")]; if (!cards.length) return;
    fetch("/api/me/attempts?full=1", { credentials: "same-origin" }).then(r => r.ok ? r.json() : null).then(d => {
      if (!d || !d.attempts) return; const by = {}; d.attempts.forEach(a => (by[a.test] = by[a.test] || []).push(a));
      window.SSCKey(Object.keys(by)).finally(() => cards.forEach(c => paintCard(c, by[c.dataset.tcard])));
    }).catch(() => {});
  }
  window.SSCTestCards = testCards;
  testCards();
  window.SSC = { store, svg, esc, logout, paintAvatar, clean, ED };
})();

// ---- smoothness: turn animations back on after the first paint; open next pages faster ----
(function () {
  const de = document.documentElement;
  requestAnimationFrame(() => requestAnimationFrame(() => de.classList.remove("no-anim")));
  setTimeout(() => de.classList.remove("no-anim"), 1500);
  // when a finger or mouse rests on a link, fetch that page in the background (Chrome / Edge / Android)
  try {
    if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules") && !/admin|editor/.test(location.pathname)) {
      const s = document.createElement("script"); s.type = "speculationrules";
      s.textContent = JSON.stringify({ prefetch: [{ source: "document", eagerness: "moderate",
        where: { and: [{ href_matches: "/*" }, { not: { href_matches: "/api/*" } }, { not: { href_matches: "/*admin*" } }, { not: { href_matches: "/*editor*" } }, { not: { href_matches: "/test.html*" } }, { not: { selector_matches: "[target=_blank],[download]" } }] } }] });
      document.head.appendChild(s);
    }
  } catch (e) {}
  // pictures inside notes and pages load without blocking the page
  document.querySelectorAll("main img:not([loading])").forEach(i => { i.loading = "lazy"; i.decoding = "async"; });
})();

// ---- 3D look (Admin → Website → 3D look). Never on test screens, the result page, practice, quizzes or the admin pages. ----
(function () {
  const me = document.currentScript, ver = me && /[?&]v=([\w.-]+)/.exec(me.src || ""), V = ver ? "?v=" + ver[1] : "";
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  const NO3D = /^(test|solutions|practice|daily-quiz|typing-test|quizzes|calculation-booster|admin|admin-team|admin-login|login|index|docs-editor|slide-editor|anim-editor|offline)$/;
  window.SSC_NO3D = NO3D;
  const preview = /[?&]fx3d=preview/.test(location.search);
  const F = (window.SITE || {}).fx3d || {};
  if (NO3D.test(page) || document.body.dataset.shell === "off" || (F.on === false && !preview)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "assets/fx3d.css" + V; document.head.appendChild(l);
  const sc = document.createElement("script"); sc.src = "assets/fx3d.js" + V; sc.defer = true; document.body.appendChild(sc);
})();

// ---- Google AdSense (Admin → Website → Ads). Only on allowed pages; never on tests, results, practice, quizzes or account pages. ----
(function () {
  const me = document.currentScript, ver = me && /[?&]v=([\w.-]+)/.exec(me.src || ""), V = ver ? "?v=" + ver[1] : "";
  const A = (window.SITE || {}).ads || {}; if (!(A.mode === "review" || A.mode === "on")) return;
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  if (/^(test|solutions|practice|daily-quiz|typing-test|quizzes|calculation-booster|admin|admin-team|admin-login|login|account|my-progress|saved|subscribe|offline|leaderboard|index|docs-editor|slide-editor|anim-editor)$/.test(page) || document.body.dataset.shell === "off") return;
  const sc = document.createElement("script"); sc.src = "assets/ads.js" + V; sc.defer = true; document.body.appendChild(sc);
})();
