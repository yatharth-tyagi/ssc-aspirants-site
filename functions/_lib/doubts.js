// Doubts table, shared by /api/doubts (students) and /api/admin/doubts (owner, admins, teachers).
let ready = false;
export async function doubtsTable(DB) {
  if (ready) return;
  await DB.prepare("CREATE TABLE IF NOT EXISTS doubts (id INTEGER PRIMARY KEY AUTOINCREMENT, user INTEGER NOT NULL, key TEXT NOT NULL, subject TEXT, where_text TEXT, text TEXT NOT NULL, answer TEXT, answered_by TEXT, created INTEGER NOT NULL, answered INTEGER)").run();
  ready = true;
}
