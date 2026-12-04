// Free question pages – sscaspirants-official.in/q/
//   /q/                 → all subjects and topics
//   /q/?t=<topic>&p=2   → questions of one topic
//   /q/<slug-id>        → one question with its options, answer and solution (what Google shows)
// The page design comes from q-page.html (built like every other page); the server only fills it in.
import { bank } from "../_lib/qbank.js";

const E = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const L = i => String.fromCharCode(65 + i);
const PER = 50;

async function shell(env, request, { title, desc, canonical, main, ld, noindex }) {
  const r = await env.ASSETS.fetch(new Request(new URL("/q-page", request.url)));
  let h = await r.text();
  h = h.replace("<title>QTITLE – SSCAspirants_Official</title>", `<title>${E(title)} – SSCAspirants_Official</title>`)
    .replace('content="QDESC"', `content="${E(desc)}"`)
    .replace("<head>", `<head>\n<base href="/">`)
    .replace("</head>", `<link rel="canonical" href="${E(canonical)}">\n${noindex ? '<meta name="robots" content="noindex">\n' : ""}${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n` : ""}</head>`)
    .replace("<!--QMAIN-->", main);
  return new Response(h, { status: noindex ? 404 : 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" } });
}

export async function onRequestGet({ request, env, params }) {
  const url = new URL(request.url), origin = url.origin, B = await bank(env, request);
  const parts = [].concat(params.path || []).filter(Boolean);
  const notFound = () => shell(env, request, { title: "Question not found", desc: "This question is not available.", canonical: origin + "/q/", noindex: true,
    main: `<section class="card"><h2>Question not found</h2><p>It may have been moved or removed.</p><a class="btn btn-pri" href="q/">See all questions</a></section>` });
  if (B.off) return notFound();

  // ---------- one question ----------
  if (parts.length) {
    const id = (/-([0-9a-f]{10})$/.exec(parts[0]) || /^([0-9a-f]{10})$/.exec(parts[0]) || [])[1], q = id && B.byId.get(id);
    if (!q) return notFound();
    if (parts[0] !== q.slug) return Response.redirect(origin + "/q/" + q.slug, 301);
    const tslug = B.topicSlug(q.topic || q.subject), same = B.list.filter(x => x !== q && (x.topic || x.subject) === (q.topic || q.subject)).slice(0, 8);
    const i = B.list.indexOf(q), prev = B.list[i - 1], next = B.list[i + 1];
    const plain = q.q.replace(/\s+/g, " ").trim(), ans = `${L(q.a)}. ${q.opts[q.a]}`;
    const main = `<p class="qa-crumb"><a href="home.html">Home</a> › <a href="q/">Questions</a> › <a href="q/?t=${encodeURIComponent(tslug)}">${E(q.topic || q.subject)}</a></p>
<article class="card qa">
  <div class="qa-meta"><span class="pill">${E(q.subject)}</span>${q.topic && q.topic !== q.subject ? `<span class="pill">${E(q.topic)}</span>` : ""}${q.exam ? `<span class="pill">${E(q.exam)}</span>` : ""}</div>
  <h1>${E(q.q)}</h1>
  <ol class="qa-opts">${q.opts.map((o, k) => `<li class="${k === q.a ? "ok" : ""}"><b>${L(k)}</b><span>${E(o)}${k === q.a ? " ✓" : ""}</span></li>`).join("")}</ol>
  <p class="qa-ans">Correct answer: ${E(ans)}</p>
  ${q.why ? `<h2 style="font-size:1.05rem;margin:14px 0 8px">Solution</h2><div class="qa-sol">${E(q.why)}</div>` : ""}
  ${q.qh ? `<details class="qa-hi" lang="hi"><summary>हिन्दी में देखें</summary><p style="white-space:pre-line;font-weight:600">${E(q.qh)}</p>${Array.isArray(q.optsh) && q.optsh.some(Boolean) ? `<ol class="qa-opts">${q.optsh.map((o, k) => `<li class="${k === q.a ? "ok" : ""}"><b>${L(k)}</b><span>${E(o)}${k === q.a ? " ✓" : ""}</span></li>`).join("")}</ol>` : ""}${q.whyh ? `<div class="qa-sol">${E(q.whyh)}</div>` : ""}</details>` : ""}
  <div class="qa-src"><span class="muted">From: ${E(q.src.kind)} – ${E(q.src.title)}</span><a class="btn btn-pri" href="${E(q.src.url)}">${q.src.kind === "Test" ? "Take this free test" : q.src.kind === "Notes" ? "Read the chapter" : "Practise this quiz"}</a></div>
</article>
<nav class="qa-pager" aria-label="More questions">${prev ? `<a class="btn btn-out" href="q/${E(prev.slug)}">← Previous</a>` : ""}${next ? `<a class="btn btn-out" href="q/${E(next.slug)}">Next →</a>` : ""}</nav>
${same.length ? `<section class="card" style="margin-top:16px"><h2 style="font-size:1.1rem">More questions on ${E(q.topic || q.subject)}</h2><ul class="qa-list">${same.map(x => `<li><a href="q/${E(x.slug)}">${E(x.q.replace(/\s+/g, " ").slice(0, 140))}</a></li>`).join("")}</ul></section>` : ""}`;
    const ld = { "@context": "https://schema.org", "@type": "QAPage", mainEntity: { "@type": "Question", name: plain.slice(0, 150), text: plain + " " + q.opts.map((o, k) => `(${L(k)}) ${o}`).join(" "), answerCount: 1, eduQuestionType: "Multiple choice",
      acceptedAnswer: { "@type": "Answer", text: ans + (q.why ? " – " + q.why : ""), url: origin + "/q/" + q.slug } } };
    return shell(env, request, { title: plain.slice(0, 70) + (plain.length > 70 ? "…" : ""), desc: `${plain.slice(0, 120)} Answer: ${ans}. ${String(q.why || "").slice(0, 60)}`.slice(0, 158), canonical: origin + "/q/" + q.slug, main, ld });
  }

  // ---------- one topic ----------
  const t = url.searchParams.get("t");
  if (t) {
    const list = B.list.filter(x => B.topicSlug(x.topic || x.subject) === t); if (!list.length) return notFound();
    const name = list[0].topic || list[0].subject, pages = Math.ceil(list.length / PER), p = Math.min(pages, Math.max(1, +url.searchParams.get("p") || 1));
    const main = `<p class="qa-crumb"><a href="home.html">Home</a> › <a href="q/">Questions</a> › ${E(name)}</p>
<section class="card"><div class="sec-head"><h2>${E(name)} – questions with answers</h2><p>${list.length} question${list.length === 1 ? "" : "s"} with answers and solutions</p></div>
${B.intros.get(t) ? `<p class="qa-intro">${E(B.intros.get(t))}</p>` : ""}
<p class="fr-noprint" style="margin:0 0 12px"><button class="btn btn-out" type="button" onclick="FREE.pdf()">⬇ Download PDF</button></p>
${list.slice((p - 1) * PER, p * PER).map((x, n) => `<article class="qa-item"><h3><span>Q${(p - 1) * PER + n + 1}.</span> <a href="q/${E(x.slug)}">${E(x.q)}</a></h3>
<ol class="qa-opts">${x.opts.map((o, k) => `<li class="${k === x.a ? "ok" : ""}"><b>${L(k)}</b><span>${E(o)}</span></li>`).join("")}</ol>
<p class="qa-ans">Answer: ${E(L(x.a) + ". " + x.opts[x.a])}</p>${x.why ? `<div class="qa-sol">${E(x.why)}</div>` : ""}</article>`).join("")}
${pages > 1 ? `<nav class="qa-pager fr-noprint">${p > 1 ? `<a class="btn btn-out" href="q/?t=${encodeURIComponent(t)}&p=${p - 1}">← Previous</a>` : ""}<span class="muted" style="align-self:center">Page ${p} of ${pages}</span>${p < pages ? `<a class="btn btn-out" href="q/?t=${encodeURIComponent(t)}&p=${p + 1}">Next →</a>` : ""}</nav>` : ""}</section>`;
    return shell(env, request, { title: `${name} MCQ questions with answers`, desc: (B.intros.get(t) || `${list.length} ${name} MCQ questions for SSC exams with answers and solutions – free, with PDF.`).slice(0, 158), canonical: `${origin}/q/?t=${encodeURIComponent(t)}${p > 1 ? "&p=" + p : ""}`, main });
  }

  // ---------- all subjects and topics ----------
  const groups = new Map();
  for (const x of B.list) { const g = groups.get(x.subject) || new Map(); const k = x.topic || x.subject; g.set(k, (g.get(k) || 0) + 1); groups.set(x.subject, g); }
  const main = `<section class="card"><div class="sec-head"><h2>Questions with answers</h2><p>${B.list.length} SSC questions with answers and solutions – free, topic-wise</p></div></section>
${[...groups].map(([s, g]) => `<section style="margin-top:16px"><h2 style="font-size:1.1rem;margin:0 0 10px">${E(s)}</h2><div class="qa-topics">${[...g].map(([k, n]) => `<a href="q/?t=${encodeURIComponent(B.topicSlug(k))}"><span>${E(k)}</span><span class="muted">${n}</span></a>`).join("")}</div></section>`).join("") || `<section class="card"><p>Questions will appear here soon.</p></section>`}`;
  return shell(env, request, { title: "SSC questions with answers and solutions", desc: "Free SSC CGL, CHSL, MTS, GD and CPO questions with answers and solutions, topic-wise.", canonical: origin + "/q/", main });
}
