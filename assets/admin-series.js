// SSCAspirants_Official – Admin → Test series (owner and admins). Saves data/series.js; shown on series.html.
// A series belongs to an exam and holds tests, notes, PDFs and links. The series and every item inside
// can be Free, Free trial, Paid, Coming soon (or open on a date) or Hidden. Paid items stay locked on the
// server until payments are added – or open for everyone while "Open paid items free for now" is ticked.
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  const FILE = "data/series.js", NOTE = "Test series (Admin → Test series). status: free | paid | soon. items: kind test|note|pdf|link, ref = test/note id, status series|free|trial|paid|soon|hidden, date = opens on. openPaid: paid items open free until payments are added.";
  const SST = [["free", "Free"], ["paid", "Paid"], ["soon", "Coming soon"]];
  const IST = [["series", "Same as series"], ["free", "Free"], ["trial", "Free trial (free inside a paid series)"], ["paid", "Paid"], ["soon", "Coming soon"], ["hidden", "Hidden"]];
  const KINDS = [["test", "📝 Test"], ["note", "📘 Notes"], ["pdf", "📄 PDF"], ["link", "🔗 Link"]];
  const TAGS = ["New", "Popular", "Bestseller", "Limited offer", "Recommended", "Free", "2026 pattern"];
  let S = null, edit = null, work = null, loading = null;
  const clone = o => JSON.parse(JSON.stringify(o));
  const plain = h => String(h || "").replace(/<\/p>\s*<p>/g, "\n\n").replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').trim();
  const toHtml = t => { const { E } = A(); return String(t || "").trim() ? String(t).trim().split(/\n\s*\n/).map(p => "<p>" + E(p).replace(/\n/g, "<br>") + "</p>").join("") : ""; };

  document.head.insertAdjacentHTML("beforeend", `<style>
    .sr-it{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;align-items:end;border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:8px;background:var(--bg)}
    .sr-it label{display:flex;flex-direction:column;gap:4px;font-size:.78rem;font-weight:600}
    .sr-it input,.sr-it select{min-height:38px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit;font-size:14px;padding:0 8px;width:100%;box-sizing:border-box}
    .sr-it .b{display:flex;gap:4px}.sr-it .b button{min-width:34px;height:38px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font-weight:700;cursor:pointer}.sr-it .b button.x{color:var(--bad)}
    .sr-it .b{align-self:end}
    .sr-set{display:flex;gap:10px;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin-bottom:14px;background:var(--bg)}
    .sr-set label{display:flex;gap:8px;align-items:center;font-weight:600}.sr-set input[type=checkbox]{width:18px;height:18px}
    .sr-h3{margin:18px 0 10px;font:700 1.05rem var(--fh)}.sr-h3 .muted{font:500 .85rem var(--fb);margin-left:6px}
    .sr-exg{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));margin-bottom:6px}
    .sr-exc{display:flex;gap:12px;align-items:center;text-align:left;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;cursor:pointer;color:var(--ink);font:inherit}
    .sr-exc:hover{border-color:var(--pri)}.sr-exc b{display:block}.sr-exc span span{font-size:.85rem;color:var(--muted)}
    .sr-xhead{color:#fff;border-radius:14px;padding:14px 18px;margin-bottom:12px;display:flex;flex-direction:column;gap:2px}.sr-xhead b{font:800 1.25rem var(--fh)}.sr-xhead span{opacity:.9;font-size:.9rem}
    .sr-tabs{margin-bottom:10px}
    .tabbar.sr-tabs{display:flex;gap:6px;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:6px}
    .tabbar.sr-tabs button{border:0;background:transparent;min-height:40px;padding:0 14px;border-radius:10px;font:600 .93rem var(--fb);color:var(--muted);cursor:pointer}
    .tabbar.sr-tabs button:hover{color:var(--ink)}.tabbar.sr-tabs button[aria-selected=true]{background:var(--pri);color:#fff}
    .tabbar.sr-tabs button small{opacity:.75;margin-left:2px}.subbar.sr-tabs{background:var(--bg)}.subbar.sr-tabs button{min-height:36px;font-size:.88rem}.sr-xbody .list .item .t b .pill{margin-left:6px;font-size:.72rem}
    .tierbar.sr-tabs{display:flex;gap:8px;flex-wrap:wrap}.tierbar.sr-tabs button{min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);font-weight:700;cursor:pointer}.tierbar.sr-tabs button[aria-pressed=true]{background:var(--pri);color:#fff;border-color:var(--pri)}</style>`);

  async function load() { const v = await A().readData(FILE, "SERIES", null); S = v && Array.isArray(v.list) ? v : { openPaid: false, list: [] }; }
  const save = () => A().writeData(FILE, "SERIES", S, NOTE);
  const exName = id => !id || id === "all" ? "All SSC exams" : ((A().D.EXAMS || []).find(x => x.id === id) || {}).name || id;
  const T = () => A().isTeacher(), MY = () => A().mySubs() || [];
  const mineS = s => !T() || MY().includes(s.subject);
  const subName = id => ((A().D.SUBJECTS || []).find(x => x.id === id) || {}).name || id;
  const tests = () => Object.entries(A().D.TESTS || {}).filter(([, t]) => !T() || (t && MY().includes(t.subject))).map(([id, t]) => ({ id, title: (t && t.title) || id, exam: t && t.exam, qs: ((t && t.questions) || []).length, min: t && t.minutes }));
  const notes = () => Object.entries(A().D.NOTES || {}).filter(([, n]) => !T() || (n && MY().includes(n.subject))).map(([id, n]) => ({ id, title: (n && n.title) || id }));

  // ================= one place per exam: series settings + every test and note, laid out like the exam page =================
  let exView = null, exTab = "mock", exSub = {}, exTier = null;
  const EXS = () => (A().D.EXAMS || []).filter(x => !x.hide);
  const isExamSeries = s => !!(s && s.exam && s.exam !== "all" && !s.subject && S.list.find(x => x.exam === s.exam && !x.subject) === s);
  const seriesOf = id => S.list.find(x => x.exam === id && !x.subject);
  const STL = { soon: ["Coming soon", "soon"], free: ["Free", "ok"], paid: ["Paid", "gold"] };
  const testsFor = (id, tier) => Object.entries(A().D.TESTS || {}).filter(([, t]) => t && (t.exam === id || t.exam === "all") && (t.exam === "all" || !tier || (t.tier || "t1") === tier));
  function examGrid() {
    const { E } = A(), ex = EXS(), groups = ["", ...new Set(ex.map(x => x.group).filter(Boolean))];
    return groups.map(g => { const L = ex.filter(x => (x.group || "") === g); if (!L.length) return "";
      return `<h3 class="sr-h3">${E(g || "SSC exams")} <span class="muted">open an exam to see its series, tests and notes – just like students see them</span></h3><div class="sr-exg">${L.map(x => {
        const sr = seriesOf(x.id), st = STL[(sr && sr.status) || ""] || ["No series yet", ""], n = Object.values(A().D.TESTS || {}).filter(t => t && t.exam === x.id).length;
        return `<button type="button" class="sr-exc" data-sr="xopen" data-x="${E(x.id)}">${window.SSCIcons ? SSCIcons.exam(x, 44) : ""}<span><b>${E(x.name)}</b><span><span class="pill ${st[1]}">${E(st[0])}</span> ${n} test${n === 1 ? "" : "s"}</span></span></button>`; }).join("")}</div>`; }).join("");
  }
  const forExam = (ex, n) => { const keys = [ex.id, ex.short, String(ex.name || "").replace(/^SSC\s+/i, "")].map(x => String(x || "").toLowerCase()).filter(Boolean);
    const tk = String(n.exams || "").split(/[,/]/).map(x => x.trim().replace(/^SSC\s+/i, "").toLowerCase()).filter(Boolean);
    return !tk.length || tk.some(t => keys.some(k => t === k || (t.length > 3 && k.length > 3 && (t.startsWith(k) || k.startsWith(t))))); };
  function examView() {
    const { E } = A(), ex = (A().D.EXAMS || []).find(x => x.id === exView); if (!ex) { exView = null; return list(); }
    const sr = seriesOf(ex.id), si = sr ? S.list.indexOf(sr) : -1, TI = window.SSCTiers ? SSCTiers(ex) : [{ id: "t1", name: "Tier 1", pattern: ex.pattern || [] }];
    const tier = TI.find(t => t.id === exTier) || TI[0], P = tier.pattern || [];
    const all = testsFor(ex.id, tier.id), SMAP = {}; (sr && sr.items || []).forEach(it => { if (it.kind === "test" && it.ref) SMAP[it.ref] = it; });
    const mine = t => !T() || MY().includes(t.subject);
    const badge = (id, t) => { const it = SMAP[id], st = it && it.status !== "series" ? it.status : t.access || "";
      const L = { free: ["Free", "ok"], trial: ["Free trial", "ok"], paid: ["Paid", "gold"], soon: ["Coming soon", "soon"], hidden: ["Hidden", "soon"] }[st]; return L ? `<span class="pill ${L[1]}">${L[0]}</span>` : ""; };
    const row = ([id, t]) => `<div class="item"><span class="t"><b>${E(t.title)} ${badge(id, t)}${t.exam === "all" ? ' <span class="pill">All exams</span>' : ""}</b><span>${(t.questions || []).length} questions · ${E(t.minutes)} min · +${E(t.plus)}/−${E(t.minus)}${t.section ? " · " + E(t.section) : ""}${t.year ? " · " + E(t.year) + (t.shift ? " " + E(t.shift) : "") : ""}</span></span>
      <a class="btn btn-out btn-sm" href="test.html?id=${encodeURIComponent(id)}" target="_blank" rel="noopener">Open</a>${mine(t) ? `<button class="btn btn-out btn-sm" type="button" data-sr="tedit" data-x="${E(id)}">Edit</button><button class="btn btn-out btn-sm" type="button" data-sr="tcopy" data-x="${E(id)}">Copy</button><button class="btn btn-del btn-sm" type="button" data-sr="tdel" data-x="${E(id)}">Delete</button>` : ""}</div>`;
    const add = (type, label, sec) => T() && type !== "Chapter test" ? "" : `<button class="btn btn-out btn-sm" type="button" data-sr="tadd" data-type="${E(type)}"${sec ? ` data-sec="${E(sec)}"` : ""}>＋ ${E(label)}</button>`;
    const pane = (btns, list, emptyTxt) => `<div class="bar" style="margin:4px 0 10px;display:flex;gap:8px;flex-wrap:wrap">${btns}</div><div class="list">${list.length ? list.map(row).join("") : `<div class="mt-empty">${E(emptyTxt)}</div>`}</div>`;
    const sub = (key, groups) => { const G = groups; if (!G.length) return ""; const cur = G.some(g => g[0] === exSub[key]) ? exSub[key] : G[0][0];
      return `<div class="tabbar subbar sr-tabs">${G.map(([k, l, n]) => `<button type="button" data-sr="xsub" data-k="${E(key)}" data-x="${E(k)}" aria-selected="${k === cur}">${E(l)}${n != null ? ` <small>${n}</small>` : ""}</button>`).join("")}</div>${(G.find(g => g[0] === cur) || G[0])[3]}`; };
    const of = types => all.filter(([, t]) => types.includes(t.type));
    const secOf = t => t.section || ((t.questions || [])[0] || {}).section || "";
    let body = "";
    if (exTab === "mock") body = pane(add("Full mock test", "Add full mock test"), of(["Full mock test"]), "No full mock tests yet.");
    if (exTab === "sectional") { const L = of(["Section-wise test", "Subject-wise test", "Chapter test"]);
      const G = P.map(([name]) => [name, name, L.filter(([, t]) => secOf(t) === name).length, pane(add("Section-wise test", "Add " + name + " test", name), L.filter(([, t]) => secOf(t) === name), "No tests in this section yet.")]);
      const rest = L.filter(([, t]) => !P.some(r => r[0] === secOf(t)));
      G.push(["__rest", "Subject & chapter tests", rest.length, pane(add("Chapter test", "Add chapter test"), rest, "No subject or chapter tests yet.")]);
      body = sub("sec", G); }
    if (exTab === "pyq") { const yr = ([, t]) => parseInt(t.year) || 0, F = of(["PYQ paper"]).sort((a, b) => yr(b) - yr(a)), SW = of(["PYQ section-wise test"]).sort((a, b) => yr(b) - yr(a));
      body = sub("pyq", [["full", "Full PYQ papers", F.length, pane(add("PYQ paper", "Add full PYQ paper"), F, "No full PYQ papers yet.")], ["sec", "Section-wise PYQs", SW.length, pane(add("PYQ section-wise test", "Add section-wise PYQ"), SW, "No section-wise PYQs yet.")]]); }
    if (exTab === "notes") { const NT = A().D.NOTES || {};
      const G = (A().D.SUBJECTS || []).filter(sb => !T() || MY().includes(sb.id)).map(sb => { const ch = (sb.chapters || []).filter(c => NT[c.id] && forExam(ex, NT[c.id]));
        return [sb.id, sb.name, ch.length, `<div class="bar" style="margin:4px 0 10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-out btn-sm" type="button" data-sr="nnew" data-x="${E(sb.id)}">＋ Write ${E(sb.name)} notes</button></div><div class="list">${ch.length ? ch.map(c => { const n = NT[c.id];
          return `<div class="item"><span class="t"><b>${E(n.title || c.title)}${n.access === "paid" ? ' <span class="pill gold">Paid</span>' : n.access === "soon" || n.soon ? ' <span class="pill soon">Coming soon</span>' : ""}</b><span>${E(c.sub || n.read || "")}</span></span><a class="btn btn-out btn-sm" href="note.html?id=${encodeURIComponent(c.id)}" target="_blank" rel="noopener">Open</a><button class="btn btn-out btn-sm" type="button" data-sr="nedit" data-x="${E(c.id)}">Edit</button></div>`; }).join("") : `<div class="mt-empty">No ${E(sb.name)} notes for ${E(ex.name)} yet. A note shows here when its "Exams" box includes ${E(ex.name)}.</div>`}</div>`]; })
        .filter(g => g[2] || !T());
      body = sub("notes", G.sort((a, b) => (b[2] > 0) - (a[2] > 0))) || `<div class="mt-empty">No subjects yet.</div>`; }
    const TABS = [["mock", "Full mock tests", of(["Full mock test"]).length], ["sectional", "Section-wise tests", of(["Section-wise test", "Subject-wise test", "Chapter test"]).length], ["pyq", "PYQs", of(["PYQ paper", "PYQ section-wise test"]).length], ["notes", "Notes", null]];
    const ctl = T() ? (sr ? `<span>Series: <span class="pill ${(STL[sr.status] || [])[1] || ""}">${E((STL[sr.status] || ["?"])[0])}</span> – the owner starts or locks this exam.</span>` : "")
      : sr ? `<label>Series status <select data-xs="status" style="width:auto;height:38px">${SST.map(([v, l]) => `<option value="${v}"${sr.status === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label${sr.status === "paid" ? "" : " hidden"} data-xpaid>Price ₹ <input data-xs="price" type="number" min="0" value="${E(sr.price || "")}" style="width:90px;height:38px"></label>
        <label${sr.status === "paid" ? "" : " hidden"} data-xpaid>MRP ₹ <input data-xs="mrp" type="number" min="0" value="${E(sr.mrp || "")}" style="width:90px;height:38px"></label>
        <label${sr.status === "paid" ? "" : " hidden"} data-xpaid>Valid (days) <input data-xs="days" type="number" min="1" value="${E(sr.days || "")}" style="width:80px;height:38px"></label>
        <button class="btn btn-pri btn-sm" type="button" data-sr="xsave">Save</button><button class="btn btn-out btn-sm" type="button" data-sr="edit" data-i="${si}">✎ Description, banner, PDFs & links</button>
        <span class="muted" style="font-size:.86rem;width:100%">Coming soon = students see “Coming soon” on the whole exam page. Free or Paid = the exam opens (Paid opens free while “Open paid items free for now” is ticked on the Test series page).</span>`
      : `<button class="btn btn-pri btn-sm" type="button" data-sr="xmake">＋ Make the ${E(ex.name)} test series</button>`;
    $("srBody").innerHTML = `<div class="bar" style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-out btn-sm" type="button" data-sr="xhome">← All test series</button><a class="btn btn-out btn-sm" href="${E(ex.page || "exam.html?e=" + ex.id)}" target="_blank" rel="noopener">👁 Open the ${E(ex.name)} page</a></div>
      <div class="sr-xhead" style="background:${E(ex.color || "var(--pri)")}"><b>${E(ex.name)}</b><span>${E(ex.full || "")}${ex.group ? " · " + E(ex.group) : ""}</span></div>
      <div class="sr-set">${ctl}</div>
      ${TI.length > 1 ? `<div class="tierbar sr-tabs" style="margin-bottom:10px">${TI.map(t => `<button type="button" data-sr="xtier" data-x="${E(t.id)}" aria-pressed="${t.id === tier.id}">${E(t.name)}</button>`).join("")}</div>` : ""}
      <div class="tabbar sr-tabs">${TABS.map(([k, l, n]) => `<button type="button" data-sr="xtab" data-x="${k}" aria-selected="${k === exTab}">${l}${n != null ? ` <small>${n}</small>` : ""}</button>`).join("")}</div>
      <div class="sr-xbody">${body}</div>`;
  }
  function list() {
    if (exView) return examView();
    const { E } = A();
    const ask = S.list.filter(s => s.approval === "paid");
    $("srBody").innerHTML = (T() ? `<p class="muted" style="margin:0 0 12px">Make test series for ${E(MY().map(subName).join(", ") || "your subject")}. Free and Coming soon go live at once; Paid goes live after the owner approves the price.</p>` : `<div class="sr-set"><label><input type="checkbox" id="srOpen" ${S.openPaid ? "checked" : ""}> Open paid items free for now</label><span class="muted" style="font-size:.86rem">Online payment isn't added yet. Ticked = everything marked Paid opens for everyone (shows "Free for now"). Not ticked = Paid items stay locked and show "Buy now – coming soon".</span></div>`) + (!T() && ask.length ? `<div class="sr-set" style="border-color:var(--gold)"><b>⏳ Waiting for your approval</b>${ask.map(s => `<span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;width:100%">${E(s.title)} · ${E(subName(s.subject))} · asks ₹${E(s.price || 0)}<button class="btn btn-pri btn-sm" type="button" data-sr="approve" data-i="${S.list.indexOf(s)}">Approve as Paid</button><button class="btn btn-out btn-sm" type="button" data-sr="reject" data-i="${S.list.indexOf(s)}">Keep Coming soon</button></span>`).join("")}</div>` : "") + `
      <div class="bar" style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-pri" type="button" data-sr="new">＋ New test series</button><a class="btn btn-out" href="series.html" target="_blank" rel="noopener">👁 Open Test Series page</a></div>
      ${examGrid()}<h3 class="sr-h3">Other test series <span class="muted">subject series, bundles and extra series</span></h3>
      <div class="list">${S.list.map((s, i) => !mineS(s) || isExamSeries(s) ? "" : `<div class="item"><span class="t"><b>${E(s.title)} ${s.hide ? '<span class="pill soon">Hidden</span>' : ""}<span class="pill">${E((SST.find(x => x[0] === s.status) || SST[0])[1])}${s.status === "paid" ? " · ₹" + E(s.price || 0) : ""}</span>${s.approval === "paid" ? '<span class="pill soon">Paid ₹' + E(s.price || 0) + ' – waiting for approval</span>' : ""}</b><span>${E(exName(s.exam))}${s.subject ? " · " + E(subName(s.subject)) : ""} · ${(s.items || []).length} items</span></span>
        ${T() ? "" : `<button class="btn btn-out btn-sm" type="button" data-sr="up" data-i="${i}" aria-label="Move up">↑</button><button class="btn btn-out btn-sm" type="button" data-sr="down" data-i="${i}" aria-label="Move down">↓</button>`}
        <a class="btn btn-out btn-sm" href="series.html?s=${encodeURIComponent(s.id)}" target="_blank" rel="noopener">Open</a><button class="btn btn-out btn-sm" type="button" data-sr="copy" data-i="${i}">Copy</button><button class="btn btn-out btn-sm" type="button" data-sr="edit" data-i="${i}">Edit</button><button class="btn btn-del btn-sm" type="button" data-sr="del" data-i="${i}">Delete</button></div>`).join("") || `<div class="mt-empty">No test series yet. Press ＋ New test series.</div>`}</div>`;
  }
  const opt = (L, v) => L.map(([a, b]) => `<option value="${a}"${v === a ? " selected" : ""}>${b}</option>`).join("");
  function itemRow(it, i) {
    const { E } = A();
    let pick;
    if (it.kind === "test") pick = `<label>Test<select data-it="${i}:ref"><option value="">– not made yet (shows Coming soon) –</option>${tests().map(t => `<option value="${E(t.id)}"${t.id === it.ref ? " selected" : ""}>${E(t.title)}${t.exam ? " (" + E(t.exam) + ")" : ""}</option>`).join("")}</select></label>`;
    else if (it.kind === "note") pick = `<label>Notes chapter<select data-it="${i}:ref"><option value="">– not made yet (shows Coming soon) –</option>${notes().map(n => `<option value="${E(n.id)}"${n.id === it.ref ? " selected" : ""}>${E(n.title)}</option>`).join("")}</select></label>`;
    else pick = `<label>${it.kind === "pdf" ? "PDF link" : "Link (https://…)"}<span style="display:flex;gap:4px"><input data-it="${i}:url" value="${E(it.url || "")}">${it.kind === "pdf" ? `<button type="button" class="btn btn-out btn-sm" data-sr="up-pdf" data-i="${i}" style="min-height:38px">⬆</button>` : ""}</span></label>`;
    return `<div class="sr-it"><label>Type<select data-it="${i}:kind">${opt(KINDS, it.kind)}</select></label>${pick}
      <label>Name shown<input data-it="${i}:title" value="${E(it.title || "")}" placeholder="Filled in from your test/notes"></label>
      <label>Section<input data-it="${i}:section" value="${E(it.section || "")}" list="srSecs" placeholder="Full mock tests"></label>
      <label>Status<select data-it="${i}:status">${opt(T() ? IST.filter(x => x[0] !== "paid" || it.status === "paid") : IST, it.status || "series")}</select></label>
      <label>Opens on (optional)<input type="date" data-it="${i}:date" value="${E(it.date || "")}"></label>
      <span class="b"><button type="button" data-sr="iup" data-i="${i}" aria-label="Move up">↑</button><button type="button" data-sr="idown" data-i="${i}" aria-label="Move down">↓</button><button type="button" class="x" data-sr="idel" data-i="${i}" aria-label="Delete">✕</button></span></div>`;
  }
  function form() {
    const { E, D } = A(), s = work, secs = [...new Set((s.items || []).map(x => x.section).filter(Boolean).concat(["Full mock tests", "Sectional tests", "Previous year papers", "Notes", "PDFs"]))];
    $("srBody").innerHTML = `<div class="bar" style="margin-bottom:12px"><button class="btn btn-out btn-sm" type="button" data-sr="back">← All test series</button></div>
      <h3 style="margin:0 0 10px;font:700 1.15rem var(--fh)">${edit === "__new" ? "New test series" : "Edit test series"}</h3>
      <div class="fp-grid">
        <label class="fp-f">Exam<select data-s="exam">${(D.EXAMS || []).map(x => `<option value="${E(x.id)}"${x.id === s.exam ? " selected" : ""}>${E(x.name)}</option>`).join("")}<option value="all"${!s.exam || s.exam === "all" ? " selected" : ""}>All SSC exams</option></select></label>
        <label class="fp-f wide">Title<input data-s="title" value="${E(s.title || "")}" placeholder="SSC GD Constable Test Series 2026"></label>
        <label class="fp-f wide">One line under the title<input data-s="sub" value="${E(s.sub || "")}" placeholder="Full mocks in the real exam interface"></label>
        ${T() || s.subject ? `<label class="fp-f">Subject<select data-s="subject">${T() ? "" : '<option value="">– none (owner\'s series) –</option>'}${(D.SUBJECTS || []).filter(x => !T() || MY().includes(x.id)).map(x => `<option value="${E(x.id)}"${x.id === s.subject ? " selected" : ""}>${E(x.name)}</option>`).join("")}</select></label>` : ""}
        <label class="fp-f">Series status<select data-s="status">${T() ? opt([["free", "Free"], ["soon", "Coming soon"], ["askpaid", "Paid (needs owner's approval)"]].concat(s.status === "paid" ? [["paid", "Paid (approved)"]] : []), s.approval === "paid" ? "askpaid" : s.status || "free") : opt(SST, s.status || "free")}</select></label>
        <label class="fp-f">Price ₹ (for Paid)<input type="number" min="0" data-s="price" value="${E(s.price == null ? "" : s.price)}" placeholder="49"></label>
        <label class="fp-f">Cut price ₹ (optional)<input type="number" min="0" data-s="mrp" value="${E(s.mrp == null ? "" : s.mrp)}" placeholder="199"></label>
        <label class="fp-f">Valid for (days)<input type="number" min="0" data-s="days" value="${E(s.days == null ? "" : s.days)}" placeholder="365"></label>
        <label class="fp-f">Badge on the card<input data-s="tag" value="${E(s.tag || "")}" list="srTags" placeholder="Popular"><datalist id="srTags">${TAGS.map(t => `<option value="${t}">`).join("")}</datalist></label>
        <label class="fp-f">Card colour<input type="color" data-s="color" value="${E(/^#[0-9a-f]{6}$/i.test(s.color || "") ? s.color : "#1E1B6B")}" style="padding:2px"></label>
        <div class="fp-f wide">Banner picture (optional, wide 16:6)<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input data-s="banner" value="${E(s.banner || "")}" placeholder="Upload or paste a picture link" style="flex:1;min-width:200px"><button class="btn btn-out btn-sm" type="button" data-sr="banner">⬆ Upload</button>${s.banner ? `<img src="${E(s.banner)}" alt="" style="height:44px;border-radius:6px">` : ""}</div></div>
        <label class="fp-f full">About this series<textarea data-s="desc" placeholder="What students get, who it is for…">${E(plain(s.desc))}</textarea></label>
        <label class="fp-f full">Highlights (one per line)<textarea data-s="points" placeholder="20 full mock tests&#10;Detailed solutions&#10;All-India rank">${E((s.points || []).join("\n"))}</textarea></label>
        <label class="fp-f ck"><input type="checkbox" data-s="hide" ${s.hide ? "checked" : ""}> Hide this series</label>
      </div>
      <p style="margin:6px 0 8px;font-weight:700">What's inside</p><p class="muted" style="margin:0 0 10px;font-size:.86rem">Each item can have its own status. "Same as series" follows the series status. Give a date to open an item later (it shows "Opens …" until then).</p>
      <datalist id="srSecs">${secs.map(x => `<option value="${E(x)}">`).join("")}</datalist>
      <div id="srItems">${(s.items || []).map(itemRow).join("") || `<div class="mt-empty">Nothing inside yet.</div>`}</div>
      <div class="bar" style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 16px"><button class="btn btn-out btn-sm" type="button" data-sr="iadd" data-k="test">＋ Test</button><button class="btn btn-out btn-sm" type="button" data-sr="iadd" data-k="note">＋ Notes</button><button class="btn btn-out btn-sm" type="button" data-sr="iadd" data-k="pdf">＋ PDF</button><button class="btn btn-out btn-sm" type="button" data-sr="iadd" data-k="link">＋ Link</button><button class="btn btn-out btn-sm" type="button" data-sr="iall">＋ Add all tests of this exam</button></div>
      <div class="bar nt-pub"><button class="btn btn-pri" type="button" data-sr="save">Save test series</button></div>`;
  }
  function read(t) {
    if (!work || !t) return;
    if (t.dataset.s) { const k = t.dataset.s; work[k] = t.type === "checkbox" ? t.checked : t.value; if (k === "status" && t.value === "paid" && !work.price) { /* price asked on save */ } }
    if (t.dataset.it) { const [i, k] = t.dataset.it.split(":"), it = work.items[+i];
      it[k] = t.value;
      if (k === "kind") { it.ref = ""; it.url = ""; it.title = ""; form(); return; }
      if (k === "ref") { const src = it.kind === "test" ? tests().find(x => x.id === t.value) : notes().find(x => x.id === t.value); if (src) { it.title = src.title; form(); } } }
  }
  async function upload(accept) {
    const { writeB64, b64FromBytes, say } = A();
    return new Promise(ok => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = accept;
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return ok(null); if (f.size > 20 * 1024 * 1024) { say("The file is bigger than 20 MB.", "err"); return ok(null); }
        const name = "series-" + Date.now().toString(36) + "-" + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+/, "").slice(-60);
        try { say("Uploading…", "info", true); await writeB64("assets/uploads/" + name, b64FromBytes(new Uint8Array(await f.arrayBuffer())), "Admin: upload " + name); say("Uploaded.", "ok"); ok("assets/uploads/" + name); }
        catch (e) { say("Could not upload: " + e.message, "err"); ok(null); } };
      inp.click(); });
  }
  async function init() {
    if (!$("srBody")) return; edit = null; work = null; $("srBody").innerHTML = `<div class="mt-empty">Loading…</div>`;
    try { loading = loading || load(); await loading; } catch (e) { loading = null; $("srBody").innerHTML = `<div class="mt-empty">Could not load: ${A().E(e.message)}</div>`; return; }
    list(); if (init.done) return; init.done = true;
    $("srBody").addEventListener("input", e => { const t = e.target; if (t.tagName === "SELECT" || t.type === "checkbox" || t.dataset.xs) return; if (t.dataset.s || (t.dataset.it && !/:(kind|ref)$/.test(t.dataset.it))) read(t); });
    $("srBody").addEventListener("change", async e => { const t = e.target;
      if (t.dataset.xs === "status") { t.closest(".sr-set").querySelectorAll("[data-xpaid]").forEach(x => x.hidden = t.value !== "paid"); return; }
      if (t.dataset.xs) return;
      if (t.id === "srOpen") { const was = S.openPaid; S.openPaid = t.checked; try { await save(); A().say(t.checked ? "Paid items are now open for everyone (Free for now)." : "Paid items are locked again.", "ok"); } catch (er) { S.openPaid = was; t.checked = was; A().say("Could not save: " + er.message, "err"); } return; }
      read(t); });
    $("srBody").addEventListener("click", async e => {
      const b = e.target.closest("[data-sr]"); if (!b) return; const a = b.dataset.sr, { say, slug, confirmBox } = A(), i = +b.dataset.i;
      if (a === "xopen") { exView = b.dataset.x; exTab = "mock"; exTier = null; list(); window.scrollTo({ top: 0 }); return; }
      if (a === "xhome") { exView = null; edit = null; work = null; list(); return; }
      if (a === "xtab") { exTab = b.dataset.x; list(); return; }
      if (a === "xtier") { exTier = b.dataset.x; list(); return; }
      if (a === "xsub") { exSub[b.dataset.k] = b.dataset.x; list(); return; }
      if (a === "tedit") { A().editTest(b.dataset.x); return; }
      if (a === "tcopy") { A().copyTest(b.dataset.x); return; }
      if (a === "tdel") { if (await A().deleteTest(b.dataset.x)) list(); return; }
      if (a === "tadd") { const ex = exView; A().newTest({ exam: T() ? "all" : ex, tier: exTier || "", type: b.dataset.type, section: b.dataset.sec || "" }); return; }
      if (a === "nedit") { A().openNote(b.dataset.x, exView); return; }
      if (a === "nnew") { A().newChapter(b.dataset.x, ""); return; }
      if (a === "xmake") { const ex = (A().D.EXAMS || []).find(x => x.id === exView); if (!ex) return; let id = ex.id + "-test-series", k = 2; while (S.list.some(x => x.id === id)) id = ex.id + "-test-series-" + k++;
        const s0 = { id, exam: ex.id, title: ex.name + " Test Series", status: "soon", items: [], added: new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10) }; S.list.push(s0);
        try { await save(); say("Made – it is Coming soon until you set it to Free or Paid.", "ok"); } catch (er) { S.list.pop(); say("Could not save: " + er.message, "err"); } list(); return; }
      if (a === "xsave") { const sr = seriesOf(exView); if (!sr) return; const was = clone(sr), box = b.closest(".sr-set"), g = k => (box.querySelector(`[data-xs="${k}"]`) || {}).value;
        sr.status = g("status") || sr.status; ["price", "mrp", "days"].forEach(k => { const v = g(k); if (v === "" || v == null) delete sr[k]; else sr[k] = +v; });
        if (sr.status === "paid" && !(+sr.price > 0)) { Object.assign(sr, was); return say("A Paid series needs a price.", "err"); }
        delete sr.approval;
        try { await save(); say(sr.status === "soon" ? "Saved – students see Coming soon on this exam." : sr.status === "paid" ? (S.openPaid ? "Saved – the exam is open, free for now (Subscription coming soon)." : "Saved – Paid tests are locked with Buy the series.") : "Saved – the exam is open and free.", "ok"); }
        catch (er) { S.list[S.list.indexOf(sr)] = Object.assign(sr, was); say("Could not save: " + er.message, "err"); } list(); return; }
      if (a === "new") { edit = "__new"; work = { exam: T() ? "" : ((A().D.EXAMS || [])[0] || {}).id || "", title: "", status: "free", items: [] }; if (T()) work.subject = MY()[0] || ""; form(); return; }
      if (a === "approve" || a === "reject") { const s = S.list[i], was = clone(s); if (a === "approve") s.status = "paid"; else s.status = "soon"; delete s.approval;
        try { await save(); say(a === "approve" ? `Approved: "${s.title}" is now Paid at ₹${s.price}.` : "Kept as Coming soon.", "ok"); } catch (er) { S.list[i] = was; say("Could not save: " + er.message, "err"); } list(); return; }
      if (a === "edit") { edit = i; work = clone(S.list[i]); work.items = work.items || []; if (work.approval === "paid") work.status = "askpaid"; form(); return; }
      if (a === "copy") { const c = clone(S.list[i]); c.title += " (copy)"; c.hide = true; let id = c.id + "-copy", k = 2; while (S.list.some(x => x.id === id)) id = c.id + "-copy-" + k++; c.id = id; S.list.splice(i + 1, 0, c);
        try { await save(); say("Copied. The copy is hidden until you edit it.", "ok"); } catch (er) { S.list.splice(i + 1, 1); say("Could not save: " + er.message, "err"); } list(); return; }
      if (a === "back") { edit = null; work = null; list(); return; }
      if (a === "up" || a === "down") { const j = a === "up" ? i - 1 : i + 1; if (j < 0 || j >= S.list.length) return; [S.list[i], S.list[j]] = [S.list[j], S.list[i]];
        try { await save(); say("Order saved.", "ok"); } catch (er) { [S.list[i], S.list[j]] = [S.list[j], S.list[i]]; say("Could not save: " + er.message, "err"); } list(); return; }
      if (a === "del") { const s = S.list[i]; if (!confirmBox(`Delete the test series "${s.title}"? The tests and notes themselves are not deleted.`)) return; S.list.splice(i, 1);
        try { await save(); say("Deleted.", "ok"); } catch (er) { S.list.splice(i, 0, s); say("Could not delete: " + er.message, "err"); } list(); return; }
      if (!work) return;
      if (a === "banner") { const u = await upload("image/*"); if (u) { work.banner = u; form(); } return; }
      if (a === "up-pdf") { const u = await upload("application/pdf"); if (u) { work.items[i].url = u; if (!work.items[i].title) work.items[i].title = u.split("/").pop().replace(/^series-\w+-/, "").replace(/\.pdf$/i, ""); form(); } return; }
      if (a === "iadd") { work.items.push({ kind: b.dataset.k, ref: "", title: "", status: "series", section: (work.items[work.items.length - 1] || {}).section || "" }); form(); return; }
      if (a === "iall") { const have = new Set(work.items.filter(x => x.kind === "test").map(x => x.ref)), add = tests().filter(t => (!work.exam || t.exam === work.exam) && !have.has(t.id));
        if (!add.length) return say("No more tests of this exam to add.", "info"); add.forEach(t => work.items.push({ kind: "test", ref: t.id, title: t.title, status: "series", section: "Full mock tests" })); form(); say(add.length + " tests added. Press Save.", "ok"); return; }
      if (a === "iup" || a === "idown") { const j = a === "iup" ? i - 1 : i + 1; if (j < 0 || j >= work.items.length) return; [work.items[i], work.items[j]] = [work.items[j], work.items[i]]; form(); return; }
      if (a === "idel") { work.items.splice(i, 1); form(); return; }
      if (a === "save") {
        const s = work; s.title = (s.title || "").trim(); if (!s.title) return say("Give the series a title.", "err");
        if (T() && !MY().includes(s.subject)) return say("Choose your subject.", "err");
        if ((s.status === "paid" || s.status === "askpaid") && !(+s.price > 0)) return say("A Paid series needs a price.", "err");
        if (s.status === "askpaid") { s.status = "soon"; s.approval = "paid"; } else if (T() || s.status === "paid") delete s.approval;
        if (!s.subject) delete s.subject;
        const bad = s.items.findIndex(x => (x.kind === "test" || x.kind === "note") ? !x.ref && !(x.title || "").trim() : !/^(https:\/\/|assets\/uploads\/)/.test(x.url || "")); if (bad >= 0) return say(`Item ${bad + 1}: ${s.items[bad].kind === "test" || s.items[bad].kind === "note" ? "choose a test/notes, or write a name for a coming-soon item" : "give a link starting with https:// (or upload a PDF)"}.`, "err");
        ["price", "mrp", "days"].forEach(k => { if (s[k] === "" || s[k] == null) delete s[k]; else s[k] = +s[k]; });
        s.desc = toHtml(plain(s.desc)); s.points = String(Array.isArray(s.points) ? s.points.join("\n") : s.points || "").split(/\n/).map(x => x.trim()).filter(Boolean);
        ["sub", "tag", "banner", "desc"].forEach(k => { if (!s[k]) delete s[k]; }); if (!s.hide) delete s.hide; if (!s.points.length) delete s.points;
        s.items = s.items.map(x => { const o = { kind: x.kind, title: (x.title || "").trim(), status: x.status || "series" }; if (x.ref) o.ref = x.ref; if (x.url) o.url = x.url.trim(); if (x.section) o.section = x.section.trim(); if (x.date) o.date = x.date;
          if (x.kind === "test") { const t = tests().find(y => y.id === x.ref); if (t) { o.qs = t.qs; if (t.min) o.min = +t.min; if (!o.title) o.title = t.title; } }
          if (x.kind === "note" && !o.title) { const n = notes().find(y => y.id === x.ref); if (n) o.title = n.title; } return o; });
        const before = clone(S);
        s.added = s.added || new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
        if (edit === "__new") { let id = slug(s.title).slice(0, 60) || "series", k = 2; const base = id; while (S.list.some(x => x.id === id)) id = base + "-" + k++; s.id = id; S.list.push(s); }
        else S.list[edit] = s;
        try { say("Saving…", "info", true); await save(); say(s.approval === "paid" ? "Saved as Coming soon. The owner will see your price and can approve it." : "Saved. It shows on the Test Series page in about a minute.", "ok"); edit = null; work = null; list(); }
        catch (er) { S = before; say("Could not save: " + er.message, "err"); }
      }
    });
  }
  const tab = document.querySelector('#atabs [data-t="series"]'); if (tab) tab.addEventListener("click", () => { if (!init.done) init(); });
  // used by the test maker: put a test into a series (fills the first "Coming soon" slot of the same kind, else adds it)
  const SECL = { "Full mock test": "Full mock tests", "Section-wise test": "Section-wise tests", "Subject-wise test": "Section-wise tests", "Chapter test": "Section-wise tests", "PYQ paper": "PYQs – full papers", "PYQ section-wise test": "PYQs – section-wise" };
  async function getAll() { loading = loading || load(); await loading; return S; }
  async function addTest(sid, id, t, make) {
    await getAll(); const was = clone(S); let s = S.list.find(x => x.id === sid);
    if (!s) { if (!make) return null; s = make; S.list.push(s); }
    s.items = s.items || []; const have = s.items.find(it => it.kind === "test" && it.ref === id);
    if (have) { have.title = t.title; have.qs = (t.questions || []).length; have.min = t.minutes; }
    else { const sec = SECL[t.type] || "Tests", info = { ref: id, title: t.title, qs: (t.questions || []).length, min: t.minutes };
      const ph = s.items.find(it => it.kind === "test" && !it.ref && (it.section || "") === sec);
      if (ph) { Object.assign(ph, info); if (ph.status === "soon") ph.status = "series"; }
      else { let at = -1; s.items.forEach((it, i) => { if ((it.section || "") === sec) at = i; }); const it = { kind: "test", ...info, status: "series", section: sec }; at >= 0 ? s.items.splice(at + 1, 0, it) : s.items.push(it); } }
    try { await save(); } catch (e) { S = was; throw e; }
    if (!$("srBody").closest("[hidden]") && !work) list();
    return s;
  }
  // back from the test maker / notes: redraw (keeps the exam that was open); open one exam straight away (✎ buttons on the website)
  async function back() { if (!init.done) await init(); else list(); }
  async function openExam(id) { exView = id; exTab = "mock"; if (!init.done) await init(); else list(); }
  window.AdminSeries = { init, getAll, addTest, back, openExam };
})();
