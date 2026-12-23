/** Tous les textes du jeu : les messages, ce que les autres en ont fait, et leur mauvaise foi. */
import type { NomExpression } from "@/lib/expressions";

/** Un mot changé : lequel, par quoi, par qui, et ce qu'il en dit. */
export type Modif = { i: number; mot: string; qui: string; dit: string };
export type Courrier = { de: string; mots: string[]; modifs: [Modif, Modif, Modif] };

export const AMIS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"];

/** Ce que je reçois. Les modifications sont dans l'ordre où elles ont été faites. */
export const RECUS: Courrier[] = [
  {
    de: "gorille",
    mots: ["Rends-moi", "mes", "baskets,", "j'ai", "sport", "mardi", "et je suis", "pieds nus."],
    modifs: [
      { i: 2, mot: "dents,", qui: "nain", dit: "Il les a oubliées dans ma pomme." },
      { i: 4, mot: "mariage", qui: "parrain", dit: "Il fallait bien l'annoncer." },
      { i: 5, mot: "dans une heure", qui: "coureur", dit: "Moi, ça me laisse large." },
    ],
  },
  {
    de: "chat",
    mots: ["Je passe", "samedi", "à", "midi", "avec", "ma sœur", "et une", "quiche."],
    modifs: [
      { i: 7, mot: "échelle.", qui: "gobelin", dit: "Une quiche, ça monte pas aux fenêtres." },
      { i: 3, mot: "minuit", qui: "durag", dit: "À midi, y a des témoins." },
      { i: 5, mot: "ton ex", qui: "coureur", dit: "Elle est libre. En fin de contrat." },
    ],
  },
  {
    de: "parrain",
    mots: ["J'ai", "cassé", "ta", "tasse", "préférée,", "je t'en", "rachète", "une", "demain."],
    modifs: [
      { i: 3, mot: "télé", qui: "gorille", dit: "Une tasse, ça mérite pas un message." },
      { i: 6, mot: "dessine", qui: "chat", dit: "Elle captera moins bien." },
      { i: 1, mot: "vendu", qui: "durag", dit: "J'en ai eu un très bon prix." },
    ],
  },
  {
    de: "nain",
    mots: ["J'ai", "gardé", "ton", "chat", "tout", "le week-end,", "il a", "bien", "mangé."],
    modifs: [
      { i: 3, mot: "slip", qui: "gorille", dit: "Je l'ai reconnu tout de suite." },
      { i: 1, mot: "porté", qui: "randonneur", dit: "En rando, on partage tout." },
      { i: 8, mot: "vécu.", qui: "fee", dit: "Conclusion du laboratoire." },
    ],
  },
  {
    de: "ours",
    mots: ["Désolé", "pour", "le retard,", "je me suis", "endormi", "dans", "le bus."],
    modifs: [
      { i: 2, mot: "le canapé,", qui: "chat", dit: "Le canapé, c'était moi." },
      { i: 6, mot: "le salon.", qui: "gobelin", dit: "Le bus ne passe plus." },
      { i: 4, mot: "garé", qui: "randonneur", dit: "Il a tourné vingt minutes avant." },
    ],
  },
  {
    de: "gobelin",
    mots: ["Ce soir", "je", "cuisine", "pour", "toi,", "ne", "mange", "rien", "avant", "de venir."],
    modifs: [
      { i: 2, mot: "témoigne", qui: "durag", dit: "J'ai déjà goûté sa cuisine." },
      { i: 6, mot: "signe", qui: "parrain", dit: "Un conseil. Gratuit, pour une fois." },
      { i: 3, mot: "contre", qui: "coureur", dit: "Il a changé d'équipe à minuit." },
    ],
  },
  {
    de: "randonneur",
    mots: ["Pour la", "randonnée", "de", "dimanche,", "prends", "de l'eau", "et un", "pull."],
    modifs: [
      { i: 7, mot: "avocat.", qui: "nain", dit: "Ça tient chaud aussi." },
      { i: 5, mot: "du liquide", qui: "parrain", dit: "J'ai précisé : du liquide." },
      { i: 1, mot: "garde à vue", qui: "ours", dit: "Au moins, on sera assis." },
    ],
  },
  {
    de: "coureur",
    mots: ["J'arrive", "dans cinq", "minutes,", "commence", "sans", "moi,", "garde-moi", "une", "part."],
    modifs: [
      { i: 2, mot: "ans,", qui: "ours", dit: "J'ai fait la moyenne." },
      { i: 3, mot: "divorce", qui: "chat", dit: "Faut avancer, dans la vie." },
      { i: 8, mot: "chambre.", qui: "fee", dit: "Cohérence du message : améliorée." },
    ],
  },
];

