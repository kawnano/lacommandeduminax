/** Ce qu'ils disent : court, de mauvaise foi, jamais utile. */
import type { NomExpression } from "@/lib/expressions";

export type Reaction = { humeur: NomExpression; texte: string; acte?: "decale" | "saute" | "tourne" };
export const REACTIONS: Record<string, Reaction[]> = {
  gobelin: [{ humeur: "fier", texte: "On ne touche pas un roi." }, { humeur: "boude", texte: "Ce siège est un trône.", acte: "tourne" }, { humeur: "malicieux", texte: "Je descends quand je veux. C'est mon bus." }],
  chat: [{ humeur: "blase", texte: "Une caresse. Pas deux." }, { humeur: "suspicieux", texte: "J'ai dit pas deux.", acte: "decale" }, { humeur: "content", texte: "Rrr. Non. Rien." }],
  parrain: [{ humeur: "blase", texte: "Tu me touches. Pourquoi ?" }, { humeur: "malicieux", texte: "Un service t'a été rendu. Assieds-toi." }, { humeur: "suspicieux", texte: "Je connais ton arrêt." }],
  randonneur: [{ humeur: "sourire", texte: "À pied, on y serait déjà." }, { humeur: "pensif", texte: "C'est un raccourci. Fais-moi confiance." }, { humeur: "inquiet", texte: "J'ai lu la carte à l'envers." }],
  coureur: [{ humeur: "defi", texte: "On perd 5-0, mais on domine." }, { humeur: "colere", texte: "Il y avait hors-jeu. Point.", acte: "saute" }, { humeur: "malicieux", texte: "Ta place, je la rachète le double." }],
  gorille: [{ humeur: "attendri", texte: "Doucement. Je suis fragile." }, { humeur: "effort", texte: "Si je lâche la barre, le bus tombe." }, { humeur: "sourire", texte: "J'ai une banane. Je dis ça comme ça." }],
  ours: [{ humeur: "baille", texte: "Réveille-moi au printemps." }, { humeur: "boude", texte: "Je me décale. C'est un effort.", acte: "decale" }, { humeur: "fatigue", texte: "Six mois de sommeil. C'est un minimum." }],
  durag: [{ humeur: "suspicieux", texte: "Qui t'envoie ?" }, { humeur: "siffle", texte: "On s'est jamais vus.", acte: "tourne" }, { humeur: "malicieux", texte: "J'ai rien. Et c'est pas cher." }],
  fee: [{ humeur: "sourire", texte: "J'avais prévu ce geste." }, { humeur: "pensif", texte: "Arrivée estimée : trop tard." }, { humeur: "malicieux", texte: "Je ne dors pas. Je note." }],
  nain: [{ humeur: "baille", texte: "Encore un arrêt. Un seul." }, { humeur: "fier", texte: "Je ne dors pas. Je surveille." }, { humeur: "content", texte: "On est bien, là." }],
  rat: [{ humeur: "inquiet", texte: "J'ai un ticket. Quelque part. En principe." }, { humeur: "siffle", texte: "Regarde ailleurs. Merci.", acte: "tourne" }],
  controleur: [{ humeur: "suspicieux", texte: "On ne touche pas l'uniforme." }],
};
export const SURSAUTS = ["Hein ? Quoi ? Présent !", "C'est pas moi !", "J'ai pas dormi.", "On est où ?", "Je réfléchissais !", "Cinq minutes, maman."];
export const RANCUNES = ["Je m'en souviendrai.", "C'était un beau rêve. On gagnait.", "Tu dors jamais, toi ?", "Je note l'heure."];
export const MON_ARRET = "C'est mon arrêt !";
export const EXCUSES: Record<string, string> = {
  gobelin: "Un roi ne composte pas.",
  chat: "Les chats voyagent gratis.",
  parrain: "Demande au chauffeur qui je suis.",
  randonneur: "D'habitude, je marche.",
  coureur: "Je suis en prêt. Voyez avec mon club.",
  gorille: "Je l'ai mangé.",
  ours: "Il hiberne.",
  durag: "Un ticket ? J'en vends.",
  fee: "Votre machine m'a déjà validée.",
  nain: "Je l'avais hier.",
};
export const VOISINS = ["Y a sept autres places.", "Fais comme chez toi.", "Pas l'accoudoir."];
export const FAUX_ARRETS = ["C'était qui ?", "Bravo.", "On avait dit direct."];
export const ENCORE = ["On a compris.", "Il est rouge, il est rouge.", "Ça ne va pas plus vite."];
export const BONSOIRS = ["Bonne nuit, les vaincus.", "Je dormirai au travail.", "On remet ça demain ?", "Dis pas l'heure à ma mère.", "Allez, j'ai une réunion dans deux heures."];
