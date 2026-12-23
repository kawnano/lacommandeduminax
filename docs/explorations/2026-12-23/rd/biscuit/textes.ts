/**
 * Les papiers du biscuit. Chaque papier va par deux : ce que lit la personne visée (`devant`), et ce que lit son complice (`dos`).
 * Les textes citent les figurines entre accolades : {c} « l'Ours », {C} « L'Ours », {à} « à l'Ours », {de} « de l'Ours »
 * (et {b}, {B}, {à b} pour une deuxième).
 */
import { surnomDe } from "@/lib/bande";

export const AMIS = ["coureur", "durag", "ours", "nain", "gobelin", "chat", "parrain", "randonneur", "gorille"] as const;
export type Ami = (typeof AMIS)[number];
/** La figurine de celui qui joue : assise avec les autres, jamais visée ni soupçonnée. Dans le site, ce sera celle du compte. */
export const JOUEUR: Ami = "nain";

const petit = (nom: string) => nom.charAt(0).toLowerCase() + nom.slice(1);
const formes = (qui: string) => {
  const nom = surnomDe(qui);
  const seul = nom.replace(/^Le /, "");
  const le = nom.startsWith("Le ");
  return { C: nom, c: petit(nom), à: le ? `au ${seul}` : `à ${petit(nom)}`, de: le ? `du ${seul}` : `de ${petit(nom)}` };
};
/** Met les surnoms à leur place dans un texte. */
export function citer(texte: string, a: string, b?: string) {
  const A = formes(a);
  const B = b ? formes(b) : A;
  return texte.replace(/\{(C|c|à b|à|de|b|B)\}/g, (_, k: string) => (k === "b" ? B.c : k === "B" ? B.C : k === "à b" ? B.à : A[k as "C" | "c" | "à" | "de"]));
}

/** Une façon de s'y prendre : de la plus discrète à la plus voyante. `rate` : ce qui se passe quand ça ne prend pas. */
export type Approche = { t: string; ok: string; rate: string };
export type Papier = {
  id: string;
  devant: string;
  /** La petite ligne du bas, comme sur les vrais. */
  chiffres: string;
  dos: string;
  /** Le même ordre, quand la personne visée, c'est moi. */
  surToi: string;
  approches: readonly [Approche, Approche, Approche];
  /** Quelqu'un a l'air de préparer cette prédiction-là (`louche`), et son excuse (`alibi`). Vraie ou fausse : rien ne le dit. */
  louche: string;
  alibi: string;
  /** Un deuxième air louche sur le même sujet, chez quelqu'un d'autre : un seul des deux est le bon. */
  double: readonly [louche: string, alibi: string];
  /** Comment la prédiction se réalise. Entre guillemets : quelqu'un parle. */
  arrive: readonly string[];
  aveu: string;
};

