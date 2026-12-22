/**
 * Moteur de la simulation : il fait tout ce que fera le vrai serveur, en mémoire.
 * Les lectures et actions de `src/server/lecture/` et `src/server/actions/` l'appellent
 * tant que la base n'est pas branchée (tâches B2 à B4). Les règles de calcul, elles,
 * sont les vraies (`src/server/regles/`).
 *
 * L'état est gardé sur `globalThis` pour être partagé entre les pages et les actions
 * du serveur de développement. Il repart de zéro au redémarrage.
 */
import { estFigurine, figurineDuCompte } from "@/lib/figurines";
import type {
  AnnonceEditionDTO,
  CalendrierDTO,
  CandidatDTO,
  CompteAdminDTO,
  CandidatEntree,
  EditionDTO,
  EditionResumeDTO,
  Id,
  MembreDTO,
  MoiDTO,
  OeuvreDTO,
  PalmaresDTO,
  ParticipationDTO,
  Phase,
  PropositionsCategorieDTO,
  PropositionsDTO,
  RechercheCatalogueDTO,
  QuestionDTO,
  RecapDTO,
  RecapResumeDTO,
  Resultat,
  ResultatQuestionDTO,
  SourceQuestion,
  TypeOeuvre,
  Valeur,
  ValeurEntree,
} from "@/lib/types";
import { PHASES } from "@/lib/types";
import { calculerClassement } from "@/server/regles/classement";
import { calculerNommes, compterPropositions, NB_NOMMES } from "@/server/regles/nommes";
import { peutPasserA, peutRevenirA, phaseAtteinte } from "@/server/regles/phases";
import { calculerRecap } from "@/server/regles/recap";
import { echec, ok } from "@/server/resultat";
import { ficheSimulee } from "@/server/fichiers/registre";
import { mediaRef } from "@/server/fichiers/references";
import { afficheSimulee } from "./affiches";
import {
  COMPTES,
  MOMENTS,
  MOTS,
  PREDICTIONS,
  PREDICTIONS_2025,
  QUESTIONS_2026,
  RESULTATS_2025,
  SUCCES,
  type CompteSimule,
  type DefinitionQuestion,
} from "./donnees";

export const ID_EDITION = "e-2026";
export const ID_ARCHIVE = "e-2025";

type ParCompte<T> = Map<Id, Map<Id, T>>;
type Etat = {
  phase: Phase;
  calendrier: CalendrierDTO;
  compteCourant: Id | null;
  comptes: CompteSimule[];
  propositions: ParCompte<string[]>;
  votes: ParCompte<string[]>;
  reponses: ParCompte<Valeur>;
  oeuvresLibres: Map<string, OeuvreDTO>;
};

// --- Catalogue simulé --------------------------------------------------------

const normaliser = (texte: string) =>
  texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function creerOeuvre(type: TypeOeuvre, titre: string, sousTitre: string | null, annee: string | null): OeuvreDTO {
  return {
    cle: type === "libre" ? `libre:${normaliser(titre)}` : `simu:${type}:${normaliser(titre + " " + (sousTitre ?? ""))}`,
    type,
    titre,
    sousTitre,
    annee,
    affiche: afficheSimulee(titre, type),
    aUnExtrait: type === "son" || type === "album" || type === "artiste",
    url: null,
  };
}

const CATALOGUE = new Map<string, OeuvreDTO>();
const SUCCES_PAR_CODE = new Map<string, OeuvreDTO[]>();
for (const [code, { type, oeuvres }] of Object.entries(SUCCES)) {
  const liste = oeuvres.map(([titre, sousTitre, annee]) => creerOeuvre(type, titre, sousTitre, annee));
  liste.forEach((oeuvre) => CATALOGUE.set(oeuvre.cle, oeuvre));
  SUCCES_PAR_CODE.set(code, liste);
}
// Faux résultats YouTube, pour « Culture & internet » (questions à texte libre).
for (const [type, titre, sousTitre, annee] of [
  ["chaine", "Squeezie", null, null],
  ["chaine", "Inoxtag", null, null],
  ["chaine", "Amixem", null, null],
  ["video", "Kaizen", "Inoxtag", "2024"],
  ["video", "Skyrim Skeleton", "Meme", "2026"],
  ["video", "Le Grand Tournoi de squeezie", "Squeezie", "2026"],
] as const) {
  const o = creerOeuvre(type, titre, sousTitre, annee);
  CATALOGUE.set(o.cle, o);
}

// --- Questions -----------------------------------------------------------------

const idQuestion = (code: string) => `q-${code}`;

