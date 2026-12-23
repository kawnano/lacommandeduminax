/**
 * La scène de la Tierlist : l'ardoise du site en volume, les têtes des membres, les affiches et les mots qui s'y posent, et le Contrôleur
 * qui commente. Elle ne décide de rien : l'écran (../Jeu.tsx) dit où va chaque carte, elle l'y emmène. Suite de la maquette
 * docs/design/univers/classe/.
 */
import { adresseVisage, lireModele, preparerVisage } from "@/components/figurines/visage-jeu";
import type { Maillage } from "@/components/figurines/visage3d";
import { hauteurDe, type FigurineDeFace, type ModeleDeFace } from "@/components/jeux/de-face/figurines";
import { creerDeFace, placer, type Image, type ImageDeFace, type ObjetDeFace, type Rond, type Volume } from "@/components/jeux/de-face/moteur";
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { lireRapide } from "@/lib/figurine-rapide";
import { assembler, morceauxDe, visageRapide } from "@/lib/figurine-rapide-modele";
import { FIGURINE_BASE, imageBande } from "@/lib/figurines";
import { PROPORTIONS, PROPORTIONS_BASE, estAnimable } from "@/lib/figurines-animees";
import { aUneTete, TEINTES_MOTS, type CarteDTO } from "@/lib/tierlist";
import { canevas, construireDecor, ecrireAuMilieu, ENCRE, LIGNES, type Decor, type Plan } from "./decor";

/** Une carte sur l'écran : son milieu et sa demi-taille, en pixels. `main` : en grand ; `rang` : posée ; `attend` : sur le cadre ; `suit` : au doigt. */
export type PlaceCarte = { x: number; y: number; r: number; mode: "main" | "rang" | "attend" | "suit"; rang?: number; coin?: string | null; teinteCoin?: number };
export type Spectateur = { id: string; figurine: string | null; x: number; y: number; r: number; choisi: boolean };
export type Etat = { plan: Plan; cartes: CarteDTO[]; places: Map<string, PlaceCarte>; spectateurs: Spectateur[]; maitre: { x: number; pied: number; h: number } | null; rangs: boolean };

/** Les têtes seules qui existent (public/bande/visages/tetes/) ; une autre figurine prend celle de la figurine de base. */
const TETES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee", "base"];
const MAITRE = "controleur";
/** Où est l'œil, et à quelle profondeur sont les cartes : sur le cadre, sur l'ardoise, en main. */
const RECUL = 19;
const OEIL: P3 = [0, 3, RECUL];
const Z = { attend: 0.1, rang: 0.3, suit: 0.9, main: 0.6 };
const VOL_S = 0.36;

const teteDeFigurine = (f: string | null) => (f && (TETES.includes(f) || lireRapide(f)) ? f : FIGURINE_BASE);
const melange = (a: number, b: number, t: number) => a + (b - a) * t;
const lisse = (u: number) => u * u * (3 - 2 * u);
const vers = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const couleur = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const auHasard = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];

/** Ce que pense une tête de sa ligne, de la meilleure à la pire ; puis ce qu'en pense le Contrôleur. */
const HUMEURS: NomExpression[][] = [["victoire", "waouh", "fier"], ["sourire", "content", "clin"], ["neutre", "blase", "sceptique"], ["decu", "gene", "boude"], ["choque", "larmes", "boude", "colere"]];
const AVIS: NomExpression[][] = [["waouh", "content"], ["sourire"], ["neutre"], ["sceptique", "decu"], ["choque", "blase"]];
/** La ligne `rang` sur `nb`, ramenée aux cinq humeurs. */
const echelon = (rang: number, nb: number) => (nb <= 1 ? 0 : Math.round((rang / (nb - 1)) * 4));

/** Le dessus d'une carte ; `ecrire(cote)` refait son titre pour qu'il se lise encore quand elle a ce côté à l'écran, en pixels. */
type Face = { image: Image; ecrire: (cote: number) => void };

type Carte = {
  carte: CarteDTO;
  i: number;
  x: number;
  y: number;
  z: number;
  r: number;
  vue: number;
  but: (PlaceCarte & { z: number }) | null;
  vol: { t: number; x: number; y: number; z: number; r: number } | null;
  tour: number;
  choc: number;
  saut: number;
  rond: number;
  face: Face | null;
};

