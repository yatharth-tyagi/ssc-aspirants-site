// Builds one exam page (ssc-cgl.html, ssc-chsl.html ...) from data/exams.js and data/topics.js.
// The page's <body data-exam="cgl"> says which exam to show.
// The page has tabs, each its own section: Exam pattern, Full mock tests, Section-wise tests,
// PYQs and Notes & PDFs. The address ends in #pattern, #mock, #sectional, #pyq or #notes.
// Section-wise tests also hold subject-wise and chapter tests (they mean the same here).
// PYQs has two parts: full PYQ papers ("PYQ paper") and section-wise PYQs ("PYQ section-wise test").
// The exam page itself is the exam's test series: what Admin → Test series sets for this exam (free / paid / free trial /
// coming soon / opens on a date, price, notes and PDFs) shows right here – there is no separate "packs" tab.
(function () {
  // same as SSCTiers in site.js (this file runs before site.js)
  const SSCTiers = window.SSCTiers || (ex => ex.tiers && ex.tiers.length ? ex.tiers : [{ id: "t1", name: ex.stage || "Tier 1", minutes: parseInt(ex.time) || 60, plus: 2, minus: 0.5, negative: ex.negative || "", pattern: ex.pattern || [] }]);
  const ex = (window.EXAMS || []).find(e => e.id === (document.body.dataset.exam || new URLSearchParams(location.search).get("e")));
  if (ex && !document.body.dataset.exam) { document.body.dataset.title = ex.name; document.title = ex.name + " – Exam Pattern, Mock Tests & PYQs | SSCAspirants_Official"; }
  const box = document.getElementById("content");
  if (!ex) { box.innerHTML = '<p>Exam not found. <a href="series.html">See all exams</a></p>'; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mins = q => Math.max(10, Math.round(q * 0.6));
  const card = (title, meta, href, id) => `<div class="card test"${id ? ` data-tcard="${esc(id)}"` : ""}><span class="pill ${href ? "ok" : "soon"}">${href ? "Available" : "Coming soon"}</span>
    <b>${esc(title)}</b><div class="meta">${meta}</div>${href ? `<a class="btn btn-pri" href="${href}">Start test</a>` : `<span class="btn off" aria-disabled="true">Coming soon</span>`}</div>`;
  const groupFor = name => {
    const n = name.toLowerCase();
    return Object.entries(window.TOPICS || {}).find(([, g]) => g.match.some(m => n.includes(m)));
  };

  // tests published from the admin page (data/tests.js) for this exam
  const TIERS = SSCTiers(ex);
  let tier = TIERS.find(t => t.id === new URLSearchParams(location.search).get("tier")) || TIERS[0];
  const tierOf = t => t.tier || "t1";
  const empty = what => `<div class="card empty"><b>${what} for ${esc(ex.name)}${TIERS.length > 1 ? " " + esc(tier.name) : ""} are coming soon.</b><span>New tests appear here as soon as they are published.</span></div>`;
  const testsOf = types => Object.entries(window.TESTS || {}).filter(([id]) => !HIDDEN(id)).filter(([, t]) => (t.exam === ex.id || t.exam === "all") && types.includes(t.type) && (t.exam === "all" || tierOf(t) === tier.id));
  // ---------- this exam's test series (Admin → Test series) ----------
  const SER = window.SERIES || {}, openPaid = !!SER.openPaid, TODAY = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const SL = { "ser.free": "Free", "ser.paid": "Paid", "ser.soon": "Coming soon", "ser.trial": "Free trial", "ser.opens": "Opens {date}", "ser.freeNow": "Free for now",
    "ser.buySoon": "Buy now – coming soon", "ser.buyNote": "Online payment is starting soon. Free tests inside are open now.", "ser.validity": "Valid for {days} days" };
  const L = (k, v) => window.SSCL ? SSCL(k, v) : String(SL[k] || k).replace(/\{(\w+)\}/g, (m, x) => v && v[x] != null ? v[x] : m);
  const SR = (SER.list || []).filter(x => x && !x.hide && (x.exam === ex.id || x.exam === "all")).sort((a, b) => (a.exam === "all") - (b.exam === "all"));
  const fmt = d => { try { return new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return d; } };
  // an item's status: its own, or the series' one; a future date = opens later (same rule as the Test series page and the server)
  const stOf = (s, it) => { let st = it.status && it.status !== "series" ? it.status : (s.status || "free"); if (s.status === "soon") st = "soon";
    if (st !== "hidden" && it.date && it.date > TODAY) st = "opens"; if (st !== "hidden" && st !== "opens" && (it.kind === "test" || it.kind === "note") && !it.ref) st = "soon"; return st; };
  const locked = st => st === "soon" || st === "opens" || (st === "paid" && !openPaid);
  const badge = (st, it, s) => { const k = { free: "ok", trial: "ok", paid: "paid", soon: "soon", opens: "soon" }[st] || "ok";
    const t = st === "opens" ? L("ser.opens", { date: fmt(it.date) }) : st === "paid" ? (openPaid ? L("ser.freeNow") : L("ser.paid") + (s.price ? " · ₹" + s.price : "")) : L("ser." + (st === "trial" ? "trial" : st === "soon" ? "soon" : "free"));
    return `<span class="pill ${k}">${esc(t)}</span>`; };
  const SMAP = {};
  for (const s of SR) for (const it of s.items || []) if (it && it.kind === "test" && it.ref && !SMAP[it.ref]) SMAP[it.ref] = { s, it, st: stOf(s, it) };
  const HIDDEN = id => SMAP[id] && SMAP[id].st === "hidden";
  const tcard = ([id, t]) => SMAP[id] ? scard(id, t) : card(t.title, `<span>${t.questions.length} questions</span><span>${t.minutes} min</span><span>+${t.plus} / −${t.minus}</span>${t.section ? `<span>${esc(t.section)}</span>` : ""}${t.year ? `<span>${esc(t.year)}${t.shift ? " · " + esc(t.shift) : ""}</span>` : ""}`, "test.html?id=" + encodeURIComponent(id), id);
  // a test that is in this exam's test series: its status, and locked when paid / coming soon / opens later
  function scard(id, t) { const { s, it, st } = SMAP[id], lk = locked(st);
    const meta = `<span>${t.questions.length} questions</span><span>${t.minutes} min</span><span>+${t.plus} / −${t.minus}</span>${t.section ? `<span>${esc(t.section)}</span>` : ""}${it.note ? `<span>${esc(it.note)}</span>` : ""}`;
    return `<div class="card test" data-tcard="${esc(id)}">${badge(st, it, s)}<b>${lk ? "🔒 " : ""}${esc(t.title)}</b><div class="meta">${meta}</div>${lk ? `<span class="btn off" aria-disabled="true">${esc(st === "paid" ? L("ser.paid") : st === "opens" ? L("ser.opens", { date: fmt(it.date) }) : L("ser.soon"))}</span>` : `<a class="btn btn-pri" href="test.html?id=${encodeURIComponent(id)}">Start test</a>`}</div>`; }
  // "coming soon" tests planned in the test series (no test attached yet) go to the tab that matches their section
  const tabFor = sec => /pyq|previous/i.test(sec) ? "pyq" : /section|subject|chapter|topic/i.test(sec) ? "sectional" : "mock";
  const PLAN = SR.flatMap(s => (s.items || []).filter(it => it && it.kind === "test" && !it.ref).map(it => ({ s, it, st: stOf(s, it) })).filter(x => x.st !== "hidden"));
  const planned = tab => { const l = PLAN.filter(x => tabFor(x.it.section || "") === tab); return l.length ? `<div class="tests">${l.map(({ s, it, st }) =>
    `<div class="card test">${badge(st === "opens" ? "opens" : "soon", it, s)}<b>${esc(it.title || "New test")}</b><div class="meta">${it.qs ? `<span>${esc(it.qs)} questions</span>` : ""}${it.min ? `<span>${esc(it.min)} min</span>` : ""}${it.note ? `<span>${esc(it.note)}</span>` : ""}</div><span class="btn off" aria-disabled="true">${esc(st === "opens" ? L("ser.opens", { date: fmt(it.date) }) : L("ser.soon"))}</span></div>`).join("")}</div>` : ""; };
  const listOf = (types, what, tab) => { const l = testsOf(types), pl = tab ? planned(tab) : ""; return l.length || pl ? `${l.length ? `<div class="tests">${l.map(tcard).join("")}</div>` : ""}${pl}` : empty(what); };

  const TABS = [
    ["pattern", "Exam pattern"], ["mock", "Full mock tests"], ["sectional", "Section-wise tests"],
    ["pyq", "PYQs"], ["notes", "Notes"]
  ];
  // notes, PDFs and links added to this exam's test series (Admin → Test series)
  // notes written for this exam (Notes → each note's "exams"), shown subject by subject
  const NT = window.NOTES || {}, keys = [ex.id, ex.short, String(ex.name || "").replace(/^SSC\s+/i, "")].map(x => String(x || "").toLowerCase()).filter(Boolean);
  const forExam = n => { const tk = String(n.exams || "").split(/[,/]/).map(x => x.trim().replace(/^SSC\s+/i, "").toLowerCase()).filter(Boolean);
    return !tk.length || tk.some(t => keys.some(k => t === k || (t.length > 3 && k.length > 3 && (t.startsWith(k) || k.startsWith(t))))); };
  const NOTEMAP = {}; for (const s of SR) for (const it of s.items || []) if (it && it.kind === "note" && it.ref && !NOTEMAP[it.ref]) NOTEMAP[it.ref] = { s, it, st: stOf(s, it) };
  const SUBN = (window.SUBJECTS || []).map(sb => ({ sb, ch: (sb.chapters || []).filter(c => NT[c.id] && !NT[c.id].hide && forExam(NT[c.id]) && !(NOTEMAP[c.id] && NOTEMAP[c.id].st === "hidden")) })).filter(x => x.ch.length);
  const LISTED = new Set(SUBN.flatMap(x => x.ch.map(c => c.id)));
  const EXTRA = SR.flatMap(s => (s.items || []).filter(it => it && it.kind !== "test" && !(it.kind === "note" && LISTED.has(it.ref))).map(it => ({ s, it, st: stOf(s, it) })).filter(x => x.st !== "hidden"));

  // ---------- panels (built for the chosen tier) ----------
  function build() {
  const P = tier.pattern || [], qs = P.reduce((a, r) => a + (+r[1] || 0), 0), marks = P.reduce((a, r) => a + (+r[2] || 0), 0);
  const pattern = `
    <div class="sec-head"><h2>${esc(ex.name)} ${esc(tier.name)} pattern</h2><p>Every test in this series follows this pattern</p></div>
    <div class="facts">
      <div class="fact"><b>${qs}</b><span>Questions</span></div>
      <div class="fact"><b>${marks}</b><span>Total marks</span></div>
      <div class="fact"><b>${tier.minutes} min</b><span>Time</span></div>
      <div class="fact"><b class="small">${esc(tier.negative || "−" + tier.minus + " per wrong answer")}</b><span>Negative marking</span></div>
    </div>
    <div class="card ptable"><table>
      <thead><tr><th>Section</th><th>Questions</th><th>Marks</th><th>Time</th></tr></thead>
      <tbody>${P.map(r => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3] ? r[3] + " min" : "–"}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td>Total</td><td>${qs}</td><td>${marks}</td><td>${tier.minutes} min</td></tr></tfoot>
    </table></div>
    <p class="muted">Posts: ${esc(ex.posts)}. Always check the latest official SSC notice for changes.</p>`;

  const mock = `
    <div class="sec-head"><h2>${esc(ex.name)} ${esc(tier.name)} – full mock tests</h2><p>Complete paper · real exam interface · English / Hindi</p></div>
    ${listOf(["Full mock test"], "Full mock tests", "mock")}`;

  // tests grouped by their section (the exam's own sections first, then any others)
  const secOf = t => t.section || (t.questions[0] || {}).section || "";
  const bySection = (list, other) => { if (!list.length) return "";
    const rows = P.map(([name, q, m]) => { const l = list.filter(([, t]) => secOf(t) === name);
      return l.length ? `<h3 class="grp">${esc(name)} <span>${q} questions · ${m} marks</span></h3><div class="tests">${l.map(tcard).join("")}</div>` : ""; }).join("");
    const rest = list.filter(([, t]) => !P.some(r => r[0] === secOf(t)));
    return rows + (rest.length ? `<h3 class="grp">${esc(other)}</h3><div class="tests">${rest.map(tcard).join("")}</div>` : ""); };

  const seen = new Set();
  const topicHtml = P.map(([name]) => {
      const g = groupFor(name); if (!g || seen.has(g[0])) return ""; seen.add(g[0]);
      const list = g[1].topics.map(t => typeof t === "string" ? { name: t } : t).filter(t => t.link);
      return list.length ? `<h3 class="grp">${esc(g[1].label)} <span>${list.length} topics</span></h3>
        <div class="topics">${list.map(t => `<div class="topic"><span><b>${esc(t.name)}</b></span><a class="btn btn-pri" href="${t.link}">Start</a></div>`).join("")}</div>` : "";
    }).join("");
  // section-wise = section-wise + subject-wise + chapter tests
  const secHtml = bySection(testsOf(["Section-wise test", "Subject-wise test", "Chapter test"]), "Subject and chapter tests") + planned("sectional");
  const sectional = `
    <div class="sec-head"><h2>${esc(ex.name)} ${esc(tier.name)} – section-wise tests</h2><p>One section, subject or chapter at a time</p></div>
    ${secHtml || (topicHtml ? "" : empty("Section-wise tests"))}${topicHtml}`;

  // PYQs: full papers (newest year first) and section-wise PYQs
  const yr = ([, t]) => parseInt(t.year) || 0;
  const pyqFull = testsOf(["PYQ paper"]).sort((a, b) => yr(b) - yr(a)), pyqSec = testsOf(["PYQ section-wise test"]).sort((a, b) => yr(b) - yr(a));
  const years = [...new Set(pyqFull.map(yr))];
  const pyqFullHtml = pyqFull.length ? years.map(y => `<h3 class="grp">${y ? esc(ex.name) + " " + y : "Other years"} <span>${pyqFull.filter(x => yr(x) === y).length} paper${pyqFull.filter(x => yr(x) === y).length === 1 ? "" : "s"}</span></h3><div class="tests">${pyqFull.filter(x => yr(x) === y).map(tcard).join("")}</div>`).join("") : "";
  const pyq = `
    <div class="sec-head"><h2>${esc(ex.name)} ${esc(tier.name)} – full PYQ papers</h2><p>Real previous year papers in the exam interface</p></div>
    ${pyqFullHtml + planned("pyq") || empty("Full PYQ papers")}
    <div class="sec-head" style="margin-top:18px"><h2>${esc(ex.name)} ${esc(tier.name)} – section-wise PYQs</h2><p>Previous year questions of one section at a time</p></div>
    ${bySection(pyqSec, "Other sections") || empty("Section-wise PYQs")}`;

  // notes, PDFs and links of this exam's test series
  const icon = { note: "📘", pdf: "📄", link: "🔗" };
  const nlink = it => it.kind === "note" ? "note.html?id=" + encodeURIComponent(it.ref) : it.url || it.ref || "#";
  const secs = [...new Set(EXTRA.map(x => x.it.section || ""))];
  const nrow = c => { const m = NOTEMAP[c.id], lk = m && locked(m.st), soon = NT[c.id].soon;
    return `<div class="topic"><span><b>${lk ? "🔒" : "📘"} ${esc(c.title)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ""}</span>${soon ? `<span class="pill soon">${esc(L("ser.soon"))}</span>` : lk ? badge(m.st, m.it, m.s) : `<a class="btn btn-pri" href="note.html?id=${encodeURIComponent(c.id)}">Read notes</a>`}</div>`; };
  const notes = `
    <div class="sec-head"><h2>${esc(ex.name)} – notes</h2><p>Chapter-wise notes and study material for this exam</p></div>
    ${!SUBN.length && !EXTRA.length ? `<div class="card empty"><b>Notes for ${esc(ex.name)} are coming soon.</b><span>New notes appear here as soon as they are published.</span></div>` : ""}
    ${SUBN.map(({ sb, ch }) => `<h3 class="grp">${esc(sb.name)} <span>${ch.length} chapter${ch.length === 1 ? "" : "s"}</span></h3><div class="topics">${ch.map(nrow).join("")}</div>`).join("")}
    ${secs.map(sec => `${sec ? `<h3 class="grp">${esc(sec)}</h3>` : ""}<div class="topics">${EXTRA.filter(x => (x.it.section || "") === sec).map(({ s, it, st }) => { const lk = locked(st);
      return `<div class="topic"><span><b>${lk ? "🔒" : icon[it.kind] || "•"} ${esc(it.title || "Untitled")}</b>${it.note ? `<span>${esc(it.note)}</span>` : ""}</span>${lk ? badge(st, it, s) : `<a class="btn btn-pri" href="${esc(nlink(it))}"${it.kind === "note" ? "" : ' target="_blank" rel="noopener"'}>Open</a>`}</div>`; }).join("")}</div>`).join("")}`;

  return { pattern, mock, sectional, pyq, notes };
  }
  let PANELS = build();
  // the price of this exam's paid test series (if any) shows on the exam's banner
  const PAID = SR.find(s => s.status === "paid");

  box.innerHTML = `
  <style>
  .ex-hero{position:relative;overflow:hidden;border-radius:22px;padding:clamp(22px,4vw,36px);color:#fff;display:flex;flex-wrap:wrap;gap:22px;align-items:center;
    background:radial-gradient(circle at 90% 120%,#FF8A0040 0,transparent 45%),linear-gradient(135deg,var(--pri) 0%,var(--side) 100%);box-shadow:var(--shadow)}
  .ex-ic{flex:none;width:92px;height:92px;border-radius:24px;display:grid;place-items:center;font:700 1.25rem var(--fh);border:3px solid #F5C451}
  .ex-hero h2{color:#fff;font-size:clamp(1.8rem,4vw,2.5rem)}
  .ex-hero p{margin:4px 0 0;color:#DDE3FF}
  .tabbar{display:flex;gap:6px;overflow-x:auto;padding:6px;background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);scrollbar-width:thin}
  .tabbar button{flex:none;min-height:44px;padding:8px 16px;border:0;border-radius:10px;background:transparent;color:var(--muted);font-weight:600;white-space:nowrap}
  .tabbar button:hover{color:var(--ink);background:var(--bg)}
  .tabbar button[aria-selected="true"]{background:var(--pri);color:var(--pri-ink)}
  .panel{display:flex;flex-direction:column;gap:14px}
  .panel>p{margin:0}
  .facts{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
  .fact{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px}
  .fact b{display:block;font:700 1.25rem var(--fh)}
  .fact b.small{font-size:1rem;line-height:1.4}
  .fact span{color:var(--muted);font-size:.9rem}
  .ptable{overflow-x:auto}
  .ptable table{border-collapse:collapse;width:100%;min-width:420px}
  .ptable th,.ptable td{text-align:left;padding:11px 14px;border-bottom:1px solid var(--line)}
  .ptable th{font-size:.8rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
  .ptable td:nth-child(n+2),.ptable th:nth-child(n+2){text-align:right;font-variant-numeric:tabular-nums}
  .ptable tfoot td{font-weight:700}
  .tests{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
  .test{display:flex;flex-direction:column;gap:10px}
  .test .pill{align-self:flex-start}
  .meta{display:flex;flex-wrap:wrap;gap:6px 14px;color:var(--muted);font-size:.92rem}
  .grp{font:700 1.1rem var(--fh);margin:12px 0 0;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline}
  .grp span{font:500 .9rem var(--fb);color:var(--muted)}
  .topics{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
  .topic{display:flex;gap:10px;align-items:center;justify-content:space-between;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
  .topic b{display:block;font-size:.98rem}
  .topic span span{font-size:.85rem;color:var(--muted)}
  .topic .btn{min-height:40px;padding:8px 14px}
  .stack{display:flex;flex-direction:column;gap:10px}
  .tierbar{display:flex;gap:8px;flex-wrap:wrap}
  .tierbar button{min-height:46px;padding:8px 22px;border-radius:12px;border:2px solid var(--line);background:var(--surface);color:var(--ink);font:700 1rem var(--fh)}
  .tierbar button[aria-pressed="true"]{background:linear-gradient(135deg,#1F3A93,#3F62D1);color:#fff;border-color:transparent;box-shadow:0 6px 16px rgba(31,58,147,.25)}
  .ex-price{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;margin-top:12px;font-size:.92rem;color:#DDE3FF}
  .ex-price b{font:800 1.4rem var(--fh);color:#fff}.ex-price s{opacity:.75}
  .pill.paid{background:#FFF4E5;color:#9A5B00}
  .empty{display:flex;flex-direction:column;gap:4px;text-align:center;padding:26px 18px;border-style:dashed}
  .empty span{color:var(--muted);font-size:.92rem}
  </style>
  <section class="ex-hero">
    <span class="ex-ic" data-exic="${esc(ex.id)}" data-size="92" style="background:${ex.color}">${esc(ex.short)}</span>
    <div style="flex:1 1 320px">
      <span class="pill gold">${esc(ex.level)}</span>
      <h2 style="margin-top:8px">${esc(ex.name)}</h2>
      <p>${esc(ex.full)}</p>
      ${PAID ? `<div class="ex-price"><b>${openPaid ? esc(L("ser.freeNow")) : "₹" + esc(PAID.price || 0)}</b>${PAID.mrp && +PAID.mrp > +PAID.price ? `<s>₹${esc(PAID.mrp)}</s>` : ""}${PAID.days ? `<span>${esc(L("ser.validity", { days: PAID.days }))}</span>` : ""}${openPaid ? "" : `<span>${esc(L("ser.buyNote"))}</span>`}</div>` : ""}
    </div>
  </section>
  ${TIERS.length > 1 ? `<div class="tierbar" role="group" aria-label="Tier">${TIERS.map(t => `<button type="button" data-tier="${esc(t.id)}" aria-pressed="${t.id === tier.id}">${esc(t.name)}</button>`).join("")}</div>` : ""}
  <div class="tabbar" role="tablist" aria-label="${esc(ex.name)} sections" id="tabbar">
    ${TABS.map(([id, label]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" data-tab="${id}">${label}</button>`).join("")}
  </div>
  ${TABS.map(([id]) => `<section class="panel" role="tabpanel" id="panel-${id}" aria-labelledby="tab-${id}" hidden>${PANELS[id]}</section>`).join("")}
  <section>
    <div class="sec-head"><h2>Other SSC exams</h2></div>
    <div class="chips">${EXAMS.filter(e => e.id !== ex.id).map(e => `<a class="chip" href="${esc(e.page || ("exam.html?e=" + encodeURIComponent(e.id)))}" style="text-decoration:none">${esc(e.name)}</a>`).join("")}</div>
  </section>`;

  // ---------- tabs ----------
  const bar = document.getElementById("tabbar");
  function open(id, scroll) {
    if (!PANELS[id] || !TABS.some(t => t[0] === id)) id = "pattern";
    TABS.forEach(([t]) => {
      document.getElementById("panel-" + t).hidden = t !== id;
      const b = document.getElementById("tab-" + t);
      b.setAttribute("aria-selected", t === id); b.tabIndex = t === id ? 0 : -1;
    });
    document.getElementById("tab-" + id).scrollIntoView({ block: "nearest", inline: "center" });
    if (scroll) bar.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  bar.addEventListener("click", e => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    history.replaceState(null, "", "#" + b.dataset.tab); open(b.dataset.tab, true);
  });
  bar.addEventListener("keydown", e => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const ids = TABS.map(t => t[0]), cur = ids.indexOf(document.activeElement.dataset.tab);
    const nxt = ids[(cur + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length];
    history.replaceState(null, "", "#" + nxt); open(nxt); document.getElementById("tab-" + nxt).focus();
  });
  const alias = h => ["tests", "series"].includes(h) ? "mock" : h === "subject" ? "sectional" : h;
  window.addEventListener("hashchange", () => open(alias(location.hash.slice(1)), true));
  const tb = box.querySelector(".tierbar");
  if (tb) tb.addEventListener("click", e => { const b = e.target.closest("[data-tier]"); if (!b) return;
    tier = TIERS.find(t => t.id === b.dataset.tier); PANELS = build();
    tb.querySelectorAll("[data-tier]").forEach(x => x.setAttribute("aria-pressed", x === b));
    TABS.forEach(([id]) => document.getElementById("panel-" + id).innerHTML = PANELS[id]);
    if (window.SSCTestCards) window.SSCTestCards();
    const u = new URL(location.href); if (tier.id === TIERS[0].id) u.searchParams.delete("tier"); else u.searchParams.set("tier", tier.id); history.replaceState(null, "", u); });
  const start = alias(location.hash.slice(1));
  open(start, !!PANELS[start]);

})();
