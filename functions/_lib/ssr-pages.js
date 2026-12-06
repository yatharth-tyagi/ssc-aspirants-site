// Exam pages and free pages for Google.
//
// These pages arrive almost empty and their script fills them in the browser, so Google and the AdSense
// reviewer saw only a few words. The server now adds a plain copy of the same content at the top of
// <main id="content">, plus the item's own title, description and canonical link.
//
// The copy is for search engines and readers without JavaScript only: a tiny script in <head> marks the
// page "ssr-js", and then the copy is hidden (html.ssr-js .ssr-copy { display:none }). Students see the page
// exactly as before – the page's own script draws the real content, which holds the same text.
//
// Only public data is used (exams, guides, GK, formulas, quizzes without answers, blog, my pages,
// cut-offs, physical test, current affairs, word of the day, papers, calendar), with the same rules as
// the pages: hidden items and items dated in the future are left out.
import { fetchData } from "./store.js";
import { readData } from "./data.js";
import { esc, plain, short, clean } from "./seo.js";

const today = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const vis = l => (Array.isArray(l) ? l : []).filter(x => x && !x.hide);
const dated = l => vis(l).filter(x => (x.date || "") <= today());
const tbl = t => !t || !Array.isArray(t.cols) || !t.cols.length ? "" :
  `<table><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${(t.rows || []).map(r => `<tr>${t.cols.map((_, i) => `<td>${esc(r && r[i] != null ? r[i] : "")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const links = (items, href, name, sub) => `<ul>${items.map(x => `<li><a href="${esc(href(x))}">${esc(name(x))}</a>${sub && sub(x) ? ` – ${esc(sub(x))}` : ""}</li>`).join("")}</ul>`;

// data/exams.js is written by hand as JavaScript (keys without quotes); after a save in Admin it is JSON.
function loose(text, name) {
  const mark = "window." + name + " = ", i = text.indexOf(mark); if (i < 0) return null;
  let src = text.slice(i + mark.length).trim().replace(/;\s*$/, "");
  try { return JSON.parse(src); } catch (e) {}
  let out = "", inStr = false, q = "", last = "";
  for (let k = 0; k < src.length; k++) {
    const c = src[k];
    if (inStr) { out += c; if (c === "\\") { out += src[++k] || ""; continue; } if (c === q) inStr = false; continue; }
    if (c === '"' || c === "'") { inStr = true; q = c; out += '"'; if (c === "'") { // single-quoted → double-quoted
        let s = ""; k++; while (k < src.length && src[k] !== "'") { if (src[k] === "\\") { s += src[k] + src[k + 1]; k += 2; continue; } s += src[k] === '"' ? '\\"' : src[k]; k++; }
        out += s + '"'; inStr = false; last = '"'; } continue; }
    if (c === "/" && src[k + 1] === "/") { while (k < src.length && src[k] !== "\n") k++; continue; }
    if (/[A-Za-z_$]/.test(c) && (last === "{" || last === ",")) {
      let j = k; while (j < src.length && /[\w$]/.test(src[j])) j++;
      let m = j; while (m < src.length && /\s/.test(src[m])) m++;
      if (src[m] === ":") { out += '"' + src.slice(k, j) + '"'; k = j - 1; last = '"'; continue; }
    }
    if (c === "}" || c === "]") out = out.replace(/,\s*$/, "");
    out += c; if (!/\s/.test(c)) last = c;
  }
  try { return JSON.parse(out); } catch (e) { return null; }
}
async function exams(env, request) {
  try { const r = await fetchData(env, new URL(request.url).origin, "data/exams.js"); if (!r.ok) return [];
    const v = loose(await r.text(), "EXAMS"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}

function examHtml(e) {
  const T = Array.isArray(e.tiers) && e.tiers.length ? e.tiers : [{ name: e.stage || "Exam", pattern: e.pattern || [], negative: e.negative, minutes: parseInt(e.time) || "" }];
  let h = `<h1>${esc(e.name)} – exam pattern, syllabus sections and test series</h1>`;
  if (e.full) h += `<p>${esc(e.full)}.</p>`;
  h += `<ul>${e.level ? `<li>Level: ${esc(e.level)}</li>` : ""}${e.posts ? `<li>Posts: ${esc(e.posts)}</li>` : ""}</ul>`;
  for (const t of T) {
    const P = (t.pattern || []).filter(Array.isArray), hasMin = P.some(r => r[3] != null);
    const tq = P.reduce((a, r) => a + (+r[1] || 0), 0), tm = P.reduce((a, r) => a + (+r[2] || 0), 0);
    h += `<h2>${esc(e.name)} ${esc(t.name || "")} exam pattern</h2>`;
    h += `<p>${tq ? `${tq} questions` : ""}${tm ? ` for ${tm} marks` : ""}${t.minutes ? ` in ${esc(t.minutes)} minutes` : ""}.${t.negative ? ` Negative marking: ${esc(t.negative)}.` : ""}</p>`;
    if (P.length) h += `<table><thead><tr><th>Section</th><th>Questions</th><th>Marks</th>${hasMin ? "<th>Minutes</th>" : ""}</tr></thead><tbody>${P.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td>${hasMin ? `<td>${esc(r[3] != null ? r[3] : "")}</td>` : ""}</tr>`).join("")}</tbody></table>`;
  }
  if (e.source) h += `<p>Source: ${esc(e.source)}.</p>`;
  return h;
}

// what each page shows: returns { html, title?, desc?, canonical, missing? }
async function build(path, url, env, request) {
  const d = (f, n, fb) => readData(env, request, f, n, fb), p = k => url.searchParams.get(k) || "", O = url.origin;
  const one = (list, key, k = "id") => list.find(x => String(x[k]) === key);
  switch (path) {
    case "exam-guide": { const G = vis(await d("guides.js", "GUIDES", [])), id = p("e");
      if (!id) return { html: `<h1>SSC exam guides</h1><p>Syllabus, exam pattern, eligibility, salary and selection process – exam by exam.</p>` + links(G, g => `/exam-guide?e=${encodeURIComponent(g.id)}`, g => g.name, g => g.intro) };
      const g = one(G, id); if (!g) return { missing: true };
      return { title: g.name + " – Exam guide", desc: g.intro, canonical: `${O}/exam-guide?e=${encodeURIComponent(id)}`,
        html: `<h1>${esc(g.name)} – complete exam guide</h1>${g.intro ? `<p>${esc(g.intro)}</p>` : ""}` + (g.tabs || []).filter(t => t && t.t).map(t => `<h2>${esc(t.t)}</h2>${t.html || ""}`).join("") }; }
    case "gk": { const L = vis(await d("gk.js", "GK", [])), id = p("l");
      if (!id) return { html: `<h1>Static GK for SSC exams</h1>` + links(L, x => `/gk?l=${encodeURIComponent(x.id)}`, x => x.title, x => x.intro) };
      const x = one(L, id); if (!x) return { missing: true };
      return { title: x.title + " – Static GK", desc: x.intro, canonical: `${O}/gk?l=${encodeURIComponent(id)}`, html: `<h1>${esc(x.title)}</h1>${x.intro ? `<p>${esc(x.intro)}</p>` : ""}${tbl(x.table)}${x.html || ""}` }; }
    case "formulas": { const L = vis(await d("formulas.js", "FORMULAS", [])), id = p("f");
      if (!id) return { html: `<h1>Formula sheets and tricks for SSC</h1>` + links(L, x => `/formulas?f=${encodeURIComponent(x.id)}`, x => x.title, x => x.subject) };
      const x = one(L, id); if (!x) return { missing: true };
      return { title: x.title, desc: `${x.title} for SSC exams${x.subject ? " – " + x.subject : ""}. ` + plain(x.html), canonical: `${O}/formulas?f=${encodeURIComponent(id)}`, html: `<h1>${esc(x.title)}</h1>${x.html || ""}` }; }
    case "quizzes": { const L = vis(await d("quizzes.js", "QUIZZES", [])), id = p("q");
      if (!id) return { html: `<h1>Topic-wise quizzes for SSC exams</h1>` + links(L, x => `/quizzes?q=${encodeURIComponent(x.id)}`, x => x.title, x => [x.subject, x.topic].filter(Boolean).join(" · ")) };
      const x = one(L, id); if (!x) return { missing: true }; const Q = (x.questions || []).filter(q => q && q.q && Array.isArray(q.o));
      return { title: x.title + " – Quiz", desc: `${Q.length} practice questions: ${x.title}${x.topic ? " (" + x.topic + ")" : ""} for SSC exams, with answers and explanations.`, canonical: `${O}/quizzes?q=${encodeURIComponent(id)}`,
        html: `<h1>${esc(x.title)} – quiz</h1><ol>${Q.map(q => `<li><p>${q.q}</p><ol type="A">${q.o.map(o => `<li>${o}</li>`).join("")}</ol></li>`).join("")}</ol>` }; }
    case "blog": { const L = dated(await d("blog.js", "BLOG", [])).sort((a, b) => (b.date || "").localeCompare(a.date || "")), id = p("p");
      if (!id) return { html: `<h1>SSC preparation blog</h1>` + links(L, x => `/blog?p=${encodeURIComponent(x.id)}`, x => x.title, x => x.summary) };
      const x = one(L, id); if (!x) return { missing: true };
      return { title: x.title, desc: x.summary, canonical: `${O}/blog?p=${encodeURIComponent(id)}`, html: `<h1>${esc(x.title)}</h1>${x.date ? `<p>${esc(x.date)}</p>` : ""}${x.summary ? `<p>${esc(x.summary)}</p>` : ""}${x.html || ""}` }; }
    case "page": { const L = vis(await d("cpages.js", "CPAGES", [])), id = p("p");
      if (!id) return { missing: true };
      const x = one(L, id); if (!x) return { missing: true };
      return { title: x.title, desc: x.summary, canonical: `${O}/page?p=${encodeURIComponent(id)}`, html: `<h1>${esc(x.title)}</h1>${x.summary ? `<p>${esc(x.summary)}</p>` : ""}${x.html || ""}` }; }
    case "cutoffs": { const L = vis(await d("cutoffs.js", "CUTOFFS", []));
      return { html: `<h1>SSC previous year cut-offs</h1>` + L.map(x => `<h2>${esc([x.exam, x.year, x.title].filter(Boolean).join(" "))}</h2>${tbl(x.table)}${x.note ? `<p>${esc(x.note)}</p>` : ""}${x.html || ""}`).join("") }; }
    case "physical-test": { const L = vis(await d("physical.js", "PHYSICAL", []));
      return { html: `<h1>Physical test standards (PET and PST)</h1>` + L.map(x => `<h2>${esc(x.title || x.exam)}</h2>${x.html || ""}`).join("") }; }
    case "current-affairs": { const C = await d("ca.js", "CA", {}), N = dated(C && C.news).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 60);
      return { html: `<h1>Current affairs for SSC exams</h1>` + N.map(n => `<h2>${esc(n.title)}</h2><p>${esc(n.date)}${n.tag ? " · " + esc(n.tag) : ""}</p>${n.text || ""}`).join("") }; }
    case "vocab": { const V = dated(await d("vocab.js", "VOCAB", [])).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 60);
      return { html: `<h1>Word of the day for SSC English</h1>` + V.map(w => `<h2>${esc(w.word)}${w.pos ? ` (${esc(w.pos)})` : ""}</h2><p>Meaning: ${esc(w.meaning)}${w.hi ? ` – Hindi: ${esc(w.hi)}` : ""}</p>${w.syn ? `<p>Synonyms: ${esc(w.syn)}</p>` : ""}${w.ant ? `<p>Antonyms: ${esc(w.ant)}</p>` : ""}${w.example ? `<p>Example: ${esc(w.example)}</p>` : ""}`).join("") }; }
    case "papers": { const L = vis(await d("papers.js", "PAPERS", [])).filter(x => x.file);
      return { html: `<h1>SSC previous year question papers (PDF)</h1><ul>${L.map(x => `<li>${esc([x.exam, x.year, x.title].filter(Boolean).join(" – "))}${x.kind ? ` (${esc(x.kind)})` : ""}</li>`).join("")}</ul>` }; }
    case "calendar": { const C = await d("calendar.js", "CALENDAR", {}), R = vis(C && C.rows);
      return { html: `<h1>SSC exam calendar</h1>${C && C.note ? `<p>${esc(C.note)}</p>` : ""}<table><thead><tr><th>Exam</th><th>Stage</th><th>Notification</th><th>Last date</th><th>Exam month</th><th>Status</th></tr></thead><tbody>${R.map(r => `<tr>${["exam", "stage", "adv", "close", "when", "status"].map(k => `<td>${esc(r[k] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table>` }; }
  }
  // exam pages: ssc-gd, delhi-police-constable … (from data/exams.js), or exam?e=<id>
  const E = await exams(env, request);
  const e = path === "exam" ? E.find(x => x.id === p("e")) : E.find(x => String(x.page || "").replace(/\.html$/, "") === path);
  if (!e) return path === "exam" ? { missing: true } : null;
  return { title: path === "exam" ? `${e.name} – Exam Pattern & Test Series` : "", canonical: `${O}/${e.page ? String(e.page).replace(/\.html$/, "") : "exam?e=" + encodeURIComponent(e.id)}`, html: examHtml(e) };
}

const FREE = /^\/(exam-guide|gk|formulas|quizzes|blog|page|cutoffs|physical-test|current-affairs|vocab|papers|calendar|exam|ssc-[\w-]+|delhi-police-[\w-]+)(\.html)?\/?$/;
export const isSsrPage = path => FREE.test(path);

export async function ssrPage(context, res) {
  const { request, env } = context, url = new URL(request.url);
  if (!res.ok || !/text\/html/i.test(res.headers.get("Content-Type") || "")) return res;
  const path = FREE.exec(url.pathname)[1];
  let r;
  try { r = await build(path, url, env, request); } catch (e) { return res; }
  if (!r) return res;
  let inner = "";
  if (!r.missing) { try { inner = await clean(r.html); } catch (e) { inner = ""; } }
  const canonical = r.canonical || `${url.origin}/${path}`, desc = r.desc ? short(plain(r.desc)) : "";
  const head = `<script>document.documentElement.classList.add("ssr-js")</script><style>html.ssr-js .ssr-copy{display:none!important}</style>\n` +
    (r.missing ? `<meta name="robots" content="noindex">\n` : `<link rel="canonical" href="${esc(canonical)}">\n`);
  const rw = new HTMLRewriter()
    .on("title", { element(el) { if (r.title) el.setInnerContent(r.title + " – SSCAspirants_Official"); } })
    .on('meta[name="description"]', { element(el) { if (desc) el.setAttribute("content", desc); } })
    .on("head", { element(el) { el.append(head, { html: true }); } })
    .on("main#content", { element(el) { if (inner) el.prepend(`<div class="ssr-copy">${inner}</div>`, { html: true }); } });
  const out = rw.transform(res), o = new Response(out.body, out);
  o.headers.delete("Content-Length");
  return o;
}
