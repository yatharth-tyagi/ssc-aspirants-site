// Animated notes (third editor): one shared player for the notes page, the Admin "Animation" editor and previews.
// A lesson is stored in data/anims/<id>.json:
//   { id, title, subject, chapter, updated, theme:{...}, slides:[ { layout, visual:{kind,...}, blocks:[...], badges:[...], cards:[...] } ] }
// Every text has an English and a Hindi version: { en, hi }. **bold** and ==highlight== work inside any text.
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tx = (o, lang) => { if (o == null) return ""; if (typeof o === "string") return o; return (lang === "hi" ? o.hi || o.en : o.en || o.hi) || ""; };
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/==(.+?)==/g, "<em>$1</em>").replace(/\n/g, "<br>");
  const T = (o, lang) => md(tx(o, lang));
  const uid = () => Math.random().toString(36).slice(2, 9);
  // pictures: full https links, files in assets/, or names of files uploaded in Admin (assets/uploads/<name>)
  const src = v => { v = String(v || "").trim(); if (!v) return ""; if (/^https:\/\//i.test(v)) return v; if (/^\/?assets\//.test(v)) return v.replace(/^\//, ""); if (/^[a-z0-9._-]+$/i.test(v)) return (window.AK_UPLOADS != null ? window.AK_UPLOADS : "assets/uploads/") + v; return ""; };
  const color = (v, d) => /^#[0-9a-f]{3,8}$/i.test(String(v || "")) ? v : d;

  const THEME = { bg: "#FFF9F1", ink: "#1A1640", muted: "#55537A", pri: "#4F3BD9", acc: "#FF7A1A", green: "#0F6B5B", gold: "#C9962B",
    font: "jakarta", strip: true, logo: "assets/logo.png", showLogo: true, wm: "logo", wmText: "sscaspirants-official.in", wmOpacity: 0.07, wmSize: 46, speed: 1 };
  const FONTS = { jakarta: "'Plus Jakarta Sans','Mukta',system-ui,sans-serif", poppins: "'Poppins','Hind',system-ui,sans-serif", inter: "'Inter','Mukta',system-ui,sans-serif", serif: "'Merriweather','Mukta',Georgia,serif" };
  const VISUALS = { book: "Book opens", scroll: "Scroll unrolls", parl: "Parliament + flag", chakra: "Ashoka Chakra", image: "My picture", none: "No picture" };
  const ANIMS = { up: "Rise up", fade: "Fade in", left: "Slide from left", right: "Slide from right", zoom: "Zoom in", flip: "Flip in", bounce: "Bounce" };
  const IMGANIMS = { zoom: "Zoom in", float: "Float", spin: "Spin in", fade: "Fade in", slide: "Slide in", kenburns: "Slow zoom" };
  const LAYOUTS = { split: "Text left, picture right", splitr: "Picture left, text right", center: "Picture on top", text: "Only text" };
  const BLOCKS = { kick: "Small label", h: "Heading", p: "Paragraph", list: "Points", note: "Highlight box", img: "Picture" };

  // ---------- styles (added once) ----------
  const CSS = `
.ak{--bg:#FFF9F1;--ink:#1A1640;--muted:#55537A;--pri:#4F3BD9;--acc:#FF7A1A;--green:#0F6B5B;--gold:#C9962B;--line:color-mix(in srgb,var(--pri) 14%,#fff);
 container-type:inline-size;position:relative;overflow:hidden;background:var(--bg);color:var(--ink);font:17px/1.55 var(--akf);border-radius:18px;border:1px solid var(--line);display:flex;flex-direction:column;isolation:isolate;text-align:left}
.ak *{box-sizing:border-box;min-width:0}
.ak-full{border-radius:0;border:0;min-height:100vh}
.ak-head{display:flex;align-items:center;gap:10px;padding:10px clamp(12px,3cqi,30px);border-bottom:1px solid var(--line);background:color-mix(in srgb,#fff 80%,transparent);position:relative;z-index:3}
.ak-logo{width:42px;height:42px;border-radius:50%;object-fit:cover;flex:none;box-shadow:0 3px 10px #C9962B40}
.ak-dt{font-weight:800;font-size:15px;flex:1}
.ak-seg{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:3px;background:#fff}
.ak-seg button{border:0;background:none;font:700 14px var(--akf);color:var(--muted);min-height:38px;min-width:56px;padding:0 10px;border-radius:999px;cursor:pointer}
.ak-seg button[aria-pressed=true]{background:var(--pri);color:#fff}
.ak-strip{height:4px;background:linear-gradient(90deg,#FF9933 0 33.3%,#fff 33.3% 66.6%,#138808 66.6%);position:relative;z-index:3}
.ak-wm{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;z-index:0}
.ak-wm div{display:flex;flex-direction:column;align-items:center;gap:10px;opacity:var(--wmo);transform:rotate(-12deg)}
.ak-wm img{width:calc(var(--wms) * 1cqi);aspect-ratio:1;object-fit:contain;filter:grayscale(.2)}
.ak-wm span{font-weight:800;font-size:clamp(18px,4cqi,40px);color:var(--ink);letter-spacing:.04em;white-space:nowrap}
.ak-stage{position:relative;z-index:1;flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:clamp(14px,3cqi,40px);align-items:center;width:100%;max-width:1220px;margin:0 auto;padding:clamp(14px,2.6cqi,32px)}
.ak-stage.l-splitr .ak-vis{order:-1}
.ak-stage.l-center,.ak-stage.l-text{grid-template-columns:1fr}
.ak-stage.l-center .ak-txt{text-align:center}.ak-stage.l-center .ak-txt p,.ak-stage.l-center .ak-txt ul{margin-inline:auto}
.ak-stage.l-center .ak-vis{--ku:min(1px,calc(100cqi / 620));order:-1;height:clamp(300px,40cqi,420px)}
.ak-stage.l-text .ak-txt{max-width:820px;margin:0 auto;width:100%}
.ak-txt .ak-kick{display:inline-flex;font-weight:700;font-size:14px;color:var(--pri);background:color-mix(in srgb,var(--pri) 11%,#fff);border-radius:999px;padding:5px 14px;margin:0 0 6px}
.ak-txt h2{border:0;padding:0;font-family:inherit;font-weight:800;font-size:clamp(28px,4.4cqi,48px);line-height:1.1;margin:8px 0 12px;letter-spacing:-.01em;text-wrap:balance;color:var(--ink)}
.ak-txt h2 em,.ak-txt p em,.ak-txt li em,.ak-card em{font-style:normal;color:var(--acc)}
.ak-txt p{margin:0 0 12px;color:var(--muted);max-width:56ch}
.ak-txt p b,.ak-txt li b{color:var(--ink)}
.ak-txt ul{margin:0 0 12px;padding-left:1.2em;color:var(--muted);max-width:56ch}.ak-txt li{margin:4px 0}
.ak-note{border-left:4px solid var(--acc);background:color-mix(in srgb,var(--acc) 10%,#fff);border-radius:10px;padding:10px 14px;margin:0 0 12px;color:var(--ink)}
.ak-bimg{display:block;max-width:100%;max-height:260px;border-radius:12px;margin:0 0 12px;box-shadow:0 8px 24px #1A164020}
.ak-bimg+small{display:block;margin:-6px 0 12px;color:var(--muted);font-size:13px}
.ak-rv{opacity:0}
.ak.play .ak-rv{animation:var(--an,ak-up) .65s cubic-bezier(.2,.8,.3,1) forwards;animation-delay:var(--d,0s)}
@keyframes ak-up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes ak-fade{from{opacity:0}to{opacity:1}}
@keyframes ak-left{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}
@keyframes ak-right{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}
@keyframes ak-zoom{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:none}}
@keyframes ak-flip{from{opacity:0;transform:perspective(700px) rotateX(70deg)}to{opacity:1;transform:none}}
@keyframes ak-bounce{0%{opacity:0;transform:scale(.4)}60%{opacity:1;transform:scale(1.08)}to{opacity:1;transform:none}}
.ak.paused,.ak.paused *{animation-play-state:paused!important}
.ak-vis{--ku:min(1px,calc(100cqi / 1150));position:relative;height:clamp(360px,46cqi,480px);display:grid;place-items:center;perspective:1400px}
.ak-glow{position:absolute;width:62%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--gold) 25%,transparent) 0,transparent 65%)}
.ak-sym{position:absolute;inset:0 0 var(--cardsH,110px);display:grid;place-items:center}
.ak-vis.nocards .ak-sym{inset:0}
.ak-em{width:46px;height:46px;border-radius:50%;border:3px solid var(--gold);display:grid;place-items:center;color:var(--gold);font-weight:800;font-size:13px}
.ak-fd{opacity:0}.ak.play .ak-fd{animation:ak-fade .8s ease forwards;animation-delay:var(--d,0s)}
/* book */
.ak-book{position:relative;width:min(190px,22cqi);aspect-ratio:3/4;transform-style:preserve-3d;transform:translateY(120%) rotateX(20deg) rotateY(-30deg);opacity:0}
.ak.play .ak-book{animation:ak-rise 2.4s cubic-bezier(.2,.8,.25,1) forwards,ak-bob 5s ease-in-out 2.4s infinite}
@keyframes ak-rise{60%{opacity:1}to{opacity:1;transform:translateY(0) rotateX(12deg) rotateY(-18deg)}}
@keyframes ak-bob{0%,100%{transform:translateY(0) rotateX(12deg) rotateY(-18deg)}50%{transform:translateY(-10px) rotateX(8deg) rotateY(-10deg)}}
.ak-pages{position:absolute;inset:0;border-radius:4px 10px 10px 4px;background:repeating-linear-gradient(90deg,#fff 0 3px,#F1EBDD 3px 4px);transform:translateZ(-2px);box-shadow:20px 30px 50px color-mix(in srgb,var(--pri) 30%,transparent)}
.ak-p1{position:absolute;inset:4px 4px 4px 0;border-radius:2px 8px 8px 2px;background:#FFFDF7;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12px;gap:8px;transform:translateZ(1px);font-size:clamp(12px,1.8cqi,15px);line-height:1.3}
.ak-cover{position:absolute;inset:0;border-radius:4px 10px 10px 4px;transform-origin:0 50%;transform-style:preserve-3d;transform:translateZ(3px)}
.ak.play .ak-cover{animation:ak-open 1.5s cubic-bezier(.5,.05,.2,1) 2.5s forwards}
@keyframes ak-open{to{transform:translateZ(3px) rotateY(-150deg)}}
.ak-cover>div{position:absolute;inset:0;border-radius:inherit;backface-visibility:hidden}
.ak-cf{background:linear-gradient(135deg,var(--pri),color-mix(in srgb,var(--pri) 55%,#000));box-shadow:inset 10px 0 0 #00000030,inset 0 0 0 3px #F5C45155;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#F5C451;text-align:center;padding:12px}
.ak-cf .ak-em{border-color:#F5C451;color:#F5C451}.ak-cf b{font-size:clamp(11px,1.7cqi,15px);letter-spacing:.06em;line-height:1.3}
.ak-cbk{transform:rotateY(180deg);background:color-mix(in srgb,var(--pri) 12%,#fff)}
/* scroll */
.ak-scr{position:relative;width:min(300px,36cqi);display:flex;flex-direction:column;align-items:center}
.ak-rod{width:108%;height:22px;border-radius:11px;background:linear-gradient(#B8861F,#F5C451 45%,#9C6E14);box-shadow:0 6px 12px #0003;position:relative;z-index:2}
.ak-paper{width:100%;height:0;overflow:hidden;background:linear-gradient(90deg,#F3E3BD,#FFF6DD 20%,#FFF6DD 80%,#F3E3BD);box-shadow:inset 0 8px 10px -8px #0004,inset 0 -8px 10px -8px #0004;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:0 18px}
.ak.play .ak-paper{animation:ak-unroll 2.2s cubic-bezier(.4,.1,.2,1) .6s forwards}
@keyframes ak-unroll{to{height:230px}}
.ak-paper i{font-style:italic;font-family:Georgia,serif;color:#5B4A1E;font-size:15px}.ak-paper b{font-size:18px;line-height:1.25}
/* parliament */
.ak-parl svg{width:min(360px,44cqi);height:auto;overflow:visible}
.ak-draw{stroke-dasharray:var(--l);stroke-dashoffset:var(--l)}
.ak.play .ak-draw{animation:ak-draw 1.8s ease var(--d) forwards}
@keyframes ak-draw{to{stroke-dashoffset:0}}
.ak-flag{transform:translateY(120px);transform-box:fill-box}
.ak.play .ak-flag{animation:ak-hoist 2s cubic-bezier(.3,.8,.3,1) 3.6s forwards}
@keyframes ak-hoist{to{transform:translateY(0)}}
.ak-wave{transform-origin:0 50%;transform-box:fill-box}
.ak.play .ak-wave{animation:ak-wv 1.6s ease-in-out 5.6s infinite alternate}
@keyframes ak-wv{to{transform:skewY(-4deg) scaleX(.94)}}
/* chakra */
.ak-chk{position:relative;width:min(240px,30cqi);aspect-ratio:1;display:grid;place-items:center}
.ak-chk svg{position:absolute;inset:0;width:100%;height:100%;opacity:0;transform:scale(.2) rotate(-180deg)}
.ak.play .ak-chk svg{animation:ak-spinin 2.2s cubic-bezier(.2,.8,.25,1) forwards,ak-turn 18s linear 2.2s infinite}
@keyframes ak-spinin{70%{opacity:1}to{opacity:1;transform:scale(1) rotate(0)}}
@keyframes ak-turn{to{transform:rotate(360deg)}}
.ak-mid{position:relative;z-index:2;width:46%;aspect-ratio:1;border-radius:50%;background:#fff;box-shadow:0 10px 24px #00008030;display:grid;place-items:center;text-align:center;padding:8px;font-weight:800;font-size:clamp(11px,1.6cqi,13.5px);line-height:1.2;color:#000080}
/* own picture */
.ak-pic{display:flex;flex-direction:column;align-items:center;gap:10px;max-width:90%}
.ak-pic img{max-width:100%;max-height:300px;border-radius:16px;box-shadow:0 18px 40px color-mix(in srgb,var(--pri) 25%,transparent);opacity:0}
.ak-pic b{font-size:15px;text-align:center}
.ak.play .ak-pic img.i-zoom{animation:ak-zoom 1.2s cubic-bezier(.2,.8,.3,1) .3s forwards}
.ak.play .ak-pic img.i-fade{animation:ak-fade 1.4s ease .3s forwards}
.ak.play .ak-pic img.i-slide{animation:ak-right 1.1s cubic-bezier(.2,.8,.3,1) .3s forwards}
.ak.play .ak-pic img.i-spin{animation:ak-spinin 1.6s cubic-bezier(.2,.8,.25,1) .2s forwards}
.ak.play .ak-pic img.i-float{animation:ak-zoom 1s ease .3s forwards,ak-flt 4s ease-in-out 1.3s infinite}
.ak.play .ak-pic img.i-kenburns{animation:ak-fade 1s ease .2s forwards,ak-kb 14s ease-out 1.2s forwards}
@keyframes ak-flt{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes ak-kb{to{transform:scale(1.12)}}
/* badges and cards */
.ak-badge{position:absolute;left:50%;top:42%;padding:7px 12px;border-radius:13px;background:#fff;border:1px solid var(--line);font-weight:800;font-size:13px;color:var(--pri);box-shadow:0 5px 0 color-mix(in srgb,var(--pri) 22%,#fff),0 12px 22px color-mix(in srgb,var(--pri) 15%,transparent);opacity:0;transform:translate(-50%,-50%) scale(.3);white-space:nowrap;z-index:3}
.ak-badge.c-green{color:var(--green);box-shadow:0 5px 0 color-mix(in srgb,var(--green) 22%,#fff),0 12px 22px color-mix(in srgb,var(--green) 13%,transparent)}
.ak-badge.c-acc{color:var(--acc);box-shadow:0 5px 0 color-mix(in srgb,var(--acc) 25%,#fff),0 12px 22px color-mix(in srgb,var(--acc) 13%,transparent)}
.ak.play .ak-badge{animation:ak-fly .9s cubic-bezier(.3,1.4,.5,1) forwards;animation-delay:var(--d)}
@keyframes ak-fly{to{opacity:1;transform:translate(-50%,-50%) translate(calc(var(--x) * var(--ku)),calc(var(--y) * var(--ku))) scale(1)}}
.ak-cards{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:8px}
.ak-card{font-weight:600;font-size:13.5px;line-height:1.35;color:var(--ink);background:#fff;border-radius:14px;padding:10px 10px 12px;min-height:72px;box-shadow:0 5px 0 color-mix(in srgb,var(--pri) 15%,#fff),0 12px 24px color-mix(in srgb,var(--pri) 12%,transparent);opacity:0;transform:translateY(30px) rotateX(40deg)}
.ak-card i{display:block;font-style:normal;font-size:11.5px;font-weight:700;color:var(--acc);margin-bottom:3px}
.ak.play .ak-card{animation:ak-card .7s cubic-bezier(.3,1.3,.5,1) forwards;animation-delay:var(--d)}
@keyframes ak-card{to{opacity:1;transform:none}}
/* progress and controls */
.ak-prog{height:4px;background:var(--line);position:relative;z-index:3}.ak-prog i{display:block;height:100%;width:0;background:var(--acc)}
.ak.play .ak-prog i{animation:ak-pr var(--dur) linear forwards}
@keyframes ak-pr{to{width:100%}}
.ak-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;padding:12px;border-top:1px solid var(--line);background:color-mix(in srgb,#fff 90%,transparent);position:relative;z-index:3}
.ak-full .ak-bar{position:sticky;bottom:0}
.ak-cb{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border-radius:14px;border:0;font:700 15px var(--akf);cursor:pointer;background:#fff;color:var(--pri);box-shadow:inset 0 0 0 2px var(--line),0 4px 0 var(--line)}
.ak-cb:disabled{opacity:.45;cursor:default}
.ak-cb.ak-main{background:var(--pri);color:#fff;box-shadow:0 5px 0 color-mix(in srgb,var(--pri) 60%,#000)}
.ak-cb:not(:disabled):active{transform:translateY(4px);box-shadow:none}
.ak-cnt{font-weight:700;color:var(--muted);min-width:70px;text-align:center}
.ak-dots{display:flex;flex-wrap:wrap;gap:5px;flex-basis:100%;justify-content:center}
.ak-dots button{width:9px;height:9px;padding:0;border:0;border-radius:50%;background:var(--line);cursor:pointer}
.ak-dots button[aria-current=true]{background:var(--acc);width:20px;border-radius:5px}
.ak button:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.ak.hi{font-family:'Mukta',var(--akf)}
@container (max-width:760px){.ak-stage{grid-template-columns:1fr}.ak-vis{--ku:min(1px,calc(100cqi / 620))}.ak-stage.l-splitr .ak-vis{order:0}}
@container (max-width:560px){.ak-vis{height:330px;margin-bottom:var(--cardsH2,170px)}.ak-vis.nocards{margin-bottom:0}.ak-sym{inset:0}.ak-cards{grid-template-columns:repeat(2,minmax(0,1fr));bottom:calc(-1 * var(--cardsH2,170px))}.ak-badge{font-size:11px;padding:5px 8px}.ak-book{width:122px}.ak-scr{width:220px}.ak-chk{width:170px}.ak-parl svg{width:250px}.ak-dt{font-size:14px}}
@media (prefers-reduced-motion:reduce){.ak *,.ak *::before{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important}}`;
  function addCss() { if (document.getElementById("ak-css")) return; const s = document.createElement("style"); s.id = "ak-css"; s.textContent = CSS; document.head.appendChild(s); }

  const chakra = () => '<circle r="92" fill="none" stroke="#000080" stroke-width="8"/><circle r="14" fill="#000080"/>' + Array.from({ length: 24 }, (_, i) => `<line x1="0" y1="0" x2="0" y2="-88" stroke="#000080" stroke-width="3" transform="rotate(${i * 15})"/><circle cx="0" cy="-90" r="3.5" fill="#000080" transform="rotate(${i * 15 + 7.5})"/>`).join("");

  function visualHTML(v, lang, th) {
    v = v || { kind: "none" };
    const a = T(v.text, lang), b = T(v.sub, lang), em = esc(v.emblem || "भारत");
    switch (v.kind) {
      case "book": return `<div class="ak-book"><div class="ak-pages"></div><div class="ak-p1"><span class="ak-em">${em}</span><b class="ak-fd" style="--d:3.9s">${a}</b></div><div class="ak-cover"><div class="ak-cf"><span class="ak-em">${em}</span><b>${b || a}</b></div><div class="ak-cbk"></div></div></div>`;
      case "scroll": return `<div class="ak-scr"><div class="ak-rod"></div><div class="ak-paper">${b ? `<i class="ak-fd" style="--d:2.4s">${b}</i>` : ""}<b class="ak-fd" style="--d:3.2s">${a}</b><span class="ak-em ak-fd" style="--d:3.8s">${em}</span></div><div class="ak-rod"></div></div>`;
      case "parl": { const p = th.pri, g = th.gold; return `<div class="ak-parl"><svg viewBox="0 0 360 260" role="presentation">
        <ellipse class="ak-draw" style="--l:820;--d:.3s" cx="180" cy="210" rx="150" ry="26" fill="none" stroke="${p}" stroke-width="3"/>
        <path class="ak-draw" style="--l:900;--d:.8s" d="M40 205V150Q180 118 320 150V205" fill="${p}10" stroke="${p}" stroke-width="3"/>
        <g class="ak-draw" style="--l:60;--d:1.6s" stroke="${p}" stroke-width="3"><path d="M64 147v58M94 142v63M124 138v67M154 136v69M184 135v70M214 136v69M244 138v67M274 142v63M304 147v58"/></g>
        <path class="ak-draw" style="--l:260;--d:2.2s" d="M128 134Q180 70 232 134" fill="${g}40" stroke="${g}" stroke-width="3"/>
        <line class="ak-draw" style="--l:120;--d:2.8s" x1="180" y1="98" x2="180" y2="-10" stroke="#55537A" stroke-width="3"/>
        <g class="ak-flag"><g class="ak-wave"><rect x="182" y="-8" width="66" height="14" fill="#FF9933"/><rect x="182" y="6" width="66" height="14" fill="#fff" stroke="#eee"/><rect x="182" y="20" width="66" height="14" fill="#138808"/><circle cx="215" cy="13" r="5" fill="none" stroke="#000080" stroke-width="1.5"/></g></g>
        <text class="ak-fd" style="--d:5.2s" x="180" y="250" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">${esc(tx(v.text, lang))}</text></svg></div>`; }
      case "chakra": return `<div class="ak-chk"><svg viewBox="-100 -100 200 200" role="presentation">${chakra()}</svg><div class="ak-mid ak-fd" style="--d:2.6s">${a}</div></div>`;
      case "image": { const u = src(v.img); return u ? `<div class="ak-pic"><img class="i-${esc(IMGANIMS[v.anim] ? v.anim : "zoom")}" src="${esc(u)}" alt="${esc(tx(v.alt || v.text, lang))}">${a ? `<b class="ak-fd" style="--d:1.4s">${a}</b>` : ""}</div>` : ""; }
      default: return "";
    }
  }

  // Timeline: each block appears after the one before it (or at its own time, if one is typed in the editor)
  function slideHTML(sl, deck, lang) {
    const th = { ...THEME, ...(deck.theme || {}) }, sp = Math.max(.3, +th.speed || 1);
    const vk = (sl.visual || {}).kind || "none", hasVis = vk !== "none" && sl.layout !== "text";
    // two timelines run side by side: the text on the left, and the picture → badges → cards on the right
    let t = 0.2; const at = (o, step) => { const d = o && o.at !== "" && o.at != null && !isNaN(+o.at) ? +o.at : t; t = d + step; return d / sp; };
    const read = b => { const n = tx(b.text, lang).length; return b.type === "kick" ? 1.4 : b.type === "h" ? 2.0 : Math.max(1.8, Math.min(5, 1 + n / 45)); };
    const blocks = (sl.blocks || []).map(b => {
      const an = ANIMS[b.anim] ? b.anim : "up", st = `style="--d:${at(b, read(b)).toFixed(2)}s;--an:ak-${an}"`;
      switch (b.type) {
        case "kick": return `<span class="ak-kick ak-rv" ${st}>${T(b.text, lang)}</span>`;
        case "h": return `<h2 class="ak-rv" ${st}>${T(b.text, lang)}</h2>`;
        case "list": return `<ul class="ak-rv" ${st}>${tx(b.text, lang).split(/\n+/).filter(Boolean).map(x => `<li>${md(x)}</li>`).join("")}</ul>`;
        case "note": return `<div class="ak-note ak-rv" ${st}>${T(b.text, lang)}</div>`;
        case "img": { const u = src(b.img); return u ? `<div class="ak-rv" ${st}><img class="ak-bimg" src="${esc(u)}" alt="${esc(tx(b.text, lang))}">${tx(b.text, lang) ? `<small>${T(b.text, lang)}</small>` : ""}</div>` : ""; }
        default: return `<p class="ak-rv" ${st}>${T(b.text, lang)}</p>`;
      }
    }).join("");
    const tText = t; t = hasVis ? (vk === "image" ? 1.6 : vk === "parl" ? 5.6 : 3.2) : 0;
    const bs = hasVis ? (sl.badges || []).filter(b => tx(b.text, lang)) : [], n = bs.length;
    // badges sit on an arc around the picture: left side → over the top → right side
    const badges = bs.map((b, i) => { const a = Math.PI * (0.88 + 1.24 * (n === 1 ? .5 : i / (n - 1))), x = Math.round(Math.cos(a) * 235), y = Math.round(Math.sin(a) * 175 - 35);
      return `<span class="ak-badge c-${esc(b.color || "pri")}" style="--x:${x};--y:${y};--d:${at(b, .45).toFixed(2)}s">${T(b.text, lang)}</span>`; }).join("");
    const cs = hasVis ? (sl.cards || []).filter(c => tx(c.text, lang)) : []; if (n) t += .3;
    const cards = cs.length ? `<div class="ak-cards" style="--n:${Math.min(4, cs.length)}">${cs.map(c => `<div class="ak-card" style="--d:${at(c, .8).toFixed(2)}s">${tx(c.tag, lang) ? `<i>${T(c.tag, lang)}</i>` : ""}${T(c.text, lang)}</div>`).join("")}</div>` : "";
    const rows = Math.ceil(cs.length / 2);
    const vis = hasVis ? `<section class="ak-vis${cs.length ? "" : " nocards"}" style="--cardsH:${cs.length > 4 ? 200 : 110}px;--cardsH2:${rows * 86}px" aria-hidden="true"><div class="ak-glow"></div><div class="ak-sym">${visualHTML(sl.visual, lang, th)}</div>${badges}${cards}</section>` : "";
    const dur = Math.max(4, Math.max(t, tText) + 1.2) / sp;
    return { html: `<main class="ak-stage l-${esc(LAYOUTS[sl.layout] ? sl.layout : "split")}"><section class="ak-txt" aria-live="polite">${blocks}</section>${vis}</main>`, dur };
  }

  // ---------- the player ----------
  function player(deck, host, opt) {
    opt = opt || {}; addCss();
    const th = { ...THEME, ...(deck.theme || {}) };
    let lang = opt.lang || "en"; if (!opt.lang) try { lang = localStorage.getItem("ssc-slide-lang") === "hi" ? "hi" : "en"; } catch (e) {}
    let cur = Math.max(0, Math.min(opt.start || 0, (deck.slides || []).length - 1)), state = "playing", t0 = 0, used = 0, timer = null, dur = 10;
    const root = document.createElement("div"); root.className = "ak" + (opt.full ? " ak-full" : "");
    const vars = { "--bg": color(th.bg, THEME.bg), "--ink": color(th.ink, THEME.ink), "--muted": color(th.muted, THEME.muted), "--pri": color(th.pri, THEME.pri), "--acc": color(th.acc, THEME.acc), "--green": color(th.green, THEME.green), "--gold": color(th.gold, THEME.gold),
      "--akf": FONTS[th.font] || FONTS.jakarta, "--wmo": Math.max(0, Math.min(.4, +th.wmOpacity || 0)), "--wms": Math.max(10, Math.min(90, +th.wmSize || 46)) };
    for (const k in vars) root.style.setProperty(k, vars[k]);
    const logo = src(th.logo) || "assets/logo.png", N = (deck.slides || []).length;
    const L = { en: { back: "Back", next: "Next", play: "Play", pause: "Pause", replay: "Replay" }, hi: { back: "पीछे", next: "आगे", play: "चलाएँ", pause: "रोकें", replay: "फिर से" } };
    root.innerHTML = `${th.wm && th.wm !== "none" ? `<div class="ak-wm" aria-hidden="true"><div>${th.wm !== "text" ? `<img src="${esc(logo)}" alt="">` : ""}${th.wm !== "logo" && th.wmText ? `<span>${esc(th.wmText)}</span>` : ""}</div></div>` : ""}
      <header class="ak-head">${th.showLogo !== false ? `<img class="ak-logo" src="${esc(logo)}" alt="SSC Aspirants Official logo" width="42" height="42">` : ""}<div class="ak-dt"></div>
      <div class="ak-seg" role="group" aria-label="Language"><button type="button" data-l="en">English</button><button type="button" data-l="hi" lang="hi">हिंदी</button></div></header>
      ${th.strip !== false ? '<div class="ak-strip"></div>' : ""}<div class="ak-host"></div><div class="ak-prog" aria-hidden="true"><i></i></div>
      <nav class="ak-bar" aria-label="Slide controls"><button class="ak-cb" type="button" data-a="back">← <span></span></button><button class="ak-cb ak-main" type="button" data-a="pp"><span class="ic"></span> <span class="tx"></span></button><span class="ak-cnt"></span><button class="ak-cb" type="button" data-a="next"><span></span> →</button>
      ${N > 1 ? `<div class="ak-dots">${deck.slides.map((s, i) => `<button type="button" data-go="${i}" aria-label="Slide ${i + 1}"></button>`).join("")}</div>` : ""}</nav>`;
    host.innerHTML = ""; host.appendChild(root);
    const $ = s => root.querySelector(s);
    function btns() { const l = L[lang]; root.querySelector('[data-a="back"] span').textContent = l.back; root.querySelector('[data-a="next"] span').textContent = l.next;
      $('[data-a="pp"] .ic').textContent = state === "playing" ? "❚❚" : state === "done" ? "↻" : "▶"; $('[data-a="pp"] .tx').textContent = state === "playing" ? l.pause : state === "done" ? l.replay : l.play;
      $('[data-a="back"]').disabled = cur === 0; $('[data-a="next"]').disabled = cur >= N - 1; $(".ak-cnt").textContent = (cur + 1) + " / " + N;
      root.querySelectorAll("[data-l]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.l === lang)));
      root.querySelectorAll("[data-go]").forEach(b => b.setAttribute("aria-current", String(+b.dataset.go === cur))); }
    function arm(ms) { clearTimeout(timer); timer = setTimeout(() => { state = "done"; btns(); }, ms); }
    function start() { root.classList.remove("play", "paused"); void root.offsetWidth; root.classList.add("play"); state = "playing"; used = 0; t0 = performance.now(); arm(dur * 1000); btns(); }
    function draw(keepState) {
      if (!N) { $(".ak-host").innerHTML = `<p style="padding:30px;text-align:center">No slides yet.</p>`; return; }
      const r = slideHTML(deck.slides[cur], deck, lang); dur = r.dur; root.style.setProperty("--dur", dur + "s");
      $(".ak-host").innerHTML = r.html; $(".ak-dt").innerHTML = T(deck.title, lang);
      root.classList.toggle("hi", lang === "hi"); root.lang = lang;
      if (opt.onSlide) opt.onSlide(cur); if (keepState === "still") { root.classList.remove("paused"); root.classList.add("play"); root.querySelectorAll("*").forEach(e => e.getAnimations && e.getAnimations().forEach(a => { try { a.finish(); } catch (x) {} })); state = "done"; btns(); return; }
      start();
    }
    root.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.l) { if (b.dataset.l === lang) return; lang = b.dataset.l; try { localStorage.setItem("ssc-slide-lang", lang); } catch (er) {} draw(); return; }
      if (b.dataset.go) { cur = +b.dataset.go; draw(); return; }
      const a = b.dataset.a;
      if (a === "back" && cur > 0) { cur--; draw(); }
      if (a === "next" && cur < N - 1) { cur++; draw(); }
      if (a === "pp") { if (state === "playing") { root.classList.add("paused"); used += performance.now() - t0; clearTimeout(timer); state = "paused"; }
        else if (state === "paused") { root.classList.remove("paused"); t0 = performance.now(); arm(Math.max(0, dur * 1000 - used)); state = "playing"; } else start(); btns(); }
    });
    draw(opt.still ? "still" : undefined);
    return { go(i) { cur = Math.max(0, Math.min(i, N - 1)); draw(); }, replay: start, get cur() { return cur; }, setLang(l) { lang = l; draw(); }, el: root, destroy() { clearTimeout(timer); host.innerHTML = ""; } };
  }

  // ---------- starting points for the editor ----------
  const L2 = (en, hi) => ({ en, hi: hi || "" });
  const newSlide = (kind) => {
    const b = (type, en, hi) => ({ id: uid(), type, text: L2(en, hi), anim: "up" });
    if (kind === "text") return { id: uid(), layout: "text", visual: { kind: "none" }, blocks: [b("h", "Heading", "शीर्षक"), b("p", "Write a full sentence here.", "यहाँ पूरा वाक्य लिखें।")], badges: [], cards: [] };
    return { id: uid(), layout: "split", visual: { kind: kind || "book", text: L2("Chapter name", "अध्याय का नाम"), sub: L2("", ""), emblem: "भारत", anim: "zoom", img: "" },
      blocks: [b("kick", "Subject · Chapter", "विषय · अध्याय"), b("h", "Slide heading", "स्लाइड का शीर्षक"), b("p", "Write a full sentence here.", "यहाँ पूरा वाक्य लिखें।")], badges: [], cards: [] };
  };
  const newDeck = title => ({ title: L2(title || "New lesson", ""), theme: { ...THEME }, slides: [newSlide("book")] });

  window.AnimKit = { player, slideHTML, newSlide, newDeck, uid, THEME, FONTS, VISUALS, ANIMS, IMGANIMS, LAYOUTS, BLOCKS, tx, src, addCss };
})();
