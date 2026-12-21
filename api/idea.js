// Función serverless (Vercel): formulario "Envía tu idea por correo" de la web.
// Envía la idea a Trasciende con Resend si existe RESEND_API_KEY. No guarda nada en el servidor.
const PARA = process.env.IDEAS_PARA || "lecarranza@trasciendetech.com";
const DE = process.env.IDEAS_DE || "Web Trasciende <web@trasciendetech.com>";
const LIMITE = 5, VENTANA_MS = 60 * 60 * 1000;
const ORIGENES = [
  /^https:\/\/trasciende-web(-[a-z0-9-]+)?\.vercel\.app$/,
  /^https:\/\/(www\.)?trasciendetech\.com$/,
  /^https:\/\/(www\.)?trasciendetechnology\.com$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];
const recientes = new Map();
function excedeLimite(ip, ahora = Date.now()) {
  const m = (recientes.get(ip) || []).filter((t) => ahora - t < VENTANA_MS);
  if (m.length >= LIMITE) { recientes.set(ip, m); return true; }
  m.push(ahora); recientes.set(ip, m); return false;
}
export function validar(b) {
  if (!b || typeof b !== "object") return null;
  const s = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const d = { nombre: s(b.nombre, 100), email: s(b.email, 120), idea: s(b.idea, 2000) };
  if (!d.nombre || !d.idea || !d.email) return null;
  // El campo "email" acepta un correo o un número de WhatsApp (9 dígitos o más)
  d.esCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email);
  if (!d.esCorreo && d.email.replace(/[^0-9]/g, "").length < 9) return null;
  return d;
}
export function textoIdea(d) {
  return "Nueva idea desde trasciendetech.com\n\nNombre: " + d.nombre + "\nContacto (correo o WhatsApp): " + d.email + "\n\nIdea:\n" + d.idea;
}
export default async function handler(req, res) {
  const origen = req.headers.origin || "";
  const permitido = ORIGENES.some((r) => r.test(origen));
  if (permitido) { res.setHeader("Access-Control-Allow-Origin", origen); res.setHeader("Vary", "Origin"); }
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") { res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS"); res.setHeader("Access-Control-Allow-Headers", "Content-Type"); return res.status(204).end(); }
  if (req.method !== "POST") return res.status(405).json({ error: "metodo" });
  if (!permitido) return res.status(403).json({ error: "origen" });
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (body && body.web) return res.status(200).json({ ok: true });
  const d = validar(body);
  if (!d) return res.status(400).json({ error: "datos" });
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "desconocida";
  if (excedeLimite(ip)) return res.status(429).json({ error: "limite" });
  const texto = textoIdea(d);
  if (!process.env.RESEND_API_KEY) return res.status(503).json({ error: "no_disponible", texto });
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.RESEND_API_KEY },
      body: JSON.stringify(Object.assign({ from: DE, to: [PARA], subject: "Nueva idea de " + d.nombre, text: texto }, d.esCorreo ? { reply_to: d.email } : {})),
    });
    if (!r.ok) { const e = new Error("correo"); e.status = r.status; throw e; }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("idea:", e && e.status ? "estado " + e.status : e && e.name);
    return res.status(502).json({ error: "correo", texto });
  }
}