export type SalleTierlist = NonNullable<ReturnType<typeof creerSalle>>;

export function creerSalle(toile: HTMLCanvasElement, { forcer, calme, sons }: { forcer: boolean; calme: boolean; sons: { pose: () => void; ligne: (i: number, nb: number) => void } }) {
  const moteur = creerDeFace(toile, { forcer, soleil: [-0.3, 0.62, 1], reflet: [0.62, 0.52, 0.42] });
  if (!moteur) return null;
  const m3 = moteur;
  const arret = new AbortController();
  const modeles = new Map<string, ModeleDeFace | null>();
  let maitre: ModeleDeFace | null = null;
  const camera = { x: 0, y: 0, demiL: 4.2, demiH: 7, oeil: [...OEIL] as P3 };
  let L = 390;
  let H = 664;
  let U = 46;
  let temps = 0;
  let decor: Decor | null = null;
  let plan: Plan | null = null;
  let clePlan = "";
  let secousse = 0;
  let fete = 9;
  let montre = 0;
  let vaMontrer = 0;
  let regard = 0;
  let vaRegarder = 0;
  let survol = -1;
  const force = [0, 0, 0, 0, 0];
  const eclat = [0, 0, 0, 0, 0];
  const cartes = new Map<string, Carte>();
  const spectateurs = new Map<string, Spectateur & { avant: number; ombre: number }>();
  const poussieres: (Rond & { vx: number; vy: number; t: number; d: number; g: number; c0: number[]; a0: number; r0: number })[] = [];
  const humeurs = new Map<string, { nom: NomExpression; fin: number }>();
  const M = { place: null as Etat["maitre"], x: 0, y: 0, z: 0, taille: 0, vu: 0, lacet: -0.22, geste: 0, parle: 0 };
  const chiffon = { t: 9, de: null as P3 | null };

  /** Le point de la scène, à la profondeur z, qui tombe sur ce pixel de l'écran. */
  function viser(px: number, py: number, z = 0): [number, number, number] {
    const k = (RECUL - z) / RECUL;
    return [melange(OEIL[0], ((px / L) * 2 - 1) * camera.demiL, k), melange(OEIL[1], (1 - (py / H) * 2) * camera.demiH, k), z];
  }
  /** Le même point de l'écran, avancé de la profondeur z à z2, et de combien le réduire. */
  function glisser(x: number, y: number, z: number, z2: number) {
    const k = (RECUL - z2) / (RECUL - z);
    return { x: OEIL[0] + (x - OEIL[0]) * k, y: OEIL[1] + (y - OEIL[1]) * k, k };
  }
  const taillePx = (r: number, z: number) => ((r / U) * (RECUL - z)) / RECUL;

  // --- Les petits volumes et images qui servent plusieurs fois ---
  const volumes = new Map<string, Volume>();
  const volume = (nom: string, f: (m: Maille) => void) => {
    let v = volumes.get(nom);
    if (!v) {
      const m = new Maille();
      f(m);
      volumes.set(nom, (v = m3.mailler(m)));
    }
    return v;
  };
  const images = new Map<string, Image>();
  const image = (nom: string, l: number, h: number, dessin: (g: CanvasRenderingContext2D) => void) => {
    let i = images.get(nom);
    if (!i) {
      const c = canevas(l, h);
      dessin(c.getContext("2d")!);
      images.set(nom, (i = m3.image(c)));
    }
    return i;
  };
  const voile = (i: number) =>
    image(`voile${i}`, 8, 8, (g) => {
      g.fillStyle = LIGNES[i];
      g.fillRect(0, 0, 8, 8);
    });
  const rond = () =>
    image("rond", 256, 256, (g) => {
      g.shadowColor = "rgba(8,14,16,.7)";
      g.shadowBlur = 14;
      g.shadowOffsetY = 7;
      g.fillStyle = "#31414a";
      g.beginPath();
      g.arc(128, 124, 104, 0, 7);
      g.fill();
    });
  const ombreDouce = () =>
    image("ombre", 128, 128, (g) => {
      const d = g.createRadialGradient(64, 64, 26, 64, 64, 62);
      d.addColorStop(0, "rgba(20,30,36,.42)");
      d.addColorStop(1, "rgba(20,30,36,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, 128, 128);
    });
  const lettre = (t: string) =>
    image(`lettre${t}`, 96, 96, (g) => {
      g.fillStyle = ENCRE;
      ecrireAuMilieu(g, t, 96, 96, { max: 74, marge: 0.02 });
    });
  const disque = (i: number) => volume(`disque${i}`, (m) => m.peindre(LIGNES[i], { brille: 0.12 }).poser(0, 0, -0.1, { rx: Math.PI / 2 }, () => m.tour(0, 0, 0, [[0, 0], [0.95, 0], [1, 0.05], [1, 0.12], [0.95, 0.17], [0, 0.17]], 36)));

  /** Le dessus d'une carte : l'affiche, sinon son titre en gros sur sa couleur (comme ../Visuel.tsx). */
  function face(c: CarteDTO): Face {
    const cote = 320;
    const toile = canevas(cote);
    const g = toile.getContext("2d")!;
    const [fond, texte] = TEINTES_MOTS[c.teinte] ?? TEINTES_MOTS[0];
    g.beginPath();
    g.roundRect(0, 0, cote, cote, 24);
    g.clip();
    let min = 0;
    let affiche = false;
    const ecrire = (surEcran: number) => {
      // Jamais sous 11 px une fois à l'écran ; par paliers, pour ne pas redessiner à chaque pixel.
      const besoin = Math.min(120, Math.ceil((11 * cote) / (surEcran * 0.95) / 4) * 4);
      if (affiche || besoin === min) return;
      min = besoin;
      g.fillStyle = fond;
      g.fillRect(0, 0, cote, cote);
      g.fillStyle = texte;
      ecrireAuMilieu(g, c.titre, cote, cote, { max: 104, min, marge: 0.06 });
      i?.maj();
    };
    let i: Image | null = null;
    ecrire(cote);
    i = m3.image(toile);
    const image = i;
    if (c.image) {
      const source = new window.Image();
      source.decoding = "async";
      source.onload = () => {
        if (arret.signal.aborted) return;
        const { naturalWidth: l, naturalHeight: h } = source;
        const k = cote / Math.min(l, h);
        g.drawImage(source, (cote - l * k) / 2, (cote - h * k) / 2, l * k, h * k);
        affiche = true;
        image.maj();
      };
      source.src = c.image;
    }
    return { image, ecrire };
  }

  // --- Ce qui arrive ---
  function poudre(nb: number, x: number, y: number, z: number, { v = 1.4, r = 0.16, c = [0.86, 0.85, 0.78], a = 0.5, d = 0.8, g = -0.7, dur = 0 }: { v?: number; r?: number; c?: number[]; a?: number; d?: number; g?: number; dur?: number } = {}) {
    for (let i = 0; i < (calme ? Math.ceil(nb / 4) : nb); i++) {
      const q = Math.random() * 6.283;
      const s = v * (0.25 + Math.random());
      const r0 = r * (0.5 + Math.random());
      poussieres.push({ x, y, z: z + Math.random() * 0.3, vx: Math.cos(q) * s, vy: Math.sin(q) * s, r: r0, r0, c, c0: c, a, a0: a, d: d * (0.6 + Math.random() * 0.7), t: 0, g, dur });
    }
  }
  const humeur = (qui: string, nom: NomExpression, s = 2.3) => humeurs.set(qui, { nom, fin: temps + s });
  /** L'expression du moment : la première de ces clés qui en a une (une carte, puis sa figurine). */
  const humeurDe = (...cles: string[]): NomExpression => {
    for (const cle of cles) {
      const h = humeurs.get(cle);
      if (h && h.fin > temps) return h.nom;
    }
    return "neutre";
  };
  function reagir(id: string, rang: number, nb: number) {
    const c = cartes.get(id);
    const e = echelon(rang, nb);
    if (c && aUneTete(c.carte)) {
      // Par carte, pas par figurine : deux personnes peuvent porter la même.
      humeur(id, auHasard(HUMEURS[e]));
      if (!e) c.saut = 1.2;
    }
    humeur(MAITRE, auHasard(AVIS[e]));
    M.geste = 1.1;
  }

  /** Les morceaux des figurines rapides, lus une fois : plusieurs personnes ont la même coupe. */
  const morceaux = new Map<string, Promise<Maillage>>();
  const morceau = (nom: string) => {
    let m = morceaux.get(nom);
    if (!m) morceaux.set(nom, (m = lireModele(imageBande(`/bande/visages/rapides/${nom}.corps`), arret.signal)));
    return m;
  };
  function tete(f: string) {
    const r = lireRapide(f);
    if (!r) return m3.charger(adresseVisage(`tetes/${f}`), { arret: arret.signal, visage: preparerVisage(f) });
    return m3.charger(async () => assembler(r, await Promise.all(morceauxDe(r).map(morceau))), { arret: arret.signal, visage: preparerVisage(visageRapide(r)) });
  }

  async function charger(figurines: (string | null)[]) {
    const manquent = [...new Set(figurines.map(teteDeFigurine))].filter((f) => !modeles.has(f));
    for (const f of manquent) modeles.set(f, null);
    await Promise.all([
      ...manquent.map((f) =>
        tete(f).then(
          (m) => void modeles.set(f, m),
          () => {}, // Sa place reste vide : la partie continue.
        ),
      ),
      maitre ? null : m3.charger(adresseVisage(MAITRE), { arret: arret.signal, visage: preparerVisage(MAITRE) }).then((m) => void (maitre = m), () => {}),
    ]);
  }

  /** L'écran a changé : chaque chose va à sa nouvelle place. `arc` : la carte qui part en vol. */
  function suivre(e: Etat, arc: string | null) {
    if (!L || !H) return;
    vaMontrer = e.rangs ? 1 : 0;
    const cle = JSON.stringify([e.plan, L, H]);
    if (cle !== clePlan) {
      clePlan = cle;
      decor?.liberer();
      plan = e.plan;
      decor = construireDecor(m3, plan, U, viser);
      if (calme) montre = vaMontrer;
    }
    for (const [id, c] of cartes)
      if (!e.cartes.some((x) => x.id === id)) {
        c.face?.image.liberer();
        cartes.delete(id);
      }
    e.cartes.forEach((carte, i) => {
      let c = cartes.get(carte.id);
      if (!c) cartes.set(carte.id, (c = { carte, i, x: 0, y: 0, z: 0, r: 1, vue: 0, but: null, vol: null, tour: 0, choc: 0, saut: 0, rond: 0, face: aUneTete(carte) ? null : face(carte) }));
      const p = e.places.get(carte.id);
      if (!p) {
        c.but = null;
        c.vol = null;
        return;
      }
      const z = Z[p.mode];
      c.face?.ecrire(p.r * 2);
      const [x, y] = viser(p.x, p.y, z);
      const but = { ...p, x, y, z, r: taillePx(p.r, z) };
      const avant = c.but;
      c.but = but;
      if (!c.vue) Object.assign(c, { x, y, z, r: but.r });
      if (arc === carte.id && !calme) c.vol = { t: 0, x: c.x, y: c.y, z: c.z, r: c.r };
      else if (calme || !avant) Object.assign(c, { x, y, z, r: but.r });
    });
    const avant = new Map(spectateurs);
    spectateurs.clear();
    for (const s of e.spectateurs) {
      const [x, y] = viser(s.x, s.y, Z.attend);
      const a = avant.get(s.id);
      spectateurs.set(s.id, { ...s, x, y, r: taillePx(s.r, Z.attend), avant: a?.avant ?? 0, ombre: a?.ombre ?? 0 });
    }
    M.place = e.maitre;
    if (e.maitre) {
      // Sur le cadre, il est au ras du mur ; dans la salle, il est debout sur le sol, devant.
      M.z = e.plan.salle ? 1.4 : Z.attend;
      const [x, y] = viser(e.maitre.x, e.maitre.pied, M.z);
      Object.assign(M, { x, y, taille: taillePx(e.maitre.h, M.z) });
    }
  }

  const amb = (sombre: boolean) =>
    sombre
      ? { fond: [0.078, 0.094, 0.102] as P3, loin: [0.1, 0.11, 0.12] as P3, brume: [-30, -60] as [number, number], lumSoleil: [0.8, 0.78, 0.76] as P3, ciel: [0.5, 0.52, 0.58] as P3, sol: [0.4, 0.4, 0.42] as P3 }
      : { fond: [0.89, 0.91, 0.92] as P3, loin: [0.7, 0.72, 0.74] as P3, brume: [-30, -60] as [number, number], lumSoleil: [1.1, 1.06, 1] as P3, ciel: [0.72, 0.74, 0.78] as P3, sol: [0.6, 0.6, 0.6] as P3 };

  function rendre(dt: number) {
    temps += dt;
    if (!decor || !plan) return;
    const D = decor;
    const rangs = plan.rangs;
    const tel = L < 760;
    const lumiere = plan.sombre ? 0.78 : 1;
    const TETE = { teinte: [1.14 * lumiere, 1.1 * lumiere, 1.06 * lumiere] as P3, bord: [0.16, 0.17, 0.18] as P3 };
    const objets: ObjetDeFace[] = [...D.objets];
    const poses: ImageDeFace[] = [...D.images];
    const figurines: FigurineDeFace[] = [];
    const ms = temps * 1000;

    secousse = Math.max(0, secousse - dt);
    regard += (vaRegarder - regard) * vers(3, dt);
    camera.oeil = [OEIL[0] + regard * 0.7, OEIL[1], RECUL];
    if (secousse && !calme) {
      camera.oeil[0] += Math.sin(temps * 70) * secousse;
      camera.oeil[1] += Math.sin(temps * 57) * secousse;
    }
    const ecart = vaMontrer - montre;
    montre += Math.sign(ecart) * Math.min(Math.abs(ecart), dt / (ecart > 0 ? 0.8 : 0.3));
    if (montre > 0.01) poses.push({ ...D.lignes, force: lisse(montre) });

    // La fin : les lignes s'allument de la dernière à la première, qui a droit à ses confettis.
    if (fete < 3) {
      const avant = fete;
      fete += dt;
      D.plaques.forEach((q, i) => {
        const quand = 0.7 + (D.plaques.length - 1 - i) * 0.17;
        if (avant >= quand || fete < quand) return;
        eclat[i] = 1;
        q.choc = 1;
        for (const c of cartes.values()) if (c.but?.mode === "rang" && c.but.rang === i) c.saut = i ? 0.4 : 1.6;
        if (!i) for (const l of LIGNES) poudre(9, q.x + 2 + Math.random() * (tel ? 4 : 9), q.y + 0.4, 1.2, { v: 5, r: 0.1, c: couleur(l), a: 1, d: 1.6, g: -5, dur: 1 });
        sons.ligne(i, D.plaques.length);
      });
    }

    // Une ligne s'éclaire de sa couleur quand on la vise, et quand une carte s'y pose.
    rangs.forEach((r, i) => {
      force[i] += ((survol === i ? 1 : 0) - force[i]) * vers(14, dt);
      eclat[i] *= Math.exp(-3.2 * dt);
      const f = force[i] * 0.24 + eclat[i] * 0.42;
      if (f > 0.01) {
        const [x, y] = viser(r.left + r.width / 2, r.top + r.height / 2);
        poses.push({ image: voile(i), M: placer(x, y, 0.015), l: r.width / U, h: (r.height - 4) / U, force: f });
      }
      const q = D.plaques[i];
      if (!q) return;
      const u = Math.min(1, Math.max(0, montre * 1.8 - i * 0.2));
      q.choc *= Math.exp(-6 * dt);
      if (u < 0.01) return;
      const e = (1 + 1.7 * (u - 1) ** 3 + 0.7 * (u - 1) ** 2) * (1 + q.choc * 0.16 + force[i] * 0.05); // elle dépasse un peu, puis se cale
      objets.push({ maille: q.volume, M: placer(q.x, q.y, 0.09, { e }), teinte: [0.7 * lumiere, 0.7 * lumiere, 0.68 * lumiere], sansOmbre: true });
      poses.push({ image: q.image, M: placer(q.x, q.y, 0.09 + 0.075 * e), l: q.l * e, h: q.h * e });
    });

    for (const c of cartes.values()) dessinerCarte(c);

    // Pour comparer : une tête par personne sur le cadre ; celle qu'on regarde passe devant, en grand.
    const choix = [...spectateurs.values()].some((s) => s.choisi);
    for (const s of spectateurs.values()) {
      s.avant += ((s.choisi ? 1 : 0) - s.avant) * vers(12, dt);
      s.ombre += ((choix && !s.choisi ? 1 : 0) - s.ombre) * vers(10, dt);
      const f = teteDeFigurine(s.figurine);
      const m = modeles.get(f);
      if (!m || !s.r) continue;
      const k = 1 - s.ombre * 0.5;
      figurines.push({ modele: m, proportions: proportions(f), tete: true, x: s.x, y: s.y - s.r + assise(m, f) * s.r + s.avant * s.r * 0.3, z: Z.attend + s.avant * 0.9, taille: s.r * (1 + s.avant * 0.2), teinte: TETE.teinte.map((v) => v * k) as P3, bord: TETE.bord, sansOmbre: true, humeur: { nom: humeurDe(f), t: ms } });
    }

    // Le Contrôleur se tourne vers le tableau quand on pose une carte.
    M.vu += ((M.place ? 1 : 0) - M.vu) * vers(10, dt);
    if (maitre && M.vu > 0.02) {
      M.geste = Math.max(0, M.geste - dt);
      const parle = M.parle > temps;
      const cible = (M.geste ? -0.6 : -0.22) + (calme ? 0 : Math.sin(temps * 0.6) * 0.06);
      M.lacet += (cible - M.lacet) * vers(9, dt);
      const p = PROPORTIONS.controleur;
      const t = M.taille / hauteurDe(maitre, p);
      figurines.push({
        modele: maitre,
        proportions: p,
        x: M.x,
        y: M.y,
        z: M.z,
        taille: t * M.vu,
        lacet: M.lacet,
        ecrase: calme ? 0 : Math.sin(temps * 2.1) * 0.01 + (parle ? Math.abs(Math.sin(temps * 11)) * 0.025 : 0),
        ...TETE,
        sansOmbre: !plan.salle,
        humeur: { nom: humeurDe(MAITRE), t: ms, parle },
      });
    }

    // La pendule donne la vraie heure.
    if (D.aiguilles) {
      const { x, y, z, e } = D.aiguilles;
      const d = new Date();
      const min = d.getMinutes() + d.getSeconds() / 60;
      for (const [a, long, large] of [
        [((d.getHours() % 12) + min / 60) / 12, 0.42, 0.045],
        [min / 60, 0.64, 0.03],
      ]) {
        const q = -a * Math.PI * 2;
        const v = volume(`aiguille${long}`, (m) => m.peindre(ENCRE, { brille: 0.1 }).boite(0, long / 2 - 0.06, 0, large, long / 2 + 0.06, 0.02, 0, ""));
        objets.push({ maille: v, M: placer(x, y, z, { rz: q, e }), teinte: [0.7, 0.7, 0.7] });
      }
    }

    // L'éponge : sur sa tablette, ou qui efface.
    {
      chiffon.t += dt;
      const [rx, ry, rz] = D.eponge.place;
      let [x, y, z, r] = [rx, ry, rz, 0];
      const DUREE = 0.7;
      if (chiffon.de && chiffon.t < DUREE) {
        const u = chiffon.t / DUREE;
        const a = u < 0.25 ? u * 4 : u > 0.75 ? (1 - u) * 4 : 1;
        x = melange(rx, chiffon.de[0] + Math.sin(u * 26) * 0.4, a);
        y = melange(ry, chiffon.de[1] + Math.cos(u * 13) * 0.16, a);
        z = melange(rz, 0.5, a);
        r = (a * Math.PI) / 2;
      }
      objets.push({ maille: D.eponge.volume, M: placer(x, y, z, { rx: r, ry: 0.2 * (1 - r), e: D.eponge.e }), teinte: plan.sombre ? [0.5, 0.5, 0.5] : undefined, sansOmbre: true });
    }

    for (let i = poussieres.length - 1; i >= 0; i--) {
      const p = poussieres[i];
      p.t += dt;
      if (p.t > p.d) {
        poussieres.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      const frein = Math.exp(-2.6 * dt);
      p.vx *= frein;
      if (!p.dur) p.vy *= frein;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = 1 - p.t / p.d;
      p.r = p.r0 * (p.dur ? 1 : 1.6 - k * 0.7);
      p.c = p.c0.map((v) => v * k * p.a0);
      p.a = p.a0 * k;
    }

    m3.dessiner({ camera, ambiance: amb(plan.sombre), objets, images: poses, figurines, ronds: poussieres, lampes: [], t: temps });

    function dessinerCarte(c: Carte) {
      const b = c.but;
      c.vue += ((b ? 1 : 0) - c.vue) * vers(14, dt);
      if (!b && c.vue < 0.02) {
        c.vue = 0;
        return;
      }
      if (b && c.vol) {
        const v = c.vol;
        v.t += dt;
        const u = Math.min(1, v.t / VOL_S);
        const w = lisse(u);
        const arc = Math.sin(u * Math.PI);
        c.x = melange(v.x, b.x, w);
        c.y = melange(v.y, b.y, w) + arc * 0.25;
        c.z = melange(v.z, b.z, w) + arc * 1.6;
        c.r = melange(v.r, b.r, w);
        c.tour = arc * 0.5;
        if (u >= 1) {
          c.vol = null;
          c.tour = 0;
          c.choc = 0.35;
          if (b.mode === "rang" && b.rang !== undefined) {
            secousse = 0.04;
            eclat[b.rang] = 1;
            D.plaques[b.rang].choc = 1;
            poudre(12, c.x, c.y, 0.15, { v: 2.6, r: 0.17, c: couleur(LIGNES[b.rang]) });
            sons.pose();
          }
        }
      } else if (b) {
        const k = vers(b.mode === "suit" ? 30 : 11, dt);
        c.x += (b.x - c.x) * k;
        c.y += (b.y - c.y) * k;
        c.z += (b.z - c.z) * k;
        c.r += (b.r - c.r) * k;
      }
      c.choc = Math.max(0, c.choc - dt);
      c.saut = Math.max(0, c.saut - dt);
      const haut = b?.mode === "main" || b?.mode === "suit";
      const pose = b?.mode === "rang";
      const attend = b?.mode === "attend";
      const balance = haut && !calme ? Math.sin(temps * 1.9 + c.i) : 0;
      const tremble = c.choc ? Math.sin(c.choc * 60) * c.choc * 0.35 : 0;
      const e = c.r * c.vue;
      const saute = c.saut && !calme ? Math.abs(Math.sin(c.saut * 8)) * e * 0.22 : 0;
      const enSalle = b?.mode === "main" && !!plan!.salle;
      if (haut && !enSalle) poses.push({ image: ombreDouce(), M: placer(c.x + e * 0.1, c.y - e * 0.28, -0.36), l: e * 2.9, h: e * 2.9, force: 0.8 });
      if (c.face) {
        const debout = b?.mode === "attend" ? 0.1 : 0;
        const P = placer(c.x, c.y + saute, c.z, { ry: balance * 0.12 + c.tour, rx: balance * 0.03 - debout, rz: tremble, e });
        const dessus = new Float32Array(P);
        for (let q = 0; q < 3; q++) dessus[12 + q] += P[8 + q] * 0.115;
        objets.push({ maille: volume("carte", (m) => m.peindre("#f3f1e7", { brille: 0.25 }).boite(0, 0, 0, 1, 1, 0.11, 0.1, "")), M: P, teinte: pose ? [0.62, 0.62, 0.6] : [0.8, 0.8, 0.79], sansOmbre: haut && !enSalle });
        poses.push({ image: c.face.image, M: dessus, l: 1.9, h: 1.9, fidele: plan!.sombre ? 0.88 : 1 });
      } else {
        const f = teteDeFigurine(c.carte.figurine);
        const m = modeles.get(f);
        // La tête entière, devant tout le reste. Posée, elle a derrière elle le rond du site.
        const z = attend ? c.z : c.z + e * 0.95;
        const q = glisser(c.x, c.y, c.z, z);
        c.rond += ((pose && !c.vol ? 1 : 0) - c.rond) * vers(16, dt);
        if (c.rond > 0.02) {
          const a = glisser(c.x, c.y, c.z, 0.02);
          poses.push({ image: rond(), M: placer(a.x, a.y - e * 0.05, 0.02), l: e * a.k * 2.5, h: e * a.k * 2.5, force: c.rond });
        }
        const taille = e * q.k * (attend ? 1 : pose ? 0.86 : 0.8);
        // Sur le cadre ou le pupitre, elle est posée sur son menton ; posée, un peu haut sur son rond, pour la barbe.
        const y = m && (attend || enSalle) ? q.y - e * q.k + assise(m, f) * taille : q.y + (pose ? 0.1 : 0.04) * e;
        if (m) figurines.push({ modele: m, proportions: proportions(f), tete: true, x: q.x, y: y + saute, z, taille, lacet: attend ? 0.3 : balance * 0.3 + c.tour * 2, roulis: tremble, ...TETE, sansOmbre: !enSalle, humeur: { nom: humeurDe(c.carte.id, f), t: ms } });
      }
      if (b?.coin && b.teinteCoin !== undefined) {
        const z = c.z + e * (c.face ? 0.3 : 1.9);
        const { x, y, k } = glisser(c.x + e * 0.78, c.y - e * 0.6, c.z, z);
        const q = Math.max(0.17, e * 0.36) * k;
        objets.push({ maille: disque(b.teinteCoin), M: placer(x, y, z, { e: q }), teinte: [0.62, 0.62, 0.6], sansOmbre: true });
        poses.push({ image: lettre(b.coin), M: placer(x, y, z + 0.08 * q + 0.02), l: q * 1.6, h: q * 1.6 });
      }
    }
  }
  /** De combien le milieu de la tête est au-dessus de son point le plus bas, pour un rayon de 1. */
  const assise = (m: ModeleDeFace, f: string) => {
    const { cou, hr } = proportions(f);
    return (cou + hr * 0.98 - m.bas) / hr;
  };
  const proportions = (f: string) => (estAnimable(f) ? PROPORTIONS[f] : PROPORTIONS_BASE);

  return {
    charger,
    suivre,
    reagir,
    humeur: (figurine: string | null, nom: NomExpression, s?: number) => humeur(teteDeFigurine(figurine), nom, s),
    parler: (s: number) => void (M.parle = temps + s),
    /** Un coup d'éponge là où était cette carte. */
    effacer(id: string) {
      const c = cartes.get(id);
      if (!c) return;
      chiffon.t = 0;
      chiffon.de = [c.x, c.y, c.z];
      poudre(8, c.x, c.y, 0.4, { v: 1.6, r: 0.2, d: 1 });
    },
    /** La carte suit le doigt, en pixels. */
    tenir({ id, x, y, r }: { id: string; x: number; y: number; r: number }) {
      const c = cartes.get(id);
      if (!c) return;
      const [cx, cy] = viser(x, y, Z.suit);
      c.vol = null;
      c.but = { mode: "suit", x: cx, y: cy, z: Z.suit, r: taillePx(r, Z.suit) };
    },
    feter(content: NomExpression = "content") {
      fete = 0;
      humeur(MAITRE, content, 2.6);
    },
    survoler: (i: number) => void (survol = i),
    regarder: (x: number) => void (vaRegarder = x),
    avancer: rendre,
    // Ce que demande la toile (src/components/jeux/plein-jour/toile.ts) : le dessin se fait dans `avancer`.
    dessiner: () => {},
    taille(l: number, h: number, finesse: number) {
      m3.taille(l, h, finesse);
      if (l === L && h === H) return;
      L = l;
      H = h;
      U = l < 760 ? l / 8.4 : Math.max(l / 26, h / 11.4);
      camera.demiL = l / U / 2;
      camera.demiH = h / U / 2;
    },
    perdue: m3.perdue,
    detruire() {
      arret.abort();
      m3.detruire();
    },
  };
}
