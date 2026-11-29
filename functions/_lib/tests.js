// Secure tests: students get the questions without answers; the server checks the answers.
// Answers and solutions (a, why, whyh) are sent only after the student has submitted that test
// (or for tests marked Free). Admins always get everything.
import { readData } from "./data.js";

export const SECRET = ["a", "why", "whyh"];
export const readTests = (env, request) => readData(env, request, "tests.js", "TESTS", {});
export const isFree = t => !!(t && t.free && !t.soon);

// a copy of the test without answers and solutions
export function stripTest(t) {
  const o = { ...t, keyless: true };
  o.questions = (t.questions || []).map(q => { const c = { ...q }; SECRET.forEach(k => delete c[k]); return c; });
  return o;
}

// score of one attempt, exactly like the test page counts it
export function grade(t, answers) {
  const Q = t.questions || [], plus = +t.plus || 2, minus = +t.minus || 0;
  const secs = t.sectional && t.sections && t.sections.length ? t.sections.map(s => s.name) : null;
  const per = secs ? secs.map(() => 0) : [0];
  let R = 0, W = 0;
  Q.forEach((q, i) => {
    const v = answers[i]; if (v == null) return;
    const s = secs ? Math.max(0, secs.indexOf(q.section)) : 0;
    if (v === q.a) { R++; per[s] += plus; } else { W++; per[s] -= minus; }
  });
  return { score: +(R * plus - W * minus).toFixed(2), max: Q.length * plus, sections: per.map(x => +x.toFixed(2)) };
}

// answers + solutions of a test, question by question
export const keyOf = t => (t.questions || []).map(q => { const o = {}; SECRET.forEach(k => { if (q[k] !== undefined) o[k] = q[k]; }); return o; });