/** Pris sur le fait. */
export const PRIS: Record<string, [string, NomExpression]> = {
  nain: ["C'était déjà comme ça.", "gene"],
  gobelin: ["Un roi ne triche pas. Il corrige.", "boude"],
  chat: ["J'ai marché dessus.", "sceptique"],
  parrain: ["Vous n'avez aucune preuve.", "suspicieux"],
  randonneur: ["Le mot traînait par terre.", "gene"],
  coureur: ["Voyez avec mon agent.", "gene"],
  gorille: ["Le stylo a glissé.", "inquiet"],
  ours: ["Je dormais.", "gene"],
  durag: ["Connais pas ce mot.", "siffle"],
  fee: ["Remords introuvables.", "suspicieux"],
};
/** Passés entre les gouttes. */
export const FIERS: NomExpression[] = ["fourire", "fier", "malicieux"];

/** Ce que j'envoie, ce que ça devient, et la réponse du destinataire. */
export type Envoi = { mots: string[]; modifs: { i: number; mot: string }[]; reponse: string; humeur: NomExpression };
export const ENVOIS: Envoi[] = [
  {
    mots: ["Merci", "pour", "hier soir,", "j'ai", "adoré", "ta cuisine", "et", "ta musique."],
    modifs: [{ i: 7, mot: "ta voiture." }, { i: 0, mot: "Pardon" }, { i: 4, mot: "brûlé" }],
    reponse: "C'était TOI ?",
    humeur: "rage",
  },
  {
    mots: ["Joyeux", "anniversaire,", "tu ne fais", "vraiment", "pas", "ton âge !"],
    modifs: [{ i: 5, mot: "la vaisselle !" }, { i: 1, mot: "divorce," }, { i: 3, mot: "même" }],
    reponse: "Elle trempe.",
    humeur: "boude",
  },
  {
    mots: ["Tu me", "manques,", "on se voit", "vendredi", "autour d'un", "verre ?"],
    modifs: [{ i: 5, mot: "gâteau ?" }, { i: 3, mot: "devant le juge" }, { i: 1, mot: "dégoûtes," }],
    reponse: "Quel parfum, le gâteau ?",
    humeur: "sceptique",
  },
];
export const REPONSES: [string, NomExpression][] = [
  ["J'ai montré ça à ma mère.", "choque"],
  ["Je garde ça pour le procès.", "colere"],
  ["Répète un peu, pour voir ?", "rage"],
  ["T'as bu ?", "inquiet"],
];

/** Un message qui n'est pas pour moi : chaque morceau, et quatre façons de le trahir. */
export type Passage = { de: string; a: string; mots: [string, string[]][]; reponse: string; humeur: NomExpression };
export const PASSAGES: Passage[] = [
  {
    de: "chat",
    a: "gorille",
    mots: [
      ["Tu peux", ["Tu oses", "Arrête d'", "Qui t'a dit d'", "Jure de ne plus"]],
      ["arroser", ["insulter", "épouser", "fumer", "revendre"]],
      ["mes plantes", ["mon ex", "mes parents", "le voisin", "mes dettes"]],
      ["pendant", ["malgré", "au lieu de", "jusqu'à", "en échange de"]],
      ["mes vacances ?", ["mon procès ?", "ma sieste ?", "la messe ?", "mon mariage ?"]],
    ],
    reponse: "D'accord. C'est payé ?",
    humeur: "pensif",
  },
  {
    de: "ours",
    a: "nain",
    mots: [
      ["Merci", ["Pitié", "Excuse-toi", "Rembourse", "Pleure"]],
      ["pour le gâteau,", ["pour l'amende,", "pour les puces,", "pour le parpaing,", "pour la gifle,"]],
      ["on a tous", ["ma mère a", "le chien a", "personne n'a", "le juge a"]],
      ["adoré", ["recraché", "signalé", "enterré", "vomi"]],
      ["ta recette.", ["ton silence.", "ton absence.", "ton string.", "ton audace."]],
    ],
    reponse: "Plus jamais je cuisine.",
    humeur: "larmes",
  },
  {
    de: "parrain",
    a: "randonneur",
    mots: [
      ["Rendez-vous", ["Duel", "Mariage", "Procès", "Sieste"]],
      ["demain", ["hier", "en 2047", "à l'aube", "maintenant"]],
      ["à la gare,", ["dans le coffre,", "chez ta mère,", "sous le lit,", "au tribunal,"]],
      ["viens seul", ["viens nu", "viens en rollers", "viens en mariée", "ne viens pas"]],
      ["et souris.", ["et paie.", "et pleure.", "et rampe.", "et avoue."]],
    ],
    reponse: "J'y vais. J'ai peur, mais j'y vais.",
    humeur: "peur",
  },
];

