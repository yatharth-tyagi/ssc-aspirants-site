// SSCAspirants_Official – opens the right place in Admin from the "＋ Add / ✎ Edit" buttons on the student pages.
//   admin.html?go=newtest&exam=cgl&tier=t1&type=Full%20mock%20test   new test, already set for that exam / tier / type
//   admin.html?go=test&id=…        edit that test          admin.html?go=note&id=…       edit those notes
//   admin.html?go=newnote&subject=…  new chapter notes     admin.html?go=free&sec=…|page=…&new=1|id=…   a Free pages section
//   admin.html?go=tab&t=jobs       open an Admin tab (&w=exams: a Website sub-section)
//   admin.html?go=series&exam=gd   Test series, opened on that exam (its series, tests and notes)
(function () {
  const q = new URLSearchParams(location.search), go = q.get("go");
  if (!go) return;
  document.addEventListener("ssc-admin-ready", async () => {
    const A = window.AdminAPI; if (!A) return;
    const clean = () => { const u = new URL(location.href); ["go", "exam", "tier", "type", "id", "subject", "sec", "page", "new", "t", "w"].forEach(k => u.searchParams.delete(k)); history.replaceState(null, "", u); };
    clean();
    try {
      if (go === "newtest") A.newTest({ exam: q.get("exam") || "", tier: q.get("tier") || "", type: q.get("type") || "Full mock test" });
      else if (go === "test") { if (!A.editTest(q.get("id") || "")) { A.openTab("tests"); A.say("That test was not found.", "err"); } }
      else if (go === "note") A.openNote(q.get("id") || "", q.get("exam") || "");
      else if (go === "series") { A.openTab("series"); if (window.AdminSeries && AdminSeries.openExam) await AdminSeries.openExam(q.get("exam") || ""); }
      else if (go === "newnote") { const sid = q.get("subject") || ((A.D.SUBJECTS || [])[0] || {}).id; if (sid) A.newChapter(sid, ""); else A.openTab("notes"); }
      else if (go === "free") { A.openTab("free"); if (window.AdminFree && AdminFree.open) await AdminFree.open({ sec: q.get("sec") || "", page: q.get("page") || "", isNew: q.get("new") === "1", id: q.get("id") || "" }); }
      else if (go === "tab") { if (q.get("w")) { try { localStorage.setItem("ssc-admin-wg", q.get("w")); } catch (e) {} } A.openTab(q.get("t") || "dash"); const w = q.get("w") && document.querySelector(`.wtabs [data-wg="${q.get("w")}"]`); if (w) w.click(); }
    } catch (e) { A.say("Could not open that: " + e.message, "err"); }
  }, { once: true });
})();
