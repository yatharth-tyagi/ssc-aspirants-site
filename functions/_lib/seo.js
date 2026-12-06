// Notes for Google: puts the chapter's text straight into note.html before it is sent.
//
// Normally note.html arrives empty and assets/reader.js fills it in the browser. Google and the AdSense
// reviewer read pages best when the text is already there, so the server now adds:
//   • the chapter's own <title>, description and canonical link (sscaspirants-official.in/note?id=<id>)
//   • the chapter text inside <article id="note">
// reader.js still draws the page exactly as before (it replaces this copy), so students see no change.
//
// The server reads the note through the SAME rules as the browser (handle(): Coming soon, test-series
// locks, scheduled notes, guest previews), so nothing hidden from a visitor is ever put in the page.
// "Coming soon", locked and missing notes get "noindex" so Google doesn't list empty pages.

export const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const plain = h => String(h || "").replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
export const short = (t, n = 155) => t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";

// Same idea as safeHtml() in reader.js: no scripts, frames, forms or event handlers in what we send.
const DROP = "script,iframe,object,embed,style,link,meta,form,base,noscript,template";
export async function clean(html) {
  const rw = new HTMLRewriter()
    .on(DROP, { element(el) { el.remove(); } })
    .on("*", { element(el) {
      const bad = [];
      for (const [name, value] of el.attributes) {
        const n = name.toLowerCase(), v = String(value || "").trim().toLowerCase().replace(/\s+/g, "");
        if (n.startsWith("on") || n === "srcdoc" || n === "formaction") bad.push(name);
        else if (/^(href|src|xlink:href|action|poster|background)$/.test(n) && (v.startsWith("javascript:") || v.startsWith("vbscript:") || (v.startsWith("data:") && !v.startsWith("data:image/")))) bad.push(name);
        // pictures pasted straight into a note (data:…) can be very big; the browser copy still shows them
        else if (n === "src" && v.startsWith("data:image/") && v.length > 20000) bad.push(name);
      }
      bad.forEach(a => el.removeAttribute(a));
    } });
  return rw.transform(new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } })).text();
}

// The chapter as plain page text (the same parts reader.js shows on the Notes tab, English version).
function body(n) {
  let h = `<h1>${esc(n.title)}</h1>` + (n.intro ? `<p>${esc(n.intro)}</p>` : "");
  if (n.html) return h + `<section class="npane" data-pane="notes"><div class="doc${/class="sheet[\s"]/.test(n.html) ? " sheets" : ""}">${n.html}</div></section>`;
  h += `<section class="npane" data-pane="notes">`;
  for (const p of n.phases || []) {
    h += `<h2>${esc(p && p.h)}</h2><ol class="tl">`;
    for (const it of (p && p.items) || []) h += `<li><span class="yr">${esc(it.yr)}</span><div><h3>${esc(it.t)}</h3>${it.s ? `<small>${esc(it.s)}</small>` : ""}<ul>${(it.pts || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></li>`;
    h += `</ol>`;
  }
  const head = (n.tableHead || []).filter(Boolean);
  if (Array.isArray(n.table) && n.table.length) h += `<h2>${esc(n.tableTitle || "Important facts")}</h2><div class="tbl"><table><thead><tr>${head.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${n.table.map(r => `<tr>${(r || []).slice(0, head.length || undefined).map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  if (Array.isArray(n.tricks) && n.tricks.length) h += `<div class="tricks"><b>Memory tricks</b><ul>${n.tricks.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>`;
  return h + `</section>`;
}

// res = the note.html page; handle = the middleware's own request handler (keeps every access rule)
export async function notePage(context, res, handle) {
  const { request, env } = context, url = new URL(request.url), id = url.searchParams.get("id") || "";
  if (!id || !res.ok || !/text\/html/i.test(res.headers.get("Content-Type") || "")) return res;
  let n = null;
  try {
    const dataUrl = new URL("/data/notes.js?id=" + encodeURIComponent(id), url.origin);
    const sub = new Request(dataUrl, { method: "GET", headers: request.headers });
    const r = await handle({ request: sub, env, data: {}, waitUntil: context.waitUntil, next: () => env.ASSETS.fetch(sub) });
    if (r.ok) { const t = await r.text(), mark = "window.NOTES = ", i = t.indexOf(mark);
      if (i >= 0) n = (JSON.parse(t.slice(i + mark.length).trim().replace(/;\s*$/, "")) || {})[id] || null; }
  } catch (e) { return res; }

  const canonical = `${url.origin}/note?id=${encodeURIComponent(id)}`;
  const hidden = !n || n.soonLock || n.seriesLock;
  let inner = "", desc = "";
  if (!hidden) {
    try { inner = await clean(body(n)); } catch (e) { inner = ""; }
    desc = short(plain(n.intro) || plain(n.html) || plain(inner).replace(plain(n.title), "").trim());
  }
  const rw = new HTMLRewriter()
    .on("title", { element(el) { if (n && n.title) el.setInnerContent(n.title + " – SSCAspirants_Official"); } })
    .on('meta[name="description"]', { element(el) { if (desc) el.setAttribute("content", desc); } })
    .on("head", { element(el) { el.append(hidden ? `<meta name="robots" content="noindex">\n` : `<link rel="canonical" href="${esc(canonical)}">\n`, { html: true }); } })
    .on("article#note", { element(el) { if (inner) el.setInnerContent(inner, { html: true }); } });
  const out = rw.transform(res);
  const o = new Response(out.body, out);
  o.headers.delete("Content-Length");
  return o;
}
