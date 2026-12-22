/** Le duel de la démo : cinq questions déjà jouées, racontées comme le serveur les enverrait. Rien ne part sur le réseau. */
import { AVANT_QUESTION_MS, pointsReponse, REGLAGES_NAIN_DEFAUT, type ResultatQuestion, type VueNain } from "@/lib/nain";
import type { Humeur } from "./Nain";

const TEMPS = 10;

/** `toi` et `adv` : le choix, et en combien de secondes. `dit` puis `bilan` : ce que dit le Nain. */
type Manche = { texte: string; choix: string[]; juste: number; toi: [number, number]; adv: [number, number]; dit: string; bilan: string };
const DUEL: Manche[] = [
  { texte: "La planète la plus proche du Soleil ?", choix: ["Vénus", "Mercure", "Mars", "Jupiter"], juste: 1, toi: [1, 2.6], adv: [2, 4], dit: "Première question.", bilan: "Mercure. Évidemment." },
  { texte: "Combien de pattes a une araignée ?", choix: ["Six", "Dix", "Huit", "Douze"], juste: 2, toi: [2, 3.8], adv: [2, 2.2], dit: "Le plus rapide gagne plus.", bilan: "Deux justes. Lui, plus vite." },
  { texte: "La capitale de l'Australie ?", choix: ["Canberra", "Sydney", "Perth", "Brisbane"], juste: 0, toi: [1, 2.2], adv: [0, 3.8], dit: "Troisième. Ça se corse.", bilan: "Raté. Lui savait." },
  { texte: "Qui a peint La Joconde ?", choix: ["Monet", "Dalí", "Picasso", "Vinci"], juste: 3, toi: [3, 2], adv: [3, 3.4], dit: "Quatrième. Vite.", bilan: "Deux justes. Toi, plus vite." },
  { texte: "Combien font 7 fois 8 ?", choix: ["54", "56", "63", "48"], juste: 1, toi: [1, 2.4], adv: [0, 3.6], dit: "La dernière compte double.", bilan: "Bien joué." },
];

/** Dans une question : elle s'ouvre, l'un répond, puis l'autre, la réponse tombe ; après la dernière, le noir avant de recommencer. */
export type Moment = "question" | "un" | "deux" | "revele" | "noir";
export type Instant = { manche: number; moment: Moment; debutLe: number };
const REVELE_MS = 3400;
const NOIR_MS = 380;

const derniere = (k: number) => k === DUEL.length - 1;
const double = (k: number) => derniere(k) && REGLAGES_NAIN_DEFAUT.double;
const resultat = (k: number, [choix, s]: [number, number]): ResultatQuestion => {
  const juste = choix === DUEL[k].juste;
  return { choix, juste, points: pointsReponse(juste, s * 1000, TEMPS, double(k)), ms: s * 1000 };
};

/** La question `manche` s'ouvre à `maintenant`, le temps d'y marcher. */
export const ouvrir = (manche: number, maintenant: number): Instant => ({ manche, moment: "question", debutLe: maintenant + AVANT_QUESTION_MS });

/** Combien de temps dure cet instant, en ms. */
export function duree({ manche, moment }: Instant): number {
  const { toi, adv } = DUEL[manche];
  const [un, deux] = [toi[1], adv[1]].sort((a, b) => a - b);
  return { question: AVANT_QUESTION_MS + un * 1000, un: (deux - un) * 1000, deux: 450, revele: REVELE_MS, noir: NOIR_MS }[moment];
}

export function suivant(i: Instant, maintenant: number): Instant {
  if (i.moment === "question") return { ...i, moment: "un" };
  if (i.moment === "un") return { ...i, moment: "deux" };
  if (i.moment === "deux") return { ...i, moment: "revele" };
  if (i.moment === "revele" && derniere(i.manche)) return { ...i, moment: "noir" };
  return ouvrir((i.manche + 1) % DUEL.length, maintenant);
}

/** Ce que les écrans du jeu recevraient à cet instant. */
export function vueDemo({ manche, moment, debutLe }: Instant): VueNain {
  const m = DUEL[manche];
  const revele = moment === "revele" || moment === "noir";
  const joueur = (qui: "toi" | "adv") => {
    const resultats = DUEL.slice(0, manche + (revele ? 1 : 0)).map((x, k) => resultat(k, x[qui]));
    const premier = m[qui][1] < m[qui === "toi" ? "adv" : "toi"][1];
    return { id: qui, enLigne: true, hote: qui === "toi", resultats, score: resultats.reduce((s, r) => s + r.points, 0), repondu: moment === "deux" || (moment === "un" && premier) };
  };
  const toi = joueur("toi");
  return {
    code: "DEMO",
    moi: "toi",
    phase: revele ? "revele" : "question",
    reglages: { ...REGLAGES_NAIN_DEFAUT },
    joueurs: [
      { ...toi, nom: "Toi", figurine: "gobelin", couleur: 0 },
      { ...joueur("adv"), nom: "Parrain", figurine: "parrain", couleur: 1 },
    ],
    invite: null,
    question: {
      numero: manche + 1,
      total: DUEL.length,
      texte: m.texte,
      choix: m.choix,
      double: double(manche),
      debutLe,
      finLe: debutLe + TEMPS * 1000,
      monChoix: revele || toi.repondu ? m.toi[0] : null,
      juste: revele ? m.juste : null,
      choixDe: revele ? { toi: m.toi[0], adv: m.adv[0] } : null,
    },
    maintenant: 0,
  };
}

/** La réplique du Nain à cet instant, et comment il la dit. */
export function repliqueDemo({ manche, moment }: Instant): { texte: string; humeur: Humeur } {
  const { toi, adv, juste, dit, bilan } = DUEL[manche];
  if (moment === "question") return { texte: dit, humeur: "parle" };
  if (moment === "un" || moment === "deux") return { texte: toi[1] < adv[1] ? "C'est noté." : "Le Parrain a déjà répondu.", humeur: "parle" };
  return { texte: bilan, humeur: toi[0] === juste ? "content" : "boude" };
}