/** Ce que dit le pigeon. */
export const DIT = {
  attend: ["C'est pour qui ?", "Je suis en pause."],
  ami: ["Ça fait une trotte.", "Encore ?", "C'est au sixième, ça.", "On se parle plus, lui et moi.", "Il me jette du pain rassis."],
  amie: ["Ça fait une trotte.", "Encore ?", "Elle m'a bloqué."],
  part: ["À pied, donc.", "Je vole pas, c'est vulgaire.", "Cinq jours ouvrés."],
  regarde: ["Me touche pas.", "Tu m'as pas vu.", "Je suis en mission."],
  rate: ["Raté.", "Tu vises quoi ?", "Mes condoléances."],
  passe: ["Trop lent. Et je marche.", "Je repasse. Par pitié.", "Je vais finir par m'asseoir."],
  esquive: ["MA CASQUETTE !", "Mes plumes ! J'en avais besoin."],
  pris: ["LÂCHE ÇA !", "C'EST PRIVÉ !"],
  lit: ["C'est du courrier privé.", "Lis pas tout haut."],
  change: ["Oh, c'est bas.", "J'aurais fait pire.", "Joli. Très sale.", "Il va pleurer."],
  repart: ["J'ai rien vu.", "Moi, je livre."],
  arrive: ["Courrier. Un peu abîmé.", "Il a fait de la route.", "Signe. Non, laisse."],
  score: ["Même moi, j'avais vu.", "Un sur trois. Comme mes livraisons.", "Pas mal, pour un humain.", "Tu ferais un bon pigeon."],
  fin: ["Je lis jamais le courrier. Mais là.", "Moi, je livre. C'est tout."],
};

/* ------------------------------------------------------------------ Trafiquer un message écrit à la main */
const PAREIL: Record<string, string> = {
  aime: "supporte", aimes: "supportes", adore: "tolère", adoré: "brûlé", oui: "jamais", non: "évidemment", merci: "pardon", pardon: "bien fait", désolé: "ravi", désolée: "ravie", salut: "adieu", bonjour: "adieu", coucou: "adieu", bonsoir: "adieu", bravo: "dommage",
  demain: "en 2047", "aujourd'hui": "en prison", hier: "en 1998", soir: "siècle", travail: "divorce", boulot: "divorce", appart: "asile", clés: "dents", chien: "avocat", chat: "avocat", semaine: "décennie", an: "siècle", ans: "siècles", samedi: "à l'aube", dimanche: "à l'aube", vendredi: "devant le juge", lundi: "sous la pluie", mardi: "en cachette", mercredi: "tout nu", jeudi: "en pleurs", midi: "minuit", minuit: "midi", heure: "décennie", heures: "ans", minutes: "ans", minute: "vie",
  bien: "mal", mal: "bien", bon: "louche", bonne: "louche", beau: "suspect", belle: "suspecte", super: "gênant", génial: "illégal", toujours: "rarement", jamais: "enfin", très: "à peine", trop: "presque", vraiment: "soi-disant", tout: "rien", rien: "tout",
  manger: "témoigner", mange: "témoigne", boire: "avouer", venir: "ramper", viens: "rampe", venez: "rampez", passe: "rampe", passer: "ramper", jouer: "perdre", joue: "perds", voir: "éviter", vois: "évite", voit: "évite", dormir: "pleurer", dors: "pleures", appelle: "dénonce", appeler: "dénoncer", rends: "mange", rend: "mange", rendre: "manger", apporte: "vole", ramène: "vole", prends: "vole", donne: "lèche", gagné: "triché", perdu: "pleuré", gagner: "tricher", foot: "tricot", match: "procès", bière: "tisane", pizza: "convocation", resto: "tribunal", restaurant: "tribunal", maison: "cave", fête: "réunion", soirée: "garde à vue", café: "sédatif", film: "constat", vacances: "obsèques", amour: "loyer", ami: "témoin", amis: "témoins", mère: "comptable", sœur: "comptable", frère: "notaire", père: "notaire", argent: "slip", voiture: "trottinette", train: "poney", cadeau: "parpaing", anniversaire: "divorce", bisous: "cordialement", bisou: "cordialement", tranquille: "en garde à vue", avant: "après", après: "avant", moi: "ta mère", toi: "le voisin", bientôt: "au tribunal", vite: "à genoux", ensemble: "chacun chez soi",
};
const MASCULIN = ["parpaing", "notaire", "slip", "poney", "divorce"];
const FEMININ = ["moustache", "dette", "comptable", "perruque", "amende"];
const PLURIEL = ["dettes", "aveux", "varices", "témoins", "puces"];
/** Les jours, après « à », « de », « pour »… */
const JOURS = /^(demain|hier|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)$/;
const ADJECTIF = /^(nouveau|nouvelle|nouvel|petite?s?|grande?s?|gros|grosse|vieux|vieille|premi[eè]re?|derni[eè]re?|autres?|même)$/;
const APARTES = ["(hélas)", "(soi-disant)", "(entre guillemets)"];
const VERBES: Record<string, string[]> = { je: ["regrette", "nie", "revends"], "j'": ["avoue", "oublie"], tu: ["ronfles", "rembourses", "mens"], on: ["avoue", "nie", "rampe"], il: ["ronfle", "nie"], elle: ["ronfle", "nie"] };

