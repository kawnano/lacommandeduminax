/**
 * Le voyage : la route, les arrêts, qui monte, qui descend, qui s'endort sur qui. Ne dessine rien : rend des poses au rendu.
 * L'heure va de 23 à 29 (5 h du matin). Une nuit normale dure trois minutes.
 */
import { surnomDe } from "@/lib/bande";
import type { NomExpression } from "@/lib/expressions";
import type { IdAnimable } from "@/lib/figurines-animees";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { attendre, borne, calme, doux, lisse } from "../commun/kit";
import { dureeVoix, parler } from "../commun/son";
import type { Buee } from "./buee";
import { AMORCE, aplanir, BOUCHE, DESSINS, lignesDe, VISAGE } from "./dessins";
import { ASSISE, ECART, PLACES, PORTE, siege, Z_ASSIS } from "./modeles";
import type { Perle, Pose, Rendu } from "./rendu";
import { VITRE } from "./rendu";
import { BONSOIRS, ENCORE, EXCUSES, FAUX_ARRETS, MON_ARRET, RANCUNES, REACTIONS, SURSAUTS, VOISINS, type Reaction } from "./repliques";
import { sons } from "./sons";
import { laisses, type Souvenirs } from "./souvenirs";
import { ARRETS, JUMEAU, PAS, SOL_VILLE, type Arret, type Decor, type Jumeau } from "./ville";

export const DEBUT = 23;
export const FIN = 29;
const PAR_SECONDE = 6 / 180;
const VITESSE = 7;
const ALLEE = 1.95;
/** L'heure à partir de laquelle les derniers descendent : après, il n'y a plus que la mer. */
const DERNIERS = 28.15;
const MEMBRES: IdAnimable[] = ["gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"];
/** L'heure où chacun commence à piquer du nez. */
const COUCHER: Partial<Record<IdAnimable, number>> = { ours: 23.25, gorille: 24.5, nain: 24.6, randonneur: 25, parrain: 25.4, gobelin: 25.2, chat: 24.3, coureur: 26.2, durag: 27.2, fee: 31, rat: 30, controleur: 40 };
/** Ceux dont la barbe ou le porte-voix suit la tête : elle tourne moins. */
const RAIDEUR: Partial<Record<IdAnimable, number>> = { nain: 0.5, parrain: 0.6, gorille: 0.6 };
const RONFLEURS: Partial<Record<IdAnimable, number>> = { ours: 0.8, gorille: 0.65, parrain: 0.9 };

type Saut = { u: number; duree: number; de: P3; vers: P3; haut: number; fini?: () => void };
export type Passager = {
  qui: IdAnimable;
  ou: "absent" | "marche" | "assis" | "debout" | "cache";
  place: number;
  p: P3;
  lacet: number;
  lacetBut: number;
  /** 0 debout, 1 assis. */
  plie: number;
  chemin: P3[];
  arrive?: () => void;
  vitesse: number;
  saut: Saut | null;
  humeur: NomExpression;
  humeurFin: number;
  parleFin: number;
  nuque: P3;
  /** Debout : où il tient sa tête. */
  tient: P3;
  roulis: number;
  roulisV: number;
  tangage: number;
  ecrase: number;
  ecraseV: number;
  /** Réveillé jusque-là, quoi qu'il arrive. */
  eveilFin: number;
  dort: boolean;
  /** De quel côté il penche en dormant : -1, 0, 1. */
  cote: number;
  tombe: number;
  phase: number;
  vise: P3 | null;
  viseFin: number;
  touches: number;
  occupe: boolean;
  ronfle: number;
  essoufle: number;
};
/** L'heure du bus d'à côté. */
const HEURE_JUMEAU = [26.6, 27.95];
type Bulle = { qui: IdAnimable; texte: string; fin: number };

