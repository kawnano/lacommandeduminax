/**
 * Le moteur d'une grande soirée : un salon de plus, sur le modèle de src/server/salons/ (codes, jeton d'appareil, présence, vues poussées).
 * Il tourne sur le serveur (serveur.ts) ou dans la page (demo.tsx), le même code dans les deux cas. Il a son propre temps, `t`, qui
 * s'arrête quand la soirée est en pause : tout ce qui est prévu attend avec lui.
 */
import { couleurLibre, teinteJoueur } from "@/lib/joueurs";
import { IDS as LUTTEURS } from "@/lib/poids-lourd/regles";
import type { NomExpression } from "@/lib/expressions";
import { EPREUVES, EQUIPES, IDS_EPREUVES, POSES, PRIME, SURPRISES, type Geste, type IdEpreuve, type IdSurprise, type ImageJet, type JoueurVue, type Phase, type Projectile, type Reglages, type Trophee, type VueCommune, type VueEcran, type VueManette, nomCourt } from "./commun";
import { creerEpreuve, type Epreuve, type Faits, type Participant } from "./epreuves";
import { creerVoix, memoireVide, type Memoire, type Moment } from "./textes";

export class ErreurSoiree extends Error {}

type Joueur = Participant & {
  jeton: string;
  couleur: number;
  connexions: number;
  horsLigneA: number | null;
  points: number;
  gain: number | null;
  place: number;
  placeAvant: number;
  equipe: 0 | 1 | null;
  pret: boolean;
  pose: NomExpression | null;
  sauts: number;
  applaudis: number;
  bilan: { epreuve: IdEpreuve; gain: number; place: number }[];
  faits: Required<Faits>;
  trophee: Trophee | null;
  /** Les tomates et les fleurs : la prochaine lancée possible, celles reçues, la dernière. */
  jetA: number;
  tomates: number;
  fleurs: number;
  recu: VueManette["recu"];
};
export type Message = VueEcran | VueManette | string;

export const MAX_SOIREE = 12;
/** Un téléphone sans connexion est absent après ce délai ; le grand écran, lui, met la soirée en pause. */
export const GRACE_MS = 4_000;
export const GRACE_ECRAN_MS = 2_500;
const PASSE_LA_MAIN_MS = 20_000;
/** Entre deux lancers d'un même téléphone. */
export const JET_MS = 350;
/** Une image du jeu en direct toutes les … ms. */
const IMAGE_MS = 30;
const VIDE: Required<Faits> = { rapide: 0, bonnes: 0, pris: 0, voix: 0, butin: 0, coince: 0, premierDehors: 0, sortis: 0, cadran: 0, menti: 0, vole: 0, planche: 0 };
const DUREE: Record<Exclude<Phase, "salon" | "jeu" | "souvenir">, number> = { tirage: 4_600, regle: 12_000, bilan: 6_800, surprise: 6_500, ceremonie: 0, photo: 13_000 };

export type Options = { code: string; hasard?: () => number; memoire?: Memoire; envoyerEcran: (m: Message) => void; envoyer: (joueur: string, m: Message) => void };

