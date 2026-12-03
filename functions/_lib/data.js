import { fetchData } from "./store.js";
// Reads one of the website's data files (data/*.js, saved by the admin page) on the server.
// Files look like:  // comment\nwindow.NAME = {...};
export async function readData(env, request, file, name, fallback) {
  try {
    const r = await fetchData(env, new URL(request.url).origin, "data/" + file);
    if (!r.ok) return fallback;
    const text = await r.text(), mark = "window." + name + " = ", i = text.indexOf(mark);
    if (i < 0) return fallback;
    return JSON.parse(text.slice(i + mark.length).trim().replace(/;\s*$/, ""));
  } catch (e) { return fallback; }
}
