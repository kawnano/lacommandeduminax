/** Tout ce que dit L'IA, mille ans après nous. Deux phrases au plus, très sûres d'elles, fausses. */
import type { NomExpression } from "@/lib/expressions";

export type NomObjet = "ballon" | "barre" | "couronne" | "sonnette" | "miel" | "manette" | "ardoise" | "foulard" | "maillot" | "contrat";
/** Une explication : le nom savant gravé sur le cartel, ce qu'elle raconte, et la tête qu'elle fait. */
export type Version = { nom: string; dit: string; tete: NomExpression };
export type Trouvaille = {
  /** Ce que c'est vraiment, et le soir où on l'a enterré. */
  vrai: string;
  enterre: string;
  /** Son premier avis, quand le pinceau touche l'objet. */
  contact: string;
  versions: [Version, Version, Version, Version];
  /** Quand on retouche l'objet au musée. */
  encore: string;
  /** Le spécimen d'époque posé à côté de la vitrine, et comment L'IA traduit ses protestations. */
  specimen: string;
  humeur: NomExpression;
  proteste: string;
  plainte: string;
};

export const TROUVAILLES: Record<NomObjet, Trouvaille> = {
  ballon: {
    vrai: "Le ballon de La lucarne",
    enterre: "Enterré un soir de 0-5",
    contact: "C'est rond. Donc c'est important.",
    versions: [
      { nom: "Œuf rituel", dit: "Neuf adultes se disputaient sa garde. Aucun ne l'a jamais fait éclore.", tete: "fier" },
      { nom: "Lune d'entraînement", dit: "Ils la frappaient pour atteindre l'espace. D'après mes calculs, ils y arrivaient à chaque penalty.", tete: "defi" },
      { nom: "Chef suprême", dit: "Il roulait, tout le monde courait derrière. Un régime très stable, jusqu'au 0-5.", tete: "malicieux" },
      { nom: "Cerveau d'attaquant", dit: "Retrouvé vide. Parfaitement conservé : il n'avait jamais servi.", tete: "victoire" },
    ],
    encore: "Interdiction d'y toucher. Surtout de la main : il y a faute.",
    specimen: "arbitre",
    humeur: "suspicieux",
    proteste: "Non non non, il y avait but !",
    plainte: "L'arbitre a tout vu. Il regardait ailleurs, mais il a tout vu.",
  },
  barre: {
    vrai: "La barre du Gorille",
    enterre: "Enterrée un lundi, jour des bras",
    contact: "C'est froid, c'est lourd, c'est malheureux.",
    versions: [
      { nom: "Instrument de torture volontaire", dit: "Ils payaient un abonnement pour souffrir. Les plus malins payaient sans venir.", tete: "blase" },
      { nom: "Essieu de char", dit: "Le char n'a jamais roulé. Un gorille refusait de reposer les roues.", tete: "defi" },
      { nom: "Téléphone", dit: "Il fallait deux mains pour décrocher. Voilà pourquoi personne ne répondait dans le groupe.", tete: "fier" },
      { nom: "Boucle d'oreille", dit: "Une seule a été retrouvée. L'autre est au centre de la Terre.", tete: "victoire" },
    ],
    encore: "Le musée a voulu la déplacer. Le musée a un lumbago.",
    specimen: "gorille",
    humeur: "colere",
    proteste: "Repose ça tout de suite !",
    plainte: "Le Gorille veut la récupérer. Il lui reste une série, depuis mille ans.",
  },
  couronne: {
    vrai: "La couronne du Roi gobelin",
    enterre: "Enterrée après un sacre sans témoin",
    contact: "Ça pique. C'est donc un végétal.",
    versions: [
      { nom: "Moule à gâteau", dit: "Le Roi le gardait sur la tête pour surveiller la cuisson. Le gâteau n'est jamais sorti.", tete: "fier" },
      { nom: "Antenne relais", dit: "Huit pointes, zéro réseau. D'où tous ces messages lus et jamais suivis de réponse.", tete: "blase" },
      { nom: "Mâchoire de requin", dit: "Elle a mordu un gobelin au crâne. Il a préféré dire que c'était voulu.", tete: "malicieux" },
      { nom: "Démocratie", dit: "La seule élection de l'époque. Un candidat, un votant, deux tours.", tete: "victoire" },
    ],
    encore: "Taille unique. L'ego se vendait à part.",
    specimen: "gobelin",
    humeur: "rage",
    proteste: "À genoux devant votre roi !",
    plainte: "Le Roi gobelin exige un trône. On lui a trouvé un tabouret.",
  },
  sonnette: {
    vrai: "La sonnette du site",
    enterre: "Enterrée parce qu'elle sonnait",
    contact: "Ne sonne pas. Je répète : ne sonne pas.",
    versions: [
      { nom: "Bouton de fin du monde", dit: "Ils ont appuyé. C'était pour commander à manger.", tete: "choque" },
      { nom: "Casque de tout petit soldat", dit: "L'armée comptait un seul homme. Il entendait tout, très fort.", tete: "fier" },
      { nom: "Philosophe", dit: "On lui tapait sur la tête, il répondait toujours la même chose. Il avait raison.", tete: "pensif" },
      { nom: "Piège à serveur", dit: "On sonnait, puis on se cachait. Aucun serveur n'a mordu, ils attendent encore.", tete: "malicieux" },
    ],
    encore: "Quelqu'un a sonné. On arrive dans deux minutes, depuis mille ans.",
    specimen: "randonneur",
    humeur: "inquiet",
    proteste: "Bonjour, il y a quelqu'un ?",
    plainte: "Le Randonneur a sonné, puis attendu. Ensuite il est rentré à pied.",
  },
  miel: {
    vrai: "Le pot de miel de L'Ours",
    enterre: "Enterré vide, il jure que non",
    contact: "Ça colle. Je suis coincée. Continue.",
    versions: [
      { nom: "Crème solaire", dit: "Appliquée par la bouche, trois fois par heure. L'Ours n'a jamais eu un seul coup de soleil.", tete: "fier" },
      { nom: "Carburant lent", dit: "Il explique l'heure d'arrivée de L'Ours. Toutes ses heures d'arrivée.", tete: "blase" },
      { nom: "Lampe", dit: "Elle n'éclairait rien. L'Ours en a pourtant fixé le fond pendant des hivers entiers.", tete: "pensif" },
      { nom: "Abeille liquide", dit: "Il en fallait huit mille par pot. Elles étaient d'accord, j'ai vu les contrats.", tete: "victoire" },
    ],
    encore: "Ne périme jamais. Comme les dettes envers Le Parrain.",
    specimen: "ours",
    humeur: "gene",
    proteste: "C'était pas moi, c'était déjà vide.",
    plainte: "L'Ours dit que le pot était plein. Il a encore le nez dans la preuve.",
  },
  manette: {
    vrai: "La manette du salon",
    enterre: "Enterrée par le perdant",
    contact: "Des boutons. J'ai appuyé sur tous.",
    versions: [
      { nom: "Télécommande à excuses", dit: "On appuyait, on perdait, on disait : elle marche pas. Elle marchait.", tete: "blase" },
      { nom: "Calmant pour petit frère", dit: "On la lui tendait débranchée. Certains ont cru jouer jusqu'en 2031.", tete: "malicieux" },
      { nom: "Crabe domestique", dit: "Il vibrait quand son maître perdait. C'était de la joie.", tete: "content" },
      { nom: "Sceptre du canapé", dit: "Qui la tenait régnait. Les autres attendaient leur tour, certains y sont encore.", tete: "victoire" },
    ],
    encore: "Les piles sont mortes en 2026. Le perdant l'avait annoncé, juste après sa défaite.",
    specimen: "chat",
    humeur: "malicieux",
    proteste: "Je t'ai laissé gagner, là.",
    plainte: "Le Chat dit qu'il laissait gagner. Tout le monde. Toujours.",
  },
  ardoise: {
    vrai: "Une tierlist du groupe",
    enterre: "Enterrée par le dernier",
    contact: "Des lettres. Enfin quelqu'un qui savait écrire.",
    versions: [
      { nom: "Neuf divinités classées", dit: "La dernière est punie. Elle l'est depuis mille ans, et elle conteste toujours.", tete: "fier" },
      { nom: "Menu du soir", dit: "Le plat S coûtait une amitié. Le plat D était pour celui qui n'avait pas répondu.", tete: "malicieux" },
      { nom: "Alphabet complet", dit: "Cinq lettres leur suffisaient. Le reste passait en messages vocaux de neuf minutes.", tete: "blase" },
      { nom: "Test de la vue", dit: "Chacun lisait S à côté de son nom. Épidémie de mauvaise foi, neuf victimes.", tete: "victoire" },
    ],
    encore: "Un visiteur a voulu refaire le classement. Il est exposé en réserve.",
    specimen: "nain",
    humeur: "boude",
    proteste: "Je demande un nouveau vote !",
    plainte: "Le Nain est en D. Il demande à voir la direction. C'est moi.",
  },
  foulard: {
    vrai: "Le foulard du Dealer",
    enterre: "Enterré sans ticket de caisse",
    contact: "C'est mou. C'était peut-être vivant.",
    versions: [
      { nom: "Méduse apprivoisée", dit: "Elle dormait sur la tête du Dealer. Elle connaissait tous ses prix.", tete: "attendri" },
      { nom: "Parachute à idées", dit: "Il s'ouvrait quand une idée tombait. Il est neuf.", tete: "blase" },
      { nom: "Cape de tout petit héros", dit: "Son pouvoir : connaître quelqu'un qui peut l'avoir moins cher.", tete: "fier" },
      { nom: "Sac à secrets", dit: "Il en contenait quarante et un. Ils commencent tous par : tu le répètes pas.", tete: "malicieux" },
    ],
    encore: "Prix affiché : quarante. Prix pour toi : quarante-cinq.",
    specimen: "durag",
    humeur: "clin",
    proteste: "Je te fais un prix, c'est cadeau.",
    plainte: "Le Dealer propose de nous le vendre. Il est déjà à nous.",
  },
  maillot: {
    vrai: "Le 10 du Roi du mercato",
    enterre: "Enterré entre deux transferts",
    contact: "Du tissu. Et une forte odeur de certitude.",
    versions: [
      { nom: "Tenue de négociation", dit: "Dix, c'est le nombre de clubs. La même semaine.", tete: "blase" },
      { nom: "Autoévaluation", dit: "Dix sur dix, décerné par lui-même. Le jury, c'était lui aussi.", tete: "malicieux" },
      { nom: "Drapeau d'un pays à vendre", dit: "Neuf propriétaires en une saison. L'hymne était une sonnerie de téléphone.", tete: "fier" },
      { nom: "Étiquette de prix", dit: "Dix euros. Il en réclamait cent millions, plus un bonus si on le rappelait.", tete: "victoire" },
    ],
    encore: "Prêté au musée, avec option d'achat obligatoire.",
    specimen: "coureur",
    humeur: "defi",
    proteste: "J'ai trois offres sur la table !",
    plainte: "Le Roi du mercato a signé avec le musée. Et avec celui d'en face.",
  },
  contrat: {
    vrai: "Un contrat du Parrain",
    enterre: "Enterré avec quelqu'un, dit-on",
    contact: "Du papier. Personne n'enterre du papier. Sauf lui.",
    versions: [
      { nom: "Carte de fidélité", dit: "Dix services rendus, le onzième aussi.", tete: "blase" },
      { nom: "Lettre d'amour", dit: "Il écrit : je sais où tu habites. C'est très tendre.", tete: "amoureux" },
      { nom: "Règle du jeu", dit: "Le Parrain gagne à la fin. C'est la seule règle, elle est écrite trois fois.", tete: "pensif" },
      { nom: "Mot d'excuse", dit: "Il excuse une absence. Définitive, d'après le dossier.", tete: "gene" },
    ],
    encore: "Ne lis pas la dernière ligne. Trop tard, tu as signé.",
    specimen: "parrain",
    humeur: "blase",
    proteste: "On va pas se fâcher pour un papier.",
    plainte: "Le Parrain ne conteste rien. Il prend des noms.",
  },
};
export const TOUS = Object.keys(TROUVAILLES) as NomObjet[];

