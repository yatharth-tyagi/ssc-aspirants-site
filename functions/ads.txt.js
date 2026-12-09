// /ads.txt – tells ad networks which AdSense account may sell ads on this site (Google asks for it).
// The publisher ID comes from Admin → Website → Ads (data/site.js → SITE.ads.pub).
import { readData } from "./_lib/data.js";

export async function onRequestGet({ request, env }) {
  let pub = "";
  try { const site = await readData(env, request, "site.js", "SITE", {}); pub = String((site && site.ads && site.ads.pub) || "").trim().replace(/^ca-/, ""); } catch (e) {}
  const body = /^pub-\d{10,20}$/.test(pub) ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : "# AdSense publisher ID is not set yet (Admin → Website → Ads)\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
