// SSCAspirants_Official – Google AdSense ads (Admin → Website → Ads). Loaded by site.js only on pages where ads are
// allowed. Never on test screens, results, practice, quizzes, typing test, account pages or the admin – and never in
// the middle of notes: on a chapter page the only place is after the notes end.
// Modes: "off" = nothing · "review" = AdSense code on the site so Google can check it, no ad boxes · "on" = ads show.
(function () {
  const A = (window.SITE || {}).ads || {};
  const pub = String(A.pub || "").trim().replace(/^(ca-)?/, "ca-");
  if (!/^ca-pub-\d{10,20}$/.test(pub) || !(A.mode === "review" || A.mode === "on")) return;
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  const dp = document.body.dataset.page || "";
  // which ad place is this page? (Admin can switch each place on or off)
  const FREE = /^(free|calendar|papers|exam-guide|cutoffs|physical-test|age-calculator|salary-calculator|current-affairs|gk|vocab|formulas|study-planner|page)$/;
  const place = page === "home" || dp === "home" ? "home" : page === "notes" ? "notes" : page === "note" ? "noteEnd" : page === "series" || page === "mock-tests" ? "series"
    : page === "exam" || /^(ssc-|delhi-police-)/.test(page) ? "exams" : page === "jobs" ? "jobs" : page === "blog" ? "blog" : FREE.test(page) ? "free" : "";
  if (!place) return;
  const P = Object.assign({ home: true, notes: true, noteEnd: true, series: true, exams: true, jobs: true, free: true, blog: true }, A.places || {});
  if (P[place] === false) return;

  // the AdSense code (also needed while Google reviews the site)
  const m = document.createElement("meta"); m.name = "google-adsense-account"; m.content = pub; document.head.appendChild(m);
  const s = document.createElement("script"); s.async = true; s.crossOrigin = "anonymous";
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(pub); document.head.appendChild(s);
  if (A.mode !== "on") return;
  const slot = String(A.slot || "").replace(/\D/g, ""); if (!slot) return;

  const $ = q => document.querySelector(q);
  let count = 0; const MAX = 2;
  function box() {
    const w = document.createElement("aside"); w.className = "ad-box"; w.setAttribute("aria-label", "Advertisement");
    w.innerHTML = `<span class="ad-lbl">Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="${pub}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    return w;
  }
  function put(where, how) { if (!where || count >= MAX || where.dataset.adDone) return; where.dataset.adDone = 1; const b = box();
    if (how === "after") where.after(b); else if (how === "append") where.appendChild(b); else where.before(b);
    count++; try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} }
  const guide = () => $("main .card.guide");
  function place1() {
    if (place === "home") { const ex = $("main [data-exams]"); put(ex && ex.closest("section"), "after"); put($("main section.ig"), "before"); }
    else if (place === "notes") put($("main .notes-wrap"), "after");
    else if (place === "series") { const ex = $("#exSec"); put(ex, "after"); }
    else if (place === "exams") { const c = $("#content"); if (c && c.children.length > 1) put(c, "append"); }
    else if (place === "jobs") put(guide(), "before");
    else if (place === "blog" || place === "free") put(guide(), "before");
    else if (place === "noteEnd") {
      // only after a chapter's notes end – never inside the notes, never on a chapter without notes
      const id = new URLSearchParams(location.search).get("id"), n = (window.NOTES || {})[id];
      if (!n || n.soonLock || n.seriesLock) return; const art = $("#note"); if (art && art.querySelector(".pager")) put(art, "after");
    }
  }
  // pages draw their content with scripts – wait for it
  let tries = 0; const t = setInterval(() => { place1(); if (count >= (place === "home" ? 2 : 1) || ++tries > 20) clearInterval(t); }, 400);
})();