const QUESTIONS: QuestionDTO[] = QUESTIONS_2026.map((d: DefinitionQuestion) => ({
  id: idQuestion(d.code),
  code: d.code,
  theme: d.theme,
  titre: d.titre,
  aide: d.aide,
  type: d.type,
  source: d.source,
  etape: d.etape,
  maxChoix: d.maxChoix,
  maxVote: d.maxVote,
  options: d.options,
  secrete: d.secrete,
  lAnDernier: RESULTATS_2025[d.code]?.slice(0, 4) ?? null,
}));
const QUESTION_PAR_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
const CATEGORIES = QUESTIONS.filter((q) => q.type === "categorie");

function themes(questions: QuestionDTO[]) {
  const parTheme = new Map<string, QuestionDTO[]>();
  for (const q of questions) parTheme.set(q.theme, [...(parTheme.get(q.theme) ?? []), q]);
  return [...parTheme.entries()].map(([nom, liste]) => ({ nom, questions: liste }));
}

// --- État ----------------------------------------------------------------------

const CLE_GLOBALE = Symbol.for("minax.simulation");
type AvecEtat = typeof globalThis & { [CLE_GLOBALE]?: Etat };

/** Générateur pseudo-aléatoire reproductible (les données simulées sont toujours les mêmes). */
function hasard(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function piocher<T>(liste: readonly T[], n: number, aleatoire: () => number): T[] {
  const copie = [...liste];
  const choisis: T[] = [];
  while (choisis.length < n && copie.length) choisis.push(copie.splice(Math.floor(aleatoire() * copie.length), 1)[0]);
  return choisis;
}

function phaseDeDepart(): Phase {
  const p = process.env.SIMULATION_PHASE as Phase | undefined;
  return p && PHASES.includes(p) ? p : "propositions";
}

function compteDeDepart(): Id | null {
  const c = process.env.SIMULATION_COMPTE;
  if (c === "aucun") return null;
  return COMPTES.find((x) => x.identifiant === c)?.id ?? "c-nain";
}

/** Les autres membres ont déjà participé ; le PO part de zéro. */
function etatInitial(): Etat {
  const aleatoire = hasard(2026);
  const etat: Etat = {
    phase: phaseDeDepart(),
    calendrier: { dates: {}, lienCeremonie: null },
    compteCourant: compteDeDepart(),
    comptes: [...COMPTES],
    propositions: new Map(),
    votes: new Map(),
    reponses: new Map(),
    oeuvresLibres: new Map(),
  };
  const autres = COMPTES.filter((c) => !c.adminSite);
  for (const compte of autres) {
    const props = new Map<Id, string[]>();
    const reps = new Map<Id, Valeur>();
    for (const q of QUESTIONS) {
      const succes = SUCCES_PAR_CODE.get(q.code) ?? [];
      if (q.type === "categorie") {
        props.set(q.id, piocher(succes, 1 + Math.floor(aleatoire() * q.maxChoix), aleatoire).map((x) => x.cle));
      } else if (q.type === "oeuvre" && succes.length) {
        reps.set(q.id, { type: "oeuvre", candidats: piocher(succes, 1, aleatoire).map(candidatOeuvre) });
      } else if (q.type === "note") {
        reps.set(q.id, { type: "note", note: 4 + Math.floor(aleatoire() * 6) });
      } else if (q.type === "mot") {
        reps.set(q.id, { type: "mot", texte: piocher(q.code === "pred" ? PREDICTIONS : MOTS, 1, aleatoire)[0] });
      } else if (q.type === "choix" && q.options) {
        reps.set(q.id, { type: "choix", option: piocher(q.options, 1, aleatoire)[0] });
      } else if (q.type === "choix_multiple" && q.options) {
        reps.set(q.id, { type: "choix_multiple", options: piocher(q.options, 2, aleatoire) });
      } else if (q.type === "membre") {
        const cible = piocher(autres.filter((a) => a.id !== compte.id), 1, aleatoire)[0];
        reps.set(q.id, { type: "membre", compteId: cible.id });
      } else if (q.type === "moment" && q.code === "moment") {
        reps.set(q.id, { type: "moment", texte: piocher(MOMENTS, 1, aleatoire)[0] });
      }
    }
    etat.propositions.set(compte.id, props);
    etat.reponses.set(compte.id, reps);
  }
  // Votes des autres, parmi les nommés calculés à partir des propositions ci-dessus.
  for (const compte of autres) {
    const votes = new Map<Id, string[]>();
    for (const q of CATEGORIES) votes.set(q.id, piocher(nommesDe(etat, q.id), q.maxVote, aleatoire));
    etat.votes.set(compte.id, votes);
  }
  return etat;
}

function etat(): Etat {
  const g = globalThis as AvecEtat;
  g[CLE_GLOBALE] ??= etatInitial();
  return g[CLE_GLOBALE];
}

export function reinitialiser(): void {
  (globalThis as AvecEtat)[CLE_GLOBALE] = etatInitial();
}

// --- Conversions ---------------------------------------------------------------

// Photos de profil envoyées pendant la simulation (compte → fichier).
// Figurines choisies pendant la simulation (compte → figurine).
const CLE_FIGURINES = Symbol.for("minax.simulation.figurines");
function figurines(): Map<Id, string> {
  const g = globalThis as typeof globalThis & { [CLE_FIGURINES]?: Map<Id, string> };
  return (g[CLE_FIGURINES] ??= new Map());
}

function membreDTO(compte: CompteSimule): MembreDTO {
  return { compteId: compte.id, nomAffiche: compte.nomAffiche, figurine: figurineDuCompte({}, figurines().get(compte.id), compte.identifiant) };
}

/** Un moment garde sa photo ou sa vidéo à jour (vidéo prête, ou disparue si sa réduction a échoué). */
function aJour(v: Valeur): Valeur {
  if (v.type !== "moment" || !v.media) return v;
  const fiche = ficheSimulee(v.media.id);
  const reste = { type: "moment" as const, ...(v.texte ? { texte: v.texte } : {}) };
  return fiche && !fiche.echoue ? { ...reste, media: mediaRef(fiche) } : reste;
}

/** Sa figurine, choisie par le compte connecté. */
export function choisirFigurine(figurine: string): Resultat<null> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (!estFigurine(figurine)) return echec("INVALIDE", "Figurine introuvable.");
  figurines().set(c.donnees.id, figurine);
  return ok(null);
}