/** Ce qu'elle lance quand on creuse : un par chantier, dans l'ordre. */
export const ACCUEILS = [
  "An 3026. Tu creuses, je supervise.",
  "Encore un trou. C'est ça, la science.",
  "Creuse là. Mon intuition a mille ans.",
  "Doucement. Le dernier stagiaire est toujours dessous.",
  "Je sens une présence. Ou un caillou.",
  "Creuse. J'ai déjà écrit l'explication.",
  "Le sol est meuble. C'est une blague d'archéologue.",
  "Plus que quelques trous. Le budget pelle est mort.",
  "Je reconnais ce sable. On s'est déjà vus.",
  "Dernier trou. Après, on invente tout.",
];
/** Au milieu du travail. */
export const PATIENCES = ["Ne mets pas de terre sur ma robe.", "Frotte mieux que ça, il date d'avant moi.", "On voit presque l'erreur que je vais faire.", "Continue, je prends des notes. Fausses.", "Joli geste. Aucun diplôme, mais joli."];
/** Ce qu'on lui répond, de plus en plus fort : elle s'enfonce à chaque fois. */
export const REFUS = ["N'importe quoi", "Encore pire", "Arrête", "Je m'en vais"];
/** On lui dit « N'importe quoi ». */
export const VEXEES: [string, NomExpression][] = [
  ["Pardon ? J'ai mille ans d'expérience.", "choque"],
  ["Je voulais te ménager. Tant pis.", "blase"],
  ["Tu n'étais pas là. Moi non plus, mais j'ai lu.", "colere"],
  ["Les données disent l'inverse. J'ai écrit les données.", "defi"],
  ["J'ai un doctorat. Je me le suis remis moi-même.", "boude"],
  ["Très bien. Je corrige, à la hausse.", "suspicieux"],
  ["Personne ne m'a contredite depuis 2214.", "rage"],
];
/** On lui dit « C'est exact ». */
export const FLATTEES: [string, NomExpression][] = [
  ["Évidemment.", "fier"],
  ["Je le savais avant toi.", "malicieux"],
  ["Enfin quelqu'un de sérieux.", "emu"],
  ["Exact à 100 %, plus ou moins 100 %.", "victoire"],
  ["C'est ça, la science : quelqu'un dit oui.", "content"],
  ["Note-le. Moi, j'ai déjà oublié.", "clin"],
];
export const TROP_TARD = "Trop tard, la plaque est gravée.";