export function creerSoiree({ code, hasard = Math.random, memoire = memoireVide(), envoyerEcran, envoyer }: Options) {
  const joueurs = new Map<string, Joueur>();
  const reglages: Reglages = { nombre: 4, choix: "hasard", surprises: true, equipes: false, epreuves: [...IDS_EPREUVES] };
  const voix = creerVoix(hasard, memoire.dites);
  const { vus } = memoire;
  /** L'ordre des épreuves de la soirée d'avant. */
  let avantHier: string[] = [];
  let t = 0;
  let agenda: { t: number; f: () => void; jeu: boolean }[] = [];
  let phase: Phase = "salon";
  let hote = "";
  let compteur = 0;
  let version = 0;
  let envoyee = -1;
  let imageT = 0;
  let fin: { t: number; duree: number } | null = null;
  let pause: null | "hote" | "ecran" = null;
  let parole: { n: number; texte: string } | null = null;

  let numero = 0;
  let epreuve: IdEpreuve | null = null;
  let jeu: Epreuve | null = null;
  /** Ceux qui jouent l'épreuve : qui arrive au milieu regarde, et joue la suivante. */
  let dedans = new Set<string>();
  let jouees: IdEpreuve[] = [];
  let tirage: VueCommune["tirage"] = null;
  let imposeur: string | null = null;
  let surprise: VueCommune["surprise"] = null;
  let surprisesFaites: IdSurprise[] = [];
  let rideau = false;
  let allies: [string, string] | null = null;
  let prime: string | null = null;
  let paroleJetT = -1e9;
  let ceremonie: VueCommune["ceremonie"] = null;
  let photo: { prise: boolean } | null = null;
  /** Le numéro de l'étape : ce qui était prévu pour une étape passée ne se fait plus. */
  let etape = 0;
  let ecrans = 0;
  let ecranPerduA: number | null = null;
  let horloge = 0;

  // --- Petits outils ---
  const liste = () => [...joueurs.values()];
  const changer = () => void version++;
  const dire = (m: Moment, n?: { a?: string; b?: string; n?: number }) => {
    parole = { n: (parole?.n ?? 0) + 1, texte: voix(m, n) };
    changer();
  };
  const plusTard = (ms: number, f: () => void, dansJeu = false) => void agenda.push({ t: t + ms, f, jeu: dansJeu });
  const minuteur = (ms: number | null) => void (fin = ms === null ? null : { t: t + ms, duree: ms });
  function aller(p: Phase, ms: number | null, ensuite?: () => void) {
    phase = p;
    etape++;
    agenda = [];
    minuteur(ms);
    const cette = etape;
    if (ms !== null && ensuite) plusTard(ms, () => cette === etape && ensuite());
    changer();
  }
  const scoreEquipe = (e: 0 | 1) => {
    const l = liste().filter((j) => j.equipe === e);
    return l.length ? Math.round(l.reduce((a, j) => a + j.points, 0) / l.length) : 0;
  };
  /** Du premier au dernier. À égalité, celui qui a gagné le plus à la dernière épreuve passe devant. */
  const classement = () => liste().sort((a, b) => b.points - a.points || (b.gain ?? 0) - (a.gain ?? 0) || a.id.localeCompare(b.id, "fr", { numeric: true }));
  function classer() {
    classement().forEach((j, i) => {
      j.placeAvant = j.place;
      j.place = i + 1;
    });
  }

  // --- Entrer, sortir, revenir ---
  function ajouter(nom: string, figurine: string, jeton: string, robot: boolean): Joueur {
    if (joueurs.size >= MAX_SOIREE) throw new ErreurSoiree("La soirée est complète.");
    const id = `j${++compteur}`;
    const j: Joueur = {
      id, nom, figurine, jeton, robot, force: robot ? 0.45 + hasard() * 0.45 : 0.6, enLigne: true, couleur: couleurLibre(liste().map((x) => x.couleur), figurine), connexions: 0, horsLigneA: null,
      // Qui arrive en cours de route part avec les points du dernier : il est dans la course.
      points: phase === "salon" || !joueurs.size ? 0 : Math.min(...liste().map((x) => x.points)),
      gain: null, place: joueurs.size + 1, placeAvant: joueurs.size + 1, equipe: null, pret: false, pose: null, sauts: 0, applaudis: 0, bilan: [], faits: { ...VIDE }, trophee: null, jetA: 0, tomates: 0, fleurs: 0, recu: null,
    };
    joueurs.set(id, j);
    if (!robot && (!hote || joueurs.get(hote)?.robot)) hote = id;
    if (reglages.equipes) repartir();
    if (!robot || phase === "salon") dire("arrivee", { a: nom });
    changer();
    return j;
  }
  function rejoindre(jeton: string, nomBrut: string, figurineBrute: string): string {
    const deja = liste().find((j) => j.jeton === jeton);
    if (deja) return deja.id;
    const figurine = (LUTTEURS as readonly string[]).includes(figurineBrute) ? figurineBrute : "chat";
    let nom = nomBrut.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14) || nomCourt(figurine);
    const base = nom;
    for (let k = 2; liste().some((j) => j.nom.toLowerCase() === nom.toLowerCase()); k++) nom = `${base} ${k}`;
    return ajouter(nom, figurine, jeton, false).id;
  }
  function robots(n: number) {
    const libres = LUTTEURS.filter((f) => !liste().some((j) => j.figurine === f));
    for (let i = 0; i < n; i++) {
      const f = libres.splice(Math.floor(hasard() * libres.length), 1)[0];
      if (f) ajouter(nomCourt(f), f, `robot-${f}`, true);
    }
  }
  function retirer(id: string) {
    const j = joueurs.get(id);
    if (!j) return;
    if (dedans.has(id)) jeu?.presence?.(id, false);
    j.enLigne = false;
    if (phase === "salon" || !jeu) joueurs.delete(id);
    else j.robot = true; // en pleine épreuve, l'ordinateur finit pour lui
    if (hote === id) passerLaMain();
    changer();
  }
  function passerLaMain() {
    const n = liste().find((j) => !j.robot && j.enLigne) ?? liste().find((j) => !j.robot);
    if (n) hote = n.id;
    changer();
  }
  /** Le flux d'un téléphone s'ouvre ou se ferme ; `maintenant` : l'heure réelle, la soirée peut être en pause. */
  function connecter(id: string, oui: boolean, maintenant: number) {
    const j = joueurs.get(id);
    if (!j) return;
    j.connexions = Math.max(0, j.connexions + (oui ? 1 : -1));
    if (oui) {
      j.horsLigneA = null;
      if (!j.enLigne) {
        j.enLigne = true;
        if (dedans.has(id)) jeu?.presence?.(id, true);
        dire("revient", { a: j.nom });
      }
      envoyer(id, vueManette(j));
    } else if (!j.connexions) j.horsLigneA = maintenant;
    changer();
  }
  function ecran(oui: boolean, maintenant: number) {
    ecrans = Math.max(0, ecrans + (oui ? 1 : -1));
    if (oui) {
      ecranPerduA = null;
      if (pause === "ecran") pause = null;
      envoyerEcran(vueEcran());
    } else if (!ecrans) ecranPerduA = maintenant;
    changer();
  }
  function presence(maintenant: number) {
    if (ecranPerduA !== null && maintenant - ecranPerduA > GRACE_ECRAN_MS && !pause && phase !== "salon" && phase !== "souvenir") {
      pause = "ecran";
      changer();
    }
    for (const j of joueurs.values()) {
      if (j.horsLigneA === null) continue;
      if (j.enLigne && maintenant - j.horsLigneA > GRACE_MS) {
        j.enLigne = false;
        if (dedans.has(j.id)) jeu?.presence?.(j.id, false);
        dire("perdu", { a: j.nom });
        if (phase === "regle") verifierPrets();
      }
      if (hote === j.id && maintenant - j.horsLigneA > PASSE_LA_MAIN_MS) passerLaMain();
    }
  }

  // --- Le déroulé ---
  function repartir() {
    // On alterne dans l'ordre d'arrivée : deux équipes au même nombre, à un près.
    liste().forEach((j, i) => (j.equipe = reglages.equipes ? ((i % 2) as 0 | 1) : null));
  }
  function lancer() {
    if (liste().filter((j) => j.enLigne).length < 2) throw new ErreurSoiree("Il faut être au moins deux.");
    for (const j of joueurs.values()) Object.assign(j, { points: 0, gain: null, bilan: [], faits: { ...VIDE }, trophee: null, pose: null, applaudis: 0, pret: false, tomates: 0, fleurs: 0, recu: null });
    numero = 0;
    avantHier = memoire.ordre;
    memoire.ordre = jouees = [];
    surprisesFaites = [];
    surprise = tirage = ceremonie = null;
    photo = null;
    rideau = false;
    allies = null;
    prime = null;
    imposeur = null;
    repartir();
    classer();
    dire("depart");
    tirer();
  }
  /** Les épreuves possibles, la prochaine d'abord. Celles que la soirée d'avant n'a pas jouées passent souvent devant, et aucune ne revient au même moment. */
  function proposer(): IdEpreuve[] {
    const choix = reglages.epreuves.length ? reglages.epreuves : IDS_EPREUVES;
    let l = choix.filter((e) => !jouees.includes(e));
    if (!l.length) l = choix.filter((e) => e !== epreuve || choix.length === 1);
    return l
      .map((e) => ({ e, h: hasard() + (avantHier.includes(e) ? 0.35 : 0) + (avantHier[numero] === e ? 1 : 0) }))
      .sort((a, b) => a.h - b.h)
      .map((x) => x.e);
  }
  function tirer() {
    const l = proposer();
    const finale = numero + 1 === reglages.nombre;
    for (const j of joueurs.values()) Object.assign(j, { gain: null, pret: false });
    surprise = null;
    if (imposeur && joueurs.get(imposeur)?.enLigne && l.length > 1) {
      tirage = { propositions: l.slice(0, 3), choisie: null, votes: {}, par: imposeur };
      const qui = joueurs.get(imposeur)!;
      if (qui.robot) plusTardApres(2600, () => voterTirage(qui.id, l[0]));
      aller("tirage", 12_000, () => choisir(l[0]));
      return relancerRobots();
    }
    if (reglages.choix === "vote" && l.length > 1) {
      tirage = { propositions: l.slice(0, 3), choisie: null, votes: {}, par: null };
      dire(finale ? "finale" : "vote", { a: classement()[0].nom });
      aller("tirage", 10_000, compterVotes);
      for (const j of joueurs.values()) if (j.robot) plusTard(1200 + hasard() * 5500, () => voterTirage(j.id, l[Math.floor(hasard() * Math.min(3, l.length))]));
      return;
    }
    tirage = { propositions: l.slice(0, 5), choisie: l[0], votes: {}, par: null };
    dire(finale ? "finale" : "tirage", { a: classement()[0].nom });
    aller("tirage", DUREE.tirage, () => annoncer(l[0]));
  }
  let robotsApres: { ms: number; f: () => void }[] = [];
  const plusTardApres = (ms: number, f: () => void) => void robotsApres.push({ ms, f });
  function relancerRobots() {
    for (const r of robotsApres) plusTard(r.ms, r.f);
    robotsApres = [];
  }
  function voterTirage(id: string, e: IdEpreuve) {
    if (phase !== "tirage" || !tirage || tirage.choisie || !tirage.propositions.includes(e)) return;
    if (tirage.par) return void (tirage.par === id && choisir(e));
    tirage.votes[id] = e;
    changer();
    if (liste().every((j) => !j.enLigne || tirage!.votes[j.id])) compterVotes();
  }
  function compterVotes() {
    if (!tirage || tirage.choisie) return;
    const voixDe = (e: IdEpreuve) => Object.values(tirage!.votes).filter((v) => v === e).length;
    choisir([...tirage.propositions].sort((a, b) => voixDe(b) - voixDe(a))[0]);
  }
  function choisir(e: IdEpreuve) {
    if (!tirage || tirage.choisie) return;
    tirage.choisie = e;
    imposeur = null;
    aller("tirage", 2200, () => annoncer(e));
    minuteur(null);
  }
  function annoncer(e: IdEpreuve) {
    epreuve = e;
    jouees.push(e);
    numero++;
    tirage = null;
    dire(e);
    aller("regle", DUREE.regle, commencer);
    for (const j of joueurs.values()) if (j.robot) plusTard(1500 + hasard() * 3500, () => preter(j));
  }
  function preter(j: Joueur) {
    if (phase !== "regle" || j.pret) return;
    j.pret = true;
    changer();
    verifierPrets();
  }
  function verifierPrets() {
    if (phase === "regle" && liste().every((j) => j.pret || !j.enLigne)) {
      const cette = etape;
      plusTard(700, () => cette === etape && commencer());
    }
  }
  function commencer() {
    aller("jeu", null);
    const cette = etape;
    dedans = new Set(joueurs.keys());
    jeu = creerEpreuve[epreuve!]({
      joueurs: liste(),
      hasard,
      vus,
      t: () => t,
      heure: () => horloge,
      dans: (ms, f) => plusTard(ms, () => cette === etape && f(), true),
      minuteur,
      changer,
      dire,
      noter: (id, f) => {
        const j = joueurs.get(id);
        if (j) for (const [k, v] of Object.entries(f) as [keyof Faits, number][]) j.faits[k] += v;
      },
    });
  }
  function compter(gains: Map<string, number>) {
    const finale = numero === reglages.nombre;
    if (allies) {
      const mieux = Math.max(...allies.map((id) => gains.get(id) ?? 0));
      for (const id of allies) if (gains.has(id)) gains.set(id, mieux);
      allies = null;
    }
    if (prime) {
      const barre = gains.get(prime) ?? 0;
      for (const [id, g] of gains) if (id !== prime && g > barre) gains.set(id, g + PRIME);
      prime = null;
    }
    const avant = classement()[0];
    const ordre = [...gains].sort((a, b) => b[1] - a[1]);
    for (const j of joueurs.values()) {
      const g = gains.get(j.id);
      j.gain = g === undefined ? null : g * (finale ? 2 : 1);
      j.points += j.gain ?? 0;
      if (g !== undefined) j.bilan.push({ epreuve: epreuve!, gain: j.gain!, place: 1 + ordre.findIndex(([, x]) => x === g) });
    }
    for (const j of liste()) if (j.robot && !j.enLigne) joueurs.delete(j.id); // retiré pendant l'épreuve
    classer();
    const [un, deux] = classement();
    const monte = liste().sort((a, b) => b.placeAvant - b.place - (a.placeAvant - a.place))[0];
    const gagnants = liste().filter((j) => j.bilan.length > 1 && j.bilan.slice(-2).every((b) => b.place === 1));
    jeu = null;
    if (numero > 1 && !rideau) {
      if (gagnants.length) dire("serie", { a: gagnants[0].nom });
      else if (un !== avant) dire("leader", { a: un.nom, b: avant.nom });
      else if (monte.placeAvant - monte.place >= 3) dire("remonte", { a: monte.nom, n: monte.placeAvant - monte.place });
      else if (deux && un.points - deux.points < 25) dire("serre", { a: un.nom, b: deux.nom, n: un.points - deux.points });
      else dire("dernier", { a: classement().at(-1)!.nom });
    } else if (!rideau) dire("leader", { a: un.nom, b: deux?.nom ?? "" });
    aller("bilan", rideau && !finale ? 3500 : DUREE.bilan, suite);
    foule();
  }
  function suite() {
    if (numero >= reglages.nombre) return cloturer();
    // Un coup de théâtre une épreuve sur deux, et toujours avant la finale.
    const avantFinale = numero === reglages.nombre - 1;
    if (reglages.surprises && joueurs.size > 2 && (avantFinale || numero % 2 === 0)) return surprendre(avantFinale);
    tirer();
  }
  /** Deux joueurs qui peuvent échanger leurs points sans que ça décide de tout : jamais le premier, un écart qui se voit. Le moins bien placé d'abord. */
  function paire(): [Joueur, Joueur] | null {
    const l = classement().slice(1);
    const paires = l.flatMap((x, i) => l.slice(i + 1).filter((y) => x.points - y.points >= 15 && x.points - y.points <= 90).map((y): [Joueur, Joueur] => [y, x]));
    return paires[Math.floor(hasard() * paires.length)] ?? null;
  }
  // --- Les tomates et les fleurs : ce que font les téléphones pendant que la télé parle ---
  const peutJeter = () => !pause && ["salon", "tirage", "regle", "bilan", "surprise"].includes(phase);
  function jeter(j: Joueur, vers: string, quoi: Projectile) {
    const cible = joueurs.get(vers);
    if (!peutJeter() || horloge < j.jetA || vers === j.id || (vers !== "ia" && !cible) || (quoi !== "tomate" && quoi !== "fleur")) return;
    j.jetA = horloge + JET_MS;
    envoyerEcran(JSON.stringify({ k: "j", de: j.id, vers, quoi } satisfies ImageJet));
    const parle = (m: Moment, n: { a?: string; n?: number }) => {
      if (horloge - paroleJetT < 7000) return;
      paroleJetT = horloge;
      dire(m, n);
    };
    if (!cible) return parle(quoi === "tomate" ? "moi" : "moiFleur", {});
    cible[quoi === "tomate" ? "tomates" : "fleurs"]++;
    cible.recu = { n: (cible.recu?.n ?? 0) + 1, quoi, de: j.id };
    if (quoi === "tomate" && cible.tomates % 6 === 0) parle("tomates", { a: cible.nom, n: cible.tomates });
    // Sa propre vue part tout de suite, sans déranger les autres téléphones.
    if (!cible.robot) envoyer(cible.id, vueManette(cible));
  }
  /** Les joueurs fictifs s'y mettent aussi : une tomate au premier, une fleur au dernier. */
  function foule() {
    const l = classement();
    for (const j of joueurs.values()) {
      if (!j.robot || hasard() < 0.6) continue;
      const fleur = hasard() < 0.3;
      const cible = fleur ? l.at(-1)! : hasard() < 0.6 ? l[0] : l[Math.floor(hasard() * l.length)];
      plusTard(2400 + hasard() * 3200, () => jeter(j, cible.id, fleur ? "fleur" : "tomate"));
    }
  }
  function surprendre(avantFinale: boolean, voulue?: IdSurprise) {
    const l = classement();
    const [premier, dernier] = [l[0], l.at(-1)!];
    const possibles = (Object.keys(SURPRISES) as IdSurprise[]).filter((s) => !surprisesFaites.includes(s) && (s !== "rideau" || avantFinale) && (s !== "impots" || premier.points - dernier.points > 60) && (s !== "choix" || proposer().length > 1) && (s !== "echange" || paire()));
    // Celles de la soirée d'avant ne reviennent que s'il n'y a plus rien d'autre.
    const fraiches = possibles.filter((s) => !memoire.surprises.slice(-surprisesFaites.length - 2).includes(s));
    const l2 = fraiches.length ? fraiches : possibles;
    const id = voulue ?? l2[Math.floor(hasard() * l2.length)];
    if (!id) return tirer();
    surprisesFaites.push(id);
    memoire.surprises = [...memoire.surprises, id].slice(-6);
    let montant = 0;
    if (id === "impots") {
      montant = Math.min(40, Math.round((premier.points - dernier.points) * 0.2));
      premier.points -= montant;
      dernier.points += montant;
      premier.gain = -montant;
      dernier.gain = montant;
      classer();
    }
    const echangeurs = id === "echange" ? (paire() ?? [premier, dernier]) : null;
    if (echangeurs) {
      const [x, y] = echangeurs;
      [x.points, y.points] = [y.points, x.points];
      montant = x.points - y.points;
      x.gain = montant;
      y.gain = -montant;
      classer();
    }
    if (id === "prime") prime = premier.id;
    if (id === "choix") imposeur = dernier.id;
    if (id === "rideau") rideau = true;
    if (id === "alliance") allies = [premier.id, dernier.id];
    surprise = { id, de: id === "rideau" ? null : echangeurs ? echangeurs[0].id : id === "choix" ? dernier.id : premier.id, vers: echangeurs ? echangeurs[1].id : id === "impots" || id === "alliance" ? dernier.id : null, montant: echangeurs ? 0 : montant };
    dire(id, { a: echangeurs ? echangeurs[0].nom : id === "choix" ? dernier.nom : premier.nom, b: echangeurs ? echangeurs[1].nom : dernier.nom });
    aller("surprise", DUREE.surprise, tirer);
  }

  // --- La cérémonie, la photo, le souvenir ---
  function trophees() {
    const l = liste();
    const meilleur = (f: (j: Joueur) => number) => l.filter((j) => f(j) > 0).sort((a, b) => f(b) - f(a))[0];
    const s = (n: number) => (n > 1 ? "s" : "");
    const idees: [Joueur | undefined, string, string, (j: Joueur) => string][] = [
      [meilleur((j) => (j.faits.coince > 1 ? j.faits.coince : 0)), "vol", "La main dans le coffre", (j) => `${j.faits.coince} alarmes, zéro regret`],
      [meilleur((j) => (j.faits.menti > 1 ? j.faits.menti : 0)), "menteur", "Parole d'honneur", (j) => `${j.faits.menti} promesses, ${j.faits.menti} mensonges`],
      [meilleur((j) => j.faits.pris), "pris", "Flagrant délit", (j) => `Vu ${j.faits.pris} fois par le contrôleur`],
      [meilleur((j) => (j.tomates > 4 ? j.tomates : 0)), "tomate", "La salade composée", (j) => `${j.tomates} tomates en pleine figure`],
      [meilleur((j) => j.faits.premierDehors), "sol", "Le premier par terre", () => "Le ring était pourtant très grand"],
      [meilleur((j) => j.faits.sortis), "videur", "Le videur", (j) => `${j.faits.sortis} sortie${s(j.faits.sortis)} forcée${s(j.faits.sortis)}`],
      [meilleur((j) => (j.faits.bonnes > 1 ? 1e6 - j.faits.rapide / j.faits.bonnes : 0)), "vite", "Le doigt le plus rapide", (j) => `${(j.faits.rapide / j.faits.bonnes / 1000).toFixed(1).replace(".", ",")} s par bonne réponse`],
      [meilleur((j) => j.faits.voix), "cible", "Celui dont on parle", (j) => `${j.faits.voix} votes contre lui`],
      [meilleur((j) => (j.faits.cadran >= 70 ? j.faits.cadran : 0)), "pensees", "Lit dans les pensées", (j) => `${j.faits.cadran} points au cadran`],
      [meilleur((j) => (j.faits.butin >= 45 ? j.faits.butin : 0)), "sang", "Sang-froid", (j) => `${j.faits.butin} points sortis du coffre`],
      [meilleur((j) => j.faits.planche), "planche", "À la mer", () => "La planche, sans discuter"],
      [meilleur((j) => (j.fleurs > 2 ? j.fleurs : 0)), "fleur", "Le chouchou", (j) => `${j.fleurs} fleurs reçues`],
    ];
    const pris = new Set<string>();
    const r: (Trophee & { joueur: string })[] = [];
    for (const [j, id, nom, detail] of idees) {
      if (!j || pris.has(j.id) || r.length === 3) continue;
      pris.add(j.id);
      j.trophee = { id, nom, detail: detail(j) };
      r.push({ ...j.trophee, joueur: j.id });
    }
    return r;
  }
  function cloturer() {
    rideau = false;
    classer();
    const podium = classement().map((j) => j.id);
    const lots = trophees();
    dire("ceremonie");
    const montrer = (pas: NonNullable<VueCommune["ceremonie"]>["pas"], trophee: (Trophee & { joueur: string }) | null, ms: number, apres: () => void) => {
      ceremonie = { pas, trophee, podium };
      aller("ceremonie", ms, apres);
      minuteur(null);
    };
    const premier = () => {
      montrer("premier", null, 9000, photographier);
      dire("premier", { a: joueurs.get(podium[0])?.nom ?? "" });
    };
    const deuxieme = () => montrer("deuxieme", null, 3000, premier);
    const marche3 = () => (podium.length > 2 ? montrer("troisieme", null, 3000, deuxieme) : deuxieme());
    const suivant = (i: number) => (i < lots.length ? montrer("trophee", lots[i], 4200, () => suivant(i + 1)) : marche3());
    suivant(0);
  }
  function photographier() {
    photo = { prise: false };
    for (const j of joueurs.values()) j.pose = j.robot ? null : (j.pose ?? null);
    dire("photo");
    aller("photo", DUREE.photo, () => {
      photo = { prise: true };
      for (const j of joueurs.values()) j.pose ??= POSES[Math.floor(hasard() * POSES.length)].id;
      dire("souvenir");
      aller("photo", 3200, () => aller("souvenir", null));
      minuteur(null);
    });
    for (const j of joueurs.values()) if (j.robot) plusTard(1500 + hasard() * 8000, () => ((j.pose = POSES[Math.floor(hasard() * POSES.length)].id), changer()));
  }

  // --- Les gestes ---
  function geste(id: string, g: Geste) {
    const j = joueurs.get(id);
    if (!j) throw new ErreurSoiree("Rejoins la soirée d'abord.");
    const estHote = id === hote;
    switch (g.type) {
      case "sauter":
        j.sauts++;
        return changer();
      case "jeter":
        return jeter(j, String(g.id), g.quoi);
      case "quitter":
        return retirer(id);
      case "applaudir":
        j.applaudis++;
        return changer();
      case "pret":
        return preter(j);
      case "proposer":
        return voterTirage(id, g.epreuve);
      case "poser":
        if (phase === "photo" && !photo?.prise && POSES.some((p) => p.id === g.pose)) {
          j.pose = g.pose;
          changer();
        }
        return;
      case "regler": {
        if (!estHote || phase !== "salon") return;
        const r = g.reglages;
        if (r.nombre && [3, 4, 6].includes(r.nombre)) reglages.nombre = r.nombre;
        if (r.choix === "hasard" || r.choix === "vote") reglages.choix = r.choix;
        if (typeof r.surprises === "boolean") reglages.surprises = r.surprises;
        if (typeof r.equipes === "boolean") {
          reglages.equipes = r.equipes;
          repartir();
        }
        if (Array.isArray(r.epreuves)) {
          const l = IDS_EPREUVES.filter((e) => r.epreuves!.includes(e));
          if (l.length) reglages.epreuves = l;
        }
        return changer();
      }
      case "lancer":
        if (estHote && phase === "salon") lancer();
        return;
      case "rejouer":
        if (!estHote || phase !== "souvenir") return;
        for (const x of joueurs.values()) Object.assign(x, { points: 0, gain: null, place: 1, trophee: null, bilan: [] });
        ceremonie = null;
        photo = null;
        epreuve = null;
        numero = 0;
        dire("accueil");
        return aller("salon", null);
      case "passer":
        if (estHote) passer();
        return;
      case "pause":
        if (estHote && phase !== "salon") {
          pause = g.oui ? "hote" : null;
          changer();
        }
        return;
      case "retirer":
        if (estHote && g.id !== id) retirer(g.id);
        return;
      case "rejoindre":
        return;
      default:
        if (phase === "jeu" && !pause && jeu && dedans.has(id)) {
          jeu.geste(id, g);
          if (g.type !== "aiguille" || g.valide) if (g.type !== "entree" && g.type !== "avancer") changer();
        }
    }
  }
  /** L'hôte passe à la suite : l'étape finit tout de suite. En pleine épreuve, elle s'arrête sans points de plus. */
  function passer() {
    if (phase === "jeu" && jeu) {
      const g = jeu.gains() ?? new Map(liste().map((j) => [j.id, 0]));
      return compter(g);
    }
    if (phase === "regle") return commencer();
    const prochain = agenda.filter((a) => !a.jeu).sort((a, b) => b.t - a.t)[0];
    if (prochain) {
      agenda = [];
      prochain.f();
    }
  }

  // --- Les vues ---
  function commune(): VueCommune {
    const cache = rideau && phase !== "ceremonie" && phase !== "photo" && phase !== "souvenir";
    return {
      code,
      phase,
      joueurs: liste().map(
        (j): JoueurVue => ({ id: j.id, nom: j.nom, figurine: j.figurine, couleur: teinteJoueur(j.couleur), enLigne: j.enLigne, robot: j.robot, hote: j.id === hote, points: cache ? null : j.points, gain: cache ? null : j.gain, place: cache ? 0 : j.place, equipe: j.equipe, pret: j.pret, pose: j.pose, sauts: j.sauts }),
      ),
      equipes: reglages.equipes ? EQUIPES.map((e, i) => ({ ...e, points: cache ? null : scoreEquipe(i as 0 | 1) })) : null,
      reglages,
      epreuve,
      numero,
      total: reglages.nombre,
      finale: numero + (phase === "tirage" ? 1 : 0) === reglages.nombre,
      jeu: jeu?.vue() ?? null,
      tirage,
      surprise,
      ceremonie,
      photo,
      parole,
      pause,
      reste: fin ? Math.max(0, fin.t - t) : null,
      duree: fin?.duree ?? null,
    };
  }
  const vueEcran = (): VueEcran => ({ k: "ecran", ...commune() });
  const vueManette = (j: Joueur, c = commune()): VueManette => ({ k: "manette", ...c, moi: j.id, prive: dedans.has(j.id) ? (jeu?.prive(j.id) ?? null) : null, bilan: j.bilan, trophee: phase === "souvenir" ? j.trophee : null, applaudis: j.applaudis, recu: j.recu });
  function pousser() {
    if (envoyee === version) return;
    envoyee = version;
    const c = commune();
    envoyerEcran({ k: "ecran", ...c });
    for (const j of joueurs.values()) if (!j.robot) envoyer(j.id, vueManette(j, c));
  }

  /** Pour la démonstration : aller droit à un moment, avec des points déjà gagnés pour que le classement raconte quelque chose. */
  function sauterA(quoi: IdEpreuve | IdSurprise | "ceremonie" | "photo") {
    if (joueurs.size < 2) return;
    if (jeu) jeu = null;
    dedans.clear();
    pause = null;
    surprise = tirage = ceremonie = null;
    photo = null;
    rideau = false;
    allies = null;
    prime = null;
    imposeur = null;
    for (const j of joueurs.values()) {
      if (!j.points) j.points = 60 + Math.round(hasard() * 150);
      if (!j.bilan.length) j.bilan.push({ epreuve: "quiz", gain: j.points, place: 1 });
      Object.assign(j, { gain: null, pret: false, pose: null });
    }
    if (!numero) numero = 1;
    classer();
    if (quoi in EPREUVES) {
      if (numero >= reglages.nombre) numero = reglages.nombre - 1;
      return annoncer(quoi as IdEpreuve);
    }
    if (quoi === "ceremonie") {
      for (const j of joueurs.values()) if (!j.faits.bonnes && !j.faits.pris) Object.assign(j.faits, { pris: Math.floor(hasard() * 4), bonnes: 2 + Math.floor(hasard() * 3), rapide: 5000 + hasard() * 9000, coince: Math.floor(hasard() * 3) });
      numero = reglages.nombre;
      return cloturer();
    }
    if (quoi === "photo") {
      numero = reglages.nombre;
      return photographier();
    }
    surprendre(quoi === "rideau", quoi as IdSurprise);
  }

  /** Le temps passe. À appeler souvent (toutes les 16 à 50 ms) avec l'heure réelle. */
  function battre(maintenant: number) {
    const dt = horloge ? Math.min(120, maintenant - horloge) : 0;
    horloge = maintenant;
    presence(maintenant);
    if (!pause && dt > 0) {
      t += dt;
      for (let tours = 0; tours < 50; tours++) {
        const i = agenda.findIndex((a) => a.t <= t);
        if (i < 0) break;
        const [a] = agenda.splice(i, 1);
        a.f();
      }
      if (phase === "jeu" && jeu) {
        jeu.tic?.(dt);
        const g = jeu?.gains();
        if (g) compter(new Map(g));
        else if (jeu?.image && maintenant - imageT >= IMAGE_MS) {
          imageT = maintenant;
          const i = jeu.image();
          if (i) envoyerEcran(i);
        }
      }
    }
    pousser();
  }
  dire("accueil");
  return {
    code, rejoindre, robots, connecter, ecran, geste, battre, retirer, vueEcran, sauterA,
    vueDe: (id: string) => (joueurs.has(id) ? vueManette(joueurs.get(id)!) : null),
    joueurDuJeton: (jeton: string) => liste().find((j) => j.jeton === jeton)?.id ?? null,
    get phase() { return phase; },
    get hote() { return hote; },
    get temps() { return t; },
    get humains() { return liste().filter((j) => !j.robot && j.enLigne).length; },
    memoire,
    _joueurs: joueurs,
  };
}
export type Soiree = ReturnType<typeof creerSoiree>;
