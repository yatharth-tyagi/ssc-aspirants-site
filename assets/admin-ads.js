// SSCAspirants_Official – Admin → Website → Ads: Google AdSense settings (data/site.js → SITE.ads, read by assets/ads.js
// and by /ads.txt). Ads never show on tests, results, practice, quizzes, the typing test or in the middle of notes.
(function () {
  const A = () => window.AdminAPI, $ = id => document.getElementById(id);
  const PLACES = [["home", "Home – below the exam cards and above Instagram"], ["notes", "Notes list – below the subjects"], ["noteEnd", "End of a chapter – after the notes finish (never in between)"],
    ["series", "Test Series – between the exams and the latest tests"], ["exams", "Exam pages – at the end of the page"], ["jobs", "Jobs Update – at the end of the page"],
    ["free", "Free resources pages – at the end, above the guide"], ["blog", "Blog – after the article"]];
  function draw() {
    const { E, D } = A(), c = $("adsCard"), S = D.SITE.ads || {}, P = S.places || {}, mode = S.mode || "off";
    c.innerHTML = `<div class="sec-head"><h2>Ads (Google AdSense)</h2><p>Ads never show during tests, on results, practice, quizzes, the typing test, account pages, or in the middle of notes. At most two ads on a page.</p></div>
      <div class="form">
        <fieldset class="f wide" style="border:0;padding:0;margin:0"><legend style="font-weight:700;margin-bottom:6px">Ads are</legend>
          ${[["off", "Off – no AdSense code on the website"], ["review", "Getting approved – AdSense code on the website so Google can check it, no ads shown"], ["on", "On – ads show in the places ticked below"]]
            .map(([v, l]) => `<label class="ck2" style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="radio" name="adMode" value="${v}"${mode === v ? " checked" : ""}> ${E(l)}</label>`).join("")}</fieldset>
        <label class="f">Publisher ID<input id="adPub" value="${E(S.pub || "")}" placeholder="ca-pub-1234567890123456" autocomplete="off"></label>
        <label class="f">Ad unit ID (data-ad-slot)<input id="adSlot" value="${E(S.slot || "")}" placeholder="1234567890" inputmode="numeric" autocomplete="off"></label>
      </div>
      <h3 style="margin:16px 0 6px;font-size:1rem">Places for ads</h3>
      <div class="form">${PLACES.map(([k, l]) => `<label class="f ck2"><input type="checkbox" data-adp="${k}"${P[k] !== false ? " checked" : ""}> ${E(l)}</label>`).join("")}</div>
      <p class="muted" style="font-size:.86rem;margin:12px 0">Your publisher ID is in AdSense → Account → Account information. The ad unit ID comes from AdSense → Ads → By ad unit → Display ads. After you save, <a href="/ads.txt" target="_blank" rel="noopener">yoursite/ads.txt</a> shows your ID for Google.</p>
      <div class="bar"><button class="btn btn-pri" type="button" id="adSave">Save ads settings</button></div>`;
  }
  function init() {
    const web = document.querySelector('section[data-p="website"]'); if (!web || $("adsCard") || A().isTeacher()) return;
    const after = $("accCard") || $("npCard"); if (!after) return;
    after.insertAdjacentHTML("afterend", `<div class="card" id="adsCard"></div>`); draw();
    $("adsCard").addEventListener("click", async e => {
      if (!e.target.closest("#adSave")) return;
      const { D, say, save } = A(), c = $("adsCard");
      const mode = (c.querySelector('input[name="adMode"]:checked') || {}).value || "off";
      let pub = $("adPub").value.trim().replace(/\s+/g, ""); if (pub && !pub.startsWith("ca-")) pub = "ca-" + pub;
      const slot = $("adSlot").value.replace(/\D/g, "");
      if (mode !== "off" && !/^ca-pub-\d{10,20}$/.test(pub)) return say("Please type your publisher ID, like ca-pub-1234567890123456.", "err");
      if (mode === "on" && !slot) return say("Please type the ad unit ID (numbers only) to show ads.", "err");
      const places = {}; c.querySelectorAll("[data-adp]").forEach(i => places[i.dataset.adp] = i.checked);
      D.SITE.ads = { mode, pub, slot, places };
      try { say("Saving…", "info", true); await save("SITE"); say(mode === "on" ? "Ads are on. They appear within a few minutes." : mode === "review" ? "AdSense code is on the website. Now ask Google to review the site." : "Ads are off.", "ok"); draw(); }
      catch (er) { say("Could not save: " + er.message, "err"); }
    });
  }
  window.AdminAds = { init };
})();
