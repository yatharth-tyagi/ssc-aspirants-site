// SSCAspirants_Official – Admin → Mock tests: the test maker as 4 easy steps
// (1 Basics → 2 Time & marks → 3 Questions → 4 Check & publish) instead of one long page.
// "Show all steps" brings back the full page. Also adds "📋 Paste questions" to step 3.
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  const STEPS = [["1", "Basics", "Exam, type, subject, name"], ["2", "Time & marks", "Pattern, sections, when to publish"], ["3", "Questions", "Type, paste, Excel or Word"], ["4", "Check & publish", "Last look, then publish"]];
  document.head.insertAdjacentHTML("beforeend", `<style>
    .wz-bar{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 14px}
    .wz-bar button{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit}
    .wz-bar button .n{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--bg);font-weight:800}
    .wz-bar button b{display:block;font-size:.92rem}.wz-bar button small{display:block;color:var(--muted);font-size:.76rem;line-height:1.3}
    .wz-bar button[aria-current=step]{border-color:var(--pri);box-shadow:inset 0 -3px 0 var(--gold)}.wz-bar button[aria-current=step] .n{background:var(--pri);color:#fff}
    .wz-bar button.done .n{background:var(--ok);color:#fff}
    @media(max-width:760px){.wz-bar{grid-template-columns:repeat(4,1fr)}.wz-bar button small,.wz-bar button b{display:none}.wz-bar button{justify-content:center}}
    .wz-nav{display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;margin:14px 0 0}
    .wz-all{font-size:.86rem;margin-left:auto}
    #tEd.wz .mt-step{display:none}#tEd.wz .mt-step.wz-on{display:flex}#tEd.wz .mt-pub{display:none}#tEd.wz.wz4 .mt-pub{display:flex}
    .wz-rev{border:1px solid var(--line);border-radius:12px;padding:14px 16px;background:var(--bg)}
    .wz-rev table{width:100%;border-collapse:collapse;font-size:.92rem}.wz-rev td,.wz-rev th{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left}
    .wz-ok{color:var(--ok);font-weight:700}.wz-bad{color:var(--bad);font-weight:700}.wz-warn{color:var(--acc);font-weight:700}
    .wz-dlg textarea{width:100%;min-height:260px;border:1px solid var(--line);border-radius:10px;padding:10px;font:14px/1.5 var(--fb);box-sizing:border-box}</style>`);

  let step = 1, all = false;
  function setup() {
    const ed = $("tEd"); if (!ed || ed.dataset.wz) return; ed.dataset.wz = 1;
    const steps = [...ed.querySelectorAll(".mt-step")]; steps.forEach((s, i) => s.dataset.step = i + 1);
    const bar = document.createElement("div"); bar.className = "wz-bar"; bar.setAttribute("role", "list");
    bar.innerHTML = STEPS.map(([n, b, s]) => `<button type="button" data-wz="${n}" role="listitem"><span class="n">${n}</span><span><b>${b}</b><small>${s}</small></span></button>`).join("");
    ed.querySelector(".mt-edhead").after(bar);
    // step 4: check & publish
    const rev = document.createElement("div"); rev.className = "mt-step"; rev.dataset.step = 4;
    rev.innerHTML = `<div class="mt-n">4</div><div class="mt-sb"><h4>Check & publish</h4><div class="wz-rev" id="wzRev"></div></div>`;
    ed.querySelector(".mt-pub").before(rev);
    const nav = document.createElement("div"); nav.className = "wz-nav"; nav.id = "wzNav";
    nav.innerHTML = `<button class="btn btn-out" type="button" id="wzBack">← Back</button><label class="wz-all"><input type="checkbox" id="wzAll"> Show all steps on one page</label><button class="btn btn-pri" type="button" id="wzNext">Next →</button>`;
    ed.querySelector(".mt-pub").before(nav);
    // paste many questions (step 3)
    const tools = ed.querySelector(".mt-tools");
    if (tools) tools.insertAdjacentHTML("afterbegin", `<button class="btn btn-out btn-sm" type="button" id="qPaste">📋 Paste questions</button>`);
    bar.addEventListener("click", e => { const b = e.target.closest("[data-wz]"); if (b) go(+b.dataset.wz); });
    $("wzBack").onclick = () => go(step - 1); $("wzNext").onclick = () => go(step + 1);
    $("wzAll").onchange = () => { all = $("wzAll").checked; try { localStorage.setItem("ssc-admin-wzall", all ? "1" : ""); } catch (e) {} go(step); };
    try { all = localStorage.getItem("ssc-admin-wzall") === "1"; $("wzAll").checked = all; } catch (e) {}
    $("qPaste").onclick = paste;
    // which test series the test goes into (students find tests in Test Series)
    const tl = $("tTitle").closest("label");
    tl.insertAdjacentHTML("afterend", `<label class="f wide" for="tSer">Test series – students find this test here<select id="tSer"></select><small class="muted" id="tSerHelp"></small></label>`);
    $("tExam").addEventListener("change", () => fillSer()); if ($("tSubj")) $("tSubj").addEventListener("change", () => fillSer());
    $("tSer").addEventListener("change", () => { $("tSer").dataset.touched = "1"; serHelp(); });
    document.addEventListener("ssc-test-saved", e => putInSeries(e.detail));
    // every time the editor opens (new test, edit, copy) start at step 1
    new MutationObserver(() => { if (!ed.hidden && ed.dataset.open !== "1") { ed.dataset.open = "1"; $("tSer").dataset.touched = ""; fillSer(); go(1); } if (ed.hidden) ed.dataset.open = ""; }).observe(ed, { attributes: true, attributeFilter: ["hidden"] });
    go(1);
  }
  let SER = [];
  const exNm = id => id === "all" ? "All SSC exams" : ((A().D.EXAMS || []).find(x => x.id === id) || {}).name || id;
  const subNm = id => ((A().D.SUBJECTS || []).find(x => x.id === id) || {}).name || id;
  const STL = { free: "Free", paid: "Paid", soon: "Coming soon" };
  async function fillSer() {
    const sel = $("tSer"); if (!sel || !window.AdminSeries) return;
    try { SER = ((await AdminSeries.getAll()) || {}).list || []; } catch (e) { SER = []; }
    const T = A().isTeacher(), my = A().mySubs() || [], ex = $("tExam").value, sub = $("tSubj") ? $("tSubj").value : "", id = A().testDraft().id;
    const mine = SER.filter(x => !T || my.includes(x.subject));
    const inS = id && mine.find(x => (x.items || []).some(it => it.kind === "test" && it.ref === id));
    const keep = sel.dataset.touched && [...sel.options].some(o => o.value === sel.value) ? sel.value : null;
    const order = mine.slice().sort((a, b) => (b.exam === ex) - (a.exam === ex));
    sel.innerHTML = `<option value="">– Don't add to a test series –</option>` + order.map(x => `<option value="${A().E(x.id)}">${A().E(x.title)} (${A().E(exNm(x.exam || "all"))} · ${STL[x.status || "free"] || ""}${x.status === "paid" && x.price ? " ₹" + A().E(x.price) : ""})</option>`).join("")
      + `<option value="new">＋ New test series for ${A().E(T ? subNm(sub || my[0]) : exNm(ex))}</option>`;
    sel.value = keep || (inS ? inS.id : ((mine.find(x => T ? x.subject === sub : x.exam === ex) || {}).id || "new"));
    serHelp();
  }
  function serHelp() {
    const v = $("tSer").value, s = SER.find(x => x.id === v), h = $("tSerHelp"); if (!h) return;
    h.textContent = !v ? "Students won't see this test in Test Series (only by its link or in Live tests)." : v === "new" ? "A new free test series is made when you publish. You can change it later in Admin → Test series."
      : s && s.status === "paid" ? "This series is Paid – the test is locked for students who haven't bought it. Change the test's status in Admin → Test series." : "The test is added to this series when you publish.";
  }
  async function putInSeries({ id, t }) {
    const v = $("tSer") && $("tSer").value; if (!v || !window.AdminSeries) return;
    let make = null, sid = v;
    if (v === "new") { const T = A().isTeacher(), sub = t.subject || (A().mySubs() || [])[0], title = (T ? subNm(sub) : exNm(t.exam)) + " Test Series";
      sid = A().slug(title); let k = 2; while (SER.some(x => x.id === sid)) sid = A().slug(title) + "-" + k++;
      make = { id: sid, exam: t.exam || "all", title, status: "free", items: [], added: new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10) }; if (T && sub) make.subject = sub; }
    try { const s = await AdminSeries.addTest(sid, id, t, make); if (s) { A().say(`Published "${t.title}" and added it to the test series "${s.title}". Live in about a minute.`, "ok"); $("tSer").dataset.touched = ""; fillSer(); } }
    catch (e) { A().say(`The test is published, but it could not be added to the test series: ${e.message}. Add it in Admin → Test series.`, "err"); }
  }
  function go(n) {
    const ed = $("tEd"); step = Math.max(1, Math.min(4, n));
    ed.classList.toggle("wz", !all); ed.classList.toggle("wz4", step === 4);
    ed.querySelectorAll(".mt-step").forEach(s => s.classList.toggle("wz-on", +s.dataset.step === step));
    ed.querySelectorAll("[data-wz]").forEach(b => { b.setAttribute("aria-current", +b.dataset.wz === step && !all ? "step" : "false"); b.classList.toggle("done", +b.dataset.wz < step); });
    $("wzBack").style.visibility = step > 1 && !all ? "visible" : "hidden"; $("wzNext").hidden = step === 4 || all;
    if (step === 4 || all) review();
    if (!all) ed.querySelector(".wz-bar").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function review() {
    const box = $("wzRev"); if (!box) return; const { E } = A(), d = A().testDraft(), qs = d.qs, secs = d.secs;
    const val = id => ($(id) || {}).value || "", sel = id => { const s = $(id); return s && s.selectedOptions[0] ? s.selectedOptions[0].textContent : ""; };
    const probs = qs.map((q, i) => [i + 1, d.problem(q)]).filter(x => x[1]), noTopic = qs.filter(q => !q.topic).length, noWhy = qs.filter(q => !(q.why || "").trim()).length;
    const per = secs.length ? secs.map(s => [s.name, qs.filter(q => q.section === s.name).length, s.n || 0]) : [["All questions", qs.length, 0]];
    const ok = !!val("tTitle").trim() && qs.length && !probs.length;
    box.innerHTML = `<table><tbody><tr><th>Name</th><td>${E(val("tTitle") || "–")}</td></tr><tr><th>Where</th><td>${E(sel("tExam"))}${$("tTierW") && !$("tTierW").hidden ? " · " + E(sel("tTier")) : ""} · ${E(val("tType"))}${val("tSubj") ? " · " + E(sel("tSubj")) : ""}</td></tr>
      <tr><th>Test series</th><td>${E(($("tSer") && $("tSer").selectedOptions[0] ? $("tSer").selectedOptions[0].textContent : "–"))}</td></tr>
      <tr><th>Time & marks</th><td>${E(val("tMin"))} min · +${E(val("tPlus"))} / −${E(val("tMinus"))}${$("tSect").checked ? " · sectional timing" : ""}${val("tWhen") ? " · opens " + E(new Date(val("tWhen")).toLocaleString("en-IN")) : " · opens right away"}</td></tr>
      <tr><th>Questions</th><td>${per.map(([n, have, want]) => `${E(n)}: <b>${have}</b>${want ? ` / ${want} ${have >= want ? '<span class="wz-ok">✓</span>' : '<span class="wz-warn">(fewer than planned)</span>'}` : ""}`).join("<br>")}</td></tr></tbody></table>
      <p style="margin:12px 0 4px">${!val("tTitle").trim() ? '<span class="wz-bad">✗ Give the test a name (step 1).</span><br>' : ""}${!qs.length ? '<span class="wz-bad">✗ Add questions (step 3).</span><br>' : ""}
      ${probs.length ? `<span class="wz-bad">✗ ${probs.length} question${probs.length > 1 ? "s need" : " needs"} fixing: ${probs.slice(0, 6).map(([n, p]) => `Q${n} ${E(p)}`).join("; ")}${probs.length > 6 ? "…" : ""}</span><br>` : ""}
      ${qs.length && noWhy ? `<span class="wz-warn">• ${noWhy} question${noWhy > 1 ? "s have" : " has"} no solution – students learn more with one.</span><br>` : ""}
      ${qs.length && noTopic ? `<span class="wz-warn">• ${noTopic} question${noTopic > 1 ? "s have" : " has"} no topic – topics give students their weak-topic report.</span><br>` : ""}
      ${ok ? '<span class="wz-ok">✓ Ready to publish.</span>' : ""}</p>`;
  }
  // paste: question, A) – D) options, Answer: B, Explanation / Topic lines; blank line between questions
  function parse(text) {
    const blocks = []; text.split(/\r?\n/).map(l => l.trim()).forEach(l => { if (!l) { blocks.push([]); return; } if (/^(q(uestion)?\s*)?\d+[).:]\s+/i.test(l) && blocks.length && blocks[blocks.length - 1].length) blocks.push([]); if (!blocks.length) blocks.push([]); blocks[blocks.length - 1].push(l); });
    return blocks.filter(b => b.length >= 3).map(b => { const q = { q: [], opts: [], a: -1, why: "", topic: "" };
      b.forEach(l => { let m;
        if (q.q.length && (m = /^\(?([A-Fa-f])[).:\]]\s*(.+)$/.exec(l)) && !q.why) q.opts["abcdef".indexOf(m[1].toLowerCase())] = m[2];
        else if ((m = /^(ans(wer)?|correct|उत्तर)\s*[:.\-]?\s*\(?([A-Fa-f])\)?/i.exec(l))) q.a = "abcdef".indexOf(m[3].toLowerCase());
        else if ((m = /^(topic|विषय)\s*[:\-]\s*(.+)$/i.exec(l))) q.topic = m[2];
        else if ((m = /^(explanation|exp|solution|sol|व्याख्या|हल)\s*[:.\-]\s*(.*)$/i.exec(l))) q.why = m[2];
        else if (q.why) q.why += " " + l; else if (!q.opts.length) q.q.push(l.replace(/^(q(uestion)?\s*)?\d+[).:]\s*/i, "")); });
      q.q = q.q.join("\n"); q.opts = q.opts.filter(x => x != null); return q; }).filter(q => q.q && q.opts.length >= 2);
  }
  function paste() {
    const d = document.createElement("dialog"); d.className = "wz-dlg"; d.style.cssText = "max-width:720px;width:calc(100% - 24px);border:0;border-radius:14px;padding:18px";
    d.innerHTML = `<h3 style="margin:0 0 6px">📋 Paste questions</h3><p class="muted" style="margin:0 0 10px;font-size:.9rem">Copy from Word, a PDF or WhatsApp and paste here. Leave a blank line between questions.</p>
      <textarea id="wzTxt" placeholder="1. Who was the first President of India?\nA) Rajendra Prasad\nB) S. Radhakrishnan\nC) Zakir Husain\nD) V. V. Giri\nAnswer: A\nTopic: Polity\nExplanation: He was President from 1950 to 1962."></textarea>
      <p id="wzCnt" class="muted" style="margin:8px 0"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-out" type="button" value="no">Cancel</button><button class="btn btn-pri" type="button" id="wzAdd">Add questions</button></div>`;
    document.body.appendChild(d); d.showModal();
    const t = d.querySelector("#wzTxt"), cnt = d.querySelector("#wzCnt");
    t.oninput = () => { const l = parse(t.value); cnt.textContent = l.length ? `${l.length} question${l.length > 1 ? "s" : ""} found · ${l.filter(q => q.a >= 0).length} with answers` : "No questions found yet."; };
    d.querySelector('[value="no"]').onclick = () => { d.close(); d.remove(); };
    d.querySelector("#wzAdd").onclick = () => { const l = parse(t.value); if (!l.length) return A().say("No questions found. Check the format.", "err"); A().addTestQs(l); d.close(); d.remove(); A().say(`${l.length} questions added. Check them, then go to step 4.`, "ok"); };
  }
  const tryInit = () => { if (window.AdminAPI && $("tEd")) setup(); else setTimeout(tryInit, 200); };
  tryInit();
})();