/** L'atelier en simulation : le compte connecté porte sa figurine personnalisée (`perso.<compte>.<empreinte>`). */
export function porterFigurinePerso(fabriquer: (compteId: Id) => string): Resultat<string> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const id = fabriquer(c.donnees.id);
  figurines().set(c.donnees.id, id);
  return ok(id);
}

function candidatOeuvre(oeuvre: OeuvreDTO): CandidatDTO {
  return { genre: "oeuvre", cle: oeuvre.cle, oeuvre };
}

function candidat(e: Etat, cle: string): CandidatDTO | null {
  if (cle.startsWith("membre:")) {
    const compte = e.comptes.find((c) => c.id === cle.slice("membre:".length));
    return compte ? { genre: "membre", cle, membre: membreDTO(compte) } : null;
  }
  const oeuvre = CATALOGUE.get(cle) ?? e.oeuvresLibres.get(cle);
  return oeuvre ? candidatOeuvre(oeuvre) : null;
}

const candidats = (e: Etat, cles: readonly string[]) =>
  cles.map((c) => candidat(e, c)).filter((c): c is CandidatDTO => c !== null);

function lire<T>(table: ParCompte<T>, compteId: Id): Map<Id, T> {
  let m = table.get(compteId);
  if (!m) table.set(compteId, (m = new Map()));
  return m;
}

function nommesDe(e: Etat, questionId: Id): string[] {
  const listes = [...e.propositions.values()].map((m) => m.get(questionId) ?? []);
  return calculerNommes(listes, NB_NOMMES).map((n) => n.cle);
}

function resume(e: Etat): EditionResumeDTO {
  return { id: ID_EDITION, nom: "The Jungles", numero: 2, annee: 2026, origine: "site", phase: e.phase, calendrier: e.calendrier };
}

const RESUME_ARCHIVE: EditionResumeDTO = {
  id: ID_ARCHIVE,
  nom: "The Jungles",
  numero: 1,
  annee: 2025,
  origine: "archive",
  phase: "publiee",
  calendrier: { dates: {}, lienCeremonie: null },
};

/** Accepte-t-on ce candidat pour cette source ? */
function sourceAccepte(source: SourceQuestion | null, c: CandidatDTO): boolean {
  if (source === "membre") return c.genre === "membre";
  if (c.genre === "membre") return false;
  const t = c.oeuvre.type;
  if (t === "libre" || t === "lien" || source === "tout" || source === "libre") return true;
  if (source === "ecran") return t === "serie" || t === "anime";
  return t === source;
}

/** Résout un candidat envoyé par le front ; un texte libre est créé à la volée. */
function resoudre(e: Etat, entree: CandidatEntree): CandidatDTO | null {
  if (entree.cle.startsWith("libre:")) {
    const titre = entree.titre?.trim();
    if (!titre) return null;
    const oeuvre = creerOeuvre("libre", titre, null, null);
    e.oeuvresLibres.set(oeuvre.cle, oeuvre);
    return candidatOeuvre(oeuvre);
  }
  return candidat(e, entree.cle);
}

// --- Session simulée -----------------------------------------------------------

export function compteCourant(): CompteSimule | null {
  const e = etat();
  return e.comptes.find((c) => c.id === e.compteCourant) ?? null;
}

