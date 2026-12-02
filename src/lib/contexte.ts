import maxmind, { type CityResponse, type Reader } from "maxmind";
import UAParser from "ua-parser-js";

// Contexte technique joint aux messages du formulaire, sans cookie ni stockage chez le visiteur :
// - ville approximative déduite de l'adresse IP, avec la base locale DB-IP City Lite (CC BY 4.0),
//   sans appel à un service extérieur ;
// - appareil, système et navigateur lus dans les en-têtes envoyés par le navigateur ;
// - temps passé, texte collé, provenance, projets ouverts : calculés par la page au moment de l'envoi.

const DB_PATH = process.env.GEOIP_DB || `${process.cwd()}/geo/dbip-city-lite.mmdb`;
let readerPromise: Promise<Reader<CityResponse> | null> | null = null;

function geoReader() {
  readerPromise ??= maxmind.open<CityResponse>(DB_PATH).catch((e) => {
    console.warn("[contact] base de géolocalisation indisponible :", (e as Error).message);
    return null;
  });
  return readerPromise;
}

const pick = (names?: Record<string, string>) => (names ? names.fr || names.en || Object.values(names)[0] : "");

export async function villeDepuisIp(ip: string): Promise<string> {
  if (!ip || !maxmind.validate(ip)) return "inconnue";
  if (/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|fc|fd)/i.test(ip)) return "réseau local";
  const reader = await geoReader();
  if (!reader) return "non disponible";
  const r = reader.get(ip);
  if (!r) return "inconnue";
  const parts = [pick(r.city?.names), pick(r.subdivisions?.[0]?.names), pick(r.country?.names)].filter(Boolean);
  return [...new Set(parts)].join(", ") || "inconnue";
}

export function appareil(headers: Headers) {
  const ua = headers.get("user-agent") ?? "";
  const p = new UAParser(ua).getResult();
  const hintMobile = headers.get("sec-ch-ua-mobile");
  const hintOs = (headers.get("sec-ch-ua-platform") ?? "").replace(/"/g, "");
  const type =
    p.device.type === "mobile" || hintMobile === "?1"
      ? "Téléphone"
      : p.device.type === "tablet"
        ? "Tablette"
        : "Ordinateur";
  const os = [hintOs || p.os.name, hintOs ? "" : p.os.version].filter(Boolean).join(" ") || "inconnu";
  const navigateur = [p.browser.name, p.browser.major].filter(Boolean).join(" ") || "inconnu";
  const modele = [p.device.vendor, p.device.model].filter(Boolean).join(" ");
  return { type: modele ? `${type} (${modele})` : type, os, navigateur };
}

export function langue(headers: Headers) {
  return (headers.get("accept-language") ?? "").split(",")[0]?.trim() || "inconnue";
}

function duree(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) return "inconnu";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${String(s % 60).padStart(2, "0")} s`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
}

type PageContext = {
  timeOnPageMs?: unknown;
  visibleMs?: unknown;
  pastedChars?: unknown;
  typedChars?: unknown;
  maxScroll?: unknown;
  projectsSeen?: unknown;
  referrer?: unknown;
  utm?: unknown;
  viewport?: unknown;
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : NaN);
const txt = (v: unknown, max = 120) => (typeof v === "string" ? v.slice(0, max).trim() : "");

export function lignesPage(c: PageContext | undefined, messageLength: number): [string, string][] {
  if (!c || typeof c !== "object") return [["Contexte de la page", "non transmis (envoi sans JavaScript)"]];
  const total = num(c.timeOnPageMs);
  const visible = num(c.visibleMs);
  const pasted = num(c.pastedChars) || 0;
  const typed = num(c.typedChars) || 0;
  let colle = "Non, tapé au clavier";
  if (pasted > 0 && typed < 5) colle = `Oui, en entier (${pasted} caractères collés)`;
  else if (pasted > 0) colle = `En partie (${pasted} caractères collés, ${typed} tapés)`;
  else if (typed === 0 && messageLength > 0) colle = "Indéterminé (saisie automatique ou dictée ?)";
  const projets = Array.isArray(c.projectsSeen) ? c.projectsSeen.map((p) => txt(p, 60)).filter(Boolean).slice(0, 10) : [];
  const scroll = num(c.maxScroll);
  return [
    ["Temps sur le site", `${duree(total)}${Number.isFinite(visible) && visible < total - 5000 ? ` (dont ${duree(visible)} onglet au premier plan)` : ""}`],
    ["Description collée ?", colle],
    ["Arrivé depuis", [txt(c.referrer) || "accès direct ou inconnu", txt(c.utm)].filter(Boolean).join(" · ")],
    ["Projets ouverts", projets.join(", ") || "aucun"],
    ["Page parcourue", Number.isFinite(scroll) ? `${Math.min(100, Math.round(scroll))} %` : "inconnu"],
    ["Taille d'écran", txt(c.viewport, 20) || "inconnue"],
  ];
}
