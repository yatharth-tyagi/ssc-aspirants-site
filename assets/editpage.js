// "✎ Edit page" – lets an admin change any text, picture, link or section on a page, right on the page.
// Changes are saved to data/site.js (through the site's server, admins only) and every visitor sees them.
(function () {
  const ED = SSC.ED, esc = SSC.esc, clean = SSC.clean, content = document.getElementById("content");
  let on = false, dirty = false, P = null, shellDefaults = {};
  const pg = ED.page;

  // ---------- GitHub (admins only, through /api/gh) ----------
  const gh = async (path, opt = {}) => { const r = await fetch("/api/gh" + path, { cache: "no-store", ...opt, headers: { Accept: "application/vnd.github+json", ...(opt.headers || {}) } });
    if (!r.ok) { const t = await r.text(); let m = t; try { m = JSON.parse(t).message || t; } catch (e) {} throw new Error(r.status + " " + m); } return r; };
  const readRaw = async p => { try { return await (await gh(`/contents/${p}?ref=main`, { headers: { Accept: "application/vnd.github.raw+json" } })).text(); } catch (e) { if (/^404/.test(e.message)) return null; throw e; } };
  const b64 = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  async function write(p, base64, msg) {
    let sha = null; try { sha = (await (await gh(`/contents/${p}?ref=main&meta=1`)).json()).sha; } catch (e) {}
    const body = { message: msg, content: base64, branch: "main" }; if (sha) body.sha = sha;
    await gh(`/contents/${p}`, { method: "PUT", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
  }

  const css = `
  body.editing-page{padding-top:58px}
  .ep-bar{position:fixed;top:0;left:0;right:0;z-index:2000;background:#C9962E;color:#141B38;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 14px;font:600 .9rem var(--fb);box-shadow:0 4px 14px rgba(0,0,0,.2)}
  .ep-bar button{min-height:38px;padding:0 14px;border-radius:9px;border:1px solid #141B38;background:#fff;color:#141B38;font-weight:700;cursor:pointer}
  .ep-bar button.pri{background:#141B38;color:#fff}
  .ep-bar input{min-height:34px;border-radius:8px;border:1px solid #141B38;padding:0 8px;min-width:220px;font:inherit}
  .ep-bar .msg{margin-left:auto;font-weight:600}
  body.editing-page [contenteditable="true"]{outline:1.5px dashed #C9962E;outline-offset:3px;border-radius:4px;cursor:text}
  body.editing-page [contenteditable="true"]:focus{outline:2px solid #1F3A93;background:rgba(201,150,46,.08)}
  body.editing-page img.ep-img{outline:3px dashed #1F3A93;cursor:pointer}
  .ep-blk{position:relative}
  .ep-tools{position:absolute;top:-14px;right:8px;z-index:50;display:flex;gap:4px;background:#141B38;border-radius:9px;padding:4px;box-shadow:0 4px 12px rgba(0,0,0,.25)}
  .ep-tools button{min-width:34px;height:30px;border-radius:7px;border:0;background:#ffffff1f;color:#fff;font:700 .8rem var(--fb);cursor:pointer;padding:0 8px}
  .ep-tools button:hover{background:#C9962E;color:#141B38}
  .ep-hidden{opacity:.35;outline:3px dashed #B42318;outline-offset:6px}
  .ep-hidden::before{content:"HIDDEN – students don't see this";position:absolute;left:8px;top:-12px;background:#B42318;color:#fff;font:700 .72rem var(--fb);padding:3px 8px;border-radius:6px;z-index:51}
  .ep-dlg{border:1px solid #E9E2D2;border-radius:16px;padding:20px;max-width:min(460px,calc(100vw - 32px));width:100%;box-sizing:border-box}
  .ep-dlg label{display:flex;flex-direction:column;gap:6px;font-weight:600;margin-bottom:12px}
  .ep-dlg input,.ep-dlg select{min-height:42px;border:1px solid #E9E2D2;border-radius:10px;padding:0 10px;font:inherit}
  .ep-pen{display:inline-grid;place-items:center;width:24px;height:24px;margin-left:6px;border-radius:7px;background:#C9962E;color:#141B38;font:800 .8rem var(--fb);cursor:pointer;vertical-align:middle;flex:none}
  .ep-pen:hover{background:#141B38;color:#fff}
  .ep-hidden-l{opacity:.4;outline:2px dashed #B42318;outline-offset:3px}
  .ep-bar select{min-height:34px;border-radius:8px;border:1px solid #141B38;padding:0 8px;font:inherit}
  .ep-dlg.wide{max-width:min(640px,calc(100vw - 32px))}
  .ep-rt{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}.ep-rt button{min-height:34px;padding:0 10px;border:1px solid #E9E2D2;border-radius:8px;background:#fff;font:700 .85rem var(--fb);cursor:pointer}
  .ep-rich{min-height:140px;max-height:45vh;overflow:auto;border:1px solid #E9E2D2;border-radius:10px;padding:10px 12px;font-weight:400;background:#fff;color:#141B38}
  .ep-rich:focus{outline:2px solid #1F3A93}`;

  function start() {
    if (on) return; on = true;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const P0 = ((window.SITE || {}).pages || {})[pg] || {};
    P = { t: { ...(P0.t || {}) }, img: { ...(P0.img || {}) }, href: { ...(P0.href || {}) }, hide: [...(P0.hide || [])], add: JSON.parse(JSON.stringify(P0.add || [])), ren: { ...(P0.ren || {}) }, hideT: [...(P0.hideT || [])] };
    // headings / tabs drawn from data: renames and hides (exam pages: for all exams or only this one)
    const SP = (window.SITE || {}).pages || {}, cl = o => JSON.parse(JSON.stringify(o || {}));
    EX = window.SSCExam ? window.SSCExam.ex : null;
    CFG = EX ? { all: cl(SP.__exam), page: cl(SP["__exam:" + EX.id]) } : { page: P, all: null };
    [CFG.all, CFG.page].forEach(c => { if (c) { c.ren = c.ren || {}; c.hideT = c.hideT || []; } });
    window.SSCDynCfg = CFG; window.SSCEditing = true;
    document.body.classList.add("editing-page");
    const bar = document.createElement("div"); bar.className = "ep-bar";
    bar.innerHTML = `<span>✎ Editing this page</span><button class="pri" type="button" data-a="save">Save</button><button type="button" data-a="cancel">Cancel</button><button type="button" data-a="reset">Undo all edits on this page</button>
      <span id="epLink" hidden>Link: <input id="epHref" placeholder="https://… or page.html"> <button type="button" data-a="link">Apply</button></span>${EX ? `<label style="display:flex;gap:6px;align-items:center">Changes go to <select id="epScope"><option value="all">All exam pages</option><option value="page">Only ${esc(EX.name)}</option></select></label>` : ""}<span class="msg" id="epMsg">Click any text to type. Click ✎ next to a heading or tab to rename or hide it.</span>`;
    document.body.appendChild(bar);
    bar.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b) return; ({ save, cancel, reset, link: applyLink })[b.dataset.a](); });
    // texts (page + menu brand + footer)
    ED.texts.forEach(el => editable(el));
    document.querySelectorAll("[data-shell]").forEach(el => { shellDefaults[el.dataset.shell] = el.innerHTML; editable(el); });
    content.querySelectorAll("[data-ctitle],[data-chtml]").forEach(editable);
    // pictures
    ED.imgs.forEach(img => pickable(img)); content.querySelectorAll("[data-cimg]").forEach(pickable);
    // links do nothing while editing; show the link box instead
    document.addEventListener("click", e => { if (!on) return; const a = e.target.closest("a"); if (a && !e.target.closest(".ep-bar,.ep-tools")) e.preventDefault(); }, true);
    document.addEventListener("focusin", e => { if (e.target.closest && e.target.closest(".ep-bar")) return; const a = e.target.closest && e.target.closest("a[data-ka],a[data-cbtn]"); curLink = a || null; document.getElementById("epLink").hidden = !a; if (a) document.getElementById("epHref").value = a.getAttribute("href") || ""; });
    // sections
    blocks().forEach(tools);
    // ✎ on headings / tabs, ＋ Add tab / sub-tab, ✎ Edit this (extra tabs)
    document.addEventListener("click", e => { if (!on) return;
      const pen = e.target.closest("[data-pen]"), add = e.target.closest("[data-xadd]"), xe = e.target.closest("[data-xedit]");
      if (!pen && !add && !xe) return; e.preventDefault(); e.stopPropagation();
      if (pen) labelDlg(pen.parentElement); else if (add) extraDlg(add.dataset.xadd, null); else extraDlg(null, xe.dataset.xedit);
    }, true);
    redraw();
    window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });
  }
  const blocks = () => [...content.querySelectorAll(":scope > [data-b]")];
  function editable(el) { el.contentEditable = "true"; el.addEventListener("input", () => dirty = true); el.addEventListener("keydown", e => { if (e.key === "Enter" && !/^(P|DIV|LI)$/.test(el.tagName) && !e.shiftKey && !el.hasAttribute("data-chtml")) e.preventDefault(); }); }
  let curLink = null;
  function applyLink() { if (!curLink) return; const v = document.getElementById("epHref").value.trim();
    if (v && !/^(https?:\/\/|[\w./#?=&-]+$)/i.test(v)) return say("That link doesn't look right."); curLink.setAttribute("href", v || "#"); dirty = true; say("Link changed – remember to Save."); }
  function pickable(img) {
    img.classList.add("ep-img"); img.title = "Click to change this picture";
    img.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); choosePic(async url => { img.src = url.data; img.dataset.newsrc = url.path; dirty = true; }); });
  }
  function choosePic(done) {
    const f = document.createElement("input"); f.type = "file"; f.accept = "image/*";
    f.onchange = async () => { const file = f.files[0]; if (!file) return;
      try { say("Uploading picture…");
        const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("That file isn't a picture.")); i.src = URL.createObjectURL(file); });
        const r = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const png = /png|gif|webp|svg/.test(file.type), data = c.toDataURL(png ? "image/png" : "image/jpeg", 0.88);
        const path = `assets/uploads/site-${Date.now().toString(36)}.${png ? "png" : "jpg"}`;
        await write(path, data.split(",")[1], "Admin: website picture");
        done({ data, path }); say("Picture changed – remember to Save.");
      } catch (e) { say("Could not upload: " + e.message); } };
    f.click();
  }
  function tools(b) {
    b.classList.add("ep-blk"); if (b.dataset.hiddenBlock) { b.hidden = false; b.classList.add("ep-hidden"); }
    const t = document.createElement("div"); t.className = "ep-tools"; t.contentEditable = "false";
    const custom = b.dataset.custom;
    t.innerHTML = `<button type="button" data-t="up" title="Move up">↑</button><button type="button" data-t="down" title="Move down">↓</button>
      <button type="button" data-t="hide">${b.classList.contains("ep-hidden") ? "Show" : "Hide"}</button>
      ${custom ? `<button type="button" data-t="edit">Settings</button><button type="button" data-t="del">Delete</button>` : ""}<button type="button" data-t="add">＋ Section below</button>`;
    t.addEventListener("click", e => { const x = e.target.closest("[data-t]"); if (!x) return; e.preventDefault(); e.stopPropagation(); act(b, x.dataset.t, x); });
    b.prepend(t);
  }
  function act(b, a, btn) {
    dirty = true;
    if (a === "up" && b.previousElementSibling && b.previousElementSibling.dataset.b) b.previousElementSibling.before(b);
    if (a === "down" && b.nextElementSibling) b.nextElementSibling.after(b);
    if (a === "hide") { const h = b.classList.toggle("ep-hidden"); btn.textContent = h ? "Show" : "Hide"; }
    if (a === "del") { if (!confirm("Delete this section?")) return; P.add = P.add.filter(c => c.id !== b.dataset.custom); b.remove(); }
    if (a === "add") settings(null, b);
    if (a === "edit") settings(P.add.find(c => c.id === b.dataset.custom), b);
    say("Remember to Save.");
  }
  // new section or its settings
  function settings(c, near) {
    const d = document.createElement("dialog"); d.className = "ep-dlg";
    const isNew = !c; c = c || { id: Math.random().toString(36).slice(2, 9), type: "text", title: "New section", html: "Type your text here.", btn: "", link: "" };
    d.innerHTML = `<h3 style="margin-top:0">${isNew ? "Add a section" : "Section settings"}</h3>
      <label>Type<select id="epType"><option value="text">Text</option><option value="picture">Picture</option><option value="both">Picture + text</option></select></label>
      <label>Heading (leave empty for none)<input id="epTitle" value="${c.title != null ? esc(c.title.replace(/<[^>]+>/g, "")) : ""}"></label>
      <label>Button text (optional)<input id="epBtn" value="${esc(c.btn || "")}" placeholder="e.g. Start test"></label>
      <label>Button link<input id="epBtnLink" value="${esc(c.link || "")}" placeholder="https://… or series.html"></label>
      <p style="margin:0 0 12px;color:#666;font-size:.88rem">After adding, type the text right on the page. For pictures, click the picture box to choose one.</p>
      <div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn btn-out" type="button" data-x="0">Cancel</button><button class="btn btn-pri" type="button" data-x="1">${isNew ? "Add" : "Done"}</button></div>`;
    document.body.appendChild(d); d.querySelector("#epType").value = c.type; d.showModal();
    d.addEventListener("click", e => { const x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "1") {
        const old = !isNew && content.querySelector(`[data-custom="${c.id}"]`);
        if (old) { const h = old.querySelector("[data-chtml]"); if (h) c.html = h.innerHTML; const im = old.querySelector("[data-cimg]"); if (im) c.img = im.dataset.newsrc || im.getAttribute("src"); }
        c.type = d.querySelector("#epType").value; const tt = d.querySelector("#epTitle").value.trim(); c.title = tt ? esc(tt) : null;
        c.btn = d.querySelector("#epBtn").value.trim(); c.link = d.querySelector("#epBtnLink").value.trim();
        if (c.type !== "text" && !c.img) c.img = "assets/logo.png";
        if (isNew) P.add.push(c);
        const el = ED.customBlock(c);
        if (old) old.replaceWith(el); else near.after(el);
        tools(el); el.querySelectorAll("[data-ctitle],[data-chtml]").forEach(editable); el.querySelectorAll("[data-cimg]").forEach(pickable);
        dirty = true; say("Section ready – type on the page, then Save.");
      }
      d.close(); d.remove(); });
  }

  // ---------- headings, tabs and sub-tabs drawn from data ----------
  let EX = null, CFG = null;
  const scopeObj = () => EX && document.getElementById("epScope") && document.getElementById("epScope").value === "all" ? CFG.all : CFG.page;
  const scopes = () => [CFG.page, CFG.all].filter(Boolean);
  function redraw(goTo) { if (window.SSCExam) window.SSCExam.refresh(goTo); ED.dl && ED.dl.apply(); }
  function dlg(html, wide) { const d = document.createElement("dialog"); d.className = "ep-dlg" + (wide ? " wide" : ""); d.innerHTML = html; document.body.appendChild(d); d.showModal(); d.addEventListener("close", () => d.remove()); return d; }
  function labelDlg(el) {
    const o = ED.dl.orig(el); if (!o) return;
    const cur = scopes().map(c => c.ren[o]).find(v => v != null) || o, hidden = scopes().some(c => c.hideT.includes(o));
    const d = dlg(`<h3 style="margin-top:0">Rename or hide</h3><p style="margin:0 0 12px;color:#666">Original: <b>${esc(o)}</b></p>
      <label>New text<input id="dlTxt" value="${esc(cur)}"></label>
      <p style="margin:0 0 14px;color:#666;font-size:.88rem">${EX ? "Goes to the place chosen in the yellow bar (all exam pages or only this exam). " : ""}Hide takes away the heading${/^H[34]$/.test(el.tagName) ? " and the list under it" : el.closest(".sec-head") ? " and its section" : ""} for students – you can show it again any time.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class="btn btn-out" type="button" data-x="cancel">Cancel</button><button class="btn btn-out" type="button" data-x="orig">Original text</button><button class="btn btn-out" type="button" data-x="hide">${hidden ? "Show again" : "Hide this"}</button><button class="btn btn-pri" type="button" data-x="save">Save name</button></div>`);
    d.addEventListener("click", e => { const x = e.target.closest("[data-x]"); if (!x) return; const a = x.dataset.x;
      if (a === "save") { const v = d.querySelector("#dlTxt").value.trim(); scopes().forEach(c => delete c.ren[o]); if (v && v !== o) scopeObj().ren[o] = v; }
      if (a === "orig") scopes().forEach(c => delete c.ren[o]);
      if (a === "hide") { if (hidden) scopes().forEach(c => c.hideT = c.hideT.filter(z => z !== o)); else scopeObj().hideT.push(o); }
      if (a !== "cancel") { dirty = true; redraw(); say("Changed – remember to Save."); }
      d.close(); });
  }
  // extra tabs (where = "__tab") and sub-tabs (where = sec / pyq / notes) – only on exam pages
  // text of an extra tab: headings, paragraphs, lists, bold and links only
  const RK = new Set(["P", "H3", "H4", "UL", "OL", "LI", "B", "STRONG", "I", "EM", "U", "BR", "A", "DIV"]);
  const cleanRich = h => { const doc = new DOMParser().parseFromString("<div>" + String(h || "") + "</div>", "text/html"), root = doc.body.firstChild;
    (function walk(n) { [...n.children].forEach(c => { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|FORM|INPUT|SVG|IMG)$/i.test(c.tagName)) { c.remove(); return; } walk(c);
      if (!RK.has(c.tagName)) { c.replaceWith(...c.childNodes); return; }
      const href = c.getAttribute("href"); [...c.attributes].forEach(a => c.removeAttribute(a.name));
      if (c.tagName === "A" && href && /^(https?:\/\/|[\w./#?=&-]+$)/i.test(href)) { c.setAttribute("href", href); if (/^https?:/i.test(href)) { c.target = "_blank"; c.rel = "noopener"; } }
      if (c.tagName === "DIV") { const p = doc.createElement("p"); p.append(...c.childNodes); c.replaceWith(p); } }); })(root);
    return root.innerHTML.trim(); };
  const findX = id => { for (const c of scopes()) { const t = (c.tabs || []).find(x => x.id === id); if (t) return { c, list: c.tabs, it: t, where: "__tab" };
      for (const [w, l] of Object.entries(c.subs || {})) { const s = l.find(x => x.id === id); if (s) return { c, list: l, it: s, where: w }; } } return null; };
  function extraDlg(where, id) {
    const f = id && findX(id); if (id && !f) return; if (f) where = f.where;
    const it = f ? f.it : { id: Math.random().toString(36).slice(2, 9), label: "", html: "", btn: "", link: "" }, isTab = where === "__tab";
    const d = dlg(`<h3 style="margin-top:0">${f ? "Edit" : "Add"} ${isTab ? "a tab" : "a sub-tab"}</h3>
      <label>Name<input id="xName" value="${esc(it.label)}" placeholder="${isTab ? "e.g. Previous cut-offs" : "e.g. Current affairs"}"></label>
      <label style="margin-bottom:4px">What students see inside</label>
      <div class="ep-rt"><button type="button" data-rt="h3">Heading</button><button type="button" data-rt="h4">Sub-heading</button><button type="button" data-rt="p">Normal text</button><button type="button" data-rt="bold"><b>B</b></button><button type="button" data-rt="ul">• List</button><button type="button" data-rt="link">🔗 Link</button></div>
      <div class="ep-rich" id="xHtml" contenteditable="true">${it.html ? cleanRich(it.html) : "<p>Type here…</p>"}</div>
      <label style="margin-top:12px">Button text (optional)<input id="xBtn" value="${esc(it.btn || "")}" placeholder="e.g. Start test"></label>
      <label>Button link<input id="xLink" value="${esc(it.link || "")}" placeholder="https://… or page.html"></label>
      <label>Show on<select id="xScope"><option value="all">All exam pages</option><option value="page">Only ${esc(EX.name)}</option></select></label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${f ? `<button class="btn btn-out" type="button" data-x="del" style="color:#B42318;margin-right:auto">Delete</button>` : ""}<button class="btn btn-out" type="button" data-x="cancel">Cancel</button><button class="btn btn-pri" type="button" data-x="save">${f ? "Done" : "Add"}</button></div>`, true);
    d.querySelector("#xScope").value = f ? (f.c === CFG.all ? "all" : "page") : (document.getElementById("epScope") || {}).value || "all";
    const rich = d.querySelector("#xHtml");
    d.querySelector(".ep-rt").addEventListener("click", e => { const b = e.target.closest("[data-rt]"); if (!b) return; rich.focus(); const k = b.dataset.rt;
      if (k === "bold") document.execCommand("bold"); else if (k === "ul") document.execCommand("insertUnorderedList");
      else if (k === "link") { const u = prompt("Link (https://… or page.html)"); if (u && /^(https?:\/\/|[\w./#?=&-]+$)/i.test(u.trim())) document.execCommand("createLink", false, u.trim()); }
      else document.execCommand("formatBlock", false, k); });
    d.addEventListener("click", e => { const x = e.target.closest("[data-x]"); if (!x) return; const a = x.dataset.x;
      if (a === "save") { const label = d.querySelector("#xName").value.trim(); if (!label) { d.querySelector("#xName").focus(); return; }
        const html = cleanRich(rich.innerHTML).replace(/^<p>Type here…<\/p>$/, "");
        const n = { id: it.id, label, html, btn: d.querySelector("#xBtn").value.trim(), link: d.querySelector("#xLink").value.trim() };
        const to = d.querySelector("#xScope").value === "all" ? CFG.all : CFG.page;
        if (f) { const i = f.list.indexOf(f.it); f.list.splice(i, 1); }
        if (isTab) (to.tabs = to.tabs || []).push(n); else { to.subs = to.subs || {}; (to.subs[where] = to.subs[where] || []).push(n); }
        dirty = true; d.close(); redraw(isTab ? "x-" + n.id : undefined);
        if (!isTab) { const sb = document.querySelector(`[data-sub="x:${CSS.escape(n.id)}"]`); if (sb) sb.click(); }
        say((f ? "Changed" : "Added") + " – remember to Save."); return; }
      if (a === "del") { if (!confirm("Delete this " + (isTab ? "tab" : "sub-tab") + "?")) return; f.list.splice(f.list.indexOf(f.it), 1); dirty = true; d.close(); redraw(); say("Deleted – remember to Save."); return; }
      d.close(); });
  }

  // ---------- save ----------
  async function save() {
    say("Saving…");
    try {
      const t = {}, img = {}, href = {};
      const own = el => { const c = el.cloneNode(true); c.querySelectorAll(".ep-tools").forEach(x => x.remove()); return clean(c.innerHTML); };
      ED.texts.forEach(el => { const v = own(el); if (v !== clean(ED.pristine[el.dataset.k])) t[el.dataset.k] = v; });
      ED.imgs.forEach(el => { const v = el.dataset.newsrc || P.img[el.dataset.k]; if (v && v !== ED.pristine[el.dataset.k]) img[el.dataset.k] = v; });
      ED.links.forEach(el => { const v = el.getAttribute("href"); if (v !== ED.pristine[el.dataset.ka]) href[el.dataset.ka] = v; });
      const order = blocks().map(b => b.dataset.b), hide = blocks().filter(b => b.classList.contains("ep-hidden")).map(b => b.dataset.b);
      const add = P.add.filter(c => content.querySelector(`[data-custom="${c.id}"]`)).map(c => {
        const el = content.querySelector(`[data-custom="${c.id}"]`), ti = el.querySelector("[data-ctitle]"), h = el.querySelector("[data-chtml]"), im = el.querySelector("[data-cimg]"), bt = el.querySelector("[data-cbtn]");
        return { ...c, title: ti ? clean(ti.innerHTML) : null, html: h ? clean(h.innerHTML) : c.html, img: im ? (im.dataset.newsrc || im.getAttribute("src")) : c.img, link: bt ? bt.getAttribute("href") : c.link };
      });
      const NP = { t, img, href, hide, order, add, ren: P.ren, hideT: P.hideT };
      const tidy = c => { const o = { ...c }; if (!Object.keys(o.ren || {}).length) delete o.ren; if (!(o.hideT || []).length) delete o.hideT; if (!(o.tabs || []).length) delete o.tabs;
        if (o.subs) { Object.keys(o.subs).forEach(k => { if (!o.subs[k].length) delete o.subs[k]; }); if (!Object.keys(o.subs).length) delete o.subs; } return o; };
      const code = await readRaw("data/site.js"); const w = {}; if (code) new Function("window", code)(w);
      const S = w.SITE || {}; S.pages = S.pages || {};
      if (EX) { S.pages.__exam = tidy(CFG.all); S.pages["__exam:" + EX.id] = tidy(CFG.page); } else S.pages[pg] = tidy(NP);
      const sh = S.shell = S.shell || {};
      document.querySelectorAll("[data-shell]").forEach(el => { const k = el.dataset.shell, v = clean(el.innerHTML); if (v !== clean(shellDefaults[k])) sh[k] = k === "brand" ? el.textContent.trim() : v; });
      const text = `// Website texts, pictures, menu and sections changed from the admin page (✎ Edit page and Admin → Website).\n// Saved ${new Date().toISOString().slice(0, 10)}.\nwindow.SITE = ${JSON.stringify(S, null, 1)};\n`;
      await write("data/site.js", b64(new TextEncoder().encode(text)), "Admin: edit page " + pg);
      dirty = false; say("Saved ✓ Live for everyone in about a minute.");
    } catch (e) { say("Could not save: " + e.message); }
  }
  function cancel() { if (dirty && !confirm("Leave without saving your changes?")) return; dirty = false; location.href = location.pathname + location.search.replace(/[?&]edit=1/, ""); }
  async function reset() {
    if (!confirm("Remove ALL edits on this page and go back to the original? (Menu and footer edits stay.)")) return;
    say("Resetting…");
    try { const code = await readRaw("data/site.js"); const w = {}; if (code) new Function("window", code)(w); const S = w.SITE || {}; if (S.pages) { delete S.pages[pg]; if (EX) delete S.pages["__exam:" + EX.id]; }
      await write("data/site.js", b64(new TextEncoder().encode(`// Website edits from the admin page.\nwindow.SITE = ${JSON.stringify(S, null, 1)};\n`)), "Admin: reset page " + pg);
      dirty = false; say("Done. Reloading in a minute shows the original page."); } catch (e) { say("Could not reset: " + e.message); }
  }
  const say = m => { const el = document.getElementById("epMsg"); if (el) el.textContent = m; };
  window.SSCEditor = { start };
})();