export function moi(): MoiDTO | null {
  const c = compteCourant();
  if (!c) return null;
  return {
    ...membreDTO(c),
    identifiant: c.identifiant,
    role: c.adminSite ? "proprietaire" : "membre",
    adminSite: c.adminSite,
    aMotDePasse: true,
    visibleEnLigne: true,
    passkeys: [],
    derniereReinitialisation: null,
  };
}

export function changerCompte(compteId: Id | null): Resultat<MoiDTO | null> {
  const e = etat();
  if (compteId !== null && !e.comptes.some((c) => c.id === compteId)) return echec("INTROUVABLE", "Compte inconnu.");
  e.compteCourant = compteId;
  return ok(moi());
}

export function seConnecter(identifiant: string): Resultat<MoiDTO> {
  const compte = etat().comptes.find((c) => c.identifiant === identifiant.trim().toLowerCase());
  if (!compte) return echec("INVALIDE", "Identifiant ou mot de passe incorrect.");
  etat().compteCourant = compte.id;
  return ok(moi()!);
}

export function sInscrire(pseudo: string): Resultat<MoiDTO> {
  const e = etat();
  const identifiant = normaliser(pseudo);
  if (!identifiant) return echec("INVALIDE", "Pseudo invalide.", { pseudo: "Au moins une lettre ou un chiffre." });
  if (e.comptes.some((c) => c.identifiant === identifiant)) {
    return echec("IDENTIFIANT_PRIS", "Ce pseudo est déjà pris.", { pseudo: "Déjà pris." });
  }
  const compte: CompteSimule = { id: `c-${identifiant}`, identifiant, nomAffiche: pseudo.trim(), adminSite: false };
  e.comptes.push(compte);
  e.compteCourant = compte.id;
  return ok(moi()!);
}

export function comptes(): Resultat<CompteAdminDTO[]> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (!c.donnees.adminSite) return echec("INTERDIT", "Réservé à l'organisation.");
  return ok(
    etat().comptes.map((x) => ({
      ...membreDTO(x),
      identifiant: x.identifiant,
      role: x.adminSite ? ("proprietaire" as const) : ("membre" as const),
      adminSite: x.adminSite,
      desactive: false,
    })),
  );
}

export function seDeconnecter(): void {
  etat().compteCourant = null;
}

// --- Lectures ------------------------------------------------------------------

function exigerCompte(): Resultat<CompteSimule> {
  const c = compteCourant();
  return c ? ok(c) : echec("NON_CONNECTE", "Connecte-toi pour continuer.");
}

function edition(e: Etat, compte: CompteSimule): EditionDTO {
  const props = lire(e.propositions, compte.id);
  const votes = lire(e.votes, compte.id);
  const reps = lire(e.reponses, compte.id);
  const avecNommes = phaseAtteinte(e.phase, "nominations");
  const recordPour = (source: Map<Id, string[]>) =>
    Object.fromEntries(CATEGORIES.filter((q) => source.has(q.id)).map((q) => [q.id, candidats(e, source.get(q.id)!)]));

  const aFaire =
    e.phase === "propositions"
      ? QUESTIONS.filter((q) => q.etape === "propositions")
      : e.phase === "vote"
        ? QUESTIONS.filter((q) => q.type === "categorie" || q.etape === "vote")
        : [];
  const faites = aFaire.filter((q) =>
    q.type === "categorie" ? (e.phase === "vote" ? votes : props).get(q.id)?.length : reps.has(q.id),
  ).length;

  return {
    ...resume(e),
    themes: themes(QUESTIONS),
    participants: e.comptes.map(membreDTO),
    mesPropositions: recordPour(props),
    nommes: avecNommes ? Object.fromEntries(CATEGORIES.map((q) => [q.id, candidats(e, nommesDe(e, q.id))])) : {},
    mesVotes: recordPour(votes),
    mesReponses: Object.fromEntries([...reps].map(([id, v]) => [id, aJour(v)])),
    progression: { faites, total: aFaire.length },
  };
}

export function editionEnCours(): Resultat<EditionDTO | null> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  if (e.phase === "preparation" && !c.donnees.adminSite) return ok(null);
  return ok(edition(e, c.donnees));
}

/** L'accueil, sans compte : l'édition en résumé. */
export function vitrine(): EditionResumeDTO {
  return resume(etat());
}

