/**
 * Le plateau télé de la grande soirée, en 3D : chaque joueur se tient sur sa colonne, et sa colonne sort du sol avec ses points. Derrière, l'écran
 * géant (ce qu'on y lit est dans Ecran.tsx, posé dessus) ; à gauche, L'IA présente. Le même moteur montre le quai du contrôleur.
 * La scène reçoit la vue du serveur et se débrouille : qui saute, qui boude, où regarde la caméra.
 */
import { IDENTITE, suite, tourY, translation, echelle, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { creerPleinJour, type Ambiance, type Envoi, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import { ecrire, type Panneau } from "@/components/jeux/plein-jour/panneaux";
import { creerPieces } from "@/components/jeux/plein-jour/pieces";
import { creerTroupe } from "@/components/jeux/plein-jour/troupe";
import type { Maille, P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { butinA, EPREUVES, type ImageControle, type ImageJet, type JoueurVue, type VueEcran } from "./commun";
import { gainDe, mise, peurDuCoffre, ranger } from "./mise";
import { creerBateau, type Bateau } from "./magot/scene";
import * as M from "./modeles";
import { creerMoteurPlat } from "./plat";

const TITRE = "400 $ 'Bowlby One', sans-serif";
/** La hauteur d'une figurine. */
export const HAUTEUR = 2.3;
export const LUMIERE: Ambiance = {
  soleil: [-0.34, 0.86, 0.72],
  cSoleil: [1.62, 1.44, 1.16],
  ciel: [0.34, 0.38, 0.6],
  sol: [0.36, 0.3, 0.36],
  brume: [0.03, 0.07, 0.3],
  densite: 0.004,
  haut: [0.02, 0.05, 0.24],
  bas: [0.05, 0.11, 0.42],
  montee: 1,
};
export const JOUR_QUAI: Ambiance = { ...LUMIERE, soleil: [-0.45, 0.9, 0.6], cSoleil: [1.45, 1.36, 1.18], ciel: [0.42, 0.47, 0.56], sol: [0.34, 0.34, 0.38], brume: [0.35, 0.42, 0.52], haut: [0.2, 0.26, 0.36], bas: [0.35, 0.42, 0.52] };
const CONFETTIS: P3[] = [[1, 0.6, 0.03], [0.75, 0.06, 0.04], [1, 0.9, 0.65], [0.06, 0.2, 0.85], [0.1, 0.65, 0.6]];
const L_IA = { x: -8.05, z: 0.5 };
export const CONTROLEUR = { x: 8.55, z: 0.1, taille: 1.95 };
/** Un coureur, par rapport à sa taille sur le plateau. */
const COUREUR = 0.84;
const VOL = 0.62;
/** Le quai se regarde d'un peu haut : chaque couloir se voit en entier. */
export const PENTE_QUAI = 0.8;
/** Le quai se cadre sur ses couloirs : à deux joueurs, ils sont plus gros qu'à dix. En bas, de quoi écrire ce que dit L'IA. */
export function vueQuai(n: number) {
  const demiH = Math.max(4.8, n * M.PISTE.large * 0.38 + 2.55);
  return { cible: [0.75, 0.62, 0.35] as P3, lacet: 0, pente: PENTE_QUAI, demiL: 10.2, demiH };
}
/** La hauteur du panneau AVANCE : toujours en entier dans l'image, quel que soit le nombre de couloirs. */
export const hautSignal = (n: number) => Math.min(3.5, (vueQuai(n).demiH - 0.75 - ((n * M.PISTE.large) / 2 + 0.7) * Math.sin(PENTE_QUAI)) / Math.cos(PENTE_QUAI));
type Jet = ImageJet & { t: number; x0: number; y0: number; z0: number; pose: boolean };

type Acteur = {
  j: JoueurVue;
  x: number;
  z: number;
  /** La hauteur de sa colonne, et celle qu'elle vise. */
  h: number;
  but: number;
  /** Le saut en cours : temps écoulé, durée, hauteur. */
  saut: { t: number; d: number; h: number } | null;
  sauts: number;
  humeur: NomExpression;
  /** Se balance en rythme : il fête, il applaudit. */
  danse: number;
  lacet: number;
  allume: boolean;
  /** Le score écrit sur sa plaque. */
  score: number;
  ecrit: string;
  course: number;
  pas: number;
  /** Il vient de prendre une tomate, ou une fleur : sa tête change un instant. */
  recu: { quoi: ImageJet["quoi"]; t: number } | null;
};
export type Etiquette = { id: string; x: number; y: number; haut: number; visible: boolean };

const vers = (a: number, b: number, pas: number) => (a < b ? Math.min(b, a + pas) : Math.max(b, a - pas));
const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
const rgb = (h: string): P3 => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2) as P3;
/** Tourné autour de x : pour coucher un panneau par terre. */
const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};

export type Plateau = NonNullable<ReturnType<typeof creerPlateau>>;

/** Les volumes, envoyés à la carte graphique. */
function volumes(toile: HTMLCanvasElement, forcer: boolean, arret: AbortSignal) {
  const m = creerPleinJour(toile, { forcer });
  return m && { ...m, forme: (_: string, faire: () => Maille) => m.mailler(faire()), troupe: creerTroupe(m, HAUTEUR, arret) };
}

/** `plat` : avec des images toutes faites (plat.ts), pour une télé sans carte graphique. La scène sur cette toile ; null si l'appareil ne sait pas faire (l'écran passe alors à son dessin à plat). */
export function creerPlateau(toile: HTMLCanvasElement, { forcer = false, calme = false, plat = false }: { forcer?: boolean; calme?: boolean; plat?: boolean } = {}) {
  const arret = new AbortController();
  const moteur = plat ? creerMoteurPlat(toile, HAUTEUR) : volumes(toile, forcer, arret.signal);
  if (!moteur) return null;
  const r = moteur;
  const { forme, troupe } = r;
  troupe.charger("fee");
  const pieces = creerPieces(CONFETTIS);
  const maille = {
    rayons: forme("rayons", () => M.rayons()),
    sol: forme("sol", () => M.sol()),
    ecran: forme("ecran", () => M.ecranGeant()),
    pupitre: forme("pupitre", () => M.pupitre()),
    rampe: forme("rampe", () => M.rampe()),
    plaque: forme("plaque", () => M.plaque()),
    couronne: forme("couronne", () => M.couronne()),
    ampoules: [0, 1, 2].map((s) => [forme("ampoules", () => M.ampoules(s, false)), forme("ampoules", () => M.ampoules(s, true))]),
  };
  let coffre: Record<"corps" | "porte" | "butin" | "tablette", Envoi> | null = null;
  let quai: { n: number; sol: Envoi; ligne: Envoi; signal: Envoi; guerite: Envoi } | null = null;
  const teintes = new Map<string, { colonne: Envoi; anneau: Envoi; anneauAllume: Envoi; trace: Envoi }>();
  function aLaCouleur(c: string) {
    let m = teintes.get(c);
    if (!m) teintes.set(c, (m = { colonne: forme(`colonne-${c}`, () => M.colonne(c)), anneau: forme(`anneau-${c}`, () => M.anneau(c, false)), anneauAllume: forme(`anneauAllume-${c}`, () => M.anneau(c, true)), trace: forme(`trace-${c}`, () => M.trace(c)) }));
    return m;
  }
  const plaques = new Map<string, Panneau>();
  const pSignal = [0, 1, 2].map(() => r.panneau(1024, 192));
  const SIGNAL = [["AVANCE", "#7dff6a"], ["ATTENTION", "#ffb52e"], ["STOP", "#ff5a48"]] as const;
  const pRegard = r.panneau(512, 256);
  function ecrireFixes() {
    pSignal.forEach((p, i) => {
      p.g.clearRect(0, 0, p.l, p.h);
      ecrire(p.g, SIGNAL[i][0], { x: 20, y: 8, l: p.l - 40, h: p.h - 8, police: TITRE, max: 150, couleur: SIGNAL[i][1] });
      p.maj();
    });
    // Le regard du contrôleur : une nappe rouge qui s'ouvre depuis la droite.
    const { g, l, h } = pRegard;
    g.clearRect(0, 0, l, h);
    const d = g.createLinearGradient(l, 0, 0, 0);
    d.addColorStop(0, "rgba(255,60,40,.75)");
    d.addColorStop(1, "rgba(255,60,40,.22)");
    g.fillStyle = d;
    g.fillRect(0, 0, l, h);
    pRegard.maj();
  }
  ecrireFixes();
  void document.fonts?.load("400 40px 'Bowlby One'").then(
    () => {
      if (arret.signal.aborted) return;
      ecrireFixes();
      for (const a of acteurs) a.ecrit = "";
    },
    () => {},
  );

  let acteurs: Acteur[] = [];
  let v: VueEcran | null = null;
  let t = 0;
  let vue: Vue | null = null;
  let but: Vue & { vite: number } = { cible: [-0.4, 4.3, 0], lacet: 0, pente: 0.06, demiL: 8.95, demiH: 5, fov: 0.36, marges: [0, 0, 0, 0], vite: 3 };
  let balance = 0;
  let teinte: P3 = [1, 1, 1];
  let teinteBut: P3 = [1, 1, 1];
  let penombre = 0;
  let ampoulesVite = 1.6;
  /** La porte du coffre, de 0 (fermée) à 1 ; la descente de la tablette. */
  let porte = 0;
  let descente = 0;
  /** Le butin : quand il a commencé à monter (horloge de la scène), sa hauteur, et l'alarme qui bat. */
  let montee = 0;
  let tas = 0.25;
  let alarmeT = 0;
  /** Le demi-tour du contrôleur fait trembler le quai. */
  let secousse = 0;
  let jets: Jet[] = [];
  let iaRecu: { quoi: ImageJet["quoi"]; t: number } | null = null;
  let munitions: Record<"tomate" | "fleur" | "flaque", Envoi> | null = null;
  let parleT = 0;
  let paroleN = -1;
  let vuePrec = "";
  let gagnant: string | null = null;
  let milieu: string[] = [];
  // La course
  const images: ImageControle[] = [];
  let ecart: number | null = null;
  let regard = 0;
  let etatControle = 0;
  /** Un arrêt sur image, blanc, au moment de la photo. */
  const S = { photo: null as string | null };

  const decor = () => (v?.phase !== "jeu" ? "plateau" : v.jeu?.id === "controle" ? "quai" : v.jeu?.id === "magot" ? "bateau" : "plateau");
  /** Le bateau du magot (magot/scene.ts), construit dès que la règle s'affiche. */
  let bateau: Bateau | null = null;

  // --- La vue du serveur ---
  function placer() {
    if (!v) return;
    const places = ranger(v, milieu);
    milieu = places.ordre;
    for (const a of acteurs) {
      const { x, z } = places.de.get(a.j.id)!;
      if (a.x === Infinity) a.x = x;
      Object.assign(a, { bx: x, bz: z });
      if (Number.isNaN(a.z)) a.z = z;
    }
  }
  const sauter = (a: Acteur, h = 0.55, d = 0.5) => {
    if (!calme) a.saut = { t: 0, d, h };
  };
  /** L'humeur de chacun, et ce que fait la caméra, d'après la vue. */
  function montrer(n: VueEcran) {
    const avant = v;
    v = n;
    let change = acteurs.length !== n.joueurs.length;
    acteurs = n.joueurs.map((j) => {
      troupe.charger(j.figurine);
      const a = acteurs.find((x) => x.j.id === j.id);
      if (a) {
        a.j = j;
        return a;
      }
      change = true;
      return { j, x: Infinity, z: NaN, h: calme ? M.COLONNE.bas : -1.6, but: M.COLONNE.bas, saut: null, sauts: j.sauts, humeur: "content", danse: 0, lacet: 0, allume: false, score: j.points ?? 0, ecrit: "", course: 0, pas: 0, recu: null };
    });
    // Dès la règle affichée : le quai est prêt quand la course part.
    if (n.epreuve === "controle") {
      troupe.charger("controleur");
      batirQuai(n.joueurs.length);
    }
    if (n.epreuve === "magot") bateau ??= creerBateau(r, { calme, pieces, hauteur: HAUTEUR });
    if (n.parole && n.parole.n !== paroleN) {
      paroleN = n.parole.n;
      parleT = Math.min(4, 0.9 + n.parole.texte.length * 0.045);
    }
    const etape = `${n.phase}|${n.numero}|${n.jeu && "etape" in n.jeu ? `${n.jeu.id}${n.jeu.etape}${"n" in n.jeu ? n.jeu.n : ""}` : ""}|${n.ceremonie?.pas ?? ""}${n.ceremonie?.trophee?.joueur ?? ""}|${n.photo?.prise ?? ""}`;
    const nouvelle = etape !== vuePrec;
    vuePrec = etape;
    if (change || (nouvelle && (n.phase === "ceremonie" || n.phase === "photo" || avant?.phase === "photo" || avant?.phase === "souvenir"))) placer();
    const j = n.jeu;
    if (n.phase === "jeu" && j?.id === "magot") bateau?.montrer(n, nouvelle);
    const montant = (id: string) => gainDe(n, id);
    if (j?.id === "coffre" && nouvelle && j.etape === "monte") montee = t - j.depuis / 1000;
    if (j?.id === "coffre" && nouvelle && j.issue === "alarme") alarmeT = 2.6;
    const premier = [...acteurs].sort((a, b) => a.j.place - b.j.place);
    gagnant = n.ceremonie && ["premier"].includes(n.ceremonie.pas) ? n.ceremonie.podium[0] : null;

    for (const a of acteurs) {
      if (a.j.sauts !== a.sauts) {
        a.sauts = a.j.sauts;
        sauter(a, 0.8, 0.55);
      }
      const { h, humeur, danse, allume, bond } = mise(n, a.j, avant);
      if (bond && (nouvelle || n.jeu?.id === "coffre")) sauter(a, bond, 0.5 + bond * 0.1);
      a.but = h;
      a.humeur = humeur;
      a.danse = calme ? 0 : danse;
      a.allume = allume;
    }

    // Les lumières : celles de l'épreuve pendant l'épreuve, rouges pendant les impôts.
    const l = n.phase === "surprise" ? (n.surprise?.id === "impots" ? "#ff4a3a" : n.surprise?.id === "rideau" ? "#7d5cff" : "#ffd23a") : n.epreuve && (n.phase === "regle" || n.phase === "jeu") ? EPREUVES[n.epreuve].lumiere : "#ffffff";
    const c = rgb(l);
    teinteBut = [0, 1, 2].map((i) => 0.62 + 0.38 * c[i]) as P3;
    penombre = n.phase === "ceremonie" && n.ceremonie?.pas !== "premier" ? 0.45 : n.phase === "jeu" && j?.id === "coffre" && j.etape === "monte" ? 0.18 : n.phase === "surprise" ? 0.25 : 0;
    ampoulesVite = n.phase === "tirage" ? 9 : n.phase === "bilan" || n.phase === "ceremonie" ? 5 : 1.6;

    // Les confettis des grands moments.
    if (nouvelle && !calme) {
      if (n.phase === "ceremonie" && n.ceremonie?.pas === "premier") for (const x of [-6, -2, 2, 6]) pieces.confettis(x, 8.5, 0.5, 60);
      if (n.phase === "jeu" && j && j.id !== "magot" && "gains" in j && j.gains) for (const a of acteurs) if (montant(a.j.id) >= 18) pieces.confettis(a.x, a.but + HAUTEUR + 0.3, a.z + 0.3, 9);
      if (j?.id === "coffre" && j.issue === "vide") for (let i = 0; i < 26; i++) pieces.lancer({ x: (Math.random() - 0.5) * 2, y: 5, z: -0.8, vx: (Math.random() - 0.5) * 7, vy: 3 + Math.random() * 4, vz: 1 + Math.random() * 3, a: 0, b: 0, va: 9, vb: 7, e: 0.3, c: [1, 0.55, 0.02], vie: 2.4 });
      if (n.photo?.prise && avant?.photo && !avant.photo.prise) S.photo = null;
    }
    cadrer(nouvelle, premier);
  }

  /** La photo : tout le monde, les pieds près du bas de l'image. */
  function cadrePhoto(rapport: number) {
    const n = acteurs.length;
    const demiL = Math.max(4.4, (n * Math.min(1.36, 11 / n)) / 2 + 0.75);
    return { cible: [0, Math.max(2.1, demiL * rapport - 0.45), 0] as P3, lacet: 0, pente: 0.03, demiL, demiH: 2.35 };
  }
  /** Où regarde la caméra. */
  function cadrer(nouvelle: boolean, ordre: Acteur[]) {
    if (!v || !nouvelle) return;
    const large = { cible: [-0.42, 4.32, 0] as P3, lacet: 0, pente: 0.055, demiL: 9.02, demiH: 5.02, vite: 3 };
    let c: Partial<typeof but> = large;
    balance = 0;
    const de = (id: string | null | undefined) => acteurs.find((a) => a.j.id === id) as (Acteur & { bx: number }) | undefined;
    if (decor() === "quai") {
      c = { ...vueQuai(acteurs.length), vite: 30 };
    }
    else if (decor() === "bateau" && bateau) c = { ...bateau.camera(), vite: 60 };
    else if (v.phase === "bilan" && v.joueurs.some((j) => j.points !== null)) {
      c = { cible: [-0.4, 3.95, 0], pente: 0.02, demiL: 8.9, demiH: 4.7, lacet: 0, vite: 2.2 };
      balance = 0.07;
    } else if (v.phase === "surprise") {
      c = { ...large, demiL: 8.85, cible: [-0.2, 4.42, 0], demiH: 4.9 };
      balance = 0.03;
    } else if (v.phase === "ceremonie") {
      const p = v.ceremonie!;
      const a = de(p.trophee?.joueur);
      if (p.pas === "trophee" && a) c = { cible: [a.bx + 1.95, 2.35, 0], demiL: 4.3, demiH: 2.35, pente: 0.02, lacet: -0.12, vite: 3 };
      else {
        const g = de(p.podium[0])!;
        const x = [0, 1, 2].map((i) => de(p.podium[i])?.bx ?? 0);
        const milieu = (Math.max(...x) + Math.min(...x)) / 2;
        const demi = (Math.max(...x) - Math.min(...x)) / 2 + 1.9;
        c = p.pas === "premier" ? { cible: [g.bx, 4.35, 0], demiL: 6.4, demiH: 3.7, pente: -0.02, lacet: 0, vite: 1.3 } : { cible: [milieu, 3, 0], demiL: Math.max(5, demi), demiH: 3.6, pente: 0, lacet: 0, vite: 2.4 };
        balance = p.pas === "premier" ? 0.14 : 0.05;
      }
    } else if (v.phase === "photo") c = { ...cadrePhoto(9 / 16), vite: 2.6 };
    but = { ...but, ...c };
    if (!vue || calme || but.vite >= 30) vue = { ...but, cible: [...but.cible] };
    void ordre;
  }

  // --- Le temps ---
  function avancer(dt: number) {
    t += dt;
    parleT = Math.max(0, parleT - dt);
    if (decor() === "bateau" && bateau) {
      bateau.avancer(dt, !!v?.pause);
      but = { ...but, ...bateau.camera() };
      if (vue && (calme || but.vite >= 40)) vue = { ...but, cible: [...but.cible] };
    }
    if (vue) {
      const k = 1 - Math.exp(-dt * but.vite);
      for (const c of ["pente", "demiL", "demiH", "fov"] as const) vue[c] += (but[c] - vue[c]) * k;
      const lacet = but.lacet + (calme ? 0 : Math.sin(t * 0.42) * balance);
      vue.lacet += (lacet - vue.lacet) * k;
      vue.cible = vue.cible.map((x, i) => x + (but.cible[i] - x) * k) as P3;
      vue.fov = but.fov;
    }
    teinte = teinte.map((x, i) => doux(x, teinteBut[i] * (1 - penombre), dt, calme ? 60 : 4)) as P3;
    for (const a of acteurs as (Acteur & { bx: number; bz: number })[]) {
      a.x = calme ? a.bx : doux(a.x, a.bx, dt, 7);
      a.z = calme ? a.bz : doux(a.z, a.bz, dt, 7);
      const vite = v?.phase === "bilan" ? 2.4 : 5;
      a.h = calme ? a.but : doux(a.h, a.but, dt, vite);
      if (a.saut) {
        a.saut.t += dt;
        if (a.saut.t > a.saut.d) a.saut = null;
      }
      const p = a.j.points;
      if (p !== null) a.score = Math.abs(p - a.score) < 1 || calme ? p : doux(a.score, p, dt, 3.2);
    }
    const jeu = v?.phase === "jeu" ? v.jeu : null;
    const auCoffre = jeu?.id === "coffre";
    descente = calme ? Number(auCoffre) : doux(descente, auCoffre ? 1 : 0, dt, 4);
    const ouvert = auCoffre && (jeu.etape === "monte" || jeu.issue === "vide");
    // La porte s'ouvre en douceur, et claque quand l'alarme sonne.
    porte = calme ? Number(ouvert) : ouvert ? doux(porte, 1, dt, 3) : vers(porte, 0, dt * (auCoffre && jeu.issue === "alarme" ? 9 : 3));
    alarmeT = Math.max(0, alarmeT - dt);
    secousse = Math.max(0, secousse - dt * 2.6);
    if (auCoffre && jeu.etape === "monte") {
      const s = t - montee;
      tas = 0.25 + butinA(s * 1000) / 30;
      for (const a of acteurs) if (!jeu.ont.includes(a.j.id) && a.j.enLigne) a.humeur = peurDuCoffre(s);
    } else if (!auCoffre || jeu.etape === "attente") tas = 0.25;
    avancerJets(dt);
    pieces.avancer(dt);
    if (decor() === "quai") avancerCourse(dt);
    else if (images.length) {
      images.length = 0;
      ecart = null;
      for (const a of acteurs) a.course = 0;
    }
  }

  /** Une image de la course arrive ; `maintenant` : l'heure d'ici. */
  function recevoir(i: ImageControle, maintenant = Date.now()) {
    const o = i.ms - maintenant;
    ecart = ecart === null || o > ecart ? o : ecart + (o - ecart) * 0.02;
    images.push(i);
    if (images.length > 12) images.shift();
  }
  function avancerCourse(dt: number) {
    const fin = images.at(-1);
    if (!fin || ecart === null) return;
    const h = Date.now() + ecart - 80;
    let k = images.length - 1;
    while (k > 0 && images[k - 1].ms > h) k--;
    const b = images[k];
    const a = images[Math.max(0, k - 1)];
    const u = b.ms > a.ms ? Math.max(0, Math.min(1, (h - a.ms) / (b.ms - a.ms))) : 1;
    if (b.c === 2 && etatControle !== 2 && !calme) secousse = 1;
    etatControle = b.c;
    regard = calme ? Number(b.c === 2) : doux(regard, b.c === 2 ? 1 : b.c === 1 ? 0.45 : 0, dt, b.c === 2 ? 22 : 9);
    acteurs.forEach((x, i) => {
      const [p1, e] = b.l[i] ?? [0, 0];
      const p0 = a.l[i]?.[0] ?? p1;
      // Pris : il recule d'un bond, en glissant.
      const p = p0 + (p1 - p0) * u;
      const avant = x.course;
      x.course = p < x.course - 0.02 ? doux(x.course, p, dt, 9) : p;
      x.pas += Math.max(0, x.course - avant) * 62;
      x.humeur = !x.j.enLigne ? "dort" : e === 3 ? "victoire" : e === 2 ? "choque" : e === 1 ? "effort" : b.c === 2 ? "siffle" : "concentre";
      x.danse = e === 3 && !calme ? 1 : 0;
      if (e === 2 && !x.saut && avant - p > 0.05) sauter(x, 0.5, 0.45);
    });
  }

  // --- Les tomates et les fleurs ---
  const ouEst = (id: string): P3 | null => {
    if (id === "ia") return [L_IA.x, 0.5, L_IA.z];
    const a = acteurs.find((x) => x.j.id === id);
    return a ? [a.x, a.h + (a.saut ? 4 * (a.saut.t / a.saut.d) * (1 - a.saut.t / a.saut.d) * a.saut.h : 0), a.z] : null;
  };
  function jeter(i: ImageJet) {
    const d = ouEst(i.de);
    if (!d || !ouEst(i.vers) || decor() !== "plateau") return;
    jets.push({ ...i, t: calme ? VOL : 0, x0: d[0], y0: d[1] + 1.5, z0: d[2] + 0.7, pose: false });
    if (jets.length > 40) jets.shift();
  }
  function avancerJets(dt: number) {
    for (const x of jets) {
      x.t += dt;
      if (x.pose || x.t < VOL) continue;
      x.pose = true;
      const p = ouEst(x.vers);
      if (!p) continue;
      const a = acteurs.find((q) => q.j.id === x.vers);
      if (a) {
        a.recu = { quoi: x.quoi, t: 1.5 };
        if (!a.saut) sauter(a, x.quoi === "tomate" ? 0.14 : 0.3, 0.26);
      } else iaRecu = { quoi: x.quoi, t: 1.6 };
      if (calme) continue;
      const c: P3[] = x.quoi === "tomate" ? [[0.72, 0.03, 0.02], [0.9, 0.1, 0.04]] : [[1, 0.3, 0.5], [1, 0.75, 0.85]];
      for (let k = 0; k < 9; k++) pieces.lancer({ x: p[0], y: p[1] + 1.45, z: p[2] + 0.75, vx: (Math.random() - 0.5) * 5, vy: 1 + Math.random() * 3.5, vz: Math.random() * 2.5, a: 0, b: 0, va: 8, vb: 6, e: 0.12 + Math.random() * 0.08, c: c[k % 2], vie: 0.8 });
    }
    jets = jets.filter((x) => x.t < VOL + (x.quoi === "tomate" ? 1.7 : 2.2));
    for (const a of acteurs) if (a.recu && (a.recu.t -= dt) <= 0) a.recu = null;
    if (iaRecu && (iaRecu.t -= dt) <= 0) iaRecu = null;
  }
  function dessinerJets(o: Objet[]) {
    if (!jets.length) return;
    munitions ??= { tomate: forme("tomate", () => M.tomate()), fleur: forme("fleur", () => M.fleur()), flaque: forme("flaque", () => M.flaque()) };
    jets.forEach((x, i) => {
      const p = ouEst(x.vers);
      if (!p || !munitions) return;
      const cible: P3 = [p[0] + ((i % 3) - 1) * 0.16, p[1] + 1.35 + (i % 2) * 0.25, p[2] + 0.78];
      if (!x.pose) {
        const u = Math.min(1, x.t / VOL);
        const y = x.y0 + (cible[1] - x.y0) * u + 4 * u * (1 - u) * (1.1 + Math.abs(cible[0] - x.x0) * 0.16);
        o.push({ maille: munitions[x.quoi], M: suite(translation(x.x0 + (cible[0] - x.x0) * u, y, x.z0 + (cible[2] - x.z0) * u + 0.5 * Math.sin(u * 3.14)), rotationZ(x.t * 9), echelle(1.25)) });
      } else if (x.quoi === "tomate") {
        // Elle s'écrase, puis glisse.
        const s = x.t - VOL;
        const e = Math.min(1, 0.4 + s * 9) * Math.min(1, Math.max(0.01, (1.7 - s) * 4));
        o.push({ maille: munitions.flaque, M: suite(translation(cible[0], cible[1] - Math.max(0, s - 0.35) * 0.42, cible[2]), rotationZ(i), echelle(e * 1.15, e * 1.15, 1)) });
      } else {
        // La fleur reste piquée sur sa tête.
        const s = x.t - VOL;
        o.push({ maille: munitions.fleur, M: suite(translation(p[0] + ((i % 3) - 1) * 0.3, p[1] + HAUTEUR + 0.22, p[2] + 0.1), rotationZ(((i % 3) - 1) * -0.3 + (calme ? 0 : Math.sin(t * 6 + i) * 0.1)), echelle(Math.min(1, 0.3 + s * 6) * Math.min(1, Math.max(0.01, (2.2 - s) * 4)) * 1.2)) });
      }
    });
  }

  // --- Le dessin ---
  function plaqueDe(a: Acteur): Panneau {
    let p = plaques.get(a.j.id);
    if (!p) plaques.set(a.j.id, (p = r.panneau(256, 156)));
    const texte = a.j.points === null ? "?" : String(Math.round(a.score));
    if (texte !== a.ecrit) {
      a.ecrit = texte;
      p.g.clearRect(0, 0, p.l, p.h);
      ecrire(p.g, texte, { x: 12, y: 14, l: 232, h: 134, police: TITRE, max: 118, couleur: "#ffe9b0" });
      p.maj();
    }
    return p;
  }
  function dessinerPlateau(o: Objet[], f: PoseFigurine[], p: PanneauPose[]) {
    o.push({ maille: maille.rayons, M: suite(translation(0, 4.6, 0), calme ? IDENTITE : rotationZ(t * 0.012), translation(0, -4.6, 0)), sansOmbre: true }, { maille: maille.sol }, { maille: maille.ecran }, { maille: maille.rampe, sansOmbre: true });
    const pas = calme ? 0 : Math.floor(t * ampoulesVite) % 3;
    maille.ampoules.forEach(([eteinte, allumee], i) => o.push({ maille: i === pas || (calme && i !== 2) ? allumee : eteinte, sansOmbre: true }));
    // L'IA présente.
    o.push({ maille: maille.pupitre, M: translation(L_IA.x, 0, L_IA.z) });
    const elan = parleT > 0 && !calme ? Math.sin(t * 7) * 0.03 : 0;
    f.push(...troupe.poser("fee", { x: L_IA.x, y: 0.5, z: L_IA.z, taille: 1.12, lacet: 0.3 + (calme ? 0 : Math.sin(t * 0.6) * 0.1), regard: parleT > 0 ? 0.1 : 0.32, ecrase: elan + (calme ? 0 : Math.sin(t * 2) * 0.008), humeur: { nom: humeurIA(), t: t * 1000, parle: parleT > 0 } }));
    for (const a of acteurs) {
      const c = aLaCouleur(a.j.couleur);
      const [x, z] = [a.x, a.z];
      o.push({ maille: a.allume ? c.anneauAllume : c.anneau, M: translation(x, 0, z) }, { maille: c.colonne, M: translation(x, a.h, z) });
      if (a.h > 0.85 && v?.phase !== "photo" && v?.phase !== "souvenir") {
        const y = a.h - 0.62;
        o.push({ maille: maille.plaque, M: translation(x, y, z + M.COLONNE.r + 0.02) });
        p.push({ p: plaqueDe(a), M: suite(translation(x, y, z + M.COLONNE.r + 0.12), echelle(1, 0.6, 1)), lueur: 0.9 });
      }
      const u = a.saut ? a.saut.t / a.saut.d : 0;
      const saut = a.saut ? 4 * u * (1 - u) * a.saut.h : 0;
      const rythme = a.danse ? Math.abs(Math.sin(t * 5.2 + x)) * 0.16 * a.danse : 0;
      const ecrase = a.saut ? (u < 0.12 || u > 0.9 ? -0.12 : 0.07) : (calme ? 0 : Math.sin(t * 2.1 + x * 2) * 0.01) - (a.danse ? (0.16 - rythme) * 0.25 * a.danse : 0);
      const dort = !a.j.enLigne;
      const y = a.h + saut + rythme;
      f.push(...troupe.poser(a.j.figurine, { x, y, z, lacet: -x * 0.022 + (calme ? 0 : Math.sin(t * 0.7 + x * 3) * 0.07), roulis: (dort ? 0.09 : 0) + (a.danse ? Math.sin(t * 2.6 + x) * 0.05 * a.danse : 0), ecrase, teinte: dort ? [0.5, 0.52, 0.6] : undefined, humeur: { nom: a.recu && a.j.enLigne ? (a.recu.quoi === "tomate" ? "degoute" : "amoureux") : a.humeur, t: t * 1000, qui: a.j.id } }));
      if (gagnant === a.j.id || (v?.phase === "photo" && a.j.place === 1 && acteurs.length > 2)) o.push({ maille: maille.couronne, M: suite(translation(x, y + HAUTEUR + 0.28 + (calme ? 0 : Math.sin(t * 2) * 0.06), z), tourY(t * (calme ? 0 : 1.4)), echelle(1.25)) });
    }
    if (descente > 0.02) {
      coffre ??= { corps: forme("corps", () => M.coffreCorps()), porte: forme("porte", () => M.coffrePorte()), butin: forme("butin", () => M.butin()), tablette: forme("tablette", () => M.tablette()) };
      const j = v?.jeu?.id === "coffre" ? v.jeu : null;
      const tremble = calme ? 0 : alarmeT > 1.6 ? Math.sin(t * 47) * 0.05 : j?.etape === "monte" ? Math.sin(t * 41) * Math.min(0.03, Math.max(0, t - montee - 4) * 0.006) : 0;
      const T = translation(M.COFFRE.x + tremble, M.COFFRE.y + (1 - descente) * 7, M.COFFRE.z);
      o.push({ maille: coffre.tablette, M: T }, { maille: coffre.corps, M: T });
      if (porte > 0.02) o.push({ maille: coffre.butin, M: suite(T, translation(0, -1.2, 0.1), echelle(Math.min(1.12, 0.55 + tas * 0.5), Math.min(2, tas * 1.45), 1), translation(0, 1.2, 0)) });
      o.push({ maille: coffre.porte, M: suite(T, translation(-M.COFFRE.l + 0.36, 0, M.COFFRE.p - 0.05), tourY(-porte * 1.95)) });
    }
    dessinerJets(o);
  }
  function humeurIA(): NomExpression {
    if (!v) return "sourire";
    if (iaRecu) return iaRecu.quoi === "tomate" ? "rage" : "emu";
    if (v.phase === "surprise") return "malicieux";
    if (v.phase === "ceremonie") return v.ceremonie?.pas === "premier" ? "victoire" : "emu";
    if (v.phase === "photo" || v.phase === "souvenir") return "clin";
    if (v.pause) return "blase";
    const j = v.jeu;
    if (j?.id === "coffre" && j.issue) return j.issue === "vide" ? "blase" : "fourire";
    if (j && "gains" in j && j.gains) return Object.values(j.gains).some((g) => g > 0) ? "content" : "sceptique";
    return parleT > 0 ? "content" : "sourire";
  }
  function batirQuai(n: number) {
    if (quai?.n !== n) quai = { n, sol: forme(`quai-${n}`, () => M.quai(n)), ligne: forme("ligne", () => M.ligneDepart(n)), signal: forme("signal", () => M.signal()), guerite: forme("guerite", () => M.guerite()) };
    return quai;
  }
  function dessinerQuai(o: Objet[], f: PoseFigurine[], p: PanneauPose[]) {
    const n = acteurs.length;
    const { sol, ligne, signal, guerite } = batirQuai(n);
    const demi = (n * M.PISTE.large) / 2;
    o.push({ maille: sol }, { maille: ligne, sansOmbre: true });
    const ySignal = hautSignal(n);
    const zSignal = -demi - 0.7;
    o.push({ maille: signal, M: translation(-0.2, ySignal, zSignal), sansOmbre: true }, { maille: guerite, M: translation(CONTROLEUR.x, 0, CONTROLEUR.z) });
    p.push({ p: pSignal[etatControle], M: suite(translation(-0.2, ySignal, zSignal + 0.18), echelle(5.6, 1.05, 1)), lueur: 1 });
    if (regard > 0.05 && etatControle > 0) p.push({ p: pRegard, M: suite(translation((M.PISTE.x0 + M.PISTE.x1) / 2, 0.012, 0), tourX(-Math.PI / 2), echelle(M.PISTE.x1 - M.PISTE.x0 + 0.6, demi * 2, 1)), lueur: 1, opacite: etatControle === 2 ? regard : regard * 0.3 });
    f.push(...troupe.poser("controleur", { x: CONTROLEUR.x, y: 0.6, z: CONTROLEUR.z, taille: CONTROLEUR.taille * (1 + secousse * 0.14), lacet: 1.9 - regard * 2.6, tangage: regard * (secousse * 0.2 - 0.3), humeur: { nom: etatControle === 2 ? "rage" : etatControle === 1 ? "sceptique" : "siffle", t: t * 1000 } }));
    // À beaucoup, un sur deux part un peu en avant et tout le monde rapetisse, pour voir chaque visage ; l'écart fond jusqu'aux barrières.
    const taille = COUREUR * Math.min(1, 0.6 + 2.4 / n);
    acteurs.forEach((a, i) => {
      const z = (i - (n - 1) / 2) * M.PISTE.large;
      const x = M.PISTE.x0 + a.course * (M.PISTE.x1 - M.PISTE.x0) + (a.course >= 1 ? 0.75 : 0) + (n > 5 && i % 2 ? 0.8 * (1 - a.course) : 0);
      const u = a.saut ? a.saut.t / a.saut.d : 0;
      const y = (a.saut ? 4 * u * (1 - u) * a.saut.h : 0) + (a.danse ? Math.abs(Math.sin(t * 6 + i)) * 0.2 : 0);
      const court = a.humeur === "effort";
      const jambe = court ? Math.sin(a.pas) * 0.75 : 0;
      if (a.course > 0.005) o.push({ maille: aLaCouleur(a.j.couleur).trace, M: suite(translation(M.PISTE.x0, 0, z), echelle(x - M.PISTE.x0, 1, 1)), sansOmbre: true });
      f.push(...troupe.poser(a.j.figurine, { x, y: y + (court ? Math.abs(Math.cos(a.pas)) * 0.05 : 0), z, taille, lacet: a.danse ? 0.2 : 1.05, tangage: court ? 0.14 : 0, roulis: a.humeur === "choque" ? -0.12 : 0, jA: jambe, jB: -jambe, humeur: { nom: a.humeur, t: t * 1000, qui: a.j.id } }));
    });
  }
  function dessiner() {
    if (!vue || !v) return;
    const o: Objet[] = [];
    const f: PoseFigurine[] = [];
    const p: PanneauPose[] = [];
    const surQuai = decor() === "quai";
    if (decor() === "bateau" && bateau) {
      bateau.dessiner(o, f, p);
      return r.rendre({ vue, ambiance: bateau.ambiance(), objets: o, figurines: f, panneaux: p, pieces: pieces.toutes(), ombre: { centre: [0, 0.5, -0.8], rayon: 11 }, t: calme ? 0 : t });
    }
    (surQuai ? dessinerQuai : dessinerPlateau)(o, f, p);
    const B = surQuai ? JOUR_QUAI : LUMIERE;
    const mul3 = (a: P3, b: P3) => a.map((x, i) => x * b[i]) as P3;
    // L'alarme : le plateau passe au rouge, une fois par seconde (jamais plus vite, pour les yeux).
    if (!surQuai && alarmeT > 0) {
      const k = calme ? 0.6 : 0.35 + 0.5 * Math.abs(Math.cos((2.6 - alarmeT) * Math.PI));
      teinte = [1, 1 - k * 0.8, 1 - k * 0.85];
    }
    // Il se retourne : le quai rougit et la caméra sursaute.
    if (surQuai && secousse > 0) vue = { ...vue, cible: [vue.cible[0] + Math.sin(t * 60) * secousse * 0.05, vue.cible[1] + Math.cos(t * 53) * secousse * 0.05, vue.cible[2]] };
    const rougi = surQuai ? regard * Number(etatControle === 2) : 0;
    const ambiance = surQuai ? { ...B, cSoleil: mul3(B.cSoleil, [1, 1 - rougi * 0.3, 1 - rougi * 0.4]), ciel: mul3(B.ciel, [1 + rougi * 0.15, 1 - rougi * 0.3, 1 - rougi * 0.35]) } : { ...B, cSoleil: mul3(B.cSoleil, teinte), ciel: mul3(B.ciel, teinte) };
    r.rendre({ vue, ambiance, objets: o, figurines: f, panneaux: p, pieces: pieces.toutes(), ombre: { centre: [0, 1.5, 0], rayon: 11.5 }, t: calme ? 0 : t });
  }

  /** Le rectangle de l'écran géant, en pixels de la toile : c'est là que la page écrit. */
  function rectangle() {
    const { x, y, z, l, h } = M.ECRAN;
    const a = r.projeter([x - l, y + h, z + 0.12]);
    const b = r.projeter([x + l, y - h, z + 0.12]);
    return { x: a.x, y: a.y, l: b.x - a.x, h: b.y - a.y };
  }
  /** La place de chaque étiquette : au pied de la colonne ; sur le quai, au départ du couloir. `haut` : le dessus de sa tête. */
  function etiquettes(): Etiquette[] {
    const n = acteurs.length;
    if (decor() === "bateau" && bateau)
      return bateau.reperes().map(({ id, pied, haut, visible }) => {
        const q = r.projeter(pied);
        return { id, x: q.x, y: q.y, haut: r.projeter(haut).y, visible };
      });
    if (decor() === "quai")
      return acteurs.map((a, i) => {
        const z = (i - (n - 1) / 2) * M.PISTE.large;
        const q = r.projeter([M.PISTE.x0 - 1.5, 0.1, z]);
        return { id: a.j.id, x: q.x, y: q.y, haut: q.y, visible: true };
      });
    return acteurs.map((a) => {
      const q = r.projeter([a.x, 0.02, 1.75]);
      return { id: a.j.id, x: q.x, y: q.y, haut: r.projeter([a.x, a.h + HAUTEUR + 0.12, a.z]).y, visible: a.h > -0.5 };
    });
  }
  const bouche = () => r.projeter([L_IA.x, 0.5 + HAUTEUR * 1.12 + 0.12, L_IA.z]);

  /** La photo de groupe : une image à part, cadrée serré, rendue tout de suite puis copiée. */
  function photographier(l: number, h: number, remettre: () => void): string {
    r.taille(l, h, 1);
    const garde = vue;
    vue = { ...but, ...cadrePhoto(h / l) };
    dessiner();
    const image = toile.toDataURL("image/jpeg", 0.9);
    vue = garde;
    remettre();
    return image;
  }
  return {
    montrer, recevoir, jeter, avancer, dessiner, rectangle, etiquettes, bouche, photographier,
    confettis: pieces.confettis,
    quai: () => decor() === "quai",
    /** La caméra a fini de bouger : on peut écrire sur l'écran géant. */
    posee: () => !vue || decor() === "bateau" || (Math.abs(vue.demiL - but.demiL) < 0.06 && Math.abs(vue.cible[1] - but.cible[1]) < 0.05 && Math.abs(vue.lacet - but.lacet) < 0.02),
    taille: r.taille,
    perdue: r.perdue,
    detruire: () => {
      arret.abort();
      r.detruire();
    },
  };
}
const rotationZ = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
};
