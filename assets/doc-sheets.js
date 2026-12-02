// SSCAspirants_Official – pages ("sheets") of a note, shared by the Docs editor and the student note page.
// A note made of pages looks like:  <!--wm:{...}--><div class="sheet" data-size="a4" data-orient="p">…</div><div class="sheet">…</div>
// The watermark settings sit in the first comment; the watermark itself is drawn on screen (never saved inside the pages).
(function () {
  // page sizes in millimetres (portrait)
  const SIZES = {
    a4: { name: "A4", w: 210, h: 297, print: "A4" },
    a5: { name: "A5", w: 148, h: 210, print: "A5" },
    b5: { name: "B5", w: 176, h: 250, print: "B5" },
    letter: { name: "Letter", w: 215.9, h: 279.4, print: "letter" },
    legal: { name: "Legal", w: 215.9, h: 355.6, print: "legal" },
    tabloid: { name: "Tabloid", w: 279.4, h: 431.8, print: "11in 17in" }
  };
  const MM = 96 / 25.4; // pixels in one millimetre on screen
  const dims = (size, orient) => { const s = SIZES[size] || SIZES.a4; const w = orient === "l" ? s.h : s.w, h = orient === "l" ? s.w : s.h; return { w: Math.round(w * MM), h: Math.round(h * MM), wmm: w, hmm: h }; };

  // CSS for every size × orientation (screen size + its own printed page size)
  function css() {
    let out = "";
    for (const k in SIZES) for (const o of ["p", "l"]) {
      const d = dims(k, o), name = "pg-" + k + "-" + o;
      out += `.sheet[data-size="${k}"][data-orient="${o}"]{--sw:${d.w}px;--sh:${d.h}px;--ar:${d.wmm}/${d.hmm};page:${name}}`;
      out += `@page ${name}{size:${SIZES[k].print === "11in 17in" ? (o === "l" ? "17in 11in" : "11in 17in") : SIZES[k].print + " " + (o === "l" ? "landscape" : "portrait")};margin:0}`;
    }
    return out;
  }
  const style = document.createElement("style"); style.id = "sheet-sizes"; style.textContent = css(); document.head.appendChild(style);

  // ---------- watermark ----------
  const WM_DEFAULT = { on: false, kind: "logo", src: "", text: "", pos: ["c"], layer: "back", op: 0.08, size: 40 };
  const readCfg = html => {
    const m = /<!--wm:([\s\S]*?)-->/.exec(html || "");
    if (!m) return null;
    try { return { ...WM_DEFAULT, ...JSON.parse(m[1]) }; } catch (e) { return null; }
  };
  const cfgComment = c => c && c.on ? `<!--wm:${JSON.stringify(c).replace(/--/g, "")}-->` : "";
  const stripCfg = html => String(html || "").replace(/<!--wm:[\s\S]*?-->/g, "");
  const safeSrc = s => /^(assets\/|https:\/\/|data:image\/)/i.test(String(s || "")) ? s : "assets/logo-mark.png";

  // draws the watermark on every page inside root (editor or student view)
  function decorate(root, cfg) {
    if (!root) return;
    root.querySelectorAll(".sheet > .wmk").forEach(x => x.remove());
    if (!cfg || !cfg.on) return;
    const op = Math.max(0.02, Math.min(0.6, +cfg.op || 0.08)), size = Math.max(8, Math.min(90, +cfg.size || 40));
    root.querySelectorAll(".sheet").forEach(sh => {
      (cfg.pos && cfg.pos.length ? cfg.pos : ["c"]).forEach(p => {
        const el = document.createElement("div");
        el.className = `wmk wm-${p} wm-${cfg.layer === "front" ? "front" : "back"}`;
        el.setAttribute("aria-hidden", "true"); el.setAttribute("contenteditable", "false");
        const w = p === "c" ? size : Math.max(6, size * 0.45);
        el.style.cssText = `--wmw:${w}%;--wmf:${(w * 0.13).toFixed(2)};opacity:${op}`;
        if (cfg.kind === "text") { const t = document.createElement("span"); t.textContent = cfg.text || "SSC Aspirants Official"; el.appendChild(t); el.classList.add("wm-text"); }
        else { const i = document.createElement("img"); i.src = cfg.kind === "img" ? safeSrc(cfg.src) : "assets/logo-mark.png"; i.alt = ""; i.draggable = false; el.appendChild(i); }
        sh.appendChild(el);
      });
    });
  }

  // the page size a PDF page or picture is closest to
  function nearestSize(wpx, hpx) {
    const o = wpx > hpx ? "l" : "p", r = Math.max(wpx, hpx) / Math.min(wpx, hpx);
    let best = "a4", diff = 9;
    for (const k in SIZES) { const s = SIZES[k], d = Math.abs(s.h / s.w - r); if (d < diff) { diff = d; best = k; } }
    return { size: best, orient: o };
  }

  window.SSCSheets = { SIZES, dims, readCfg, cfgComment, stripCfg, decorate, nearestSize, WM_DEFAULT };
})();