/** Recherche simulée dans les catalogues : les œuvres simulées du bon type dont le titre contient le texte. */
export function rechercheCatalogue(questionId: Id, texte: string): Resultat<RechercheCatalogueDTO> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const q = QUESTION_PAR_ID.get(questionId);
  if (!q || (q.type !== "categorie" && q.type !== "oeuvre")) return echec("INTROUVABLE", "Question introuvable.");
  const cherche = normaliser(texte);
  if (cherche.length < 2 || q.source === "membre") return ok({ resultats: [], sources: [] });
  const internet = (t: TypeOeuvre) => t === "video" || t === "chaine";
  const resultats = [...CATALOGUE.values()]
    .filter((o) => o.type !== "libre" && o.type !== "lien" && (q.source === "libre") === internet(o.type) && normaliser(`${o.titre} ${o.sousTitre ?? ""}`).includes(cherche))
    .map(candidatOeuvre)
    .filter((cand) => sourceAccepte(q.source, cand))
    .slice(0, 12);
  return ok({ resultats, sources: resultats.length ? [{ nom: "Catalogue simulé", site: "/", mention: null }] : [] });
}

export function propositions(questionId: Id): Resultat<PropositionsDTO> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const q = QUESTION_PAR_ID.get(questionId);
  if (!q || (q.type !== "categorie" && q.type !== "oeuvre")) return echec("INTROUVABLE", "Question introuvable.");
  const e = etat();
  const succes = q.source === "membre" ? [] : (SUCCES_PAR_CODE.get(q.code) ?? []).map(candidatOeuvre);
  if (q.type === "oeuvre") return ok({ succes, proposees: [] });
  const listes = [...e.propositions.entries()]
    .filter(([compteId]) => compteId !== c.donnees.id)
    .map(([, m]) => m.get(questionId) ?? []);
  const proposees = compterPropositions(listes)
    .map(({ cle, nb }) => ({ candidat: candidat(e, cle), nb }))
    .filter((p): p is { candidat: CandidatDTO; nb: number } => p.candidat !== null);
  return ok({ succes, proposees });
}

export function historique(): Resultat<EditionResumeDTO[]> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  return ok(e.phase === "publiee" ? [resume(e), RESUME_ARCHIVE] : [RESUME_ARCHIVE]);
}

export function participation(editionId: Id): Resultat<ParticipationDTO> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (!c.donnees.adminSite) return echec("INTERDIT", "Réservé à l'organisation.");
  if (editionId !== ID_EDITION) return echec("INTROUVABLE", "Édition introuvable.");
  const e = etat();
  return ok({
    phase: e.phase,
    participants: e.comptes.map((compte) => {
      const ed = edition(e, compte);
      return { membre: membreDTO(compte), faites: ed.progression.faites };
    }),
    total: edition(e, c.donnees).progression.total,
  });
}

function resultatsCalcules(e: Etat): PalmaresDTO {
  const toutes = (table: ParCompte<Valeur>, qId: Id) =>
    [...table.entries()].flatMap(([compteId, m]) => (m.has(qId) ? [{ compteId, valeur: m.get(qId)! }] : []));
  const resultats: ResultatQuestionDTO[] = QUESTIONS.map((q) => {
    if (q.type === "categorie") {
      const votes = [...e.votes.values()].map((m) => m.get(q.id) ?? []).filter((v) => v.length);
      const classement = calculerClassement(nommesDe(e, q.id), votes, q.maxVote).map((l) => ({
        candidat: candidat(e, l.cle)!,
        points: l.points,
        premiers: l.premiers,
        rang: l.rang,
      }));
      return { question: q, nbReponses: votes.length, classement };
    }
    const reps = toutes(e.reponses, q.id);
    const base: ResultatQuestionDTO = { question: q, nbReponses: reps.length };
    if (q.type === "note") {
      const notes = reps.map((r) => (r.valeur.type === "note" ? r.valeur.note : 0));
      return { ...base, moyenne: notes.length ? Math.round((notes.reduce((a, b) => a + b, 0) / notes.length) * 10) / 10 : 0 };
    }
    if (q.type === "mot" || q.type === "moment") {
      return {
        ...base,
        reponses: reps.map((r) => ({
          membre: q.secrete ? null : membreDTO(e.comptes.find((c) => c.id === r.compteId)!),
          valeur: aJour(r.valeur),
        })),
      };
    }
    const libelles = reps.flatMap((r): { libelle: string; candidat?: CandidatDTO }[] => {
      const v = r.valeur;
      if (v.type === "choix") return [{ libelle: v.option }];
      if (v.type === "choix_multiple") return v.options.map((libelle) => ({ libelle }));
      if (v.type === "oeuvre") return v.candidats.map((c) => ({ libelle: c.genre === "oeuvre" ? c.oeuvre.titre : c.membre.nomAffiche, candidat: c }));
      if (v.type === "membre") {
        const cible = candidat(e, `membre:${v.compteId}`);
        return cible && cible.genre === "membre" ? [{ libelle: cible.membre.nomAffiche, candidat: cible }] : [];
      }
      return [];
    });
    const totaux = new Map<string, { libelle: string; candidat?: CandidatDTO; nb: number }>();
    for (const l of libelles) {
      const t = totaux.get(l.libelle) ?? { ...l, nb: 0 };
      t.nb += 1;
      totaux.set(l.libelle, t);
    }
    return { ...base, totaux: [...totaux.values()].sort((a, b) => b.nb - a.nb) };
  });
  return { edition: resume(e), resultats, predictionsPrecedentes: QUESTIONS.some((q) => q.code === "take") ? null : PREDICTIONS_2025 };
}

