// Función serverless (Vercel): Libro de Reclamaciones virtual de Trasciende Technology S.R.L.
// Recibe la hoja de reclamación, le asigna un código y la envía por correo al proveedor y una copia al consumidor.
// Envía con Resend si existe RESEND_API_KEY (el dominio debe estar verificado en Resend). No guarda nada en el servidor.
const LIMITE = 5;                    // hojas por IP...
const VENTANA_MS = 60 * 60 * 1000;   // ...cada hora
const PARA = process.env.RECLAMOS_PARA || "lecarranza@trasciendetech.com";
const DE = process.env.RECLAMOS_DE || "Libro de Reclamaciones Trasciende <reclamos@trasciendetech.com>";

const ORIGENES = [
  /^https:\/\/trasciende-web(-[a-z0-9-]+)?\.vercel\.app$/,
  /^https:\/\/(www\.)?trasciendetech\.com$/,
  /^https:\/\/(www\.)?trasciendetechnology\.com$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];

const CAMPOS = {
  nombre: 120, tipoDoc: 10, numDoc: 15, domicilio: 200, telefono: 20, email: 120, apoderado: 120,
  bien: 10, monto: 20, descripcionBien: 300, tipo: 10, detalle: 2000, pedido: 1000,
};
const OBLIGATORIOS = ["nombre", "tipoDoc", "numDoc", "domicilio", "telefono", "email", "bien", "descripcionBien", "tipo", "detalle", "pedido"];

const recientes = new Map();
function excedeLimite(ip, ahora = Date.now()) {
  const marcas = (recientes.get(ip) || []).filter((t) => ahora - t < VENTANA_MS);
  if (marcas.length >= LIMITE) { recientes.set(ip, marcas); return true; }
  marcas.push(ahora); recientes.set(ip, marcas);
  return false;
}

export function validar(body) {
  if (!body || typeof body !== "object") return null;
  const d = {};
  for (const [k, max] of Object.entries(CAMPOS)) d[k] = typeof body[k] === "string" ? body[k].trim().slice(0, max) : "";
  if (OBLIGATORIOS.some((k) => !d[k])) return null;
  if (!["DNI", "CE", "Pasaporte", "RUC"].includes(d.tipoDoc)) return null;
  if (!["Producto", "Servicio"].includes(d.bien)) return null;
  if (!["Reclamo", "Queja"].includes(d.tipo)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return null;
  if (body.acepto !== true) return null;
  d.menor = body.menor === true;
  if (d.menor && !d.apoderado) return null;
  return d;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function textoHoja(d, codigo, fecha) {
  return [
    "LIBRO DE RECLAMACIONES - HOJA DE RECLAMACIÓN " + codigo,
    "Fecha: " + fecha,
    "",
    "PROVEEDOR: Trasciende Technology S.R.L. - RUC 20616343247",
    "Dirección del establecimiento: Jr. Jequetepeque 207, Cajamarca, Perú",
    "",
    "1. CONSUMIDOR",
    "Nombre: " + d.nombre,
    "Documento: " + d.tipoDoc + " " + d.numDoc,
    "Domicilio: " + d.domicilio,
    "Teléfono: " + d.telefono,
    "Correo: " + d.email,
    d.menor ? "Menor de edad. Padre, madre o apoderado: " + d.apoderado : "",
    "",
    "2. BIEN CONTRATADO",
    "Tipo: " + d.bien,
    "Monto reclamado: " + (d.monto || "No indicado"),
    "Descripción: " + d.descripcionBien,
    "",
    "3. DETALLE",
    "Tipo: " + d.tipo,
    "Detalle: " + d.detalle,
    "Pedido del consumidor: " + d.pedido,
    "",
    "4. RESPUESTA DEL PROVEEDOR",
    "Trasciende Technology S.R.L. responderá en un plazo no mayor a 15 días hábiles al correo indicado.",
    "La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el INDECOPI.",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

async function enviar(para, asunto, texto, responderA, fetchFn = fetch) {
  const r = await fetchFn("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.RESEND_API_KEY },
    body: JSON.stringify({ from: DE, to: [para], reply_to: responderA, subject: asunto, text: texto, html: "<pre style=\"font:14px/1.5 sans-serif;white-space:pre-wrap\">" + esc(texto) + "</pre>" }),
  });
  if (!r.ok) { const e = new Error("correo"); e.status = r.status; throw e; }
}

export default async function handler(req, res) {
  const origen = req.headers.origin || "";
  const permitido = ORIGENES.some((r) => r.test(origen));
  if (permitido) { res.setHeader("Access-Control-Allow-Origin", origen); res.setHeader("Vary", "Origin"); }
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }
  if (req.method !== "POST") return res.status(405).json({ error: "metodo" });
  if (!permitido) return res.status(403).json({ error: "origen" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (body && body.web) return res.status(200).json({ ok: true, codigo: "LR-0" }); // trampa para robots
  const d = validar(body);
  if (!d) return res.status(400).json({ error: "datos" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "desconocida";
  if (excedeLimite(ip)) return res.status(429).json({ error: "limite" });

  const ahora = new Date();
  const fecha = ahora.toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "long", timeStyle: "short" });
  const ymd = ahora.toLocaleDateString("en-CA", { timeZone: "America/Lima" }).replace(/-/g, "");
  const codigo = "LR-" + ymd + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
  const texto = textoHoja(d, codigo, fecha);

  if (!process.env.RESEND_API_KEY) return res.status(503).json({ error: "no_disponible", codigo, texto });
  try {
    await enviar(PARA, d.tipo + " " + codigo + " - " + d.nombre, texto, d.email);
    await enviar(d.email, "Copia de tu " + d.tipo.toLowerCase() + " " + codigo + " - Trasciende Technology", texto, PARA);
    return res.status(200).json({ ok: true, codigo, texto });
  } catch (e) {
    console.error("reclamo:", e && e.status ? "estado " + e.status : e && e.name);
    return res.status(502).json({ error: "correo", codigo, texto });
  }
}
