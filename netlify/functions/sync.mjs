// Synchronisation des postes d'arrivée (Netlify Functions + Netlify Blobs)
// Chaque appareil écrit uniquement SA clé : pas de conflit d'écriture.
// GET  /api/sync?room=CODE&dev=ID&known=etag1,etag2&sv=VERSION
// POST /api/sync?room=CODE  body {dev, state, setup?, setupVer?}
const OK = /^[A-Za-z0-9_-]{4,40}$/;
const json = (o, s = 200) => new Response(JSON.stringify(o), {
  status: s, headers: { "content-type": "application/json", "cache-control": "no-store" }
});

export async function handle(req, store) {
  const url = new URL(req.url);
  const room = (url.searchParams.get("room") || "").toUpperCase();
  if (!OK.test(room)) return json({ error: "code de course invalide" }, 400);
  const P = room + "/";
  let dev = url.searchParams.get("dev") || "";

  if (req.method === "POST") {
    const txt = await req.text();
    if (txt.length > 3_000_000) return json({ error: "trop volumineux" }, 413);
    let body; try { body = JSON.parse(txt); } catch { return json({ error: "JSON invalide" }, 400); }
    dev = body.dev || "";
    if (!OK.test(dev) || typeof body.state !== "object") return json({ error: "requête invalide" }, 400);
    await store.set(P + "dev/" + dev, JSON.stringify(body.state));
    if (body.setup && +body.setupVer > 0) {
      const cur = await store.getMetadata(P + "setup");
      if (!cur || (+cur.metadata?.ver || 0) < +body.setupVer)
        await store.set(P + "setup", JSON.stringify(body.setup), { metadata: { ver: +body.setupVer } });
    }
  } else if (req.method !== "GET") return json({ error: "méthode" }, 405);

  const known = new Set((url.searchParams.get("known") || "").split(",").filter(Boolean));
  const sv = +url.searchParams.get("sv") || 0;
  const { blobs } = await store.list({ prefix: P + "dev/" });
  const devices = [];
  await Promise.all(blobs.map(async b => {
    const id = b.key.slice((P + "dev/").length);
    if (id === dev) return;
    if (known.has(b.etag)) { devices.push({ id, etag: b.etag, same: true }); return; }
    const state = await store.get(b.key, { type: "json" });
    if (state) devices.push({ id, etag: b.etag, state });
  }));
  let setup = null, setupVer = 0;
  const m = await store.getMetadata(P + "setup");
  if (m) { setupVer = +m.metadata?.ver || 0; if (setupVer > sv) setup = await store.get(P + "setup", { type: "json" }); }
  return json({ now: Date.now(), devices, setup, setupVer });
}

export default async req => {
  const { getStore } = await import("@netlify/blobs");
  try { return await handle(req, getStore({ name: "cross-sync", consistency: "strong" })); }
  catch (e) { return json({ error: String(e && e.message || e) }, 500); }
};
export const config = { path: "/api/sync" };