/** Résultats complets : l'administrateur dès la cérémonie, tout le monde une fois publiés. */
export function palmares(editionId: Id): Resultat<PalmaresDTO> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  if (editionId === ID_ARCHIVE) {
    const resultats: ResultatQuestionDTO[] = QUESTIONS.filter((q) => RESULTATS_2025[q.code]).map((q) => ({
      question: { ...q, lAnDernier: null },
      nbReponses: 0,
      totaux: RESULTATS_2025[q.code].map((libelle) => ({ libelle, nb: 0 })), // archive : chiffres inconnus
    }));
    return ok({ edition: RESUME_ARCHIVE, resultats, predictionsPrecedentes: null });
  }
  if (editionId !== ID_EDITION) return echec("INTROUVABLE", "Édition introuvable.");
  if (e.phase === "publiee" || (e.phase === "ceremonie" && c.donnees.adminSite)) return ok(resultatsCalcules(e));
  if (e.phase === "ceremonie") return echec("MAUVAISE_PHASE", "La cérémonie n'a pas encore eu lieu.");
  return echec("MAUVAISE_PHASE", "Les résultats ne sont pas encore connus.");
}

// --- Actions -------------------------------------------------------------------

function questionPourPhase(e: Etat, questionId: Id, phase: Phase): Resultat<QuestionDTO> {
  const q = QUESTION_PAR_ID.get(questionId);
  if (!q) return echec("INTROUVABLE", "Question introuvable.");
  if (e.phase !== phase) return echec("MAUVAISE_PHASE", "Cette étape est fermée.");
  return ok(q);
}

const pasSoiMeme = (compte: CompteSimule, liste: CandidatDTO[]) =>
  liste.some((c) => c.genre === "membre" && c.membre.compteId === compte.id);

export function proposer(questionId: Id, entrees: CandidatEntree[]): Resultat<CandidatDTO[]> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  const q = questionPourPhase(e, questionId, "propositions");
  if (!q.ok) return q;
  if (q.donnees.type !== "categorie") return echec("INVALIDE", "Cette question n'est pas une catégorie.");
  if (entrees.length > q.donnees.maxChoix) return echec("INVALIDE", `${q.donnees.maxChoix} propositions au maximum.`);
  const liste = entrees.map((x) => resoudre(e, x));
  if (liste.some((x) => x === null)) return echec("INVALIDE", "Proposition inconnue.");
  const valides = liste as CandidatDTO[];
  if (new Set(valides.map((x) => x.cle)).size !== valides.length) return echec("INVALIDE", "Proposition en double.");
  if (valides.some((x) => !sourceAccepte(q.donnees.source, x))) return echec("INVALIDE", "Ce choix ne correspond pas à la catégorie.");
  if (pasSoiMeme(c.donnees, valides)) return echec("INTERDIT", "Pas de vote pour soi.");
  const mes = lire(e.propositions, c.donnees.id);
  if (valides.length) mes.set(questionId, valides.map((x) => x.cle));
  else mes.delete(questionId);
  return ok(valides);
}

export function voter(questionId: Id, cles: string[]): Resultat<CandidatDTO[]> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  const q = questionPourPhase(e, questionId, "vote");
  if (!q.ok) return q;
  if (q.donnees.type !== "categorie") return echec("INVALIDE", "Cette question n'est pas une catégorie.");
  if (cles.length > q.donnees.maxVote) return echec("INVALIDE", `${q.donnees.maxVote} choix au maximum.`);
  if (new Set(cles).size !== cles.length) return echec("INVALIDE", "Choix en double.");
  const nommes = new Set(nommesDe(e, questionId));
  if (cles.some((cle) => !nommes.has(cle))) return echec("INVALIDE", "On ne vote que pour les nommés.");
  const liste = candidats(e, cles);
  if (pasSoiMeme(c.donnees, liste)) return echec("INTERDIT", "Pas de vote pour soi.");
  const mes = lire(e.votes, c.donnees.id);
  if (cles.length) mes.set(questionId, cles);
  else mes.delete(questionId);
  return ok(liste);
}

