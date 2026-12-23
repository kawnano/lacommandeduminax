/**
 * La rédaction : un fait devient un article. Plusieurs plumes par sorte de fait ; la même plume ne sert pas deux numéros de suite.
 * Règles de la maison : on dit ce qui s'est passé avec les vrais chiffres, on ne prête jamais de paroles à quelqu'un (il a son droit
 * de réponse pour ça), on se moque du score, jamais de la personne.
 */
import { JEUX, hasard, jourSemaine, jours, lettres, mesure, nombre, nomDe, type Nom } from "./mots";
import { RESERVE } from "./phrases";
import type { Article, Attitude, Decor, Encart, Fait, Joueur, Journaliste, LigneRecord, Photo, Rubrique, TypeFait, Valeur } from "./types";

export type C = { A: Nom; B: Nom; f: Fait; jeu: (typeof JEUX)[keyof typeof JEUX]; v: string; ancien: string; ecart: string; jour: string; m: Record<string, string>; n: Record<string, number> };
type Plume = { manchette: string; titre: string; corps: string[]; legende: string };
type Sorte = { rubrique: Rubrique; signature: Journaliste; /** Le décor préféré d'abord ; les autres servent quand il est déjà dans le numéro. */ decors: [Decor, ...Decor[]]; pose: [Attitude, Attitude?]; bref: (c: C) => string; plumes: ((c: C) => Plume)[] };