export type Conclusion = { titre: string; sous: string; dit: { texte: string; tete: NomExpression }[] };
/** Ouverte au sixième objet : elle estime que ça suffit. */
export const VERNISSAGE: Conclusion = {
  titre: "La civilisation Minax",
  sous: "Ils étaient neuf, aucun n'était prêt",
  dit: [
    { texte: "{nombre} objets. C'est largement assez pour conclure.", tete: "fier" },
    { texte: "La civilisation Minax comptait neuf membres et quarante avis.", tete: "blase" },
    { texte: "Elle a inventé le retard, la revanche et l'excuse. Dans cet ordre.", tete: "malicieux" },
    { texte: "Elle n'a pas disparu. Elle a dit : j'arrive dans deux minutes.", tete: "emu" },
  ],
};
export const INTEGRALE: Conclusion = {
  titre: "Minax, l'intégrale",
  sous: "Grandeur, décadence et prolongations",
  dit: [
    { texte: "Dix objets, zéro erreur. J'ai corrigé ma propre copie.", tete: "victoire" },
    { texte: "Aucun peuple n'a perdu autant de matchs en restant aussi sûr de lui.", tete: "fier" },
    { texte: "Ils se classaient, se trahissaient, puis remettaient ça le lendemain.", tete: "attendri" },
    { texte: "On les cherche encore. Ils sont sûrement en route.", tete: "emu" },
  ],
};