export function creerVoyage({ rendu, buee, souvenirs, moi }: { rendu: Rendu; buee: Buee; souvenirs: Souvenirs; moi: IdAnimable }) {
  let t = 0;
  let heure = DEBUT;
  let generation = 0;
  let demarre = false;
  let fini = false;
  const nouveau = (qui: IdAnimable, i: number): Passager => ({
    qui, ou: "absent", place: -1, p: [0, 0, 0], lacet: 0, lacetBut: 0, plie: 0, chemin: [], vitesse: 3.5, saut: null, humeur: "neutre", humeurFin: 0, parleFin: 0, nuque: [0, 0, 0], tient: [0, 0, 0],
    roulis: 0, roulisV: 0, tangage: 0, ecrase: 0, ecraseV: 0, eveilFin: 0, dort: false, cote: 0, tombe: 0, phase: i * 1.7 + 0.4, vise: null, viseFin: 0, touches: 0, occupe: false, ronfle: 0, essoufle: 0,
  });
  const tous: Passager[] = [moi, ...MEMBRES.filter((m) => m !== moi), "rat" as const, "controleur" as const].map(nouveau);
  const de = (qui: IdAnimable) => tous.find((p) => p.qui === qui)!;
  const mien = de(moi);
  const rat = de("rat");
  const controleur = de("controleur");
  const presents = () => tous.filter((p) => p.ou !== "absent");
  const assis = () => tous.filter((p) => p.ou === "assis");
  const autres = () => tous.filter((p) => p !== mien && p !== rat && p !== controleur && p.ou !== "absent");
  const libre = (i: number) => i >= 0 && i < PLACES && !tous.some((p) => p.place === i);
  const voisin = (p: Passager, cote: number) => tous.find((q) => q.ou === "assis" && q.place === p.place + cote);
  const parmi = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];

  // --- La parole : au plus trois bulles, et l'afficheur du bus -------------------------------------------------
  let bulles: Bulle[] = [];
  function dire(p: Passager, texte: string, humeur?: NomExpression, force = 1) {
    const d = dureeVoix(p.qui, texte);
    if (humeur) exprimer(p, humeur, d + 1.4);
    p.parleFin = t + d;
    bulles = [...bulles.filter((b) => b.qui !== p.qui), { qui: p.qui, texte, fin: t + d + 1.5 }].slice(-3);
    parler(p.qui, texte, force);
    return d;
  }
  const exprimer = (p: Passager, humeur: NomExpression, duree = 2) => {
    p.humeur = humeur;
    p.humeurFin = t + duree;
  };
  const annonces: { texte: string; duree: number }[] = [];
  let annonce = { texte: "", depuis: 0, fin: 0 };
  const annoncer = (texte: string, duree = 3.4) => {
    if (annonces.length > 2) annonces.shift();
    annonces.push({ texte: texte.toUpperCase(), duree });
  };

  // --- La route -----------------------------------------------------------------------------------------------
  /** Le bus s'arrête toujours avec un réverbère bien placé : les visages sont éclairés. */
  const caler = (s: number) => Math.round((s - 5) / PAS) * PAS + 5;
  const bus = { s: 5, v: 0, a: 0, etat: "arret" as "roule" | "freine" | "arret" | "repart", but: 5, nom: "Vieille Ville" as Arret, prevu: true, portes: 0, portesBut: 0 };
  let decors: Decor[] = [{ nom: "Vieille Ville", x: 5 }];
  let mer = 1e9;
  let iArret = 2;
  let derniere = false;
  const demande = { oui: false, n: 0, dans: 0, enfonce: 0 };
  const faits = { course: false, rat: false, controle: false, jumeau: false };
  let elan = 0;
  let cahot = 3;
  const camera = { secousse: 0 };

  function prochain(distance = 84 + Math.random() * 14) {
    iArret = (iArret + 1) % ARRETS.length;
    bus.nom = ARRETS[iArret];
    bus.but = caler(bus.s + distance);
    bus.prevu = true;
    decors = [...decors.filter((d) => d.x > bus.s - 60), { nom: bus.nom, x: bus.but }];
    demande.oui = false;
    demande.dans = 0;
  }

  function conduire(dt: number) {
    const reste = bus.but - bus.s;
    if (bus.etat === "roule" || bus.etat === "repart") {
      const vmax = VITESSE + elan;
      bus.a = bus.v < vmax ? Math.min(1.7, (vmax - bus.v) * 1.5) : Math.max(-2, vmax - bus.v);
      if (bus.v > VITESSE - 0.4) bus.etat = "roule";
      if (bus.prevu && reste < (bus.v * bus.v) / 4.2 + 0.2) {
        bus.etat = "freine";
        sons.frein();
      } else if (!bus.prevu && reste < -3) passerDevant();
    } else if (bus.etat === "freine") {
      bus.a = -(bus.v * bus.v) / (2 * Math.max(0.06, reste));
      if (bus.v < 0.16 || reste < 0.02) {
        // Le petit coup en arrière de tous les bus du monde.
        for (const p of presents()) p.roulisV += 0.35 + Math.random() * 0.25;
        elanRail += 0.9;
        bus.v = 0;
        bus.a = 0;
        bus.s = bus.but;
        bus.etat = "arret";
        void arreter();
      }
    } else bus.a = 0;
    bus.v = Math.max(0, bus.v + bus.a * dt);
    bus.s += bus.v * dt;
    bus.portes = doux(bus.portes, bus.portesBut, dt, 6);
    elan = doux(elan, 0, dt, 0.8);
    // Un nid-de-poule de temps en temps : tout le monde décolle.
    if (bus.etat === "roule" && (cahot -= dt) < 0) {
      cahot = 5 + Math.random() * 9;
      camera.secousse = 1;
      for (const p of presents()) p.ecraseV -= 1.2 + Math.random() * 0.8;
    }
    camera.secousse = doux(camera.secousse, 0, dt, 5);
  }
  let elanRail = 0;

  function repartir() {
    bus.etat = "repart";
    if (!fini) sons.bip();
  }
  function passerDevant() {
    annoncer("Arrêt non desservi");
    const qui = parmi(assis().filter((p) => p !== mien && !p.dort));
    if (qui) dire(qui, parmi(["Il fait toujours ça.", "Le chauffeur aussi dort.", "Personne ne l'a jamais vu s'arrêter ici."]), "blase");
    exprimer(mien, "decu", 2.4);
    prochain();
  }

  // --- Monter, s'asseoir, descendre ----------------------------------------------------------------------------
  const pieds = (p: Passager): number => ASSISE + 0.1 - rendu.mesures(p.qui).hanche;
  const placeAssise = (p: Passager): P3 => [siege(p.place), pieds(p), Z_ASSIS];
  function sauter(p: Passager, vers: P3, { duree = 0.5, haut = 0.5, fini: f }: { duree?: number; haut?: number; fini?: () => void } = {}) {
    p.saut = { u: 0, duree, de: [...p.p], vers, haut, fini: f };
  }
  const aller = (p: Passager, chemin: P3[], arrive?: () => void) => {
    p.ou = "marche";
    p.chemin = chemin;
    p.arrive = arrive;
  };
  function seposer(p: Passager, apres?: () => void) {
    // Par le plus court : personne ne fait un tour complet pour s'asseoir.
    p.lacet = Math.atan2(Math.sin(p.lacet), Math.cos(p.lacet));
    p.lacetBut = 0;
    sauter(p, placeAssise(p), {
      haut: 0.55,
      fini: () => {
        p.ou = "assis";
        p.ecraseV = -2.6;
        sons.assis();
        // Le voisin rebondit un peu.
        for (const c of [-1, 1]) {
          const q = voisin(p, c);
          if (q) q.ecraseV -= 0.9;
        }
        apres?.();
      },
    });
    setPlie(p, 1);
  }
  const plis = new Map<Passager, number>();
  const setPlie = (p: Passager, v: number) => void plis.set(p, v);
  function seLever(p: Passager, apres: () => void) {
    p.dort = false;
    const x = p.p[0];
    // Celui qui dormait sur son épaule tombe dans le vide.
    for (const c of [-1, 1]) {
      const q = voisin(p, c);
      if (q?.dort && q.cote === -c) q.tombe = 0.001;
    }
    p.ou = "marche";
    p.place = -1;
    setPlie(p, 0);
    sauter(p, [x, 0, ALLEE], { haut: 0.25, duree: 0.42, fini: apres });
  }
  function monter(qui: IdAnimable, place: number, { texte, apres }: { texte?: string; apres?: () => void } = {}) {
    const p = de(qui);
    if (p.ou !== "absent") return;
    Object.assign(p, { place, p: [PORTE.x + (Math.random() - 0.5) * 0.3, 0, -2.6], lacet: 0, lacetBut: 0, dort: false, plie: 0, chemin: [], saut: null, eveilFin: t + 9, touches: 0, nuque: [0, 0, 0], roulis: 0, tangage: 0, humeur: "neutre", humeurFin: 0, tombe: 0, occupe: false });
    setPlie(p, 0);
    aller(p, [[PORTE.x, 0, -0.4], [PORTE.x - 0.2, 0, ALLEE], [siege(place), 0, ALLEE]], () => seposer(p, apres));
    if (texte) annoncer(texte);
  }
  function descendre(p: Passager, texte?: string) {
    const place = p.place;
    seLever(p, () => aller(p, [[PORTE.x - 0.2, 0, ALLEE], [PORTE.x, 0, -0.3], [PORTE.x, 0, -2.8]], () => {
      p.ou = "absent";
      p.place = -1;
    }));
    void place;
    if (texte) annoncer(texte);
  }
  const placeLibre = (preferee?: number) => {
    const l = Array.from({ length: PLACES }, (_, i) => i).filter(libre);
    if (!l.length) return -1;
    if (preferee !== undefined) return l.sort((a, b) => Math.abs(a - preferee) - Math.abs(b - preferee))[0];
    return parmi(l);
  };
  const cible = (h: number) => (h < 23.6 ? 4 : h < 24.6 ? 5 : h < 26.5 ? 6 : h < 27.4 ? 5 : 4);

  /** Attend que ce soit vrai, sans bloquer pour toujours ; faux si une autre nuit a commencé entre-temps. */
  async function jusque(f: () => boolean, max: number) {
    const g = generation;
    for (let s = 0; s < max && !f() && g === generation; s += 0.12) await attendre(120);
    return g === generation;
  }

  async function arreter() {
    const g = generation;
    const encore = () => g === generation;
    sons.portes(true);
    bus.portesBut = 1;
    await attendre(620);
    if (!encore()) return;
    const ici = bus.nom;
    if (ici === "Terminus") return terminus();
    if (course) {
      const c = course;
      course = null;
      const place = placeLibre(mien.place);
      if (place >= 0) {
        monter(c.qui, place, { texte: `${surnomDe(c.qui)} monte · ${ici}`, apres: () => {
          const p = de(c.qui);
          p.essoufle = t + 9;
          dire(p, demande.oui ? "Merci. Toi, au moins." : "Merci d'avoir attendu. Non, vraiment.", demande.oui ? "emu" : "boude");
        } });
        await attendre(900);
      }
    } else if (derniere) {
      annoncer("Tout le monde descend", 4);
      const liste = [...autres(), ...(rat.ou === "assis" ? [rat] : [])].sort((a, b) => b.p[0] - a.p[0]);
      for (const p of liste) {
        if (p.ou !== "assis") continue;
        if (p.dort) reveiller(p, ["On est où ?", "Déjà ?", MON_ARRET, "C'est ici, ici ?"][liste.indexOf(p) % 4]);
        else dire(p, BONSOIRS[liste.indexOf(p) % BONSOIRS.length], "fatigue");
        await attendre(620);
        if (!encore()) return;
        descendre(p);
        await attendre(350);
        if (!encore()) return;
      }
      if (!(await jusque(() => autres().length === 0, 8))) return;
      exprimer(mien, "surpris", 1.6);
      mien.vise = [PORTE.x, 2, 0];
      mien.viseFin = t + 2;
    } else if (rat.ou === "assis" && !faits.controle) {
      faits.controle = true;
      await controler(g);
      if (!encore()) return;
    } else if (controleur.ou !== "absent") {
      // Il redescend, bredouille : le Rat ressort de sous la banquette.
      aller(controleur, [[PORTE.x - 0.2, 0, ALLEE], [PORTE.x, 0, -0.3], [PORTE.x, 0, -2.8]], () => (controleur.ou = "absent"));
      annoncer(`Le Contrôleur descend · ${ici}`);
      if (!(await jusque(() => controleur.ou === "absent", 7))) return;
      ressortir();
    } else if (demande.oui && demande.n % 3 === 1) {
      await attendre(700);
      if (!encore()) return;
      annoncer("Personne ne descend");
      for (const p of assis()) if (p !== mien) regarderMoi(p, 3.4);
      await attendre(500);
      if (!encore()) return;
      const p = parmi(assis().filter((q) => q !== mien));
      if (p) dire(p, parmi(FAUX_ARRETS), "blase");
      await attendre(1500);
      if (!encore()) return;
      dire(mien, "C'était pour voir.", "gene");
      await attendre(1300);
    } else {
      // Un arrêt normal : on descend d'abord, on monte ensuite.
      const la = autres();
      const n = cible(heure);
      let partent = Math.max(0, la.length - n);
      if (!partent && la.length > 2 && Math.random() < 0.55) partent = 1;
      const sortants = la.filter((p) => p.ou === "assis" && !p.occupe).sort(() => Math.random() - 0.5).slice(0, partent);
      for (const p of sortants) {
        if (p.dort || (demande.oui && Math.random() < 0.7)) {
          reveiller(p, MON_ARRET);
          await attendre(800);
          if (!encore()) return;
        } else if (Math.random() < 0.5) dire(p, parmi(BONSOIRS), "sourire", 0.8);
        descendre(p, `${surnomDe(p.qui)} descend · ${ici}`);
        await attendre(500);
        if (!encore()) return;
      }
      if (!(await jusque(() => sortants.every((p) => p.ou === "absent"), 7))) return;
      const absents = MEMBRES.filter((m) => m !== moi && de(m).ou === "absent" && !sortants.some((p) => p.qui === m)).sort(() => Math.random() - 0.5);
      let entrent = borne(n - autres().length, 0, 2);
      if (!entrent && !sortants.length) entrent = 1;
      for (const qui of absents.slice(0, entrent)) {
        const place = placeLibre(Math.random() < 0.6 ? mien.place : undefined);
        if (place < 0) break;
        monter(qui, place, { texte: `${surnomDe(qui)} monte · ${ici}` });
        await attendre(900);
        if (!encore()) return;
      }
      if (!faits.rat && heure > 24.6) {
        faits.rat = true;
        const place = placeLibre(mien.place);
        if (place >= 0) {
          monter("rat", place, { texte: `Le Rat monte · sans payer`, apres: () => exprimer(rat, "siffle", 4) });
          await attendre(900);
        }
      }
    }
    await attendre(500);
    if (!encore()) return;
    await jusque(() => !presents().some((p) => p.ou === "marche" && p.p[2] < 0.6), 4);
    if (!encore()) return;
    sons.portes(false);
    bus.portesBut = 0;
    await attendre(650);
    if (!encore()) return;
    if (derniere) {
      // Plus personne : la route quitte la ville.
      mer = bus.s + 34;
      bus.nom = "Terminus";
      bus.but = caler(bus.s + 128);
      bus.prevu = true;
      demande.oui = false;
      decors.push({ nom: "Terminus", x: bus.but });
    } else {
      prochain();
      if (heure > DERNIERS - 0.45) {
        derniere = true;
        rat.occupe = false;
      } else if (!faits.course && heure > 24) {
        faits.course = true;
        void courir();
      }
    }
    repartir();
  }

  // --- Quelqu'un court derrière le bus --------------------------------------------------------------------------
  let course: { qui: IdAnimable; x: number; depuis: number } | null = null;
  async function courir() {
    const g = generation;
    const qui = (["randonneur", "coureur", "parrain", "gobelin", "durag"] as const).find((q) => q !== moi && de(q).ou === "absent" && placeLibre() >= 0);
    if (!qui) return;
    await attendre(2300);
    if (g !== generation) return;
    course = { qui, x: mien.p[0] - 13, depuis: t };
    annoncer(`${surnomDe(qui)} court derrière le bus`, 5);
    await attendre(1500);
    if (g !== generation) return;
    const p = parmi(assis().filter((q) => q !== mien && !q.dort));
    if (p) dire(p, "Regarde pas. Regarde pas.", "malicieux", 0.8);
  }

  // --- Le contrôle ----------------------------------------------------------------------------------------------
  function plonger() {
    const place = rat.place;
    dire(rat, "Oh non non non.", "peur");
    rat.ou = "cache";
    rat.dort = false;
    setPlie(rat, 0.3);
    sauter(rat, [siege(place) + 0.55, 0.36, 0.28], { duree: 0.55, haut: 0.8, fini: () => sons.pas() });
  }
  function ressortir() {
    if (rat.ou !== "cache") return;
    seposer(rat, () => dire(rat, "Il est parti ? Je payais, sinon.", "fier"));
  }
  async function controler(g: number) {
    const encore = () => g === generation;
    const c = controleur;
    Object.assign(c, { p: [PORTE.x, 0, -2.6], lacet: 0, lacetBut: 0, saut: null, plie: 0, place: -1, humeur: "suspicieux", humeurFin: t + 99, nuque: [0, 0, 0] });
    setPlie(c, 0);
    annoncer("Contrôle des titres de transport", 5);
    aller(c, [[PORTE.x, 0, -0.4], [PORTE.x - 0.4, 0, ALLEE]], () => {});
    await attendre(700);
    if (!encore()) return;
    for (const p of assis()) {
      if (p.dort) reveiller(p, "", false);
      exprimer(p, p === rat ? "peur" : parmi(["inquiet", "gene", "surpris"] as const), 3);
      p.vise = [PORTE.x, 2.2, 1.5];
      p.viseFin = t + 2.6;
    }
    await attendre(700);
    if (!encore()) return;
    plonger();
    await attendre(900);
    if (!encore()) return;
    sons.portes(false);
    bus.portesBut = 0;
    // Il passe devant trois voyageurs, dont moi, puis renifle au-dessus du Rat. Le bus, lui, est reparti.
    void (async () => {
      const file = [...assis().filter((p) => p !== mien).sort((a, b) => Math.abs(a.p[0] - mien.p[0]) - Math.abs(b.p[0] - mien.p[0])).slice(0, 2), mien].sort((a, b) => b.p[0] - a.p[0]);
      for (const p of file) {
        let la = false;
        aller(c, [[p.p[0] + 0.75, 0, ALLEE + 0.25]], () => (la = true));
        if (!(await jusque(() => la, 6)) || p.ou !== "assis") continue;
        c.lacetBut = Math.PI + 0.55;
        p.vise = [c.p[0], 2.3, c.p[2]];
        p.viseFin = t + 4;
        await attendre(1000 * dire(c, "Titre de transport ?", "suspicieux") + 250);
        if (!encore()) return;
        await attendre(1000 * dire(p, EXCUSES[p.qui] ?? "Il est dans l'autre veste.", parmi(["gene", "malicieux", "siffle"] as const)) + 500);
        if (!encore()) return;
      }
      let la = false;
      aller(c, [[siege(rat.place) - 0.55, 0, ALLEE + 0.3]], () => (la = true));
      if (!(await jusque(() => la, 6)) || rat.ou !== "cache") return;
      c.lacetBut = Math.PI - 0.5;
      exprimer(rat, "choque", 5);
      await attendre(500);
      if (!encore()) return;
      await attendre(1000 * dire(c, "Ça sent le fromage, ici.", "suspicieux") + 500);
      if (!encore()) return;
      const p = voisin(rat, -1) ?? voisin(rat, 1) ?? mien;
      dire(p, "C'est moi. Pardon.", "gene");
    })();
  }

  // --- Dormir, se réveiller, réagir -----------------------------------------------------------------------------
  function reveiller(p: Passager, texte = parmi(SURSAUTS), rancune = false) {
    const g = generation;
    p.dort = false;
    p.tombe = 0;
    if (p === mien) immobile = 0;
    p.eveilFin = t + 9 + Math.random() * 6;
    p.ecraseV = 5.5;
    p.roulisV += (Math.random() - 0.5) * 2;
    if (texte) dire(p, texte, "choque", 1.25);
    else exprimer(p, "choque", 1.2);
    if (rancune)
      void attendre(2600).then(() => {
        if (g !== generation || p.ou !== "assis" || p.dort) return;
        p.vise = [...mien.p];
        p.viseFin = t + 2.5;
        if (Math.random() < 0.6) dire(p, parmi(RANCUNES), "boude", 0.8);
        else exprimer(p, "boude", 2.4);
      });
  }
  const regarderMoi = (p: Passager, duree: number) => {
    if (p.dort) reveiller(p, "", false);
    p.vise = [mien.p[0], 2.2, 0.2];
    p.viseFin = t + duree;
    exprimer(p, parmi(["blase", "suspicieux", "boude", "sceptique"] as const), duree);
  };
  function toucher(p: Passager) {
    bouger();
    if (p.ou === "cache") return void dire(p, "Chut ! Je suis pas là.", "peur", 0.6);
    if (p.ou === "marche" && p !== controleur) return void dire(p, "Pardon. Pardon. Pardon.", "gene", 0.8);
    if (p === mien && p.dort) return;
    if (p.ou === "assis" && p.dort) {
      sons.bulle();
      return reveiller(p, undefined, true);
    }
    const liste = REACTIONS[p.qui];
    const r: Reaction = liste[p.touches++ % liste.length];
    p.eveilFin = Math.max(p.eveilFin, t + 7);
    p.vise = p === mien ? null : [mien.p[0], 2.1, 1.6];
    p.viseFin = t + 2.4;
    dire(p, r.texte, r.humeur);
    p.ecraseV -= 1.6;
    if (p.ou !== "assis") return;
    if (r.acte === "saute") p.ecraseV = 4;
    if (r.acte === "tourne") {
      const cote = p.p[0] < mien.p[0] ? -1 : 1;
      p.lacetBut = cote * 0.95;
      p.vise = null;
      void attendre(3600).then(() => p.ou === "assis" && (p.lacetBut = 0));
    }
    if (r.acte === "decale") {
      const loin = p.place < mien.place ? -1 : 1;
      const i = [p.place + loin, p.place - loin].find((k) => libre(k) && k !== mien.place);
      if (i !== undefined) {
        const g = generation;
        void attendre(900).then(() => {
          if (g !== generation || p.ou !== "assis" || !libre(i)) return;
          p.place = i;
          sauter(p, placeAssise(p), { haut: 0.35, duree: 0.42, fini: () => ((p.ecraseV = -2.4), sons.assis()) });
        });
      }
    }
  }
  function asseoir(i: number) {
    bouger();
    if (mien.ou !== "assis" || mien.saut || !libre(i)) return false;
    const x = siege(i);
    seLever(mien, () => aller(mien, [[x, 0, ALLEE]], () => seposer(mien, () => {
      for (const c of [-1, 1]) {
        const q = voisin(mien, c);
        if (!q) continue;
        if (q.dort) void attendre(900).then(() => q.dort && voisin(q, -c) === mien && ((q.cote = -c), exprimer(mien, "gene", 1.8), void attendre(1900).then(() => q.dort && exprimer(mien, "attendri", 3))));
        else if (!q.occupe && Math.random() < 0.6) dire(q, parmi(VOISINS), parmi(["blase", "sourire", "suspicieux"] as const), 0.8);
        break;
      }
    })));
    mien.place = i;
    return true;
  }
  function arret() {
    bouger();
    demande.enfonce = 1;
    sons.clac();
    // Le bus d'à côté est là : ce n'est pas le moment de descendre.
    if (autre) return sons.ding();
    if (fini || derniere || bus.nom === "Terminus") {
      sons.ding();
      if (!fini) annoncer("Prochain arrêt : le bout");
      return;
    }
    sons.ding();
    demande.dans++;
    if (bus.etat === "arret" || bus.etat === "freine") {
      const p = parmi(assis().filter((q) => q !== mien && !q.dort));
      if (p) dire(p, "On y est, à l'arrêt.", "blase");
      return;
    }
    if (demande.dans > 1) {
      if (demande.dans < 7) {
        const p = parmi(assis().filter((q) => q !== mien));
        if (p) {
          if (p.dort) reveiller(p, "", false);
          dire(p, ENCORE[(demande.dans - 2) % ENCORE.length], parmi(["colere", "boude", "blase"] as const));
        }
      }
      return;
    }
    demande.oui = true;
    demande.n++;
    annoncer("Arrêt demandé", 3);
    // Tout le bus lève les yeux.
    assis().forEach((p, i) => {
      if (p === mien) return;
      if (p.dort) {
        if (i % 2) reveiller(p, "", false);
        return;
      }
      p.vise = [p.p[0] * 0.4 + 0.3, 8.6, 2.4];
      p.viseFin = t + 1.9 + Math.random() * 0.5;
      exprimer(p, parmi(["surpris", "pensif", "blase"] as const), 2);
    });
    if (!course && demande.n % 3 === 2 && !(rat.ou === "assis" && !faits.controle) && controleur.ou === "absent") bus.prevu = false;
    // On n'attend pas la nuit entière : l'arrêt se rapproche, tant qu'on ne le voit pas encore.
    const pres = caler(bus.s + 46);
    if (bus.but > pres + 1) {
      decors = decors.map((d) => (d.x === bus.but ? { ...d, x: pres } : d));
      bus.but = pres;
    }
  }

  // --- Dessiner sur la vitre --------------------------------------------------------------------------------------
  let prochainDessin = 9;
  const E_DESSIN = 0.8;
  const garder = (qui: IdAnimable, x: number) => {
    const d = DESSINS[qui];
    if (d) souvenirs.ajouter(qui, lignesDe(d, borne(x, VITRE.x0 + 1.3, VITRE.x1 - 1.3), 4.95 + (d.y ?? 0), E_DESSIN), d.fin ?? 0.085);
  };
  /** Où il y a déjà un dessin frais : on ne dessine pas sur celui d'un autre. */
  let frais: { x: number; t: number }[] = [];
  const pris = (x: number) => frais.some((f) => t - f.t < 26 && Math.abs(f.x - x) < 1.75);
  async function dessiner(p: Passager) {
    const g = generation;
    const suite = () => g === generation && p.ou === "debout";
    const d = DESSINS[p.qui];
    if (!d) return;
    p.occupe = true;
    p.ou = "debout";
    setPlie(p, 0);
    p.lacetBut = Math.PI * (Math.random() < 0.5 ? 1 : -1);
    sauter(p, [p.p[0], ASSISE + 0.02, -0.12], { haut: 0.3, duree: 0.45 });
    await attendre(900);
    const points = aplanir(d);
    const x = borne(p.p[0], VITRE.x0 + 1.3, VITRE.x1 - 1.3);
    const y = 4.95 + (d.y ?? 0);
    const e = E_DESSIN;
    frais = [...frais.filter((f) => t - f.t < 26), { x, t }];
    const pas = Math.max(1, Math.round((d.vite ?? 1) * 1.6));
    for (let i = 0; i < points.length && suite(); i += pas) {
      for (let k = i; k < Math.min(points.length, i + pas); k++) {
        const b = points[k];
        const a = b.leve || !k ? b : points[k - 1];
        buee.tracer(x + a.x * e, y + a.y * e, x + b.x * e, y + b.y * e, d.fin ?? 0.085);
        p.tient = [-0.35 - b.y * 0.2, -b.x * 0.35, 0];
      }
      if (i % 12 === 0) p.ecraseV += 0.5;
      await attendre(34);
    }
    if (!suite()) return void (p.occupe = false);
    garder(p.qui, x);
    const fin = points[points.length - 1];
    buee.lever(x + fin.x * e, y + fin.y * e);
    await attendre(350);
    if (!suite()) return void (p.occupe = false);
    p.lacetBut = 0;
    seposer(p, () => {
      p.occupe = false;
      exprimer(p, p.qui === "parrain" ? "gene" : "fier", 3.5);
      p.eveilFin = t + 8;
    });
  }

  // --- Le visage à finir : un ami le dessine devant ma place, et me laisse la bouche ---------------------------------
  const CENTRE: [number, number] = [siege(4), 4.95];
  let artiste: Passager | null = null;
  const EBAUCHE = aplanir({ traits: VISAGE, tremble: 0.012 });
  const ETAPES = aplanir({ traits: [BOUCHE] });
  const debutBouche = ETAPES.slice(0, Math.ceil(ETAPES.length * AMORCE));
  const poserTraits = (l: typeof EBAUCHE, i: number, r = 0.085) => {
    const b = l[i], a = b.leve || !i ? b : l[i - 1];
    buee.tracer(CENTRE[0] + a.x, CENTRE[1] + a.y, CENTRE[0] + b.x, CENTRE[1] + b.y, r, false, 0);
  };
  const ebauche = () => [EBAUCHE, debutBouche].forEach((l) => l.forEach((_, i) => poserTraits(l, i)));
  /** Avant de monter, il est debout sur ma place et montre comment on fait. */
  async function ebaucher() {
    const g = generation;
    const p = artiste;
    if (!p) return;
    const la = () => g === generation && !demarre && p === artiste;
    Object.assign(p, { ou: "debout", occupe: true, p: [siege(4), ASSISE + 0.02, -0.12], lacet: Math.PI, lacetBut: Math.PI, plie: 0 });
    setPlie(p, 0);
    for (let tour = 0; la(); tour++) {
      for (const l of [EBAUCHE, debutBouche]) {
        for (let i = 0; i < l.length && la(); i += 2) {
          for (let k = i; k < Math.min(l.length, i + 2); k++) poserTraits(l, k);
          p.tient = [-0.35 - l[i].y * 0.2, -l[i].x * 0.45, 0];
          if (i % 12 === 0) p.ecraseV += 0.4;
          await attendre(tour ? 50 : 34);
        }
        await attendre(260);
      }
      if (!la()) return;
      // Il se retourne vers toi, puis vers la vitre : à toi.
      for (let k = 0; k < 3 && la(); k++) {
        p.lacetBut = Math.PI * 2 - 0.35;
        p.tient = [0, 0, 0.12];
        exprimer(p, k ? "malicieux" : "sourire", 1.6);
        await attendre(1700);
        if (!la()) return;
        p.lacetBut = Math.PI;
        p.tient = [-0.42, 0, 0];
        await attendre(1200);
      }
    }
  }
  /** Je suis assis : depuis sa place, il regarde le visage, puis moi, puis le visage. */
  async function inviter() {
    const g = generation;
    const p = artiste;
    if (!p || p.ou !== "assis") return;
    const la = () => g === generation && p === artiste && p.ou === "debout";
    p.occupe = true;
    p.ou = "debout";
    p.dort = false;
    setPlie(p, 0);
    const cote = p.p[0] > siege(4) ? -1 : 1;
    p.lacetBut = cote * 2.5;
    sauter(p, [p.p[0], ASSISE + 0.02, -0.12], { haut: 0.3, duree: 0.4 });
    for (let k = 0; k < 6; k++) {
      await attendre(1500);
      if (!la()) return;
      p.lacetBut = cote * (k % 2 ? 2.5 : 0.85);
      p.tient = k % 2 ? [-0.4, 0, 0] : [0.05, 0, cote * -0.14];
      exprimer(p, k % 2 ? "pensif" : "sourire", 1.6);
      p.ecraseV += 0.9;
    }
    await attendre(1300);
    if (la()) ranger(p);
  }
  function ranger(p: Passager) {
    if (p === artiste) artiste = null;
    p.lacetBut = 0;
    seposer(p, () => {
      p.occupe = false;
      p.eveilFin = t + 8;
    });
  }
  /** La bouche est faite : il saute de joie. */
  async function bravo() {
    const g = generation;
    const p = artiste;
    if (!p || p.ou !== "debout") return;
    if (!demarre) {
      p.ecraseV = 5;
      return exprimer(p, "content", 2);
    }
    artiste = null;
    p.lacetBut = p.p[0] > siege(4) ? -0.85 : 0.85;
    p.tient = [0, 0, 0];
    p.ecraseV = 5;
    dire(p, "Ah. Il sourit.", "content");
    await attendre(1500);
    if (g === generation && p.ou === "debout") ranger(p);
  }

  // --- Vers trois heures, un autre bus roule à côté du nôtre --------------------------------------------------------
  let autre: { t: number; x: number; essuye: number; signe: number } | null = null;
  const DUREE_JUMEAU = 13.5;
  async function croiser() {
    const g = generation;
    const encore = () => g === generation;
    faits.jumeau = true;
    // On roule assez longtemps, et personne ne dessine pendant ce temps.
    const loin = caler(bus.s + 104);
    decors = decors.map((d) => (d.x === bus.but ? { ...d, x: loin } : d));
    bus.but = loin;
    bus.prevu = true;
    prochainDessin = 22;
    autre = { t: 0, x: -36, essuye: 0, signe: 0 };
    sons.klaxon();
    annoncer("À côté : le premier bus", 5);
    // Tout le monde se lève pour voir, sauf le plus gros dormeur.
    const l = assis().filter((p) => !p.occupe).sort((a, b) => Math.abs(a.p[0] - mien.p[0]) - Math.abs(b.p[0] - mien.p[0]));
    const gros = [...l].reverse().find((p) => p.dort && Math.abs(p.p[0] - mien.p[0]) > 3) ?? null;
    const debouts = l.filter((p) => p !== gros);
    await attendre(1000);
    if (!encore()) return;
    for (const [i, p] of debouts.entries()) {
      p.dort = false;
      p.tombe = 0;
      p.eveilFin = t + 16;
      p.occupe = p !== mien;
      p.ou = "debout";
      setPlie(p, 0);
      p.lacetBut = Math.PI * (i % 2 ? 1 : -1);
      p.tient = [-0.1, 0, 0];
      exprimer(p, "surpris", 5);
      sauter(p, [p.p[0], ASSISE + 0.02, -0.12], { haut: 0.4, duree: 0.45 });
      void essuyerVitre(p, 0.75 + i * 0.12);
      await attendre(110);
      if (!encore()) return;
    }
    await attendre(2500);
    if (!encore() || !autre) return;
    autre.signe = 1;
    debouts.forEach((p) => exprimer(p, "waouh", 1.8));
    await attendre(900);
    const autres = debouts.filter((p) => p !== mien);
    const suite: [Passager | undefined, string, NomExpression][] = [
      [autres[0], "C'est nous, ça ?", "choque"],
      [autres[1] ?? autres[0], "Oui. Mais eux, ils vont au travail.", "decu"],
      [mien, "Personne ne bouge. On dort.", "gene"],
    ];
    for (const [p, texte, humeur] of suite) {
      if (!p || !encore()) return;
      const d = dire(p, texte, humeur);
      if (humeur === "choque") debouts.forEach((q) => q !== p && exprimer(q, "sourire", 5));
      await attendre(1000 * d + 550);
    }
    if (!encore()) return;
    // Tous retombent et font semblant ; en face, ils dorment aussi, forcément.
    if (autre) autre.signe = 0;
    for (const p of debouts) {
      if (p.ou !== "debout") continue;
      p.lacetBut = 0;
      seposer(p, () => {
        p.occupe = false;
        p.dort = p !== mien;
        p.cote = p.phase % 2 > 1 ? 1 : -1;
        p.ronfle = 2;
        exprimer(p, "dort", 3.4);
        p.eveilFin = t + 12;
      });
    }
    if (!(await jusque(() => !autre, 8))) return;
    await attendre(900);
    if (!encore()) return;
    const p = autres.find((q) => q.ou === "assis");
    if (p) {
      reveiller(p, "", false);
      dire(p, "Ils sont partis ?", "suspicieux", 0.7);
    }
    exprimer(mien, "malicieux", 2.4);
  }
  /** Un grand coup de manche, devant soi. Rien de tout ça ne reste pour l'aube. */
  async function essuyerVitre(p: Passager, dans: number) {
    const g = generation;
    await attendre(dans * 1000);
    let a: [number, number] | null = null;
    for (let i = 0; i <= 34 && g === generation && p.ou === "debout"; i++) {
      const u = i / 34;
      const b: [number, number] = [p.p[0] + Math.sin(u * 21) * 0.72, 6.2 - u * 2.9];
      buee.tracer(...(a ?? b), ...b, 0.36, i % 9 === 0, 0);
      a = b;
      p.tient = [-0.35 + u * 0.4, -Math.sin(u * 21) * 0.35, 0];
      if (i % 6 === 0) sons.couic(0.4);
      await attendre(34);
    }
    if (p.ou === "debout") p.tient = [-0.08, 0, 0];
  }
  function rouler(dt: number) {
    if (!autre) {
      const pret = demarre && !faits.jumeau && !derniere && !course && heure > HEURE_JUMEAU[0] && heure < HEURE_JUMEAU[1] && bus.etat === "roule" && bus.but - bus.s > 34;
      if (pret && mien.ou === "assis" && controleur.ou === "absent" && rat.ou !== "cache" && !presents().some((p) => p.ou === "marche" || p.ou === "debout")) void croiser();
      return;
    }
    const a = autre;
    a.t += dt;
    const la = mien.p[0];
    if (a.t < 4.2) a.x = la - 36 * (1 - lisse(a.t / 4.2)) ** 1.6;
    else if (a.signe || a.t < 9) a.x = la + Math.sin((a.t - 4.2) * 0.7) * 0.35;
    else a.x += (2 + (a.x - la) * 1.5) * dt;
    a.essuye = borne((a.t - 3.7) / 1.3);
    if (a.x > la + 40 || a.t > DUREE_JUMEAU + 9) autre = null;
  }

  // --- Moi : si je ne touche plus à rien, je m'endors aussi --------------------------------------------------------
  let immobile = 0;
  const bouger = () => {
    immobile = 0;
    if (mien.dort) {
      reveiller(mien, "", false);
      exprimer(mien, "surpris", 1.1);
    }
  };

  // --- Chaque figurine, à chaque image ------------------------------------------------------------------------------
  function vivre(p: Passager, dt: number) {
    if (p.ou === "absent") return;
    const plie = plis.get(p) ?? 0;
    p.plie = doux(p.plie, plie, dt, 13);
    // Les coups de frein : un ressort, plus mou chez les dormeurs.
    const mou = p.dort ? 0.075 : p.ou === "assis" ? 0.035 : 0.06;
    let but = bus.a * mou * (calme ? 0.4 : 1);
    if (p.saut) {
      const s = p.saut;
      s.u = Math.min(1, s.u + dt / s.duree);
      const k = lisse(s.u);
      p.p = [0, 1, 2].map((i) => s.de[i] + (s.vers[i] - s.de[i]) * k) as P3;
      p.p[1] += Math.sin(s.u * Math.PI) * s.haut;
      if (s.u >= 1) {
        p.saut = null;
        s.fini?.();
      }
    } else if (p.ou === "marche") {
      const c = p.chemin[0];
      if (!c) {
        const f = p.arrive;
        p.arrive = undefined;
        f?.();
      } else {
        const dx = c[0] - p.p[0], dz = c[2] - p.p[2], d = Math.hypot(dx, dz);
        const pas = p.vitesse * dt;
        if (d <= pas) {
          p.p = [...c];
          p.chemin = p.chemin.slice(1);
        } else {
          p.p[0] += (dx / d) * pas;
          p.p[2] += (dz / d) * pas;
          p.lacetBut = Math.atan2(dx, dz);
          const avant = Math.floor(p.phase / Math.PI);
          p.phase += dt * 11;
          if (Math.floor(p.phase / Math.PI) !== avant) sons.pas();
        }
      }
    }
    const ecart = ((p.lacetBut - p.lacet + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    p.lacet += (p.ou === "assis" || p.ou === "debout" ? p.lacetBut - p.lacet : ecart) * (1 - Math.exp(-dt * 9));

    // La tête : ce qu'elle regarde, ou le sommeil qui la tire.
    let nuque: P3 = [0, 0, 0];
    let vite = 6;
    if (t > p.viseFin) p.vise = null;
    if (t > p.humeurFin) p.humeur = p.dort ? "dort" : p === controleur ? "suspicieux" : "neutre";
    const fatigue = (heure - (COUCHER[p.qui] ?? 26)) / 1.1;
    if (p.ou === "assis") {
      const peut = t > p.eveilFin && !p.saut && !p.occupe && p !== mien && !p.vise;
      if (p === mien) {
        immobile += dt;
        if (immobile > 34 && heure > 24 && !fini && !p.dort && controleur.ou === "absent") endormir(p);
      } else if (!p.dort && peut && fatigue > 1) endormir(p);
      if (p.dort) {
        p.humeur = "dort";
        const s = Math.sin(t * 1.5 + p.phase);
        const appui = p.cote && voisin(p, p.cote);
        // Le Nain garde son porte-voix à la main : on s'appuie un peu moins fort de ce côté.
        const gene = appui && appui.qui === "nain" && p.cote < 0 ? 0.62 : 1;
        nuque = appui ? [0.12 + s * 0.02, p.cote * 0.2, -p.cote * 0.42 * gene] : [0.4 + s * 0.035, p.cote * 0.15, -p.cote * 0.24];
        but += -p.cote * (appui ? 0.2 * gene : 0.07);
        vite = 1.7;
        p.ecrase += s * dt * 0.02;
        if (p.tombe > 0) {
          // Son oreiller vient de descendre : il part de côté, et se réveille.
          p.tombe += dt;
          but = -p.cote * 0.95;
          vite = 7;
          if (p.tombe > 0.75) reveiller(p, "Hein ? Il est parti ?", false);
        }
        const r = RONFLEURS[p.qui];
        if (r && (p.ronfle -= dt) < 0) {
          p.ronfle = 4.2;
          sons.ronfle(r);
        }
      } else if (p.vise) {
        const [x, y, z] = p.vise;
        const dx = x - p.p[0], dz = z - p.p[2];
        nuque = [borne(-(y - 2.2) * 0.13, -0.5, 0.3), borne(Math.atan2(dx, Math.max(0.2, dz + 0.6)), -1.05, 1.05) - p.lacet * 0.6, 0];
        vite = 8;
      } else if (peut && fatigue > 0) {
        // Il lutte : la tête descend, descend, et remonte d'un coup.
        const c = (t * 0.19 + p.phase) % 1;
        if (c < 0.82) {
          nuque = [lisse(c / 0.82) * 0.55, Math.sin(p.phase) * 0.2, Math.sin(p.phase * 3) * 0.16];
          p.humeur = t > p.humeurFin ? "fatigue" : p.humeur;
          vite = 4;
        } else {
          nuque = [-0.12, 0, 0];
          if (t > p.humeurFin) p.humeur = "surpris";
          vite = 16;
        }
      } else if (!p.occupe) {
        // Il regarde dehors, ses voisins, ses pieds.
        const n = Math.floor(t * 0.28 + p.phase * 3);
        const a = Math.sin(n * 12.9 + p.phase * 7), b = Math.sin(n * 7.1 + p.phase * 3);
        nuque = [b * 0.12, Math.abs(a) > 0.35 ? a * 0.75 : 0, a * 0.05];
        vite = 3.2;
      }
    } else if (p.ou === "debout") {
      nuque = p.tient;
      vite = 13;
    } else if (p === controleur && !p.chemin.length) nuque = [0.12 + Math.sin(t * 1.7) * 0.05, 0, 0];
    p.nuque = p.nuque.map((x, i) => doux(x, nuque[i], dt, vite)) as P3;

    p.roulisV += ((but - p.roulis) * (p.dort ? 16 : 46) - p.roulisV * (p.dort ? 4.5 : 6)) * dt;
    p.roulis += p.roulisV * dt;
    p.ecraseV += (-p.ecrase * 260 - p.ecraseV * 15) * dt;
    p.ecrase = borne(p.ecrase + p.ecraseV * dt, -0.24, 0.3);
    if (t < p.essoufle) p.ecrase += Math.sin(t * 13) * 0.006;
  }
  function endormir(p: Passager) {
    p.dort = true;
    p.ronfle = 1 + Math.random();
    const [g, d] = [voisin(p, -1), voisin(p, 1)];
    p.cote = g && d ? (g === mien ? -1 : d === mien ? 1 : p.phase % 2 > 1 ? 1 : -1) : g ? -1 : d ? 1 : p.phase % 2 > 1 ? 1 : -1;
    // Deux dormeurs voisins se tiennent l'un l'autre.
    const q = voisin(p, p.cote);
    if (q && !q.dort && q !== mien && !q.occupe) void attendre(1300).then(() => q.ou === "assis" && !q.dort && t > q.humeurFin && exprimer(q, "gene", 2.6));
    if (q === mien && !mien.dort) void attendre(1200).then(() => exprimer(mien, "attendri", 4));
  }

  // --- Peupler, régler l'heure, recommencer -------------------------------------------------------------------------
  function placer(qui: IdAnimable, place: number, dort = false) {
    const p = de(qui);
    Object.assign(p, { ou: "assis", place, lacet: 0, lacetBut: 0, plie: 1, chemin: [], arrive: undefined, saut: null, dort: false, tombe: 0, humeur: "neutre", humeurFin: 0, nuque: [0, 0, 0], roulis: 0, roulisV: 0, ecrase: 0, ecraseV: 0, occupe: false, touches: 0, eveilFin: dort ? 0 : t + 4 + Math.random() * 5, vise: null });
    p.p = placeAssise(p);
    setPlie(p, 1);
    if (dort) endormir(p);
  }
  function vider() {
    for (const p of tous) if (p !== mien) Object.assign(p, { ou: "absent", place: -1, chemin: [], saut: null, arrive: undefined, occupe: false, dort: false });
    bulles = [];
    course = null;
  }
  function peupler(h: number) {
    vider();
    const gens = MEMBRES.filter((m) => m !== moi).sort(() => Math.random() - 0.5).slice(0, cible(h));
    gens.forEach((qui, i) => placer(qui, placeLibre(i < 2 ? mien.place : undefined), false));
    for (const p of autres()) if (heure > (COUCHER[p.qui] ?? 26) + 1.1) {
      p.eveilFin = 0;
      endormir(p);
    }
  }
  /** Le début : le bus attend sous la pluie, portes fermées. */
  function preparer() {
    generation++;
    heure = DEBUT;
    demarre = fini = derniere = false;
    mer = 1e9;
    Object.assign(faits, { course: false, rat: false, controle: false, jumeau: false });
    Object.assign(demande, { oui: false, n: 0, dans: 0 });
    Object.assign(bus, { s: 5, v: 0, a: 0, etat: "arret", but: 5, nom: "Vieille Ville", prevu: true, portes: 0, portesBut: 0 });
    decors = [{ nom: "Vieille Ville", x: 5 }];
    iArret = 2;
    elan = 0;
    vider();
    autre = null;
    souvenirs.vider();
    mien.ou = "absent";
    mien.place = -1;
    annonces.length = 0;
    annonce = { texte: "", depuis: 0, fin: 0 };
    prochainDessin = 9;
    frais = [{ x: siege(4), t: t + 30 }];
    immobile = 0;
    // Les premiers assis : L'Ours est déjà fatigué, à côté de ma place.
    const debut: [IdAnimable, number][] = [["ours", 3], ["chat", 1], ["coureur", 5], ["gobelin", 7]];
    for (const [qui, i] of debut) if (qui !== moi) placer(qui, i);
    buee.nouvelleNuit();
    // Le passager d'avant a dessiné dans la buée : c'est encore là, un peu refermé, et ça reviendra à l'aube.
    const avant = laisses();
    for (const l of avant) l.forEach((p, i) => buee.tracer(...l[Math.max(0, i - 1)], ...p, 0.09, false));
    if (avant.length) souvenirs.ajouter("avant", avant, 0.09);
    artiste = tous.find((p) => p.ou === "assis" && p.place === 5) ?? autres()[0] ?? null;
    void ebaucher();
  }
  async function embarquer() {
    if (demarre) return;
    demarre = true;
    const g = generation;
    sons.portes(true);
    bus.portesBut = 1;
    // Il me rend ma place, le visage presque fini.
    const p0 = artiste;
    if (p0?.ou === "debout") {
      ebauche();
      p0.lacetBut = 0;
      seposer(p0, () => (p0.occupe = false));
    }
    await attendre(550);
    if (g !== generation) return;
    monter(moi, 4, { texte: "Tu montes · Vieille Ville" });
    mien.vitesse = 3.9;
    await attendre(1500);
    if (g !== generation) return;
    const p = de("chat").ou === "assis" ? de("chat") : autres()[0];
    if (p) {
      p.vise = [6, 2, 1.8];
      p.viseFin = t + 1.6;
    }
    if (!(await jusque(() => mien.ou === "assis", 8))) return;
    exprimer(mien, "content", 1.8);
    void inviter();
    sons.portes(false);
    bus.portesBut = 0;
    await attendre(700);
    if (g !== generation) return;
    prochain(96);
    repartir();
  }
  /** Avance ou recule la nuit : le tube s'éteint un instant, et le bus a changé de monde. */
  let noir = 0;
  function regler(h: number) {
    if (!demarre) return;
    const avant = heure;
    const saute = Math.abs(h - heure) > 0.45 || fini || (h < DERNIERS) !== (heure < DERNIERS);
    heure = borne(h, DEBUT, FIN - 0.02);
    bouger();
    if (!saute) return;
    generation++;
    artiste = null;
    autre = null;
    // Pendant les heures sautées, ils ont dessiné quand même.
    const mains = MEMBRES.filter((m) => m !== moi && DESSINS[m]).sort(() => Math.random() - 0.5);
    for (let k = avant + 0.4; k < Math.min(heure, DERNIERS) && mains.length; k += 0.62) garder(mains.pop()!, siege(Math.floor(Math.random() * PLACES)));
    noir = 0.42;
    sons.tube();
    if (mien.ou !== "assis") {
      if (mien.place < 0) mien.place = 4;
      placer(moi, mien.place);
    }
    fini = derniere = false;
    mer = 1e9;
    Object.assign(faits, { course: heure > 25.4, rat: heure > 27.3, controle: false, jumeau: heure > HEURE_JUMEAU[1] });
    bus.portesBut = 0;
    elan = 5;
    if (heure >= DERNIERS) {
      vider();
      mer = bus.s + 30;
      bus.nom = "Terminus";
      bus.but = caler(bus.s + 110 * borne((FIN - heure) / 0.85, 0.45, 1));
      bus.prevu = true;
      decors = [...decors.filter((d) => d.x < bus.s + 30), { nom: "Terminus", x: bus.but }];
      derniere = true;
    } else {
      peupler(heure);
      decors = decors.filter((d) => d.x < bus.s + 25);
      prochain();
      if (heure > DERNIERS - 0.45) derniere = true;
    }
    if (bus.etat !== "roule") bus.etat = "repart";
  }
  async function terminus() {
    const g = generation;
    fini = true;
    annoncer("Terminus · 05:00", 9999);
    mien.dort = false;
    mien.eveilFin = 1e9;
    exprimer(mien, "baille", 2.4);
    mien.ecraseV = 3;
    sons.matin();
    await attendre(2600);
    if (g !== generation) return;
    exprimer(mien, "waouh", 2.2);
    sons.oiseaux();
    await attendre(2300);
    if (g !== generation) return;
    exprimer(mien, "content", 9999);
    quandFini();
    for (let i = 0; i < 40 && g === generation; i++) {
      await attendre(3800 + Math.random() * 3000);
      if (g === generation) sons.oiseaux();
    }
  }
  let quandFini = () => {};

  let nette = 0;
  let dernierDessin: Passager | null = null;
  function pas(dt: number) {
    t += dt;
    if (demarre && !fini) {
      if (bus.nom === "Terminus") heure = Math.min(FIN, Math.max(heure, FIN - 0.85 * borne((bus.but - bus.s) / 128)));
      else heure = Math.min(derniere ? DERNIERS + 0.25 : DERNIERS + 0.1, heure + dt * PAR_SECONDE);
    }
    if (fini) heure = FIN;
    conduire(dt);
    rouler(dt);
    noir = Math.max(0, noir - dt);
    demande.enfonce = doux(demande.enfonce, 0, dt, 7);
    for (const p of tous) vivre(p, dt);
    if (course) {
      // Il gagne du terrain, en perd, et ne lâche rien.
      const but = mien.p[0] - 1.2 + Math.sin((t - course.depuis) * 0.62) * 2.6;
      course.x += borne(but - course.x, -3, 3.2) * dt * 0.9;
      if (bus.etat === "freine") course.x += dt * 1.6;
    }
    prochainDessin -= dt;
    if (demarre && !derniere && prochainDessin < 0 && bus.etat === "roule") {
      const libres = assis().filter((p) => p !== mien && !p.dort && !p.occupe && !p.saut && DESSINS[p.qui] && p !== dernierDessin && t > p.humeurFin && !pris(p.p[0]));
      // D'abord ceux qui n'ont encore rien laissé pour l'aube, puis les plus proches.
      const rang = (p: Passager) => (souvenirs.a(p.qui) ? 100 : 0) + Math.abs(p.p[0] - mien.p[0]);
      const p = libres.sort((a, b) => rang(a) - rang(b))[0];
      prochainDessin = p ? 7 + Math.random() * 4 : 1.5;
      if (p && (heure - (COUCHER[p.qui] ?? 26)) / 1.1 < 1) {
        dernierDessin = p;
        void dessiner(p);
      }
    }
    if (t > annonce.fin && annonces.length) {
      const a = annonces.shift()!;
      annonce = { texte: a.texte, depuis: t, fin: t + a.duree };
    }
    bulles = bulles.filter((b) => b.fin > t && de(b.qui).ou !== "absent");
    nette = doux(nette, fini ? 1 : 0, dt, fini ? 0.38 : 3);
  }

  /** La pose d'une figurine : elle pivote autour des hanches quand elle est assise. */
  function poser(p: Passager): Pose {
    const H = rendu.mesures(p.qui).hanche * p.plie;
    const [a, b] = [Math.cos(p.lacet), Math.sin(p.lacet)];
    const [c, d] = [Math.cos(p.tangage), Math.sin(p.tangage)];
    const couche = p.ou === "cache" ? borne((p.saut ? p.saut.u : 1) * 1.4) : 0;
    const roulis = p.roulis + couche * 1.5;
    const [e, f] = [Math.cos(roulis), Math.sin(roulis)];
    const marche = p.ou === "marche" && p.chemin.length > 0 && !p.saut;
    const jambe = marche ? Math.sin(p.phase) * 0.75 : 0;
    const bond = marche ? Math.abs(Math.sin(p.phase)) * 0.07 : 0;
    return {
      qui: p.qui,
      x: p.p[0] + (-a * f + b * d * e) * -H,
      y: p.p[1] + H - c * e * H + bond,
      z: p.p[2] - (b * f + a * d * e) * H,
      taille: p.ou === "cache" ? 1 - 0.42 * couche : 1,
      lacet: p.lacet,
      tangage: p.tangage,
      roulis,
      jA: -1.45 * p.plie + jambe,
      jB: -1.45 * p.plie - jambe,
      ecrase: p.ecrase,
      nuque: [p.nuque[0] * (RAIDEUR[p.qui] ?? 1), p.nuque[1] * (RAIDEUR[p.qui] ?? 1), p.nuque[2] * (RAIDEUR[p.qui] ? 0.75 : 1)],
      humeur: { nom: p.humeur, t: t * 1000, qui: p.qui, parle: t < p.parleFin },
    };
  }
  /** Le centre de la tête, pour les bulles et les doigts. */
  function tete(p: Passager): P3 {
    const m = rendu.mesures(p.qui);
    const y = p.p[1] + m.cou + 0.62;
    return [p.p[0] - Math.sin(p.roulis) * (m.cou - m.hanche * p.plie + 0.5), p.ou === "cache" ? 0.5 : y, p.p[2]];
  }

  return {
    tous,
    mien,
    bus,
    demande,
    /** Quelqu'un vient de dessiner là. */
    noter: (x: number) => void (frais = [...frais.filter((f) => t - f.t < 26 && Math.abs(f.x - x) > 0.4), { x, t }]),
    pas,
    preparer,
    embarquer,
    regler,
    toucher,
    asseoir,
    arret,
    bouger,
    libre,
    tete,
    presents,
    bulles: () => bulles,
    annonce: () => annonce,
    heure: () => heure,
    demarre: () => demarre,
    fini: () => fini,
    nette: () => nette,
    noir: () => noir > 0 && (noir > 0.3 || Math.sin(noir * 70) > -0.2),
    mer: () => mer,
    decors: () => decors,
    secousse: () => camera.secousse,
    elanRail: () => {
      const e = elanRail;
      elanRail = 0;
      return e;
    },
    quandFini: (f: () => void) => void (quandFini = f),
    poses: (): Pose[] => presents().map(poser),
    /** Celui qui court dehors, derrière la vitre. */
    coureurs(): Pose[] {
      if (!course) return [];
      const f = t * 15;
      return [{ qui: course.qui, x: course.x, y: SOL_VILLE + Math.abs(Math.sin(f)) * 0.14, z: -6.1, taille: 1.55, lacet: Math.PI / 2 - 0.35, tangage: 0, roulis: -0.1, jA: Math.sin(f) * 1.1, jB: -Math.sin(f) * 1.1, nuque: [0, -0.5, 0], humeur: { nom: t % 3 < 1.6 ? "crie" : "effort", t: t * 1000, qui: "course" } }];
    },
    /** La bulle au nez de ceux qui dorment pour de bon. */
    bullesDeNez(): Perle[] {
      return assis().filter((p) => p.dort && p.tombe === 0 && p.qui !== "durag").map((p) => {
        const s = 0.5 + 0.5 * Math.sin(t * 1.5 + p.phase);
        const m = rendu.mesures(p.qui);
        const H = m.hanche * p.plie;
        const r = 0.05 + s * 0.15;
        // Le bout du nez, passé par le même chemin que la tête : hocher, pencher, puis le corps qui penche.
        const [nx, ny, nz] = p.nuque;
        let [x, y, z]: P3 = [-0.1 * m.tete, m.crane * 0.36, 0.47 * m.tete];
        [x, z] = [x * Math.cos(ny) + z * Math.sin(ny), -x * Math.sin(ny) + z * Math.cos(ny)];
        [y, z] = [y * Math.cos(nx) - z * Math.sin(nx), y * Math.sin(nx) + z * Math.cos(nx)];
        [x, y] = [x * Math.cos(nz) - y * Math.sin(nz), x * Math.sin(nz) + y * Math.cos(nz)];
        y += m.cou - H;
        [x, y] = [x * Math.cos(p.roulis) - y * Math.sin(p.roulis), x * Math.sin(p.roulis) + y * Math.cos(p.roulis)];
        return { x: p.p[0] + x - r * 0.75, y: p.p[1] + H + y - r * 0.45, z: p.p[2] + z + 0.16, r, forme: [1, 1], bulle: true };
      });
    },
    /** Le visage à finir, au-dessus de ma place. */
    retracer: ebauche,
    centre: CENTRE,
    /** Le chemin de la bouche, du bout de l'amorce (0) au coin (1). */
    bouche(u: number): [number, number] {
      const k = (AMORCE + borne(u) * (1 - AMORCE)) * (BOUCHE.length - 1);
      const i = Math.min(BOUCHE.length - 2, Math.floor(k));
      const [a, b] = [BOUCHE[i], BOUCHE[i + 1]];
      return [CENTRE[0] + a[0] + (b[0] - a[0]) * (k - i), CENTRE[1] + a[1] + (b[1] - a[1]) * (k - i)];
    },
    bravo: () => void bravo(),
    croise: () => !!autre,
    /** Le bus d'à côté : les mêmes gens, aux mêmes places, avec les mêmes têtes que les nôtres. */
    jumeau(): Jumeau | null {
      const a = autre;
      if (!a) return null;
      const la = presents().filter((p) => p !== controleur && p !== rat && p.place >= 0);
      const X = (i: number) => (i - mien.place) * JUMEAU.ecart;
      const poses = la.map((p, i): Pose => {
        const s = a.signe && !p.dort ? 1 : 0;
        const f = t * (p === mien ? 9 : 7.4) + i * 1.3;
        return {
          qui: p.qui, x: a.x + X(p.place), y: JUMEAU.pieds + s * Math.abs(Math.sin(f)) * 0.2 * (calme ? 0.3 : 1), z: JUMEAU.z, taille: JUMEAU.taille, teinte: [1.75, 1.45, 1.15],
          lacet: s ? Math.sin(f * 0.5) * 0.12 : 0, roulis: s * Math.sin(f) * 0.17 * (calme ? 0.3 : 1), ecrase: s * Math.sin(f * 2) * 0.05,
          nuque: p.dort || p.ou === "assis" ? p.nuque : [0, 0, s * Math.sin(f + 0.6) * 0.16],
        };
      });
      // Au fond, le Contrôleur et le Rat dorment l'un sur l'autre.
      const duo = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => i - 0.5).find((i) => libre(i - 0.5) && libre(i + 0.5));
      const c = duo ?? (mien.place < 4 ? mien.place + 5.5 : mien.place - 5.5);
      for (const [p, k] of [[controleur, -1], [rat, 1]] as const)
        if (p.ou === "absent") poses.push({ qui: p.qui, x: a.x + X(c) + k * 0.84, y: JUMEAU.pieds, z: JUMEAU.z, taille: JUMEAU.taille, teinte: [1.75, 1.45, 1.15], roulis: k * 0.1, nuque: [0.1 + Math.sin(t * 1.5) * 0.03, 0, k * 0.4], humeur: { nom: "dort", t: t * 1000, qui: `autre-${p.qui}` } });
      return { x: a.x, poses, places: poses.map((p) => p.x - a.x), essuye: a.essuye, la: mien.p[0] };
    },
    ECART,
  };
}
export type Voyage = ReturnType<typeof creerVoyage>;
