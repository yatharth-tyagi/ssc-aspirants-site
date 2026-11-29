// Which courses a student has joined (table "enrol"). Used by /api/me/courses and the middleware.
let ready = false;
export async function enrolTable(DB) {
  if (ready) return;
  await DB.prepare("CREATE TABLE IF NOT EXISTS enrol (user INTEGER NOT NULL, course TEXT NOT NULL, how TEXT NOT NULL DEFAULT 'free', paid REAL, created INTEGER NOT NULL, PRIMARY KEY (user, course))").run();
  ready = true;
}
export async function myCourses(DB, user) {
  await enrolTable(DB);
  const r = await DB.prepare("SELECT course FROM enrol WHERE user = ?1 ORDER BY created").bind(user).all();
  return (r.results || []).map(x => x.course);
}

