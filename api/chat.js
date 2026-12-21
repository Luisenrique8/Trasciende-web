// Función serverless (Vercel): el asistente virtual con IA de Trasciende Technology.
// Usa Gemini (plan gratis de Google AI Studio) si existe GEMINI_API_KEY; si no, Anthropic con ANTHROPIC_API_KEY.
// Las claves viven solo en variables de entorno del servidor.
// Nunca se envía al navegador. No se guarda el contenido de las conversaciones.
import Anthropic from "@anthropic-ai/sdk";
import { SISTEMA } from "./_contexto.js";

const MODELO = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
const MODELO_GEMINI = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const MAX_MENSAJES = 10;      // turnos que se reenvían como contexto
const MAX_CARACTERES = 600;   // por mensaje
const MAX_TOTAL = 4000;       // suma de todos los mensajes
const LIMITE = 15;            // consultas por IP...
const VENTANA_MS = 10 * 60 * 1000; // ...cada 10 minutos

const ORIGENES = [
  /^https:\/\/trasciende-web(-[a-z0-9-]+)?\.vercel\.app$/,
  /^https:\/\/(www\.)?trasciendetechnology\.pe$/,
  /^https:\/\/(www\.)?trasciendetech\.com$/,
  /^https:\/\/(www\.)?trasciendetechnology\.com$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];

const recientes = new Map(); // ip -> [marcas de tiempo]; limitación básica por instancia

function excedeLimite(ip, ahora = Date.now()) {
  const marcas = (recientes.get(ip) || []).filter((t) => ahora - t < VENTANA_MS);
  if (marcas.length >= LIMITE) { recientes.set(ip, marcas); return true; }
  marcas.push(ahora); recientes.set(ip, marcas);
  if (recientes.size > 5000) for (const [k, v] of recientes) if (!v.some((t) => ahora - t < VENTANA_MS)) recientes.delete(k);
  return false;
}

function validar(body) {
  const lista = body && body.messages;
  if (!Array.isArray(lista) || lista.length === 0) return null;
  const msgs = lista.slice(-MAX_MENSAJES).map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: typeof (m && m.content) === "string" ? m.content.trim().slice(0, MAX_CARACTERES) : "",
  })).filter((m) => m.content);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  // Roles alternados: se fusionan seguidos del mismo rol
  const out = [];
  for (const m of msgs) {
    const ult = out[out.length - 1];
    if (ult && ult.role === m.role) ult.content += "\n" + m.content; else out.push({ ...m });
  }
  if (out.reduce((n, m) => n + m.content.length, 0) > MAX_TOTAL) return null;
  return out;
}

function claveGemini() {
  return String(process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "").trim();
}

// Llama a Gemini por su API REST. Devuelve { texto, rechazo }.
async function pedirGemini(messages, fetchFn = fetch) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetchFn(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(MODELO_GEMINI) + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": claveGemini() },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SISTEMA }] },
          contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
          generationConfig: { maxOutputTokens: 600, temperature: 0.4 },
        }),
        signal: ctrl.signal,
      }
    );
    if (!r.ok) { const e = new Error("gemini"); e.status = r.status; throw e; }
    const d = await r.json();
    const c = d && d.candidates && d.candidates[0];
    if ((d && d.promptFeedback && d.promptFeedback.blockReason) || (c && /SAFETY|PROHIBITED|BLOCKLIST/.test(c.finishReason || ""))) return { rechazo: true };
    const texto = ((c && c.content && c.content.parts) || []).map((p) => p.text || "").join("\n").trim();
    return { texto };
  } finally { clearTimeout(t); }
}

export function crearManejador(crearCliente = () => new Anthropic({ timeout: 25000, maxRetries: 1 })) {
  return async function handler(req, res) {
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
    const usarGemini = Boolean(claveGemini());
    if (!usarGemini && !process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "no_disponible" });

    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "desconocida";
    if (excedeLimite(ip)) return res.status(429).json({ error: "limite" });

    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
    const messages = validar(body);
    if (!messages) return res.status(400).json({ error: "mensaje" });

    const RECHAZO = "Esa consulta no la puedo responder. Si quieres, una persona del equipo te atiende por WhatsApp. [[WA]]";
    try {
      if (usarGemini) {
        const g = await pedirGemini(messages);
        if (g.rechazo) return res.status(200).json({ reply: RECHAZO });
        if (!g.texto) return res.status(502).json({ error: "vacio" });
        return res.status(200).json({ reply: g.texto.slice(0, 1200) });
      }
      const r = await crearCliente().messages.create({
        model: MODELO,
        max_tokens: 1500, // incluye el razonamiento interno del modelo
        system: [{ type: "text", text: SISTEMA, cache_control: { type: "ephemeral" } }],
        output_config: { effort: "low" },
        messages,
      });
      if (r.stop_reason === "refusal") {
        return res.status(200).json({ reply: RECHAZO });
      }
      const texto = r.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      if (!texto) return res.status(502).json({ error: "vacio" });
      return res.status(200).json({ reply: texto.slice(0, 1200) });
    } catch (e) {
      // No se registra el contenido de la conversación, solo el tipo de error.
      console.error("asistente:", e && e.status ? "estado " + e.status : e && e.name);
      return res.status(502).json({ error: "ia" });
    }
  };
}

export default crearManejador();
