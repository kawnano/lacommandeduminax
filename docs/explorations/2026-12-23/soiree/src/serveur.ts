/**
 * Le serveur de la soirée, pour l'essayer chez soi : aucun paquet à installer, rien ne sort du Wi-Fi.
 * Le même principe que les salons du site : l'état vit ici, chaque écran reçoit un flux (SSE) et envoie ses gestes par des requêtes courtes.
 */
import { randomBytes } from "node:crypto";
import { createReadStream, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { networkInterfaces } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import type { Geste } from "./commun";
import { creerSoiree, ErreurSoiree } from "./moteur";
import { imageQr } from "./qr";

const option = (nom: string, defaut: string) => process.argv[process.argv.indexOf(`--${nom}`) + 1 || Infinity] ?? defaut;
const PORT = Number(option("port", "4321"));
const ROBOTS = Number(option("fictifs", "0"));
const PUBLIC = join(import.meta.dirname, "public");
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE = option("code", [...randomBytes(4)].map((o) => ALPHABET[o % ALPHABET.length]).join(""));
/** Un battement régulier : un téléphone qui ne l'entend plus sait que son flux est mort, même si rien ne le lui a dit. */
const BATTEMENT_MS = 2_500;
/** Un appareil trop lent : on saute des images plutôt que de les empiler. */
const FILE_MAX = 48 * 1024;
const TYPES: Record<string, string> = { ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".corps": "application/octet-stream" };

const adresseLocale = () => {
  const l = Object.values(networkInterfaces()).flatMap((x) => x ?? []).filter((x) => x.family === "IPv4" && !x.internal).map((x) => x.address);
  return l.find((a) => a.startsWith("192.168.")) ?? l.find((a) => a.startsWith("10.")) ?? l[0] ?? "localhost";
};
const BASE = `http://${adresseLocale()}:${PORT}`;

type Flux = { r: ServerResponse; octets: number; sautees: number };
const ecrans = new Set<Flux>();
const telephones = new Map<string, Set<Flux>>();
const evenement = (nom: string, donnees: string) => `event: ${nom}\ndata: ${donnees}\n\n`;
function pousser(l: Iterable<Flux> | undefined, texte: string, jetable = false) {
  for (const f of l ?? []) {
    if (jetable && f.r.writableLength > FILE_MAX) f.sautees++;
    else {
      f.r.write(texte);
      f.octets += Buffer.byteLength(texte);
    }
  }
}
const soiree = creerSoiree({
  code: CODE,
  envoyerEcran: (m) => (typeof m === "string" ? pousser(ecrans, evenement("image", m), true) : pousser(ecrans, evenement("vue", JSON.stringify(m)))),
  envoyer: (id, m) => pousser(telephones.get(id), evenement("vue", JSON.stringify(m))),
});
if (ROBOTS) soiree.robots(ROBOTS);
const heure = () => performance.now();
setInterval(() => soiree.battre(heure()), 16);
setInterval(() => {
  const b = evenement("bat", String(Math.round(heure())));
  pousser(ecrans, b);
  for (const l of telephones.values()) pousser(l, b);
}, BATTEMENT_MS);

let photo: { n: number; image: Buffer } | null = null;
const direPhoto = () => evenement("photo", photo ? JSON.stringify(`/photo/${photo.n}.jpg`) : "null");

const jetonDe = (q: IncomingMessage) => /(?:^|;\s*)soiree=([\w-]{16,64})/.exec(q.headers.cookie ?? "")?.[1] ?? null;
async function corps(q: IncomingMessage, max: number): Promise<Buffer> {
  const l: Buffer[] = [];
  let n = 0;
  for await (const m of q) {
    n += (m as Buffer).length;
    if (n > max) throw new ErreurSoiree("Trop gros.");
    l.push(m as Buffer);
  }
  return Buffer.concat(l);
}
const repondre = (r: ServerResponse, statut: number, d: unknown = {}, entetes: Record<string, string> = {}) => r.writeHead(statut, { "content-type": "application/json", "cache-control": "no-store", ...entetes }).end(JSON.stringify(d));
function ouvrirFlux(q: IncomingMessage, r: ServerResponse): Flux {
  r.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", "x-accel-buffering": "no" });
  q.socket.setNoDelay(true);
  r.write("retry: 700\n\n");
  return { r, octets: 0, sautees: 0 };
}
const page = (titre: string, script: string, donnees: object) =>
  `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#2447b8"><link rel="icon" href="data:,"><link rel="stylesheet" href="/soiree.css"><style>html,body{margin:0;height:100%;background:#15121f;overscroll-behavior:none}#racine{height:100dvh}#racine>.gs-tele{height:100%}</style></head><body><div id="racine"></div><script>window.GS=${JSON.stringify(donnees).replace(/</g, "\\u003c")}</script><script src="/${script}.js"></script></body></html>`;

const serveur = createServer(async (q, r) => {
  const url = new URL(q.url ?? "/", BASE);
  const chemin = url.pathname;
  try {
    if (q.method === "POST") {
      // Seules nos propres pages écrivent ici.
      if (q.headers.origin && new URL(q.headers.origin).host !== q.headers.host) return repondre(r, 403);
      if (chemin === "/rejoindre") {
        const d = JSON.parse(String(await corps(q, 2_000))) as { code?: unknown; nom?: unknown; figurine?: unknown };
        if (String(d.code).toUpperCase() !== CODE) return repondre(r, 404, { erreur: "Aucune soirée avec ce code." });
        const jeton = jetonDe(q) ?? randomBytes(18).toString("base64url");
        const id = soiree.rejoindre(jeton, String(d.nom ?? ""), String(d.figurine ?? ""));
        return repondre(r, 200, { moi: id }, { "set-cookie": `soiree=${jeton}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400` });
      }
      if (chemin === "/geste") {
        const id = soiree.joueurDuJeton(jetonDe(q) ?? "");
        if (!id) return repondre(r, 401);
        soiree.geste(id, JSON.parse(String(await corps(q, 2_000))) as Geste);
        return r.writeHead(204).end();
      }
      if (chemin === "/photo") {
        if (soiree.phase !== "photo" && soiree.phase !== "souvenir") return repondre(r, 409);
        const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(await corps(q, 4_000_000)));
        if (!m) return repondre(r, 400);
        photo = { n: (photo?.n ?? 0) + 1, image: Buffer.from(m[1], "base64") };
        pousser(ecrans, direPhoto());
        for (const l of telephones.values()) pousser(l, direPhoto());
        return r.writeHead(204).end();
      }
      return repondre(r, 404);
    }
    if (chemin === "/flux/ecran") {
      const f = ouvrirFlux(q, r);
      ecrans.add(f);
      r.write(direPhoto());
      soiree.ecran(true, heure());
      return void r.on("close", () => {
        ecrans.delete(f);
        soiree.ecran(false, heure());
      });
    }
    if (chemin === "/flux/moi") {
      const id = soiree.joueurDuJeton(jetonDe(q) ?? "");
      if (!id) return void r.writeHead(204).end(); // 204 : le navigateur n'insiste pas
      const f = ouvrirFlux(q, r);
      if (!telephones.has(id)) telephones.set(id, new Set());
      telephones.get(id)!.add(f);
      r.write(direPhoto());
      soiree.connecter(id, true, heure());
      return void r.on("close", () => {
        telephones.get(id)?.delete(f);
        soiree.connecter(id, false, heure());
      });
    }
    if (chemin === "/ping") return r.writeHead(204, { "cache-control": "no-store" }).end();
    if (photo && chemin === `/photo/${photo.n}.jpg`) return r.writeHead(200, { "content-type": "image/jpeg", "cache-control": "private, max-age=86400" }).end(photo.image);
    if (chemin === "/ecran") return r.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }).end(page("La grande soirée", "tele", { adresse: BASE.replace("http://", ""), qr: imageQr(`${BASE}/${CODE}`) }));
    if (chemin === "/" || /^\/[A-Za-z]{4}$/.test(chemin)) return r.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }).end(page("La grande soirée", "telephone", { code: chemin.slice(1).toUpperCase(), moi: !!soiree.joueurDuJeton(jetonDe(q) ?? "") }));
    const f = normalize(join(PUBLIC, decodeURIComponent(chemin)));
    const type = TYPES[extname(f)];
    if (!f.startsWith(PUBLIC + sep) || !type || !statSync(f, { throwIfNoEntry: false })?.isFile()) return repondre(r, 404);
    // Une connexion par fichier : après une coupure, le téléphone n'a pas de vieilles connexions mortes à épuiser avant de rouvrir son flux.
    r.writeHead(200, { "content-type": type, "cache-control": "public, max-age=3600", connection: "close" });
    createReadStream(f).pipe(r);
  } catch (e) {
    if (r.headersSent) return void r.end();
    repondre(r, e instanceof ErreurSoiree || e instanceof SyntaxError ? 400 : 500, { erreur: e instanceof ErreurSoiree ? e.message : "Demande incomprise." });
  }
});
serveur.keepAliveTimeout = 60_000;
serveur.on("error", (e: NodeJS.ErrnoException) => {
  console.error(e.code === "EADDRINUSE" ? `Le port ${PORT} est déjà pris. Essaie avec --port ${PORT + 1}` : e.message);
  process.exit(1);
});
serveur.listen(PORT, () => console.log(`\n  Le grand écran   http://localhost:${PORT}/ecran\n  Les téléphones   ${BASE}/${CODE}\n\n  Même Wi-Fi pour tout le monde. Ctrl+C pour arrêter.\n`));