/** Coupe un message en mots ; la ponctuation reste collée au mot d'avant. */
export const couper = (texte: string) => texte.replace(/\s+([?!.,;:…]+)/g, "\u00a0$1").replace(/[’]/g, "'").trim().split(/[ \t\n]+/).filter(Boolean);

/** Trois mots changés dans un message quelconque : d'abord ceux qu'on sait trahir, puis selon le petit mot qui précède. */
export function trafiquer(mots: string[], hasard = Math.random): { i: number; mot: string }[] {
  const essais: { i: number; mot: string; force: number }[] = [];
  const tirer = (l: string[]) => l[Math.floor(hasard() * l.length)];
  mots.forEach((brut, i) => {
    const [, debut, coeur, fin] = brut.match(/^((?:[cdjlmnstCDJLMNST]|[Qq]u)')?(.*?)([\u00a0?!.,;:…]*)$/) ?? [];
    if (!coeur) return;
    const petit = coeur.toLowerCase();
    const avant = (debut || (i ? mots[i - 1] : "")).toLowerCase();
    const majuscule = coeur[0] !== coeur[0].toLowerCase();
    const garder = (mot: string, force: number) => {
      // « l'amour » devient « le loyer » : le petit mot élidé suit.
      const voyelle = /^[aeiouyhéèêàâîôûœ]/.test(mot);
      const tete = debut ? (voyelle ? debut : ({ "l'": "le ", "d'": "de ", "j'": "je ", "m'": "me ", "t'": "te ", "s'": "se ", "n'": "ne ", "c'": "ce ", "qu'": "que " }[debut.toLowerCase()] ?? debut)) : "";
      const neuf = tete + mot;
      essais.push({ i, mot: (majuscule || (debut && debut[0] !== debut[0].toLowerCase()) ? neuf[0].toUpperCase() + neuf.slice(1) : neuf) + fin, force });
    };
    if (ADJECTIF.test(petit)) return;
    if (JOURS.test(petit) && (/^(de|pour|dès|depuis|avant|après)$/.test(avant) || /à$/.test(avant))) garder("Noël 2047", 3 + hasard());
    else if (petit === "soir" && avant !== "ce") return;
    else if (Object.hasOwn(PAREIL, petit)) garder(PAREIL[petit], 3 + hasard());
    else if (petit.length > 2 && /^(le|un|mon|ton|son|ce|du|au)$/.test(avant)) garder(tirer(MASCULIN), 2 + hasard());
    else if (petit.length > 2 && /^(la|une|ma|ta|sa|cette)$/.test(avant)) garder(tirer(FEMININ), 2 + hasard());
    else if (petit.length > 2 && /^(les|des|mes|tes|ses|ces|nos|vos)$/.test(avant)) garder(tirer(PLURIEL), 2 + hasard());
    else if (!(debut && !/^j'$/i.test(debut)) && VERBES[avant] && !/^(ne|me|te|se|y|en|suis|es|est|sont|ai|as|a|vais|vas|va|peux|peut|veux|veut|dois|doit|sais|sait|m'.*|t'.*|la|le|les|lui)$/.test(petit)) garder(tirer(VERBES[avant]), 1.5 + hasard());
    else if (/(er|ir|re)$/.test(petit) && petit.length > 4 && !/^(hier|encore|cher|dernier|premier|notre|votre|autre|être|heure)$/.test(petit)) garder(tirer(["avouer", "ramper", "ronfler"]), 1.4 + hasard());
    else if (i === mots.length - 1 && petit.length > 2) essais.push({ i, mot: `${debut ?? ""}${coeur}, paraît-il${fin || "."}`, force: 1 });
    else if (petit.length > 3) essais.push({ i, mot: `${debut ?? ""}${coeur} ${APARTES[i % 3]}${fin}`, force: hasard() * 0.5 });
  });
  return essais.sort((a, b) => b.force - a.force).slice(0, 3);
}
