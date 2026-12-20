/* Asistente de Trasciende Technology: menú guiado + IA (función /api/chat). Si la IA no responde, usa respuestas fijas y el paso a WhatsApp. */
(function () {
  "use strict";
  if (window.__asistenteTrasciende) return; window.__asistenteTrasciende = true;

  var SRC = (document.currentScript && document.currentScript.src) || "";
  var RAIZ = SRC.replace(/asistente\.js.*$/, "");
  var LOCAL = location.protocol === "file:";
  function pag(slug) { return RAIZ + "servicios/" + slug + "/" + (LOCAL ? "index.html" : ""); }
  function inicio(hash) { return RAIZ + (LOCAL ? "index.html" : "") + (hash || ""); }

  var TEL_T = "51971980366";
  function wa(texto) { return "https://wa.me/" + TEL_T + "?text=" + encodeURIComponent(texto); }

  // ===== Contenido =====
  // Cada nodo: m = mensajes del asistente; o = opciones [texto, destino]. Destino: id de nodo, o {url}, o {wa, tel}.
  var N = {
    inicio: { m: ["Hola, soy el asistente de Trasciende Technology.", "¿En qué te ayudo?"], o: [
      ["Quiero una página web", "web"], ["Quiero una app", "app"], ["Software a medida", "software"], ["Conocer GeoNexo", "geonexo"],
      ["Publicar mi app en las tiendas", "tiendas"], ["Soy una empresa grande", "empresa"],
      ["¿Cuánto cuesta?", "precios"], ["Preguntas frecuentes", "faq"], ["Hablar con una persona", "persona"]] },

    web: { m: ["Hacemos webs que se ven bien en celular y computadora, con botón de WhatsApp, Google Maps, carta o catálogo con QR y formulario de contacto.",
               "Incluye 1 año de dominio .pe y está lista en unos 5 días hábiles desde que nos envías tus textos, fotos y logo."],
      o: [["¿Y si quiero hacerle cambios?", "cambios"], ["Ver la página del servicio", { url: pag("paginas-web") }],
          ["Cotizar por WhatsApp", { wa: "Hola Trasciende, quiero información sobre una página web para mi negocio" }], ["Volver al inicio", "inicio"]] },
    cambios: { m: ["Con soporte continuo nos encargamos del alojamiento y el dominio, hacemos cambios pequeños (precios, fotos, horarios), guardamos copias de seguridad y te atendemos por WhatsApp."],
      o: [["Quiero soporte continuo", { wa: "Hola Trasciende, quiero información sobre el soporte continuo de mi web" }], ["Volver a páginas web", "web"], ["Volver al inicio", "inicio"]] },

    app: { m: ["Llevamos tu idea a una app que la gente usa: registro y acceso con Google, base de datos en la nube, fotos, chat en tiempo real y avisos por correo. Funciona en la web, se instala en el celular y la publicamos en Google Play y App Store.",
               "El plazo depende de lo que necesites y te lo damos en la primera conversación, que es gratis."],
      o: [["¿Qué apps han hecho?", "cedelo"], ["Ver la página del servicio", { url: pag("apps-y-plataformas") }],
          ["Cotizar mi app", { wa: "Hola Trasciende, quiero cotizar una app" }], ["Volver al inicio", "inicio"]] },
    cedelo: { m: ["Hicimos Cédelo pe, una plataforma para donar, vender barato o intercambiar lo que ya no usas. Tiene chat en tiempo real, acceso con Google y base de datos en la nube.",
                  "Está publicada en Google Play y App Store. También tenemos ATOM Hábitos, una app de hábitos con coach de IA, y la tienda web Europartes."],
      o: [["Ver nuestros proyectos", { url: inicio("#proyectos") }], ["Cotizar mi app", { wa: "Hola Trasciende, quiero cotizar una app" }], ["Volver al inicio", "inicio"]] },

    software: { m: ["Desarrollamos software a medida para empresas que necesitan una herramienta propia, como los gemelos digitales: representan en pantalla un lugar, un proceso o un activo real para verlo, analizarlo y decidir mejor.",
                    "Nuestro proyecto principal en este campo es GeoNexo."],
      o: [["Conocer GeoNexo", "geonexo"], ["Conversar mi proyecto", { wa: "Hola Trasciende, quiero conversar sobre un software a medida" }], ["Volver al inicio", "inicio"]] },
    geonexo: { m: ["GeoNexo es nuestro proyecto principal: un software de gemelo digital desarrollado por Trasciende. Está registrado en Indecopi."],
      o: [["Ver nuestros proyectos", { url: inicio("#proyectos") }], ["Quiero algo así", { wa: "Hola Trasciende, quiero conversar sobre un gemelo digital" }], ["Volver al inicio", "inicio"]] },

    tiendas: { m: ["Publicamos tu app en Google Play y App Store: creamos la cuenta de organización a nombre de tu empresa, armamos la ficha con capturas, preparamos la política de privacidad y acompañamos la revisión hasta la aprobación.",
                   "Las tasas de las tiendas van aparte: Google Play cobra un pago único y Apple una membresía anual."],
      o: [["¿Necesito tener empresa?", "tiendas_empresa"], ["Ver la página del servicio", { url: pag("publicacion-en-tiendas") }],
          ["Cotizar por WhatsApp", { wa: "Hola Trasciende, quiero publicar mi app en las tiendas" }], ["Volver al inicio", "inicio"]] },
    tiendas_empresa: { m: ["Para una cuenta de organización, sí: la tienda verifica los datos de tu empresa. Si aún no la tienes, puedes empezar con la app y publicarla cuando tu empresa esté lista."],
      o: [["Cotizar por WhatsApp", { wa: "Hola Trasciende, quiero publicar mi app en las tiendas" }], ["Volver al inicio", "inicio"]] },

    empresa: { m: ["Sí trabajamos con empresas grandes. Para proyectos de mayor escala trabajamos con especificación técnica, integración con tus procesos y soporte continuo.",
                   "Se cotiza según el alcance. La primera conversación es gratis."],
      o: [["Conversar mi proyecto", { wa: "Hola Trasciende, quiero conversar un proyecto empresarial" }], ["Ver los servicios", { url: inicio("#servicios") }], ["Volver al inicio", "inicio"]] },

    precios: { m: ["Cada proyecto es distinto, así que lo cotizamos según lo que necesitas.",
                   "La primera conversación es gratis y te damos el monto final por escrito antes de empezar."],
      o: [["Pedir una cotización", "persona"], ["Volver al inicio", "inicio"]] },

    faq: { m: ["¿Qué quieres saber?"], o: [
      ["¿El dominio queda a mi nombre?", "f_nombre"], ["No tengo empresa ni RUC", "f_ruc"],
      ["¿Atienden fuera de Cajamarca?", "f_lugar"], ["¿Cómo empezamos?", "f_pasos"], ["Volver al inicio", "inicio"]] },
    f_nombre: { m: ["Sí. El dominio y las cuentas de las tiendas se registran a nombre de tu negocio o de tu empresa."], o: [["Otra pregunta", "faq"], ["Volver al inicio", "inicio"]] },
    f_ruc: { m: ["Puedes empezar tu web o tu app como persona natural. Solo para publicar en las tiendas con cuenta de organización se necesita una empresa."], o: [["Otra pregunta", "faq"], ["Volver al inicio", "inicio"]] },
    f_lugar: { m: ["Sí. Trabajamos desde Cajamarca para todo el Perú, por videollamada y WhatsApp."], o: [["Otra pregunta", "faq"], ["Volver al inicio", "inicio"]] },
    f_pasos: { m: ["Son cinco pasos: conversamos (sin costo), diseñamos y ves cómo quedará, construimos con avances que puedes revisar, publicamos en tu dominio y en las tiendas, y te acompañamos con soporte continuo."], o: [["Empezar ahora", "persona"], ["Otra pregunta", "faq"]] },

    persona: { m: ["Te paso con una persona del equipo por WhatsApp."],
      o: [["Escribir por WhatsApp", { wa: "Hola Trasciende, quiero información" }], ["Volver al inicio", "inicio"]] }
  };

  // Palabras clave para lo que la persona escribe
  var CLAVES = [
    [/geonexo|geo nexo|gemelo/i, "geonexo"],
    [/precio|costo|cuesta|cobran|tarifa|cu[aá]nto (vale|sale)|igv/i, "precios"],
    [/play|app ?store|tienda|publicar mi app/i, "tiendas"],
    [/\bapp|aplicaci|plataforma/i, "app"],
    [/software|sistema|a medida|erp|crm|panel|interno|integra/i, "software"],
    [/web|p[aá]gina|sitio|dominio|cat[aá]logo|carta|men[uú]/i, "web"],
    [/c[eé]delo/i, "cedelo"],
    [/\bruc\b|empresa nueva|persona natural/i, "f_ruc"],
    [/corporativ|empresa grande|minera|proyecto grande/i, "empresa"],
    [/persona|asesor|humano|llamar|whats/i, "persona"],
    [/hola|buen(os|as)/i, "inicio"]
  ];

  // ===== Estilos =====
  var css = `
.ast-btn{position:fixed;right:calc(20px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:60;width:60px;height:60px;border-radius:50%;border:0;background:#0B1A3F;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 14px 34px -10px rgba(11,26,63,.5);transition:transform .2s ease}
.ast-btn:hover{transform:scale(1.06)}
.ast-btn:focus-visible{outline:3px solid #F47A20;outline-offset:3px}
.ast-btn .ast-punto{position:absolute;top:4px;right:4px;width:14px;height:14px;border-radius:50%;background:#30C46B;border:2px solid #fff}
.ast-saludo{position:fixed;right:calc(92px + env(safe-area-inset-right,0px));bottom:calc(30px + env(safe-area-inset-bottom,0px));z-index:60;background:#fff;color:#0B1A3F;border:1px solid #E6E6E9;border-radius:16px 16px 4px 16px;padding:10px 14px;font:500 14px/1.4 Manrope,system-ui,sans-serif;box-shadow:0 14px 34px -14px rgba(20,22,28,.35);max-width:220px;cursor:pointer;opacity:0;transform:translateY(8px);transition:opacity .4s ease,transform .4s ease}
.ast-saludo.ver{opacity:1;transform:none}
.ast-panel{position:fixed;right:calc(20px + env(safe-area-inset-right,0px));bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:400;width:380px;max-width:calc(100vw - 32px);height:min(600px,calc(100vh - 176px));min-height:320px;background:#F7F6F3;color:#0B1A3F;border-radius:12px;box-shadow:0 30px 80px -20px rgba(20,22,28,.45);display:none;flex-direction:column;overflow:hidden;font:15px/1.5 Manrope,system-ui,sans-serif}
.ast-panel.abierto{display:flex}
@media(max-width:520px){.ast-panel{inset:0;width:auto;max-width:none;height:100vh;height:100dvh;border-radius:0;box-shadow:none}.ast-panel .ast-cab{padding-top:calc(16px + env(safe-area-inset-top,0px))}.ast-panel .ast-nota{padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))}}
html.ast-abierto .arcade,html.ast-abierto .wa-flotante,html.ast-abierto .ast-saludo{display:none!important}
@media(max-width:520px){html.ast-abierto,html.ast-abierto body{overflow:hidden;overscroll-behavior:none}.ast-btn[aria-expanded="true"]{display:none}}
.ast-cab{display:flex;align-items:center;gap:12px;padding:16px 16px 14px 18px;background:#0B1A3F;color:#F5F5F7}
.ast-cab .ast-logo{width:36px;height:36px;border-radius:8px;background:#24427F;display:grid;place-items:center;flex:none}
.ast-cab b{display:block;font:600 16px/1.2 Manrope,system-ui,sans-serif}
.ast-cab small{display:flex;align-items:center;gap:6px;color:#B6B8C2;font-size:12.5px;margin-top:2px}
.ast-cab small i{width:7px;height:7px;border-radius:50%;background:#30C46B}
.ast-cerrar{margin-left:auto;width:36px;height:36px;border-radius:50%;border:0;background:#24427F;color:#fff;cursor:pointer;display:grid;place-items:center}
.ast-cerrar:focus-visible{outline:2px solid #F47A20}
.ast-log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:18px 16px 8px;display:flex;flex-direction:column;gap:8px;}
.ast-msg{max-width:86%;padding:10px 14px;border-radius:18px;white-space:pre-line;animation:astIn .3s ease both}
.ast-bot{align-self:flex-start;background:#fff;border:1px solid #E6E6E9;border-bottom-left-radius:6px}
.ast-yo{align-self:flex-end;background:#0B1A3F;color:#fff;border-bottom-right-radius:6px}
.ast-escribe{align-self:flex-start;background:#fff;border:1px solid #E6E6E9;border-radius:18px;padding:12px 14px;display:flex;gap:4px}
.ast-escribe i{width:6px;height:6px;border-radius:50%;background:#9A9CA6;animation:astPunto 1s infinite}
.ast-escribe i:nth-child(2){animation-delay:.15s}.ast-escribe i:nth-child(3){animation-delay:.3s}
.ast-ops{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 4px;animation:astIn .3s ease both}
.ast-op{font:500 14px/1.3 Manrope,system-ui,sans-serif;padding:9px 14px;border-radius:8px;border:1px solid #0B1A3F;background:#fff;color:#0B1A3F;cursor:pointer;text-align:left;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.ast-op:hover{background:#0B1A3F;color:#fff}
.ast-op:focus-visible{outline:2px solid #0B1A3F;outline-offset:2px}
.ast-op.wa{border-color:#1FA855;color:#14763D}
.ast-op.wa:hover{background:#1FA855;color:#fff}
.ast-op.sec{border-color:#D4D5DA;color:#55575F}
.ast-op.sec:hover{background:#ECECEF;color:#0B1A3F}
.ast-form{display:flex;gap:8px;padding:10px 12px 12px;border-top:1px solid #E6E6E9;background:#fff}
.ast-form input{flex:1;min-width:0;font:15px Manrope,system-ui,sans-serif;padding:11px 14px;border-radius:8px;border:1px solid #D4D5DA;background:#F7F6F3;color:#0B1A3F}
.ast-form input:focus{outline:none;border-color:#0B1A3F}
.ast-form button{width:44px;height:44px;flex:none;border-radius:50%;border:0;background:#0B1A3F;color:#fff;cursor:pointer;display:grid;place-items:center}
.ast-nota{text-align:center;font-size:11.5px;color:#8A8C95;padding:0 12px 10px;background:#fff}
@keyframes astIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes astPunto{0%,100%{opacity:.3}50%{opacity:1}}
@media(prefers-reduced-motion:reduce){.ast-msg,.ast-ops,.ast-saludo{transition:none;animation:none}.ast-escribe i{animation:none}}
`;
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // ===== Interfaz =====
  var ICO_CHAT = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>';
  var ICO_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICO_ENV = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var ICO_T = '<svg width="20" height="23" viewBox="0 0 38 43.2" aria-hidden="true"><path fill="#FFFFFF" d="M0 0H26.83L37.96 11.13H24.54V43.2H13.42V11.13H0Z"/><path fill="#F47A20" d="M28.69 0H37.96V9.28Z"/></svg>';

  var btn = document.createElement("button");
  btn.className = "ast-btn"; btn.type = "button"; btn.setAttribute("aria-label", "Abrir el asistente de Trasciende Technology"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = ICO_CHAT + '<span class="ast-punto" aria-hidden="true"></span>';

  var saludo = document.createElement("div");
  saludo.className = "ast-saludo"; saludo.textContent = "¿Tienes una pregunta? Te ayudo en segundos.";

  var panel = document.createElement("div");
  panel.className = "ast-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Asistente de Trasciende Technology");
  panel.innerHTML =
    '<div class="ast-cab"><span class="ast-logo">' + ICO_T + '</span><div><b>Trasciende Technology</b><small><i></i>Responde al instante</small></div>' +
    '<button class="ast-cerrar" type="button" aria-label="Cerrar el asistente">' + ICO_X + '</button></div>' +
    '<div class="ast-log" aria-live="polite"></div>' +
    '<form class="ast-form" autocomplete="off"><input type="text" name="q" placeholder="Escribe tu pregunta…" aria-label="Escribe tu pregunta" maxlength="300"><button type="submit" aria-label="Enviar">' + ICO_ENV + '</button></form>' +
    '<div class="ast-nota">Asistente con IA: puede equivocarse. Para cotizar te pasamos a WhatsApp.</div>';

  document.body.appendChild(saludo); document.body.appendChild(panel); document.body.appendChild(btn);
  var wf = document.querySelector(".wa-flotante"); if (wf) wf.style.display = "none";

  var log = panel.querySelector(".ast-log"), form = panel.querySelector(".ast-form"), input = form.querySelector("input");
  var reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var iniciado = false, abierto = false;

  function bajar() { log.scrollTop = log.scrollHeight; }
  function burbuja(txt, quien) { var d = document.createElement("div"); d.className = "ast-msg " + (quien === "yo" ? "ast-yo" : "ast-bot"); d.textContent = txt; log.appendChild(d); bajar(); }
  function limpiarOps() { log.querySelectorAll(".ast-ops").forEach(function (o) { o.remove(); }); }

  function opciones(lista) {
    var c = document.createElement("div"); c.className = "ast-ops";
    lista.forEach(function (op) {
      var t = op[0], dst = op[1], el;
      if (typeof dst === "string") {
        el = document.createElement("button"); el.type = "button"; el.className = "ast-op" + (/^Volver|^Otra/.test(t) ? " sec" : "");
        el.textContent = t; el.addEventListener("click", function () { burbuja(t, "yo"); ir(dst); });
      } else {
        el = document.createElement("a"); el.className = "ast-op" + (dst.wa ? " wa" : "");
        el.textContent = t + (dst.wa ? "" : " ›");
        el.href = dst.wa ? wa(dst.wa) : dst.url;
        if (dst.wa) { el.target = "_blank"; el.rel = "noopener"; }
      }
      c.appendChild(el);
    });
    log.appendChild(c); bajar();
  }

  function ir(id) {
    var n = N[id] || N.inicio; limpiarOps();
    var msgs = n.m.slice(), i = 0;
    (function sig() {
      if (i >= msgs.length) { opciones(n.o); return; }
      if (reducido) { burbuja(msgs[i++]); sig(); return; }
      var e = document.createElement("div"); e.className = "ast-escribe"; e.innerHTML = "<i></i><i></i><i></i>"; log.appendChild(e); bajar();
      setTimeout(function () { e.remove(); burbuja(msgs[i++]); sig(); }, Math.min(900, 350 + msgs[i].length * 4));
    })();
  }

  function entender(q) {
    for (var k = 0; k < CLAVES.length; k++) if (CLAVES[k][0].test(q)) return CLAVES[k][1];
    return null;
  }

  // ===== IA =====
  var IA = /^https?:$/.test(location.protocol);   // en archivos locales no hay servidor
  var hist = [];                                  // turnos de la conversación con IA
  var ocupado = false;

  function respuestaGuiada(q) {
    var id = entender(q);
    if (id) { ir(id); return; }
    limpiarOps();
    setTimeout(function () {
      burbuja("No tengo una respuesta exacta para eso, pero una persona del equipo sí. Te dejo tu pregunta lista para enviarla por WhatsApp.");
      opciones([["Enviar mi pregunta por WhatsApp", { wa: "Hola, tengo una consulta: " + q }], ["Ver los temas", "inicio"]]);
    }, reducido ? 0 : 500);
  }

  function consultarIA(mensajes) {
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
    return fetch(RAIZ + "api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: mensajes }), signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      clearTimeout(t);
      if (r.status === 503 || r.status === 404) IA = false;      // la IA no está activada en este sitio
      if (!r.ok) throw new Error("ia");
      return r.json();
    }).then(function (j) { if (!j || !j.reply) throw new Error("ia"); return j.reply; });
  }

  function preguntarIA(q) {
    ocupado = true; limpiarOps();
    hist.push({ role: "user", content: q });
    hist = hist.slice(-10);
    var e = document.createElement("div"); e.className = "ast-escribe"; e.innerHTML = "<i></i><i></i><i></i>"; log.appendChild(e); bajar();
    consultarIA(hist).then(function (txt) {
      e.remove();
      var quiereWA = /\[\[WA\]\]/.test(txt);
      var limpio = txt.replace(/\[\[WA\]\]/g, "").replace(/\*\*/g, "").trim();
      hist.push({ role: "assistant", content: limpio });
      burbuja(limpio);
      var ops = [];
      if (quiereWA) ops.push(["Cotizar por WhatsApp", { wa: "Hola Trasciende, quiero información. Mi consulta: " + q }]);
      ops.push(["Ver los temas", "inicio"]);
      opciones(ops);
    }).catch(function () {
      e.remove(); hist.pop();
      respuestaGuiada(q);
    }).then(function () { ocupado = false; });
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (ocupado) return;
    var q = input.value.trim(); if (!q) return;
    input.value = ""; burbuja(q, "yo");
    if (IA) preguntarIA(q); else respuestaGuiada(q);
  });

  function primerNodo() {
    var p = location.pathname;
    if (/paginas-web/.test(p)) return "web";
    if (/apps-y-plataformas/.test(p)) return "app";
    if (/publicacion-en-tiendas/.test(p)) return "tiendas";
    return "inicio";
  }

  // iPhone: con el teclado abierto la ventana se ajusta a la zona visible, para que el campo de texto no quede tapado
  function ajustarTeclado() {
    var vv = window.visualViewport; if (!vv || !abierto) return;
    if (window.innerWidth <= 520) { panel.style.height = vv.height + "px"; panel.style.top = vv.offsetTop + "px"; bajar(); }
  }
  if (window.visualViewport) { window.visualViewport.addEventListener("resize", ajustarTeclado); window.visualViewport.addEventListener("scroll", ajustarTeclado); }

  function abrir() {
    abierto = true; panel.classList.add("abierto"); document.documentElement.classList.add("ast-abierto"); btn.setAttribute("aria-expanded", "true"); btn.innerHTML = ICO_X; ajustarTeclado();
    saludo.classList.remove("ver"); saludo.style.display = "none";
    if (!iniciado) {
      iniciado = true; var p = primerNodo();
      if (p === "inicio") ir("inicio");
      else { burbuja("Hola, soy el asistente de Trasciende Technology. Veo que estás viendo este servicio:"); ir(p); }
    }
    if (!window.matchMedia('(pointer: coarse)').matches) setTimeout(function () { input.focus({ preventScroll: true }); }, 200);
    else setTimeout(function () { panel.querySelector('.ast-cerrar').focus({ preventScroll: true }); }, 200);
  }
  function cerrar() {
    abierto = false; panel.classList.remove("abierto"); document.documentElement.classList.remove("ast-abierto"); panel.style.height = ""; panel.style.top = ""; btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = ICO_CHAT; btn.focus();
  }
  btn.addEventListener("click", function () { abierto ? cerrar() : abrir(); });
  saludo.addEventListener("click", abrir);
  panel.querySelector(".ast-cerrar").addEventListener("click", cerrar);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && abierto) cerrar(); });

  // Saludo breve a los 6 segundos, una sola vez por visita
  var visto = false; try { visto = sessionStorage.getItem("astSaludo") === "1"; } catch (e) {}
  if (!visto) setTimeout(function () { if (!abierto) { saludo.classList.add("ver"); try { sessionStorage.setItem("astSaludo", "1"); } catch (e) {} setTimeout(function () { saludo.classList.remove("ver"); }, 7000); } }, 6000);
})();
