// SSCAspirants_Official – shared helpers for the free pages (guides, cut-offs, quizzes, GK, vocabulary, formulas,
// typing test, planner, calculators, current affairs, blog). Content comes from data/*.js, edited in Admin → Free pages.
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // rich text written in Admin: cleaned before showing (no scripts)
  const rich = h => {
    h = String(h || "");
    if (window.DOMPurify) h = DOMPurify.sanitize(h, { ADD_ATTR: ["target"] });
    const d = new DOMParser().parseFromString(h, "text/html");
    // wide tables scroll sideways on phones instead of breaking the page
    d.querySelectorAll("table").forEach(t => { if (t.parentElement && t.parentElement.classList.contains("fr-tablewrap")) return; const w = d.createElement("div"); w.className = "fr-tablewrap"; t.replaceWith(w); w.appendChild(t); });
    d.querySelectorAll("script,style,iframe,object,embed,link,meta").forEach(x => x.remove());
    d.querySelectorAll("*").forEach(el => [...el.attributes].forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name); }));
    return d.body.innerHTML;
  };
  const table = t => {
    if (!t || !t.cols || !t.cols.length) return "";
    return `<div class="fr-tablewrap"><table class="fr-table"><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${(t.rows || []).map(r => `<tr>${t.cols.map((_, i) => `<td>${esc(r[i] == null ? "" : r[i])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  };
  const empty = (title, sub) => `<div class="card fr-empty"><b>${esc(title)}</b>${sub ? `<p class="muted">${esc(sub)}</p>` : ""}</div>`;
  // a page with no content at all: same box, and Google is told not to list the page until content is added
  const emptyPage = (title, sub) => { if (!document.querySelector('meta[name="robots"]')) { const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex"; document.head.appendChild(m); } return empty(title, sub); };
  const visible = list => (Array.isArray(list) ? list : []).filter(x => x && !x.hide);
  const param = k => new URLSearchParams(location.search).get(k);
  const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const fmtDate = d => { if (!d) return ""; const t = new Date(d + "T00:00:00"); return isNaN(t) ? d : t.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };

  // ---- quiz player: questions = [{ q, o: [..4], a: index, why }] ----
  function quiz(box, qs, opt = {}) {
    qs = (qs || []).filter(q => q && q.q && Array.isArray(q.o));
    if (!qs.length) { box.innerHTML = empty("This quiz has no questions yet."); return; }
    const pick = qs.map(() => null);
    const draw = (done) => {
      const right = done ? qs.filter((q, i) => pick[i] === +q.a).length : 0;
      box.innerHTML = (done ? `<div class="card fr-score"><b>${right} / ${qs.length}</b><span>${Math.round(right / qs.length * 100)}% correct</span><button class="btn btn-out" type="button" data-qz="again">Try again</button></div>` : "") +
        qs.map((q, i) => `<div class="card fr-q"><p class="fr-qt"><span>Q${i + 1}.</span> ${rich(q.q)}</p><div class="fr-opts">${q.o.map((o, k) => {
          const st = done ? (k === +q.a ? " ok" : pick[i] === k ? " bad" : "") : pick[i] === k ? " on" : "";
          return `<button type="button" class="fr-opt${st}" data-qi="${i}" data-k="${k}"${done ? " disabled" : ""}><span>${"ABCDEFGH"[k]}</span>${rich(o)}</button>`; }).join("")}</div>
          ${done && q.why ? `<div class="fr-why"><b>Explanation:</b> ${rich(q.why)}</div>` : ""}</div>`).join("") +
        (done ? "" : `<div class="fr-qbar"><span class="muted">${pick.filter(x => x != null).length} of ${qs.length} answered</span><button class="btn btn-pri" type="button" data-qz="submit">${esc(opt.submit || "Submit & see answers")}</button></div>`);
    };
    box.onclick = e => {
      const o = e.target.closest("[data-qi]"); if (o && !o.disabled) { pick[+o.dataset.qi] = +o.dataset.k; draw(false); return; }
      const b = e.target.closest("[data-qz]"); if (!b) return;
      if (b.dataset.qz === "submit") { draw(true); box.scrollIntoView({ behavior: "smooth", block: "start" }); }
      if (b.dataset.qz === "again") { pick.fill(null); draw(false); }
    };
    draw(false);
  }

  document.head.insertAdjacentHTML("beforeend", `<style>
  .fr-empty{text-align:center;border-style:dashed}.fr-empty p{margin:4px 0 0}
  .fr-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
  .fr-card{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:inherit;transition:transform .15s,box-shadow .15s}
  .fr-card:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(20,27,56,.12)}
  .fr-card b{font:700 1.05rem var(--fh)}.fr-card .k{font:700 .72rem var(--fb);letter-spacing:.08em;text-transform:uppercase;color:var(--pri)}
  .fr-tablewrap{overflow-x:auto;margin:10px 0}.fr-table{border-collapse:collapse;width:100%;min-width:420px;font-size:.95rem}
  .fr-table th{background:var(--pri);color:#fff;text-align:left;padding:9px 12px;font-weight:600}
  .fr-table td{border-bottom:1px solid var(--line);padding:9px 12px;vertical-align:top}.fr-table tr:nth-child(even) td{background:var(--bg)}
  .fr-rich{line-height:1.75}.fr-rich img{max-width:100%;height:auto;border-radius:8px}.fr-rich table{border-collapse:collapse;width:100%;margin:10px 0}
  .fr-rich th,.fr-rich td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}.fr-rich th{background:var(--pri-soft)}
  .fr-rich h2{font:700 1.3rem var(--fh);margin:20px 0 8px}.fr-rich h3{font:700 1.08rem var(--fh);margin:16px 0 6px}
  .fr-tabs{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--line);margin:0 0 14px}
  .fr-tabs button{border:0;background:transparent;color:var(--muted);font:600 .95rem var(--fb);padding:10px 14px;border-bottom:3px solid transparent;cursor:pointer}
  .fr-tabs button[aria-selected="true"]{color:var(--pri);border-bottom-color:var(--gold,#F5C451)}
  .fr-q{display:flex;flex-direction:column;gap:10px}.fr-qt{margin:0;font-weight:600}.fr-qt span{color:var(--pri)}
  .fr-opts{display:grid;gap:8px}.fr-opt{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:10px 12px;font:inherit;cursor:pointer}
  .fr-opt span{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--bg);font-weight:700;font-size:.85rem}
  .fr-opt.on{border-color:var(--pri);background:var(--pri-soft)}.fr-opt.ok{border-color:#1E8E5A;background:#E6F6EE}.fr-opt.bad{border-color:#C62828;background:#FDECEC}
  [data-read="dark"] .fr-opt.ok{background:#14382A}[data-read="dark"] .fr-opt.bad{background:#3A1A1A}
  .fr-why{background:var(--bg);border-radius:8px;padding:10px 12px;font-size:.95rem}
  .fr-qbar{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;position:sticky;bottom:10px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px;box-shadow:0 4px 16px rgba(20,27,56,.12)}
  .fr-score{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.fr-score b{font:700 2rem var(--fh);color:var(--pri)}
  .fr-form{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));align-items:end}
  .fr-form label{display:flex;flex-direction:column;gap:5px;font-weight:600;font-size:.9rem}
  .fr-form input,.fr-form select{min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit;font-size:16px;padding:0 12px}
  .fr-out{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(180px,1fr))}
  .fr-out div{background:var(--bg);border-radius:12px;padding:12px 14px}.fr-out b{display:block;font:700 1.25rem var(--fh)}.fr-out span{color:var(--muted);font-size:.85rem}
  .fr-search{min-height:44px;width:100%;max-width:420px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit;font-size:16px;padding:0 12px}
  .fr-pill{display:inline-block;background:var(--pri-soft);color:var(--pri);border-radius:999px;padding:2px 10px;font:600 .78rem var(--fb)}
  @media print{.side,.top,.fr-noprint,.foot,.notice-bar,.join-box,[data-join]{display:none!important}.content{padding:0!important}
    .fr-wm{display:flex!important;position:fixed;inset:0;align-items:center;justify-content:center;pointer-events:none;z-index:9999}
    .fr-wm span{transform:rotate(-30deg);font:800 46px var(--fh);color:rgba(30,27,107,.07);white-space:nowrap}
    .fr-pdfhead{display:flex!important;justify-content:space-between;border-bottom:2px solid #FF8A00;padding:0 0 6px;margin:0 0 12px;font:700 13px var(--fb);color:#1E1B6B}}
  .fr-wm,.fr-pdfhead{display:none}
  </style>`);

  // "Download PDF": the browser's Save as PDF, with the website's name across every page (and on top)
  function pdf() {
    const brand = ((window.SITE || {}).shell || {}).brand || "SSCAspirants_Official", host = location.hostname || "sscaspirants-official.in";
    if (!document.querySelector(".fr-wm")) document.body.insertAdjacentHTML("beforeend", `<div class="fr-wm" aria-hidden="true"><span>${esc(brand)} · ${esc(host)}</span></div>`);
    const main = document.getElementById("content"); if (main && !main.querySelector(".fr-pdfhead")) main.insertAdjacentHTML("afterbegin", `<div class="fr-pdfhead" aria-hidden="true"><span>${esc(brand)}</span><span>${esc(host)}</span></div>`);
    window.print();
  }
  const pdfBtn = (label) => `<button class="btn btn-out fr-noprint" type="button" onclick="FREE.pdf()">⬇ ${esc(label || "Download PDF")}</button>`;
  window.FREE = { emptyPage, esc, rich, table, empty, visible, param, today, fmtDate, quiz, pdf, pdfBtn };
})();
