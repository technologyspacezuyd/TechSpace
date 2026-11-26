// Casusmatrix Technology Space – server voor Netlify
// Routes:
//   GET    /api/cases            alle casussen (iedereen)
//   POST   /api/login            { password } -> { token }  (wachtwoord uit ADMIN_PASSWORD)
//   PUT    /api/cases/:id        casus opslaan        (beheerder)
//   DELETE /api/cases/:id        casus verwijderen    (beheerder)
//   POST   /api/pdf              pdf uploaden         (beheerder) -> { id }
//   GET    /api/pdf/:key         geüploade pdf ophalen (iedereen)
//   GET    /api/skills/:name     skill-bestand        (beheerder)
import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { SEED_CASES, SKILL_FILES } from "../lib/data.mjs";

const TOKEN_HOURS = 12;
const MAX_PDF = 6 * 1024 * 1024; // grens van Netlify Functions

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

function secret() {
  const pw = process.env.ADMIN_PASSWORD || "";
  return (process.env.SESSION_SECRET || "") + "|" + pw;
}
function sign(exp) { return createHmac("sha256", secret()).update(String(exp)).digest("hex"); }
function makeToken() { const exp = Date.now() + TOKEN_HOURS * 3600e3; return exp + "." + sign(exp); }
function validToken(req) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const h = req.headers.get("authorization") || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [exp, sig] = t.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const want = Buffer.from(sign(exp), "hex"), got = Buffer.from(sig, "hex");
  return want.length === got.length && timingSafeEqual(want, got);
}
function samePassword(a, b) {
  const x = createHmac("sha256", "cmp").update(String(a)).digest();
  const y = createHmac("sha256", "cmp").update(String(b)).digest();
  return timingSafeEqual(x, y);
}

const store = () => getStore({ name: "casusmatrix", consistency: "strong" });
async function loadCases() {
  const saved = await store().get("cases", { type: "json" });
  return saved && typeof saved === "object" ? saved : structuredClone(SEED_CASES);
}
const idOk = id => /^[a-z0-9][a-z0-9-]{0,80}$/.test(id);

export default async (req) => {
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [route, arg] = parts;
  const method = req.method;

  try {
    if (route === "cases" && !arg && method === "GET") {
      const all = await loadCases();
      return json(Object.entries(all).map(([id, data]) => ({ id, data })));
    }

    if (route === "login" && method === "POST") {
      if (!process.env.ADMIN_PASSWORD) return json({ error: "ADMIN_PASSWORD is niet ingesteld in Netlify" }, 500);
      let body = {};
      try { body = await req.json(); } catch {}
      await new Promise(r => setTimeout(r, 400)); // remt raden af
      if (!samePassword(body.password || "", process.env.ADMIN_PASSWORD)) return json({ error: "Wachtwoord klopt niet" }, 401);
      return json({ token: makeToken() });
    }

    if (route === "cases" && arg && (method === "PUT" || method === "DELETE")) {
      if (!validToken(req)) return json({ error: "Niet ingelogd" }, 401);
      if (!idOk(arg)) return json({ error: "Ongeldige id" }, 400);
      const all = await loadCases();
      if (method === "PUT") {
        let data;
        try { data = await req.json(); } catch { return json({ error: "Ongeldige gegevens" }, 400); }
        if (!data || typeof data !== "object" || !String(data.title || "").trim()) return json({ error: "Titel ontbreekt" }, 400);
        if (JSON.stringify(data).length > 100_000) return json({ error: "Casus is te groot" }, 400);
        all[arg] = data;
      } else {
        delete all[arg];
      }
      await store().setJSON("cases", all);
      return json({ ok: true });
    }

    if (route === "pdf" && !arg && method === "POST") {
      if (!validToken(req)) return json({ error: "Niet ingelogd" }, 401);
      const buf = await req.arrayBuffer();
      if (!buf.byteLength) return json({ error: "Leeg bestand" }, 400);
      if (buf.byteLength > MAX_PDF) return json({ error: "De pdf is groter dan 6 MB" }, 413);
      const head = new TextDecoder().decode(new Uint8Array(buf.slice(0, 5)));
      if (head !== "%PDF-") return json({ error: "Dit is geen pdf" }, 400);
      const key = Date.now().toString(36) + "-" + randomBytes(6).toString("hex");
      await getStore("pdfs").set(key, buf);
      return json({ id: "blob:" + key });
    }

    if (route === "pdf" && arg && method === "GET") {
      if (!/^[a-z0-9-]+$/.test(arg)) return json({ error: "Niet gevonden" }, 404);
      const buf = await getStore("pdfs").get(arg, { type: "arrayBuffer" });
      if (!buf) return json({ error: "Niet gevonden" }, 404);
      return new Response(buf, { headers: { "content-type": "application/pdf", "cache-control": "public, max-age=31536000, immutable" } });
    }

    if (route === "skills" && arg && method === "GET") {
      if (!validToken(req)) return json({ error: "Niet ingelogd" }, 401);
      const f = SKILL_FILES[arg];
      if (!f) return json({ error: "Niet gevonden" }, 404);
      return new Response(Buffer.from(f.b64, "base64"), { headers: { "content-type": f.type, "cache-control": "no-store" } });
    }

    return json({ error: "Niet gevonden" }, 404);
  } catch (e) {
    console.error(e);
    return json({ error: "Serverfout" }, 500);
  }
};

export const config = { path: ["/api/*"] };
