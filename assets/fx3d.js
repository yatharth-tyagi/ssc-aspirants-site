// SSCAspirants_Official – 3D look: moving page backgrounds, 3D Home banner and 13 card actions.
// Settings: data/site.js → SITE.fx3d (Admin → Website → Look → 3D look). site.js loads this file only on
// normal pages – never on test screens, results, practice, quizzes, typing test or the admin pages.
(function () {
  if (window.__fx3d) return; window.__fx3d = 1;
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  if (window.SSC_NO3D && SSC_NO3D.test(page)) return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;

  // ---------- settings ----------
  const DEF = window.SSC_FX3D_DEF = {
    on: true, phone: "light", speed: "normal", tilt: 7,
    pages: { home: true, notes: true, note: true, series: true, exams: true, live: true, courses: true, jobs: true, free: true, other: true },
    fx: { hero: true, books: true, tilt: true, shine: true, float: true, flip: true, press: true, fly: true, burst: true, unfold: true, follow: true, magnet: true, spread: true, turn: true, depth: true, coindrop: true, flipnum: true, bg: true },
    coinImg: "", bookColors: ["#FF9933", "#138808", "#4B46C9"], items: [],
    bg: { strength: "medium", home: ["book", "star", "bulb", "pencil", "cap"], notes: ["glyph", "pencil", "book", "page"], series: ["clock", "bubble", "tick", "qmark", "timer"],
      jobs: ["briefcase", "calendar", "bell", "doc", "tick"], courses: ["play", "cap", "book", "star"], free: ["gift", "bulb", "star", "calc", "trophy"], other: ["book", "star", "pencil", "bulb"] },
    words: { notes: "अ, आ, क, ज्ञ, भारत, A, Aa, §, Art. 21, 1947, π, √x, ∑, %, Δ, x², GDP, RBI", series: "?, +2, −0.5, A, B, C, D, Q.1, 60:00" }
  };
  let U = (window.SITE || {}).fx3d || {};
  if (/[?&]fx3d=preview/.test(location.search)) { try { U = JSON.parse(localStorage.getItem("ssc-fx3d-preview") || "{}"); } catch (e) {} }
  const C = { ...DEF, ...U, pages: { ...DEF.pages, ...(U.pages || {}) }, fx: { ...DEF.fx, ...(U.fx || {}) }, bg: { ...DEF.bg, ...(U.bg || {}) }, words: { ...DEF.words, ...(U.words || {}) } };
  const hex = c => /^#[0-9a-f]{6}$/i.test(c || "");
  const okImg = u => /^(https:\/\/|assets\/)[^"'<>\s]+$/i.test(u || "");
  if (C.on === false) return;

  // which kind of page is this?
  const dp = document.body.dataset.page || "";
  const kind = page === "note" ? "note" : dp === "home" ? "home" : dp === "notes" ? "notes" : dp === "series" ? "series" : /^exam/.test(dp) ? "exams" : dp === "live" ? "live"
    : dp === "courses" ? "courses" : dp === "jobs" ? "jobs" : dp === "free" ? "free" : "other";
  if (C.pages[kind] === false) return;
  const bgSet = { home: "home", notes: "notes", note: "notes", series: "series", exams: "series", live: "series", courses: "courses", jobs: "jobs", free: "free", other: "other" }[kind];

  const phone = matchMedia("(max-width:719px)").matches || !matchMedia("(hover:hover)").matches;
  if (phone && C.phone === "off") return;
  const light = phone && C.phone === "light";
  const fx = { ...C.fx }; if (light) { fx.books = false; fx.bg = false; fx.magnet = false; fx.depth = false; }
  const SPEED = { slow: .6, normal: 1, fast: 1.5 }[C.speed] || 1;
  const TILT = Math.max(0, Math.min(15, +C.tilt || 0));
  ["tilt", "shine", "turn", "bg"].forEach(k => root.classList.toggle("fx-" + k, !!fx[k]));
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const restart = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); el.addEventListener("animationend", () => el.classList.remove(c), { once: true }); };

  // ---------- 11 + background: moving items that fit the page ----------
  function background() {
    if (!fx.bg) return;
    const cv = document.createElement("canvas"); cv.id = "fxBg"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv);
    const cx = cv.getContext("2d"); let W = 0, H = 0, P = [];
    const css = n => getComputedStyle(root).getPropertyValue(n).trim();
    const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
    addEventListener("resize", size); size();
    const D = DRAW(cx, rr, txt);
    const words = s => String(s || "").split(",").map(x => x.trim()).filter(Boolean).slice(0, 40);
    const GL = words(bgSet === "series" ? C.words.series : C.words.notes), QM = words(C.words.series);
    const kinds = (Array.isArray(C.bg[bgSet]) ? C.bg[bgSet] : DEF.bg[bgSet]).filter(k => D[k]);
    if (!kinds.length) return;
    const cols = [css("--pri") || "#4F3BD9", css("--gold") || "#FF7A1A", "#138808", "#FF9933", "#0E6BA8", "#B8456F"];
    const n = Math.round(Math.min(28, Math.max(12, W * H / 42000)) * (kind === "note" ? .6 : 1));
    function rr(x, y, w, h, r) { cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, r); else cx.rect(x, y, w, h); }
    function txt(p, t, s) { cx.fillStyle = p.c; cx.font = `800 ${s}px "Plus Jakarta Sans","Mukta",sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(t, 0, 0); }
    P = Array.from({ length: n }, () => { const z = .35 + Math.random() * .65, k = kinds[Math.floor(Math.random() * kinds.length)];
      return { k, z, x: Math.random() * W, y: Math.random() * H, s: (/glyph|qmark/.test(k) ? 18 : 22 + Math.random() * 16) * (.6 + z * .8), vy: -(.12 + Math.random() * .3) * z * SPEED,
        sw: Math.random() * 6.28, sa: 8 + Math.random() * 18, r: Math.random() * 6.28, vr: (Math.random() - .5) * .006 * SPEED, fl: Math.random() * 6.28, vf: (.004 + Math.random() * .01) * SPEED,
        c: cols[Math.floor(Math.random() * cols.length)], t: (k === "qmark" ? QM : GL)[Math.floor(Math.random() * (k === "qmark" ? QM : GL).length)] || "?", f: Math.random() < .45 }; });
    let mx = 0, my = 0; if (fx.depth) addEventListener("mousemove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    const ST = { light: .18, medium: .28, strong: .4 }[C.bg.strength] || .28, t0 = performance.now();
    const flat = { glyph: 1, qmark: 1, bubble: 1, clock: 1, timer: 1, calendar: 1 };
    let lastF = 0;
    (function frame(now) { requestAnimationFrame(frame); if (document.hidden || now - lastF < 33) return; lastF = now; const t = (now - t0) / 1000 * SPEED;
      cx.clearRect(0, 0, W, H); const dark = root.dataset.read === "dark", base = (dark ? ST + .08 : ST) * (kind === "note" ? .7 : 1), sy = fx.depth ? scrollY : 0;
      for (const p of P) { p.y += p.vy; p.r += p.vr; p.fl += p.vf; if (p.y < -60) { p.y = H + 60; p.x = Math.random() * W; }
        const px = p.x + Math.sin(t * .5 + p.sw) * p.sa + mx * 40 * p.z, py = ((p.y - sy * .25 * p.z) % (H + 120) + H + 120) % (H + 120) - 60 + my * 30 * p.z;
        cx.save(); cx.translate(px, py); cx.rotate(flat[p.k] ? Math.sin(p.r) * .25 : p.r); if (!flat[p.k]) cx.scale(Math.max(.15, Math.abs(Math.cos(p.fl))), 1);
        cx.globalAlpha = base * (.55 + p.z * .6); try { D[p.k](p, t); } catch (e) {} cx.restore(); } })(t0);
  }
  function DRAW(cx, rr, txt) {
    const line = (w, c) => { cx.lineWidth = w; cx.strokeStyle = c; cx.lineCap = "round"; cx.lineJoin = "round"; };
    return {
      book(p) { const s = p.s; rr(-s * .42, -s * .55, s * .84, s * 1.1, s * .08); cx.fillStyle = p.c; cx.fill(); cx.fillStyle = "#fff"; cx.fillRect(s * .36, -s * .5, s * .08, s); cx.fillStyle = "#0003"; cx.fillRect(-s * .42, -s * .55, s * .12, s * 1.1); cx.fillStyle = "#ffffffaa"; cx.fillRect(-s * .18, -s * .3, s * .44, s * .07); cx.fillRect(-s * .18, -s * .15, s * .3, s * .06); },
      page(p) { const s = p.s; rr(-s * .4, -s * .52, s * .8, s * 1.04, s * .06); cx.fillStyle = "#fff"; cx.fill(); line(1.5, p.c); cx.stroke(); cx.fillStyle = p.c; for (let i = 0; i < 4; i++) cx.fillRect(-s * .26, -s * .3 + i * s * .18, s * (i % 2 ? .4 : .52), s * .05); },
      star(p) { const s = p.s * .55; cx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? s * .45 : s; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath(); cx.fillStyle = p.c; cx.fill(); },
      bulb(p) { const s = p.s * .5; cx.beginPath(); cx.arc(0, -s * .2, s * .7, 0, 6.28); cx.fillStyle = p.c; cx.fill(); cx.fillStyle = "#fff8"; cx.beginPath(); cx.arc(-s * .22, -s * .42, s * .18, 0, 6.28); cx.fill(); cx.fillStyle = p.c; cx.fillRect(-s * .32, s * .45, s * .64, s * .35); },
      pencil(p) { const s = p.s; cx.fillStyle = p.c; cx.fillRect(-s * .6, -s * .1, s * .95, s * .2); cx.fillStyle = "#F5C451"; cx.beginPath(); cx.moveTo(s * .35, -s * .1); cx.lineTo(s * .62, 0); cx.lineTo(s * .35, s * .1); cx.fill(); cx.fillStyle = "#FF8FA3"; cx.fillRect(-s * .72, -s * .1, s * .12, s * .2); },
      cap(p) { const s = p.s * .6; cx.fillStyle = p.c; cx.beginPath(); cx.moveTo(-s, 0); cx.lineTo(0, -s * .45); cx.lineTo(s, 0); cx.lineTo(0, s * .45); cx.closePath(); cx.fill(); cx.fillRect(-s * .5, s * .1, s, s * .45); line(2, "#F5C451"); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(s * .8, s * .2); cx.lineTo(s * .8, s * .7); cx.stroke(); },
      glyph(p) { txt(p, p.t, p.s * 1.2); }, qmark(p) { txt(p, p.t, p.s * 1.3); },
      clock(p, t) { const s = p.s * .55; line(2.5, p.c); cx.beginPath(); cx.arc(0, 0, s, 0, 6.28); cx.stroke(); cx.fillStyle = p.c; for (let i = 0; i < 12; i += 3) { const a = i / 12 * 6.28; cx.fillRect(Math.cos(a) * s * .78 - 1.5, Math.sin(a) * s * .78 - 1.5, 3, 3); }
        const a1 = t * .9 + p.sw, a2 = t * .075 + p.sw; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(Math.cos(a1) * s * .72, Math.sin(a1) * s * .72); cx.moveTo(0, 0); cx.lineTo(Math.cos(a2) * s * .45, Math.sin(a2) * s * .45); cx.stroke(); },
      timer(p, t) { const s = p.s * .6; line(3, p.c); cx.beginPath(); cx.arc(0, 0, s, -Math.PI / 2, -Math.PI / 2 + ((t * .25 + p.sw) % 6.28)); cx.stroke(); cx.globalAlpha *= .35; cx.beginPath(); cx.arc(0, 0, s, 0, 6.28); cx.stroke(); },
      bubble(p) { const s = p.s * .38; line(2, p.c); cx.fillStyle = p.c; cx.font = `700 ${s}px "Plus Jakarta Sans",sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle";
        ["A", "B", "C", "D"].forEach((l, i) => { const x = (i - 1.5) * s * 2.4; cx.beginPath(); cx.arc(x, 0, s, 0, 6.28); if (p.f && i === Math.floor(p.sw * 10) % 4) cx.fill(); else { cx.stroke(); cx.fillText(l, x, 1); } }); },
      tick(p) { const s = p.s * .5; line(4, p.c); cx.beginPath(); cx.moveTo(-s * .7, 0); cx.lineTo(-s * .15, s * .55); cx.lineTo(s * .8, -s * .6); cx.stroke(); },
      briefcase(p) { const s = p.s * .5; rr(-s, -s * .55, s * 2, s * 1.35, s * .2); cx.fillStyle = p.c; cx.fill(); line(2.5, p.c); cx.beginPath(); cx.moveTo(-s * .35, -s * .55); cx.lineTo(-s * .35, -s * .85); cx.lineTo(s * .35, -s * .85); cx.lineTo(s * .35, -s * .55); cx.stroke(); cx.fillStyle = "#ffffff99"; cx.fillRect(-s, -s * .05, s * 2, s * .14); },
      calendar(p) { const s = p.s * .5; rr(-s, -s * .8, s * 2, s * 1.7, s * .2); cx.fillStyle = "#fff"; cx.fill(); line(2, p.c); cx.stroke(); cx.fillStyle = p.c; cx.fillRect(-s, -s * .8, s * 2, s * .45); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) cx.fillRect(-s * .7 + c * s * .55, -s * .1 + r * s * .45, s * .3, s * .25); },
      bell(p) { const s = p.s * .5; cx.fillStyle = p.c; cx.beginPath(); cx.moveTo(-s * .8, s * .5); cx.quadraticCurveTo(-s * .7, -s * .9, 0, -s * .9); cx.quadraticCurveTo(s * .7, -s * .9, s * .8, s * .5); cx.closePath(); cx.fill(); cx.beginPath(); cx.arc(0, s * .7, s * .2, 0, 6.28); cx.fill(); },
      doc(p) { const s = p.s * .5; cx.fillStyle = "#fff"; cx.beginPath(); cx.moveTo(-s * .7, -s); cx.lineTo(s * .3, -s); cx.lineTo(s * .7, -s * .6); cx.lineTo(s * .7, s); cx.lineTo(-s * .7, s); cx.closePath(); cx.fill(); line(2, p.c); cx.stroke(); cx.fillStyle = p.c; for (let i = 0; i < 3; i++) cx.fillRect(-s * .45, -s * .3 + i * s * .4, s * .9, s * .12); },
      play(p) { const s = p.s * .5; rr(-s, -s * .7, s * 2, s * 1.4, s * .35); cx.fillStyle = p.c; cx.fill(); cx.fillStyle = "#fff"; cx.beginPath(); cx.moveTo(-s * .25, -s * .38); cx.lineTo(s * .4, 0); cx.lineTo(-s * .25, s * .38); cx.closePath(); cx.fill(); },
      gift(p) { const s = p.s * .5; cx.fillStyle = p.c; cx.fillRect(-s * .8, -s * .3, s * 1.6, s * 1.1); cx.fillRect(-s * .9, -s * .6, s * 1.8, s * .35); cx.fillStyle = "#F5C451"; cx.fillRect(-s * .12, -s * .6, s * .24, s * 1.4); },
      calc(p) { const s = p.s * .5; rr(-s * .7, -s, s * 1.4, s * 2, s * .2); cx.fillStyle = p.c; cx.fill(); cx.fillStyle = "#ffffffcc"; cx.fillRect(-s * .5, -s * .8, s, s * .4); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cx.fillRect(-s * .5 + c * s * .38, -s * .2 + r * s * .38, s * .24, s * .24); },
      trophy(p) { const s = p.s * .5; cx.fillStyle = p.c; cx.beginPath(); cx.moveTo(-s * .6, -s * .8); cx.lineTo(s * .6, -s * .8); cx.quadraticCurveTo(s * .6, s * .2, 0, s * .25); cx.quadraticCurveTo(-s * .6, s * .2, -s * .6, -s * .8); cx.fill(); cx.fillRect(-s * .1, s * .2, s * .2, s * .4); cx.fillRect(-s * .45, s * .6, s * .9, s * .2); line(2, p.c); cx.beginPath(); cx.arc(-s * .6, -s * .45, s * .25, Math.PI / 2, Math.PI * 1.5); cx.stroke(); cx.beginPath(); cx.arc(s * .6, -s * .45, s * .25, -Math.PI / 2, Math.PI / 2); cx.stroke(); },
      rupee(p) { txt(p, "₹", p.s * 1.3); }
    };
  }
  window.SSC_FX3D_KINDS = ["book", "page", "star", "bulb", "pencil", "cap", "glyph", "qmark", "clock", "timer", "bubble", "tick", "briefcase", "calendar", "bell", "doc", "play", "gift", "calc", "trophy", "rupee"];

  // ---------- 1–5, 8: cards and buttons ----------
  const TILT_SEL = ".card,.exam,.quick,.ccard,.lt-card,.sr-card,.jobs-btn,.row,.why .card,.tc,.fr-card";
  function tag() {
    $$(TILT_SEL).forEach(el => {
      if (el.dataset.fxT || el.closest(".hero,.wm-name,#doneBar,.doc,.reader,.fr-rich,.att-dlg,dialog")) return;
      const r = el.getBoundingClientRect(); if (!r.width || r.height > 420 || r.width > 1100) return;
      el.dataset.fxT = 1; el.classList.add("fx-t");
      if (fx.shine && getComputedStyle(el).position === "static") el.style.position = "relative";
      if (fx.shine) { const sh = document.createElement("i"); sh.className = "fx-sh"; sh.setAttribute("aria-hidden", "true"); el.appendChild(sh); }
    });
    if (fx.magnet && fine) $$(".btn-pri,.jgo,.btn-gold").forEach(b => { if (b.dataset.fxM || b.closest(".hero")) return; b.dataset.fxM = 1; b.classList.add("fx-mag"); });
    if (fx.flip) $$("[data-tcard]").forEach(flipReady);
  }
  // tilt follows the mouse
  if (fx.tilt && fine && TILT) {
    let cur = null, raf = 0, ev = null;
    document.addEventListener("pointermove", e => { ev = e; if (!raf) raf = requestAnimationFrame(() => { raf = 0;
      const el = ev.target.closest && ev.target.closest(".fx-t");
      if (cur && cur !== el) { cur.classList.remove("fx-on"); cur.style.removeProperty("--rx"); cur.style.removeProperty("--ry"); }
      cur = el; if (!el) return; const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
      el.classList.add("fx-on"); el.style.setProperty("--rx", (-y * TILT).toFixed(2) + "deg"); el.style.setProperty("--ry", (x * TILT).toFixed(2) + "deg"); }); }, { passive: true });
    document.addEventListener("pointerleave", () => { if (cur) cur.classList.remove("fx-on"); cur = null; });
  }
  // magnet
  let magRaf = 0, magEv = null;
  if (fx.magnet && fine) document.addEventListener("pointermove", e => { magEv = e; if (magRaf) return; magRaf = requestAnimationFrame(() => { magRaf = 0; const e = magEv;
    $$(".fx-mag").forEach(m => { const r = m.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight || Math.abs(e.clientY - r.top) > 300) { if (m.style.transform) m.style.transform = ""; return; } const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy);
      if (d > 130) { if (m.style.transform) m.style.transform = ""; return; } const k = 1 - d / 130;
      m.style.transform = `translate(${(dx * .22 * k).toFixed(1)}px,${(dy * .28 * k).toFixed(1)}px) perspective(300px) rotateY(${(dx * .1 * k).toFixed(1)}deg) rotateX(${(-dy * .14 * k).toFixed(1)}deg)`; }); }); }, { passive: true });

  // 5 burst
  function burst(x, y) { const K = ["s", "c", "k", "o"]; for (let i = 0; i < 14; i++) { const p = document.createElement("i"), a = i / 14 * Math.PI * 2 + Math.random() * .4, d = 70 + Math.random() * 70;
    p.className = "fx-pt " + K[i % 4]; p.style.left = x + "px"; p.style.top = y + "px"; p.style.setProperty("--dx", Math.cos(a) * d * 1.3 + "px"); p.style.setProperty("--dy", Math.sin(a) * d - 30 + "px"); p.style.setProperty("--r", (Math.random() * 540 - 270) + "deg");
    document.body.appendChild(p); setTimeout(() => p.remove(), 1100); } }
  // 4 fly out: the clicked card grows to the whole screen, then the next page opens
  function fly(src) { const r = src.getBoundingClientRect(), c = document.createElement("div"); c.className = "fx-fly";
    Object.assign(c.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }); document.body.appendChild(c);
    requestAnimationFrame(() => Object.assign(c.style, { left: "0px", top: "0px", width: innerWidth + "px", height: innerHeight + "px", borderRadius: "0px", opacity: ".0", transform: "perspective(800px) translateZ(120px)" }));
    setTimeout(() => c.remove(), 900); }
  const internal = a => a && a.href && !a.target && !a.hasAttribute("download") && a.origin === location.origin && !/^(mailto|tel|javascript):/i.test(a.getAttribute("href") || "")
    && !(a.pathname === location.pathname && a.hash) && !/\/(test|solutions)(\.html)?$/.test(a.pathname);
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const t = e.target;
    // 2 flip: a tap on a test card (not on its buttons or links)
    const fc = fx.flip && t.closest("[data-tcard].fx-flipok");
    if (fc && (!t.closest("a,button,input,select,label") || t.closest(".fx-flip-hint"))) { e.preventDefault(); flip(fc); return; }
    const a = t.closest("a"), btn = t.closest(".btn-pri,.btn-gold,.ig .btn,.jgo");
    // 5 burst on main buttons (Start test, Read notes, Follow…)
    if (fx.burst && btn) { burst(e.clientX, e.clientY); return; }
    // 1 float: exam tiles lift and float, then open
    const ex = fx.float && t.closest(".exam,.quick,.ex-tile");
    if (ex) { restart(ex, "fx-float"); return; }
    // 3 press and pop
    const pr = fx.press && t.closest(".side-link,.news a,.news .item,.chip,.why .card,.notice-bar a");
    if (pr) restart(pr, "fx-press");
    // 4 fly out on cards and menu links that open another page
    if (fx.fly && a && internal(a)) { const src = a.closest(".card,.ccard,.lt-card,.sr-card,.jobs-btn") || (a.classList.contains("side-link") ? a : null);
      if (src) fly(src); }
  });

  // 2 flip: back of a test card = its pattern
  function flipReady(card) {
    if (card.dataset.fxF) return; const id = card.dataset.tcard, T = window.TESTS && TESTS[id]; if (!T) return;
    card.dataset.fxF = 1; card.classList.add("fx-flipok"); if (getComputedStyle(card).position === "static") card.style.position = "relative";
    const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const qs = Array.isArray(T.questions) ? T.questions : [], secs = (T.sections || []).map(s => ({ n: s.name, m: s.minutes, q: qs.filter(q => q && q.section === s.name).length }));
    const total = qs.length || +T.count || 0;
    const back = document.createElement("div"); back.className = "fx-back";
    back.innerHTML = `<b class="t">${E(T.title)}</b><div class="meta">${total ? `<span>${total} questions</span>` : ""}${T.minutes ? `<span>${E(T.minutes)} min</span>` : ""}${T.plus != null ? `<span>+${E(T.plus)} / −${E(T.minus || 0)}</span>` : ""}</div>`
      + (secs.length ? `<ul>${secs.map(s => `<li>${E(s.n)}${s.q ? ` – ${s.q} questions` : ""}${s.m ? `, ${E(s.m)} min` : ""}</li>`).join("")}</ul>` : T.type ? `<ul><li>${E(T.type)}</li></ul>` : "");
    const go = card.querySelector("a.btn-pri,a.btn"); if (go) { const g = go.cloneNode(true); g.style.alignSelf = "flex-start"; g.style.marginTop = "auto"; back.appendChild(g); }
    const h = document.createElement("button"); h.type = "button"; h.className = "fx-flip-hint"; h.setAttribute("aria-label", "Turn the card to see the pattern"); h.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/></svg>';
    card.append(back, h);
  }
  function flip(card) { if (card.classList.contains("fx-flipping")) return; card.classList.add("fx-flipping");
    setTimeout(() => { card.classList.remove("fx-flipping"); card.classList.toggle("fx-showback"); restart(card, "fx-flipin"); }, 260); }

  // ---------- 9 stack and spread · 10 page turn (when they scroll into view) ----------
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; const el = en.target; io.unobserve(el);
    if (el.classList.contains("fx-pt0")) { el.classList.add("fx-pt1"); el.classList.remove("fx-pt0"); return; }
    const ks = [...el.children].filter(k => k.offsetParent); if (ks.length < 2 || ks.length > 24) return;
    const cr = el.getBoundingClientRect(), cx = cr.left + cr.width / 2, cy = cr.top + Math.min(cr.height, 240) / 2;
    ks.forEach((k, i) => { const r = k.getBoundingClientRect(); k.style.transition = "none"; k.style.transform = `translate(${cx - (r.left + r.width / 2) + i * 3}px,${cy - (r.top + r.height / 2) - i * 4}px) rotate(${(i - ks.length / 2) * 4}deg) rotateX(28deg)`; k.style.zIndex = ks.length - i; });
    void el.offsetWidth;
    ks.forEach((k, i) => { k.style.transition = `transform ${.9 / SPEED}s cubic-bezier(.3,1.25,.5,1) ${150 + i * 60}ms`; k.style.transform = ""; setTimeout(() => { k.style.transition = ""; k.style.zIndex = ""; }, 1400 + i * 60); });
  }), { threshold: 0, rootMargin: "0px 0px -8% 0px" }) : null;
  function watch() {
    if (!io) return;
    if (fx.turn) $$("main .sec-head").forEach(h => { if (h.dataset.fxP) return; h.dataset.fxP = 1; if (h.getBoundingClientRect().top < innerHeight * .9) return; h.classList.add("fx-pt0"); io.observe(h); });
    if (fx.spread) $$("main .grid,main .live,main .lt-grid").forEach(g => { if (g.dataset.fxS || !g.children.length) return; g.dataset.fxS = 1; if (g.getBoundingClientRect().top < innerHeight * .85) return; io.observe(g); });
  }

  // ---------- 6 unfold: notes subjects open like a book ----------
  function unfold() {
    const ch = $("#chaps"); if (!fx.unfold || !ch) return; ch.classList.add("fx-bookhost");
    let last = "";
    const play = () => { const h = ch.querySelector("h2"); if (!h) return; const name = h.textContent.trim(); if (name === last) return; last = name;
      const sid = (location.hash || "#polity").slice(1), col = window.SSCIcons ? SSCIcons.subjectColor(sid) : "#4F3BD9";
      const s = (window.SUBJECTS || []).find(x => x.id === sid) || {};
      const old = ch.querySelector(".fx-cover"); if (old) old.remove();
      const cv = document.createElement("div"); cv.className = "fx-cover"; cv.setAttribute("aria-hidden", "true");
      cv.style.background = `linear-gradient(135deg,${col},color-mix(in srgb,${col} 60%,#FF8A3D))`; cv.style.height = Math.min(ch.scrollHeight, 380) + "px";
      cv.innerHTML = `<b></b><small></small>`; cv.querySelector("b").textContent = name; cv.querySelector("small").textContent = s.hi || "";
      ch.prepend(cv); requestAnimationFrame(() => requestAnimationFrame(() => cv.classList.add("open"))); setTimeout(() => cv.remove(), 1400 / SPEED); };
    new MutationObserver(play).observe(ch, { childList: true }); play();
  }

  // ---------- 12 coin drop · 13 flip numbers ----------
  function coinDrop(el, done) { if (!fx.coindrop || !el) { done && done(); return; } const r = el.getBoundingClientRect(), c = document.createElement("i"); c.className = "fx-coin";
    c.style.left = r.left + r.width / 2 + "px"; c.style.top = r.top + r.height / 2 + "px"; document.body.appendChild(c);
    c.animate([{ transform: "translateY(-220px) rotateY(0) scale(1.2)", opacity: 1 }, { transform: "translateY(0) rotateY(900deg) scale(1)", opacity: 1, offset: .8 }, { transform: "translateY(0) rotateY(1080deg) scale(.2)", opacity: 0 }],
      { duration: 1000 / SPEED, easing: "cubic-bezier(.5,0,.6,1.3)" }).onfinish = () => { c.remove(); done && done(); }; }
  function numbers() {
    if (!fx.flipnum && !fx.coindrop) return;
    const watchNum = (el, onUp) => { if (!el || el.dataset.fxN) return; el.dataset.fxN = 1; let prev = el.textContent;
      new MutationObserver(() => { const now = el.textContent; if (now === prev) return; const up = parseInt(now) > parseInt(prev); prev = now; if (fx.flipnum) restart(el, "fx-num"); if (up && onUp) onUp(); }).observe(el, { childList: true, characterData: true, subtree: true }); };
    // Home: notes progress ring – a coin drops in when it goes up since the last visit
    const ringV = $("#dRingV");
    if (ringV) { watchNum(ringV, () => { try { const v = parseInt(ringV.textContent) || 0, was = +localStorage.getItem("ssc-fx-ring") || 0; if (v > was) coinDrop($("#dRing")); localStorage.setItem("ssc-fx-ring", v); } catch (e) {} }); watchNum($("#dProgM")); }
    // chapter page: "Mark as complete" → a coin drops into the button
    if (fx.coindrop) document.addEventListener("click", e => { const d = e.target.closest && e.target.closest("#doneBtn"); if (d && d.classList.contains("btn-pri")) coinDrop(d); }, true);
    $$(".ex-count,.pbar2+*,.chapters .sec-head p b").forEach(n => watchNum(n));
  }

  // ---------- 7 Home banner: the logo as a 3D gold coin with books (Three.js), following the hand ----------
  function hero() {
    const box = $(".hero .hero-logo"); if (!box || !fx.hero) return;
    const img = box.querySelector("img"), src = okImg(C.coinImg) ? C.coinImg : (img ? img.getAttribute("src") : "assets/logo.png");
    const fallback = () => { if (img) { img.src = src; img.classList.add("fx-spin"); } };
    const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"; s.async = true;
    s.onerror = fallback; s.onload = () => { try { scene3d(box, img, src); } catch (e) { fallback(); } };
    const go = () => (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => document.head.appendChild(s), { timeout: 2500 });
    if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
  }
  function scene3d(box, img, src) {
    const T = window.THREE; let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { throw e; }
    const holder = document.createElement("div"); holder.className = "fx-scene"; holder.setAttribute("aria-hidden", "true");
    if (img) { img.style.position = "absolute"; img.style.width = "1px"; img.style.height = "1px"; img.style.opacity = "0"; img.style.pointerEvents = "none"; }
    box.appendChild(holder); R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); holder.appendChild(R.domElement);
    const S = new T.Scene(), Cm = new T.PerspectiveCamera(35, 1, .1, 100); Cm.position.set(0, 0, 9.5);
    S.add(new T.HemisphereLight(0xffffff, 0x6b4cf6, .65)); const dl = new T.DirectionalLight(0xffffff, 1.1); dl.position.set(3, 4, 6); S.add(dl); const pl = new T.PointLight(0xffb15c, 1.2, 20); pl.position.set(-4, -2, 3); S.add(pl);
    const G = new T.Group(); S.add(G);
    const tex = new T.TextureLoader().load(src); tex.anisotropy = 4;
    const gold = new T.MeshStandardMaterial({ color: 0xf5c451, metalness: .85, roughness: .28 }), face = new T.MeshStandardMaterial({ map: tex, metalness: .1, roughness: .55 });
    const coin = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, .28, 72, 1), [gold, face, face]); coin.rotation.x = Math.PI / 2;
    const coinG = new T.Group(); coinG.add(coin, new T.Mesh(new T.TorusGeometry(1.76, .1, 16, 90), gold)); G.add(coinG);
    const ring = new T.Mesh(new T.TorusGeometry(2.75, .025, 8, 140), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); ring.rotation.x = 1.25; G.add(ring);
    const dots = [0xff9933, 0x5be3a8].map(c => { const m = new T.Mesh(new T.SphereGeometry(.12, 20, 20), new T.MeshBasicMaterial({ color: c })); G.add(m); return m; });
    const pageMat = new T.MeshStandardMaterial({ color: 0xfdfaf2, roughness: .9 });
    const col = (c, d) => new T.Color(hex(c) ? c : d);
    // text on a little canvas, for the owner's own floating items
    const label = (text, bgc, w = 256, h = 256) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.fillStyle = bgc; x.fillRect(0, 0, w, h);
      x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; let fs = 64; const t = String(text || "").slice(0, 24);
      do { x.font = `800 ${fs}px "Plus Jakarta Sans","Mukta",sans-serif`; fs -= 4; } while (x.measureText(t).width > w * .86 && fs > 18); x.fillText(t, w / 2, h / 2); const tx = new T.CanvasTexture(c); return tx; };
    const floaters = [];
    if (fx.books) {
      const BC = (Array.isArray(C.bookColors) ? C.bookColors : DEF.bookColors).concat(DEF.bookColors).slice(0, 3);
      [[-2.55, .9, .6], [2.5, -.2, .3], [-.6, -2.2, 1.1]].forEach(([x, y, z], i) => { const cm = new T.MeshStandardMaterial({ color: col(BC[i], DEF.bookColors[i]), roughness: .5, metalness: .05 });
        const b = new T.Mesh(new T.BoxGeometry(.85, 1.15, .26), [pageMat, cm, pageMat, pageMat, cm, cm]); b.position.set(x, y, z); b.userData = { x, y, z, p: i * 2.1 }; G.add(b); floaters.push(b); });
    }
    // the owner's own floating items (Admin → 3D look → Your floating items)
    const SPOTS = [[2.7, 1.7, .5], [-2.8, -1.4, .4], [1.4, -2.4, .9], [-1.6, 2.4, .7], [2.9, -1.9, .2], [-3, .1, .9]];
    (Array.isArray(C.items) ? C.items : []).slice(0, 6).forEach((it, i) => { if (!it) return; const c = hex(it.color) ? it.color : "#4F3BD9", [x, y, z] = SPOTS[i]; let m;
      const pic = okImg(it.img) ? new T.TextureLoader().load(it.img) : null, lbl = it.text ? label(it.text, c) : null;
      const front = new T.MeshStandardMaterial({ map: pic || lbl, color: pic || lbl ? 0xffffff : col(c), roughness: .5 }), side = new T.MeshStandardMaterial({ color: col(c), roughness: .5 });
      if (it.type === "cube") m = new T.Mesh(new T.BoxGeometry(.9, .9, .9), [side, side, side, side, front, front]);
      else if (it.type === "coin") { m = new T.Mesh(new T.CylinderGeometry(.6, .6, .14, 48), [gold, front, front]); m.rotation.x = Math.PI / 2; const g = new T.Group(); g.add(m); m = g; }
      else if (it.type === "badge") m = new T.Mesh(new T.BoxGeometry(1.5, .7, .08), [side, side, side, side, front, front]);
      else m = new T.Mesh(new T.BoxGeometry(.85, 1.15, .26), [pageMat, side, pageMat, pageMat, front, side]);
      m.position.set(x, y, z); m.userData = { x, y, z, p: 1 + i * 1.7 }; G.add(m); floaters.push(m); });
    const sparks = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: 180 }, () => (Math.random() - .5) * 9), 3)), new T.PointsMaterial({ color: 0xffffff, size: .05, transparent: true, opacity: .8 }));
    G.add(sparks);
    let tx = 0, ty = 0, vis = true, spin = 0; const t0 = performance.now(), heroEl = box.closest(".hero") || box;
    if (fx.follow) { const mv = (x, y) => { const r = heroEl.getBoundingClientRect(); tx = ((x - r.left) / r.width - .5) * 2; ty = ((y - r.top) / r.height - .5) * 2; };
      heroEl.addEventListener("pointermove", e => mv(e.clientX, e.clientY)); heroEl.addEventListener("pointerleave", () => { tx = 0; ty = 0; });
      heroEl.addEventListener("touchmove", e => { const t = e.touches[0]; if (t) mv(t.clientX, t.clientY); }, { passive: true }); }
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(holder);
    const size = () => { const w = holder.clientWidth, h = holder.clientHeight; if (!w || !h) return; R.setSize(w, h, false); Cm.aspect = w / h; Cm.fov = w < 360 ? 44 : 37; Cm.updateProjectionMatrix(); };
    ("ResizeObserver" in window ? new ResizeObserver(size).observe(holder) : addEventListener("resize", size)); size();
    (function loop(now) { requestAnimationFrame(loop); if (!vis || document.hidden) return; const t = (now - t0) / 1000 * SPEED;
      spin += .012 * SPEED; coinG.rotation.y = spin;
      G.rotation.y += ((tx * .6) - G.rotation.y) * .06; G.rotation.x += ((ty * .35) - G.rotation.x) * .06; G.position.y = Math.sin(t * 1.1) * .12;
      dots.forEach((d, i) => { const a = t * .7 + i * Math.PI; d.position.set(Math.cos(a) * 2.75, Math.sin(a) * 2.75 * Math.cos(1.25), Math.sin(a) * 2.75 * Math.sin(1.25)); });
      floaters.forEach(b => { const u = b.userData; b.position.y = u.y + Math.sin(t * 1.3 + u.p) * .22; b.rotation.y = Math.sin(t * .8 + u.p) * .7 + .3; b.rotation.x = Math.cos(t * .9 + u.p) * .25; });
      sparks.rotation.y = t * .05; R.render(S, Cm); })(t0);
  }

  // ---------- start ----------
  const run = () => { tag(); watch(); };
  background(); hero(); unfold(); numbers(); run();
  // pages draw their cards with scripts – pick up new ones as they appear
  let pend = 0; new MutationObserver(() => { if (pend) return; pend = setTimeout(() => { pend = 0; (window.requestIdleCallback || setTimeout)(run); }, 700); }).observe(document.querySelector("main") || document.body, { childList: true, subtree: true });
  addEventListener("load", run);
})();
