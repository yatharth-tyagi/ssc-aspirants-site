// SSCAspirants_Official – My Studio: the teacher's own home in Admin.
// Shows the teacher's subjects with progress, the next chapter to write, their tests and test series,
// waiting doubts and one-click buttons for everything they do.
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  document.head.insertAdjacentHTML("beforeend", `<style>
    .st-hero{display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:18px 20px;border-radius:12px;color:#fff;background:linear-gradient(135deg,var(--pri),#3B36A8);margin-bottom:16px}
    .st-hero h2{margin:0;color:#fff;font:800 1.5rem var(--fh)}.st-hero p{margin:2px 0 0;color:#E4E3FF}
    .st-acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin-bottom:16px}
    .st-act{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);padding:12px 14px;cursor:pointer;text-align:left;font:inherit}
    .st-act:hover{border-color:var(--pri);box-shadow:var(--shadow)}.st-act b{display:block}.st-act small{color:var(--muted)}.st-act .em{font-size:1.5rem}
    .st-subs{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;margin-bottom:16px}
    .st-sub{border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:14px;display:flex;flex-direction:column;gap:10px}
    .st-sub .hd{display:flex;gap:10px;align-items:center}.st-sub .hd b{font:700 1.08rem var(--fh)}.st-sub .hd small{display:block;color:var(--muted)}
    .st-bar{height:8px;border-radius:99px;background:var(--line);overflow:hidden}.st-bar i{display:block;height:100%;background:var(--ok)}
    .st-next{background:var(--gold-soft);border-radius:10px;padding:10px 12px;font-size:.9rem}.st-next b{display:block}
    .st-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:900px){.st-cols{grid-template-columns:1fr}}
    .st-li{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);font-size:.92rem}.st-li:last-child{border:0}.st-li .t{flex:1;min-width:0}.st-li .t small{display:block;color:var(--muted)}
    .st-tips{margin:0;padding-left:18px;color:var(--muted);font-size:.9rem;line-height:1.7}</style>`);

  let doubts = null;
  function draw() {
    const { D, E, mySubs, me } = A(), mine = D.SUBJECTS.filter(s => mySubs().includes(s.id)), first = (me() || {}).name || "Teacher";
    const tests = Object.entries(D.TESTS || {}).filter(([, t]) => t && mySubs().includes(t.subject));
    const ready = c => !!D.NOTES[c.id], h = new Date().getHours();
    const nextOf = s => s.chapters.find(c => !ready(c));
    const allCh = mine.flatMap(s => s.chapters), done = allCh.filter(ready).length;
    $("studioBody").innerHTML = `<div class="st-hero">${mine[0] && window.SSCIcons ? SSCIcons.subject(mine[0], 56) : ""}<div><h2>${h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, ${E(first.split(" ")[0])} 👋</h2>
        <p>You teach ${mine.map(s => E(s.name)).join(", ") || "– no subject yet, ask the owner"} · ${done} of ${allCh.length} chapters ready · ${tests.length} tests</p></div></div>
      <div class="st-acts">
        <button class="st-act" type="button" data-st="write"><span class="em">✍️</span><span><b>Write next chapter</b><small>Continue where your notes stop</small></span></button>
        <button class="st-act" type="button" data-st="newch"><span class="em">➕</span><span><b>New chapter</b><small>Add a chapter to your subject</small></span></button>
        <button class="st-act" type="button" data-st="test"><span class="em">📝</span><span><b>New chapter test</b><small>Step by step, about 2 minutes</small></span></button>
        <button class="st-act" type="button" data-st="series"><span class="em">🗂️</span><span><b>Test series</b><small>Group your tests and notes</small></span></button>
        <button class="st-act" type="button" data-st="doubts"><span class="em">💬</span><span><b>Doubts</b><small id="stDoubts">${doubts == null ? "Students' questions" : doubts ? doubts + " waiting for your answer" : "All answered ✓"}</small></span></button>
      </div>
      <div class="st-subs">${mine.map(s => { const n = s.chapters.filter(ready).length, pc = s.chapters.length ? Math.round(n / s.chapters.length * 100) : 0, nx = nextOf(s);
        return `<div class="st-sub"><div class="hd">${window.SSCIcons ? SSCIcons.subject(s, 44) : ""}<span><b>${E(s.name)}</b><small>${n} of ${s.chapters.length} chapters ready${(s.groups || []).length ? " · " + s.groups.length + " sub-subjects" : ""}</small></span></div>
          <div class="st-bar"><i style="width:${pc}%"></i></div>
          ${nx ? `<div class="st-next"><small>Next to write</small><b>${E(nx.title)}</b></div>` : `<div class="st-next"><b>All chapters have notes 🎉</b><small>Add a new chapter or practice questions</small></div>`}
          <div style="display:flex;gap:8px;flex-wrap:wrap">${nx ? `<button class="btn btn-pri btn-sm" type="button" data-st="writeone" data-cid="${E(nx.id)}">✍️ Write it</button>` : ""}<button class="btn btn-out btn-sm" type="button" data-st="chapters" data-sid="${E(s.id)}">📚 All chapters</button></div></div>`; }).join("")}</div>
      <div class="st-cols"><div class="card" style="box-shadow:none"><h3 style="margin:0 0 6px;font:700 1.05rem var(--fh)">My tests</h3>${tests.length ? tests.slice(-8).reverse().map(([id, t]) => `<div class="st-li"><span class="t">${E(t.title)}<small>${E(t.type)} · ${(t.questions || []).length} questions</small></span><a class="btn btn-out btn-sm" href="test.html?id=${encodeURIComponent(id)}" target="_blank" rel="noopener">Open</a><button class="btn btn-out btn-sm" type="button" data-st="edittest" data-id="${E(id)}">Edit</button></div>`).join("") : `<p class="muted">No tests yet. Press <b>New chapter test</b>.</p>`}</div>
        <div class="card" style="box-shadow:none"><h3 style="margin:0 0 6px;font:700 1.05rem var(--fh)">Tips</h3><ul class="st-tips"><li>Write notes in the Doc editor – it saves a draft on your device as you type.</li><li>Add 5 or more practice questions to every chapter – students use them in Practice.</li><li>Give every test question a <b>topic</b> – students then see their weak topics.</li><li>Paste many questions at once in a test: question, A) to D), Answer: B, Explanation.</li></ul></div></div>`;
  }
  async function loadDoubts() { try { const r = await fetch("/api/admin/doubts?status=open", { credentials: "same-origin" }); if (!r.ok) return; const d = await r.json(); doubts = (d.doubts || []).length; const el = $("stDoubts"); if (el) el.textContent = doubts ? doubts + " waiting for your answer" : "All answered ✓"; } catch (e) {} }
  let bound = false;
  function init() {
    if (!$("studioBody") || !A()) return; draw(); loadDoubts();
    if (bound) return; bound = true;
    $("studioBody").addEventListener("click", e => {
      const b = e.target.closest("[data-st]"); if (!b) return; const a = b.dataset.st, { D, mySubs } = A(), mine = D.SUBJECTS.filter(s => mySubs().includes(s.id));
      const tab = t => document.querySelector(`#atabs [data-t="${t}"]`).click();
      if (a === "write") { const s = mine.find(x => x.chapters.some(c => !D.NOTES[c.id])); if (!s) return A().say("All your chapters have notes. Add a new chapter.", "info"); A().openNote(s.chapters.find(c => !D.NOTES[c.id]).id); }
      if (a === "writeone") A().openNote(b.dataset.cid);
      if (a === "chapters") A().openSubject(b.dataset.sid);
      if (a === "newch") { if (!mine.length) return; A().newChapter(mine[0].id, ""); }
      if (a === "test") A().newTest({ exam: "all", type: "Chapter test" });
      if (a === "edittest") { tab("tests"); setTimeout(() => { const x = document.querySelector(`#tList [data-edit="${CSS.escape(b.dataset.id)}"]`); if (x) x.click(); }, 60); }
      if (a === "series") tab("series");
      if (a === "doubts") tab("doubts");
    });
    const t = document.querySelector('#atabs [data-t="studio"]'); if (t) t.addEventListener("click", draw);
  }
  window.AdminStudio = { init };
})();
