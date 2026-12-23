/**
 * Une soirée entière avec de faux téléphones reliés au vrai serveur local : combien de temps met un geste, combien pèse le flux, que se passe-t-il quand ça coupe.
 * node tests/charge.mjs http://localhost:4321 CODE [téléphones] [épreuves]
 */
import type { Geste, ImageControle, VueEcran, VueManette } from "../src/commun";
import { creerPilote } from "../src/pilote";

const [, , base = "http://localhost:4321", code = "ABCD", nombre = "8", epreuves = "4"] = process.argv;
const FIGURINES = ["gobelin", "ours", "chat", "nain", "parrain", "coureur", "gorille", "randonneur", "durag"];
const mesures = { gestes: [] as number[], effets: [] as number[], images: [] as number[], octetsTele: 0, octetsTel: 0, refus: 0, coupures: 0 };
const debut = performance.now();

/** Lit un flux SSE et le relit s'il casse. */
async function lire(chemin: string, cookie: string, recevoir: (nom: string, d: string) => void, compter: (n: number) => void, arret: () => boolean, controleur: { coupe: AbortController }) {
  while (!arret()) {
    controleur.coupe = new AbortController();
    try {
      const r = await fetch(base + chemin, { headers: { cookie }, signal: controleur.coupe.signal });
      let reste = "";
      const d = new TextDecoder();
      for await (const m of r.body as unknown as AsyncIterable<Uint8Array>) {
        compter(m.length);
        reste += d.decode(m, { stream: true });
        for (let i = reste.indexOf("\n\n"); i >= 0; i = reste.indexOf("\n\n")) {
          const bloc = reste.slice(0, i);
          reste = reste.slice(i + 2);
          const nom = /^event: (.+)$/m.exec(bloc)?.[1];
          const donnees = /^data: (.*)$/m.exec(bloc)?.[1];
          if (nom && donnees !== undefined) recevoir(nom, donnees);
        }
      }
    } catch {
      mesures.coupures++;
      await new Promise((ok) => setTimeout(ok, 700));
    }
  }
}

let fini = false;
let ecran: VueEcran | null = null;
const phases: string[] = [];
const regards = new Set<(i: ImageControle) => void>();
let imageA = 0;
void lire("/flux/ecran", "", (nom, d) => {
  if (nom === "vue") {
    ecran = JSON.parse(d) as VueEcran;
    const p = `${ecran.phase}${ecran.phase === "jeu" ? ":" + ecran.jeu?.id : ""}`;
    if (phases.at(-1) !== p) phases.push(p);
    imageA = 0;
  } else if (nom === "image") {
    const t = performance.now();
    if (imageA) mesures.images.push(t - imageA);
    imageA = t;
    if (d.startsWith('{"k":"c"')) regards.forEach((f) => f(JSON.parse(d) as ImageControle));
  }
}, (n) => (mesures.octetsTele += n), () => fini, { coupe: new AbortController() });

async function telephone(i: number) {
  const r = await fetch(`${base}/rejoindre`, { method: "POST", body: JSON.stringify({ code, nom: `Tel ${i + 1}`, figurine: FIGURINES[i % FIGURINES.length] }) });
  if (!r.ok) throw new Error(`Rejoindre : ${r.status} ${await r.text()}`);
  const cookie = r.headers.get("set-cookie")!.split(";")[0];
  let attente: { t: number } | null = null;
  const envoyer = async (g: Geste) => {
    const t = performance.now();
    if (g.type === "pret" || g.type === "reponse") attente = { t };
    const q = await fetch(`${base}/geste`, { method: "POST", headers: { cookie }, body: JSON.stringify(g) });
    mesures.gestes.push(performance.now() - t);
    if (!q.ok) mesures.refus++;
  };
  const pilote = creerPilote((g) => void envoyer(g).catch(() => {}));
  regards.add(pilote.regarder);
  const lien = { coupe: new AbortController() };
  void lire("/flux/moi", cookie, (nom, d) => {
    if (nom !== "vue") return;
    if (attente) {
      mesures.effets.push(performance.now() - attente.t);
      attente = null;
    }
    pilote.voir(JSON.parse(d) as VueManette);
  }, (n) => (mesures.octetsTel += n), () => fini, lien);
  return { envoyer, lien };
}
const tels: Awaited<ReturnType<typeof telephone>>[] = [];
for (let i = 0; i < Number(nombre); i++) tels.push(await telephone(i));
await tels[0].envoyer({ type: "regler", reglages: { nombre: Number(epreuves) as 3 | 4 | 6 } });
await tels[0].envoyer({ type: "lancer" });
// Un téléphone au hasard perd son flux toutes les huit secondes.
const casse = setInterval(() => tels[Math.floor(Math.random() * tels.length)].lien.coupe.abort(), 8_000);
while ((ecran as VueEcran | null)?.phase !== "souvenir") await new Promise((ok) => setTimeout(ok, 300));
clearInterval(casse);
fini = true;
const s = (performance.now() - debut) / 1000;
const q = (l: number[], p: number) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)]?.toFixed(1);
console.log(JSON.stringify({
  duree_s: Math.round(s), deroule: phases.join(" > "),
  gestes: { nombre: mesures.gestes.length, mediane_ms: q(mesures.gestes, 0.5), p99_ms: q(mesures.gestes, 0.99), refuses: mesures.refus },
  geste_puis_vue: { nombre: mesures.effets.length, mediane_ms: q(mesures.effets, 0.5), p99_ms: q(mesures.effets, 0.99) },
  entre_deux_images: { nombre: mesures.images.length, mediane_ms: q(mesures.images, 0.5), p95_ms: q(mesures.images, 0.95), p99_ms: q(mesures.images, 0.99) },
  debit_tele_ko_s: +(mesures.octetsTele / 1024 / s).toFixed(1), debit_par_telephone_ko_s: +(mesures.octetsTel / 1024 / s / tels.length).toFixed(2), coupures: mesures.coupures,
  classement: (ecran as unknown as VueEcran).joueurs.map((j) => `${j.nom} ${j.points}`),
}, null, 1));
process.exit(0);
