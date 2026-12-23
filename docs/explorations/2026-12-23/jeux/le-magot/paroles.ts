/** Ce que chacun dit, à sa façon. `{x}` : un autre pirate (« le Chat », « l'Ours »). */
import { surnomDansPhrase } from "@/lib/bande";
import type { IdPirate } from "./regles";

type Voix = { partager: readonly string[]; voler: readonly string[]; surveiller: readonly string[]; toi: readonly string[]; accuser: readonly string[]; accuserToi: readonly string[] };
const VOIX: Record<IdPirate, Voix> = {
  nain: {
    partager: ["Je partage, promis", "Moi, je suis réglo", "On partage, tranquille"],
    voler: ["Je prends tout, désolé"],
    surveiller: ["Je garde un œil sur {x}", "{X}, je te vois"],
    toi: ["Toi, je te vois venir"],
    accuser: ["Je partage. {X}, non.", "C'est {x}, le voleur"],
    accuserToi: ["Je partage. Et toi ?"],
  },
  gobelin: {
    partager: ["Le Roi partage. Oui, oui.", "Un roi ne vole pas", "Je partage, sujets !"],
    voler: ["Tout pour le Roi !"],
    surveiller: ["Gardes, sur {x} !", "Le Roi surveille {x}"],
    toi: ["Toi, à genoux, je te surveille"],
    accuser: ["Arrêtez {x} !", "{X} complote, moi non"],
    accuserToi: ["Toi, tu complotes"],
  },
  chat: {
    partager: ["Moi, voler ? Jamais", "Je partage, évidemment", "Miaou. On partage."],
    voler: ["Je croque tout"],
    surveiller: ["Je guette {x}", "Un œil ouvert sur {x}"],
    toi: ["Toi, je te guette"],
    accuser: ["Pas moi. {X}, oui.", "Ça sent {x}, ce vol"],
    accuserToi: ["C'est toi qui voles, pas moi"],
  },
  parrain: {
    partager: ["Tu as ma parole", "La famille partage", "On est entre gens bien"],
    voler: ["Ce coffre est à moi"],
    surveiller: ["Mes hommes suivent {x}", "J'ai {x} à l'œil"],
    toi: ["Je sais où tu dors"],
    accuser: ["{X} m'a déçu", "Je partage. Suivez {x}."],
    accuserToi: ["Ne me déçois pas"],
  },
  ours: {
    partager: ["On partage, les amis ?", "Moi, je veux juste du miel", "Je partage, câlin"],
    voler: ["J'ai faim, je prends tout"],
    surveiller: ["Je m'assois à côté de {x}", "Je surveille {x}, pardon"],
    toi: ["Je te surveille, pardon"],
    accuser: ["{X} me fait peur", "Je partage. {X}, je sais pas."],
    accuserToi: ["Tu vas pas voler, hein ?"],
  },
  coureur: {
    partager: ["Fair-play, je partage", "Je joue collectif", "Passe décisive : je partage"],
    voler: ["Je pars en contre-attaque"],
    surveiller: ["Marquage serré sur {x}", "Je colle {x}"],
    toi: ["Toi, marquage serré"],
    accuser: ["Carton pour {x} !", "{X} est hors-jeu"],
    accuserToi: ["Toi, tu es hors-jeu"],
  },
  gorille: {
    partager: ["Je partage. Point.", "Je partage. Toi aussi.", "Je suis un gentil, moi"],
    voler: ["Je prends. Qui m'arrête ?"],
    surveiller: ["{X} bouge, je cogne", "Je bloque {x}"],
    toi: ["Tu bouges, je cogne"],
    accuser: ["Je partage. {X} va voler.", "J'aime pas la tête de {x}"],
    accuserToi: ["J'aime pas ta tête"],
  },
  randonneur: {
    partager: ["Je partage, c'est plus sage", "L'IA conseille de partager", "On avance ensemble"],
    voler: ["L'IA dit : vole tout"],
    surveiller: ["L'IA suit {x} à la trace", "Je surveille {x}"],
    toi: ["L'IA te suit à la trace"],
    accuser: ["L'IA dit : {x}, 87 %", "{X} s'égare, je crois"],
    accuserToi: ["L'IA dit : toi, 87 %"],
  },
  durag: {
    partager: ["Tranquille, je partage", "Zéro embrouille", "Tu me connais, je partage"],
    voler: ["Je ramasse tout, merci"],
    surveiller: ["Je lâche pas {x}", "{X}, je te calcule"],
    toi: ["Toi, je te lâche pas"],
    accuser: ["{X} prépare un coup", "Je partage. {X}, tu triches."],
    accuserToi: ["Toi, tu prépares un coup"],
  },
};
/** Plusieurs voisins disent la même chose d'une seule voix ; la première sert quand personne n'a encore promis. */
export const ENSEMBLE = ["Nous, on partage", "Pareil, on partage", "On partage aussi"];

/** `vers` : celui dont on parle (0 : la personne qui joue). `h` : un nombre de 0 à 1. */
export function dire(id: IdPirate, quoi: "partager" | "voler" | "surveiller" | "accuser", vers: { qui: number; id: string } | null, h: number): string {
  const v = VOIX[id];
  const choix = vers?.qui === 0 ? (quoi === "accuser" ? v.accuserToi : v.toi) : v[quoi];
  const texte = choix[Math.floor(h * choix.length) % choix.length];
  if (!vers) return texte;
  // L'article ne se sépare pas de son nom au bout d'une ligne.
  const nom = surnomDansPhrase(vers.id).replace(/^le /, "le\u00a0");
  return texte
    .replace(/de \{x\}/g, surnomDansPhrase(vers.id, { de: "de " }))
    .replaceAll("{x}", nom)
    .replaceAll("{X}", nom.charAt(0).toUpperCase() + nom.slice(1));
}
