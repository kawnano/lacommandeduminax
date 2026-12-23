/** Le tournage : joue un montage dans le studio, du générique au générique. Il prévient la page de ce qu'il faut écrire à l'écran. */
import { borne } from "../commun/kit";
import { dureeVoix, parler } from "../commun/son";
import { rolesDe, suiteDe, type Case, type Episode, type Public } from "./episode";
import { placer } from "./comediens";
import { destinataire, entrees, monter, type Evenement, type Montage } from "./monteur";
import * as son from "./sons";
import type { Studio } from "./studio";

export type Affichage = {
  replique: (c: Case | null) => void;
  titre: (texte: string | null) => void;
  suite: (texte: string | null) => void;
  role: (qui: string | null, role?: string) => void;
  /** Le public, écrit : pour qui regarde sans le son. */
  salle: (p: Public | null) => void;
  fini: () => void;
};
/** Le temps de dire une réplique, et de la lire. */
export const dureeDe = (c: Case) => Math.max(dureeVoix(c.qui, c.texte) + 0.4, 0.85 + c.texte.length * 0.046);
const INTRO = 32 * son.PAS_MUSIQUE + 0.55;
const GEL = 3.4;
const CLAP = 1.2;

export function creerTournage(studio: Studio, ecran: Affichage) {
  let e: Episode | null = null;
  let M: Montage | null = null;
  let phase: "rien" | "clap" | "intro" | "episode" | "gel" | "generique" | "fin" | "repetition" = "rien";
  let t = 0;
  let n = 0; // le prochain événement
  let p = 0; // le prochain plan
  let roles: [string, string][] = [];
  let virgules = 0;
  let pas = 0;
  let cacher = -1;
  const S = studio.S;
  const { comediens } = studio;

  const passer = (quoi: typeof phase) => {
    phase = quoi;
    t = 0;
  };
  function vider() {
    ecran.replique(null);
    ecran.titre(null);
    ecran.suite(null);
    ecran.role(null);
    ecran.salle(null);
    cacher = -1;
    Object.assign(S, { gel: false, allume: false, panneauBut: 0, applaudit: 0, rit: 0, clap: -1, porteBut: 0 });
  }
  /** `clap` : on tourne l'épisode de quelqu'un, ça se fête. */
  function jouer(episode: Episode, clap: boolean) {
    e = { ...episode, cases: episode.cases.filter((c) => c.texte.trim()) };
    vider();
    const { presents, entrent } = entrees(e.cases);
    const places = placer(e.decor, presents, entrent);
    M = monter(e, dureeDe, (q) => places.get(q)?.x ?? 0, studio.debout());
    roles = rolesDe(e, M.entrent, M.partis);
    studio.regler(e.decor, presents, entrent, presents);
    n = p = 0;
    if (clap) {
      studio.lettresA(false);
      studio.ecrireClap(e.titre || "Sans titre");
      studio.filmer({ type: "ensemble" }, 3);
      S.clap = 0;
      passer("clap");
    } else introduire();
  }
  function introduire() {
    passer("intro");
    studio.filmer({ type: "large", pousse: 0.1 }, INTRO + 0.5);
    studio.lettresA(true);
    S.panneauBut = 0;
    son.musique(2);
  }

  const agir = (x: Evenement) => {
    const cases = e!.cases;
    if (x.quoi === "ouvre") {
      S.porteBut = 1;
      son.ouvrirPorte(e!.decor === "kebab");
      ecran.replique(null);
      for (const c of comediens.presents()) c.regarde = "porte";
    } else if (x.quoi === "entre") {
      // Il arrive juste avant sa réplique ; ovationné, il en profite sur le seuil
      const parle = M!.evenements.find((y) => y.quoi === "parle" && y.t > x.t && y.qui === x.qui);
      const d = (parle ? parle.t - x.t : 2.2) - 0.05;
      comediens.entrer(x.qui, d, Math.max(0, d - 1.95));
      if (cases.some((c) => c.qui === x.qui)) comediens.de(x.qui)!.humeur = d > 2.4 ? "fier" : "sourire";
    } else if (x.quoi === "parle") {
      const c = cases[x.i];
      if (S.porteBut) son.fermerPorte();
      S.porteBut = 0;
      comediens.jouer(x.qui, c.jeu);
      for (const q of comediens.presents()) {
        q.parle = q.qui === x.qui;
        q.regarde = q.qui === x.qui ? x.vers : x.qui;
        if (q.qui !== x.qui && x.i > 0 && q.humeur !== "blase") q.humeur = "neutre";
      }
      parler(x.qui, c.texte, c.jeu === "colere" || c.jeu === "choque" ? 1.25 : 1);
      ecran.replique(c);
      cacher = -1;
    } else if (x.quoi === "tait") {
      for (const q of comediens.presents()) q.parle = false;
      cacher = 1.15;
    } else if (x.quoi === "public") reagir(x.public, x.fort, x.d);
    else if (x.quoi === "reagit") {
      comediens.encaisser(x.a, x.jeu);
      if (x.tous) comediens.presents().forEach((q, i) => q.qui !== x.a && !q.parle && q.humeur !== "blase" && (q.humeur = i % 2 ? "sourire" : "content"));
    } else if (x.quoi === "sort") {
      comediens.sortir(x.qui, 1.5);
      S.porteBut = 1;
      son.ouvrirPorte(e!.decor === "kebab");
      for (const c of comediens.presents()) if (c.qui !== x.qui) c.regarde = "porte";
    } else {
      S.porteBut = 0;
      S.porte *= 0.4;
      son.claquerPorte();
      studio.claquer();
      for (const c of comediens.presents()) c.saut = 1;
    }
  };
  function reagir(quoi: Public, fort: boolean, d: number) {
    son.public_(quoi, fort);
    ecran.salle(quoi);
    if (quoi === "rires") S.rit = d;
    if (quoi === "applaudissements") Object.assign(S, { applaudit: d, allume: true, panneauBut: 1, panneau: 1 });
    // Dans le silence, plus personne ne bouge la tête
    if (quoi === "silence") for (const q of comediens.presents()) if (q.humeur === "neutre") q.humeur = "blase";
  }

  function avancer(dt: number) {
    t += dt;
    if (cacher > 0 && (cacher -= dt) <= 0) ecran.replique(null);
    if (phase === "rien" || phase === "fin") return;
    if (S.allume && S.applaudit <= 0.05) {
      S.allume = false;
      S.panneauBut = 0;
    }
    if (S.rit <= 0 && S.applaudit <= 0 && phase !== "gel" && t > 1) ecran.salle(null);
    if (comediens.tous().some((c) => c.marche && c.la) && (pas += dt) > 0.27) {
      pas = 0;
      son.pas();
    }
    if (phase === "clap") {
      if (t - dt < 0.63 && t >= 0.63) son.claquerClap();
      if (t > CLAP) {
        S.clap = -1;
        introduire();
      }
    } else if (phase === "intro") {
      if (t - dt < 1.9 && t >= 1.9) ecran.titre(e!.titre || "Sans titre");
      if (t > INTRO) {
        ecran.titre(null);
        studio.lettresA(false);
        passer("episode");
        avancerEpisode();
      }
    } else if (phase === "episode") avancerEpisode();
    else if (phase === "gel") {
      if (t > GEL) {
        S.gel = false;
        ecran.suite(null);
        ecran.role(null);
        generique();
      }
    } else if (phase === "generique") {
      const d = portrait();
      const i = Math.floor(t / d);
      if (i !== n) {
        n = i;
        presenter(i);
      }
    } else if (phase === "repetition") {
      const duree = repete ? dureeDe(repete) : 0;
      if (repete && t - dt < duree - 0.3 && t >= duree - 0.3) {
        for (const q of comediens.presents()) q.parle = false;
        if (repete.public) reagir(repete.public, false, 1.6);
        repete = null;
      }
    }
  }
  function avancerEpisode() {
    while (p < M!.plans.length && M!.plans[p].t <= t + 1e-6) {
      const q = M!.plans[p++];
      // Une basse claquée quand on change de scène : une entrée, une sortie
      if (q.type === "porte" && p > 1) son.virgule(virgules++);
      studio.filmer(q, q.d);
    }
    while (n < M!.evenements.length && M!.evenements[n].t <= t + 1e-6) agir(M!.evenements[n++]);
    if (t >= M!.duree) {
      ecran.replique(null);
      ecran.salle(null);
      S.gel = true;
      son.photo();
      ecran.suite(suiteDe(e!));
      passer("gel");
    }
  }

  const portrait = () => borne(6.4 / roles.length, 1.1, 1.7);
  function generique() {
    passer("generique");
    n = 0;
    son.musique(Math.ceil((portrait() * roles.length) / (16 * son.PAS_MUSIQUE)) + 1);
    const partis = new Set(M!.partis);
    for (const c of comediens.tous()) {
      if (partis.has(c.qui)) Object.assign(c, { la: true, marche: null, x: c.place.x, z: c.place.z, assis: c.place.assis ? 1 : 0, y: c.place.assis ? studio.assise() : 0 });
      Object.assign(c, { parle: false, regarde: "public", danse: true, humeur: "sourire" });
    }
    S.porteBut = 0;
    presenter(0);
  }
  const POSES = ["clin", "fier", "rire", "bisou", "malicieux", "victoire"] as const;
  function presenter(i: number) {
    const r = roles[i];
    if (!r) return finir();
    const c = comediens.de(r[0]);
    if (c) Object.assign(c, { humeur: POSES[i % POSES.length], saut: 1 });
    studio.filmer({ type: "serre", qui: r[0], cote: i % 2 ? 0.5 : -0.5, pousse: 0.08 }, portrait());
    ecran.role(r[0], r[1]);
  }
  function finir() {
    vider();
    passer("fin");
    son.couperMusique(0.5);
    for (const c of comediens.tous()) Object.assign(c, { la: true, marche: null, x: c.place.x, z: c.place.z, assis: c.place.assis ? 1 : 0, y: c.place.assis ? studio.assise() : 0, parle: false, danse: true, regarde: "public", humeur: "sourire" });
    if (!S.lettres) studio.lettresA(true);
    studio.filmer({ type: "large" }, 1);
    ecran.fini();
  }

  let repete: Case | null = null;
  return {
    jouer,
    avancer,
    finir,
    phase: () => phase,
    /** Combien de temps dure le montage, sans les génériques. */
    duree: () => M?.duree ?? 0,
    arreter() {
      vider();
      passer("rien");
      repete = null;
      son.couperMusique();
    },
    /** À la table du scénariste : la case `i`, tout de suite, telle qu'elle est écrite. `coupe` : on change de plan. */
    repeter(ep: Episode, i: number, coupe: boolean) {
      const c = ep.cases[i];
      const { presents, entrent } = entrees(ep.cases);
      const la = [...presents, ...entrent.filter((q) => ep.cases.findIndex((x) => x.qui === q) <= i)];
      if (coupe) {
        vider();
        studio.regler(ep.decor, presents, entrent, la);
        const autre = destinataire(ep.cases, i, la);
        const x = (q: string) => comediens.de(q)?.x ?? 0;
        studio.filmer({ type: "poitrine", qui: c.qui, cote: autre ? Math.sign(x(autre) - x(c.qui)) : 0 }, 4);
      }
      passer("repetition");
      comediens.jouer(c.qui, c.jeu);
      const vers = destinataire(ep.cases, i, la);
      for (const q of comediens.presents()) Object.assign(q, { parle: q.qui === c.qui && !!c.texte.trim(), regarde: q.qui === c.qui ? vers : c.qui });
      if (c.texte.trim()) parler(c.qui, c.texte);
      repete = c;
    },
  };
}
