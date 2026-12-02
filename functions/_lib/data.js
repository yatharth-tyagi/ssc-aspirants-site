// Reads one of the website's data files (data/*.js, saved by the admin page) on the server.
// Files look like:  // comment\nwindow.NAME = {...};
export async function readData(env, request, file, name, fallback) {
  try {
    if (!env.ASSETS) return fallback;
    const r = await env.ASSETS.fetch(new Request(new URL("/data/" + file, request.url)));
    if (!r.ok) return fallback;
    const text = await r.text(), mark = "window." + name + " = ", i = text.indexOf(mark);
    if (i < 0) return fallback;
    return JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, ""));
  } catch (e) { return fallback; }
}
