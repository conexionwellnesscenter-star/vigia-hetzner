// Vigía de cupos en Hetzner para Club Duchi.
// Revisa cada 20 segundos (durante ~4,5 minutos por corrida) si hay cupo en los planes baratos
// y manda un aviso al celular (app ntfy) con un botón que abre la compra ya armada.
// Solo MIRA: la llave de Hetzner es de solo lectura y este programa nunca compra nada.
"use strict";
const fs = require("fs");
const TOKEN = process.env.HCLOUD_TOKEN, TEMA = process.env.NTFY_TOPIC, PROYECTO = process.env.PROYECTO || "17030969";
const PRUEBA = process.env.PRUEBA === "true";
// orden de preferencia: 8 GB primero, después 4 GB
const PLANES = [ // Daniel (5-dic-2026): nada de 4 GB, solo 8 GB para tener espacio de sobra
  { t: "cx33", txt: "CX33 · 4 núcleos · 8 GB · 80 GB (el mismo de tu amigo)" },
  { t: "cax21", txt: "CAX21 (ARM) · 4 núcleos · 8 GB · 80 GB" },
];
const SITIOS = { nbg1: "Núremberg (Alemania)", fsn1: "Falkenstein (Alemania)", hel1: "Helsinki (Finlandia)" };
const ORDEN_SITIO = ["nbg1", "fsn1", "hel1"];
const ESTADO = "estado.json";
const dormir = ms => new Promise(r => setTimeout(r, ms));
const link = (t, l) => `https://console.hetzner.com/projects/${PROYECTO}/servers/create?location=${l}&type=${t}&useIPv4=true&useIPv6=true&usePrivateNet=false`;

async function avisar(titulo, mensaje, url) {
  const r = await fetch("https://ntfy.sh/", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ topic: TEMA, title: titulo, message: mensaje, priority: 5, tags: ["rotating_light"],
      ...(url ? { click: url, actions: [{ action: "view", label: "Comprar ahora", url, clear: true }] } : {}) }),
  });
  if (!r.ok) console.log("No se pudo avisar:", r.status, await r.text());
}

async function revisar() {
  const r = await fetch("https://api.hetzner.cloud/v1/server_types?per_page=50", { headers: { authorization: "Bearer " + TOKEN } });
  if (!r.ok) throw new Error("Hetzner respondió " + r.status + ": " + (await r.text()).slice(0, 200));
  const { server_types } = await r.json();
  const hay = [];
  for (const p of PLANES) {
    const st = server_types.find(s => s.name === p.t); if (!st) continue;
    for (const loc of st.locations || []) if (loc.available && SITIOS[loc.name]) {
      const precio = ((st.prices || []).find(x => x.location === loc.name) || {}).price_monthly;
      hay.push({ ...p, loc: loc.name, precio: precio ? Number(precio.gross).toFixed(2) : null });
    }
  }
  hay.sort((a, b) => PLANES.findIndex(p => p.t === a.t) - PLANES.findIndex(p => p.t === b.t) || ORDEN_SITIO.indexOf(a.loc) - ORDEN_SITIO.indexOf(b.loc));
  return hay;
}

(async () => {
  if (!TOKEN || !TEMA) { console.log("Faltan los secretos HCLOUD_TOKEN o NTFY_TOPIC"); process.exit(1); }
  if (PRUEBA) {
    await avisar("🧪 Prueba del vigía Hetzner", "Si te llegó esto, el aviso funciona. Cuando haya cupo, este botón te lleva a la compra ya armada.", link("cpx22", "nbg1"));
    console.log("Aviso de prueba enviado"); return;
  }
  let antes = {}; try { antes = JSON.parse(fs.readFileSync(ESTADO, "utf8")); } catch (e) {}
  const fin = Date.now() + 270000; let ahora = {};
  while (Date.now() < fin) {
    let hay = [];
    try { hay = await revisar(); } catch (e) { console.log(e.message); await dormir(20000); continue; }
    ahora = {}; for (const h of hay) ahora[h.t + "@" + h.loc] = Date.now();
    const nuevos = hay.filter(h => !antes[h.t + "@" + h.loc]);
    if (nuevos.length) {
      const m = nuevos[0];
      const lista = nuevos.map(h => "• " + h.txt + " en " + SITIOS[h.loc] + (h.precio ? " · " + h.precio + " al mes con IVA" : "")).join("\n");
      await avisar("🔔 ¡Hay cupo en Hetzner! " + m.t.toUpperCase(), lista + "\n\nToca para abrir la compra ya armada y dale «Create & Buy now». Corre: el cupo dura minutos.", link(m.t, m.loc));
      console.log("AVISO:", lista);
    } else console.log(new Date().toISOString(), hay.length ? "sigue el mismo cupo" : "sin cupo");
    antes = ahora;
    fs.writeFileSync(ESTADO, JSON.stringify(antes));
    await dormir(20000);
  }
})().catch(e => { console.log("Error:", e.message); process.exit(1); });
