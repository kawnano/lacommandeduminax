/** Ce que chaque figurine dit devant le coffre : une promesse de partager, ou l'annonce d'un vol. Le caractère change, jamais le sens. */
import type { Acte } from "./regles";

export const PAROLES: Record<string, Record<Acte, readonly string[]>> = {
  nain: {
    partager: ["Je partage. Juré sur ma barbe.", "Je partage. Je n'atteins même pas le coffre.", "On partage. Et on se dépêche.", "Je partage, au gramme près."],
    voler: ["Je vole. J'ai apporté un escabeau.", "Tout est à moi. La mine aussi.", "Je vole. Petit coffre, grandes ambitions."],
  },
  gobelin: {
    partager: ["Le Roi partage. C'est historique.", "Je partage. Une fois par règne.", "Mon or est votre or. Ce soir.", "Je partage. Notez-le quelque part."],
    voler: ["Je vole. Un roi ne demande pas.", "Tout est à moi. Merci d'être venus.", "Je prends tout. C'est la loi. La mienne."],
  },
  chat: {
    partager: ["Je partage. J'ai déjà mangé.", "Je partage, un œil ouvert.", "Miaou. Ça veut dire je partage.", "Je partage. L'or, c'est froid pour dormir."],
    voler: ["Je vole. Et je ne m'excuse pas.", "Je vole, puis je dors dessus.", "Je pousse le coffre de la table."],
  },
  parrain: {
    partager: ["On partage. C'est la famille.", "Je partage. Tu me connais.", "Je partage. N'en parlons plus.", "Je partage. Tu me rendras ça un jour."],
    voler: ["Je vole. Vous n'avez rien vu.", "Je prends tout. C'est une offre.", "Je vole. Et on reste amis."],
  },
  randonneur: {
    partager: ["Je partage, comme en refuge.", "Je partage. Mon sac est déjà plein.", "Je partage. Il y a des barres de céréales ?", "Je partage. L'or, ça pèse en montée."],
    voler: ["Je vole. J'ai repéré un sentier.", "Je vole, et je pars à pied.", "Je prends tout. Il me reste une poche."],
  },
  coureur: {
    partager: ["Je partage. C'est dans mon contrat.", "Je partage. Zéro clause cachée.", "Je partage, transfert gratuit.", "Je partage. J'ai deux clubs dessus."],
    voler: ["Je vole. Le mercato est ouvert.", "Je prends tout, commission comprise.", "Je vole. L'offre expire à minuit."],
  },
  gorille: {
    partager: ["Je partage. Calmement.", "Partager, c'est du sport.", "Je partage. J'ai déjà assez à porter.", "Je partage. Une part normale. La mienne."],
    voler: ["Je vole. Quelqu'un est contre ?", "Je soulève le coffre entier.", "Je vole. Trois séries de dix pièces."],
  },
  ours: {
    partager: ["Je partage. Câlin compris.", "Je partage. Je vous aime.", "Je partage, sauf le miel.", "Je partage. On se tient la main ?"],
    voler: ["Je vole. Pardon d'avance.", "Je vole. C'est pour l'hiver.", "Je prends tout. Avec tendresse."],
  },
  durag: {
    partager: ["Je partage. Regarde mes mains.", "Je partage. Tranquille.", "Je partage, sans reçu.", "Je partage. Tu vérifies ? Tu as raison."],
    voler: ["Je vole. Rien de personnel.", "Je prends tout. C'est les affaires.", "Je vole. Tu voulais la vérité."],
  },
};
