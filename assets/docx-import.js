// SSCAspirants_Official – Word (.docx) reader for the notes editor.
// Keeps the Word design: colours, shaded boxes, borders, fonts, sizes, alignment, spacing,
// tables (cell colours, merged cells, widths), lists, links, pictures, header and footer.
// Use: const { html } = await SSCDocx.toHtml(arrayBuffer)
(function () {
  const ZIP = "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";
  const loadZip = () => window.JSZip ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = ZIP; s.onload = ok; s.onerror = () => no(new Error("Could not load the Word reader")); document.head.appendChild(s); });
  const kids = (el, n) => el ? [...el.children].filter(c => c.localName === n) : [];
  const kid = (el, n) => el ? [...el.children].find(c => c.localName === n) || null : null;
  const at = (el, n) => el ? (el.getAttribute("w:" + n) ?? el.getAttribute(n)) : null;
  const val = (el, n) => at(kid(el, n), "val");
  const on = (el, n) => { const k = kid(el, n); if (!k) return undefined; const v = at(k, "val"); return !(v === "0" || v === "false" || v === "none"); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pt = tw => Math.round(tw / 20 * 10) / 10 + "pt";            // twips → pt
  const col = c => c && c !== "auto" && /^[0-9a-f]{6}$/i.test(c) ? "#" + c : null;
  const HL = { yellow: "#ffff00", green: "#00ff00", cyan: "#00ffff", magenta: "#ff00ff", blue: "#0000ff", red: "#ff0000", darkBlue: "#000080", darkCyan: "#008080", darkGreen: "#008000", darkMagenta: "#800080", darkRed: "#800000", darkYellow: "#808000", darkGray: "#808080", lightGray: "#c0c0c0", black: "#000000", white: "#ffffff" };
  const xml = async (zip, p) => { const f = zip.file(p); return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null; };

  // "left ⇥ right": cut the line at the tab without breaking its formatting
  const splitAtTab = h => { const d = document.createElement("div"); d.innerHTML = h; const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const i = n.data.indexOf("\u0001"); if (i < 0) continue; const r = document.createRange(); r.setStart(d, 0); r.setEnd(n, i); const left = r.extractContents();
      const w2 = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); let m; while ((m = w2.nextNode())) { if (m.data[0] === "\u0001") { m.data = m.data.slice(1); break; } }
      const a = document.createElement("span"), b = document.createElement("span"); a.appendChild(left); while (d.firstChild) b.appendChild(d.firstChild); return a.outerHTML + b.outerHTML; }
    return h; };
  async function toHtml(buf) {
    await loadZip();
    const zip = await JSZip.loadAsync(buf);
    const docX = await xml(zip, "word/document.xml"); if (!docX) throw new Error("This is not a Word (.docx) file");
    const stylesX = await xml(zip, "word/styles.xml"), numX = await xml(zip, "word/numbering.xml"), themeX = await xml(zip, "word/theme/theme1.xml");
    // theme fonts (Word's "Body"/"Headings" fonts)
    const TF = {}; if (themeX) { const g = (n) => { const e = themeX.getElementsByTagName("a:" + n)[0]; const l = e && e.getElementsByTagName("a:latin")[0]; return l ? l.getAttribute("typeface") : ""; }; TF.major = g("majorFont"); TF.minor = g("minorFont"); }
    // relationships of a part (pictures, links)
    const rels = async part => { const p = part.replace(/([^/]+)$/, "_rels/$1.rels"), x = await xml(zip, p), m = {}; if (x) [...x.getElementsByTagName("Relationship")].forEach(r => m[r.getAttribute("Id")] = { t: r.getAttribute("Target"), ext: r.getAttribute("TargetMode") === "External" }); return m; };
    const imgCache = {};
    const imgData = async target => { const p = target.startsWith("/") ? target.slice(1) : "word/" + target.replace(/^\.\//, ""); if (imgCache[p]) return imgCache[p]; const f = zip.file(p); if (!f) return "";
      const ext = (p.split(".").pop() || "png").toLowerCase(), mt = { jpg: "jpeg", jpeg: "jpeg", png: "png", gif: "gif", bmp: "bmp", webp: "webp", svg: "svg+xml" }[ext]; if (!mt) return "";
      return imgCache[p] = `data:image/${mt};base64,` + await f.async("base64"); };

    // ---- styles (with basedOn) ----
    const ST = {}; let defR = null, defP = null;
    if (stylesX) {
      const dd = stylesX.getElementsByTagName("w:docDefaults")[0];
      if (dd) { const r = dd.getElementsByTagName("w:rPr")[0], p = dd.getElementsByTagName("w:pPr")[0]; defR = r || null; defP = p || null; }
      [...stylesX.getElementsByTagName("w:style")].forEach(s => ST[at(s, "styleId")] = { type: at(s, "type"), base: val(s, "basedOn"), pPr: kid(s, "pPr"), rPr: kid(s, "rPr"), tblPr: kid(s, "tblPr"), tcPr: kid(s, "tcPr"), name: (val(s, "name") || "").toLowerCase(), def: at(s, "default") === "1" });
    }
    const chain = id => { const out = []; let k = 0; while (id && ST[id] && k++ < 20) { out.unshift(ST[id]); id = ST[id].base; } return out; };
    const defParaStyle = Object.keys(ST).find(k => ST[k].type === "paragraph" && ST[k].def);
    const defTblStyle = Object.keys(ST).find(k => ST[k].type === "table" && ST[k].def);

    // ---- run properties → css object ----
    function runCss(rPr, o) {
      if (!rPr) return o;
      const b = on(rPr, "b"); if (b !== undefined) o["font-weight"] = b ? "700" : "400";
      const i = on(rPr, "i"); if (i !== undefined) o["font-style"] = i ? "italic" : "normal";
      const u = kid(rPr, "u"); if (u) o._u = at(u, "val") !== "none";
      const s = on(rPr, "strike") || on(rPr, "dstrike"); if (s !== undefined) o._s = s;
      const c = kid(rPr, "color"); if (c && col(at(c, "val"))) o.color = col(at(c, "val"));
      const sz = val(rPr, "sz"); if (sz) o["font-size"] = (+sz / 2) + "pt";
      const f = kid(rPr, "rFonts"); if (f) { const nm = at(f, "ascii") || at(f, "hAnsi") || at(f, "cs") || (at(f, "asciiTheme") ? (/major/.test(at(f, "asciiTheme")) ? TF.major : TF.minor) : ""); if (nm) o["font-family"] = `'${nm.replace(/'/g, "")}'`; }
      const hl = val(rPr, "highlight"); if (hl && HL[hl]) o["background-color"] = HL[hl];
      const sh = kid(rPr, "shd"); if (sh && col(at(sh, "fill"))) o["background-color"] = col(at(sh, "fill"));
      const va = val(rPr, "vertAlign"); if (va === "superscript") o._sup = 1; else if (va === "subscript") o._sub = 1;
      if (on(rPr, "caps")) o["text-transform"] = "uppercase"; if (on(rPr, "smallCaps")) o["font-variant"] = "small-caps";
      const sp = val(rPr, "spacing"); if (sp && +sp) o["letter-spacing"] = pt(+sp);
      if (on(rPr, "vanish")) o._hide = 1;
      return o;
    }
    const border = b => { if (!b) return null; const v = at(b, "val"); if (!v || v === "nil" || v === "none") return "none"; const w = Math.max(0.5, (+at(b, "sz") || 4) / 8);
      return `${w}pt ${/dash/i.test(v) ? "dashed" : /dot/i.test(v) ? "dotted" : v === "double" ? "double" : "solid"} ${col(at(b, "color")) || "#000"}`; };
    function paraCss(pPr, o) {
      if (!pPr) return o;
      const jc = val(pPr, "jc"); if (jc) o["text-align"] = { both: "justify", distribute: "justify", center: "center", right: "right", end: "right", left: "left", start: "left" }[jc] || "left";
      const sp = kid(pPr, "spacing"); if (sp) { if (at(sp, "before") != null) o["margin-top"] = pt(+at(sp, "before")); if (at(sp, "after") != null) o["margin-bottom"] = pt(+at(sp, "after"));
        const ln = at(sp, "line"), rule = at(sp, "lineRule"); if (ln) o["line-height"] = (!rule || rule === "auto") ? String(Math.round(+ln / 240 * 100) / 100) : pt(+ln); }
      const ind = kid(pPr, "ind"); if (ind) { const l = at(ind, "left") ?? at(ind, "start"), r = at(ind, "right") ?? at(ind, "end"), fl = at(ind, "firstLine"), hg = at(ind, "hanging");
        if (l != null) o["padding-left"] = pt(+l); if (r != null) o["padding-right"] = pt(+r); if (fl != null) o["text-indent"] = pt(+fl); if (hg != null) o["text-indent"] = "-" + pt(+hg); }
      const sh = kid(pPr, "shd"); if (sh && col(at(sh, "fill"))) o["background-color"] = col(at(sh, "fill"));
      const bd = kid(pPr, "pBdr"); if (bd) ["top", "bottom", "left", "right"].forEach(s => { const x = border(kid(bd, s)); if (x) { o["border-" + s] = x; const space = +at(kid(bd, s), "space") || 0; if (x !== "none") o["padding-" + s] = o["padding-" + s] && s !== "top" && s !== "bottom" ? o["padding-" + s] : (space + 2) + "pt"; } });
      if (on(pPr, "pageBreakBefore")) o._pb = 1;
      return o;
    }
    const css = o => Object.entries(o).filter(([k, v]) => k[0] !== "_" && v != null && v !== "").map(([k, v]) => `${k}:${v}`).join(";");

    // ---- numbering (lists) ----
    const NUM = {};
    if (numX) {
      const abs = {}; [...numX.getElementsByTagName("w:abstractNum")].forEach(a => { abs[at(a, "abstractNumId")] = {}; kids(a, "lvl").forEach(l => abs[at(a, "abstractNumId")][at(l, "ilvl")] = { fmt: val(l, "numFmt") || "decimal", text: val(l, "lvlText") || "", start: +(val(l, "start") || 1), pPr: kid(l, "pPr") }); });
      [...numX.getElementsByTagName("w:num")].forEach(n => NUM[at(n, "numId")] = abs[val(n, "abstractNumId")] || {});
    }
    const listType = fmt => ({ decimal: "1", decimalZero: "1", lowerLetter: "a", upperLetter: "A", lowerRoman: "i", upperRoman: "I" }[fmt]);

    // ---- one part (body, header, footer) → html ----
    async function part(root, R) {
      const out = []; let list = []; // open lists: [{numId, ilvl, tag}]
      const closeTo = lv => { while (list.length > lv) { out.push(`</${list.pop().tag}>`); } };
      async function runs(p, base) {
        let h = "";
        for (const n of [...p.children]) {
          const ln = n.localName;
          if (ln === "r") h += await run(n, base);
          else if (ln === "hyperlink") { const rid = n.getAttribute("r:id"), href = rid && R[rid] ? R[rid].t : at(n, "anchor") ? "#" + at(n, "anchor") : ""; const inner = await runs(n, base); h += href && /^(https?:|mailto:|#)/i.test(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener">${inner}</a>` : inner; }
          else if (ln === "smartTag" || ln === "ins" || ln === "sdt" || ln === "fldSimple" || ln === "customXml") { const c = ln === "sdt" ? kid(n, "sdtContent") : n; if (ln === "fldSimple" && /PAGE|NUMPAGES/.test(at(n, "instr") || "")) continue; h += await runs(c || n, base); }
        }
        return h;
      }
      let inField = 0, skipField = false;
      async function run(r, base) {
        const rPr = kid(r, "rPr"), o = { ...base }; chain(val(rPr, "rStyle")).forEach(s => runCss(s.rPr, o)); runCss(rPr, o);
        let t = "";
        for (const c of [...r.children]) {
          const ln = c.localName;
          if (ln === "fldChar") { const ty = at(c, "fldCharType"); if (ty === "begin") { inField++; skipField = false; } else if (ty === "separate") {} else if (ty === "end") { inField = Math.max(0, inField - 1); skipField = false; } continue; }
          if (ln === "instrText") { if (/\b(PAGE|NUMPAGES|SECTIONPAGES)\b/.test(c.textContent)) skipField = true; continue; }
          if (skipField) continue;
          if (ln === "t") t += esc(c.textContent).replace(/\t/g, "\u0001");
          else if (ln === "tab" || ln === "ptab") t += "\u0001";
          else if (ln === "br") t += at(c, "type") === "page" ? "" : "<br>";
          else if (ln === "noBreakHyphen") t += "‑";
          else if (ln === "sym") { const ch = at(c, "char"); if (ch) t += "&#x" + ch.replace(/^F0/i, "") + ";"; }
          else if (ln === "drawing" || ln === "pict" || ln === "object") t += await pic(c, R);
        }
        if (!t || o._hide) return "";
        const own = {}; for (const k in o) if (o[k] !== base[k]) own[k] = o[k];
        const deco = [o._u ? "underline" : "", o._s ? "line-through" : ""].filter(Boolean).join(" "); if (deco) own["text-decoration"] = deco;
        let s = css(own); t = s ? `<span style="${s}">${t}</span>` : t;
        if (o._sup) t = `<sup>${t}</sup>`; else if (o._sub) t = `<sub>${t}</sub>`;
        return t;
      }
      async function pic(el, R) {
        const blip = el.getElementsByTagName("a:blip")[0], vi = el.getElementsByTagName("v:imagedata")[0];
        const rid = blip ? blip.getAttribute("r:embed") : vi ? vi.getAttribute("r:id") : null; if (!rid || !R[rid] || R[rid].ext) return "";
        const src = await imgData(R[rid].t); if (!src) return "";
        const ex = el.getElementsByTagName("wp:extent")[0]; const w = ex ? Math.round(+ex.getAttribute("cx") / 9525) : 0, h = ex ? Math.round(+ex.getAttribute("cy") / 9525) : 0;
        const dp = el.getElementsByTagName("wp:docPr")[0], alt = dp ? dp.getAttribute("descr") || dp.getAttribute("title") || "" : "";
        return `<img src="${src}" alt="${esc(alt)}"${w ? ` width="${w}" height="${h}" style="max-width:100%;height:auto"` : ` style="max-width:100%"`}>`;
      }
      async function para(p, cellCtx) {
        const pPr = kid(p, "pPr"), sid = val(pPr, "pStyle") || defParaStyle, ch = chain(sid);
        const po = {}, ro = {}; paraCss(defP, po); runCss(defR, ro);
        ch.forEach(s => { paraCss(s.pPr, po); runCss(s.rPr, ro); });
        if (cellCtx && cellCtx.r) runCss(cellCtx.r, ro);
        // list
        const np = kid(pPr, "numPr") || ch.map(s => kid(s.pPr, "numPr")).filter(Boolean).pop(), numId = val(np, "numId"), ilvl = +(val(np, "ilvl") || 0), L = numId && numId !== "0" && NUM[numId] ? NUM[numId][ilvl] : null;
        if (L) paraCss(L.pPr, po);
        paraCss(pPr, po);
        // heading level from the style
        const sname = ch.length ? ch[ch.length - 1].name : "", ol = (ch.map(s => val(s.pPr, "outlineLvl")).filter(v => v != null).pop()) ?? val(pPr, "outlineLvl");
        let tag = "p"; const hm = /^heading (\d)$/.exec(sname); if (sname === "title") tag = "h1"; else if (hm) tag = "h" + Math.min(6, +hm[1]); else if (ol != null && +ol < 6) tag = "h" + (+ol + 1);
        let inner = await runs(p, ro);
        // tabs: "left ⇥ right" with a right tab stop → both ends of the line
        const tabsEl = kid(pPr, "tabs"), rightTab = tabsEl && kids(tabsEl, "tab").some(t => /right|end/.test(at(t, "val") || ""));
        if (inner.includes("\u0001")) { const parts = inner.split("\u0001"); if (rightTab && parts.length === 2) { po.display = "flex"; po["justify-content"] = "space-between"; po.gap = "12px"; inner = splitAtTab(inner); } else inner = parts.join('<span style="display:inline-block;width:2.5em"></span>'); }
        const base = { ...ro }; delete base._u; delete base._s; delete base._sup; delete base._sub; delete base._hide;
        const blockCss = css({ ...po, ...base }) + (ro._u ? ";text-decoration:underline" : "");
        if (!inner.replace(/<[^>]+>/g, "").trim() && !/<img/.test(inner)) inner = "<br>";
        if (L && cellCtx !== "nolist") {
          const ordered = L.fmt !== "bullet" && L.fmt !== "none", ltag = ordered ? "ol" : "ul";
          const cur = list[ilvl];
          if (cur && (cur.numId !== numId || cur.tag !== ltag)) closeTo(ilvl);
          closeTo(ilvl + 1);
          while (list.length <= ilvl) { const lv = NUM[numId][list.length] || L, o2 = lv.fmt !== "bullet" && lv.fmt !== "none"; const t2 = o2 ? "ol" : "ul"; const ty = o2 ? listType(lv.fmt) : ""; out.push(`<${t2} style="margin:0 0 0 ${list.length ? "1.2em" : "0"};padding-left:1.6em"${ty && ty !== "1" ? ` type="${ty}"` : ""}${o2 && lv.start !== 1 ? ` start="${lv.start}"` : ""}>`); list.push({ numId, ilvl: list.length, tag: t2 }); }
          const li = { ...po }; delete li["padding-left"]; delete li["text-indent"];
          out.push(`<li style="${css({ ...li, ...base })}">${inner}</li>`);
          return;
        }
        closeTo(0);
        out.push(`<${tag} style="${blockCss}">${inner}</${tag}>`);
      }
      async function table(tb) {
        closeTo(0);
        const tPr = kid(tb, "tblPr"), tch = chain(val(tPr, "tblStyle") || defTblStyle);
        const tBd = {}; [...tch.map(s => s.tblPr), tPr].forEach(x => { const bd = kid(x, "tblBorders"); if (bd) ["top", "bottom", "left", "right", "insideH", "insideV", "start", "end"].forEach(s => { const k = kid(bd, s); if (k) tBd[s.replace("start", "left").replace("end", "right")] = border(k); }); });
        const cm = {}; [...tch.map(s => s.tblPr), tPr].forEach(x => { const m = kid(x, "tblCellMar"); if (m) ["top", "bottom", "left", "right", "start", "end"].forEach(s => { const k = kid(m, s); if (k && at(k, "w") != null) cm[s.replace("start", "left").replace("end", "right")] = pt(+at(k, "w")); }); });
        const grid = kids(kid(tb, "tblGrid"), "gridCol").map(g => +at(g, "w") || 0), total = grid.reduce((a, b) => a + b, 0);
        const tw = kid(tPr, "tblW"), twv = tw ? +at(tw, "w") : 0, twt = tw ? at(tw, "type") : "";
        const tstyle = { display: "table", "border-collapse": "collapse", width: twt === "pct" ? (twv / 50) + "%" : "100%", "table-layout": total ? "fixed" : "auto", margin: "6pt 0" };
        const tjc = val(tPr, "jc"); if (tjc === "center") { tstyle["margin-left"] = "auto"; tstyle["margin-right"] = "auto"; }
        const tsh = kid(tPr, "shd"), tfill = tsh ? col(at(tsh, "fill")) : null;
        const rows = kids(tb, "tr"), nR = rows.length;
        // vertical merges: count rowspans
        const M = rows.map(tr => { let c = 0; return kids(tr, "tc").map(tc => { const p = kid(tc, "tcPr"), span = +(val(p, "gridSpan") || 1), vm = kid(p, "vMerge"); const o = { tc, c, span, vm: vm ? (at(vm, "val") === "restart" ? "start" : "cont") : null }; c += span; return o; }); });
        M.forEach((row, ri) => row.forEach(x => { if (x.vm !== "start") return; let n = 1; for (let k = ri + 1; k < nR; k++) { const y = M[k].find(z => z.c === x.c); if (y && y.vm === "cont") n++; else break; } x.rs = n; }));
        let h = `<table width="${tstyle.width}" style="${css(tstyle)}">` + (total ? `<colgroup>${grid.map(g => `<col style="width:${Math.round(g / total * 1000) / 10}%">`).join("")}</colgroup>` : "") + "<tbody>";
        for (let ri = 0; ri < nR; ri++) {
          const tr = rows[ri], trPr = kid(tr, "trPr"), hh = kid(trPr, "trHeight");
          h += `<tr${hh && at(hh, "val") ? ` style="height:${pt(+at(hh, "val"))}"` : ""}>`;
          for (const x of M[ri]) {
            if (x.vm === "cont") continue;
            const p = kid(x.tc, "tcPr"), o = { "vertical-align": { center: "middle", bottom: "bottom" }[val(p, "vAlign")] || "top", padding: `${cm.top || "0"} ${cm.right || "5.4pt"} ${cm.bottom || "0"} ${cm.left || "5.4pt"}` };
            const lastC = x.c + x.span >= (grid.length || 1e9), lastR = ri + (x.rs || 1) >= nR;
            o["border-top"] = ri ? tBd.insideH : tBd.top; o["border-bottom"] = lastR ? tBd.bottom : tBd.insideH; o["border-left"] = x.c ? tBd.insideV : tBd.left; o["border-right"] = lastC ? tBd.right : tBd.insideV;
            const bd = kid(p, "tcBorders"); if (bd) ["top", "bottom", "left", "right", "start", "end"].forEach(s => { const k = kid(bd, s); if (k) o["border-" + s.replace("start", "left").replace("end", "right")] = border(k); });
            ["top", "bottom", "left", "right"].forEach(s => { if (!o["border-" + s]) o["border-" + s] = "none"; });
            const mar = kid(p, "tcMar"); if (mar) { const g = s => { const k = kid(mar, s) || kid(mar, s === "left" ? "start" : s === "right" ? "end" : s); return k && at(k, "w") != null ? pt(+at(k, "w")) : null; }; o.padding = `${g("top") || cm.top || "0"} ${g("right") || cm.right || "5.4pt"} ${g("bottom") || cm.bottom || "0"} ${g("left") || cm.left || "5.4pt"}`; }
            const sh = kid(p, "shd"), fill = sh ? col(at(sh, "fill")) : null; if (fill || tfill) o["background-color"] = fill || tfill;
            const sub = await part(x.tc, R);
            h += `<td${x.span > 1 ? ` colspan="${x.span}"` : ""}${x.rs > 1 ? ` rowspan="${x.rs}"` : ""} style="${css(o)}">${sub || "<br>"}</td>`;
          }
          h += "</tr>";
        }
        out.push(h + "</tbody></table>");
      }
      for (const n of [...root.children]) {
        const ln = n.localName;
        if (ln === "p") await para(n);
        else if (ln === "tbl") await table(n);
        else if (ln === "sdt") { const c = kid(n, "sdtContent"); if (c) out.push(await part(c, R)); }
      }
      closeTo(0);
      // first/last paragraph of a table cell: no extra outer space
      return out.join("");
    }

    const body = kid(docX.documentElement, "body"), R = await rels("word/document.xml");
    let html = await part(body, R);
    // header and footer of the first section (shown once, at the top and at the end)
    const sect = kid(body, "sectPr"), hf = async (kind) => { const ref = kids(sect, kind + "Reference"), pick = ref.find(r => at(r, "type") === "default") || ref.find(r => at(r, "type") === "first") || ref[0];
      if (!pick) return ""; const rid = pick.getAttribute("r:id"); if (!R[rid]) return ""; const path = "word/" + R[rid].t, x = await xml(zip, path); if (!x) return ""; return await part(x.documentElement, await rels(path)); };
    const noPg = h => h.replace(/\s*(Page|पृष्ठ)\s*(of)?\s*((<\/span>)*)(?=(<\/span>)*<\/(p|li|h\d)>)/g, "$3").replace(/<span><\/span>/g, "");
    const header = sect ? noPg(await hf("header")) : "", footer = sect ? noPg(await hf("footer")) : "";
    const empty = s => !s.replace(/<[^>]+>/g, "").replace(/&nbsp;|\s/g, "").length && !/<img/.test(s);
    if (header && !empty(header)) html = `<div class="docx-hd" style="margin-bottom:10pt">${header}</div>` + html;
    if (footer && !empty(footer)) html += `<div class="docx-ft" style="margin-top:14pt">${footer}</div>`;
    // tidy: cells start without the first paragraph's top gap
    html = html.replace(/(<td[^>]*>)<(p|h\d|ul|ol)( style="[^"]*)?"/g, (m, td, tg, st) => `${td}<${tg}${st ? st.replace(/margin-top:[^;"]*;?/, "") + ";margin-top:0" : ' style="margin-top:0'}"`);
    return { html };
  }
  window.SSCDocx = { toHtml };
})();
