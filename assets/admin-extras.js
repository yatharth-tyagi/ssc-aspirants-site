// SSCAspirants_Official – Admin extras: Notice bar (Website tab), Doubts tab, and "My subject at a glance" on Status.
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  const day = t => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const subName = id => (A().D.SUBJECTS.find(s => s.id === id) || {}).name || id;
  async function J(u, body) { const r = await fetch(u, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
    const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || "Error " + r.status); e.status = r.status; throw e; } return d; }

  // ---------- notice bar ----------
  function notice() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("nbCard") || A().isTeacher()) return;
    const { D, E } = A(), N = D.SITE.notice || {};
    web.insertAdjacentHTML("afterbegin", `<div class="card" id="nbCard"><div class="sec-head"><h2>Notice bar</h2><p>A strip at the top of every page – exam dates, new courses, offers</p></div>
      <div class="form"><label class="f wide">Notice text<input id="nbText" maxlength="160" value="${E(N.text || "")}" placeholder="SSC CGL 2027 notification out – start your free mock today!"></label>
      <label class="f">Button link (optional)<input id="nbLink" value="${E(N.link || "")}" placeholder="courses.html or https://…"></label>
      <label class="f">Button text<input id="nbBtn" maxlength="30" value="${E(N.btn || "")}" placeholder="See more"></label>
      <label class="f">Colour<select id="nbTone">${[["blue", "Blue"], ["gold", "Gold"], ["green", "Green"], ["red", "Red (urgent)"]].map(([v, l]) => `<option value="${v}"${(N.tone || "blue") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="f ck2"><input type="checkbox" id="nbOn" ${N.on ? "checked" : ""}> Show the notice</label></div>
      <div class="bar" style="margin-top:12px"><button class="btn btn-pri" type="button" id="nbSave">Save notice</button></div></div>`);
    $("nbSave").onclick = async () => {
      D.SITE.notice = { on: $("nbOn").checked, text: $("nbText").value.trim(), link: $("nbLink").value.trim(), btn: $("nbBtn").value.trim(), tone: $("nbTone").value };
      if (!D.SITE.notice.text) D.SITE.notice.on = false;
      try { A().say("Saving notice…", "info", true); await A().save("SITE"); A().say(D.SITE.notice.on ? "Notice is live in about a minute." : "Notice saved (hidden).", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); }
    };
  }

  // ---------- texts & labels ----------
  function labels() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("lbCard") || A().isTeacher() || !window.SSC_LABEL_DEFS) return;
    const { D, E } = A(), cur = (D.SITE.labels = D.SITE.labels || {});
    const groups = {}; SSC_LABEL_DEFS.forEach(([g, k, v]) => (groups[g] = groups[g] || []).push([k, v]));
    const nb = $("nbCard");
    (nb || web.firstElementChild).insertAdjacentHTML(nb ? "afterend" : "beforebegin", `<div class="card" id="lbCard"><div class="sec-head"><h2>Texts &amp; labels</h2><p>Change the words on buttons and boxes. Leave a box empty to use the normal text.</p></div>
      ${Object.entries(groups).map(([g, list]) => `<details class="nt-det" style="margin-bottom:10px"><summary>${E(g)} <span class="muted" style="font-weight:500">(${list.length})</span></summary>
        <div class="form" style="margin-top:10px">${list.map(([k, v]) => `<label class="f">${E(v)}<input data-lb="${E(k)}" value="${E(cur[k] || "")}" placeholder="${E(v)}"></label>`).join("")}</div></details>`).join("")}
      <p class="muted" style="font-size:.86rem;margin:4px 0 10px">Words in { } like {n} or {done} are filled in by the site – keep them in your text.</p>
      <div class="bar" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-pri" type="button" id="lbSave">Save texts</button><button class="btn btn-out" type="button" id="lbReset">Use normal texts again</button></div></div>`);
    $("lbSave").onclick = async () => { const L = {}; $("lbCard").querySelectorAll("[data-lb]").forEach(i => { if (i.value.trim()) L[i.dataset.lb] = i.value.trim(); });
      D.SITE.labels = L; if (!Object.keys(L).length) delete D.SITE.labels;
      try { A().say("Saving texts…", "info", true); await A().save("SITE"); A().say("Texts saved. Live in about a minute.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); } };
    $("lbReset").onclick = () => { if (!A().confirmBox("Clear all your changed texts and use the normal texts?")) return; $("lbCard").querySelectorAll("[data-lb]").forEach(i => i.value = ""); $("lbSave").click(); };
  }

  // ---------- colours & fonts ----------
  const TH = [["pri", "Main colour (buttons, links)", "#4F3BD9"], ["gold", "Accent colour", "#FF7A1A"], ["side", "Side menu", "#FFFFFF"], ["bg", "Page background", "#FFF9F1"], ["ink", "Text colour", "#1A1640"],
    ["ans", "Test: Answered", "#12B76A"], ["nans", "Test: Not answered", "#F04438"], ["mrk", "Test: Marked for review", "#7A5AF8"]];
  const PRESETS = { "Bright 3D (now)": {}, "Bharat Pro": { pri: "#1E1B6B", gold: "#FF8A00", side: "#1E1B6B", bg: "#F6F7FB", ink: "#16163A" }, "Navy + Emerald (old)": { pri: "#1F3A93", gold: "#E0A21B", side: "#141B38", bg: "#FAF8F3" }, "Royal blue": { pri: "#2563EB", gold: "#F59E0B", side: "#0F172A", bg: "#F5F8FC" }, "Teal calm": { pri: "#0F766E", gold: "#F59E0B", side: "#134E4A", bg: "#F4FAF8" },
    "Maroon": { pri: "#9F1239", gold: "#D97706", side: "#3B0A1A", bg: "#FCF7F5" }, "Purple": { pri: "#6D28D9", gold: "#F59E0B", side: "#2E1065", bg: "#F8F6FD" } };
  function theme() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("thCard") || A().isTeacher()) return;
    const { D, E } = A(), T = D.SITE.theme || {}, fonts = window.SSC_FONTS || ["Plus Jakarta Sans"];
    $("lbCard").insertAdjacentHTML("afterend", `<div class="card" id="thCard"><div class="sec-head"><h2>Colours &amp; fonts</h2><p>For the whole site (light mode). Test colours also work in dark mode.</p></div>
      <p style="margin:0 0 6px;font-weight:600;font-size:.9rem">Ready colour sets</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">${Object.keys(PRESETS).map(n => `<button class="btn btn-out btn-sm" type="button" data-pre="${E(n)}">${E(n)}</button>`).join("")}</div>
      <div class="form">${TH.map(([k, l, d]) => `<label class="f">${E(l)}<span style="display:flex;gap:8px;align-items:center"><input type="color" data-th="${k}" value="${E(/^#[0-9a-f]{6}$/i.test(T[k] || "") ? T[k] : d)}" style="width:52px;height:40px;padding:0;border:1px solid var(--line);border-radius:8px"><code data-thv="${k}">${E(T[k] || d)}</code></span></label>`).join("")}
        <label class="f">Text font<select data-thf="font">${fonts.map(f => `<option${(T.font || "Plus Jakarta Sans") === f ? " selected" : ""}>${f}</option>`).join("")}</select></label>
        <label class="f">Heading font<select data-thf="head">${fonts.map(f => `<option${(T.head || "Plus Jakarta Sans") === f ? " selected" : ""}>${f}</option>`).join("")}</select></label></div>
      <p class="muted" style="font-size:.86rem;margin:10px 0">Tip: keep text dark on a light background so it is easy on students' eyes.</p>
      <div class="bar" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-pri" type="button" id="thSave">Save colours &amp; fonts</button><button class="btn btn-out" type="button" id="thReset">Back to normal colours</button></div></div>`);
    const c = $("thCard");
    c.addEventListener("input", e => { const k = e.target.dataset.th; if (k) c.querySelector(`[data-thv="${k}"]`).textContent = e.target.value; });
    c.addEventListener("click", e => { const p = e.target.closest("[data-pre]"); if (!p) return; const set = PRESETS[p.dataset.pre];
      TH.forEach(([k, , d]) => { const i = c.querySelector(`[data-th="${k}"]`); i.value = set[k] || d; c.querySelector(`[data-thv="${k}"]`).textContent = i.value; }); });
    $("thSave").onclick = async () => { const N = {}; TH.forEach(([k, , d]) => { const v = c.querySelector(`[data-th="${k}"]`).value; if (v.toLowerCase() !== d.toLowerCase()) N[k] = v; });
      const f = c.querySelector('[data-thf="font"]').value, h = c.querySelector('[data-thf="head"]').value; if (f !== "Plus Jakarta Sans") N.font = f; if (h !== "Plus Jakarta Sans") N.head = h;
      D.SITE.theme = N; if (!Object.keys(N).length) delete D.SITE.theme;
      try { A().say("Saving colours…", "info", true); await A().save("SITE"); A().say("Colours and fonts saved. Live in about a minute.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); } };
    $("thReset").onclick = () => { if (!A().confirmBox("Go back to the normal colours and fonts?")) return; c.querySelector('[data-pre]').click(); c.querySelector('[data-thf="font"]').value = "Plus Jakarta Sans"; c.querySelector('[data-thf="head"]').value = "Plus Jakarta Sans"; $("thSave").click(); };
  }

  // ---------- doubts ----------
  let dbStatus = "open";
  async function doubts() {
    const { E } = A(), box = $("dbList"); if (!box) return;
    if (A().isTeacher()) $("dbHint").textContent = "Doubts from your subjects: " + A().mySubs().map(subName).join(", ");
    try {
      const d = await J("/api/admin/doubts?status=" + dbStatus);
      const L = d.doubts || [];
      box.innerHTML = L.length ? L.map(x => `<div class="item" style="flex-direction:column;align-items:stretch" data-id="${x.id}">
        <span class="t"><b>${E(x.name || "Student")} · ${E(subName(x.subject || ""))}</b><span>${E(x.where || x.key)} · ${day(x.created)}${x.key ? ` · <a href="${x.key.startsWith("note:") ? "note.html?id=" + encodeURIComponent(x.key.slice(5)) : "course.html?id=" + encodeURIComponent(x.key.split(":")[1]) + "#lesson=" + encodeURIComponent(x.key.split(":")[2] || "")}" target="_blank" rel="noopener">open</a>` : ""}</span></span>
        <p style="margin:8px 0;font-size:1.02rem">${E(x.text)}</p>
        ${x.answer ? `<div style="border-left:4px solid var(--ans);background:var(--ok-soft);border-radius:8px;padding:8px 12px"><b>${E(x.by || "Teacher")}:</b> ${E(x.answer)}</div>` : ""}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><textarea data-ans rows="2" style="flex:1 1 300px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit;padding:8px 10px" placeholder="${x.answer ? "Change the answer…" : "Write the answer…"}"></textarea><button class="btn btn-pri btn-sm" type="button" data-send>${x.answer ? "Update" : "Send answer"}</button></div></div>`).join("")
        : `<div class="mt-empty">${dbStatus === "open" ? "No doubts waiting. 🎉" : "No doubts yet."}</div>`;
    } catch (e) { box.innerHTML = `<p class="muted">Doubts work on the live website. (${E(e.message)})</p>`; }
  }

  // ---------- my subject at a glance (Status tab) ----------
  async function glance() {
    const st = document.querySelector('section[data-p="connect"]'); if (!st) return;
    let g = $("glance"); if (!g) { st.insertAdjacentHTML("afterend", `<section class="card" data-p="connect" id="glance" style="margin-top:18px"${st.hidden ? " hidden" : ""}></section>`); g = $("glance"); }
    const { D, E } = A(), T = A().isTeacher(), subs = T ? A().mySubs() : D.SUBJECTS.map(s => s.id);
    let S = {}; try { S = (await J("/api/admin/stats")).subjects || {}; } catch (e) {}
    const lessonsOf = sid => D.COURSES.reduce((a, c) => a + (c.chapters || []).filter(ch => ch.subject === sid).reduce((b, ch) => b + (ch.lessons || []).length, 0), 0);
    const rows = subs.map(sid => { const s = D.SUBJECTS.find(x => x.id === sid) || { chapters: [] }, ready = s.chapters.filter(c => D.NOTES[c.id]).length, x = S[sid] || {};
      return `<tr><td><b>${E(subName(sid))}</b></td><td>${ready} / ${s.chapters.length}</td><td>${Object.values(D.TESTS).filter(t => t.subject === sid).length}</td><td>${lessonsOf(sid)}</td>
        <td>${x.readers != null ? x.readers : "–"}</td><td>${x.avg != null ? x.avg + "%" : "–"}</td><td>${x.open != null ? (x.open ? `<b style="color:var(--bad)">${x.open}</b>` : "0") : "–"}</td></tr>`; }).join("");
    g.innerHTML = `<h3 style="margin:0 0 10px;font:700 1.1rem var(--fh)">${T ? "My subject at a glance" : "Subjects at a glance"}</h3>
      <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.92rem" class="glt"><thead><tr><th>Subject</th><th>Notes ready</th><th>Tests</th><th>Course lessons</th><th>Students reading (30 days)</th><th>Avg test score</th><th>Doubts waiting</th></tr></thead><tbody>${rows}</tbody></table></div>
      <style>.glt th,.glt td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}.glt th{font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}</style>`;
  }

  // ---------- name watermark ----------
  function wmark() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("wmCard") || A().isTeacher() || !$("thCard")) return;
    const { D, E } = A(), W = D.SITE.wm || {};
    $("thCard").insertAdjacentHTML("afterend", `<div class="card" id="wmCard"><div class="sec-head"><h2>Name watermark</h2><p>Each student's own name shows faintly across the notes, so if someone shares a screenshot you know who it was.</p></div>
      <div class="form"><label class="f wide">Watermark text<input id="wmText" maxlength="80" value="${E(W.text || "")}" placeholder="{name} · {email}"></label>
      <label class="f">How dark<select id="wmStr">${[["light", "Light"], ["medium", "Medium"], ["strong", "Strong"]].map(([v, l]) => `<option value="${v}"${(W.strength || "medium") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="f ck2"><input type="checkbox" id="wmOn" ${W.on === false ? "" : "checked"}> Show the watermark</label>
      <label class="f ck2"><input type="checkbox" id="wmNotes" ${W.notes === false ? "" : "checked"}> On notes</label>
      <label class="f ck2"><input type="checkbox" id="wmCrs" ${W.courses === false ? "" : "checked"}> On course lessons</label></div>
      <p class="muted" style="font-size:.86rem;margin:10px 0">{name} = student's name, {email} = their email, {date} = today's date. Leave the box empty to use "{name} · {email}".</p>
      <div class="bar"><button class="btn btn-pri" type="button" id="wmSave">Save watermark</button></div></div>`);
    $("wmSave").onclick = async () => {
      D.SITE.wm = { on: $("wmOn").checked, text: $("wmText").value.trim(), strength: $("wmStr").value, notes: $("wmNotes").checked, courses: $("wmCrs").checked };
      try { A().say("Saving watermark…", "info", true); await A().save("SITE"); A().say(D.SITE.wm.on ? "Watermark is live in about a minute." : "Watermark turned off.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); }
    };
  }

  // ---------- notes page width ----------
  function notesPage() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("npCard") || A().isTeacher() || !$("wmCard")) return;
    const { D } = A(), W = (D.SITE.notesPage || {}).width || "full";
    $("wmCard").insertAdjacentHTML("afterend", `<div class="card" id="npCard"><div class="sec-head"><h2>Notes page</h2><p>How wide notes show for students. "Full screen" fills the whole screen, with almost no empty space around the notes.</p></div>
      <div class="form"><label class="f">Notes width<select id="npW">${[["full", "Full screen"], ["wide", "Wide"], ["reading", "Reading width (narrow)"]].map(([v, l]) => `<option value="${v}"${W === v ? " selected" : ""}>${l}</option>`).join("")}</select></label></div>
      <div class="bar"><button class="btn btn-pri" type="button" id="npSave">Save notes width</button></div></div>`);
    $("npSave").onclick = async () => {
      D.SITE.notesPage = { ...(D.SITE.notesPage || {}), width: $("npW").value };
      try { A().say("Saving…", "info", true); await A().save("SITE"); A().say("Notes width saved. Live in about a minute.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); }
    };
  }

  // ---------- student accounts on / off ----------
  function accounts() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("accCard") || A().isTeacher() || !$("npCard")) return;
    const { D } = A(), AC = D.SITE.accounts || {}, cur = AC.students === true ? (AC.only === "tests" ? "tests" : "on") : "off";
    $("npCard").insertAdjacentHTML("afterend", `<div class="card" id="accCard"><div class="sec-head"><h2>Student accounts</h2><p>Choose when students have to log in. Your admin login and your teachers' logins always work.</p></div>
      <div class="form"><label class="f">Student log in and sign up<select id="accOn">
        <option value="off"${cur === "off" ? " selected" : ""}>Off – everything open, no accounts anywhere</option>
        <option value="tests"${cur === "tests" ? " selected" : ""}>Only for tests – everything open; log in needed only to attempt a test</option>
        <option value="on"${cur === "on" ? " selected" : ""}>On – students log in to use the website</option></select></label></div>
      <p class="muted" style="font-size:.86rem;margin:10px 0">"Only for tests": notes, test series lists, exam pages, jobs and free resources open for everyone. Starting a test, practice, solutions, saved questions, progress and leaderboard ask to log in or create a free account.</p>
      <div class="bar"><button class="btn btn-pri" type="button" id="accSave">Save</button></div></div>
      <div class="card" id="freeCard"><div class="sec-head"><h2>Free website &amp; sections</h2><p>Turn off prices and paid options, and show or hide whole sections. Your saved prices stay in Admin → Test series for later.</p></div>
      <div class="form">
        <label class="f">Prices and paid options<select id="allFree"><option value="free"${D.SITE.allFree !== false ? " selected" : ""}>Everything free – no prices, no "Paid", no buy or subscribe anywhere</option><option value="paid"${D.SITE.allFree === false ? " selected" : ""}>Show prices and paid items (as set in Test series)</option></select></label>
        <label class="f">Courses section<select id="crsOn"><option value="off"${!(D.SITE.courses && D.SITE.courses.on === true) ? " selected" : ""}>Hidden – not in the menu, footer or Google</option><option value="on"${D.SITE.courses && D.SITE.courses.on === true ? " selected" : ""}>Shown</option></select></label>
      </div>
      <div class="bar"><button class="btn btn-pri" type="button" id="freeSave">Save</button></div></div>`);
    $("accSave").onclick = async () => {
      const want = $("accOn").value;
      const msg = { off: "Turn OFF student accounts? Everything becomes open to everyone without logging in, and log in / sign up will disappear.", tests: "Students will log in only to attempt tests. Everything else stays open. Continue?", on: "Turn ON student accounts? Students will need to log in to read notes and give tests." }[want];
      if (want !== cur && !A().confirmBox(msg)) return;
      const acc = { ...(D.SITE.accounts || {}), students: want !== "off" }; if (want === "tests") acc.only = "tests"; else delete acc.only;
      D.SITE.accounts = acc;
      try { A().say("Saving…", "info", true); await A().save("SITE"); A().say(want === "off" ? "Student accounts are OFF – the website is open to everyone. Live in about a minute." : want === "tests" ? "Log in is now needed only to attempt tests. Live in about a minute." : "Student accounts are ON. Live in about a minute.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); }
    };
    $("freeSave").onclick = async () => {
      D.SITE.allFree = $("allFree").value !== "paid";
      D.SITE.courses = { ...(D.SITE.courses || {}), on: $("crsOn").value === "on" };
      try { A().say("Saving…", "info", true); await A().save("SITE"); A().say("Saved. Live in about a minute.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); }
    };
  }

  // ---------- join / notify buttons (WhatsApp, Telegram) ----------
  function joinBtns() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("joinCard") || A().isTeacher() || !$("accCard")) return;
    const { D, E } = A(), J0 = D.SITE.join || {};
    $("accCard").insertAdjacentHTML("afterend", `<div class="card" id="joinCard"><div class="sec-head"><h2>Join / notify buttons</h2><p>WhatsApp and Telegram buttons on Test Series, Jobs and Free Resources so students get new tests and job alerts. Leave a link empty to hide that button.</p></div>
      <div class="form"><label class="f">WhatsApp channel or group link<input id="jnWa" value="${E(J0.whatsapp || "")}" placeholder="https://whatsapp.com/channel/…"></label>
      <label class="f">Telegram channel link<input id="jnTg" value="${E(J0.telegram || "")}" placeholder="https://t.me/…"></label>
      <label class="f wide">Line above the buttons<input id="jnTx" value="${E(J0.text || "")}" placeholder="Get new tests, notes and job alerts first"></label></div>
      <div class="bar"><button class="btn btn-pri" type="button" id="jnSave">Save join buttons</button></div></div>`);
    $("jnSave").onclick = async () => { const wa = $("jnWa").value.trim(), tg = $("jnTg").value.trim();
      if (wa && !/^https:\/\/(chat\.whatsapp\.com|whatsapp\.com|www\.whatsapp\.com|wa\.me)\//i.test(wa)) return A().say("The WhatsApp link should start with https://whatsapp.com/… or https://chat.whatsapp.com/…", "err");
      if (tg && !/^https:\/\/(t\.me|telegram\.me)\//i.test(tg)) return A().say("The Telegram link should start with https://t.me/…", "err");
      D.SITE.join = { whatsapp: wa || undefined, telegram: tg || undefined, text: $("jnTx").value.trim() || undefined };
      try { A().say("Saving…", "info", true); await A().save("SITE"); A().say("Join buttons saved. Live in about a minute.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); } };
    $("joinCard").insertAdjacentHTML("afterend", `<div class="card" id="goalCard"><div class="sec-head"><h2>Practice</h2><p>How many questions a student should practise every day (Practice → Daily target and My progress).</p></div>
      <div class="form"><label class="f">Questions per day<input id="pgN" type="number" min="5" max="100" value="${+D.SITE.practiceGoal || 10}"></label>
        <label class="f ck2" for="pgOpen"><input type="checkbox" id="pgOpen"${D.SITE.practiceOpen ? " checked" : ""}> Practice questions are open for students (not ticked = students see the Practice page, but every option shows "Coming soon")</label></div><div class="bar"><button class="btn btn-pri" type="button" id="pgSave">Save target</button></div></div>`);
    $("pgSave").onclick = async () => { const n = Math.round(+$("pgN").value); if (!(n >= 5 && n <= 100)) return A().say("Choose a number from 5 to 100.", "err");
      D.SITE.practiceGoal = n === 10 ? undefined : n;
      D.SITE.practiceOpen = $("pgOpen").checked || undefined;
      try { A().say("Saving…", "info", true); await A().save("SITE"); A().say($("pgOpen").checked ? "Saved. Practice questions are open." : "Saved. Practice shows Coming soon.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); } };
    homeExtras(); calcCard();
  }

  // ---------- Home page: FAQ and student reviews ----------
  function homeExtras() {
    const D = A().D, E = A().E; if ($("faqCard")) return;
    let F = (Array.isArray(D.SITE.faq) ? D.SITE.faq : window.SSC_FAQ_DEF || []).map(x => ({ ...x })), RV = (D.SITE.reviews || []).map(x => ({ ...x }));
    $("goalCard").insertAdjacentHTML("afterend", `<div class="card" id="faqCard"><div class="sec-head"><h2>Home page: FAQ and student reviews</h2><p>Shown at the bottom of the Home page. Reviews show only when you add at least one – add only real reviews from real students, with their permission.</p></div>
      <h3 style="margin:6px 0">FAQ</h3><div id="faqL"></div><div class="bar"><button class="btn btn-out btn-sm" type="button" id="faqAdd">＋ Add question</button></div>
      <h3 style="margin:16px 0 6px">Student reviews</h3><div id="revL"></div><div class="bar"><button class="btn btn-out btn-sm" type="button" id="revAdd">＋ Add review</button></div>
      <div class="bar"><button class="btn btn-pri" type="button" id="hxSave">Save FAQ and reviews</button></div></div>`);
    const row = (k, i, n, inner) => `<div class="item" style="display:block;padding:12px" data-${k}="${i}"><div style="display:flex;gap:6px;justify-content:flex-end;margin-bottom:6px"><button class="btn btn-out btn-sm" type="button" data-mv="-1" aria-label="Move up">↑</button><button class="btn btn-out btn-sm" type="button" data-mv="1" aria-label="Move down">↓</button><button class="btn btn-out btn-sm" type="button" data-rm aria-label="Delete">✕</button></div>${inner}</div>`;
    const draw = () => {
      $("faqL").innerHTML = F.length ? F.map((x, i) => row("fq", i, F.length, `<div class="form"><label class="f wide">Question<input data-k="q" value="${E(x.q || "")}"></label><label class="f wide">Answer<textarea data-k="a" rows="2">${E(x.a || "")}</textarea></label></div>`)).join("") : `<p class="muted">No questions – the FAQ is hidden.</p>`;
      $("revL").innerHTML = RV.length ? RV.map((x, i) => row("rv", i, RV.length, `<div class="form"><label class="f">Student name<input data-k="name" value="${E(x.name || "")}"></label><label class="f">Exam / result line<input data-k="line" value="${E(x.line || "")}" placeholder="e.g. SSC GD 2025 – selected"></label><label class="f wide">What they said<textarea data-k="text" rows="2">${E(x.text || "")}</textarea></label><label class="f">Photo link (optional)<input data-k="img" value="${E(x.img || "")}" placeholder="assets/uploads/… or https://…"></label><label class="f ck2"><input type="checkbox" data-k="hide"${x.hide ? " checked" : ""}> Hide for now</label></div>`)).join("") : `<p class="muted">No reviews yet – the reviews part is hidden on the Home page.</p>`;
    };
    draw();
    const card = $("faqCard");
    card.addEventListener("input", e => { const el = e.target, it = el.closest("[data-fq],[data-rv]"); if (!it || !el.dataset.k) return; const L = it.dataset.fq != null ? F : RV, o = L[+(it.dataset.fq ?? it.dataset.rv)]; o[el.dataset.k] = el.type === "checkbox" ? el.checked : el.value; });
    card.addEventListener("click", e => { const b = e.target.closest("[data-mv],[data-rm]"); if (!b) return; const it = b.closest("[data-fq],[data-rv]"), L = it.dataset.fq != null ? F : RV, i = +(it.dataset.fq ?? it.dataset.rv);
      if (b.dataset.rm != null) L.splice(i, 1); else { const j = i + +b.dataset.mv; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; } draw(); });
    $("faqAdd").onclick = () => { F.push({ q: "", a: "" }); draw(); };
    $("revAdd").onclick = () => { RV.push({ name: "", line: "", text: "" }); draw(); };
    $("hxSave").onclick = async () => {
      const f = F.map(x => ({ q: (x.q || "").trim(), a: (x.a || "").trim() })).filter(x => x.q || x.a);
      if (f.some(x => !x.q || !x.a)) return A().say("Each FAQ needs both a question and an answer.", "err");
      const r = RV.map(x => ({ name: (x.name || "").trim(), line: (x.line || "").trim(), text: (x.text || "").trim(), img: (x.img || "").trim() || undefined, hide: x.hide || undefined })).filter(x => x.name || x.text);
      if (r.some(x => !x.name || !x.text)) return A().say("Each review needs the student's name and what they said.", "err");
      if (r.some(x => x.img && !/^(assets\/uploads\/|https:\/\/)/.test(x.img))) return A().say("The photo link should start with assets/uploads/ or https://", "err");
      D.SITE.faq = JSON.stringify(f) === JSON.stringify(window.SSC_FAQ_DEF) ? undefined : f; D.SITE.reviews = r.length ? r : undefined;
      try { A().say("Saving…", "info", true); await A().save("SITE"); A().say("Saved. The Home page shows it in about a minute.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); } };
  }

  // ---------- Calculation booster ----------
  function calcCard() {
    const D = A().D; if ($("calcCard")) return; const C = D.SITE.calc || {};
    $("faqCard").insertAdjacentHTML("afterend", `<div class="card" id="calcCard"><div class="sec-head"><h2>Calculation booster</h2><p>The speed-maths page in Free resources (calculation-booster.html).</p></div>
      <div class="form"><label class="f ck2" for="cbOn"><input type="checkbox" id="cbOn"${C.off ? "" : " checked"}> Open for students (not ticked = the page shows "Coming soon")</label>
        <label class="f">Starting time for a round<select id="cbSecs">${[[30, "30 seconds"], [60, "1 minute"], [120, "2 minutes"], [180, "3 minutes"]].map(([v, t]) => `<option value="${v}"${(+C.secs || 60) === v ? " selected" : ""}>${t}</option>`).join("")}</select></label></div>
      <div class="bar"><button class="btn btn-pri" type="button" id="cbSave">Save</button></div></div>`);
    $("cbSave").onclick = async () => { const secs = +$("cbSecs").value, off = !$("cbOn").checked;
      D.SITE.calc = off || secs !== 60 ? { ...(off ? { off: true } : {}), ...(secs !== 60 ? { secs } : {}) } : undefined;
      try { A().say("Saving…", "info", true); await A().save("SITE"); A().say("Calculation booster saved.", "ok"); } catch (e) { A().say("Could not save: " + e.message, "err"); } };
  }

  // ---------- Website tab: small sub-tabs instead of one long page ----------
  function webTabs() {
    const web = document.querySelector('section[data-p="website"]'); if (!web) return;
    const G = [["look", "🎨 Look", /Colours|watermark|Notes page|3D look/i], ["texts", "✏️ Texts & notice", /Notice bar|Texts & labels/i], ["menu", "🧭 Menu & pages", /Menu, name|Edit any page/i],
      ["exams", "📚 Exams & subjects", /^Exams$|Subjects and chapters|Topic lists/i], ["home", "🏠 Home & tools", /Home page|Calculation booster|^Practice$/i], ["students", "👥 Students & alerts", /Student accounts|Free website|Join \/ notify/i], ["ads", "💰 Ads", /^Ads \(Google/i]];
    const cards = [...web.children].filter(c => c.classList.contains("card"));
    cards.forEach(c => { const h = (c.querySelector(".sec-head h2") || {}).textContent || ""; const g = G.find(x => x[2].test(h.trim())); c.dataset.wg = g ? g[0] : "menu"; });
    let bar = web.querySelector(".wtabs");
    if (!bar) { bar = document.createElement("div"); bar.className = "wtabs fp-sec"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Website settings");
      bar.innerHTML = G.map(([k, l]) => `<button type="button" data-wg="${k}">${l}</button>`).join(""); web.prepend(bar);
      bar.addEventListener("click", e => { const b = e.target.closest("[data-wg]"); if (b) show(b.dataset.wg); }); }
    const show = k => { try { localStorage.setItem("ssc-admin-wg", k); } catch (e) {} bar.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.wg === k));
      [...web.children].filter(c => c.classList.contains("card")).forEach(c => { c.hidden = c.dataset.wg !== k; }); };
    let k0 = "look"; try { k0 = localStorage.getItem("ssc-admin-wg") || "look"; } catch (e) {}
    show(G.some(g => g[0] === k0) ? k0 : "look");
  }

  function init() {
    notice(); labels(); theme(); wmark(); notesPage(); accounts(); joinBtns(); if (window.Admin3D) Admin3D.init(); if (window.AdminAds) AdminAds.init(); glance(); doubts();
    webTabs();
    if (init.done) return; init.done = true;
    $("dbF").addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (!b) return; dbStatus = b.dataset.s;
      $("dbF").querySelectorAll("button").forEach(x => x.className = "btn btn-sm " + (x === b ? "btn-pri" : "btn-out")); doubts(); });
    $("dbList").addEventListener("click", async e => { const b = e.target.closest("[data-send]"); if (!b) return; const it = b.closest("[data-id]"), ans = it.querySelector("[data-ans]").value.trim();
      if (!ans) return A().say("Write the answer first.", "err");
      try { await J("/api/admin/doubts", { id: +it.dataset.id, answer: ans }); A().say("Answer sent. The student sees it on the page.", "ok"); doubts(); glance(); } catch (er) { A().say("Could not send: " + er.message, "err"); } });
  }
  window.AdminExtras = { init };
})();
