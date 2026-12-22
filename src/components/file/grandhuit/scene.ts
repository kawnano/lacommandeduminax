/**
 * Le grand huit de La file (docs/design/la-file/univers.md) : le train arrêté dans la descente (le 1 en tête, en bas), le jeu de force qui
 * montre où tombe un ticket, la descente et la boucle. Cette scène sait dessiner et bouger ; ce qui se passe et quand est décidé par
 * partie.ts (un vrai salon) ou demo.ts (la démo de l'accueil).
 */
import { adresseCorps } from "@/components/jeux/figurines3d";
import type { ModeleFigurine, PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { appliquer, croix, echelle, melanger, mul, norme, plus, scalaire, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { creerPleinJour, type Ambiance, type Envoi, type Objet, type PanneauPose, type Piece, type Vue } from "@/components/jeux/plein-jour/moteur";
import { arrondi, ecrire, type Panneau } from "@/components/jeux/plein-jour/panneaux";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { estAnimable, PROPORTIONS, PROPORTIONS_BASE } from "@/lib/figurines-animees";
import { FIGURINE_BASE } from "@/lib/figurines";
import { ENCRE_ETIQUETTE } from "@/lib/joueurs";
import * as V from "./modeles";
import { BOUCLE, PAS_WAGON, S_BOUCLE, S_DEPART, surLaVoie } from "./voie";

/** Le coucher de soleil du parc. */
const SOIR: Ambiance = {
  soleil: [-0.72, 0.42, 0.62],
  cSoleil: [2.7, 1.72, 1.12],
  ciel: [0.5, 0.46, 0.86],
  sol: [0.6, 0.36, 0.42],
  brume: [0.88, 0.36, 0.36],
  densite: 0.007,
  haut: [0.09, 0.07, 0.42],
  bas: [1, 0.4, 0.25],
  montee: 1.7,
};
const TITRE = "400 $ Bungee, sans-serif";
const TEXTE = "600 $ Geologica, sans-serif";
/** Les planches du train : la réponse (plus longue quand le train est long, pour rester lisible), le bout de la carte. */
const H_REPONSE = 1.12;
const L_REPONSE = { court: 3.5, long: 5.4 };
/** Son nom, au-dessus de son ticket : calé à droite, il s'allonge vers la gauche. */
const ETIQUETTE = { l: 2.6, h: 0.5 };
const BOUT = { l: 5.5, h: 0.86 };
const BOUT_FORCE = { l: 3.3, h: 1.2 };
/** Des pixels par unité de scène, pour écrire net. */
const NET = 200;
const FORCE: P3 = [-15, 0, 9];
const NUAGES = [
  [-15, 21, -46, 2, 0],
  [16, 27, -52, 2.4, 1],
  [2, 34, -60, 2.6, 2],
  [-28, 32, -64, 3, 1],
  [34, 18, -56, 2.2, 0],
  [-8, 13, -40, 1.3, 2],
  [24, 38, -66, 2.4, 0],
];
/** Un train plus long que ça a de longues planches. */
const TRAIN_LONG = 7;
const GRIS = [0.34, 0.33, 0.4] as const;
const CONFETTIS: P3[] = [
  [1, 0.55, 0.02],
  [0.9, 0.06, 0.1],
  [1, 0.9, 0.75],
  [0.03, 0.4, 0.4],
  [0.25, 0.1, 0.7],
];

/** `couleur` et `etiquette` : celles du joueur (src/lib/joueurs.ts). Sans elles, une planche dorée et pas de nom. */
export type Passager = { id: string; figurine: string; hors?: boolean; couleur?: string; etiquette?: string };
/** Ce qu'on écrit sur une planche : un texte, avec une image devant si besoin (une affiche, ou le portrait d'un membre). */
export type Planche = { texte: string; image?: string | null; rond?: boolean };
type Vol = { p: P3; v: P3; r: number; t: number };
type Place = {
  id: string;
  figurine: string;
  couleur?: string;
  hors: boolean;
  place: number;
  /** D'où il saute, et où il en est du saut (1 : assis). */
  de: number;
  u: number;
  tourne: number;
  retourne: boolean;
  nul: number;
  estNul: boolean;
  vol: Vol | null;
  phase: number;
  ecrase: number;
};
type Debris = Piece & { vx: number; vy: number; vz: number; va: number; vb: number; vie: number };

const doux = (a: number, b: number, dt: number, vite: number) => a + (b - a) * (1 - Math.exp(-dt * vite));
const aleatoire = (large: number) => (Math.random() - 0.5) * large;
/** La figurine à dessiner : celles de l'atelier n'ont pas de modèle animé, la figurine de base prend leur place. */
const modele3d = (figurine: string) => (estAnimable(figurine) ? figurine : FIGURINE_BASE);
const proportions = (figurine: string) => (estAnimable(figurine) ? PROPORTIONS[figurine] : PROPORTIONS_BASE);
/** Tête agrandie comprise, tout le monde a la même taille dans son wagon. */
const taille = (figurine: string, m: ModeleFigurine) => {
  const r = proportions(figurine);
  return 2.28 / ((r.cou - m.bas) * r.corps + (Math.min(m.haut, 1.05) - r.cou) * r.tete);
};

export type SceneFile = NonNullable<ReturnType<typeof creerScene>>;

/** La scène sur cette toile ; null si l'appareil ne sait pas faire (le jeu passe alors à son dessin à plat). */
export function creerScene(toile: HTMLCanvasElement, { forcer = false, calme = false }: { forcer?: boolean; calme?: boolean } = {}) {
  const moteur = creerPleinJour(toile, { forcer });
  if (!moteur) return null;
  const r = moteur;
  const vent = calme ? 0 : 1;
  const maille = {
    parc: r.mailler(V.parc()),
    rails: r.mailler(V.rails()),
    roue: r.mailler(V.grandeRoue()),
    nacelles: V.COULEURS_NACELLES.map((c) => r.mailler(V.nacelle(c))),
    wagons: V.COULEURS_WAGONS.map((c, i) => r.mailler(V.wagon(c, i === 0))),
    force: r.mailler(V.jeuDeForce()),
    palet: r.mailler(V.palet()),
    ticket: r.mailler(V.ticket()),
    bout: r.mailler(V.planche(BOUT.l, BOUT.h, "#3a2a55", "#ffcf4a")),
    boutForce: r.mailler(V.planche(BOUT_FORCE.l, BOUT_FORCE.h, "#3a2a55", "#ffcf4a")),
    bras: r.mailler(V.bras()),
    ballons: r.mailler(V.ballons()),
    nuages: [5, 6, 7].map((g) => r.mailler(V.nuage(g))),
  };
  /** Les planches de réponse et les dossiers, à la couleur de chacun : gardés, un par couleur. */
  const teintes = new Map<string, Record<keyof typeof L_REPONSE | "dossier", Envoi>>();
  function aLaCouleur(couleur = "#ffcf4a") {
    let m = teintes.get(couleur);
    if (!m) {
      const reponse = (l: number) => r.mailler(V.planche(l, H_REPONSE, "#fff8ea", couleur));
      teintes.set(couleur, (m = { court: reponse(L_REPONSE.court), long: reponse(L_REPONSE.long), dossier: r.mailler(V.dossier(couleur)) }));
    }
    return m;
  }
  const panneau = (l: number, h: number) => r.panneau(Math.round(l * NET), Math.round(h * NET));
  const bouts = [panneau(BOUT.l, BOUT.h), panneau(BOUT.l, BOUT.h)];
  const boutsForce = [panneau(BOUT_FORCE.l, BOUT_FORCE.h), panneau(BOUT_FORCE.l, BOUT_FORCE.h)];
  const dos = panneau(V.TICKET.l, V.TICKET.h);
  const tampon = panneau(1.8, 1);
  const tickets = new Map<string, Panneau>();
  const etiquettes = new Map<string, Panneau>();
  const reponses = new Map<string, { long: boolean; p: Panneau; ecrit: string }>();
  const modeles = new Map<string, ModeleFigurine | null>();
  const arret = new AbortController();

  /** Ce que la partie ou la démo règle ; le reste de l'état est à la scène. */
  const S = {
    mode: "train" as "train" | "force",
    /** Mon joueur : quand il change de wagon, il passe devant. */
    moi: null as string | null,
    maFigurine: null as string | null,
    /** Les planches, les tickets et les bouts, dépliés (1) ou rangés (0). */
    signes: 0,
    signesBut: 0,
    /** Le palet du jeu de force : de 0 à 1. */
    paletBut: 0,
    roule: false,
    /** Le contrôleur, sur le quai. */
    siffle: false,
    t: 0,
  };
  let ordre: string[] = [];
  let gens = new Map<string, Place>();
  let debris: Debris[] = [];
  let palet = 0;
  let paletV = 0;
  let avance = 0;
  let vitesse = 0;
  /** À l'arrêt, les wagons sont de niveau (on lit les visages) ; en roulant, ils collent à la voie. */
  let colle = 0;
  let vue: Vue | null = null;
  let but: Vue & { vite: number } = { cible: [0, 3, 0], lacet: 0, pente: 0, demiL: 4, demiH: 6, fov: 0.5, marges: [0, 0, 0, 0], vite: 3.2 };

  function ecrireFixes() {
    ecrire(dos.g, "?", { x: 0, y: 0, l: dos.l, h: dos.h, police: TITRE, max: 104, couleur: "#c9762a" });
    dos.maj();
    const { g, l, h } = tampon;
    g.clearRect(0, 0, l, h);
    g.save();
    g.translate(l / 2, h / 2);
    g.rotate(-0.12);
    g.lineWidth = 13;
    g.strokeStyle = "#d3202f";
    g.beginPath();
    g.roundRect(-160, -70, 320, 140, 26);
    g.fillStyle = "rgba(255,248,234,.94)";
    g.fill();
    g.stroke();
    ecrire(g, "NUL", { x: -150, y: -68, l: 300, h: 144, police: TITRE, max: 118, couleur: "#d3202f" });
    g.restore();
    tampon.maj();
  }
  ecrireFixes();
  // Les polices du site peuvent arriver après : on réécrit alors ce qui est déjà affiché.
  const reecrire = new Map<string, () => void>();
  void Promise.all([document.fonts.load('400 40px "Bungee"'), document.fonts.load('600 40px "Geologica"')]).then(
    () => {
      if (arret.signal.aborted) return;
      ecrireFixes();
      for (const f of reecrire.values()) f();
    },
    () => {},
  );

  /** Les deux bouts de la carte : ce que veut dire le 1 (en bas), et le plus grand (en haut). */
  function ecrireBouts(bas: string, haut: string, plage: number) {
    const f = () =>
      [
        [bas, "1"],
        [haut, String(plage)],
      ].forEach(([texte, n], i) => {
        for (const [p, place, rayon] of [
          [bouts[i], 190, 56],
          [boutsForce[i], 196, 58],
        ] as const) {
          const { g, l, h } = p;
          g.clearRect(0, 0, l, h);
          arrondi(g, 14, h / 2 - rayon, place - 20, rayon * 2, rayon, i ? "#f2435a" : "#1f9d55");
          ecrire(g, n, { x: 26, y: h / 2 - rayon, l: place - 44, h: rayon * 2 + 4, police: TITRE, max: 72, couleur: "#fffaf0" });
          ecrire(g, texte, { x: place + 14, y: 8, l: l - place - 34, h: h - 16, police: TEXTE, max: 84, min: 34, couleur: CREME, aligne: "left" });
          p.maj();
        }
      });
    reecrire.set("bouts", f);
    f();
  }
  function ecrireTicket(id: string, n: number) {
    const p = tickets.get(id) ?? panneau(V.TICKET.l, V.TICKET.h);
    tickets.set(id, p);
    p.g.clearRect(0, 0, p.l, p.h);
    ecrire(p.g, String(n), { x: 4, y: 0, l: p.l - 8, h: p.h + 4, police: TITRE, max: 96, couleur: "#3a2440" });
    p.maj();
  }
  function ecrireEtiquette(id: string, texte: string, couleur: string) {
    const p = etiquettes.get(id) ?? panneau(ETIQUETTE.l, ETIQUETTE.h);
    etiquettes.set(id, p);
    const f = () => {
      const { g, l, h } = p;
      g.clearRect(0, 0, l, h);
      g.font = TEXTE.replace("600", "700").replace("$", "70px");
      const large = Math.min(l, g.measureText(texte).width + 44);
      arrondi(g, l - large, 0, large, h, 24, couleur);
      ecrire(g, texte, { x: l - large + 14, y: 0, l: large - 28, h: h + 2, police: TEXTE.replace("600", "700"), max: 70, couleur: ENCRE_ETIQUETTE });
      p.maj();
    };
    reecrire.set(`etiquette:${id}`, f);
    f();
  }
  /** La réponse d'un joueur, sur sa planche. Une image arrive après son texte. */
  function ecrireReponse(id: string, q: Planche) {
    const long = ordre.length > TRAIN_LONG;
    const cle = `${q.texte}|${q.image ?? ""}`;
    const deja = reponses.get(id);
    if (deja && deja.long === long && deja.ecrit === cle) return;
    const p = deja && deja.long === long ? deja.p : panneau(long ? L_REPONSE.long : L_REPONSE.court, H_REPONSE);
    reponses.set(id, { long, p, ecrit: cle });
    let image: HTMLImageElement | null = null;
    const f = () => {
      const { g, l, h } = p;
      g.clearRect(0, 0, l, h);
      let x = 24;
      if (image) {
        const cote = h - 20;
        const large = q.rond ? cote : Math.min(cote, (cote * image.naturalWidth) / image.naturalHeight);
        g.save();
        g.beginPath();
        if (q.rond) g.arc(10 + cote / 2, h / 2, cote / 2, 0, Math.PI * 2);
        else g.roundRect(10, 10, large, cote, 14);
        g.clip();
        g.drawImage(image, 10, 10, large, cote);
        g.restore();
        x = large + 28;
      }
      ecrire(g, q.texte, { x, y: 10, l: l - x - 24, h: h - 20, police: TEXTE, max: long ? 124 : 116, min: 40, couleur: "#3a2440", interligne: 1 });
      p.maj();
    };
    reecrire.set(`reponse:${id}`, f);
    f();
    if (!q.image) return;
    const adresse = new URL(q.image, location.href);
    // Une image d'ailleurs ne peut pas être copiée dans la scène ; toutes les nôtres passent par notre serveur.
    if (adresse.origin !== location.origin) return;
    const i = new Image();
    i.onload = () => {
      if (arret.signal.aborted || reponses.get(id)?.ecrit !== cle) return;
      image = i;
      f();
    };
    i.src = adresse.href;
  }

  function charger(figurine: string) {
    const id = modele3d(figurine);
    if (modeles.has(id)) return;
    modeles.set(id, null);
    r.charger(adresseCorps(id), arret.signal).then(
      (m) => modeles.set(id, m),
      () => {}, // Son wagon reste vide : la partie continue.
    );
  }

  /** Un nouveau train, à l'arrêt. */
  function installer(file: readonly Passager[]) {
    ordre = file.map((p) => p.id);
    gens = new Map(
      file.map((p, i) => [p.id, { id: p.id, figurine: p.figurine, couleur: p.couleur, hors: !!p.hors, place: i, de: i, u: 1, tourne: 0, retourne: false, nul: 0, estNul: false, vol: null, phase: i * 1.3, ecrase: 0 }]),
    );
    etiquettes.clear();
    for (const p of file) {
      charger(p.figurine);
      if (p.etiquette && p.couleur) ecrireEtiquette(p.id, p.etiquette, p.couleur);
    }
    avance = 0;
    vitesse = 0;
    colle = 0;
    S.roule = false;
    debris = [];
  }
  /** Le nouvel ordre : ceux qui changent de wagon sautent de l'un à l'autre. Dit si quelqu'un a bougé. */
  function ranger(file: readonly string[]) {
    let saute = false;
    ordre = [...file];
    file.forEach((id, i) => {
      const g = gens.get(id);
      if (!g || g.place === i) return;
      g.de = g.u >= 1 ? g.place : g.de + (g.place - g.de) * g.u;
      g.place = i;
      g.u = calme ? 1 : 0;
      saute = true;
    });
    return saute;
  }
  const passager = (id: string) => gens.get(id);

  /** Où en est un wagon sur la voie. */
  const surVoie = (i: number) => S_DEPART - i * PAS_WAGON + avance;
  function matriceWagon(i: number): Matrice {
    const q = surLaVoie(surVoie(i));
    const h = norme(melanger([0, 1, 0.12], q.h, colle));
    const t0 = norme(melanger([0, -0.12, 1], q.t, colle));
    const t = norme(plus(t0, h, -scalaire(t0, h)));
    const o = plus(q.p, h, 0.3 + (1 - colle) * 0.42);
    return new Float32Array([...croix(h, t), 0, ...h, 0, ...t, 0, ...o, 1]);
  }
  const centreWagon = (i: number): P3 => appliquer(matriceWagon(i), [0, 0, 0]);

  function confettis(x: number, y: number, z: number, n: number) {
    if (calme) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      const f = 2 + Math.random() * 6;
      debris.push({
        x,
        y,
        z,
        vx: Math.cos(a) * f * 0.8,
        vy: 3 + Math.random() * 7,
        vz: Math.sin(a) * f * 0.5,
        a: Math.random() * 6,
        b: Math.random() * 6,
        va: aleatoire(12),
        vb: aleatoire(12),
        e: 0.13 + Math.random() * 0.1,
        c: CONFETTIS[i % CONFETTIS.length],
        vie: 2.4 + Math.random() * 1.6,
      });
    }
    debris = debris.slice(-400);
  }
  /** Des boulons qui sautent de la voie, sous le wagon de tête. */
  function boulons(n: number) {
    if (calme) return;
    const q = surLaVoie(surVoie(0) + 1.4).p;
    for (let i = 0; i < n; i++)
      debris.push({ x: q[0] + aleatoire(1), y: q[1], z: q[2] + 0.4, vx: aleatoire(5), vy: 6 + Math.random() * 4, vz: 2, a: 0, b: 0, va: 9, vb: 14, e: 0.42, c: [0.45, 0.48, 0.55], vie: 2 });
  }
  /** Éjecté du train. */
  function ejecter(id: string) {
    const g = gens.get(id);
    if (!g || g.vol) return;
    const { t } = surLaVoie(surVoie(g.place));
    g.vol = { p: appliquer(matriceWagon(g.place), [0, 0.3, 0]), v: [t[0] * 3 + aleatoire(3), 2.5, 2.4 + Math.random()], r: Math.PI, t: 0 };
  }

  /** La caméra va vers ce cadre ; `sec` : elle y est tout de suite. */
  function viser(v: Partial<Vue> & { vite?: number }, sec = false) {
    but = { ...but, vite: 3.2, ...v };
    if (sec || calme || !vue) vue = { ...but, cible: [...but.cible], marges: [...but.marges] };
  }

  function avancer(dt: number) {
    S.t += dt;
    if (vue) {
      const k = 1 - Math.exp(-dt * but.vite);
      for (const c of ["lacet", "pente", "demiL", "demiH", "fov"] as const) vue[c] += (but[c] - vue[c]) * k;
      vue.cible = melanger(vue.cible, but.cible, k);
      vue.marges = vue.marges.map((m, i) => m + (but.marges[i] - m) * k) as Vue["marges"];
    }
    S.signes = calme ? S.signesBut : S.signes + Math.sign(S.signesBut - S.signes) * Math.min(Math.abs(S.signesBut - S.signes), dt / 0.4);
    if (S.roule) {
      const h = surLaVoie(surVoie(1)).p[1];
      vitesse = doux(vitesse, Math.sqrt(Math.max(30, 22 * (17 - h))), dt, 1.9);
      avance += vitesse * dt;
      colle = Math.min(1, colle + dt * 1.6);
    }
    if (calme) palet = S.paletBut;
    else {
      paletV += (-(palet - S.paletBut) * 70 - paletV * 9) * dt;
      palet += paletV * dt;
      if (palet < 0) {
        palet = 0;
        paletV *= -0.3;
      }
    }
    for (const g of gens.values()) {
      if (g.u < 1) {
        g.u = Math.min(1, g.u + dt * 2.9);
        if (g.u >= 1) g.ecrase = -0.22;
      }
      g.ecrase = doux(g.ecrase, 0, dt, 8);
      g.tourne = calme ? +g.retourne : doux(g.tourne, +g.retourne, dt, 9);
      g.nul = calme ? +g.estNul : doux(g.nul, +g.estNul, dt, 14);
      const q = g.vol;
      if (!q) continue;
      // Il tombe, puis ses ballons s'ouvrent et le portent.
      q.t += dt;
      const porte = q.t > 0.75;
      q.v[1] += (porte ? (1.5 - q.v[1]) * 4 : -13) * dt;
      q.v[0] *= 1 - dt * 0.8;
      q.v[2] *= 1 - dt * 0.8;
      q.p = plus(q.p, q.v, dt);
      q.r = porte ? doux(q.r % (Math.PI * 2), Math.sin(S.t * 2 + g.phase) * 0.18, dt, 5) : q.r + 7 * dt;
    }
    for (const c of debris) {
      c.vy -= 9 * dt;
      c.vx *= 1 - dt * 1.2;
      c.vz *= 1 - dt * 1.2;
      c.vy *= 1 - dt * 0.9;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.a += c.va * dt;
      c.b += c.vb * dt;
      c.vie -= dt;
    }
    if (debris.length) debris = debris.filter((c) => c.vie > 0);
  }

  function poseFigurine(figurine: string, o: Partial<PoseFigurine>): PoseFigurine[] {
    const m = modeles.get(modele3d(figurine));
    return m ? [{ modele: m, proportions: proportions(figurine), x: 0, y: 0, z: 0, ...o, taille: taille(figurine, m) * (o.taille ?? 1) }] : [];
  }

  function dessinerForce(o: Objet[], f: PoseFigurine[], p: PanneauPose[]) {
    o.push({ maille: maille.force, M: translation(...FORCE) }, { maille: maille.palet, M: translation(FORCE[0], 0.25 + palet * V.COURSE_PALET, FORCE[2] + 0.28) });
    [1.35, 6.7].forEach((y, i) => {
      const T = translation(FORCE[0] + 2.75, y, FORCE[2] + 0.1);
      o.push({ maille: maille.boutForce, M: T }, { maille: maille.bras, M: suite(translation(FORCE[0] + 0.85, y, FORCE[2]), echelle(0.8, 0.12, 0.08)) });
      p.push({ p: boutsForce[i], M: suite(T, translation(0, 0, 0.112), echelle(BOUT_FORCE.l, BOUT_FORCE.h, 1)) });
    });
    if (S.maFigurine)
      f.push(
        ...poseFigurine(S.maFigurine, {
          x: FORCE[0] - 2.15,
          y: -1.4,
          z: FORCE[2] + 1.3,
          lacet: 0.35 + Math.sin(S.t * 0.7) * 0.12 * vent,
          regard: palet > 0.05 ? 0.25 : 0,
          taille: 1.42,
          ecrase: Math.sin(S.t * 2.2) * 0.012 * vent,
        }),
      );
  }

  function dessinerPassager(g: Place, o: Objet[], f: PoseFigurine[], p: PanneauPose[]) {
    const estMoi = g.id === S.moi;
    let T = matriceWagon(g.place);
    let saut = 0;
    if (g.u < 1) {
      // Un arc d'un wagon à l'autre ; moi, je passe devant, pour qu'on me suive des yeux.
      const u = g.u < 0.5 ? 2 * g.u * g.u : 1 - 2 * (1 - g.u) * (1 - g.u);
      const depuis = centreWagon(g.de);
      const vers = centreWagon(g.place);
      saut = Math.sin(u * Math.PI);
      T = mul(translation(...plus(melanger(depuis, vers, u), vers, -1)), T);
      T = mul(translation(-saut * (estMoi ? 1.25 : 0.3), saut * 0.5, saut * (estMoi ? 1.5 : 0.4)), T);
    }
    if (g.vol) {
      const { p: q, r: tour, t } = g.vol;
      f.push(...poseFigurine(g.figurine, { parent: suite(translation(...q), tourZ(tour)), y: -0.7 }));
      if (t > 0.6) o.push({ maille: maille.ballons, M: suite(translation(q[0], q[1] + 1.35, q[2]), tourZ(Math.sin(S.t * 2 + g.phase) * 0.1), echelle(Math.min(1, (t - 0.6) * 3))) });
      return;
    }
    const crie = S.roule ? Math.sin(S.t * 24 + g.phase) * 0.05 : 0;
    f.push(
      ...poseFigurine(g.figurine, {
        parent: T,
        y: 0.06,
        z: -0.1,
        lacet: (S.roule ? 0 : Math.sin(S.t * 0.6 + g.phase) * 0.18 * vent) + crie,
        tangage: S.roule ? -0.16 : 0,
        roulis: crie,
        ecrase: g.ecrase + saut * 0.1 + Math.sin(S.t * 2.6 + g.phase) * 0.008 * vent,
        regard: crie * 3,
        teinte: g.hors ? GRIS : undefined,
      }),
    );
    if (g.couleur) o.push({ maille: aLaCouleur(g.couleur).dossier, M: suite(T, translation(0, 1.5, -0.66)) });
    if (S.signes < 0.01) return;
    const e = echelle(S.signes);
    // Son ticket, au bout d'un bras à gauche : il se retourne à l'appel.
    const A = suite(T, translation(-1, 0.5, 0.45), e);
    const angle = g.tourne * Math.PI;
    const K = suite(A, translation(-0.5, 0, 0.1), tourY(angle));
    const surTicket = echelle(V.TICKET.l, V.TICKET.h, 1);
    o.push({ maille: maille.bras, M: suite(A, translation(0.2, 0, 0), echelle(0.5, 0.1, 0.08)) }, { maille: maille.ticket, M: K });
    const numero = tickets.get(g.id);
    if (angle < Math.PI / 2) p.push({ p: dos, M: suite(K, translation(0, 0, 0.115), surTicket) });
    else if (numero) p.push({ p: numero, M: suite(K, tourY(Math.PI), translation(0, 0, 0.12), surTicket) });
    const etiquette = etiquettes.get(g.id);
    if (etiquette) p.push({ p: etiquette, M: suite(A, translation(0.02 - ETIQUETTE.l / 2, V.TICKET.h / 2 + 0.12 + ETIQUETTE.h / 2, 0.12), echelle(ETIQUETTE.l, ETIQUETTE.h, 1)) });
    // Sa réponse, sur une planche à droite, avec le tampon s'il est nul.
    const rep = reponses.get(g.id);
    if (!rep) return;
    const genre = rep.long ? "long" : "court";
    const l = L_REPONSE[genre];
    const B = suite(T, translation(1.05, 0.98, 0.2), e);
    const Q = suite(B, translation(0.2 + l / 2, 0, 0));
    o.push({ maille: maille.bras, M: suite(B, translation(0.05, -0.1, -0.05), echelle(0.7, 0.1, 0.08)) }, { maille: aLaCouleur(g.couleur)[genre], M: Q });
    p.push({ p: rep.p, M: suite(Q, translation(0, 0, 0.112), echelle(l, H_REPONSE, 1)) });
    if (g.nul > 0.02) {
      const k = 2.2 - 1.2 * Math.min(1, g.nul);
      p.push({ p: tampon, M: suite(Q, translation(l / 2 - 0.7, -0.42, 0.3), echelle(1.5 * k, 0.83 * k, 1)), opacite: Math.min(1, g.nul * 1.4) });
    }
  }

  function dessiner() {
    if (!vue) return;
    const o: Objet[] = [{ maille: maille.parc }, { maille: maille.rails }];
    const f: PoseFigurine[] = [];
    const p: PanneauPose[] = [];
    const roue = suite(translation(-13.5, 10.2, -30), echelle(1.25), tourZ(S.t * 0.06 * vent));
    o.push({ maille: maille.roue, M: roue, sansOmbre: true });
    for (let i = 0; i < V.NACELLES; i++) {
      const a = (i / V.NACELLES) * Math.PI * 2;
      const q = appliquer(roue, [Math.cos(a) * V.RAYON_ROUE, Math.sin(a) * V.RAYON_ROUE, 0]);
      o.push({ maille: maille.nacelles[i % maille.nacelles.length], M: suite(translation(...q), echelle(1.2)), sansOmbre: true });
    }
    NUAGES.forEach(([x, y, z, e, i], k) => o.push({ maille: maille.nuages[i], sansOmbre: true, M: suite(translation(x + Math.sin(S.t * 0.04 + k) * 1.5 * vent, y, z), echelle(e * 1.3, e, e)) }));
    if (S.mode === "force") dessinerForce(o, f, p);
    else {
      const n = ordre.length;
      for (let i = 0; i < n; i++) o.push({ maille: maille.wagons[i % maille.wagons.length], M: matriceWagon(i) });
      for (const g of gens.values()) dessinerPassager(g, o, f, p);
      if (n && S.signes > 0.01)
        [0, 1].forEach((i) => {
          const q = centreWagon(i ? n - 1 : 0);
          const T = suite(translation(1.55, q[1] + (i ? 2.75 : -0.95), q[2] + (i ? -0.2 : 1.1)), echelle(S.signes));
          o.push({ maille: maille.bout, M: T });
          p.push({ p: bouts[i], M: suite(T, translation(0, 0, 0.112), echelle(BOUT.l, BOUT.h, 1)) });
        });
      f.push(...poseFigurine("controleur", { x: 3.7, y: -0.5, z: 1.9, lacet: -0.35 + Math.sin(S.t * 0.8) * 0.1 * vent, taille: 1.05, ecrase: S.siffle ? Math.abs(Math.sin(S.t * 14)) * 0.06 : 0 }));
    }
    // Le train entier dans la carte des ombres, sans la gaspiller sur un petit train.
    const rayon = S.mode === "force" ? 8 : S.roule ? 17 : Math.max(11, ordre.length * 1.25 + 4);
    r.rendre({ vue, ambiance: SOIR, objets: o, figurines: f, panneaux: p, pieces: debris, ombre: { centre: vue.cible, rayon }, t: S.t * vent });
  }

  /** Le cadre qui montre tout le train et ses deux bouts. */
  function cadreTrain(): Partial<Vue> {
    const n = Math.max(1, ordre.length);
    const a = centreWagon(0);
    const b = centreWagon(n - 1);
    const long = n > TRAIN_LONG ? L_REPONSE.long - L_REPONSE.court : 0;
    return { cible: [1.42 + long / 2, (a[1] + b[1]) / 2 + 0.68, (a[2] + b[2]) / 2], demiL: 3.62 + long / 2, demiH: (b[1] - a[1]) * (n > TRAIN_LONG ? 0.6 : 0.565) + 2.75, lacet: 0, pente: 0.16, fov: 0.5 };
  }
  const cadreForce = (): Partial<Vue> => ({ cible: [FORCE[0] + 0.6, 3.55, FORCE[2]], demiL: 4, demiH: 5.2, lacet: 0.05, pente: 0.04, fov: 0.5 });
  const cadreDescente = (): Partial<Vue> & { vite: number } => ({ cible: [1.4, 5.4, 0], demiL: 4.2, demiH: 5.6, lacet: 0.14, pente: 0.03, fov: 0.5, vite: 2.4 });
  const cadreBoucle = (large: boolean): Partial<Vue> => ({ cible: [BOUCLE.x, 5.9, 8], demiL: large ? 11 : 7.2, demiH: 7.4, lacet: -0.12, pente: 0.06, fov: 0.5 });

  /** La photo souvenir, prise pour de vrai : une image à part, sans toucher à ce que montre l'écran ensuite. */
  function photo(remettre: () => void): string | null {
    if (!vue) return null;
    const garde = vue;
    const a = centreWagon(0);
    const b = centreWagon(Math.min(ordre.length, 6) - 1);
    r.taille(960, 720, 1);
    vue = { cible: [a[0] * 0.6 + b[0] * 0.4 + 0.2, (a[1] + b[1]) / 2 + 0.8, a[2]], lacet: 0.42, pente: 0, demiL: 3.4, demiH: Math.max(2.6, Math.abs(b[1] - a[1]) * 0.55 + 1.2), fov: 0.7, marges: [0, 0, 0, 0] };
    dessiner();
    const image = toile.toDataURL("image/jpeg", 0.86);
    vue = garde;
    remettre();
    dessiner();
    return image.length > 100 ? image : null;
  }

  return {
    S,
    charger,
    installer,
    ranger,
    passager,
    ordre: () => ordre as readonly string[],
    ecrireBouts,
    ecrireTicket,
    ecrireReponse,
    confettis,
    boulons,
    ejecter,
    viser,
    avancer,
    dessiner,
    photo,
    taille: r.taille,
    cadreTrain,
    cadreForce,
    cadreDescente,
    cadreBoucle,
    /** Vrai quand ce joueur arrive dans la boucle : c'est là que les nuls s'envolent. */
    dansLaBoucle: (id: string) => {
      const g = gens.get(id);
      return !!g && surVoie(g.place) >= S_BOUCLE - 5;
    },
    /** La place d'un wagon à l'écran, au coin de son ticket. */
    ecran: (i: number) => r.projeter(appliquer(matriceWagon(i), [-2, 0.34, 0.6])),
    perdue: r.perdue,
    detruire: () => {
      arret.abort();
      r.detruire();
    },
  };
}
const CREME = "#fff3e0";