export function repondre(questionId: Id, entree: ValeurEntree | null): Resultat<Valeur | null> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  const base = QUESTION_PAR_ID.get(questionId);
  if (!base) return echec("INTROUVABLE", "Question introuvable.");
  const q = questionPourPhase(e, questionId, base.etape);
  if (!q.ok) return q;
  if (q.donnees.type === "categorie") return echec("INVALIDE", "Une catégorie se remplit avec proposer et voter.");
  const mes = lire(e.reponses, c.donnees.id);
  if (entree === null) {
    mes.delete(questionId);
    return ok(null);
  }
  if (entree.type !== q.donnees.type) return echec("INVALIDE", "Réponse d'un autre type.");
  let valeur: Valeur;
  switch (entree.type) {
    case "oeuvre": {
      if (entree.candidats.length > q.donnees.maxChoix) return echec("INVALIDE", `${q.donnees.maxChoix} choix au maximum.`);
      const liste = entree.candidats.map((x) => resoudre(e, x));
      if (liste.some((x) => x === null || !sourceAccepte(q.donnees.source, x))) return echec("INVALIDE", "Choix invalide.");
      valeur = { type: "oeuvre", candidats: liste as CandidatDTO[] };
      break;
    }
    case "choix":
      if (!q.donnees.options?.includes(entree.option)) return echec("INVALIDE", "Option inconnue.");
      valeur = entree;
      break;
    case "choix_multiple":
      if (entree.options.length > q.donnees.maxChoix || entree.options.some((x) => !q.donnees.options?.includes(x))) {
        return echec("INVALIDE", "Option inconnue.");
      }
      valeur = { type: "choix_multiple", options: [...new Set(entree.options)] };
      break;
    case "membre":
      if (entree.compteId === c.donnees.id) return echec("INTERDIT", "Pas de vote pour soi.");
      if (!e.comptes.some((x) => x.id === entree.compteId)) return echec("INVALIDE", "Membre inconnu.");
      valeur = entree;
      break;
    case "moment": {
      const fiche = entree.mediaId ? ficheSimulee(entree.mediaId) : undefined;
      if (entree.mediaId && (!fiche || fiche.echoue || fiche.proprietaireId !== c.donnees.id)) return echec("INVALIDE", "Photo ou vidéo introuvable.");
      if (!entree.texte && !fiche) return echec("INVALIDE", "Ajoute une photo, une vidéo ou quelques mots.");
      valeur = { type: "moment", ...(entree.texte ? { texte: entree.texte } : {}), ...(fiche ? { media: mediaRef(fiche) } : {}) };
      break;
    }
    default:
      valeur = entree;
  }
  mes.set(questionId, valeur);
  return ok(valeur);
}

export function changerPhase(editionId: Id, cible: Phase): Resultat<EditionResumeDTO> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (!c.donnees.adminSite) return echec("INTERDIT", "Seul l'administrateur change d'étape.");
  if (editionId !== ID_EDITION) return echec("INTROUVABLE", "Édition introuvable.");
  const e = etat();
  if (!peutPasserA(e.phase, cible) && !peutRevenirA(e.phase, cible)) return echec("MAUVAISE_PHASE", "On avance d'une étape à la fois.");
  e.phase = cible;
  return ok(resume(e));
}

export function reglerCalendrier(editionId: Id, calendrier: CalendrierDTO): Resultat<EditionResumeDTO> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (!c.donnees.adminSite) return echec("INTERDIT", "Réservé à l'administrateur.");
  if (editionId !== ID_EDITION) return echec("INTROUVABLE", "Édition introuvable.");
  const e = etat();
  e.calendrier = calendrier;
  return ok(resume(e));
}

export function annonceEdition(): Resultat<AnnonceEditionDTO | null> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  if (e.phase !== "preparation" || c.donnees.adminSite) return ok(null);
  return ok({ nom: "The Jungles", annee: 2026, calendrier: e.calendrier });
}

export function propositionsAModerer(editionId: Id): Resultat<PropositionsCategorieDTO[]> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (!c.donnees.adminSite) return echec("INTERDIT", "Réservé à l'administrateur.");
  if (editionId !== ID_EDITION) return echec("INTROUVABLE", "Édition introuvable.");
  const e = etat();
  if (e.phase !== "propositions" && e.phase !== "nominations") return ok([]);
  return ok(
    CATEGORIES.map((q) => {
      const nommes = new Set(e.phase === "nominations" ? nommesDe(e, q.id) : []);
      const listes = [...e.propositions.values()].map((m) => m.get(q.id) ?? []);
      return {
        question: { id: q.id, titre: q.titre, theme: q.theme },
        proposees: compterPropositions(listes).flatMap(({ cle, nb }) => {
          const cand = candidat(e, cle);
          return cand ? [{ candidat: cand, nb, nomme: nommes.has(cle) }] : [];
        }),
      };
    }),
  );
}

