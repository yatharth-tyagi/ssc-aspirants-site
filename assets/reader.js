// Notes reader: shows one chapter from data/notes.js at note.html?id=<chapter-id>.
// Chapter order and numbers come from data/subjects.js.
(function () {
  // Removes scripts and event handlers from uploaded HTML (used if DOMPurify could not load).
  function safeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script,iframe,object,embed,style,link,meta,form,base").forEach(x => x.remove());
    doc.querySelectorAll("*").forEach(el => [...el.attributes].forEach(a => {
      const v = a.value.trim().toLowerCase();
      if (a.name.startsWith("on") || ((a.name === "href" || a.name === "src") && (v.startsWith("javascript:") || (v.startsWith("data:") && !v.startsWith("data:image/"))))) el.removeAttribute(a.name);
    }));
    return doc.body.innerHTML;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const id = new URLSearchParams(location.search).get("id");
  let n = window.NOTES && window.NOTES[id];
  const box = document.getElementById("note");
  // a chapter in the syllabus whose notes are not written yet: show what it covers (below)
  if (!n) { const ch = (window.SUBJECTS || []).flatMap(s => s.chapters).find(c => c.id === id); if (ch) n = { title: ch.title, soonLock: "soon" }; }
  if (!n) { box.innerHTML = '<h1>Note not found</h1><p><a href="notes.html">Back to all notes</a></p>'; return; }
  // locked by "Coming soon" or by a test series (only the name comes from the server)
  if (n.soonLock || n.seriesLock) { document.title = n.title + " – SSCAspirants_Official";
    const paid = n.seriesLock === "paid", L = window.SSCL || (k => k);
    if (paid) { box.innerHTML = `<div style="text-align:center;padding:40px 10px"><div style="font-size:2.6rem">🔒</div><h1>${esc(n.title)}</h1><p class="muted">${esc(L("ser.paidNote"))}</p>
      <p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><a class="btn btn-pri" href="subscribe.html">${esc(L("ser.seeSeries"))}</a><a class="btn btn-out" href="notes.html">${esc(L("ser.allNotes"))}</a></p></div>`; return; }
    // full notes not written yet: what the chapter covers, and the chapters of this subject that are ready to read
    const sb = (window.SUBJECTS || []).find(s => s.chapters.some(c => c.id === id)), ch = sb ? sb.chapters.find(c => c.id === id) : { title: n.title };
    const ab = window.SSCChapterAbout ? SSCChapterAbout(ch || { title: n.title }, sb) : { text: "", topics: [] };
    const others = sb ? sb.chapters.filter(c => c.id !== id && (window.NOTES || {})[c.id] && !NOTES[c.id].soonLock && !NOTES[c.id].seriesLock) : [];
    if (sb) { const cs = document.getElementById("crumbSub"); if (cs) { cs.textContent = sb.name; cs.href = "notes.html#" + sb.id; } }
    if (sb) { const cr = document.getElementById("crumb"); if (cr) cr.textContent = "Chapter " + (sb.chapters.findIndex(c => c.id === id) + 1); }
    box.innerHTML = `<div style="padding:8px 2px"><p class="muted" style="margin:0 0 6px">${esc(sb ? sb.name : "Notes")}</p><h1>${esc(n.title)}</h1>${ch && ch.sub ? `<p class="muted" style="margin-top:-4px">${esc(ch.sub)}</p>` : ""}
      <p>${esc(L("ser.soonNote"))}</p>${ab.topics.length ? "" : `<p>${esc(ab.text)}</p>`}${ab.topics.length ? `<ul>${ab.topics.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      ${others.length ? `<h2>Read these ${esc(sb.name)} chapters now</h2><ul>${others.map(c => `<li><a href="note.html?id=${encodeURIComponent(c.id)}">${esc(c.title)}</a></li>`).join("")}</ul>` : ""}
      <p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-pri" href="notes.html${sb ? "#" + esc(sb.id) : ""}">${esc(L("ser.allNotes"))}</a><a class="btn btn-out" href="series.html">Free tests</a></p></div>`; return; }
  const sub = (window.SUBJECTS || []).find(s => s.chapters.some(c => c.id === id)) || { id: "polity", name: "Notes", chapters: [] };
  const list = sub.chapters.filter(c => window.NOTES[c.id]);
  const i = list.findIndex(c => c.id === id), prev = list[i - 1], next = list[i + 1];
  // number within its sub-subject (History → Ancient History → Chapter 2), or within the subject
  const grpOf = window.SSCGroups ? SSCGroups(sub).find(x => x.chapters.some(c => c.id === id)) : null, grpName = grpOf && grpOf.g ? grpOf.g.name : "";
  const chNo = (grpOf ? grpOf.chapters : sub.chapters).findIndex(c => c.id === id) + 1;
  document.title = n.title + " – SSCAspirants_Official";
  document.getElementById("crumb").textContent = "Chapter " + chNo;
  const cs = document.getElementById("crumbSub"); cs.textContent = sub.name; cs.href = "notes.html#" + sub.id;
  const head = (n.tableHead || []).filter(Boolean);
  const pager = `<div class="pager">${prev ? `<a class="btn btn-out" href="note.html?id=${prev.id}">← ${esc(prev.title)}</a>` : `<a class="btn btn-out" href="notes.html#${sub.id}">← All ${esc(sub.name)} notes</a>`}
      ${next ? `<a class="btn btn-pri" href="note.html?id=${next.id}">${esc(next.title)} →</a>` : ""}</div>`;
  const src = v => { v = String(v || "").trim(); if (!v) return ""; if (/^https:\/\//i.test(v)) return v; if (/^(assets\/|\/assets\/)/.test(v)) return v.replace(/^\//, ""); if (/^[a-z0-9._-]+$/i.test(v)) return "assets/uploads/" + v; return ""; };
  const pic = (v, alt) => { const u = src(v); return u ? `<img class="pq-img" src="${esc(u)}" alt="${esc(alt || "")}" loading="lazy">` : ""; };

  // ---- what this chapter has ----
  const hasNotes = !!(n.html || (n.phases && n.phases.length));
  const pdfName = /^[a-z0-9._-]+\.pdf$/i.test(n.pdfFile || "") ? n.pdfFile : "";
  const tabs = [hasNotes && ["notes", "📄", "Notes"], pdfName && ["pdf", "📕", "PDF"], n.deck && ["slides", "📊", "Slides"], n.anim && window.AnimKit && ["anim", "🎬", "Animation"], n.video && n.video.id && ["video", "▶", "Video"], n.quiz && n.quiz.length && ["practice", "❓", "Practice"]].filter(Boolean);
  // English / Hindi: the student's choice is remembered on this device
  let nlang = "en"; try { nlang = localStorage.getItem("ssc-note-lang") === "hi" ? "hi" : "en"; } catch (e) {}
  const notesHtml = () => {
    if (n.html) { const h = nlang === "hi" && n.htmlHi ? n.htmlHi : n.html, paged = /class="sheet[\s"]/.test(h);
      return `<div class="doc${paged ? " sheets" : ""}"${nlang === "hi" && n.htmlHi ? ' lang="hi"' : ""}>${(window.DOMPurify ? DOMPurify.sanitize(h) : safeHtml(h)).replace(/<img /g, '<img loading="lazy" decoding="async" ')}</div>`; }
    return `${(n.phases || []).map(p => `<h2>${esc(p.h)}</h2><ol class="tl">${p.items.map(it => `
      <li><span class="yr">${esc(it.yr)}</span><div><h3>${esc(it.t)}</h3>${it.s ? `<small>${esc(it.s)}</small>` : ""}
      <ul>${it.pts.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></li>`).join("")}</ol>`).join("")}
      ${n.table ? `<h2>${esc(n.tableTitle || "Important facts")}</h2><div class="tbl"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${n.table.map(r => `<tr>${r.slice(0, head.length).map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}
      ${n.tricks && n.tricks.length ? `<div class="tricks"><b>Memory tricks</b><ul>${n.tricks.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}`;
  };
  const panes = {
    notes: () => notesHtml(),
    slides: () => `<div id="slideBox"><p class="muted">Loading slides…</p></div>`,
    pdf: () => `<div class="pdfwrap"><iframe src="assets/uploads/${esc(pdfName)}#view=FitH" title="${esc(n.title)} – PDF notes" loading="lazy" style="width:100%;height:min(78vh,900px);border:1px solid var(--line);border-radius:14px;background:#fff"></iframe></div>
      <p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><a class="btn btn-pri" href="assets/uploads/${esc(pdfName)}" download>Download PDF</a><a class="btn btn-out" href="assets/uploads/${esc(pdfName)}" target="_blank" rel="noopener">Open in full screen</a></p>`,
    anim: () => `<div id="animBox"><p class="muted">Loading the animated lesson…</p></div>`,
    video: () => `<div class="vwrap"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(n.video.id)}?rel=0&modestbranding=1&playsinline=1" title="${esc(n.video.title || n.title)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>${n.video.title ? `<p class="vtitle">${esc(n.video.title)}</p>` : ""}`,
    practice: () => `<div class="pbar" id="pbar"></div>` + n.quiz.map((q, qi) => `<div class="q" data-q="${qi}"><p>${qi + 1}. ${esc(q.q)}${q.tag ? `<small>${esc(q.tag)}</small>` : ""}</p>${pic(q.img, "Question picture")}
      ${q.opts.map((o, oi) => `<button type="button" data-o="${oi}">${String.fromCharCode(65 + oi)}. ${esc(o)}</button>`).join("")}<div class="why" hidden></div></div>`).join("") +
      `<div class="pbar"><button class="btn btn-out" type="button" id="pAgain">↻ Reattempt all questions</button></div>`
  };
  box.innerHTML = `<div class="note-meta"><span class="pill">${esc(sub.name)}${grpName ? " · " + esc(grpName) : ""} · Chapter ${chNo}</span>${n.read ? `<span class="pill ok">${esc(n.read)}</span>` : ""}${(n.exams || []).map(e => `<span class="pill soon">${esc(e)}</span>`).join("")}</div>
    <h1 id="nTitle">${esc(nlang === "hi" && n.titleHi ? n.titleHi : n.title)}</h1>${n.intro ? `<p id="nIntro">${esc(nlang === "hi" && n.introHi ? n.introHi : n.intro)}</p>` : ""}
    ${tabs.length > 1 ? `<div class="ntabs" role="tablist" aria-label="Chapter">${tabs.map(([id, ic, l]) => `<button type="button" role="tab" data-v="${id}"><span aria-hidden="true">${ic}</span>${l}</button>`).join("")}</div>` : ""}
    ${tabs.map(([id]) => `<section class="npane" data-pane="${id}"${id === "notes" ? "" : ' data-dyn="1"'}>${panes[id]()}</section>`).join("")}
    <div class="donebar" id="doneBar"><span id="doneTxt"></span><button class="btn btn-pri" type="button" id="doneBtn"></button><button class="btn btn-out acc-only" type="button" id="revBtn"></button></div>
    <section id="doubtBox" data-dyn="1"></section>
    ${pager}`;

  // ---- reading progress (kept in the student's account) ----
  let isDone = false;
  const paintDone = () => { const b = document.getElementById("doneBtn"), bar = document.getElementById("doneBar");
    b.textContent = isDone ? SSCL("note.undo") : SSCL("note.complete"); b.className = "btn " + (isDone ? "btn-out" : "btn-pri");
    const dt = document.getElementById("doneTxt"); dt.textContent = isDone ? SSCL("note.completed") : SSCL("note.finish"); dt.style.fontWeight = isDone ? "700" : ""; bar.classList.toggle("on", isDone); };
  const post = body => fetch("/api/me/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
  let inRev = false; const paintRev = () => { const b = document.getElementById("revBtn"); b.textContent = inRev ? SSCL("rev.in") : SSCL("rev.add"); b.setAttribute("aria-pressed", inRev); };
  fetch("/api/me/progress").then(r => r.ok ? r.json() : null).then(d => { if (!d) return; const me = d.progress.find(x => x.chapter === id); isDone = !!(me && me.done); paintDone();
    const rv = d.progress.find(x => x.chapter === "R:" + id); inRev = !!(rv && rv.done); paintRev(); }).catch(() => {});
  document.getElementById("revBtn").addEventListener("click", () => { inRev = !inRev; paintRev(); post({ chapter: "R:" + id, done: inRev }); });
  if (window.DoubtBox && window.SSC_ACC_ON) DoubtBox.mount(document.getElementById("doubtBox"), { key: "note:" + id, subject: sub.id, where: n.title });
  post({ chapter: id });
  document.getElementById("doneBtn").addEventListener("click", () => { isDone = !isDone; paintDone(); post({ chapter: id, done: isDone }); });
  paintDone(); paintRev();

  // ---- tabs ----
  let deck = null, view = null, anim = null;
  function show(v) {
    if (!tabs.some(t => t[0] === v)) v = tabs[0] ? tabs[0][0] : null; view = v;
    box.querySelectorAll(".ntabs [data-v]").forEach(b => b.setAttribute("aria-selected", b.dataset.v === v));
    box.querySelectorAll("[data-pane]").forEach(p => p.hidden = p.dataset.pane !== v);
    if (v === "slides" && !deck) loadDeck();
    if (v === "anim" && !anim) loadAnim();
  }
  const tb = box.querySelector(".ntabs");
  if (tb) tb.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; history.replaceState(null, "", "#" + b.dataset.v); show(b.dataset.v); });
  function loadAnim() {
    anim = {};
    fetch("data/anims/" + encodeURIComponent(n.anim) + ".json", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
      anim = AnimKit.player(d, document.getElementById("animBox"));
    }).catch(() => { anim = null; document.getElementById("animBox").innerHTML = `<p class="muted">The animated lesson could not be loaded. Please refresh the page.</p>`; });
  }
  function loadDeck() {
    deck = {};
    fetch("data/slides/" + encodeURIComponent(n.deck) + ".json", { cache: "no-cache" }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
      deck = d; SlideKit.viewer(d, document.getElementById("slideBox"), { download: false });
    }).catch(() => { document.getElementById("slideBox").innerHTML = `<p class="muted">The slides could not be loaded. Please refresh the page.</p>`; });
  }

  // ---- practice: instant right / wrong, reattempt as often as you like ----
  function wirePractice() {
    const pb = document.getElementById("pbar"); if (!pb) return;
    const score = () => { const done = box.querySelectorAll(".q.done").length, ok = box.querySelectorAll(".q.ok").length; pb.innerHTML = `<b>${ok}</b> correct · <b>${done}</b> of ${n.quiz.length} answered`; };
    box.querySelectorAll(".q").forEach(el => { const q = n.quiz[el.dataset.q];
      el.querySelectorAll("button[data-o]").forEach(b => b.addEventListener("click", () => {
        el.querySelectorAll("button[data-o]").forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add("right"); });
        const good = +b.dataset.o === q.a; if (!good) b.classList.add("wrong"); el.classList.add("done"); if (good) el.classList.add("ok");
        const w = el.querySelector(".why"); w.hidden = false; w.innerHTML = `<b class="${good ? "ok-t" : "bad-t"}">${good ? "✓ Correct." : "✗ Not quite. Answer: " + String.fromCharCode(65 + q.a)}</b> ${esc(q.why || "")}${pic(q.wimg, "Solution")}`; score(); })); });
    document.getElementById("pAgain").addEventListener("click", () => { box.querySelectorAll(".q").forEach(el => { el.classList.remove("done", "ok"); el.querySelectorAll("button[data-o]").forEach(x => { x.disabled = false; x.classList.remove("right", "wrong"); }); const w = el.querySelector(".why"); w.hidden = true; w.innerHTML = ""; });
      score(); box.querySelector('[data-pane="practice"]').scrollIntoView({ behavior: "smooth", block: "start" }); });
    score();
  }
  wirePractice();

  // ---- watermark chosen in the Docs editor (drawn on every page) ----
  const drawWm = () => { if (!window.SSCSheets || !n.html) return; const h = nlang === "hi" && n.htmlHi ? n.htmlHi : n.html;
    SSCSheets.decorate(box.querySelector('[data-pane="notes"] .doc.sheets'), SSCSheets.readCfg(h) || SSCSheets.readCfg(n.html)); };
  drawWm();
  // ---- English | हिन्दी (only when this chapter has a Hindi version) ----
  if (n.html && n.htmlHi) {
    const L = (k, d) => (window.SSCL ? SSCL(k) : d) || d;
    box.querySelector(".note-meta").insertAdjacentHTML("beforeend", `<div class="nlang" role="group" aria-label="Language"><button type="button" data-nl="en">${esc(L("note.en", "English"))}</button><button type="button" data-nl="hi" lang="hi">${esc(L("note.hi", "हिन्दी"))}</button></div>`);
    const mark = () => box.querySelectorAll(".nlang [data-nl]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.nl === nlang)));
    mark();
    box.querySelector(".nlang").onclick = e => { const b = e.target.closest("[data-nl]"); if (!b || b.dataset.nl === nlang) return;
      nlang = b.dataset.nl; try { localStorage.setItem("ssc-note-lang", nlang); } catch (er) {}
      box.querySelector('[data-pane="notes"]').innerHTML = notesHtml(); drawWm(); mark();
      const hi = nlang === "hi", t = document.getElementById("nTitle"), i = document.getElementById("nIntro");
      if (t) t.textContent = hi && n.titleHi ? n.titleHi : n.title; if (i) i.textContent = hi && n.introHi ? n.introHi : n.intro; };
  }
  // ---- optional PDF download (notes or slides, whichever is open) ----
  if (n.pdf && (hasNotes || n.deck)) {
    box.querySelector(".note-meta").insertAdjacentHTML("beforeend", `<button class="btn btn-out pdf-btn" type="button" id="pdfBtn" style="margin-left:auto;min-height:36px;padding:6px 14px">Download PDF</button>`);
    document.getElementById("pdfBtn").onclick = () => { if (view === "slides" && deck && deck.slides) SlideKit.printDeck(deck); else if (hasNotes) { show("notes"); SlideKit.printNow("note-printing", n.title); } else if (deck && deck.slides) SlideKit.printDeck(deck); };
  }
  show((location.hash || "").slice(1));
})();