export const PAPIERS: readonly Papier[] = [
  {
    id: "gagner",
    devant: "Quelqu'un va te laisser gagner. Tu ne le sauras pas.",
    chiffres: "Tes chiffres : 5, 0, et 5 à 0.",
    dos: "Perds contre {c}. Il ne doit rien voir.",
    surToi: "Laisse-lui une victoire. Sans te trahir.",
    approches: [
      { t: "Rater un point, soupirer", ok: "« Trop fort pour toi. » Il y croit. C'est beau.", rate: "Tu as gagné sans faire exprès. Ça t'apprendra." },
      { t: "Accuser la manette", ok: "« La manette, bien sûr. » Il jubile. Bien perdu.", rate: "Il t'a prêté la sienne. Tu as gagné." },
      { t: "Poser la manette en plein match", ok: "« Tu te fiches de moi ? » Oui. Mais il a gagné.", rate: "" },
    ],
    louche: "{C} te propose une partie. Il a l'air calme. Trop calme.",
    alibi: "« Moi, calme ? Je digérais. »",
    double: ["{C} s'échauffe les pouces. Puis il bâille.", "« J'ai mal dormi. Et mal aux pouces. »"],
    arrive: ["Tu gagnes 5 à 0. Toi.", "« Bien joué », disent-ils tous. Tous."],
    aveu: "J'ai perdu exprès. Tu crois que c'était facile ?",
  },
  {
    id: "banane",
    devant: "Tu vas dire un mot que tu n'as pas choisi.",
    chiffres: "Tes chiffres : 3, 11, et 40 minutes de retard.",
    dos: "Fais dire « banane » {à}.",
    surToi: "Fais-lui dire « banane ».",
    approches: [
      { t: "Demander son fruit préféré", ok: "« Banane. » Comme ça, d'un coup. Trop facile.", rate: "« La mangue. » Si près." },
      { t: "Poser une banane sur sa chaise", ok: "« Qui a mis une banane là ? » Personne. Le destin.", rate: "Il s'est assis dessus. Sans un mot." },
      { t: "Lui dire : « Répète : banane »", ok: "« Banane. Pourquoi ? » Oui, pourquoi.", rate: "" },
    ],
    louche: "{C} demande ton fruit préféré. Il note la réponse.",
    alibi: "« C'était pour la salade de fruits. »",
    double: ["{C} cache une banane dans sa poche.", "« C'est mon goûter. Pas touche. »"],
    arrive: ["« C'est quoi, déjà, le truc long et jaune ? »", "Tu as répondu « une banane ». Quelqu'un a souri."],
    aveu: "BANANE ! Tu l'as dit ! Quatre jours que j'attends.",
  },
  {
    id: "heure",
    devant: "Tu arriveras à l'heure. Il n'y aura personne.",
    chiffres: "Tes chiffres : 19 h, 20 h, 20 h 45.",
    dos: "Fais arriver {c} à l'heure. Une fois.",
    surToi: "Fais-lui croire que c'est à 19 h. C'est à 20 h.",
    approches: [
      { t: "Lui dire une heure plus tôt", ok: "Il arrive pile à l'heure. La vraie. Il n'a rien compris.", rate: "Il a eu deux heures de retard. Il s'adapte." },
      { t: "Avancer sa pendule", ok: "Il a couru. À l'heure, et en chaussons.", rate: "Sa pendule est arrêtée depuis mars." },
      { t: "Aller le chercher chez lui", ok: "À l'heure. Sous escorte. Ça compte.", rate: "" },
    ],
    louche: "{C} te donne rendez-vous à 19 h 07. Précisément.",
    alibi: "« 19 h 07, c'est mon bus. »",
    double: ["{C} demande si ta montre marche. Deux fois.", "« La mienne retarde. Depuis 2019. »"],
    arrive: ["Tu arrives à l'heure. Il n'y a personne.", "« Mais… c'était à 20 h. »"],
    aveu: "Je t'ai menti d'une heure. C'était pour ton bien.",
  },
  {
    id: "vocal",
    devant: "Tu écouteras un vocal jusqu'au bout.",
    chiffres: "Tes chiffres : 6 minutes, 40 secondes, 0 info.",
    dos: "Fais écouter un vocal de six minutes {à}. En entier.",
    surToi: "Envoie-lui six minutes de vocal. Sur rien.",
    approches: [
      { t: "Promettre une info à la fin", ok: "Six minutes douze. La fin disait : « Bref. »", rate: "Il l'a mis en vitesse double. Ça ne compte pas." },
      { t: "Commencer par « Faut qu'on parle »", ok: "Il a écouté debout, sans respirer. Tu parlais d'une lampe.", rate: "Il a répondu : « Écris-le. »" },
      { t: "Le lancer à table, à fond", ok: "Il l'a écouté. Toi aussi. Le serveur aussi.", rate: "" },
    ],
    louche: "{C} s'isole pour parler à son téléphone. Longtemps.",
    alibi: "« Je dictais mes courses. J'ai beaucoup de courses. »",
    double: ["{C} s'éclaircit la voix. Rien ne vient.", "« J'avais avalé de travers. »"],
    arrive: ["Un vocal. Six minutes quarante.", "« Alors, pour comprendre, il faut remonter à lundi. »"],
    aveu: "Six minutes quarante. J'ai décrit une lampe.",
  },
  {
    id: "compliment",
    devant: "On te fera un compliment. Cherche l'erreur.",
    chiffres: "Tes chiffres : 1 compliment, 8 témoins.",
    dos: "Dis du bien {de}. Devant lui. Sans rire.",
    surToi: "Dis-lui du bien. En face. Sans rire.",
    approches: [
      { t: "« T'as l'air reposé »", ok: "« Merci. » Il est ému. Il a dormi quatre heures.", rate: "« Pourquoi, d'habitude non ? » Mal parti." },
      { t: "Vanter son sens de l'orientation", ok: "« Enfin quelqu'un qui le dit. » Il s'est perdu en rentrant.", rate: "Tu as ri avant la fin de la phrase." },
      { t: "Faire un discours, debout", ok: "Deux minutes. Une larme. On ne sait plus à qui.", rate: "" },
    ],
    louche: "{C} te regarde, ouvre la bouche, la referme. Trois fois.",
    alibi: "« Un noyau de litchi. C'est passé. »",
    double: ["{C} te regarde des pieds à la tête. Il approuve.", "« T'avais une étiquette qui dépassait. »"],
    arrive: ["« Franchement, heureusement que t'es là. »", "Personne n'a ri. C'est ça qui est louche."],
    aveu: "Je l'ai répété devant ma glace. Je le pensais presque.",
  },
  {
    id: "part",
    devant: "La dernière part sera pour toi. Méfie-toi.",
    chiffres: "Tes chiffres : 9 affamés, 1 ravioli.",
    dos: "Laisse la dernière part {à}. Sans soupirer.",
    surToi: "Laisse-lui la dernière part. Sans soupirer.",
    approches: [
      { t: "« J'ai plus faim »", ok: "Il l'a mangée. Ton ventre a grogné. Il a cru au métro.", rate: "Ton ventre a grogné. Il a coupé la part en deux." },
      { t: "Pousser l'assiette, doucement", ok: "Vingt minutes, quarante centimètres. Il l'a mangée.", rate: "Un autre l'a prise au passage." },
      { t: "La lui mettre dans la main", ok: "Il l'a mangée. Sans te quitter des yeux.", rate: "" },
    ],
    louche: "{C} compte les raviolis. Puis les invités. Puis toi.",
    alibi: "« J'en avais vu un tomber. »",
    double: ["{C} n'a presque rien mangé. Lui.", "« J'ai mangé avant. Et pendant. »"],
    arrive: ["Il reste un ravioli. Personne n'y touche. Personne.", "« Vas-y, prends. » Ils te regardent tous mâcher."],
    aveu: "Ce ravioli, j'en ai rêvé toute la nuit.",
  },
  {
    id: "film",
    devant: "Tu verras le film que tu avais juré d'éviter.",
    chiffres: "Tes chiffres : 2 h 40, et 14 chansons.",
    dos: "Fais regarder une comédie musicale {à}.",
    surToi: "Fais-lui voir une comédie musicale. Par la ruse.",
    approches: [
      { t: "« C'est un film de sous-marin »", ok: "« Ils chantent beaucoup, pour un sous-marin. »", rate: "« Je connais. Ils chantent. »" },
      { t: "Cacher la télécommande", ok: "Il a râlé deux chansons. Il a chanté la troisième.", rate: "Il a débranché la télé. Au mur." },
      { t: "Venir en costume", ok: "Il a tout regardé. Toi, surtout.", rate: "" },
    ],
    louche: "{C} chantonne. Quand tu arrives, il tousse.",
    alibi: "« Non mais j'ai vraiment un rhume. »",
    double: ["{C} s'est assis sur la télécommande. Il le sait.", "« Je m'assois toujours dessus. »"],
    arrive: ["« C'est un film de sous-marin. »", "Douzième minute : le capitaine chante."],
    aveu: "Le sous-marin, c'était moi. L'idée, pas le rôle.",
  },
  {
    id: "raison",
    devant: "Tu diras « t'as raison ». Devant témoins.",
    chiffres: "Tes chiffres : 1 h 10 de débat, 0 argument.",
    dos: "Fais dire « t'as raison » {à}.",
    surToi: "Fais-lui dire « t'as raison ». Note l'heure.",
    approches: [
      { t: "Défendre ce qu'il pense déjà", ok: "« T'as raison. » Il s'est arrêté net. Il a vérifié.", rate: "« J'ai raison », a-t-il dit. Nuance." },
      { t: "Sortir un faux chiffre", ok: "« 83 %, ah oui, t'as raison. » 83 % de quoi, mystère.", rate: "Il a demandé la source. Il n'y a pas de source." },
      { t: "Le supplier", ok: "« T'as raison, lève-toi, on nous regarde. »", rate: "" },
    ],
    louche: "{C} n'est pas d'accord avec toi. Sur la météo.",
    alibi: "« Il pleuvait. J'avais raison. »",
    double: ["{C} est d'accord avec toi. Sur tout. Depuis ce matin.", "« J'avais la flemme de débattre. »"],
    arrive: ["Le débat dure depuis 1 h 10. On ferme.", "« Bon… t'as raison. » C'est ta voix, ça."],
    aveu: "« T'as raison » ! J'ai noté la date et l'heure.",
  },
  {
    id: "danse",
    devant: "Tu danseras avant dimanche. Pas longtemps.",
    chiffres: "Tes chiffres : 5, 6, 7, 8.",
    dos: "Fais danser {c}. Quatre secondes suffisent.",
    surToi: "Obtiens quatre secondes de danse. Filme.",
    approches: [
      { t: "Mettre sa chanson, tout bas", ok: "Une épaule. Puis l'autre. Quatre secondes, pile.", rate: "Il a baissé le son. Il était déjà bas." },
      { t: "Crier « une araignée ! »", ok: "Quatre secondes de danse. Très rapide. Très haut.", rate: "Il l'a cherchée pour la mettre dehors. Gentiment." },
      { t: "Danser d'abord, sans musique", ok: "Il s'est levé pour t'arrêter. En rythme.", rate: "" },
    ],
    louche: "{C} fixe tes pieds. Il compte jusqu'à quatre.",
    alibi: "« T'as un lacet défait depuis mardi. »",
    double: ["{C} cherche une chanson. Il te regarde. Il cherche encore.", "« C'était pour mon réveil. »"],
    arrive: ["Ta chanson. Au rayon surgelés.", "Quatre secondes. Quelqu'un filmait."],
    aveu: "Quatre secondes. J'ai la vidéo. Et une copie.",
  },
  {
    id: "objet",
    devant: "Un objet perdu te reviendra. Un peu usé.",
    chiffres: "Tes chiffres : 2 ans, 1 câble, 0 excuse.",
    dos: "Rends {à} un truc à lui. Ne dis pas depuis quand.",
    surToi: "Rends-lui son truc. Ne dis pas depuis quand.",
    approches: [
      { t: "Le reposer là où il était", ok: "« Ah, il était là ! » Depuis deux ans, oui.", rate: "Il en a racheté un. Le même. Hier." },
      { t: "« Regarde ce que j'ai trouvé »", ok: "« Mon chargeur ! » Il t'a dit merci. Tu as encaissé.", rate: "« C'est pas à moi. » Si. C'est écrit dessus." },
      { t: "Le lui envoyer en recommandé", ok: "Il a signé. Il a ouvert. Il te regarde.", rate: "" },
    ],
    louche: "{C} arrive avec un sac. Il repart sans.",
    alibi: "« C'était la poubelle. De rien. »",
    double: ["{C} demande si t'as rien perdu, par hasard.", "« Je demande à tout le monde. C'est poli. »"],
    arrive: ["Ton chargeur est revenu. Au milieu de la table.", "« Il a toujours été là. » Non."],
    aveu: "Je l'avais depuis deux ans. Pardon pour le câble.",
  },
  {
    id: "secret",
    devant: "On te confiera un secret. Il sera faux.",
    chiffres: "Tes chiffres : 1 secret, 11 minutes.",
    dos: "Confie un faux secret {à}. Attends qu'il te revienne.",
    surToi: "Confie-lui un faux secret. Chronomètre.",
    approches: [
      { t: "« Je l'ai dit à personne »", ok: "Il t'est revenu deux heures après. Avec des détails.", rate: "Il l'a gardé pour lui. C'est vexant." },
      { t: "Le glisser pendant un but", ok: "« QUOI ? » Toute la rue est au courant.", rate: "Il n'a rien entendu. But magnifique." },
      { t: "Chuchoter très fort", ok: "Huit personnes le savent. Il en fait partie.", rate: "" },
    ],
    louche: "{C} chuchote. Il s'arrête quand tu passes.",
    alibi: "« On parlait de ton cadeau. Enfin, qu'on n'en a pas. »",
    double: ["{C} vérifie que personne n'écoute. Il te parle météo.", "« Il allait pleuvoir. C'est sensible. »"],
    arrive: ["« Tu le gardes pour toi. J'apprends l'accordéon. »", "Il n'y a pas d'accordéon. Il n'y en a jamais eu."],
    aveu: "L'accordéon, c'était faux. Tu as tenu onze minutes.",
  },
  {
    id: "photo",
    devant: "Une photo de toi va ressortir. Pas la bonne.",
    chiffres: "Tes chiffres : 2016, 1 poncho, 11 cœurs.",
    dos: "Ressors une vieille photo {de}. Au pire moment.",
    surToi: "Ressors sa pire photo. Au pire moment.",
    approches: [
      { t: "La glisser dans un livre, chez lui", ok: "Il l'a trouvée. Il a refermé le livre. Puis rouvert.", rate: "Il n'a pas ouvert le livre. Ni aucun autre." },
      { t: "« Tiens, c'est qui, ça ? »", ok: "« C'est… moi. » Le poncho aussi, c'était lui.", rate: "« Aucune idée. » Il ment très bien." },
      { t: "En faire un puzzle", ok: "Cinq cents pièces. Au poncho, il a compris.", rate: "" },
    ],
    louche: "{C} fait défiler ses photos. Il en est à 2016.",
    alibi: "« Je cherchais une recette. De 2016. »",
    double: ["{C} demande si tu as toujours ton poncho.", "« Il fait froid. Je pensais à toi. »"],
    arrive: ["Une photo dans la conversation. Toi. 2016. En poncho.", "Onze cœurs. Aucun n'est sincère."],
    aveu: "J'ai remonté huit mille photos. Le poncho les valait.",
  },
  {
    id: "tasse",
    devant: "Ta tasse ne sera jamais vide. Ne demande pas.",
    chiffres: "Tes chiffres : 6 tasses, 0 sommeil.",
    dos: "Remplis la tasse {de} cinq fois. Ni vu ni connu.",
    surToi: "Remplis sa tasse six fois. Ni vu ni connu.",
    approches: [
      { t: "Verser pendant qu'il parle", ok: "Cinq tasses. « C'est drôle, j'ai plus soif. »", rate: "Il a mis la main dessus. Sans s'arrêter de parler." },
      { t: "« Oh, un pigeon ! »", ok: "Cinq pigeons, cinq tasses. Il adore les pigeons.", rate: "Il s'est levé pour voir le pigeon." },
      { t: "Rester debout avec la théière", ok: "« Tu travailles ici ? » Cinq tasses.", rate: "" },
    ],
    louche: "{C} surveille ta tasse. Pas toi. Ta tasse.",
    alibi: "« Normal. C'est la mienne. »",
    double: ["{C} ne lâche plus la théière. À deux mains.", "« J'avais froid aux doigts. »"],
    arrive: ["Sixième tasse de thé. Tu n'as rien demandé.", "« T'avais soif, non ? » Il est 3 h, tu ne dors pas."],
    aveu: "Six tasses. Je ne sens plus mon bras.",
  },
  {
    id: "message",
    devant: "Un vieux message aura enfin sa réponse.",
    chiffres: "Tes chiffres : le 4 mars, 9 mois, 2 mots.",
    dos: "Réponds {à}. À son message de mars.",
    surToi: "Réponds à son message. Celui du 4 mars.",
    approches: [
      { t: "« Oui, ça marche »", ok: "« Qu'est-ce qui marche ? » Il a tout relu depuis mars.", rate: "Il n'a pas vu. Il répondra en mars." },
      { t: "« Désolé, j'étais sous la douche »", ok: "Neuf mois de douche. Il a demandé si ça allait.", rate: "« Quelle douche ? » Tu n'avais rien prévu." },
      { t: "Répondre à voix haute, à table", ok: "« Mardi ? Je suis libre. » C'était le 4 mars.", rate: "" },
    ],
    louche: "{C} écrit. Efface. Écrit. Ton téléphone se tait.",
    alibi: "« Je jouais aux échecs. J'ai perdu. »",
    double: ["{C} relit une vieille conversation. Il grimace.", "« J'avais envoyé un pouce. À tort. »"],
    arrive: ["Un message : « Oui carrément ! »", "Tu remontes. Ta question date du 4 mars."],
    aveu: "Neuf mois. Je voulais choisir mes mots.",
  },
  {
    id: "pardon",
    devant: "On te demandera pardon. Tu ne sauras pas pourquoi.",
    chiffres: "Tes chiffres : 1 pardon, 1 plante, 0 raison.",
    dos: "Demande pardon {à}. Ne dis jamais pourquoi.",
    surToi: "Demande-lui pardon. Ne dis jamais pourquoi.",
    approches: [
      { t: "« Désolé pour l'autre fois »", ok: "« C'est rien. » Il cherche encore quelle fois.", rate: "« Quelle fois ? » Tu as fui." },
      { t: "Lui offrir une plante", ok: "« C'est pour quoi ? » Tu as dit : « Tu sais. »", rate: "C'est sa fête. Il a cru au cadeau." },
      { t: "Un genou à terre, sous sa fenêtre", ok: "Il a dit oui. Il a mal compris la question.", rate: "" },
    ],
    louche: "{C} soupire en te voyant. Un soupir préparé.",
    alibi: "« J'ai monté trois étages. »",
    double: ["{C} dit qu'il te doit quelque chose. Il ne dit pas quoi.", "« Douze euros. Voilà. T'es content ? »"],
    arrive: ["Un mot sur ta porte : « Pardon. Vraiment. »", "Pardon de quoi ? Tu as vérifié le frigo."],
    aveu: "Je n'ai rien fait. C'est ça, la mission.",
  },
];

