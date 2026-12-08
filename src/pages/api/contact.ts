import type { APIRoute } from "astro";
import { appareil, langue, lignesPage, villeDepuisIp } from "../../lib/contexte";

// Route serveur : reçoit le formulaire de contact et envoie un e-mail via l'API Brevo.
// Variables d'environnement (à définir dans Dokploy, jamais dans le dépôt) :
//   BREVO_API_KEY      clé API Brevo (obligatoire en production)
//   CONTACT_TO         destinataire (défaut : thomas.cunin@outlook.fr)
//   CONTACT_FROM       expéditeur, sur un domaine authentifié dans Brevo
//   CONTACT_FROM_NAME  nom affiché de l'expéditeur (défaut : « Site thomas-cunin.fr »)
//   GEOIP_DB           chemin de la base DB-IP City Lite (défaut : ./geo/dbip-city-lite.mmdb)
export const prerender = false;

const TYPES = ["Site vitrine", "Application web", "Refonte d'un site", "Je ne sais pas encore"];
const ALLOWED_HOSTS = ["thomas-cunin.fr", "www.thomas-cunin.fr", "localhost", "127.0.0.1"];
const MIN_FILL_MS = 3000;
const RATE_MAX = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

const env = (k: string) => (process.env[k] ?? "").trim();

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// Traefik (Dokploy) écrase X-Real-Ip avec l'adresse réelle du visiteur : on la préfère à
// X-Forwarded-For, dont le début peut être inventé par le client.
function clientIp(request: Request, fallback: string) {
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  const xff = (request.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return xff[xff.length - 1] || fallback || "inconnu";
}

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

function originOk(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // envoi classique sans JavaScript : certains navigateurs n'envoient pas Origin
  try {
    return ALLOWED_HOSTS.includes(new URL(origin).hostname);
  } catch {
    return false;
  }
}

async function readBody(request: Request) {
  const ct = request.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    const j = await request.json();
    return { ...j, type: Array.isArray(j.type) ? j.type : j.type ? [j.type] : [] };
  }
  const fd = await request.formData();
  const o: Record<string, unknown> = {};
  for (const k of ["name", "email", "phone", "message", "website", "t"]) o[k] = fd.get(k) ?? "";
  o.type = fd.getAll("type");
  return o;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const wantsJson = (request.headers.get("accept") ?? "").includes("application/json");
  const ok = () =>
    wantsJson ? json({ ok: true }) : new Response(null, { status: 303, headers: { Location: "/?envoye=1#contact" } });
  const fail = (error: string, status: number) =>
    wantsJson
      ? json({ ok: false, error }, status)
      : new Response(`${error} Écrivez-moi à thomas.cunin@outlook.fr.`, {
          status,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });

  if (!originOk(request)) return fail("Requête refusée.", 403);

  let raw: Record<string, unknown>;
  try {
    raw = await readBody(request);
  } catch {
    return fail("Formulaire illisible.", 400);
  }
  const str = (k: string, max: number) => String(raw[k] ?? "").trim().slice(0, max);
  const name = str("name", 100);
  const email = str("email", 200);
  const phone = str("phone", 30);
  const message = str("message", 5000);
  const types = (raw.type as unknown[]).map(String).filter((t) => TYPES.includes(t));

  // Pièges à robots : on répond « ok » sans rien envoyer.
  if (str("website", 200)) return ok();
  // Spammeur récurrent : même nom à chaque fois, on ignore sans rien envoyer.
  if (/robertgex/i.test(`${name} ${email} ${message}`)) return ok();
  const t = Number(str("t", 20));
  if (t && Date.now() - t < MIN_FILL_MS) return ok();

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 10) {
    return fail("Merci de remplir votre nom, un e-mail valide et quelques mots sur votre idée.", 400);
  }

  const ip = clientIp(request, clientAddress);
  if (rateLimited(ip)) {
    return fail("Trop de messages envoyés depuis votre connexion, réessayez plus tard.", 429);
  }

  const apiKey = env("BREVO_API_KEY");
  const to = env("CONTACT_TO") || "thomas.cunin@outlook.fr";
  const from = env("CONTACT_FROM");
  const fromName = env("CONTACT_FROM_NAME") || "Site thomas-cunin.fr";

  const subject = `Nouveau projet : ${name}${types.length ? ` (${types.join(", ")})` : ""}`;
  const lines = [
    ["Nom", name],
    ["E-mail", email],
    ["Téléphone", phone || "non renseigné"],
    ["Type de projet", types.join(", ") || "non précisé"],
  ];
  const dev = appareil(request.headers);
  const ctxLines: [string, string][] = [
    ["Ville (approx., d'après l'IP)", await villeDepuisIp(ip)],
    ["Appareil", dev.type],
    ["Système", dev.os],
    ["Navigateur", dev.navigateur],
    ["Langue", langue(request.headers)],
    ...lignesPage(raw.context as Parameters<typeof lignesPage>[0], message.length),
  ];
  const text = `${lines.map(([k, v]) => `${k} : ${v}`).join("\n")}\n\nMessage :\n${message}\n\nContexte (automatique) :\n${ctxLines.map(([k, v]) => `${k} : ${v}`).join("\n")}\n`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#141414">
<h2 style="margin:0 0 12px;color:#00766E">Nouveau message depuis thomas-cunin.fr</h2>
<table style="border-collapse:collapse">${lines
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;font-weight:bold">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`)
    .join("")}</table>
<p style="margin:16px 0 6px;font-weight:bold">Message</p>
<div style="white-space:pre-wrap;background:#F6F0E4;border-left:4px solid #00766E;padding:12px 14px">${esc(message)}</div>
<p style="margin:20px 0 6px;font-weight:bold;color:#00766E">Contexte (automatique)</p>
<table style="border-collapse:collapse;font-size:14px;color:#333">${ctxLines
    .map(([k, v]) => `<tr><td style="padding:3px 12px 3px 0;font-weight:bold;white-space:nowrap">${esc(k)}</td><td style="padding:3px 0">${esc(v)}</td></tr>`)
    .join("")}</table>
<p style="margin-top:16px;color:#666;font-size:13px">Répondez directement à cet e-mail pour écrire à ${esc(name)}.</p></div>`;

  if (!apiKey || !from) {
    if (import.meta.env.DEV) {
      console.log("[contact] BREVO_API_KEY ou CONTACT_FROM absent : message non envoyé (mode dev)\n" + subject + "\n" + text);
      return ok();
    }
    console.error("[contact] BREVO_API_KEY ou CONTACT_FROM manquant");
    return fail("Le formulaire est momentanément indisponible.", 503);
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: fromName, email: from },
        to: [{ email: to, name: "Thomas Cunin" }],
        replyTo: { email, name },
        subject,
        htmlContent: html,
        textContent: text,
        tags: ["contact-site"],
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error("[contact] Brevo a répondu", res.status, (await res.text()).slice(0, 500));
      return fail("L'envoi n'a pas marché.", 502);
    }
  } catch (e) {
    console.error("[contact] erreur d'envoi", e);
    return fail("L'envoi n'a pas marché.", 502);
  }
  return ok();
};

export const ALL: APIRoute = () => new Response("Méthode non autorisée", { status: 405, headers: { Allow: "POST" } });
