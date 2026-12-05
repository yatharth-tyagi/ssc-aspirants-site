// SSCAspirants_Official – Admin → Free pages (owner and admins).
// One editor for every free page: exam guides, cut-offs, physical test, age rules, salary, current affairs,
// quizzes, static GK, word of the day, formulas, typing test, study planner and blog.
// Each section saves its own file in data/ (e.g. data/guides.js) – shown on the matching page.
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- what each section holds ----------
  // file / v: data file and its window name · root: key inside an object file · fields: the form
  const T = (k, l, extra) => ({ k, l, t: "text", ...extra });
  const SECTIONS = [
    { id: "calendar", label: "Exam calendar", page: "calendar.html", file: "data/calendar.js", v: "CALENDAR", root: "rows", def: { note: "", rows: [] }, name: x => x.exam, sub: x => [x.when, x.status].filter(Boolean).join(" · "),
      note: "Exam calendar (Admin → Free pages → Exam calendar). Rows: exam, stage, adv (notification), close (last date), when (exam month), status, link.",
      fields: [T("exam", "Exam", { req: 1, wide: 1, ph: "Combined Graduate Level (CGL) 2027" }), T("stage", "Stage", { ph: "Tier-I (CBE)" }), T("adv", "Notification", { ph: "March 2027" }), T("close", "Last date", { ph: "April 2027" }), T("when", "Exam month / dates", { ph: "May – June 2027" }),
        T("status", "Status", { list: ["Tentative", "Notification out", "Form open", "Admit card out", "Exam over", "Result out"] }), T("link", "Official notice link (optional)", { wide: 1, ph: "https://ssc.gov.in/…" }), { k: "hide", l: "Hide", t: "check" }] },
    { id: "calnote", label: "Exam calendar – note", page: "calendar.html", file: "data/calendar.js", v: "CALENDAR", single: 1, def: { note: "", rows: [] },
      fields: [{ k: "note", l: "Note under the calendar", t: "textarea" }, { k: "updated", l: "Last updated on", t: "date" }] },
    { id: "guides", label: "Exam guides", page: "exam-guide.html", file: "data/guides.js", v: "GUIDES", def: [], idFrom: "name", open: x => "exam-guide.html?e=" + x.id,
      note: "Exam guides (Admin → Free pages → Exam guides). Each guide has tabs of rich text.", sub: x => x.short || "",
      fields: [T("name", "Exam name", { req: 1, ph: "SSC GD Constable" }), T("short", "Short name", { ph: "SSC GD" }), { k: "intro", l: "One-line intro", t: "textarea" }, { k: "tabs", l: "Tabs (Overview, Exam pattern, Syllabus…)", t: "tabs" }, T("source", "Source (official notice)", { wide: 1 }), { k: "hide", l: "Hide this guide", t: "check" }] },
    { id: "cutoffs", label: "Cut-offs", page: "cutoffs.html", file: "data/cutoffs.js", v: "CUTOFFS", def: [], idFrom: "exam", sub: x => [x.year, x.stage].filter(Boolean).join(" · "),
      note: "Previous year cut-offs (Admin → Free pages → Cut-offs). table: { cols: [...], rows: [[...]] }. Add only official figures.",
      fields: [T("exam", "Exam", { req: 1, ph: "SSC GD" }), T("year", "Year", { ph: "2025" }), T("stage", "Stage", { ph: "Final result / CBE" }), T("note", "Note", { wide: 1, ph: "Marks out of 160" }),
        { k: "table", l: "Cut-off table", t: "table", cols: ["Category", "Male", "Female"] }, T("source", "Source (official result notice)", { wide: 1 }), { k: "hide", l: "Hide", t: "check" }] },
    { id: "physical", label: "Physical test", page: "physical-test.html", file: "data/physical.js", v: "PHYSICAL", def: [], idFrom: "title", sub: x => x.exam,
      note: "Physical test guides (Admin → Free pages → Physical test). One entry per exam.",
      fields: [T("exam", "Exam (tab name)", { req: 1, ph: "SSC GD" }), T("title", "Heading", { req: 1, wide: 1 }), { k: "html", l: "Standards (tables, text)", t: "rich" }, T("source", "Source (official notice)", { wide: 1 }), { k: "hide", l: "Hide", t: "check" }] },
    { id: "age", label: "Age rules", page: "age-calculator.html", file: "data/age-rules.js", v: "AGE_RULES", def: [], idFrom: "name", sub: x => `${x.min || "?"}–${x.max || "?"} years on ${x.date || "?"}`,
      note: "Age rules for the age calculator (Admin → Free pages → Age rules). relax rows: [category, extra years].",
      fields: [T("name", "Exam", { req: 1, ph: "SSC GD Constable 2026" }), { k: "date", l: "Age counted on", t: "date" }, { k: "min", l: "Minimum age", t: "number" }, { k: "max", l: "Maximum age (General)", t: "number" },
        { k: "relax", l: "Age relaxation (category | extra years)", t: "table", fixed: ["Category", "Extra years"] }, { k: "note", l: "Note shown under the calculator", t: "textarea" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "pay", label: "Salary settings", page: "salary-calculator.html", file: "data/pay.js", v: "PAY", single: 1, def: { da: 0, hra: { X: 30, Y: 20, Z: 10 }, nps: 10, ta: [], posts: [] },
      note: "Salary calculator settings (Admin → Free pages → Salary calculator). da, hra and nps are per cent. ta: transport allowance by pay level (big = higher-TA cities).",
      fields: [{ k: "da", l: "DA %", t: "number" }, { k: "updated", l: "DA rate from", t: "date" }, { k: "hra.X", l: "HRA % – X city", t: "number" }, { k: "hra.Y", l: "HRA % – Y city", t: "number" }, { k: "hra.Z", l: "HRA % – Z city", t: "number" },
        { k: "nps", l: "NPS % (of basic + DA)", t: "number" }, { k: "other", l: "Other monthly deductions ₹", t: "number" },
        { k: "ta", l: "Transport allowance (from level | to level | big cities ₹ | other places ₹)", t: "table", fixed: ["From level", "To level", "Big cities ₹", "Other places ₹"], obj: ["from", "to", "big", "other"], num: 1 },
        { k: "hraMin.X", l: "Minimum HRA ₹ – X city", t: "number" }, { k: "hraMin.Y", l: "Minimum HRA ₹ – Y city", t: "number" }, { k: "hraMin.Z", l: "Minimum HRA ₹ – Z city", t: "number" },
        { k: "empNps", l: "Government's NPS share % (shown in CTC)", t: "number" },
        { k: "gis.A", l: "CGEGIS ₹ – Group A", t: "number" }, { k: "gis.B", l: "CGEGIS ₹ – Group B", t: "number" }, { k: "gis.C", l: "CGEGIS ₹ – Group C", t: "number" },
        { k: "cghs", l: "CGHS contribution (from level | to level | ₹ a month)", t: "table", fixed: ["From level", "To level", "₹ a month"], obj: ["from", "to", "amt"], num: 1 },
        { k: "tax.std", l: "Income tax – standard deduction ₹ (new regime)", t: "number" }, { k: "tax.rebate", l: "Income tax – no tax up to ₹ (rebate limit)", t: "number" }, { k: "tax.cess", l: "Income tax – cess %", t: "number" },
        { k: "note", l: "Note shown under the calculator", t: "textarea" }] },
    { id: "posts", label: "Salary posts", page: "salary-calculator.html", file: "data/pay.js", v: "PAY", root: "posts", def: { posts: [] }, sub: x => `${x.exam || ""} · Level ${x.level} · ₹${x.basic}`, name: x => x.post,
      fields: [T("post", "Post", { req: 1, wide: 1 }), T("exam", "Exam", { ph: "SSC CGL" }), { k: "level", l: "Pay level", t: "number" }, { k: "basic", l: "Starting basic pay ₹", t: "number" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "news", label: "Current affairs – daily", page: "current-affairs.html", file: "data/ca.js", v: "CA", root: "news", def: { news: [], quizzes: [], pdfs: [] }, dated: 1, sub: x => [x.date, x.tag].filter(Boolean).join(" · "),
      note: "Current affairs (Admin → Free pages → Current affairs). news: daily points; quizzes: weekly quiz; pdfs: monthly PDF files.",
      fields: [{ k: "date", l: "Date", t: "date", now: 1 }, T("tag", "Topic", { list: ["National", "International", "Economy", "Sports", "Science & Tech", "Awards", "Appointments", "Defence", "Environment", "Schemes", "Days"] }), T("title", "Headline", { req: 1, wide: 1 }), { k: "text", l: "Points", t: "rich" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "caquiz", label: "Current affairs – weekly quiz", page: "current-affairs.html", file: "data/ca.js", v: "CA", root: "quizzes", def: { news: [], quizzes: [], pdfs: [] }, dated: 1, idFrom: "title", sub: x => `${x.date || ""} · ${(x.questions || []).length} questions`,
      fields: [T("title", "Quiz title", { req: 1, wide: 1, ph: "Weekly current affairs quiz – 1st week of December" }), { k: "date", l: "Show from", t: "date", now: 1 }, { k: "questions", l: "Questions", t: "questions" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "capdf", label: "Current affairs – monthly PDF", page: "current-affairs.html", file: "data/ca.js", v: "CA", root: "pdfs", def: { news: [], quizzes: [], pdfs: [] }, sub: x => x.month || "",
      fields: [T("title", "Title", { req: 1, wide: 1, ph: "Current affairs – November 2026" }), { k: "month", l: "Month", t: "month" }, { k: "file", l: "PDF file", t: "file", accept: "application/pdf" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "quizzes", label: "Topic quizzes", page: "quizzes.html", file: "data/quizzes.js", v: "QUIZZES", def: [], idFrom: "title", open: x => "quizzes.html?q=" + x.id, sub: x => `${x.subject || ""} · ${(x.questions || []).length} questions`,
      note: "Topic-wise quizzes (Admin → Free pages → Quizzes). a = index of the right option (0 = A).",
      fields: [T("title", "Quiz title", { req: 1, wide: 1 }), T("subject", "Subject", { list: ["Mathematics", "Reasoning", "English", "Hindi", "General Awareness"] }), T("topic", "Topic", { ph: "Percentage" }), { k: "questions", l: "Questions", t: "questions" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "gk", label: "Static GK", page: "gk.html", file: "data/gk.js", v: "GK", def: [], idFrom: "title", open: x => "gk.html?l=" + x.id, sub: x => `${x.category || ""} · ${(x.table && x.table.rows || []).length} entries`,
      note: "Static GK lists (Admin → Free pages → Static GK). table: { cols, rows }.",
      fields: [T("title", "List title", { req: 1, wide: 1 }), T("category", "Category", { list: ["Geography", "History", "Polity", "Economy", "Science", "Sports", "Books & authors", "Days & events", "Awards", "Culture"] }), { k: "intro", l: "Intro", t: "textarea" },
        { k: "table", l: "List", t: "table", cols: ["Name", "Detail"] }, T("source", "Source", { wide: 1 }), { k: "hide", l: "Hide", t: "check" }] },
    { id: "vocab", label: "Word of the day", page: "vocab.html", file: "data/vocab.js", v: "VOCAB", def: [], dated: 1, name: x => x.word, sub: x => x.date + " · " + (x.hi || ""),
      note: "Word of the day (Admin → Free pages → Word of the day). One word per date (YYYY-MM-DD); students see dates up to today.",
      fields: [{ k: "date", l: "Date", t: "date", now: 1 }, T("word", "Word", { req: 1 }), T("pos", "Part of speech", { list: ["noun", "verb", "adjective", "adverb", "idiom", "phrase"] }), T("hi", "Hindi meaning"), T("meaning", "English meaning", { wide: 1 }),
        T("syn", "Synonyms"), T("ant", "Antonyms"), T("example", "Example sentence", { wide: 1 }), { k: "hide", l: "Hide", t: "check" }] },
    { id: "formulas", label: "Formulas & tricks", page: "formulas.html", file: "data/formulas.js", v: "FORMULAS", def: [], idFrom: "title", open: x => "formulas.html?f=" + x.id, sub: x => x.subject || "",
      note: "Formula sheets and tricks (Admin → Free pages → Formulas). html = rich text.",
      fields: [T("title", "Topic", { req: 1, wide: 1 }), T("subject", "Subject", { list: ["Mathematics", "Reasoning", "English", "General Awareness"] }), { k: "html", l: "Formulas and tricks", t: "rich" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "typing", label: "Typing test", page: "typing-test.html", file: "data/typing.js", v: "TYPING", def: [], idFrom: "title", sub: x => `${x.lang === "hi" ? "Hindi" : "English"}${x.level ? " · " + x.level : ""}${x.access === "paid" ? " · 🔒 Paid" : x.access === "soon" ? " · Coming soon" : ""} · ${x.minutes || 10} min · ${(x.text || "").split(/\s+/).filter(Boolean).length} words`,
      note: "Typing test passages (Admin → Free pages → Typing test). lang: en | hi. minutes: test time.",
      fields: [T("title", "Passage name", { req: 1 }), { k: "lang", l: "Language", t: "select", opts: [["en", "English"], ["hi", "Hindi"]] }, { k: "minutes", l: "Time (minutes)", t: "number" }, { k: "level", l: "Level", t: "select", opts: [["easy", "Easy"], ["moderate", "Moderate"], ["hard", "Hard"]] }, { k: "access", l: "Access", t: "select", opts: [["", "Free"], ["paid", "Paid – needs subscription"], ["soon", "Coming soon"]] }, { k: "text", l: "Passage", t: "textarea", big: 1 }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "planner", label: "Study planner", page: "study-planner.html", file: "data/planner.js", v: "PLANNER", def: [], idFrom: "exam", name: x => x.exam, sub: x => (x.table && x.table.rows || []).map(r => r[0]).join(", "),
      note: "Study planner (Admin → Free pages → Study planner). table rows: [subject, topics separated by ; , share %].",
      fields: [T("exam", "Exam", { req: 1 }), { k: "table", l: "Subjects (subject | topics separated by ; | share %)", t: "table", fixed: ["Subject", "Topics (separate with ;)", "Share %"] }, { k: "tips", l: "Tips under the plan", t: "rich" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "blog", label: "Blog", page: "blog.html", file: "data/blog.js", v: "BLOG", def: [], dated: 1, idFrom: "title", open: x => "blog.html?p=" + x.id, sub: x => `${x.date || ""}${x.tags ? " · " + x.tags : ""}`,
      note: "Blog articles (Admin → Free pages → Blog). Articles show from their date onwards.",
      fields: [T("title", "Title", { req: 1, wide: 1 }), { k: "date", l: "Publish date", t: "date", now: 1 }, T("tags", "Tags", { ph: "SSC GD, Strategy" }), { k: "cover", l: "Cover picture", t: "image" }, { k: "summary", l: "Summary (shows on the list and in Google)", t: "textarea" }, { k: "html", l: "Article", t: "rich" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "papers", label: "Question papers (PDF)", page: "papers.html", file: "data/papers.js", v: "PAPERS", def: [], idFrom: "title", name: x => `${x.exam || ""} ${x.year || ""} – ${x.title || ""}`, sub: x => [x.kind === "memory" ? "Memory-based" : "Official", x.lang].filter(Boolean).join(" · "),
      note: "Previous year question papers as PDFs (Admin → Free pages → Question papers). Upload a PDF (up to about 1.9 MB) or paste a link, e.g. to the PDF on ssc.gov.in.",
      fields: [T("exam", "Exam", { req: 1, list: ["SSC CGL", "SSC CHSL", "SSC MTS", "SSC GD", "SSC CPO", "SSC Stenographer", "SSC JE", "SSC Selection Post", "SSC JHT", "Delhi Police Constable", "Delhi Police Head Constable (Ministerial)", "Delhi Police Head Constable (AWO/TPO)", "Steno LDCE"] }), { k: "year", l: "Year", t: "number" },
        T("title", "Paper name", { req: 1, wide: 1, ph: "Tier-I – 12 September 2025, Shift 1" }), { k: "kind", l: "Type", t: "select", opts: [["official", "Official (from ssc.gov.in)"], ["memory", "Memory-based (not official)"]] },
        T("lang", "Language", { list: ["English", "Hindi", "English + Hindi"] }), { k: "file", l: "PDF file (upload, or paste a link)", t: "file", accept: "application/pdf" }, T("source", "Source", { wide: 1, ph: "ssc.gov.in" }), { k: "hide", l: "Hide", t: "check" }] },
    { id: "plans", label: "Subscription plans", page: "subscribe.html", file: "data/plans.js", v: "PLANS", root: "plans", def: { plans: [] }, idFrom: "name", name: x => x.name, sub: x => `₹${x.price || 0}${x.days ? " · " + x.days + " days" : ""}`,
      note: "Subscription plans (Admin → Free pages → Subscription plans). Each plan: id, name, tag, price, mrp, days, features (one per line), hide.",
      fields: [T("name", "Plan name", { req: 1, wide: 1, ph: "SSC Pass – 1 year" }), T("tag", "Tag (optional)", { ph: "Best value" }), { k: "price", l: "Price ₹", t: "number" }, { k: "mrp", l: "Cut price ₹ (optional)", t: "number" }, { k: "days", l: "Valid for (days)", t: "number" },
        { k: "features", l: "What's included (one per line)", t: "textarea" }, { k: "hide", l: "Hide", t: "check" }] },
    { id: "cpages", label: "My pages (create a new page)", page: "free.html", file: "data/cpages.js", v: "CPAGES", def: [], idFrom: "title", open: x => "page.html?p=" + x.id, sub: x => [x.tag, x.updated].filter(Boolean).join(" · "),
      note: "Your own free pages (Admin → Free pages → My pages), e.g. Latest amendments. Each page gets its own address (page.html?p=…), a card on Free Resources and a place in the Google sitemap.",
      fields: [T("title", "Page title", { req: 1, wide: 1, ph: "Latest Constitutional Amendments" }), T("tag", "Label on the card", { ph: "Polity" }), { k: "updated", l: "Last updated on", t: "date", now: 1 }, { k: "cover", l: "Cover picture", t: "image" },
        { k: "summary", l: "Summary (shows on the card and in Google)", t: "textarea" }, { k: "html", l: "Page content", t: "rich" }, T("source", "Source (optional)", { wide: 1 }), { k: "hide", l: "Hide this page", t: "check" }] },
    { id: "qtopics", label: "Question pages – topic intros", page: "q/", file: "data/qtopics.js", v: "QTOPICS", def: [], idFrom: "topic", name: x => x.topic, sub: x => (x.intro || "").slice(0, 80),
      note: "Intro shown at the top of a topic's free question page (sscaspirants-official.in/q/). Type the topic name exactly as it shows on the question pages.",
      fields: [T("topic", "Topic name (as shown on the question pages)", { req: 1, wide: 1, ph: "Polity" }), { k: "intro", l: "Intro (2–4 lines about the topic)", t: "textarea" }, { k: "hide", l: "Hide the intro", t: "check" }] }
  ];
  const FD = {}; // file → loaded value
  let sec = null, edit = null, work = null, loading = null;

  document.head.insertAdjacentHTML("beforeend", `<style>
    .fp-sec{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}.fp-sec button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:7px 13px;font:600 .88rem var(--fb);cursor:pointer}
    .fp-sec button[aria-pressed=true]{background:var(--pri);border-color:var(--pri);color:#fff}
    .fp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-bottom:12px}
    .fp-f{display:flex;flex-direction:column;gap:5px;font-weight:600;font-size:.88rem}.fp-f.wide,.fp-f.full{grid-column:1/-1}
    .fp-f input:not([type=checkbox]),.fp-f select,.fp-f textarea{min-height:40px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);font:inherit;font-size:15px;font-weight:400;padding:0 10px;box-sizing:border-box;width:100%}
    .fp-f textarea{min-height:70px;padding:8px 10px;resize:vertical}.fp-f textarea.big{min-height:220px}.fp-f.ck{flex-direction:row;align-items:center;gap:8px}.fp-f.ck input{width:18px;height:18px}
    .fp-tb{display:flex;gap:4px;flex-wrap:wrap;border:1px solid var(--line);border-bottom:0;border-radius:9px 9px 0 0;padding:5px;background:var(--bg)}
    .fp-tb button{min-width:34px;height:32px;border:1px solid var(--line);border-radius:7px;background:var(--surface);color:var(--ink);font:600 .85rem var(--fb);cursor:pointer;padding:0 8px}
    .fp-rich{min-height:160px;max-height:520px;overflow:auto;border:1px solid var(--line);border-radius:0 0 9px 9px;background:var(--surface);padding:10px 12px;font-weight:400;line-height:1.6}
    .fp-rich table{border-collapse:collapse;width:100%}.fp-rich td,.fp-rich th{border:1px solid var(--line);padding:5px 8px}.fp-rich img{max-width:100%}
    .fp-box{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px;background:var(--bg)}.fp-box h4{margin:0 0 8px;display:flex;justify-content:space-between;gap:8px;align-items:center;font:700 .95rem var(--fb)}
    .fp-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media(max-width:640px){.fp-opts{grid-template-columns:1fr}}
    .fp-x{border:1px solid var(--line);background:var(--surface);color:var(--bad);border-radius:8px;font-weight:700;padding:4px 10px;cursor:pointer}
    .fp-help{font-weight:400;font-size:.82rem;color:var(--muted)}</style>`);

  const cfg = () => SECTIONS.find(s => s.id === sec);
  const fileVal = s => FD[s.file];
  const coll = s => { const v = fileVal(s); if (s.single) return null; if (!s.root) return v; v[s.root] = v[s.root] || []; return v[s.root]; };
  const nameOf = (s, x) => (s.name ? s.name(x) : x.title || x.name || x.exam || x.word || "(untitled)");
  const getK = (o, k) => k.split(".").reduce((a, b) => (a == null ? a : a[b]), o);
  const setK = (o, k, v) => { const p = k.split("."), l = p.pop(); let c = o; p.forEach(x => { c = c[x] = c[x] || {}; }); c[l] = v; };

  async function load() {
    const { readData } = A(), files = [...new Set(SECTIONS.map(s => s.file))];
    await Promise.all(files.map(async f => { const s = SECTIONS.find(x => x.file === f); const v = await readData(f, s.v, null); FD[f] = v == null ? clone(s.def) : v; }));
  }
  function bar() {
    const { E } = A();
    return `<div class="fp-sec" role="group" aria-label="Free page sections">${SECTIONS.map(s => `<button type="button" data-fp="sec" data-id="${s.id}" aria-pressed="${s.id === sec}">${E(s.label)}</button>`).join("")}</div>`;
  }
  function list() {
    const { E } = A(), s = cfg();
    if (s.single) { edit = "__single"; work = clone(fileVal(s)); return form(); }
    const L = coll(s);
    const order = L.map((x, i) => i); if (s.dated) order.sort((a, b) => (L[b].date || L[b].month || "").localeCompare(L[a].date || L[a].month || ""));
    $("freeBody").innerHTML = bar() + `<div class="bar" style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-pri" type="button" data-fp="new">＋ Add</button><a class="btn btn-out" href="${s.page}" target="_blank" rel="noopener">👁 Open page</a></div>
      <div class="list">${order.map(i => { const x = L[i]; return `<div class="item"><span class="t"><b>${E(nameOf(s, x))} ${x.hide ? '<span class="pill soon">Hidden</span>' : ""}${s.dated && (x.date || "") > today() ? '<span class="pill soon">Scheduled</span>' : ""}</b><span>${E(s.sub ? s.sub(x) : "")}</span></span>
        ${s.dated ? "" : `<button class="btn btn-out btn-sm" type="button" data-fp="up" data-i="${i}" aria-label="Move up">↑</button><button class="btn btn-out btn-sm" type="button" data-fp="down" data-i="${i}" aria-label="Move down">↓</button>`}
        ${s.open && x.id ? `<a class="btn btn-out btn-sm" href="${E(s.open(x))}" target="_blank" rel="noopener">Open</a>` : ""}<button class="btn btn-out btn-sm" type="button" data-fp="edit" data-i="${i}">Edit</button><button class="btn btn-del btn-sm" type="button" data-fp="del" data-i="${i}">Delete</button></div>`; }).join("") || `<div class="mt-empty">Nothing here yet. Press ＋ Add.</div>`}</div>`;
  }

  // ---------- form fields ----------
  const tblText = t => (t && t.rows || []).map(r => r.join(" | ")).join("\n");
  const richBox = (k, v) => `<div class="fp-tb" data-tb="${k}"><button type="button" data-cmd="bold" title="Bold"><b>B</b></button><button type="button" data-cmd="italic" title="Italic"><i>I</i></button><button type="button" data-cmd="underline" title="Underline"><u>U</u></button>
      <button type="button" data-cmd="h2">Heading</button><button type="button" data-cmd="h3">Sub-heading</button><button type="button" data-cmd="p">Normal</button><button type="button" data-cmd="insertUnorderedList">• List</button><button type="button" data-cmd="insertOrderedList">1. List</button>
      <button type="button" data-cmd="table">Table</button><button type="button" data-cmd="link">Link</button><button type="button" data-cmd="img">🖼 Picture</button><button type="button" data-cmd="removeFormat">Clear format</button></div><div class="fp-rich" contenteditable="true" data-rich="${k}">${clean(v || "")}</div>`;
  function field(f, o, pre) {
    const { E } = A(), k = (pre || "") + f.k, v = getK(o, f.k), cls = "fp-f" + (f.wide ? " wide" : "") + (/rich|table|tabs|questions/.test(f.t) || f.big ? " full" : "");
    if (f.t === "check") return `<label class="fp-f ck"><input type="checkbox" data-f="${k}" ${v ? "checked" : ""}> ${E(f.l)}</label>`;
    if (f.t === "textarea") return `<label class="${cls}">${E(f.l)}<textarea data-f="${k}"${f.big ? ' class="big"' : ""}>${E(v || "")}</textarea></label>`;
    if (f.t === "select") return `<label class="${cls}">${E(f.l)}<select data-f="${k}">${f.opts.map(([a, b]) => `<option value="${a}"${(v || f.opts[0][0]) === a ? " selected" : ""}>${E(b)}</option>`).join("")}</select></label>`;
    if (f.t === "rich") return `<div class="${cls}">${E(f.l)}${richBox(k, v)}</div>`;
    if (f.t === "image" || f.t === "file") return `<div class="${cls}">${E(f.l)}<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input data-f="${k}" value="${E(v || "")}" placeholder="${f.t === "image" ? "Upload or paste a picture link" : "Upload or paste a link"}" style="flex:1;min-width:200px">
      <button class="btn btn-out btn-sm" type="button" data-fp="upload" data-k="${k}" data-accept="${f.accept || "image/*"}">⬆ Upload</button>${v && f.t === "image" ? `<img src="${E(v)}" alt="" style="height:44px;border-radius:6px">` : ""}</div></div>`;
    if (f.t === "table") { const t = f.obj ? { cols: f.fixed, rows: (v || []).map(x => f.obj.map(c => x[c] == null ? "" : String(x[c]))) } : (v || { cols: f.fixed || f.cols, rows: [] });
      return `<div class="${cls}">${E(f.l)}${f.fixed ? "" : `<input data-tcols="${k}" value="${E((t.cols || f.cols || []).join(" | "))}" placeholder="Column names separated by |">`}<textarea data-trows="${k}" class="big" placeholder="One row per line, cells separated by | (you can also paste rows from Excel)">${E(tblText(t))}</textarea>
        <span class="fp-help">${f.fixed ? "Columns: " + E(f.fixed.join(" | ")) + " – " : ""}one row per line, cells separated by <b>|</b>. Copy-paste from Excel or Google Sheets also works.</span></div>`; }
    if (f.t === "tabs") return `<div class="${cls}">${E(f.l)}${(v || []).map((tb, i) => `<div class="fp-box"><h4><span>Tab ${i + 1}</span><span>${i ? `<button type="button" class="fp-x" style="color:var(--ink)" data-fp="tup" data-k="${k}" data-i="${i}">↑</button> ` : ""}<button type="button" class="fp-x" data-fp="tdel" data-k="${k}" data-i="${i}">Delete tab</button></span></h4>
        <label class="fp-f" style="margin-bottom:8px">Tab name<input data-f="${k}.${i}.t" value="${E(tb.t || "")}"></label>${richBox(k + "." + i + ".html", tb.html)}</div>`).join("")}<div><button class="btn btn-out btn-sm" type="button" data-fp="tadd" data-k="${k}">＋ Add tab</button></div></div>`;
    if (f.t === "questions") return `<div class="${cls}">${E(f.l)}${(v || []).map((q, i) => `<div class="fp-box"><h4><span>Question ${i + 1}</span><button type="button" class="fp-x" data-fp="qdel" data-k="${k}" data-i="${i}">Delete</button></h4>
        <label class="fp-f" style="margin-bottom:8px">Question<textarea data-f="${k}.${i}.q">${E(q.q || "")}</textarea></label>
        <div class="fp-opts">${[0, 1, 2, 3].map(j => `<label class="fp-f">Option ${"ABCD"[j]}<input data-f="${k}.${i}.o.${j}" value="${E((q.o || [])[j] || "")}"></label>`).join("")}</div>
        <div class="fp-grid" style="margin:8px 0 0"><label class="fp-f">Right answer<select data-f="${k}.${i}.a">${[0, 1, 2, 3].map(j => `<option value="${j}"${+q.a === j ? " selected" : ""}>${"ABCD"[j]}</option>`).join("")}</select></label>
        <label class="fp-f wide">Explanation<textarea data-f="${k}.${i}.why">${E(q.why || "")}</textarea></label></div></div>`).join("")}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-out btn-sm" type="button" data-fp="qadd" data-k="${k}">＋ Add question</button><button class="btn btn-out btn-sm" type="button" data-fp="qpaste" data-k="${k}">📋 Paste many questions</button><button class="btn btn-out btn-sm" type="button" data-fp="qfile" data-k="${k}">⤒ Excel / Word file</button></div>
      <span class="fp-help">Excel columns: Question | A | B | C | D | Answer (A–D) | Explanation. Word: same format as "Paste many questions".</span></div>`;
    const typ = f.t === "number" ? "number" : f.t === "date" ? "date" : f.t === "month" ? "month" : "text";
    return `<label class="${cls}">${E(f.l)}<input type="${typ}" data-f="${k}" value="${E(v == null ? "" : v)}"${f.ph ? ` placeholder="${E(f.ph)}"` : ""}${f.list ? ` list="fpl-${f.k}"` : ""}${typ === "number" ? ' step="any"' : ""}>${f.list ? `<datalist id="fpl-${f.k}">${f.list.map(x => `<option value="${E(x)}">`).join("")}</datalist>` : ""}</label>`;
  }
  function form() {
    const { E } = A(), s = cfg();
    $("freeBody").innerHTML = bar() + (s.single ? `<div class="bar" style="margin-bottom:12px"><a class="btn btn-out btn-sm" href="${s.page}" target="_blank" rel="noopener">👁 Open page</a></div>` : `<div class="bar" style="margin-bottom:12px"><button class="btn btn-out btn-sm" type="button" data-fp="back">← Back to list</button></div>`) +
      `<h3 style="margin:0 0 10px;font:700 1.15rem var(--fh)">${s.single ? E(s.label) : edit === "__new" ? "Add – " + E(s.label) : "Edit – " + E(s.label)}</h3>
      <div class="fp-grid">${s.fields.map(f => field(f, work)).join("")}</div><div class="bar nt-pub"><button class="btn btn-pri" type="button" data-fp="save">Save</button></div>`;
  }

  // ---------- read the form back ----------
  const IOK = /^(H2|H3|H4|P|UL|OL|LI|B|STRONG|I|EM|U|S|BR|MARK|SUB|SUP|DIV|SPAN|TABLE|THEAD|TBODY|TR|TD|TH|A|IMG|BLOCKQUOTE|HR|CODE|PRE)$/;
  function clean(h) {
    const d = new DOMParser().parseFromString("<div>" + (h || "") + "</div>", "text/html"), r = d.body.firstChild;
    (function w(el) { [...el.children].forEach(n => {
      if (!IOK.test(n.tagName)) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|FORM|INPUT|LINK|META|BUTTON|TEXTAREA|SELECT)$/.test(n.tagName)) { n.remove(); return; } w(n); n.replaceWith(...n.childNodes); return; }
      [...n.attributes].forEach(x => { const keep = (n.tagName === "A" && x.name === "href" && /^(https?:|mailto:|[\w-]+\.html|#)/i.test(x.value)) || (n.tagName === "IMG" && x.name === "src" && /^(https:|assets\/uploads\/)/i.test(x.value)) || (n.tagName === "IMG" && x.name === "alt") || (/^(TD|TH)$/.test(n.tagName) && /^(colspan|rowspan)$/.test(x.name));
        if (!keep) n.removeAttribute(x.name); });
      if (n.tagName === "A") { n.setAttribute("target", "_blank"); n.setAttribute("rel", "noopener"); }
      w(n); }); })(r);
    return r.innerHTML.replace(/<span>|<\/span>/g, "").replace(/<div><br><\/div>/g, "").trim();
  }
  const parseRows = t => String(t || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => (l.includes("\t") ? l.split("\t") : l.split("|")).map(c => c.trim()));
  function collect() {
    const s = cfg(), box = $("freeBody"), o = work;
    const put = (k, v) => { const p = k.split("."); let c = o; p.slice(0, -1).forEach((x, i) => { if (c[x] == null) c[x] = /^\d+$/.test(p[i + 1]) ? [] : {}; c = c[x]; }); c[p[p.length - 1]] = v; };
    box.querySelectorAll("[data-f]").forEach(el => { const k = el.dataset.f, f = s.fields.find(x => x.k === k);
      let v = el.type === "checkbox" ? el.checked : el.value.trim(); if (/\.a$/.test(k)) v = +v; if (f && f.t === "number") v = v === "" ? "" : +v; put(k, v); });
    box.querySelectorAll("[data-rich]").forEach(el => put(el.dataset.rich, clean(el.innerHTML)));
    box.querySelectorAll("[data-trows]").forEach(el => { const k = el.dataset.trows, f = s.fields.find(x => x.k === k), rows = parseRows(el.value);
      if (f && f.obj) { put(k, rows.map(r => Object.fromEntries(f.obj.map((c, i) => [c, f.num ? +(r[i] || 0) : r[i] || ""])))); return; }
      const ci = box.querySelector(`[data-tcols="${CSS.escape(k)}"]`), cols = f && f.fixed ? f.fixed : ci ? ci.value.split("|").map(x => x.trim()).filter(Boolean) : [];
      put(k, { cols, rows: rows.map(r => { const x = r.slice(0, Math.max(cols.length, 1)); while (x.length < cols.length) x.push(""); return x; }) }); });
    if (!o.hide) delete o.hide;
  }

  // ---------- rich text toolbar ----------
  let lastRange = null;
  document.addEventListener("selectionchange", () => { const sel = getSelection(); if (sel.rangeCount && sel.anchorNode && sel.anchorNode.parentElement && sel.anchorNode.parentElement.closest && sel.anchorNode.parentElement.closest(".fp-rich")) lastRange = sel.getRangeAt(0).cloneRange(); });
  const restore = ed => { ed.focus(); if (lastRange && ed.contains(lastRange.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(lastRange); } };
  async function upload(accept) {
    const { writeB64, b64FromBytes, say } = A();
    return new Promise(ok => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = accept;
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return ok(null);
        if (f.size > 20 * 1024 * 1024) { say("The file is bigger than 20 MB.", "err"); return ok(null); }
        const name = "free-" + Date.now().toString(36) + "-" + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+/, "").slice(-60);
        try { say("Uploading…", "info", true); await writeB64("assets/uploads/" + name, b64FromBytes(new Uint8Array(await f.arrayBuffer())), "Admin: upload " + name); say("Uploaded.", "ok"); ok("assets/uploads/" + name); }
        catch (e) { say("Could not upload: " + e.message, "err"); ok(null); } };
      inp.click(); });
  }
  async function cmd(tb, c) {
    const ed = tb.nextElementSibling; restore(ed);
    if (/^(h2|h3|p)$/.test(c)) return document.execCommand("formatBlock", false, c.toUpperCase());
    if (c === "link") { const u = prompt("Link (https://… or a page like gk.html)"); if (u) document.execCommand("createLink", false, u.trim()); return; }
    if (c === "table") { const n = prompt("How many columns and rows? e.g. 3x5", "3x4"); const m = /(\d+)\s*[x×*]\s*(\d+)/i.exec(n || ""); if (!m) return;
      const c1 = Math.min(+m[1], 10), r1 = Math.min(+m[2], 60);
      document.execCommand("insertHTML", false, `<table><thead><tr>${"<th>Heading</th>".repeat(c1)}</tr></thead><tbody>${("<tr>" + "<td>&nbsp;</td>".repeat(c1) + "</tr>").repeat(r1)}</tbody></table><p><br></p>`); return; }
    if (c === "img") { const u = await upload("image/*"); if (u) { restore(ed); document.execCommand("insertHTML", false, `<img src="${u}" alt="">`); } return; }
    document.execCommand(c, false, null);
  }

  // paste many questions: blocks separated by a blank line – question, 4 options (A) … D)), "Answer: B", optional "Explanation: …"
  function pasteQs(text) {
    return text.split(/\n\s*\n/).map(b => b.split(/\r?\n/).map(l => l.trim()).filter(Boolean)).filter(b => b.length >= 5).map(b => {
      const q = { q: "", o: [], a: 0, why: "" }; const qs = [];
      b.forEach(l => { let m;
        if ((m = /^\(?([A-Da-d])[).:\]]\s*(.+)$/.exec(l)) && q.o.length < 4) q.o["abcd".indexOf(m[1].toLowerCase())] = m[2];
        else if ((m = /^(ans(wer)?|उत्तर)\s*[:.\-]?\s*\(?([A-Da-d])\)?/i.exec(l))) q.a = "abcd".indexOf(m[3].toLowerCase());
        else if ((m = /^(explanation|exp|solution|व्याख्या)\s*[:.\-]\s*(.*)$/i.exec(l))) q.why = m[2];
        else if (q.why) q.why += " " + l; else if (!q.o.length) qs.push(l.replace(/^(q(uestion)?\s*)?\d+[).:]\s*/i, "")); });
      q.q = qs.join(" "); q.o = [0, 1, 2, 3].map(i => q.o[i] || ""); return q; }).filter(q => q.q && q.o.every(Boolean));
  }

  // questions from an Excel or Word file (the readers load only when needed)
  const lib = (src, name) => window[name] ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = () => no(new Error("could not load the file reader")); document.head.appendChild(sc); });
  async function fromExcel(f) {
    await lib("https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js", "XLSX");
    const wb = XLSX.read(await f.arrayBuffer()), rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    const pick = (r, names) => { const k = Object.keys(r).find(x => names.includes(x.trim().toLowerCase())); return k ? String(r[k]).trim() : ""; };
    return rows.map(r => { const o = ["a", "b", "c", "d"].map(l => pick(r, [l, "option " + l, "option" + l, "opt " + l, "(" + l + ")"])); const ans = pick(r, ["answer", "ans", "correct", "right answer"]).toLowerCase().replace(/[^a-d1-4]/g, "");
      return { q: pick(r, ["question", "q", "questions"]), o, a: /^[1-4]$/.test(ans) ? +ans - 1 : Math.max(0, "abcd".indexOf(ans[0] || "a")), why: pick(r, ["explanation", "solution", "why"]) }; }).filter(q => q.q && q.o.every(Boolean));
  }
  async function fromWord(f) {
    await lib("https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js", "mammoth");
    const r = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() });
    // Word puts a blank line after every paragraph, so a new question starts at a numbered line ("1." or "Q1.")
    const blocks = []; r.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(l => { if (/^(q(uestion)?\s*)?\d+[).:]\s*/i.test(l) || !blocks.length) blocks.push([l]); else blocks[blocks.length - 1].push(l); });
    return pasteQs(blocks.map(b => b.join("\n")).join("\n\n"));
  }

  async function init() {
    if (!$("freeBody")) return;
    sec = sec || "guides"; edit = null; work = null;
    $("freeBody").innerHTML = `<div class="mt-empty">Loading…</div>`;
    try { loading = loading || load(); await loading; } catch (e) { loading = null; $("freeBody").innerHTML = `<div class="mt-empty">Could not load: ${A().E(e.message)}</div>`; return; }
    list();
    if (init.done) return; init.done = true;
    $("freeBody").addEventListener("mousedown", e => { if (e.target.closest(".fp-tb button")) e.preventDefault(); });
    $("freeBody").addEventListener("click", async e => {
      const tbb = e.target.closest(".fp-tb button"); if (tbb) return cmd(tbb.parentElement, tbb.dataset.cmd);
      const b = e.target.closest("[data-fp]"); if (!b) return; const a = b.dataset.fp, s = cfg(), { say, slug } = A();
      if (a === "sec") { sec = b.dataset.id; edit = null; work = null; list(); return; }
      const L = coll(s);
      if (a === "new") { edit = "__new"; work = {}; s.fields.forEach(f => { if (f.now) work[f.k] = today(); if (f.t === "tabs" || f.t === "questions") work[f.k] = []; if (f.t === "select") work[f.k] = f.opts[0][0]; });
        if (s.id === "typing") work.minutes = 10; form(); return; }
      if (a === "edit") { edit = +b.dataset.i; work = clone(L[edit]); form(); return; }
      if (a === "back") { edit = null; work = null; list(); return; }
      if (a === "up" || a === "down") { const i = +b.dataset.i, j = a === "up" ? i - 1 : i + 1; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]];
        try { await A().writeData(s.file, s.v, fileVal(s), SECTIONS.find(x => x.file === s.file && x.note).note); say("Order saved.", "ok"); } catch (er) { [L[i], L[j]] = [L[j], L[i]]; say("Could not save: " + er.message, "err"); } list(); return; }
      if (a === "del") { const i = +b.dataset.i, x = L[i]; if (!A().confirmBox(`Delete "${nameOf(s, x)}"?`)) return; L.splice(i, 1);
        try { await A().writeData(s.file, s.v, fileVal(s), SECTIONS.find(y => y.file === s.file && y.note).note); say("Deleted.", "ok"); } catch (er) { L.splice(i, 0, x); say("Could not delete: " + er.message, "err"); } list(); return; }
      if (!work) return;
      if (a === "upload") { const u = await upload(b.dataset.accept); if (u) { collect(); setK(work, b.dataset.k, u); form(); } return; }
      collect();
      const arr = k => { let v = getK(work, k); if (!Array.isArray(v)) { v = []; setK(work, k, v); } return v; };
      if (a === "tadd") { arr(b.dataset.k).push({ t: "", html: "" }); form(); return; }
      if (a === "tdel") { if (!A().confirmBox("Delete this tab?")) return; arr(b.dataset.k).splice(+b.dataset.i, 1); form(); return; }
      if (a === "tup") { const v = arr(b.dataset.k), i = +b.dataset.i; [v[i - 1], v[i]] = [v[i], v[i - 1]]; form(); return; }
      if (a === "qadd") { arr(b.dataset.k).push({ q: "", o: ["", "", "", ""], a: 0, why: "" }); form(); return; }
      if (a === "qdel") { arr(b.dataset.k).splice(+b.dataset.i, 1); form(); return; }
      if (a === "qpaste") { const t = prompt("Paste questions. Leave a blank line between questions. Format:\n\n1. Question text\nA) option\nB) option\nC) option\nD) option\nAnswer: B\nExplanation: …"); if (!t) return;
        const qs = pasteQs(t); if (!qs.length) return say("No questions found. Check the format: question, A) to D) options, Answer: B.", "err"); arr(b.dataset.k).push(...qs); form(); say(qs.length + " questions added. Press Save.", "ok"); return; }
      if (a === "qfile") { const k = b.dataset.k, inp = document.createElement("input"); inp.type = "file"; inp.accept = ".xlsx,.xls,.csv,.docx";
        inp.onchange = async () => { const f = inp.files[0]; if (!f) return;
          try { say("Reading the file…", "info", true); const qs = /\.docx$/i.test(f.name) ? await fromWord(f) : await fromExcel(f);
            if (!qs.length) return say("No questions found in the file. Check the format.", "err"); collect(); arr(k).push(...qs); form(); say(qs.length + " questions added. Press Save.", "ok"); }
          catch (er) { say("Could not read the file: " + er.message, "err"); } };
        inp.click(); return; }
      if (a === "save") {
        const miss = s.fields.find(f => f.req && !String(getK(work, f.k) || "").trim()); if (miss) return say(`Fill in "${miss.l}".`, "err");
        const bad = s.fields.filter(f => f.t === "questions").flatMap(f => getK(work, f.k) || []).findIndex(q => !q.q || (q.o || []).some(o => !o)); if (bad >= 0) return say(`Question ${bad + 1} needs the question and all 4 options.`, "err");
        if (s.fields.some(f => f.t === "tabs")) work.tabs = (work.tabs || []).filter(t => t.t || t.html);
        const before = clone(fileVal(s));
        if (s.single) FD[s.file] = Object.assign(fileVal(s), work);
        else if (edit === "__new") { if (s.idFrom) { let id = slug(work[s.idFrom] || "item").slice(0, 60) || "item", k = 2; const base = id; while (L.some(x => x.id === id)) id = base + "-" + k++; work.id = id; }
          if (s.id === "vocab" && L.some(x => x.date === work.date)) return say("There is already a word for " + work.date + ". Pick another date.", "err"); L.push(work); }
        else L[edit] = work;
        try { say("Saving…", "info", true); await A().writeData(s.file, s.v, fileVal(s), SECTIONS.find(x => x.file === s.file && x.note).note); say("Saved. It shows on the page in about a minute.", "ok");
          if (s.single) { work = clone(fileVal(s)); form(); } else { edit = null; work = null; list(); } }
        catch (er) { FD[s.file] = before; say("Could not save: " + er.message, "err"); }
      }
    });
  }
  // loads when the tab is first opened (keeps the admin page quick)
  const tab = document.querySelector('#atabs [data-t="free"]'); if (tab) tab.addEventListener("click", () => { if (!init.done) init(); });
  // open a section straight away (used by the "＋ Add / ✎ Edit" buttons on the student pages – admin.html?go=free&…)
  async function open(o) {
    const S = SECTIONS.find(x => x.id === o.sec) || SECTIONS.find(x => o.page && x.page === o.page && !x.single) || SECTIONS.find(x => o.page && x.page === o.page);
    if (S) sec = S.id; edit = null; work = null;
    await init(); if (!S) return;
    const click = q => { const b = $("freeBody").querySelector(q); if (b) b.click(); };
    if (o.isNew && !S.single) click('[data-fp="new"]');
    else if (o.id && !S.single) { const i = coll(S).findIndex(x => x && x.id === o.id); if (i >= 0) click(`[data-fp="edit"][data-i="${i}"]`); }
  }
  window.AdminFree = { init, open };
})();