/** Des airs louches sans aucun rapport, et leur excuse, un jour ou deux après. */
export const FAUSSES_PISTES: readonly (readonly [louche: string, alibi: string])[] = [
  ["{C} plie sa serviette. La déplie. Te regarde.", "« Je fais un cygne. Laisse-moi. »"],
  ["{C} change de sujet quand tu arrives.", "« On cherchait ta date d'anniversaire. Personne ne l'a. »"],
  ["{C} rit tout seul. Il s'arrête quand tu te retournes.", "« J'ai enfin compris la blague de mardi. »"],
  ["{C} relit son papier sous la table.", "« C'est l'addition. Je préfère pas en parler. »"],
  ["{C} demande à quelle heure tu rentres. Deux fois.", "« Je voulais que tu me ramènes. »"],
  ["{C} te tient la porte. Il ne tient jamais la porte.", "« Elle me tombait dessus. »"],
  ["{C} prend une photo. De la table, dit-il.", "« C'est les raviolis. Regarde. Que des raviolis. »"],
  ["{C} est arrivé en avance. En avance.", "« Je me suis trompé de jour. »"],
  ["{C} t'a souri. Avec les dents.", "« J'avais un bout de salade. »"],
  ["{C} note quelque chose dans sa main.", "« Le code du portail. Je l'oublie tous les soirs. »"],
  ["{C} transpire dès que tu parles.", "« C'est la soupe. Elle est très chaude. »"],
  ["{C} répète une phrase devant la vitre.", "« Je m'entraîne à dire non. Ça ne marche pas. »"],
];