const SORTES: Record<TypeFait, Sorte> = {
  record: {
    bref: ({ A, B }) => `${A.Le} détrône ${B.le}`,
    rubrique: "Records", signature: "controleur", decors: ["conference", "podium"], pose: ["victoire", "larmes"],
    plumes: [
      ({ A, B, v, ancien, ecart, jeu, n }) => ({
        manchette: "Coup d'État",
        titre: `${A.Le} prend le record ${jeu.de} ${B.au}`,
        corps: [`${v}. Il a fallu ça pour faire tomber les ${ancien} ${B.du}, au sommet depuis ${jours(n.jours)}. Écart : ${ecart}.`, `Le trône ${jeu.de} change donc de locataire. L'état des lieux de sortie est prévu dans la journée.`],
        legende: `${A.Le} découvre la vue d'en haut. ${B.Le} découvre l'escalier.`,
      }),
      ({ A, B, v, ancien, ecart, jeu, n }) => ({
        manchette: "Passation",
        titre: `Le record ${jeu.de} passe ${A.au}`,
        corps: [`Le compteur affiche ${v}. ${B.Le} tenait le record avec ${ancien} depuis ${jours(n.jours)} et n'avait rien demandé à personne.`, `Écart constaté par nos services : ${ecart}. Le dossier est clos, sauf si quelqu'un veut le rouvrir.`],
        legende: `${A.Le}, quelques instants après l'exploit. ${B.Le} regarde ses chaussures.`,
      }),
      ({ A, B, v, ancien, jeu, n }) => ({
        manchette: `Adieu, ${ancien}`,
        titre: `${A.Le} efface ${B.le} des tablettes ${jeu.de}`,
        corps: [`On le croyait installé là pour l'hiver. Le record ${B.du}, ${ancien}, aura tenu ${jours(n.jours)}.`, `${A.Le} a posé ${v} sur la table et n'a pas repris sa monnaie.`],
        legende: `Beaucoup de micros pour ${A.le}. Un seul mouchoir pour ${B.le}.`,
      }),
      ({ A, B, v, ancien, jeu, n }) => ({
        manchette: "Avis de tempête",
        titre: `${B.Le} perd le record ${jeu.de}, ${A.le} le ramasse`,
        corps: [`${ancien}, c'était la marque à battre depuis ${jours(n.jours)}. C'est maintenant la marque battue.`, `Nouvelle adresse du record : ${v}, chez ${A.le}. Le courrier suivra.`],
        legende: `La salle était réservée ${B.au}. Il a fallu changer le carton.`,
      }),
      ({ A, B, v, ancien, ecart, jeu }) => ({
        manchette: v,
        titre: `${A.Le} place la barre ${jeu.de} un cran plus haut`,
        corps: [`La nouvelle marque dépasse l'ancienne de ${ecart}. Les ${ancien} seront rendus ${B.au} dans leur emballage d'origine.`, `Le Contrôleur a vérifié deux fois. Il a surtout vérifié la tête ${B.du}.`],
        legende: `Conférence de presse ${A.du}. Aucune question ${B.du}.`,
      }),
    ],
  },
  "record-soi": {
    bref: ({ A }) => `${A.Le} bat son propre record`,
    rubrique: "Records", signature: "controleur", decors: ["parade", "podium", "conference"], pose: ["fier"],
    plumes: [
      ({ A, v, ancien, jeu }) => ({ manchette: "Encore !", titre: `${A.Le} bat le record ${jeu.de}, qui était déjà le sien`, corps: [`Personne ne menaçait ses ${ancien}. Voilà quand même ${v}, au cas où.`, `La concurrence prend note, puis prend un peu de recul.`], legende: `${A.Le}, seul en tête, seul sur la photo.` }),
      ({ A, v, ancien, ecart, jeu }) => ({ manchette: "Toujours plus", titre: `${A.Le} repousse son propre record ${jeu.a}`, corps: [`De ${ancien} à ${v} : ${ecart} de gagnés contre soi-même.`, `Un duel à une seule personne, sans blessé.`], legende: `${A.Le} salue le vaincu, qui est aussi le vainqueur.` }),
      ({ A, v, ancien, jeu }) => ({ manchette: "Et rebelote", titre: `${A.Le} trouvait son record ${jeu.a} un peu bas`, corps: [`${ancien} avant, ${v} maintenant. Les autres n'avaient pas fini de lire le premier chiffre.`, `Le Contrôleur demande qu'on lui laisse le temps de changer le panneau.`], legende: `Le même défilé que la dernière fois, avec plus de confettis.` }),
    ],
  },
  "record-perso": {
    bref: ({ A }) => `Meilleur score pour ${A.le}`,
    rubrique: "Records", signature: "controleur", decors: ["podium", "conference", "parade"], pose: ["fier"],
    plumes: [
      ({ A, B, v, ancien, jeu, n, f }) => ({ manchette: "Ça monte", titre: `${A.Le} signe son meilleur score ${jeu.a}`, corps: [`${v}, contre ${ancien} auparavant. Il manque ${mesure(f.jeu!, n.manque)} pour aller déranger ${B.le}.`], legende: `${A.Le} regarde vers le haut.` }),
      ({ A, B, v, jeu, n, f }) => ({ manchette: "Si près", titre: `${mesure(f.jeu!, n.manque)} ${n.manque > 1 ? "séparent" : "sépare"} ${A.le} du record`, corps: [`Meilleur score personnel ${jeu.a} : ${v}. ${B.Le}, qui tient le record, a rapproché sa chaise.`], legende: `${A.Le}, à portée de main.` }),
      ({ A, B, v, ancien, jeu }) => ({ manchette: "Un cran de plus", titre: `${A.Le} fait mieux que d'habitude ${jeu.a}`, corps: [`${ancien} : l'ancien plafond. ${v} : le nouveau plancher, si tout va bien.`, `Le record appartient toujours ${B.au}, qui a quand même jeté un œil par-dessus son épaule.`], legende: `${A.Le} s'habitue à l'altitude.` }),
    ],
  },
  "serie-v": {
    bref: ({ A, n }) => `${n.n} victoires de suite pour ${A.le}`,
    rubrique: "Sports", signature: "arbitre", decors: ["parade", "conference"], pose: ["victoire", "ko"],
    plumes: [
      ({ A, B, n }) => ({ manchette: "Intouchable", titre: `${A.Le} gagne pour la ${n.n}e fois de suite`, corps: [`${n.n} parties, ${n.n} victoires. ${B.Le} est le dernier nom sur la liste.`, `Pour s'inscrire à la suite, il suffit de lancer une partie. La liste d'attente est vide.`], legende: `Défilé ${A.du}. ${B.Le} assiste à l'événement depuis le sol.` }),
      ({ A, B, n }) => ({ manchette: "Et de " + lettres(n.n, true), titre: `Plus personne n'arrête ${A.le}`, corps: [`La dernière défaite remonte à si loin que notre service des archives a dû prendre l'échelle. Victime du jour : ${B.le}.`, `Compteur : ${n.n} victoires d'affilée.`], legende: `La rue est à ${A.le}. Le pavé est à ${B.le}.` }),
      ({ A, n }) => ({ manchette: "Qui va l'arrêter ?", titre: `${n.n} victoires de suite : ${A.le} fait le vide`, corps: [`Le mot « défaite » a été retiré du vocabulaire. Le mot « revanche » aussi, faute de candidats.`, `Notre rédaction offre une manchette à qui mettra fin à la série.`], legende: `${A.Le}, sans opposition.` }),
      ({ A, B, n }) => ({ manchette: `${n.n} sur ${n.n}`, titre: `${A.Le} ne sait plus perdre`, corps: [`${B.Le} a essayé. Les ${n.n - 1} parties d'avant avaient pourtant donné des indices.`, `L'Arbitre a rangé le carton « défaite » dans un tiroir et ne retrouve plus la clé.`], legende: `Trafic interrompu sur le passage ${A.du}.` }),
    ],
  },
  "serie-d": {
    bref: ({ A, n }) => `${n.n} défaites de suite pour ${A.le}`,
    rubrique: "Sports", signature: "arbitre", decors: ["ruelle"], pose: ["larmes"],
    plumes: [
      ({ A, B, n }) => ({ manchette: "Jusqu'à quand ?", titre: `${A.Le} s'incline pour la ${n.n}e fois de suite`, corps: [`La dernière défaite est à mettre au crédit ${B.du}. Le lampadaire de la rue des Défaites reste allumé par solidarité.`, `Bonne nouvelle, d'après nos calculs : une série se termine toujours. Mauvaise nouvelle : nos calculs ne disent pas quand.`], legende: `${A.Le}, ${jourSemaineCourt()}. La pluie n'était pas prévue.` }),
      ({ A, B, n }) => ({ manchette: "Au secours", titre: `${n.n} défaites d'affilée pour ${A.le}`, corps: [`Cette fois, c'est ${B.le} qui s'est servi. On a retrouvé la confiance ${A.du} dans une poubelle, presque intacte.`, `Toute personne ayant des informations sur une victoire est priée de se manifester.`], legende: `Le moral ${A.du}, vu de face.` }),
      ({ A, n }) => ({ manchette: "Aïe", titre: `${A.Le} cherche la victoire, la victoire se cache`, corps: [`${n.n} parties perdues de suite. L'enquête privilégie la piste du manque de points.`, `Le trophée aperçu dans la ruelle appartient à quelqu'un d'autre.`], legende: `${A.Le} rentre à pied.` }),
      ({ A, B, n }) => ({ manchette: "Encore ?", titre: `${B.Le} prolonge la mauvaise passe ${A.du}`, corps: [`${n.n} défaites de rang. Le calendrier, lui, n'y est pour rien : il a été interrogé.`, `La rédaction garde une page blanche pour le jour de la victoire. Elle est très belle, cette page.`], legende: `Même le chat de gouttière a changé de trottoir.` }),
    ],
  },
  "fin-serie": {
    bref: ({ A, B }) => `${B.Le} stoppe ${A.le}`,
    rubrique: "Sports", signature: "arbitre", decors: ["pesee", "podium"], pose: ["choc", "fier"],
    plumes: [
      ({ A, B, n, jeu }) => ({ manchette: "C'est fini", titre: `${B.Le} met fin à la série ${A.du}`, corps: [`La série comptait ${n.n} victoires. Elle s'est arrêtée net ${jeu.a}, sans prévenir ses proches.`, `${B.Le} n'a pas demandé la permission.`], legende: `${A.Le} apprend qu'une série peut finir.` }),
      ({ A, B, n, jeu }) => ({ manchette: "La chute", titre: `Après ${n.n} victoires, ${A.le} tombe sur ${B.le}`, corps: [`Tout allait très bien. Puis il y a eu cette partie ${jeu.a}.`, `Le compteur repart de zéro. Il est neuf, il marche très bien.`], legende: `Au centre, ${n.n} victoires qui s'envolent.` }),
      ({ A, B, n, jeu }) => ({ manchette: "Rideau", titre: `${B.Le} éteint la lumière sur la série ${A.du}`, corps: [`${n.n} victoires, et puis une partie ${jeu.a} de trop.`, `Une minute de silence a été observée. ${B.Le} l'a trouvée un peu courte.`], legende: `Avant, après : la même photo, pas la même tête.` }),
    ],
  },
  delivrance: {
    bref: ({ A }) => `${A.Le} gagne enfin`,
    rubrique: "Sports", signature: "arbitre", decors: ["parade", "pesee", "podium"], pose: ["victoire", "choc"],
    plumes: [
      ({ A, B, n, jeu }) => ({ manchette: "Miracle !", titre: `${A.Le} gagne enfin`, corps: [`Après ${n.n} défaites, la lumière est revenue ${jeu.a}. ${B.Le} se trouvait devant, on lui souhaite bon rétablissement.`, `Les cloches ont sonné. Une seule, mais longtemps.`], legende: `${A.Le} avait gardé cette tête en réserve.` }),
      ({ A, B, n }) => ({ manchette: "Délivrance", titre: `La malédiction ${A.du} prend fin`, corps: [`${n.n} défaites, puis plus rien. ${B.Le} passait par là et servira désormais de repère historique.`, `La rue des Défaites a été rebaptisée dans la foulée.`], legende: `Rue fermée à la circulation, joie ouverte à tous.` }),
      ({ A, B, n, jeu }) => ({ manchette: "Enfin !", titre: `${n.n} défaites plus tard, ${A.le} gagne`, corps: [`La page blanche que nous gardions pour ce jour peut enfin servir. C'est arrivé ${jeu.a}, contre ${B.le}.`, `Le parapluie de la rue des Défaites est à donner.`], legende: `Une victoire, des confettis pour ${n.n + 1}.` }),
    ],
  },
  rivalite: {
    bref: ({ A, B }) => `${A.Le} contre ${B.le}`,
    rubrique: "Sports", signature: "arbitre", decors: ["pesee", "ruelle"], pose: ["duel-g", "duel-d"],
    plumes: [
      ({ A, B, n }) => ({ manchette: `${n.pour} à ${n.contre}`, titre: `Entre ${A.le} et ${B.le}, plus rien ne va`, corps: [`${n.total} face-à-face en trois semaines et personne ne lâche. ${A.Le} vient de remporter le dernier.`, `La prochaine partie dira qui a raison. La suivante dira le contraire.`], legende: `Quelques centimètres et ${n.total} parties les séparent.` }),
      ({ A, B, n }) => ({ manchette: "Nez à nez", titre: `${A.Le} et ${B.le} se rendent coup pour coup`, corps: [`Score des trois dernières semaines : ${n.pour} à ${n.contre}. ${n.pour > n.contre ? `Avantage ${A.au}` : n.pour === n.contre ? "Égalité parfaite" : `${B.Le} garde une victoire d'avance`}, jusqu'à la prochaine partie.`, `La salle réclame la belle. Elle la réclame à chaque fois.`], legende: `Le micro n'a pas servi. Les regards ont suffi.` }),
      ({ A, B, n }) => ({ manchette: "Ça chauffe", titre: `${A.Le} contre ${B.le}, épisode ${n.total}`, corps: [`Au dernier relevé : ${n.pour} pour ${A.le}, ${n.contre} pour ${B.le}. Le vainqueur du dernier épisode est ${A.le}, le scénariste reste introuvable.`, `Le numéro ${n.total + 1} est déjà attendu.`], legende: `Aucun des deux n'a cligné des yeux.` }),
    ],
  },
  "bete-noire": {
    bref: ({ A, B }) => `${B.Le} domine ${A.le}`,
    rubrique: "Sports", signature: "arbitre", decors: ["pesee", "ruelle"], pose: ["larmes", "moqueur"],
    plumes: [
      ({ A, B, n }) => ({ manchette: "Le cauchemar", titre: `${A.Le} n'arrive plus à battre ${B.le}`, corps: [`${n.n} face-à-face, ${n.n} fois la même fin. ${B.Le} connaît le chemin par cœur.`, `Face aux autres, tout va bien. C'est écrit ici pour être juste.`], legende: `Même affiche, même résultat.` }),
      ({ A, B, n }) => ({ manchette: `${n.n} d'affilée`, titre: `${B.Le} a trouvé son adversaire préféré`, corps: [`${A.Le} perd ce duel pour la ${n.n}e fois de rang.`, `L'abonnement se résilie d'une seule victoire, sans frais.`], legende: `L'un des deux passe une excellente journée.` }),
      ({ A, B, n }) => ({ manchette: "Toujours pas", titre: `${n.n} duels de suite : ${B.le} garde la main sur ${A.le}`, corps: [`L'Arbitre a relu les ${n.n} feuilles de match : même écriture, même nom en bas.`, `La rédaction rappelle que ${B.le} peut aussi avoir un mauvais jour. Elle n'a pas donné de date.`], legende: `À droite, ${B.le}. À gauche, l'habitude.` }),
    ],
  },
  exploit: {
    bref: ({ A, B }) => `${A.Le} renverse ${B.le}`,
    rubrique: "Sports", signature: "arbitre", decors: ["pesee", "parade", "conference"], pose: ["victoire", "choc"],
    plumes: [
      ({ A, B, n, jeu }) => ({ manchette: "L'exploit", titre: `Personne n'y croyait : ${A.le} bat ${B.le}`, corps: [`${B.Le} avait gagné ${n.n} de leurs ${n.total} dernières parties. Pas celle-ci, jouée ${jeu.a}.`, `Les spécialistes parlent d'un accident. ${A.Le} a encadré le score.`], legende: `La tête ${B.du} dit tout. Celle ${A.du} dit le reste.` }),
      ({ A, B, n, jeu }) => ({ manchette: "Impensable", titre: `${A.Le} renverse ${B.le} ${jeu.a}`, corps: [`Bilan avant la partie : ${n.n} victoires pour ${B.le}, ${n.total - n.n || "aucune"} pour ${A.le}. Bilan après : un silence.`, `La rédaction avait préparé un autre article.`], legende: `Le public n'avait pas chargé ses téléphones pour ça.` }),
      ({ A, B, n, jeu }) => ({ manchette: "Séisme", titre: `${A.Le} fait tomber ${B.le} ${jeu.a}`, corps: [`Sur leurs ${n.total} dernières parties, ${B.le} en avait gardé ${n.n}. La suivante est partie chez ${A.le}, sans laisser d'adresse.`, `Notre sismographe a bougé. Notre imprimeur aussi.`], legende: `Le moment exact où ${B.le} a compris.` }),
    ],
  },
  raclee: {
    bref: ({ A, B }) => `${B.Le} écrase ${A.le}`,
    rubrique: "Sports", signature: "arbitre", decors: ["pesee", "ruelle"], pose: ["ko", "moqueur"],
    plumes: [
      ({ A, B, n }) => ({ manchette: `${n.pour} à ${n.contre}`, titre: `${B.Le} ne laisse que des miettes ${A.au}`, corps: [`${nombre(n.pour)} buts d'un côté, ${n.contre ? nombre(n.contre) : "aucun"} de l'autre. Le filet a demandé une pause.`, `Le match a duré le temps prévu par le règlement, ce qui a paru long à une partie des joueurs.`], legende: `${A.Le} se repose. C'est mérité.` }),
      ({ A, B, n }) => ({ manchette: "Tapis", titre: `${n.pour}-${n.contre} : ${A.le} prend l'eau à La lucarne`, corps: [`${B.Le} a marqué, puis marqué, puis encore marqué. Notre arbitre a fini par compter sur ses doigts.`, `La revanche reste possible. Elle est même conseillée.`], legende: `Vue imprenable sur le plafond pour ${A.le}.` }),
      ({ A, B, n }) => ({ manchette: "Aïe aïe aïe", titre: `${B.Le} fait le plein de buts contre ${A.le}`, corps: [`Résultat affiché : ${n.pour} à ${n.contre}. Le tableau d'affichage demande une prime.`, `Le ballon va bien. Il demande juste qu'on arrête de le ramasser au fond du but.`], legende: `${B.Le} compte encore. ${A.Le} a arrêté.` }),
    ],
  },
  remontee: {
    bref: ({ A }) => `${A.Le} revient de loin`,
    rubrique: "Sports", signature: "arbitre", decors: ["parade", "pesee"], pose: ["rage", "ko"],
    plumes: [
      ({ A, B, n }) => ({ manchette: "Renversant", titre: `Avec ${lettres(n.retard)} buts de retard, ${A.le} l'emporte ${n.pour}-${n.contre}`, corps: [`À la pause, ${B.le} commandait déjà le dessert. L'addition est arrivée d'un coup.`, `Un retournement que notre rotative a dû imprimer deux fois.`], legende: `Le tournant du match : à peu près tout.` }),
      ({ A, B, n }) => ({ manchette: "De nulle part", titre: `${A.Le} remonte ${lettres(n.retard)} buts ${B.au}`, corps: [`Score final : ${n.pour} à ${n.contre}. Score moral : beaucoup plus.`, `${B.Le} avait un match en main. Il est tombé.`], legende: `${A.Le}, encore dans son match.` }),
      ({ A, B, n }) => ({ manchette: "Volte-face", titre: `${B.Le} menait de ${lettres(n.retard)} buts. Menait.`, corps: [`${A.Le} a tout repris, puis un peu plus : ${n.pour} à ${n.contre}.`, `Les spectateurs partis en avance liront la fin ici.`], legende: `À gauche, le réveil. Au sol, la sieste.` }),
    ],
  },
  krach: {
    bref: ({ A, m }) => `${A.Le} plonge en ${m.rang}`,
    rubrique: "La Bourse", signature: "controleur", decors: ["bourse"], pose: ["choc"],
    plumes: [
      ({ A, B, m }) => ({ manchette: "Krach !", titre: `${B.Le} fait plonger ${A.le} en ${m.rang}`, corps: [`Le titre s'échangeait en ${m.avant}. La tierlist « ${m.titre} » l'a retrouvé en ${m.rang}, sans explication écrite.`, `Les petits porteurs sont invités à garder leur calme, et leurs captures d'écran.`], legende: `${A.Le} découvre la courbe en même temps que tout le monde.` }),
      ({ A, B, m }) => ({ manchette: `Rang ${m.rang}`, titre: `Vent de panique sur la valeur ${A.du}`, corps: [`Le rang ${m.avant} semblait acquis. Voilà ${A.le} en ${m.rang}. L'ordre de vente est signé ${B.du}.`, `Le marché rouvre à la prochaine tierlist.`], legende: `La flèche est d'origine.` }),
      ({ A, B, m }) => ({ manchette: "Tout doit partir", titre: `L'action ${A.du} finit la séance en ${m.rang}`, corps: [`Le titre valait ${m.avant} à l'ouverture. « ${m.titre} », signée ${B.le}, est passée par là.`, `Le Contrôleur a proposé une chaise ${A.au}.`], legende: `La flèche descend. ${A.Le} aussi.` }),
    ],
  },
  envolee: {
    bref: ({ A, m }) => `${A.Le} grimpe en ${m.rang}`,
    rubrique: "La Bourse", signature: "controleur", decors: ["bourse-hausse"], pose: ["victoire"],
    plumes: [
      ({ A, B, m }) => ({ manchette: "Ça grimpe", titre: `${B.Le} place ${A.le} en ${m.rang}, le marché s'emballe`, corps: [`Le cours habituel : ${m.avant}. La tierlist « ${m.titre} » a tout changé en un geste.`, `Nos analystes cherchent encore ce que ${B.le} avait à y gagner.`], legende: `${A.Le} a toujours cru en ${A.le}.` }),
      ({ A, B, m }) => ({ manchette: `En ${m.rang} !`, titre: `La cote ${A.du} s'envole`, corps: [`De ${m.avant} à ${m.rang} en une seule tierlist, « ${m.titre} ». Merci ${B.au}.`, `Il est trop tard pour acheter, trop tôt pour vendre.`], legende: `Pas de vertige signalé.` }),
      ({ A, B, m }) => ({ manchette: "Record de séance", titre: `${A.Le} bondit en ${m.rang}, sur ordre ${B.du}`, corps: [`Personne n'attendait ${A.le} plus haut que ${m.avant}. « ${m.titre} » a mis tout le monde d'accord, ou plutôt en désaccord.`, `Le marché demande un nouveau vote. Il n'y en aura pas.`], legende: `${A.Le} arrose. Enfin, pas encore.` }),
    ],
  },
  modestie: {
    bref: ({ A }) => `${A.Le} se classe en S`,
    rubrique: "La Bourse", signature: "troll", decors: ["bourse-hausse", "podium"], pose: ["fier"],
    plumes: [
      ({ A, m }) => ({ manchette: "En toute modestie", titre: `${A.Le} se classe en S. Les autres disaient ${m.avant}.`, corps: [`Tierlist « ${m.titre} ». Le jury se composait d'une personne, très favorable au candidat.`, `Le résultat est définitif jusqu'à ce que quelqu'un d'autre le lise.`], legende: `${A.Le}, photo prise avec son accord et son sourire.` }),
      ({ A, m }) => ({ manchette: "S comme soi", titre: `Sondage : ${A.le} adore ${A.le}`, corps: [`Rang S dans « ${m.titre} », contre ${m.avant} en moyenne ailleurs. Marge d'erreur : importante.`, `L'amour commence toujours quelque part.`], legende: `Un public conquis d'avance.` }),
      ({ A, m }) => ({ manchette: "À voté", titre: `${A.Le} vote ${A.le}`, corps: [`Dans « ${m.titre} », la plus haute marche était libre. Elle ne l'est pas restée longtemps.`, `Ailleurs, la moyenne dit ${m.avant}. La moyenne n'a pas été consultée.`], legende: `Le portrait officiel, commandé par son modèle.` }),
    ],
  },
  contrat: {
    bref: ({ A, B }) => `${B.Le} piège ${A.le}`,
    rubrique: "Faits divers", signature: "rat", decors: ["enquete"], pose: ["choc", "moqueur"],
    plumes: [
      ({ A, B, jour }) => ({ manchette: "Eu !", titre: `${B.Le} honore son contrat sur ${A.le}`, corps: [`L'affaire a été réglée ${jour}. La cible n'a rien vu, la mission reste sous scellés.`, `Le Parrain fait savoir que le travail était propre.`], legende: `Le tableau était pourtant clair.` }),
      ({ A, B }) => ({ manchette: "C'était un piège", titre: `Règlement de comptes : ${A.le} dans le filet ${B.du}`, corps: [`Contrat rempli, dossier classé. Nos sources refusent de dire comment, par prudence et par plaisir.`, `Relisez vos dernières conversations.`], legende: `La ficelle rouge mène toujours quelque part.` }),
      ({ A, B, jour }) => ({ manchette: "Affaire classée", titre: `${A.Le} était la cible ${B.du}, et ne l'est plus`, corps: [`Contrat rempli ${jour}. Le Rat a suivi la ficelle jusqu'au bout : elle était attachée ${A.au}.`, `La mission ne sera pas révélée. On peut toujours demander gentiment ${B.au}.`], legende: `Pièce à conviction numéro un : cette tête.` }),
    ],
  },
  "contrat-rate": {
    bref: ({ A, B }) => `${A.Le} rate ${B.le}`,
    rubrique: "Faits divers", signature: "rat", decors: ["enquete", "ruelle"], pose: ["larmes"],
    plumes: [
      ({ A, B }) => ({ manchette: "Raté", titre: `Le contrat ${A.du} sur ${B.le} tombe à l'eau`, corps: [`Délai dépassé, cible indemne. ${B.Le} ignorait courir un danger et l'apprend sans doute ici.`, `Le Parrain n'a pas souhaité commenter, ce qui est un commentaire.`], legende: `Beaucoup de préparation, peu de résultats.` }),
      ({ A, B }) => ({ manchette: "Trop tard", titre: `${B.Le} échappe ${A.au} sans même courir`, corps: [`Le délai est passé, le contrat aussi. Le tableau, les photos et la ficelle sont à récupérer à l'accueil.`, `Le Parrain a soupiré. On n'aime pas quand le Parrain soupire.`], legende: `Un plan parfait, à un détail près : le faire.` }),
      ({ A, B }) => ({ manchette: "Non-lieu", titre: `Il ne s'est rien passé entre ${A.le} et ${B.le}`, corps: [`Il devait se passer quelque chose, il ne s'est rien passé. Contrat raté, dossier refermé.`, `${B.Le} peut de nouveau marcher au milieu du trottoir.`], legende: `${A.Le} relit le contrat. Tout était écrit.` }),
    ],
  },
  resultat: { rubrique: "Sports", signature: "arbitre", decors: ["podium", "pesee", "parade"], pose: ["fier", "rage"], bref: ({ A, B }) => `${A.Le} bat ${B.le}`, plumes: [] },
  score: { rubrique: "Records", signature: "controleur", decors: ["podium", "conference"], pose: ["fier"], bref: ({ A, v }) => `${v} pour ${A.le}`, plumes: [] },
  // La photo, la pose et la rubrique d'un souvenir viennent du fait d'origine.
  souvenir: { rubrique: "Sports", signature: "rat", decors: ["podium"], pose: ["fier"], bref: ({ n }) => `C'était il y a ${jours(n.jours)}`, plumes: [] },
  cavale: { rubrique: "Records", signature: "controleur", decors: ["enquete", "podium"], pose: ["moqueur"], bref: ({ A }) => `${A.Le} tient bon`, plumes: [] },
  belle: { rubrique: "Sports", signature: "arbitre", decors: ["pesee", "ruelle"], pose: ["duel-g", "duel-d"], bref: ({ A, B }) => `${A.Le} contre ${B.le}`, plumes: [] },
  sommet: { rubrique: "La Bourse", signature: "controleur", decors: ["bourse-hausse"], pose: ["fier"], bref: ({ A }) => `${A.Le} en tête`, plumes: [] },
  redaction: { rubrique: "Faits divers", signature: "rat", decors: ["conference"], pose: ["fier"], bref: () => "Rien à signaler", plumes: [] },
};
/** Pour la légende d'une rue la nuit : le jour, jamais l'heure. */
let jourCourant = "hier";
const jourSemaineCourt = () => jourCourant;

// Les jours calmes et les petits faits n'ont pas de plumes entières : tout est dans la réserve.
/** Un souvenir reprend la photo du fait d'origine. */
const origine = (f: Fait): Sorte => SORTES[(f.type === "souvenir" ? f.mots!.type : f.type) as TypeFait];

export const rubriqueDe = (f: Fait): Rubrique => origine(f).rubrique;

type Pieces = "manchettes" | "titres" | "corps" | "legendes";
type Pioche = { [K in Pieces]: ((c: C) => K extends "corps" ? string[] : string)[] };
const pioche = (type: TypeFait): Pioche => {
  const p = SORTES[type].plumes, r = RESERVE[type];
  return {
    manchettes: [...p.map((x) => (c: C) => x(c).manchette), ...(r?.manchettes ?? [])],
    titres: [...p.map((x) => (c: C) => x(c).titre), ...(r?.titres ?? [])],
    corps: [...p.map((x) => (c: C) => x(c).corps), ...(r?.corps ?? [])],
    legendes: [...p.map((x) => (c: C) => x(c).legende), ...(r?.legendes ?? [])],
  };
};
const PIOCHES = Object.fromEntries(Object.keys(SORTES).map((t) => [t, pioche(t as TypeFait)])) as Record<TypeFait, Pioche>;
/** Combien de tournures par sorte d'événement. */
export const reserve = () => Object.fromEntries(Object.entries(PIOCHES).map(([t, p]) => [t, Object.fromEntries(Object.entries(p).map(([k, l]) => [k, l.length]))]));

const LA_REDACTION: Nom = { le: "la rédaction", Le: "La rédaction", du: "de la rédaction", au: "à la rédaction" };
const JAMAIS = -1e9;
/** Une légende qui parle du décor n'accompagne que lui. */
const LIEUX: [RegExp, Decor[]][] = [
  [/micro|salle|conférence/i, ["conference", "pesee"]],
  [/balance|pesée/i, ["pesee"]],
  [/défilé|cortège|confettis|\brue\b|trottoir|pavé/i, ["parade", "ruelle"]],
  [/\bmarche\b/i, ["podium"]],
];
const auBonEndroit = (t: string, d: Decor) => LIEUX.every(([mot, ou]) => !mot.test(t) || ou.includes(d));
/** Les mots forts d'une phrase : si la manchette et le titre en partagent un, la blague tombe deux fois. */
const forts = (t: string) => new Set(t.toLowerCase().match(/\p{L}{4,}|\d+/gu));

/**
 * `usage` : le numéro où chaque tournure a servi pour la dernière fois. On prend celle qui a le plus attendu ; à égalité, le hasard du
 * fait décide, le même pour tous les lecteurs.
 */
export function rediger(f: Fait, joueurs: Map<string, Joueur>, usage: ReadonlyMap<string, number> = new Map(), decors: Map<Decor, number> = new Map()): Article {
  const s = SORTES[f.type], o = origine(f);
  const [a, b] = f.qui.map((q) => joueurs.get(q)) as [Joueur | undefined, Joueur | undefined];
  const A = a ? nomDe(a) : LA_REDACTION;
  const B = b ? nomDe(b) : A;
  jourCourant = jourSemaine(f.le);
  const jeu = JEUX[f.jeu ?? "course"];
  const val = (cle: string) => (f.jeu && f.n[cle] !== undefined ? mesure(f.jeu, f.n[cle]) : "");
  const c: C = { A, B, f, jeu, v: val("valeur"), ancien: val("ancien"), ecart: val("ecart"), jour: jourSemaine(f.le), m: { ...f.mots }, n: f.n };
  if (f.type === "souvenir") c.m.bref = o.bref({ ...c, A: { ...A, Le: A.le }, B: { ...B, Le: B.le } });
  const [pa, pb] = o.pose;
  const gens = !a ? [] : pb && b ? [{ figurine: a.figurine, attitude: pa }, { figurine: b.figurine, attitude: pb }] : [{ figurine: a.figurine, attitude: pa }];
  const decor = [...o.decors].sort((x, y) => (decors.get(x) ?? 0) - (decors.get(y) ?? 0))[0];

  const morceaux: string[] = [];
  const tirer = <T>(sorte: Pieces, l: ((c: C) => T)[], convient: (x: T) => boolean = () => true): T => {
    const cle = (i: number) => `${f.type}.${sorte}.${i}`;
    const ordre = l.map((_, i) => i).sort((x, y) => (usage.get(cle(x)) ?? JAMAIS) - (usage.get(cle(y)) ?? JAMAIS) || hasard(f.id + cle(x)) - hasard(f.id + cle(y)));
    const i = ordre.find((k) => convient(l[k](c))) ?? ordre[0];
    morceaux.push(cle(i));
    return l[i](c);
  };
  const p = PIOCHES[f.type];
  const titre = tirer("titres", p.titres);
  const mots = forts(titre);
  const manchette = tirer("manchettes", p.manchettes, (x) => ![...forts(x)].some((m) => mots.has(m)));
  const corps = tirer("corps", p.corps);
  const legende = tirer("legendes", p.legendes, (x) => auBonEndroit(x, decor));
  return { id: f.id, fait: f, rubrique: o.rubrique, signature: s.signature, bref: s.bref(c), manchette, titre, corps, legende, morceaux, photo: { decor, gens: placer(decor, gens, f.type === "record-perso") } };
}

/** Seul : au centre. À deux : le sujet à gauche, l'autre à droite. Sur le podium, la plus haute marche va à qui a gagné. */
function placer(decor: Decor, gens: { figurine: string; attitude: Attitude }[], dauphin = false): Photo["gens"] {
  const heureux = (x: Attitude) => x === "victoire" || x === "fier" || x === "moqueur";
  if (decor === "podium") {
    const roi = dauphin ? -1 : Math.max(0, gens.findIndex((g) => heureux(g.attitude)));
    return gens.map((g, i) => ({ ...g, place: i === roi ? 0 : 1 }));
  }
  return gens.map((g, i) => ({ ...g, place: gens.length === 1 ? 0 : decor === "pesee" ? i : i + 1 }));
}

/** Les deux encarts qui remplissent leur page les jours calmes : la valeur du jour à la Bourse, l'avis de recherche des faits divers. */
export function valeurDuJour(v: Valeur | undefined): Encart | null {
  if (!v?.variation) return null;
  const A = nomDe({ id: v.figurine, nom: null, figurine: v.figurine });
  const monte = v.variation > 0;
  return {
    qui: v.figurine,
    manchette: monte ? "En hausse" : "En baisse",
    titre: monte ? `Plus belle hausse au dernier relevé : ${A.le}` : `Plus forte baisse au dernier relevé : ${A.le}`,
    texte: monte ? `Le cours s'arrête en ${v.rang}. Le marché aime. Le marché peut changer d'avis à la prochaine tierlist.` : `Le cours s'arrête en ${v.rang}. Le Contrôleur parle d'une correction. Le Troll parle d'autre chose.`,
    photo: { decor: monte ? "bourse-hausse" : "bourse", gens: [{ figurine: v.figurine, attitude: monte ? "fier" : "choc", place: 0 }] },
  };
}
export function avisDeRecherche(r: LigneRecord | undefined, joueurs: Map<string, Joueur>): Encart | null {
  if (!r || r.depuis < 3) return null;
  const j = joueurs.get(r.qui)!;
  const A = nomDe(j);
  return {
    qui: r.qui,
    manchette: "Wanted",
    titre: `${A.Le} court toujours avec le record ${JEUX[r.jeu].de}`,
    texte: `En cavale depuis ${jours(r.depuis)}. Signe particulier : ${r.valeur}. Récompense : le record, et la une de ce journal.`,
    photo: { decor: "enquete", gens: [{ figurine: j.figurine, attitude: "moqueur", place: 0 }] },
  };
}

/** Les petites annonces : ce que les faits du numéro laissent à vendre, à louer ou à échanger. */
const ANNONCES: Partial<Record<TypeFait, ((c: { A: Nom; B: Nom; f: Fait }) => string)[]>> = {
  record: [({ B, f }) => `Vends couronne ${JEUX[f.jeu!].de}, portée ${jours(f.n.jours)}. Cause départ. S'adresser ${B.au}.`],
  "serie-d": [({ A }) => `Cherche adversaire facile, même débutant. Discrétion assurée. Écrire ${A.au}.`, ({ A }) => `Perdu : confiance en soi, taille moyenne. Rapporter ${A.au} contre récompense.`],
  "serie-v": [({ A }) => `Donne cours de victoire, tous niveaux. Places limitées. Voir avec ${A.le}.`],
  rivalite: [({ A, B }) => `Échange revanche contre revanche de la revanche. ${A.Le}, ou ${B.le}.`],
  "bete-noire": [({ A, B }) => `Loue adversaire préféré, très régulier. Réservé ${B.au}. ${A.Le} n'est pas au courant.`],
  krach: [({ A }) => `Rang S à louer, belle vue, libre tout de suite. Ancien locataire : ${A.le}.`],
  modestie: [({ A }) => `Vends miroir, a beaucoup servi. ${A.Le}.`],
  raclee: [({ B }) => `Cède surplus de buts, lot de ${lettres(5)}. Prix d'ami. ${B.Le}.`],
  "contrat-rate": [({ A }) => `Recherche complice sérieux, références exigées. ${A.Le}, boîte postale du Parrain.`],
  contrat: [({ A }) => `Achète yeux derrière la tête, même d'occasion. ${A.Le}.`],
  "record-perso": [({ A }) => `Cherche échelle un peu plus grande. ${A.Le}.`],
  delivrance: [({ A }) => `Donne vieux mouchoirs, ne servent plus. ${A.Le}.`],
};
export function annoncer(f: Fait, joueurs: Map<string, Joueur>): string | null {
  const l = ANNONCES[f.type];
  if (!l) return null;
  const [a, b] = f.qui.map((q) => nomDe(joueurs.get(q)!));
  return l[hasard(f.id) % l.length]({ A: a, B: b ?? a, f });
}

export const necrologie = (f: Fait, joueurs: Map<string, Joueur>): string => {
  const [a, b] = f.qui.map((q) => nomDe(joueurs.get(q)!));
  return f.type === "record"
    ? `Le record ${b.du} ${JEUX[f.jeu!].a}, parti ${jourSemaine(f.le)} à l'âge de ${jours(f.n.jours)}. Ni fleurs, ni revanche.`
    : `La série ${a.du}, ${f.n.n} victoires, emportée ${jourSemaine(f.le)} par ${b.le}. Elle laisse un grand vide au classement.`;
};
