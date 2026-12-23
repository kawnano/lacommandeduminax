/** L'orage vu de derrière l'avion : l'équipage, les enseignes qui arrivent, la foudre, la piste, et la meule de foin. */
import { echelle, suite, tourY, tourZ, translation, appliquer, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { aleatoire, creerPieces } from "@/components/jeux/plein-jour/pieces";
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { rgb } from "@/components/jeux/ville3d/briques";
import type { PoseFigurine } from "../socle/figurines";
import type { Ambiance, Lampe, Objet, PanneauPose, PleinJour, Vue } from "../socle/moteur";
import { CALME } from "../socle/toile";
import { creerTroupe, type Figurine } from "../socle/troupe";
import { allumer, traitsDe, type IdBalise } from "./balises";
import * as M from "./modeles";
import { PISTE, type Cap, type EnCours, type Evenement, type Fumee, type Partie, type Passager } from "./regles";

const NUIT: Ambiance = {
  soleil: [0.35, 0.8, 0.5],
  cSoleil: [0.5, 0.55, 0.92],
  ciel: [0.2, 0.23, 0.5],
  sol: [0.14, 0.11, 0.26],
  brume: [0.036, 0.036, 0.13],
  densite: 0.0075,
  haut: [0.005, 0.008, 0.05],
  bas: [0.1, 0.06, 0.24],
  montee: 2.4,
};
const TEINTES: Record<Fumee, string> = { verte: "#58e06c", rose: "#ff6fb0", jaune: "#ffd035" };
const OR: P3[] = [
  [1, 0.72, 0.1],
  [1, 0.93, 0.62],
  [1, 0.4, 0.22],
];
const PAILLE: P3[] = [
  [0.9, 0.55, 0.08],
  [1, 0.75, 0.25],
];
const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
const borner = (u: number) => Math.max(0, Math.min(1, u));
const adoucir = (u: number) => u * u * (3 - 2 * u);
export const PILOTE: Figurine = "randonneur";
const VERS: Record<Cap, [number, number]> = { gauche: [-4.6, 0], droite: [4.6, 0], haut: [0, 2.9], bas: [0, -2.4] };
const SIEGES: P3[] = [
  [-1.12, -0.62, 1.0],
  [0, -0.62, 1.08],
  [1.12, -0.62, 1.0],
];
const COTE = 512;
/** La hauteur du sol sous l'avion au début de la descente. */
const HAUT = 15;

type Mode = "accueil" | "vol" | "fin";
type Bouffee = { x: number; y: number; z: number; r: number; vie: number; c: number };

export function creerScene(m: PleinJour, taille: () => { l: number; h: number }) {
  const troupe = creerTroupe(m, 1.95);
  const pieces = creerPieces(OR);
  const paille = creerPieces(PAILLE);
  const avion = m.mailler(M.avion());
  const helice = m.mailler(M.helice());
  const nuages = [0, 1, 2].map((n) => m.mailler(M.nuage(n, "#1a1d4a", "#8f9be0")));
  const noirs = [3, 4].map((n) => m.mailler(M.nuage(n, "#14152e", "#363b66")));
  const lune = m.mailler(M.lune());
  const ville = m.mailler(M.ville());
  const rues = m.mailler(M.rues());
  const halo = m.panneau(128, 128);
  const lueur = halo.g.createRadialGradient(64, 64, 14, 64, 64, 64);
  lueur.addColorStop(0, "rgb(255 226 160 / .55)");
  lueur.addColorStop(0.45, "rgb(170 150 255 / .16)");
  lueur.addColorStop(1, "rgb(120 110 255 / 0)");
  halo.g.fillStyle = lueur;
  halo.g.fillRect(0, 0, 128, 128);
  halo.maj();
  const eclairs = [0, 1, 2].map((n) => m.mailler(M.eclair(n)));
  const pluie = m.mailler(M.pluie());
  const porteur = m.mailler(M.porteur());
  const sol = m.mailler(M.sol());
  const pistes = Object.fromEntries((["rouge", "verte", "bleue"] as const).map((c) => [c, m.mailler(M.piste(M.COULEURS_PISTE[c]))]));
  const meule = m.mailler(M.meule());
  const fumees = [TEINTES.verte, TEINTES.rose, TEINTES.jaune, "#20212f"].map((c) => m.mailler(M.bouffee(c)));
  const neons = new Map<IdBalise, ReturnType<PleinJour["panneau"]>>();
  const neon = (id: IdBalise) => {
    let p = neons.get(id);
    if (!p) {
      p = m.panneau(COTE, COTE);
      allumer(p.g, id, COTE);
      p.maj();
      neons.set(id, p);
    }
    return p;
  };

  let t = 0;
  let mode: Mode = "accueil";
  let partie: Partie | null = null;
  let equipage: Passager[] = ["ours", "gorille", "chat"];
  let fin: { foin: boolean; t: number; pose: Partie["pose"] } | null = null;
  // L'avion
  let x = 0;
  let y = 0;
  let roulis = 0;
  let tangage = 0;
  let secousse = 0;
  let chute = 0;
  let suie = 0;
  let flash = 0;
  let foudre: { n: number; x: number; z: number; t: number } | null = null;
  let passee: { id: IdBalise; z: number; bon: boolean } | null = null;
  // La caméra : derrière en vol, devant à l'accueil et à la fin.
  let lacet = 2.5;
  let pente = 0.16;
  let defile = 0;
  let suitX = 0;
  let suitY = 0;
  let large = 3.4;
  let marges: Vue["marges"] = [70, 0, 300, 0];
  let vitesse = 1;
  let zSol = 0;
  let bouffees: Bouffee[] = [];
  const humeurs: { nom: NomExpression; reste: number }[] = [0, 1, 2, 3].map(() => ({ nom: "neutre", reste: 0 }));
  const tetes = [Math.PI, Math.PI, Math.PI, Math.PI];
  const bonds = [0, 0, 0];
  /** Celui qui demande se lève et se penche vers nous : son visage doit se lire. */
  const leves = [0, 0, 0];
  const ciel = Array.from({ length: 20 }, (_, i) => {
    const bas = i < 11;
    return { x: (((i * 0.618) % 1) - 0.5) * (bas ? 46 : 60), y: bas ? -8.5 - (i % 3) : 5 + ((i * 3.7) % 9), z: -((i * 0.381) % 1) * 120, e: bas ? 2 + (i % 3) * 0.5 : 1.1 + (i % 4) * 0.3, n: i % 3 };
  });
  for (const c of ciel) if (c.y > 0 && Math.abs(c.x) < 14) c.x += Math.sign(c.x || 1) * 14;

  const crier = (nom: NomExpression, duree: number, qui?: number) => humeurs.forEach((h, i) => (qui === undefined || qui === i) && Object.assign(h, { nom, reste: duree }));
  const abord = () => partie?.encours.find((c) => c.e.quoi !== "balise");
  const balise = () => partie?.encours.find((c) => c.e.quoi === "balise");
  /** Où en est l'enseigne : elle surgit de la brume, puis approche sans se presser. */
  const zBalise = (c: EnCours) => {
    const a = borner(c.t / 1.3);
    const u = borner((c.t - 1.3) / Math.max(0.1, c.duree - 1.3));
    return c.t < 1.3 ? -150 + adoucir(a) * 118 : -32 + u * u * 24 + u * 3;
  };

  function evenement(ev: Evenement) {
    if (ev.quoi === "etape") {
      if (ev.e.quoi === "passager") {
        bonds[ev.e.qui] = 1;
        crier(ev.e.humeur, 99, ev.e.qui + 1);
      }
    } else if (ev.quoi === "bon") {
      if (ev.e.quoi === "balise") {
        passee = { id: ev.e.id, z: -5, bon: true };
        pieces.confettis(x, y + 3, -5, CALME ? 8 : 40);
        crier("content", 1.6);
      } else if (ev.e.quoi === "passager") {
        crier("attendri", 2.2, ev.e.qui + 1);
        bonds[ev.e.qui] = 1;
        pieces.confettis(x + SIEGES[ev.e.qui][0], y + 2, 1, CALME ? 4 : 14);
      } else crier("fier", 1.8, 0);
    } else if (ev.quoi === "frayeur") {
      secousse = 1;
      if (ev.e?.quoi === "balise") {
        passee = { id: ev.e.id, z: -5, bon: false };
        foudre = { n: Math.floor(t * 7) % 3, x: x + 0.5, z: -3.2, t: 0 };
        flash = 1;
        suie = 1;
        crier("choque", 2.4);
      } else if (ev.e?.quoi === "passager") {
        crier("peur", 2.2);
        crier("crie", 2.6, ev.e.qui + 1);
        bonds[ev.e.qui] = 1.6;
      } else if (ev.e?.quoi === "panne") {
        chute = 1;
        crier("crie", 2.2);
        for (let i = 0; i < 7; i++) bouffees.push({ x: x + 2.9 + aleatoire(1), y: y + aleatoire(1), z: -1.5 + aleatoire(1), r: 0.7, vie: 1.6, c: 3 });
      } else crier("choque", 2);
    } else if (ev.quoi === "tire") crier("concentre", 9, 0);
    else if (ev.quoi === "pose") {
      if (ev.pose === "patates" || ev.pose === "ailleurs") secousse = 1.2;
      crier(ev.pose === "plume" ? "victoire" : ev.pose === "correct" ? "content" : "colere", 99);
      crier(ev.pose === "plume" ? "fier" : ev.pose === "correct" ? "content" : "gene", 99, 0);
    }
  }

  const posee = () => (partie && (partie.phase !== "vol" || fin) ? HAUTEUR_SOL() : null);
  /** La hauteur de l'avion au-dessus du sol pendant l'approche. */
  function HAUTEUR_SOL() {
    if (!partie) return HAUT;
    if (partie.phase === "piste") return HAUT - adoucir(borner(partie.tPhase / (PISTE.choix * (partie.aDeux ? 1.35 : 1)))) * (HAUT - 5);
    if (partie.phase === "arrondi") return 5 - borner(partie.tPhase / (PISTE.arrondi + 0.3)) * 3.9;
    return 1.1;
  }
  let hauteurSol = HAUT;

  function pas(dt: number) {
    t += dt;
    pieces.avancer(dt);
    paille.avancer(dt);
    const enVol = mode === "vol" && partie;
    const b = balise();
    // Où l'avion veut aller
    let but: [number, number] = [Math.sin(t * 0.5) * 0.35, Math.sin(t * 0.9) * 0.16];
    if (enVol && partie) {
      if (partie.phase === "vol" && partie.cap) but = [VERS[partie.cap][0], VERS[partie.cap][1]];
      if (partie.phase !== "vol") but = [(partie.couloir - 1) * 8, 0];
    }
    if (mode === "fin") but = [x, 0];
    const avantX = x;
    const avantY = y;
    x = doux(x, but[0], dt, 2.6);
    y = doux(y, but[1] - chute * 3.4, dt, chute > 0.3 ? 6 : 2.6);
    chute = Math.max(0, chute - dt * 0.8);
    const vx = (x - avantX) / Math.max(dt, 1e-3);
    const vy = (y - avantY) / Math.max(dt, 1e-3);
    roulis = doux(roulis, -vx * 0.06, dt, 6);
    tangage = doux(tangage, fin?.foin ? -0.34 : vy * 0.045, dt, 6);
    secousse = Math.max(0, secousse - dt * 1.1);
    suie = Math.max(0, suie - dt * 0.28);
    flash = Math.max(0, flash - dt * 2.4);
    if (foudre && (foudre.t += dt) > 0.42) foudre = null;
    if (!foudre && mode !== "fin" && !CALME && Math.random() < dt * 0.13) {
      foudre = { n: Math.floor(Math.random() * 3), x: aleatoire(44), z: -70, t: 0 };
      flash = Math.max(flash, 0.45);
    }
    // Le décor défile ; il file quand le cap est pris.
    const presse = b && partie?.cap && partie.encours.length === 1 ? 1.9 : 1;
    vitesse = doux(vitesse, mode === "fin" ? 0 : presse, dt, mode === "fin" ? 1.4 : 3);
    defile += dt * 9 * vitesse;
    for (const c of ciel) {
      c.z += dt * 17 * vitesse;
      if (c.z > 14) c.z -= 134;
    }
    if (passee && (passee.z += dt * 30) > 26) passee = null;
    if (posee() !== null) {
      hauteurSol = doux(hauteurSol, HAUTEUR_SOL(), dt, 5);
      zSol += dt * 26 * vitesse;
    } else {
      hauteurSol = HAUT + 24;
      zSol = 0;
    }
    if (fin) fin.t += dt;
    // La fumée du moteur
    const a = abord();
    if (a?.e.quoi === "panne" && Math.random() < dt * 16) bouffees.push({ x: x + 2.95 + aleatoire(0.3), y: y + 0.45, z: -1.7, r: 0.26, vie: 1.5, c: ["verte", "rose", "jaune"].indexOf(a.e.fumee) });
    for (const q of bouffees) {
      q.z += dt * 4.6;
      q.y += dt * 1.1;
      q.x -= dt * 0.5;
      q.r += dt * 0.55;
      q.vie -= dt;
    }
    bouffees = bouffees.filter((q) => q.vie > 0);
    // Les visages et les têtes qui se tournent
    humeurs.forEach((h, i) => {
      if ((h.reste -= dt) > 0) return;
      const calme: NomExpression[] = ["concentre", "neutre", "sourire", "pensif", "blase"];
      h.nom = mode === "accueil" ? (["defi", "content", "malicieux", "sourire"] as const)[i] : i ? calme[1 + ((i + Math.floor(t / 6)) % 4)] : "concentre";
      h.reste = 1;
    });
    if (a?.e.quoi === "passager") humeurs[a.e.qui + 1] = { nom: a.e.humeur, reste: 0.2 };
    tetes.forEach((l, i) => {
      const parle = a?.e.quoi === "passager" && a.e.qui === i - 1;
      const seTourne = i > 0 && (parle || humeurs[i].reste > 1.0);
      const cible = mode === "fin" ? Math.PI : seTourne ? Math.PI * (i === 1 ? 0.12 : i === 3 ? -0.12 : 0) : Math.PI + Math.sin(t * 0.7 + i * 2) * 0.3;
      tetes[i] = l + Math.atan2(Math.sin(cible - l), Math.cos(cible - l)) * (1 - Math.exp(-dt * 9));
    });
    bonds.forEach((v, i) => (bonds[i] = Math.max(0, v - dt * 1.7)));
    leves.forEach((v, i) => (leves[i] = doux(v, a?.e.quoi === "passager" && a.e.qui === i ? 1 : 0, dt, 9)));
    // La caméra
    const devant = mode === "accueil" || mode === "fin";
    const { l, h } = taille();
    const debout = h > l;
    lacet = doux(lacet, mode === "accueil" ? 2.55 + Math.sin(t * 0.25) * 0.18 : mode === "fin" ? (fin?.foin ? 2.35 : 2.6) : 0, dt, 2.2);
    pente = doux(pente, mode === "accueil" ? 0.2 : mode === "fin" ? 0.24 : partie && partie.phase !== "vol" ? 0.3 : 0.17, dt, 2.2);
    large = doux(large, devant ? (debout ? 3.5 : 4.4) : debout ? 4.1 : 5.4, dt, 2.2);
    suitX = doux(suitX, x * (devant ? 1 : partie && partie.phase !== "vol" ? 0.8 : 0.45), dt, 4);
    suitY = doux(suitY, y * (debout ? 0.45 : 0.75), dt, 4);
  }

  /** L'avion, là où il est, penché et secoué. */
  function pose(): Matrice {
    const s = CALME ? 0 : secousse * secousse;
    const saute = fin && fin.pose === "patates" ? Math.abs(Math.sin(fin.t * 5)) * Math.max(0, 1.4 - fin.t) * 1.6 : 0;
    return suite(translation(x + Math.sin(t * 47) * 0.16 * s, y + Math.sin(t * 61) * 0.16 * s + saute + (fin?.foin ? 1.9 : 0), fin?.foin ? 1.2 : 0), tourZ(roulis + Math.sin(t * 39) * 0.05 * s + (fin?.foin ? 0.16 : 0)), tourX(tangage));
  }

  function dessiner() {
    const devant = mode === "accueil" || mode === "fin";
    const { l, h } = taille();
    const couche = l > h;
    const P = pose();
    const objets: Objet[] = [{ maille: avion, M: P }];
    const panneaux: PanneauPose[] = [];
    const figurines: PoseFigurine[] = [];
    const lampes: Lampe[] = [{ p: appliquer(P, [0, 2.3, -0.6]), c: [1.5, 0.95, 0.45], portee: 7 }];
    const tourne = t * (mode === "fin" ? Math.max(0, 1 - (fin?.t ?? 0) * 0.4) : 1) * 26;
    for (const s of [-1, 1]) objets.push({ maille: helice, M: suite(P, translation(s * 2.95, 0.05, -3.44), tourZ(tourne * s)), sansOmbre: true });
    // L'équipage
    const pilote = humeurs[0];
    figurines.push(...troupe.poser(PILOTE, { x: 0, y: -0.2, z: -1.5, lacet: tetes[0], taille: 1, parent: P, humeur: { nom: pilote.nom, t: t * 1000 }, teinte: noircir(0) }));
    equipage.forEach((id, i) => {
      const [sx, sy, sz] = SIEGES[i];
      const parle = abord()?.e;
      const demande = parle?.quoi === "passager" && parle.qui === i;
      const bond = Math.sin(borner(bonds[i]) * Math.PI) * 0.5 + leves[i] * (0.62 + Math.abs(Math.sin(t * 5)) * (CALME ? 0 : 0.1));
      figurines.push(...troupe.poser(id, { x: sx, y: sy + bond, z: sz + leves[i] * 0.55, lacet: tetes[i + 1], taille: 0.94 + leves[i] * 0.5, parent: P, humeur: { nom: humeurs[i + 1].nom, t: t * 1000 + i * 700, qui: i, parle: demande }, teinte: noircir(i + 1) }));
    });
    // Le ciel, la pluie, la foudre
    if (hauteurSol > HAUT + 6 || mode === "accueil") for (const c of ciel) objets.push({ maille: nuages[c.n], M: suite(translation(c.x, c.y, c.z), echelle(c.e)), sansOmbre: true });
    else for (const c of ciel) if (c.y > 0) objets.push({ maille: nuages[c.n], M: suite(translation(c.x * 1.4, c.y + 8, c.z), echelle(c.e)), sansOmbre: true });
    if (mode !== "fin" && !CALME)
      for (const k of [0, 1]) {
        const d = ((t * 1.9 + k * 0.5) % 1) * 20;
        objets.push({ maille: pluie, M: translation(suitX - (mode === "accueil" ? 6 : 0), 9 - d, k * 3 + d * 0.5 - 4 + (mode === "accueil" ? 9 : 0)), sansOmbre: true });
      }
    if (foudre) {
      objets.push({ maille: eclairs[foudre.n], M: suite(translation(foudre.x, y + (foudre.z < -20 ? 8 : 0.4), foudre.z), echelle(foudre.z < -20 ? 2.2 : 0.8)), sansOmbre: true });
      lampes.push({ p: [foudre.x, y + 4, foudre.z + 2], c: [3, 3, 4], portee: 26 });
    }
    // La lune et la ville, toujours tout au fond de l'image ; ses rues défilent entre les nuages.
    const fond = suite(translation(suitX * 0.9, 0, 0), tourY(devant ? 2.55 : 0));
    const L = suite(fond, translation(couche ? -21 : -10, devant ? 15 : couche ? 9.5 : 10, -88));
    panneaux.push({ p: halo, M: suite(L, translation(0, 0, -1), echelle(30, 30, 1)), lueur: 1, ajoute: true });
    objets.push({ maille: lune, M: suite(L, echelle(4.4)), sansOmbre: true });
    const auSol = posee() !== null;
    objets.push({ maille: ville, M: suite(fond, auSol ? suite(translation(0, y - hauteurSol, -165), echelle(1.8)) : translation(0, -9.5, -82)), sansOmbre: true });
    if (!auSol) for (const k of [0, 1, 2]) objets.push({ maille: rues, M: suite(fond, translation(0, -21, ((defile + k * 42) % 126) - 104)), sansOmbre: true });
    // L'enseigne
    const b = balise();
    const enseigne = (id: IdBalise, z: number) => {
      const flotte = Math.sin(t * 1.1) * 0.12;
      const Q = suite(translation(0, (couche ? 2.7 : 3) + (z + 8) * 0.06 + flotte, z), tourZ(Math.sin(t * 0.8) * 0.03));
      objets.push({ maille: porteur, M: Q, sansOmbre: true });
      panneaux.push({ p: neon(id), M: suite(Q, translation(0, 0, 0.02), echelle(6.2, 6.2, 1)), lueur: 1 });
      const [r, v, bl] = rgb(traitsDe(id)[0][0]).map((k) => (k / 255) ** 2);
      lampes.push({ p: [0, 4.5, z + 5], c: [r * 1.3, v * 1.3, bl * 1.3], portee: 22 });
    };
    if (b?.e.quoi === "balise") enseigne(b.e.id, zBalise(b));
    if (passee) {
      enseigne(passee.id, passee.z);
      if (!passee.bon) for (const k of [0, 1]) objets.push({ maille: noirs[k], M: suite(translation(x + (k ? 2.6 : -2.4), y - 0.4 + k, passee.z - 1), echelle(1.5)), sansOmbre: true });
    }
    for (const q of bouffees) objets.push({ maille: fumees[q.c], M: suite(translation(q.x, q.y, q.z), echelle(q.r * borner(q.vie * 2.2))), sansOmbre: true });
    // Le sol
    if (posee() !== null && partie) {
      const S = translation(0, y - hauteurSol, 0);
      const avance = zSol % 4;
      if (!fin?.foin) partie.vol.pistes.forEach((c, i) => objets.push({ maille: pistes[c], M: suite(S, translation((i - 1) * 8, 0, avance)) }));
      objets.push({ maille: sol, M: suite(S, translation(fin?.foin ? 6 : 0, 0, Math.min(36, zSol * 0.16))) });
      if (fin?.foin) objets.push({ maille: meule, M: suite(translation(x + 0.4, y - 1.1, -1.7), echelle(0.8)) });
    }
    const f = CALME ? flash * 0.35 : flash;
    const ambiance: Ambiance = { ...NUIT, cSoleil: NUIT.cSoleil.map((c) => c * (1 + f * 2.2)) as P3, ciel: NUIT.ciel.map((c) => c + f * 0.7) as P3, bas: NUIT.bas.map((c) => c + f * 0.35) as P3, haut: NUIT.haut.map((c) => c + f * 0.2) as P3 };
    const lointain = !devant && !(partie && partie.phase !== "vol");
    m.rendre({
      vue: { cible: devant ? [suitX, suitY + 0.75, -0.2] : [suitX, suitY + (lointain ? (couche ? 2.2 : 2.6) : 1.4), -1], lacet, pente, demiL: large, demiH: devant ? (fin?.foin ? 2.7 : 1.9) : lointain ? (couche ? 4.7 : 4.3) : 3.8, fov: 0.72, marges },
      ambiance,
      objets,
      figurines,
      panneaux,
      pieces: [...pieces.toutes(), ...paille.toutes()],
      ombre: { centre: [x, y, 0], rayon: 9 },
      t,
      lampes,
      airFigurines: [
        [0.5 + f, 0.54 + f, 0.8 + f],
        [0.86 + f, 0.86 + f, 1.06 + f],
      ],
    });
  }
  const noircir = (i: number): readonly [number, number, number] => {
    const k = 1 - suie * (i % 2 ? 0.72 : 0.8);
    return [k, k, k];
  };

  return {
    pas,
    dessiner,
    evenement,
    charger: (qui: readonly Figurine[]) => {
      for (const id of [PILOTE, ...qui]) troupe.charger(id);
      return troupe.pretes();
    },
    marger: (q: Vue["marges"]) => void (marges = q),
    accueil() {
      mode = "accueil";
      partie = null;
      fin = null;
      passee = null;
      suie = 0;
    },
    commencer(p: Partie) {
      mode = "vol";
      partie = p;
      fin = null;
      equipage = p.vol.passagers;
      for (const e of p.vol.etapes) if (e.quoi === "balise") neon(e.id);
      bouffees = [];
      passee = null;
      suie = chute = secousse = 0;
      humeurs.forEach((h) => (h.reste = 0));
    },
    finir(foin: boolean) {
      mode = "fin";
      passee = null;
      fin = { foin, t: 0, pose: partie?.pose ?? null };
      hauteurSol = 1.1;
      if (!foin) return;
      flash = 0.6;
      y = 0;
      crier("ko", 99);
      crier("gene", 99, 0);
      crier("colere", 99, 2);
      for (let i = 0; i < (CALME ? 10 : 60); i++) paille.lancer({ x: x + aleatoire(4), y: 2, z: aleatoire(4), vx: aleatoire(9), vy: 4 + Math.random() * 6, vz: aleatoire(9), a: Math.random() * 6, b: Math.random() * 6, va: aleatoire(9), vb: aleatoire(9), e: 0.16, c: PAILLE[i % 2], vie: 3 });
    },
    /** Où est la tête d'un passager, à l'écran : sa bulle s'y accroche. */
    ou: (i: number) => m.projeter(appliquer(pose(), [SIEGES[i][0], SIEGES[i][1] + 3.7, SIEGES[i][2] + 0.5])),
  };
}
export type Scene = ReturnType<typeof creerScene>;