export function retirerProposition(questionId: Id, cle: string): Resultat<null> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (!c.donnees.adminSite) return echec("INTERDIT", "Réservé à l'administrateur.");
  const e = etat();
  if (e.phase !== "propositions" && e.phase !== "nominations") return echec("MAUVAISE_PHASE", "On ne retire une proposition qu'avant le vote.");
  const q = QUESTION_PAR_ID.get(questionId);
  if (!q || q.type !== "categorie") return echec("INTROUVABLE", "Question introuvable.");
  let trouvee = false;
  for (const m of e.propositions.values()) {
    const liste = m.get(questionId);
    if (!liste?.includes(cle)) continue;
    trouvee = true;
    const reste = liste.filter((x) => x !== cle);
    if (reste.length) m.set(questionId, reste);
    else m.delete(questionId);
  }
  return trouvee ? ok(null) : echec("INTROUVABLE", "Proposition introuvable.");
}

/** Outil de la simulation : aller à n'importe quelle étape, même en arrière. */
export function allerALaPhase(phase: Phase): void {
  etat().phase = phase;
}

// --- Récap personnel -------------------------------------------------------------

/** Mon récap de l'édition simulée (dès les propositions). */
export function recap(editionId: Id): Resultat<RecapDTO> {
  const c = exigerCompte();
  if (!c.ok) return c;
  if (editionId !== ID_EDITION) return echec("INTROUVABLE", "Édition introuvable.");
  const e = etat();
  if (!phaseAtteinte(e.phase, "propositions")) return echec("MAUVAISE_PHASE", "Pas encore de récap pour cette édition.");
  const ed = edition(e, c.donnees);
  const autresPropositions = new Map<Id, Map<string, number>>();
  const autres = new Set<Id>();
  const parCompte = new Map<Id, Map<Id, Set<string>>>();
  const sons = new Map<string, number>();
  const sonQ = CATEGORIES.find((q) => q.source === "son");
  for (const [compteId, m] of e.propositions) {
    for (const cle of m.get(sonQ?.id ?? "") ?? []) sons.set(cle, (sons.get(cle) ?? 0) + 1);
    if (compteId === c.donnees.id) continue;
    for (const [qId, cles] of m) {
      if (!cles.length) continue;
      autres.add(compteId);
      const parCle = autresPropositions.get(qId) ?? new Map<string, number>();
      for (const cle of new Set(cles)) parCle.set(cle, (parCle.get(cle) ?? 0) + 1);
      autresPropositions.set(qId, parCle);
      const duCompte = parCompte.get(compteId) ?? new Map<Id, Set<string>>();
      duCompte.set(qId, new Set(cles));
      parCompte.set(compteId, duCompte);
    }
  }
  const noteQ = QUESTIONS.find((q) => q.type === "note");
  const notes = noteQ
    ? [...e.reponses.values()].flatMap((m) => {
        const v = m.get(noteQ.id);
        return v?.type === "note" ? [v.note] : [];
      })
    : [];
  const ensembles = (paires: [Id, string[]][]) => new Map(paires.map(([id, cles]) => [id, new Set(cles)]));
  const gagnants =
    e.phase === "publiee"
      ? ensembles(resultatsCalcules(e).resultats.flatMap((r) => (r.classement ? [[r.question.id, r.classement.filter((l) => l.rang === 1).map((l) => l.candidat.cle)] as [Id, string[]]] : [])))
      : null;
  return ok(
    calculerRecap(
      {
        edition: resume(e),
        membre: membreDTO(c.donnees),
        questions: QUESTIONS,
        mesPropositions: ed.mesPropositions,
        mesReponses: ed.mesReponses,
        autresPropositions,
        participants: autres.size,
        notes,
        nommes: phaseAtteinte(e.phase, "nominations") ? ensembles(CATEGORIES.map((q) => [q.id, nommesDe(e, q.id)])) : null,
        gagnants,
        palmares: e.phase === "publiee" ? resultatsCalcules(e) : null,
        parCompte,
        sonsBande: [...sons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).flatMap(([cle]) => candidat(e, cle) ?? []),
      },
      e.comptes.map(membreDTO),
    ),
  );
}

export function mesRecaps(): Resultat<RecapResumeDTO[]> {
  const c = exigerCompte();
  if (!c.ok) return c;
  const e = etat();
  const repondu = (lire(e.propositions, c.donnees.id).size || lire(e.reponses, c.donnees.id).size) > 0;
  if (!phaseAtteinte(e.phase, "propositions") || !repondu) return ok([]);
  const r = resume(e);
  return ok([{ editionId: r.id, nom: r.nom, annee: r.annee, numero: r.numero }]);
}