/**
 * Ce qu'un voisin pense d'une excuse. `ferme` : elle est vraie, à coup sûr. `mou` et `doute` ne prouvent rien : le complice en a toujours
 * un des deux (ou pas d'excuse du tout), mais il n'est pas le seul. `note` : ce qu'on s'en rappelle le dimanche.
 */
export type Avis = "ferme" | "mou" | "doute";
export const AVIS: Record<Avis, { dit: readonly string[]; note: string }> = {
  ferme: { dit: ["C'est vrai. J'y étais.", "Je confirme. J'ai la photo.", "Exact. Hélas."], note: "{C} a confirmé son excuse." },
  mou: { dit: ["Vrai. Enfin, j'étais aux toilettes.", "C'est ce qu'il m'a dit de dire.", "Oui. Je crois. Non ?"], note: "{C} a confirmé. Mollement." },
  doute: { dit: ["Ah bon ? À moi, il a dit autre chose.", "Première nouvelle.", "Mouais."], note: "{C} n'a pas cru son excuse." },
};
export const SANS_EXCUSE = "Il ne s'est pas expliqué.";

/** Pendant ce temps, les autres font leurs missions. */
export const PENDANT_CE_TEMPS: readonly string[] = [
  "{C} a dit « banane ». Il ne sait pas pourquoi.",
  "{C} a laissé gagner {b}. {B} l'a déjà raconté trois fois.",
  "{C} a fait un compliment {à b}. {B} cherche la caméra.",
  "{C} est arrivé à l'heure. {B} a vérifié sa montre.",
  "{C} ressert du thé {à b}. Cinquième tasse.",
  "{C} a dansé quatre secondes. {B} a compté.",
  "{C} demande pardon {à b}. {B} a dit « de rien ».",
];

export const JOURS = ["Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"] as const;

/** Ce que dit la cible quand elle se doute de quelque chose ; l'avant-dernière réplique est un piège. */
export const DUEL = [
  ["Toi…", "Tu caches un truc.", "C'est bon, tu peux lâcher.", "Mouais. J'ai rien dit."],
  ["C'est bizarre, ça.", "T'as un papier, non ?", "Allez, je rigole. Lâche.", "Bon. Je deviens parano."],
  ["Regarde-moi.", "Tu clignes beaucoup.", "Détends-toi. Lâche.", "OK. Je te crois."],
] as const;
export const GRILLE = ["JE LE SAVAIS.", "Ha ! Le papier. Montre.", "Grillé. Complètement grillé."];
export const MOI = ["Moi ?", "Pardon ?", "Quoi ?", "Hein ?", "J'ai rien fait.", "Pourquoi moi ?", "Euh…", "Prouve-le."];
export const VEXE = ["Moi ?! Je mangeais !", "J'ai rien fait. Pour une fois.", "Je m'en souviendrai.", "Mais ça va pas ?!", "C'est toujours moi."];
export const VRAI = { fier: "C'était moi. Depuis mardi.", destin: "Le destin ? C'est moi, le destin." };
