// SSCAspirants_Official – Admin → Website → Look → "3D look": turn the 3D look on and off, page by page and
// effect by effect, change the Home banner coin and books, add your own floating items, pick the moving
// background of every page, and preview before saving. Saved in data/site.js as SITE.fx3d (read by assets/fx3d.js).
// Test screens never get 3D (test, result, practice, daily quiz, quizzes, typing test, calculation booster).
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  // keep in step with DEF in assets/fx3d.js
  const DEF = {
    on: true, phone: "light", speed: "normal", tilt: 7,
    pages: { home: true, notes: true, note: true, series: true, exams: true, live: true, courses: true, jobs: true, free: true, other: true },
    fx: { hero: true, books: true, tilt: true, shine: true, float: true, flip: true, press: true, fly: true, burst: true, unfold: true, follow: true, magnet: true, spread: true, turn: true, depth: true, coindrop: true, flipnum: true, bg: true },
    coinImg: "", bookColors: ["#FF9933", "#138808", "#4B46C9"], items: [],
    bg: { strength: "medium", home: ["book", "star", "bulb", "pencil", "cap"], notes: ["glyph", "pencil", "book", "page"], series: ["clock", "bubble", "tick", "qmark", "timer"],
      jobs: ["briefcase", "calendar", "bell", "doc", "tick"], courses: ["play", "cap", "book", "star"], free: ["gift", "bulb", "star", "calc", "trophy"], other: ["book", "star", "pencil", "bulb"] },
    words: { notes: "अ, आ, क, ज्ञ, भारत, A, Aa, §, Art. 21, 1947, π, √x, ∑, %, Δ, x², GDP, RBI", series: "?, +2, −0.5, A, B, C, D, Q.1, 60:00" }
  };
  const PAGES = [["home", "Home"], ["notes", "Notes list"], ["note", "Reading a chapter"], ["series", "Test Series / Mock Tests"], ["exams", "Exam pages (SSC CGL, GD…)"],
    ["live", "Live tests list"], ["courses", "Courses"], ["jobs", "Jobs Update"], ["free", "Free resources"], ["other", "Other pages (About, My Progress…)"]];
  const FX = [["hero", "3D gold coin in the Home banner"], ["books", "Floating books around the coin"], ["follow", "Coin and books follow the hand"],
    ["tilt", "Cards tilt in 3D under the mouse"], ["shine", "Light shine over cards"], ["float", "Exam cards float up when tapped"], ["flip", "Test cards flip to show the pattern"],
    ["press", "Press and pop (menu, news, small cards)"], ["fly", "Card flies out to the next page"], ["burst", "Burst of stars from main buttons"], ["unfold", "Subjects open like a book (Notes)"],
    ["magnet", "Buttons lean towards the mouse"], ["spread", "Cards fan out from a stack on scroll"], ["turn", "Headings turn in like pages on scroll"],
    ["bg", "Moving background on each page"], ["depth", "Background moves with scroll and mouse (depth)"], ["coindrop", "Coin drops when a chapter is completed"], ["flipnum", "Numbers flip like a station board"]];
  const KINDS = [["book", "Books"], ["page", "Note pages"], ["star", "Stars"], ["bulb", "Light bulbs"], ["pencil", "Pencils"], ["cap", "Graduation caps"], ["glyph", "Letters & words (below)"],
    ["qmark", "Test marks (below)"], ["clock", "Clocks"], ["timer", "Timer rings"], ["bubble", "OMR bubbles"], ["tick", "Ticks"], ["briefcase", "Briefcases"], ["calendar", "Calendars"],
    ["bell", "Bells"], ["doc", "Documents"], ["play", "Play buttons"], ["gift", "Gifts"], ["calc", "Calculators"], ["trophy", "Trophies"], ["rupee", "₹ signs"]];
  const BGS = [["home", "Home"], ["notes", "Notes & chapters"], ["series", "Tests, exams & live tests"], ["jobs", "Jobs Update"], ["courses", "Courses"], ["free", "Free resources"], ["other", "Other pages"]];
  const ITEM_T = [["book", "Book"], ["cube", "Cube"], ["coin", "Coin"], ["badge", "Badge"]];
  const hex = c => /^#[0-9a-f]{6}$/i.test(c || "");
  const okImg = u => /^(https:\/\/|assets\/uploads\/)[^"'<>\s]+$/i.test(u || "");
  let W = null; // the settings being edited

  function load() { const U = A().D.SITE.fx3d || {};
    W = JSON.parse(JSON.stringify({ ...DEF, ...U, pages: { ...DEF.pages, ...(U.pages || {}) }, fx: { ...DEF.fx, ...(U.fx || {}) }, bg: { ...DEF.bg, ...(U.bg || {}) }, words: { ...DEF.words, ...(U.words || {}) } }));
    if (!Array.isArray(W.items)) W.items = []; if (!Array.isArray(W.bookColors)) W.bookColors = DEF.bookColors.slice(); }

  async function upload() {
    const { writeB64, b64FromBytes, say } = A();
    return new Promise(ok => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/png,image/jpeg,image/webp";
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return ok(null);
        if (f.size > 1.8 * 1024 * 1024) { say("Please use a picture smaller than 1.8 MB.", "err"); return ok(null); }
        const name = "fx3d-" + Date.now().toString(36) + "-" + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+/, "").slice(-50);
        try { say("Uploading…", "info", true); await writeB64("assets/uploads/" + name, b64FromBytes(new Uint8Array(await f.arrayBuffer())), "Admin: 3D picture " + name); say("Uploaded.", "ok"); ok("assets/uploads/" + name); }
        catch (e) { say("Could not upload: " + e.message, "err"); ok(null); } };
      inp.click(); });
  }

  function draw() {
    const { E } = A(), c = $("fx3dCard"); if (!c) return;
    const ck = (attr, key, on, label) => `<label class="f ck2"><input type="checkbox" ${attr}="${key}"${on ? " checked" : ""}> ${E(label)}</label>`;
    c.innerHTML = `<div class="sec-head"><h2>3D look</h2><p>3D banner, card actions and moving backgrounds. Test screens never get 3D: the test, result, practice, daily quiz, quizzes, typing test and calculation booster stay plain.</p></div>
      <div class="form">
        <label class="f ck2"><input type="checkbox" id="fxOn"${W.on !== false ? " checked" : ""}> <b>3D look on the website</b> (not ticked = no 3D anywhere, colours stay)</label>
        <label class="f">On phones<select id="fxPhone">${[["full", "Full 3D"], ["light", "Light 3D – coin and card actions only (faster)"], ["off", "No 3D on phones"]].map(([v, l]) => `<option value="${v}"${W.phone === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="f">Speed<select id="fxSpeed">${[["slow", "Slow and calm"], ["normal", "Normal"], ["fast", "Fast"]].map(([v, l]) => `<option value="${v}"${W.speed === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="f">Card tilt: <b id="fxTiltV">${+W.tilt || 0}°</b><input type="range" id="fxTilt" min="0" max="15" step="1" value="${+W.tilt || 0}"></label>
      </div>
      <h3 style="margin:18px 0 6px;font-size:1rem">Pages with 3D</h3>
      <div class="form">${PAGES.map(([k, l]) => ck("data-fxp", k, W.pages[k] !== false, l)).join("")}</div>
      <h3 style="margin:18px 0 6px;font-size:1rem">3D actions</h3>
      <div class="form">${FX.map(([k, l]) => ck("data-fxe", k, W.fx[k] !== false, l)).join("")}</div>
      <h3 style="margin:18px 0 6px;font-size:1rem">Home banner</h3>
      <div class="form">
        <div class="f wide"><span>Coin picture</span><span style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${okImg(W.coinImg) ? `<img src="${E(W.coinImg)}" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid #F5C451">` : `<span class="muted">Your logo</span>`}
          <button class="btn btn-out btn-sm" type="button" id="fxCoinUp">Upload a picture</button>${W.coinImg ? `<button class="btn btn-out btn-sm" type="button" id="fxCoinReset">Use my logo</button>` : ""}</span></div>
        ${W.bookColors.slice(0, 3).map((col, i) => `<label class="f">Book ${i + 1} colour<input type="color" data-fxbook="${i}" value="${E(hex(col) ? col : DEF.bookColors[i])}" style="width:56px;height:40px;padding:0;border:1px solid var(--line);border-radius:8px"></label>`).join("")}
      </div>
      <h3 style="margin:18px 0 6px;font-size:1rem">Your floating items <span class="muted" style="font-weight:500">(in the Home banner, up to 6)</span></h3>
      <div id="fxItems" style="display:flex;flex-direction:column;gap:8px">${W.items.length ? W.items.map((it, i) => `<div class="row" data-fxi="${i}" style="gap:8px">
          <select data-k="type" aria-label="Kind">${ITEM_T.map(([v, l]) => `<option value="${v}"${it.type === v ? " selected" : ""}>${l}</option>`).join("")}</select>
          <input data-k="text" maxlength="24" value="${E(it.text || "")}" placeholder="Text on it, e.g. CGL 2026" aria-label="Text" style="flex:1 1 160px;min-height:40px">
          <input type="color" data-k="color" value="${E(hex(it.color) ? it.color : "#4F3BD9")}" aria-label="Colour" style="width:48px;height:40px;padding:0;border:1px solid var(--line);border-radius:8px">
          ${okImg(it.img) ? `<img src="${E(it.img)}" alt="" style="width:40px;height:40px;border-radius:8px;object-fit:cover">` : ""}
          <button class="btn btn-out btn-sm" type="button" data-a="pic">${it.img ? "Change picture" : "Picture"}</button>${it.img ? `<button class="btn btn-out btn-sm" type="button" data-a="nopic">No picture</button>` : ""}
          <button class="btn btn-out btn-sm" type="button" data-a="up" aria-label="Move up">↑</button><button class="btn btn-out btn-sm" type="button" data-a="down" aria-label="Move down">↓</button>
          <button class="btn btn-out btn-sm" type="button" data-a="del">Delete</button></div>`).join("") : `<p class="muted" style="margin:0">No items yet.</p>`}</div>
      ${W.items.length < 6 ? `<div class="bar" style="margin-top:8px"><button class="btn btn-out btn-sm" type="button" id="fxAdd">+ Add a floating item</button></div>` : ""}
      <h3 style="margin:18px 0 6px;font-size:1rem">Moving backgrounds</h3>
      <div class="form"><label class="f">How strong<select id="fxBgS">${[["light", "Light"], ["medium", "Medium"], ["strong", "Strong"]].map(([v, l]) => `<option value="${v}"${W.bg.strength === v ? " selected" : ""}>${l}</option>`).join("")}</select></label></div>
      ${BGS.map(([g, l]) => `<details style="margin:8px 0;border:1px solid var(--line);border-radius:12px;padding:0 14px"><summary style="cursor:pointer;font-weight:700;padding:12px 0">${E(l)} <span class="muted" style="font-weight:500">– ${(W.bg[g] || []).length} kinds</span></summary>
        <div class="form" style="padding-bottom:12px">${KINDS.map(([k, kl]) => ck(`data-fxbg-${g}`, k, (W.bg[g] || []).includes(k), kl)).join("")}</div></details>`).join("")}
      <div class="form">
        <label class="f wide">Letters & words (Notes backgrounds), separated by commas<input id="fxWN" value="${E(W.words.notes)}"></label>
        <label class="f wide">Test marks (test backgrounds), separated by commas<input id="fxWS" value="${E(W.words.series)}"></label>
      </div>
      <p class="muted" style="font-size:.86rem;margin:12px 0">Preview opens the page in a new tab with these settings, before you save. Students see changes about a minute after you save.</p>
      <div class="bar" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-pri" type="button" id="fxSave">Save 3D look</button>
        <button class="btn btn-out" type="button" data-prev="home.html">Preview Home</button><button class="btn btn-out" type="button" data-prev="notes.html">Preview Notes</button><button class="btn btn-out" type="button" data-prev="series.html">Preview Test Series</button>
        <button class="btn btn-out" type="button" id="fxReset">Back to default</button></div>`;
  }

  // read the form into W
  function collect() {
    const c = $("fx3dCard"), q = s => c.querySelector(s);
    W.on = q("#fxOn").checked; W.phone = q("#fxPhone").value; W.speed = q("#fxSpeed").value; W.tilt = +q("#fxTilt").value;
    c.querySelectorAll("[data-fxp]").forEach(i => W.pages[i.dataset.fxp] = i.checked);
    c.querySelectorAll("[data-fxe]").forEach(i => W.fx[i.dataset.fxe] = i.checked);
    c.querySelectorAll("[data-fxbook]").forEach(i => W.bookColors[+i.dataset.fxbook] = i.value);
    c.querySelectorAll("[data-fxi]").forEach(r => { const it = W.items[+r.dataset.fxi]; if (!it) return; it.type = r.querySelector('[data-k="type"]').value; it.text = r.querySelector('[data-k="text"]').value.trim().slice(0, 24); it.color = r.querySelector('[data-k="color"]').value; });
    W.bg.strength = q("#fxBgS").value;
    BGS.forEach(([g]) => { W.bg[g] = [...c.querySelectorAll(`[data-fxbg-${g}]`)].filter(i => i.checked).map(i => i.getAttribute(`data-fxbg-${g}`)); });
    W.words.notes = q("#fxWN").value.trim(); W.words.series = q("#fxWS").value.trim();
    return W;
  }

  function init() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("fx3dCard") || A().isTeacher() || !$("npCard")) return;
    load();
    $("npCard").insertAdjacentHTML("afterend", `<div class="card" id="fx3dCard"></div>`); draw();
    const c = $("fx3dCard");
    c.addEventListener("input", e => { if (e.target.id === "fxTilt") $("fxTiltV").textContent = e.target.value + "°"; });
    c.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "fxCoinUp") { collect(); const u = await upload(); if (u) { W.coinImg = u; draw(); } return; }
      if (b.id === "fxCoinReset") { collect(); W.coinImg = ""; draw(); return; }
      if (b.id === "fxAdd") { collect(); W.items.push({ type: "book", text: "", color: "#4F3BD9", img: "" }); draw(); return; }
      const row = b.closest("[data-fxi]");
      if (row) { collect(); const i = +row.dataset.fxi, a = b.dataset.a;
        if (a === "del") W.items.splice(i, 1);
        else if (a === "up" && i > 0) [W.items[i - 1], W.items[i]] = [W.items[i], W.items[i - 1]];
        else if (a === "down" && i < W.items.length - 1) [W.items[i + 1], W.items[i]] = [W.items[i], W.items[i + 1]];
        else if (a === "nopic") W.items[i].img = "";
        else if (a === "pic") { const u = await upload(); if (u) W.items[i].img = u; }
        draw(); return; }
      if (b.dataset.prev) { collect(); try { localStorage.setItem("ssc-fx3d-preview", JSON.stringify(W)); } catch (er) { return A().say("Preview needs this browser to allow saving (local storage).", "err"); }
        window.open(b.dataset.prev + "?fx3d=preview", "_blank", "noopener"); return; }
      if (b.id === "fxReset") { if (!A().confirmBox("Go back to the normal 3D look? Your floating items and coin picture will be removed.")) return; W = JSON.parse(JSON.stringify(DEF)); draw(); A().say("Default 3D look is ready – press Save to keep it.", "info"); return; }
      if (b.id === "fxSave") { collect(); const { D } = A();
        D.SITE.fx3d = JSON.parse(JSON.stringify(W));
        try { A().say("Saving 3D look…", "info", true); await A().save("SITE"); A().say(W.on ? "3D look saved. Live in about a minute." : "3D look turned off. Live in about a minute.", "ok"); }
        catch (er) { A().say("Could not save: " + er.message, "err"); } }
    });
  }
  window.Admin3D = { init };
})();
