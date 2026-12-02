// SSCAspirants_Official – ready pages and blocks in the "SSC Aspirants Official" notes design
// (navy + gold, header strip, section banners, Quick Facts, Exam Traps, Source line, footer).
// Everything uses inline styles, so it looks the same in the editor, for students and in the PDF.
(function () {
  const NAVY = "#1E2A5E", GOLD = "#C9962E", ORANGE = "#E07B24", INK = "#1E2433", MUTED = "#6B7280";
  const LOGO = "assets/logo.png";
  const serif = "Merriweather,Georgia,serif", sans = "Inter,'Hind',sans-serif";

  // ---------- blocks (go inside a page) ----------
  const header = (right = "CHAPTER · DETAILED BOOK") =>
    `<div class="tpl-head" style="display:flex;align-items:center;gap:10px;border-bottom:2px solid ${ORANGE};padding-bottom:8px;margin:0 0 18px">` +
    `<img src="${LOGO}" alt="" style="width:30px;height:30px;border-radius:50%;margin:0">` +
    `<b style="color:${NAVY};font:700 13px ${sans}">@sscaspirants_official</b>` +
    `<span style="color:${MUTED};font:600 10px ${sans};letter-spacing:.08em">${right}</span></div>`;
  const footer = () =>
    `<div class="tpl-foot" style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #E5E1D6;margin-top:22px;padding-top:8px;font:600 10px ${sans};color:${MUTED}">` +
    `<span>Follow <b style="color:${NAVY}">@sscaspirants_official</b> · sscaspirants-official.in</span><span>Page <span class="pgno"></span></span></div>`;
  const heading = (t = "Topic heading") =>
    `<h2 style="border-left:5px solid ${ORANGE};padding-left:10px;color:${NAVY};font:700 1.35rem ${serif};margin:20px 0 10px">${t}</h2>`;
  const banner = (n = "1", t = "Section title", sub = "One line on what this section covers") =>
    `<div class="tpl-banner" style="display:flex;align-items:center;gap:16px;background:${NAVY};color:#fff;border-radius:12px;padding:16px 20px;margin:18px 0;border-bottom:4px solid ${GOLD}">` +
    `<img src="${LOGO}" alt="" style="width:64px;height:64px;border-radius:50%;border:2px solid ${GOLD};background:#fff;margin:0">` +
    `<div><div style="font:700 11px ${sans};letter-spacing:.16em;color:#F5C451">SECTION ${n}</div>` +
    `<div style="font:700 1.6rem/1.2 ${serif};color:#fff">${t}</div><div style="font:400 .9rem ${sans};color:#D6DCF3">${sub}</div></div></div>`;
  const quickFacts = () =>
    `<div class="tpl-facts" style="border:2px solid ${GOLD};border-radius:10px;overflow:hidden;margin:14px 0">` +
    `<div style="background:${GOLD};color:#fff;font:800 12px ${sans};letter-spacing:.12em;padding:6px 14px">QUICK FACTS</div>` +
    `<div style="padding:10px 14px;background:#FFF8E8"><p style="margin:4px 0">First: <b>fact</b></p><p style="margin:4px 0">Year: <b>fact</b></p><p style="margin:4px 0">Number: <b>fact</b></p></div></div>`;
  const traps = () =>
    `<div class="tpl-traps" style="border-left:5px solid #C62828;background:#FDECEC;border-radius:8px;padding:10px 16px;margin:14px 0">` +
    `<p style="margin:0 0 6px;font:800 12px ${sans};letter-spacing:.1em;color:#C62828">⚠ EXAM TRAPS</p>` +
    `<ul style="margin:0;padding-left:20px"><li><b>Don't confuse</b> A with B</li><li>Remember the year: <b>0000</b></li></ul></div>`;
  const remember = () =>
    `<div class="tpl-remember" style="border-left:5px solid ${NAVY};background:#EEF2FC;border-radius:8px;padding:10px 16px;margin:14px 0"><p style="margin:0"><b style="color:${NAVY}">Remember:</b> write the key point here.</p></div>`;
  const source = () =>
    `<p class="tpl-source" style="font:italic 400 .85rem ${sans};color:${MUTED};margin:6px 0 14px">Source: NCERT / Government of India (write the source here)</p>`;
  const table = (cols, rows = 3, title = "") => {
    const th = cols.map(c => `<th style="background:${NAVY};color:#fff;border:1px solid ${NAVY};padding:8px 10px;text-align:left">${c}</th>`).join("");
    const tr = Array.from({ length: rows }, (_, i) => `<tr>${cols.map(() => `<td style="border:1px solid #CFC7B5;padding:8px 10px;background:${i % 2 ? "#FBF8F1" : "#fff"}"><br></td>`).join("")}</tr>`).join("");
    return (title ? heading(title) : "") + `<table style="border-collapse:collapse;width:100%;margin:10px 0"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
  };
  const pyqTable = () => table(["Year / Exam", "Question", "Answer"], 4, "Previous year questions");
  const revTable = () => table(["What", "Who / which", "Year"], 5, "Quick revision");
  const para = () => `<p style="font:400 1rem/1.75 ${sans};color:${INK}">Write your notes here…</p>`;

  const BLOCKS = {
    header: ["Header strip", () => header()],
    banner: ["Section banner", () => banner()],
    heading: ["Topic heading (orange bar)", () => heading()],
    facts: ["Quick facts box", quickFacts],
    traps: ["Exam traps box", traps],
    remember: ["Remember box", remember],
    source: ["Source line", source],
    pyq: ["PYQ table", pyqTable],
    rev: ["Revision table", revTable],
    footer: ["Footer with page number", footer]
  };

  // ---------- whole pages ----------
  const cover = () =>
    `<div class="tpl-cover" style="position:relative;background:${NAVY};color:#fff;padding:48px 36px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px">` +
    `<img src="assets/logo-mark.png" alt="" style="position:absolute;left:22px;top:22px;width:110px;opacity:.22;margin:0;filter:brightness(1.6)"><img src="assets/logo-mark.png" alt="" style="position:absolute;right:22px;top:22px;width:110px;opacity:.22;margin:0;filter:brightness(1.6)">` +
    `<div style="font:700 13px ${sans};letter-spacing:.2em;color:#F5C451">SSC ASPIRANTS OFFICIAL · INDIAN POLITY SERIES</div>` +
    `<img src="${LOGO}" alt="" style="width:240px;height:240px;border-radius:50%;border:6px solid ${GOLD};background:#fff;margin:10px 0">` +
    `<div style="font:700 13px ${sans};letter-spacing:.18em;color:#F5C451">CHAPTER 1</div>` +
    `<h1 style="font:700 2.6rem/1.15 ${serif};color:#fff;margin:0">Chapter title</h1>` +
    `<p style="font:400 1.05rem ${sans};color:#D6DCF3;margin:0">Detailed book · SSC · UPSC · State PCS</p>` +
    `<div style="margin-top:18px;border:1px solid ${GOLD};border-radius:999px;padding:8px 20px;font:600 .95rem ${sans}">Follow <b>@sscaspirants_official</b> · sscaspirants-official.in</div></div>`;
  const PAGES = {
    blank: ["Blank page", () => "<p><br></p>"],
    notes: ["Notes page (header + footer)", () => header() + heading("Topic heading") + para() + source() + footer()],
    cover: ["Cover page", cover],
    chapter: ["Section opening page", () => header() + banner() + para() + quickFacts() + footer()],
    pyq: ["PYQ page", () => header("PREVIOUS YEAR QUESTIONS") + pyqTable() + footer()],
    rev: ["Revision page", () => header("QUICK REVISION") + revTable() + traps() + footer()]
  };

  // ---------- ready templates (a whole document) ----------
  const FULL = [
    { id: "ssc-detailed", name: "SSC notes – Detailed book (my design)", pages: () => [PAGES.cover[1](), header() + banner("1", "Section title", "What this section covers") + heading("Topic heading") + para() + quickFacts() + source() + footer(), header() + heading("Next topic") + para() + traps() + remember() + footer(), header("QUICK REVISION") + revTable() + footer()] },
    { id: "ssc-short", name: "SSC short notes (2 pages)", pages: () => [header("SHORT NOTES") + heading("Chapter title") + para() + quickFacts() + footer(), header("SHORT NOTES") + revTable() + traps() + footer()] },
    { id: "ssc-pyq", name: "PYQ file", pages: () => [header("PREVIOUS YEAR QUESTIONS") + heading("SSC questions") + pyqTable() + footer(), header("PREVIOUS YEAR QUESTIONS") + heading("UPSC questions") + pyqTable() + footer()] }
  ];

  window.SSCTemplates = { BLOCKS, PAGES, FULL, cover };
})();
