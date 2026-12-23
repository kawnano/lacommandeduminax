/**
 * La réserve : de quoi ne pas lire deux fois la même tournure en deux mois. Manchette, titre, texte et légende se tirent
 * séparément (voir `rediger`), alors chaque morceau se comprend seul : jamais de « elle » ou de « celui-ci » qui renvoie à un autre.
 */
import { jours, lettres, mesure } from "./mots";
import type { C } from "./redaction";
import type { TypeFait } from "./types";

type Morceau<T> = (c: C) => T;
export type Reserve = { manchettes: Morceau<string>[]; titres: Morceau<string>[]; corps: Morceau<string[]>[]; legendes: Morceau<string>[] };

export const RESERVE: Partial<Record<TypeFait, Reserve>> = {
  record: {
    manchettes: [
      () => "Tremblez", () => "Nouvelle ère",
     () => "Sacrilège", () => "Trône à prendre", () => "Le hold-up", () => "On a changé de chef"],
    titres: [
      ({ A, B, jeu }) => `${jeu.nom} : ${B.le} rend la couronne, ${A.le} l'essaie`, ({ A, v, jeu }) => `${v} : ${A.le} s'installe tout en haut ${jeu.de}`,
      ({ A, B, jeu }) => `${A.Le} fait descendre ${B.le} du toit ${jeu.de}`,
      ({ A, B, jeu }) => `Record ${jeu.de} : ${B.le} rend les clés ${A.au}`,
      ({ A, B, jeu, v }) => `Avec ${v}, ${A.le} passe devant ${B.le} ${jeu.a}`,
    ],
    corps: [
      ({ B, v, ancien, n }) => [`Pendant ${jours(n.jours)}, ${ancien} ont fait peur à tout le monde. Presque à tout le monde.`, `${v} s'affichent désormais, et ${B.le} vient de découvrir le mot « ex ».`],
      ({ A, v, ecart, jeu }) => [`${v}. Le Contrôleur a posé ses lunettes, les a nettoyées, les a remises : toujours ${v}.`, `${ecart} de mieux que l'ancienne marque ${jeu.de}. ${A.Le} fait comme si de rien n'était, sans y arriver.`],
      ({ A, B, v, ancien }) => [`Le chiffre du jour est ${v}. Le chiffre d'avant, ${ancien}, a pris sa retraite avec les honneurs.`, `${B.Le} reste à ce jour la dernière personne à avoir battu tout le monde sauf ${A.le}.`],
      ({ A, v, ancien, jeu, n }) => [`${jours(n.jours).replace(/^./, (x) => x.toUpperCase())} de règne à ${ancien}, puis ${v} sont arrivés sans prendre rendez-vous.`, `Le portrait officiel accroché au mur ${jeu.de} est en cours de remplacement. ${A.Le} a fourni la photo.`],
      ({ A, B, v, ecart }) => [`La marche mesure ${ecart}. ${A.Le} l'a montée d'un coup et campe désormais à ${v}.`, `Le Contrôleur a proposé ${B.au} une place au premier rang pour la suite.`],
    ],
    legendes: [
      ({ A, B }) => `${A.Le} a pris la bonne chaise. ${B.Le} cherche la sienne.`,
     ({ A }) => `${A.Le} répond à toutes les questions, surtout à celles qu'on n'a pas posées.`, ({ B }) => `Le sourire vient de gauche. Le mouchoir est offert par la maison ${B.au}.`, () => `Les micros sont neufs. Le record aussi.`],
  },
  "record-soi": {
    manchettes: [() => "Seul au monde", () => "Sans pitié"],
    titres: [({ A, jeu }) => `Record ${jeu.de} : ${A.le} remplace ${A.le}`, ({ A, v, jeu }) => `${A.Le} pousse le record ${jeu.de} à ${v}`],
    corps: [({ A, ecart, ancien }) => [`${ancien} suffisaient largement pour rester devant. ${A.Le} a rajouté ${ecart}, par politesse.`, `Les autres peuvent toujours viser la deuxième place. Elle est très bien, la deuxième place.`], ({ v, ancien }) => [`On efface ${ancien}, on écrit ${v}, on garde le même nom. Le Contrôleur n'a changé que la moitié du panneau.`]],
    legendes: [({ A }) => `Le cortège ${A.du}, organisé par ${A.le}.`],
  },
  "record-perso": {
    manchettes: [
      () => "Petit pas", () => "Ça progresse", () => "Encore un effort", () => "Belle surprise", () => "En hausse", ({ v }) => v,
     () => "En progrès", () => "Tiens, tiens", () => "À suivre", () => "Pas si loin"],
    titres: [
      ({ A, B, jeu }) => `${A.Le} envoie une carte postale ${B.au}, ${jeu.de}`,
      ({ A, ancien, jeu }) => `Adieu les ${ancien} : ${A.le} voit plus grand ${jeu.a}`,
      ({ A, jeu, v }) => `${A.Le} pousse jusqu'à ${v} ${jeu.a}`,
      ({ B, jeu }) => `Quelqu'un gratte à la porte ${B.du} ${jeu.a}`,
      ({ A }) => `${A.Le} n'avait jamais fait aussi bien`,
     ({ A, v, jeu }) => `${v} : ${A.le} se dépasse ${jeu.a}`, ({ A, B, jeu }) => `${A.Le} se rapproche ${B.du} ${jeu.a}`, ({ A, jeu }) => `Belle séance ${jeu.a} pour ${A.le}`, ({ A }) => `${A.Le} établit une nouvelle marque personnelle`],
    corps: [
      ({ A, v, B }) => [`${v}, c'est assez pour sourire et pas assez pour déménager. ${B.Le} dort encore tranquille.`, `Le Contrôleur a sorti son mètre ruban, puis l'a laissé sorti, au cas où ${A.le} reviendrait.`],
      ({ A, ancien, v }) => [`${A.Le} avait ${ancien}. ${A.Le} a ${v}. Le Rat, qui ne sait pas compter, trouve ça beaucoup.`],
      ({ B, f, n }) => [`Pour la première place, il faudra encore ${mesure(f.jeu!, n.manque)}. Pour la fierté, le compte y est.`, `${B.Le} a reçu une copie de cet article, sans commentaire.`],
      ({ A, v }) => [`Un chiffre à retenir : ${v}. Un nom à surveiller : ${A.le}.`, `Le Troll a cherché quelque chose à redire. Il cherche encore.`],
      ({ A, B, v }) => [`${B.Le} regarde d'en haut, ${A.le} regarde d'un peu moins bas : ${v}, meilleur total de sa carrière.`],
      ({ B, v, f, n }) => [`${v} au compteur, et un sommet encore ${mesure(f.jeu!, n.manque)} plus haut, où ${B.le} a installé une chaise longue.`],
      ({ A, v, ancien }) => [`${ancien} appartiennent au passé. ${A.Le} pointe maintenant à ${v} et regarde déjà la ligne d'au-dessus.`],
      ({ A, B, v }) => [`Le Contrôleur a tamponné ${v} sans discuter. ${B.Le} garde le record, ${A.le} garde le sourire.`],
      ({ f, n, ancien, v }) => [`De ${ancien} à ${v}. À ce rythme, il reste ${mesure(f.jeu!, n.manque)} à trouver, ou une bonne excuse.`],
    ],
    legendes: [
      ({ A }) => `${A.Le} pose avec son propre chiffre.`,
      () => `Le photographe a dû lever un peu l'objectif.`,
      ({ B }) => `Hors champ, ${B.le} compte l'écart sur ses doigts.`,
      () => `Un sourire qui vaut quelques points de plus.`,
      ({ A }) => `Le profil ${A.du}, côté progrès.`,
     ({ A }) => `Une marche de plus pour ${A.le}.`, ({ B }) => `La plus haute marche est réservée. Pour l'instant, ${B.au}.`, ({ A }) => `Portrait ${A.du} en pleine ascension.`],
  },
  "serie-v": {
    manchettes: [() => "En feu", () => "Tapis rouge", () => "Tout roule", ({ n }) => `Série de ${n.n}`],
    titres: [({ A, n }) => `${A.Le} ajoute une victoire à la pile, qui en compte ${n.n}`, ({ A, B }) => `${B.Le} n'arrête pas ${A.le} non plus`, ({ A }) => `Tout réussit ${A.au}`, ({ A, n }) => `${A.Le}, ${n.n} victoires et pas un faux pas`],
    corps: [
      ({ A, B, n }) => [`${n.n} fois de suite, la même personne à la fin. ${B.Le} complète la collection.`, `Notre service des statistiques a rangé sa calculette. Un boulier suffit : une boule, une victoire, ${A.le}.`],
      ({ A }) => [`Certains cherchent la recette ${A.du}. Le Rat a fouillé les poubelles : rien.`, `Le Troll a parié contre. Le Troll parie toujours contre.`],
      ({ B, n }) => [`L'Arbitre confirme : ${n.n} victoires, dont la dernière face ${B.au}. Aucune réclamation n'a été déposée dans les formes.`, `Les paris restent ouverts sur la date de la fin. Pas sur la fin : tout a une fin.`],
      ({ A }) => [`Les trophées commencent à gêner pour ouvrir la porte.`, `${A.Le} envisage une étagère. Les autres envisagent autre chose.`],
    ],
    legendes: [
      ({ A }) => `${A.Le} a réservé ce sourire pour tout le mois.`,
      ({ A, B }) => `${A.Le} garde la pose. ${B.Le} garde ses distances.`,
      ({ A }) => `Le meilleur profil ${A.du} : de face, avec une victoire.`,
      () => `L'autre moitié de la photo n'a pas souhaité sourire.`,
     ({ A }) => `Des confettis pour ${A.le}, un balai pour les autres.`, ({ A, B }) => `${A.Le} salue la foule. ${B.Le} salue le trottoir.`, () => `Le défilé devait passer une fois. Il fait le tour.`],
  },
  "serie-d": {
    manchettes: [
      () => "Tiens bon", () => "Une de plus", ({ n }) => `Moins ${lettres(n.n)}`,
     () => "Ça va aller", () => "Pas de chance", () => "Courage", () => "Mauvaise pente", () => "Tunnel"],
    titres: [
      ({ A, B }) => `${B.Le} se sert, ${A.le} encaisse`, ({ A, n }) => `${lettres(n.n).replace(/^./, (x) => x.toUpperCase())} défaites plus tard, ${A.le} y croit toujours`, ({ A }) => `Avis de brouillard sur la route ${A.du}`,
     ({ A, B }) => `${B.Le} n'a pas eu pitié ${A.du}`, ({ A, n }) => `${A.Le} et la défaite : ${n.n} rendez-vous de suite`, ({ A }) => `La victoire a perdu l'adresse ${A.du}`, ({ A }) => `${A.Le} attend le bus de la victoire`, ({ A, n }) => `Série en cours pour ${A.le} : ${n.n}, dans le mauvais sens`],
    corps: [
      ({ A, n }) => [`La défaite numéro ${n.n} ressemble beaucoup à la numéro ${n.n - 1}, en plus récente.`, `La rédaction envoie des chocolats ${A.au}. Le Rat en a pris un pour vérifier. Puis deux.`],
      ({ A, B, jeu }) => [`${B.Le} l'emporte ${jeu.a}. ${A.Le} rentre par la rue des Défaites, où tout le monde dit maintenant bonjour.`, `Le boulanger de la rue garde une victoire au chaud.`],
      ({ n }) => [`Le Contrôleur a refait l'addition : ${n.n}. Il a proposé de compter autrement, l'Arbitre a refusé.`, `Le dernier qui a compté jusque-là a fini champion. C'est faux, mais ça fait du bien.`],
      ({ A, B, n }) => [`${n.n} parties, ${n.n} poignées de main au vainqueur. Celle du jour revient ${B.au}.`, `L'Arbitre tient à le dire : ${A.le} serre très bien la main.`],
      ({ A, n }) => [`Le lampadaire clignote ${n.n} fois, par respect.`, `Un comité de soutien ${A.au} s'est formé dans la rédaction. Il compte trois membres et un parapluie.`],
      ({ A, B }) => [`${B.Le} passait par là, avec une victoire en poche au départ comme à l'arrivée.`, `La prochaine sera la bonne. Notre rédaction garde cette phrase en réserve pour ${A.le}, elle finira par servir.`],
      ({ n }) => [`${n.n} d'affilée. À ce stade, ce n'est plus une série, c'est un style.`, `L'Arbitre rappelle que le règlement autorise à gagner.`],
      ({ A, B }) => [`Le Troll avait préparé une blague sur ${A.le}. Il l'a rangée, par solidarité.`, `Il a gardé celle sur ${B.le}, pour plus tard.`],
    ],
    legendes: [
      ({ A }) => `${A.Le} a mis ses chaussures imperméables. C'est de l'expérience.`, () => `Le parapluie est resté à la maison, avec la chance.`,
     ({ A }) => `${A.Le} et son ombre. L'ombre a perdu aussi.`, () => `La poubelle de droite est vide. On a vérifié, pas de victoire dedans.`, ({ A }) => `Un reflet dans la flaque : ${A.le}, mais à l'envers, donc en train de gagner.`, () => `Le néon dit « ouvert ». Le moral dit autre chose.`],
  },
  "fin-serie": {
    manchettes: [
      () => "Coupé !", () => "Tout s'arrête", ({ n }) => `${n.n}, puis zéro`,
     () => "Terminus", () => "Patatras", () => "Le mur", () => "Fin de fête"],
    titres: [
      ({ A, B, jeu }) => `${B.Le} crève le ballon ${A.du} ${jeu.a}`, ({ A, n }) => `La belle série ${A.du} ne verra pas la ${n.n + 1}e`, ({ B, n }) => `${B.Le} arrive, ${n.n} victoires s'en vont`,
     ({ A, B, n }) => `${n.n} victoires, puis ${B.le} : ${A.le} redescend sur terre`, ({ A, B }) => `${B.Le} débranche ${A.le}`, ({ A, n, jeu }) => `${A.Le} s'arrête à ${n.n}, ${jeu.a}`, ({ A, B }) => `Il fallait quelqu'un pour arrêter ${A.le}, ce fut ${B.le}`],
    corps: [
      ({ A, B, n }) => [`Au bout de ${n.n}, on finit par se croire à l'abri. ${B.Le} vend justement des courants d'air.`, `${A.Le} garde les souvenirs, l'album photo et le numéro du photographe.`],
      ({ A, jeu }) => [`Le socle de la statue ${A.du} était déjà coulé. Il servira de banc.`, `L'affaire s'est jouée ${jeu.a}, en public.`],
      ({ B, n }) => [`${n.n} portes ouvertes de suite, et derrière la suivante, ${B.le}.`, `Le Troll avait parié là-dessus. Il pariait là-dessus depuis le début.`],
      ({ A, B, n }) => [`Avant la partie, ${n.n} victoires de rang. Après la partie, ${B.le}.`, `${A.Le} pourra toujours raconter la première moitié de l'histoire.`],
      ({ B, jeu }) => [`La scène se passe ${jeu.a}. Un silence, une grimace, et ${B.le} qui range ses affaires en sifflotant.`, `Le défilé prévu pour demain est annulé. Les confettis serviront à quelqu'un d'autre.`],
      ({ A, n }) => [`${n.n} : le chiffre restera. ${A.Le} aussi, un peu plus bas.`, `Une série, ça se recommence à un. L'Arbitre a le formulaire.`],
      ({ A, B }) => [`${B.Le} a trouvé le bouton « arrêt » ${A.du}. Il existait donc.`, `Les autres demandent où il se trouve exactement.`],
    ],
    legendes: [
      () => `La chute a duré une seconde. La tête, un peu plus.`, ({ A, B }) => `${B.Le} rend le compteur ${A.du}, remis à neuf.`, () => `Le Contrôleur est déjà passé reprendre la couronne.`,
     ({ B }) => `${B.Le}, spécialiste en fins de série.`, ({ A }) => `Le moment où ${A.le} cherche la touche « retour ».`],
  },
  delivrance: {
    manchettes: [
      () => "Vengé", () => "Ça y est", () => "La lumière",
     () => "Alléluia", () => "Soleil !", () => "Ouf", () => "Le retour"],
    titres: [
      ({ A, B, jeu }) => `${A.Le} se réveille ${jeu.a}, ${B.le} en fait les frais`,
      ({ A, n }) => `Le compteur ${A.du} s'arrête à ${n.n} défaites`,
      ({ A, B }) => `Première victoire depuis longtemps : ${A.le} remercie ${B.le}`,
     ({ A, B }) => `${A.Le} bat ${B.le} et retrouve le sommeil`, ({ A }) => `La victoire a fini par retrouver ${A.le}`, ({ A, n }) => `${A.Le} referme la parenthèse, longue de ${n.n} défaites`, ({ A, jeu }) => `Fin de la pluie pour ${A.le}, ${jeu.a}`],
    corps: [
      ({ B, jeu }) => [`Ça s'est passé ${jeu.a}, devant ${B.le}, qui n'a rien pu faire à part regarder.`, `La machine à café de la rédaction a offert une tournée. C'est la première fois, pour les deux.`],
      ({ A, n }) => [`Il y avait ${n.n} bougies noires sur le gâteau. ${A.Le} a tout soufflé d'un coup.`, `Le gâteau est au beurre. Le moral aussi.`],
      ({ A }) => [`Le Troll avait commandé ${A.au} un oreiller pour pleurer dessus. Il servira à dormir.`, `Prochaine étape : deux victoires de suite. Restons calmes.`],
      ({ B, n }) => [`${n.n} défaites et une victoire : dans cet ordre, c'est une belle histoire.`, `${B.Le} y joue un second rôle, court mais décisif.`],
      ({ A, jeu }) => [`Le lampadaire de la rue des Défaites s'est éteint tout seul quand le score est tombé, ${jeu.a}.`, `Le bail ${A.du} dans cette rue est résilié. L'état des lieux mentionne quelques larmes, sans gravité.`],
      ({ A }) => [`On a d'abord cru à une erreur d'affichage. Le Contrôleur a recompté : ${A.le} a bien gagné.`, `Le Rat a recompté derrière lui. Même résultat, avec des traces de fromage.`],
      ({ A }) => [`Le comité de soutien peut plier sa banderole. Elle disait « tiens bon », et ${A.le} a tenu bon.`, `La banderole est lavable et resservira.`],
    ],
    legendes: [
      ({ A }) => `${A.Le} redécouvre les muscles du sourire.`, ({ B }) => `${B.Le} a prêté sa défaite avec beaucoup de grâce.`, () => `La météo s'est levée au même moment.`,
     ({ A }) => `Le premier sourire ${A.du} depuis longtemps, cadré large.`, () => `Les confettis attendaient en coulisses. Certains avaient pris la poussière.`],
  },
  rivalite: {
    manchettes: [() => "Encore eux", () => "Le feuilleton", () => "Œil pour œil"],
    titres: [({ A, B }) => `${A.Le} et ${B.le} ne peuvent plus se quitter`, ({ A, B, n }) => `${n.pour} à ${n.contre} : ${A.le} et ${B.le} se tiennent par la barbichette`, ({ A, B }) => `${A.Le} répond ${B.au}, qui répondra ${A.au}`],
    corps: [
      ({ A, n }) => [`${n.pour} d'un côté, ${n.contre} de l'autre, et toujours pas de réponse à la question.`, `La dernière est pour ${A.le}. Dans cette histoire, la dernière est toujours l'avant-dernière.`],
      ({ A, n }) => [`${lettres(n.total).replace(/^./, (x) => x.toUpperCase())} face-à-face en trois semaines. L'Arbitre a fini par laisser son sifflet sur place.`, `Avantage du jour : ${A.le}. L'avantage du jour dure rarement deux jours.`],
      ({ A, B }) => [`Le public connaît les deux noms par cœur et l'issue jamais.`, `La statue du vainqueur est prête. Il manque la tête : ${A.le} ou ${B.le}, le sculpteur attend.`],
    ],
    legendes: [({ A, B }) => `${A.Le} fixe ${B.le}. ${B.Le} fixe ${A.le}. Le photographe s'est fait tout petit.`, () => `La balance refuse de trancher.`],
  },
  "bete-noire": {
    manchettes: [() => "Bête noire", () => "Rebelote", () => "Sens unique"],
    titres: [({ A, B }) => `${B.Le} connaît ${A.le} mieux que ses poches`, ({ A, B, n }) => `${A.Le} contre ${B.le} : ${n.n} essais, toujours la même fin`, ({ A, B }) => `${B.Le} reste un mur pour ${A.le}`],
    corps: [
      ({ A, B, n }) => [`Il y a les adversaires, il y a les rivaux, et il y a ${B.le} pour ${A.le}. ${n.n} de suite.`, `L'Arbitre suggère de changer de stratégie, de place ou de chaise.`],
      ({ B, n }) => [`${n.n} duels plus loin, le scénario tient en une ligne : ${B.le} gagne, rideau.`, `La scène finale est encore à écrire. Le Rat a taillé son crayon.`],
      ({ B }) => [`${B.Le} n'a rien changé à sa façon de faire, puisque tout marche.`, `Une victoire suffirait à refermer le dossier. Il est épais, il fermera quand même.`],
    ],
    legendes: [
      ({ A, B }) => `${B.Le} est à l'aise. ${A.Le} regarde sa montre.`,
     ({ B }) => `${B.Le} a déjà lu la fin.`, ({ A }) => `${A.Le} regrette la pesée, le combat et le trajet.`],
  },
  exploit: {
    manchettes: [() => "Du jamais vu", () => "Chapeau", () => "Renversé"],
    titres: [({ A, B }) => `${B.Le} ne s'attendait pas ${A.au}`, ({ A, B }) => `${A.Le} fait mentir les pronostics contre ${B.le}`, ({ A, B, n }) => `${n.n} fois ${B.le}, et soudain ${A.le}`],
    corps: [
      ({ A, B, n }) => [`Les habitudes disaient ${B.le}, à ${n.n} contre ${n.total - n.n || "zéro"}. Le score du jour dit ${A.le}.`, `Les habitudes ont demandé à relire le score.`],
      ({ A, B, jeu }) => [`Il suffisait d'une partie ${jeu.a} pour rappeler que ${B.le} perd aussi, de temps en temps, surtout cette fois.`, `${A.Le} a gardé le ticket de caisse.`],
      ({ A }) => [`Le Troll avait misé sur ${A.le}, par erreur. Il parle depuis de flair.`, `La rédaction salue l'exploit et vérifie ses propres pronostics.`],
    ],
    legendes: [
      ({ A }) => `${A.Le}, preuve à l'appui.`,
     ({ A }) => `${A.Le} avant la partie : discret. Après : ceci.`, ({ B }) => `${B.Le} relit la dernière ligne du score.`],
  },
  raclee: {
    manchettes: [
      () => "Portes ouvertes", () => "Festival",
     () => "Ça pique", () => "La correction", ({ n }) => `${n.pour} buts !`],
    titres: [
      ({ B, n }) => `${B.Le} a pris ${lettres(n.pour)} fois le même chemin`, ({ A, B, n }) => `${A.Le} et ${B.le} se quittent sur un ${n.pour}-${n.contre}`,
     ({ A, B, n }) => `${n.pour}-${n.contre} contre ${B.le} : ${A.le} a compté chaque but`, ({ A, B }) => `${A.Le} croise ${B.le} et le regrette`, ({ A, B }) => `Le ballon a choisi ${B.le}, ${A.le} n'a pas insisté`],
    corps: [
      ({ B, n }) => [`Au ${n.pour}e but, le public a proposé d'applaudir une fois pour toutes.`, `${B.Le} a rangé ses crampons au congélateur. Précaution utile.`],
      ({ A, B, n }) => [`${n.pour}-${n.contre}, et un ballon qui réclame des vacances.`, `${A.Le} a trouvé un défaut au terrain : il y avait ${B.le} dessus.`],
      ({ A, n }) => [`${n.pour} à ${n.contre}. On peut le tourner dans tous les sens, il reste ${n.pour} à ${n.contre}.`, `Les poteaux ${A.du} n'ont rien à se reprocher. Le reste sera étudié à tête reposée.`],
      ({ B, n }) => [`${B.Le} a marqué ${n.pour} fois, dont une par habitude.`, `L'Arbitre a proposé de changer de ballon, de but, puis de sujet.`],
      ({ A, n }) => [`Écart final : ${lettres(n.pour - n.contre)} buts. Écart ressenti : davantage.`, `${A.Le} retient le positif. Le match s'est terminé.`],
    ],
    legendes: [
      () => `Le tableau d'affichage, hors champ, surchauffe.`, ({ A }) => `Une petite pause pour ${A.le}, bien méritée.`,
     ({ A }) => `${A.Le} étudie la qualité de la pelouse, de très près.`, ({ B }) => `${B.Le} respire normalement.`],
  },
  remontee: {
    manchettes: [() => "Incroyable", () => "Ne jamais partir", () => "Demi-tour"],
    titres: [({ A, B, n }) => `${lettres(n.retard).replace(/^./, (x) => x.toUpperCase())} buts à rattraper, et ${A.le} renverse ${B.le}`, ({ A, B }) => `${B.Le} avait presque gagné, ${A.le} a retenu le presque`],
    corps: [({ A, B, n }) => [`Au plus bas, ${lettres(n.retard)} buts de retard. À la fin, ${n.pour} à ${n.contre} pour ${A.le}.`, `${B.Le} a eu une très belle première partie de match.`], ({ A }) => [`La rédaction avait déjà imprimé l'autre résultat. Il en reste une pile, au prix du papier.`, `${A.Le} en a pris un exemplaire, pour encadrer.`]],
    legendes: [({ A }) => `${A.Le} au moment du dernier but. La photo est sans le son, tant mieux.`],
  },
  krach: {
    manchettes: [() => "Ça dévisse", () => "Vendez tout"],
    titres: [({ A, m }) => `De ${m.avant} à ${m.rang} : ${A.le} prend l'escalier de service`, ({ A, B }) => `${B.Le} fait chuter le cours ${A.du}`],
    corps: [({ A, B, m }) => [`Tierlist « ${m.titre} » : ${B.le} glisse ${A.le} en ${m.rang} sans trembler. La cote habituelle était ${m.avant}.`, `Les analystes parlent d'un choc passager. Ils disent toujours ça.`], ({ A, m }) => [`Le rang ${m.rang} a ses avantages : c'est calme, et on ne peut plus beaucoup tomber.`, `${A.Le} cherche encore les autres avantages.`]],
    legendes: [({ A }) => `Toutes les feuilles sont tombées du bon côté, sauf celle ${A.du}.`],
  },
  envolee: {
    manchettes: [() => "Au plafond", () => "Achetez"],
    titres: [({ A, B }) => `${B.Le} voit très grand pour ${A.le}`, ({ A, m }) => `${A.Le} quitte le rang ${m.avant} par le haut`],
    corps: [({ A, B, m }) => [`« ${m.titre} », signée ${B.le}, installe ${A.le} en ${m.rang}. Les autres tierlists disaient plutôt ${m.avant}.`, `Le Contrôleur a demandé s'il y avait eu un cadeau. Pas de réponse, mais un clin d'œil.`], ({ m }) => [`Une ligne de plus, puis une autre : l'ascenseur s'est arrêté en ${m.rang}.`, `La vue est superbe. La chute aussi le sera, prévient la Bourse, qui prévient toujours.`]],
    legendes: [({ A }) => `La flèche monte. ${A.Le} montre le chemin.`],
  },
  modestie: {
    manchettes: [() => "Miroir, miroir", () => "Moi d'abord"],
    titres: [({ A }) => `${A.Le} a trouvé sa personne préférée`, ({ A, m }) => `« ${m.titre} » : ${A.le} s'attribue le rang S`],
    corps: [({ A, m }) => [`Au dépouillement, une voix pour ${A.le}, celle ${A.du}. Elle a suffi pour le rang S.`, `Moyenne chez les autres : ${m.avant}. La rédaction publie les deux chiffres, par courage.`], ({ m }) => [`On n'est jamais si bien classé que par soi-même : S ici, ${m.avant} ailleurs.`, `Le Troll signe ce papier avec une pointe d'admiration.`]],
    legendes: [({ A }) => `${A.Le} reçoit les félicitations ${A.du}.`],
  },
  contrat: {
    manchettes: [() => "Pris !", () => "Bien joué"],
    titres: [({ A, B }) => `${A.Le} n'a rien vu venir, ${B.le} avait tout prévu`, ({ A, B }) => `Mission accomplie pour ${B.le}, surprise pour ${A.le}`],
    corps: [({ A, B }) => [`${B.Le} a rendu son dossier au Parrain, tamponné « fait ». Dedans, une photo ${A.du}, entourée de rouge.`, `Le reste du dossier est classé. Le Rat a essayé de lire par-dessus l'épaule.`], ({ A }) => [`Il y avait un contrat, il manquait un nom. Il ne manque plus : ${A.le}.`, `La mission reste entre les mains du Parrain, qui les garde dans ses poches.`]],
    legendes: [({ B }) => `${B.Le} ne dit rien. C'est écrit sur son visage.`],
  },
  "contrat-rate": {
    manchettes: [() => "Loupé", () => "Sans suite"],
    titres: [({ A, B }) => `${B.Le} s'en sort, ${A.le} s'explique avec le Parrain`],
    corps: [({ A, B }) => [`Le temps était compté, il est écoulé. ${B.Le} garde sa tranquillité, ${A.le} garde le mode d'emploi.`, `Le Parrain a noté quelque chose dans son carnet. On n'a pas pu lire quoi.`]],
    legendes: [({ A }) => `${A.Le} range les punaises, une par une.`],
  },

  // ——— Les jours calmes : ce qui reste vrai quand rien de neuf n'est arrivé. On ne dit jamais que les gens ne sont pas venus. ———
  souvenir: {
    manchettes: [
      () => "Collector", () => "Notre album", () => "Mémorable", () => "On s'en souvient", () => "Page culte", () => "Les classiques",
     () => "Souvenir", () => "Rediffusion", () => "Ce jour-là", ({ n }) => (n.jours === 7 ? "Il y a une semaine" : `Il y a ${n.jours} jours`), () => "Archives"],
    titres: [
      ({ m, n }) => `On ressort le cadre : ${m.bref}, il y a ${jours(n.jours)}`,
      ({ m }) => `Page préférée du Rat : ${m.bref}`,
      ({ m, n }) => `${lettres(n.jours).replace(/^./, (x) => x.toUpperCase())} jours après, on en parle encore : ${m.bref}`,
      ({ m }) => `Extrait de nos plus belles pages : ${m.bref}`,
      ({ m, n }) => `Retour sur images, ${jours(n.jours)} en arrière : ${m.bref}`,
     ({ m, n }) => `Il y a ${jours(n.jours)}, ${m.bref}`, ({ m, n }) => `Grand moment : ${m.bref}, c'était il y a ${jours(n.jours)}`, ({ m, n }) => `${m.bref.replace(/^./, (x) => x.toUpperCase())} : ${jours(n.jours)} déjà`],
    corps: [
      ({ n }) => [`Le Contrôleur classe tout par date. Au tiroir « il y a ${jours(n.jours)} », il a souri. C'est rare, on a pris une photo.`, `La photo du Contrôleur est floue. Celle-là est nette.`],
      ({ A }) => [`Le facteur nous en parle, la boulangère nous en parle, alors on vous en parle : c'était un grand jour pour ${A.le}.`, `La boulangère est inventée. Le grand jour, non.`],
      ({ A, n }) => [`${jours(n.jours).replace(/^./, (x) => x.toUpperCase())} ont passé, l'encre a tenu. Le nom ${A.du} aussi.`],
      () => [`Quatre journalistes, un seul vote, à l'unanimité : cette page repasse.`, `Le Troll a voté deux fois. On a gardé ses deux bulletins, ils disaient la même chose.`],
      ({ A }) => [`On vérifiait une date, on a relu toute la page, puis on a rappelé tout le monde pour la relire ensemble.`, `Le portrait ${A.du} reste punaisé au-dessus de l'imprimante.`],
      ({ n }) => [`Nos archives ont ${jours(n.jours)} de poussière à cet endroit. On a soufflé, c'est toujours aussi beau.`, `Le Rat jure avoir assisté à la scène. Il était surtout dans le fromage.`],
      ({ A }) => [`Certaines pages méritent une deuxième lecture. Cette page doit beaucoup ${A.au}.`, `La rédaction a gardé la photo, le cadre et l'émotion.`],
      () => [`Un bon journal sait aussi relire ses vieux numéros. Il les trouve en général excellents.`, `Le Contrôleur a vérifié les chiffres une deuxième fois. Ils n'ont pas bougé.`],
      ({ A }) => [`Le Troll demande chaque semaine qu'on republie cette page. Cette semaine, il a gagné.`, `Un exemplaire encadré est réservé ${A.au}.`],
    ],
    legendes: [
      ({ A }) => `${A.Le}, dans la lumière de l'époque.`, () => `Tirage original, conservé loin du fromage.`, () => `L'image a fait le tour du bureau. Le bureau est petit.`, () => `Négatif retrouvé sous la machine à café.`,
     () => `Photo d'archives, couleurs d'origine.`, () => `Tirée du deuxième tiroir en partant du bas.`, () => `La photo a vieilli. Pas la grimace.`],
  },
  cavale: {
    manchettes: [
      () => "Bien au chaud", () => "Rien ne bouge", () => "Qui osera ?",
     () => "Introuvable", () => "Indélogeable", () => "Toujours là", ({ n }) => `${n.jours} jours`],
    titres: [
      ({ A, v, jeu }) => `${A.Le}, ${v}, et personne en vue ${jeu.a}`, ({ jeu, n }) => `Le record ${jeu.de} fête ses ${jours(n.jours)}`, ({ A, v, jeu }) => `Mise à prix ${jeu.a} : ${v}, tête ${A.du}`,
     ({ A, v, jeu }) => `${v} : le record ${jeu.de} dort toujours chez ${A.le}`, ({ A, jeu, n }) => `Record ${jeu.de} : ${jours(n.jours)} que ${A.le} monte la garde`, ({ A, jeu }) => `Le record ${jeu.de} a pris racine chez ${A.le}`],
    corps: [
      ({ v, jeu }) => [`La marche à suivre est connue : faire mieux que ${v} ${jeu.a}. Le reste est une question de détails.`, `Le Contrôleur tient le nouveau cadre prêt, sans nom dedans.`],
      ({ A }) => [`${A.Le} a fait refaire les rideaux, là-haut. C'est mauvais signe pour les autres.`, `La vue est dégagée, paraît-il.`],
      ({ v, n }) => [`${v}, inscrits il y a ${jours(n.jours)}. L'encre est sèche, le cadre est droit, la place est chère.`, `La récompense tient toujours : le record, et la une de ce journal.`],
      ({ A, jeu }) => [`Le Contrôleur passe chaque matin dépoussiérer le record ${jeu.de}. Il salue le portrait ${A.du}, par habitude.`, `Le portrait ne répond pas. Il sourit, ce qui est pire.`],
      ({ A, v }) => [`Un avis de recherche circule : ${A.le}, ${v}, signe particulier : aucune intention de partir.`, `Le Rat a suivi la piste jusqu'à un canapé. Très confortable, le canapé.`],
    ],
    legendes: [
      ({ A }) => `${A.Le} ne court même plus.`, () => `Témoins et ficelles, dossier toujours ouvert.`,
     ({ A }) => `Dernière photo connue ${A.du}.`, () => `Le suspect ne se cache même pas.`],
  },
  belle: {
    manchettes: [({ n }) => `${n.pour} à ${n.contre}`, () => "La belle", () => "Suspense", () => "Rien n'est joué"],
    titres: [({ A, B }) => `Entre ${A.le} et ${B.le}, l'histoire attend sa fin`, ({ A, B, n }) => `${n.pour} à ${n.contre} : il manque une page entre ${A.le} et ${B.le}`, ({ A, B }) => `${A.Le} et ${B.le} : la salle est réservée, la date est libre`],
    corps: [
      ({ n }) => [`Le score est arrêté à ${n.pour} à ${n.contre}. Notre Arbitre dort avec son sifflet, au cas où.`, `Les deux noms sont déjà composés pour la une. Il ne manque que l'ordre.`],
      ({ A, B }) => [`Les paris sont ouverts : le Rat mise sur ${A.le}, le Troll sur ${B.le}, le Contrôleur sur les deux, et il compte bien gagner.`, `Le ring est balayé, le micro branché.`],
      ({ n }) => [`${n.pour} d'un côté, ${n.contre} de l'autre : un écart qui tient dans une poche.`, `L'Arbitre a repassé sa chemise. C'est un signe.`],
    ],
    legendes: [() => `Un regard, deux avis.`, () => `Personne ne baisse les yeux. Le photographe, si.`],
  },
  sommet: {
    manchettes: [() => "Valeur refuge", () => "Au sommet", () => "Coup de cœur"],
    titres: [
      ({ A, m }) => `${A.Le} tient le haut du tableau, en ${m.rang}`,
     ({ A, m }) => `Bourse : ${A.le} mène la danse, en ${m.rang}`, ({ A }) => `${A.Le} domine le cours des tierlists`, ({ A }) => `Placement de bon sens : ${A.le}`],
    corps: [
      ({ A, m }) => [`Séance tranquille, cours en ${m.rang}. Le Contrôleur a conseillé ${A.le} à sa propre mère.`, `La prochaine tierlist peut tout changer. C'est même à cela qu'elle sert.`],
      ({ A }) => [`En tête du tableau, ${A.le}. En dessous, l'espoir d'une prochaine tierlist.`, `La Bourse n'a pas de mémoire. Le Contrôleur, si : il a tout noté.`],
      ({ A, m }) => [`Les écrans affichent ${m.rang}, les plantes vertes sont arrosées, et ${A.le} regarde tout le monde de haut.`, `Le Troll a vendu trop tôt. Il en parle encore.`],
    ],
    legendes: [
      ({ A }) => `${A.Le}, valeur sûre, sourire compris.`,
     ({ A }) => `${A.Le} prend l'air, en altitude.`, () => `La courbe a posé pour la photo.`],
  },
  resultat: {
    manchettes: [
      () => "Victoire", () => "Net et précis", () => "Un point c'est tout", () => "Merci, au revoir", () => "Service rendu", () => "Emballé",
     () => "Affaire réglée", () => "Le match du jour", () => "Sans discussion", () => "Point final", () => "C'est signé"],
    titres: [
      ({ A, B, jeu }) => `${jeu.nom} sourit ${A.au}, ${B.le} attendra`,
      ({ A, B }) => `Bonne journée pour ${A.le}, journée pour ${B.le}`,
      ({ A, B, jeu }) => `${A.Le} s'impose ${jeu.a} devant ${B.le}`,
      ({ A, B }) => `${A.Le} gagne, ${B.le} méritait une meilleure page`,
      ({ A, jeu }) => `Une victoire ${A.du} ${jeu.a}, et une seule version des faits`,
      ({ A, B }) => `Entre ${A.le} et ${B.le}, il fallait un gagnant : ${A.le}`,
     ({ A, B, jeu }) => `${A.Le} prend le dessus sur ${B.le} ${jeu.a}`, ({ A, B, jeu }) => `${jeu.nom} : ${A.le} repart avec la victoire, ${B.le} avec l'expérience`, ({ A, B }) => `${A.Le} bat ${B.le}, et c'est écrit ici pour toujours`],
    corps: [
      ({ A, B }) => [`On cherchait un gros titre, on a trouvé une victoire ${A.du}. Elle fait très bien l'affaire.`, `${B.Le} tient le rôle de l'autre, avec beaucoup de naturel.`],
      ({ jeu, A }) => [`Tout le journal s'est réuni autour de cette partie ${jeu.de}. L'Arbitre pour le résultat, le Rat pour les chips.`, `Conclusion commune : ${A.le} a gagné. Il reste des chips.`],
      ({ A, B }) => [`Premier paragraphe : ${A.le} gagne. Deuxième paragraphe : ${B.le} ne gagne pas.`, `Troisième paragraphe : voir les deux premiers.`],
      ({ A, jeu }) => [`Le Contrôleur a mis la partie ${jeu.de} sous verre. Le Troll a mis un doigt sur le verre.`, `Le nom ${A.du} reste lisible malgré la trace.`],
      ({ B }) => [`Un vainqueur, quatre journalistes : jamais une partie n'aura été aussi bien couverte.`, `${B.Le} a droit à une copie dédicacée.`],
      ({ A, B, jeu }) => [`La rencontre s'est jouée ${jeu.a}. ${A.Le} a fait ce qu'il fallait, ${B.le} a fait presque ce qu'il fallait.`, `L'Arbitre a rendu un rapport d'une ligne. Elle est belle.`],
      ({ A }) => [`Nos quatre envoyés spéciaux étaient sur place. Trois ont vu la victoire ${A.du}, le Rat regardait le buffet.`, `Le résultat est homologué, encadré, et accroché au-dessus de la machine à café.`],
      ({ A, B }) => [`${A.Le} devant, ${B.le} derrière. Une analyse plus longue est disponible, mais elle dit la même chose.`, `La revanche est autorisée par le règlement, page 1.`],
    ],
    legendes: [
      ({ A }) => `${A.Le} tient la pose. Le Rat tient la lampe.`, ({ A }) => `La victoire va bien au teint ${A.du}.`, () => `Le photographe a pris une seule photo. C'était la bonne.`, ({ A }) => `Grand format pour ${A.le}, la place ne manquait pas.`, () => `Cliché homologué par l'Arbitre.`,
     ({ A }) => `${A.Le}, après le dernier point.`, () => `La poignée de main a eu lieu hors cadre.`],
  },
  score: {
    manchettes: [
      () => "Exclusif", () => "Grand angle", () => "Tout chaud", () => "Notre enquête", () => "Édition limitée", () => "Bien noté",
     () => "En forme", () => "Bonne pioche", () => "Le chiffre du jour", ({ v }) => v],
    titres: [
      ({ A, v, jeu }) => `${jeu.nom} : ${A.le} s'arrête à ${v}, le journal aussi`,
      ({ A, v }) => `${v}, signé ${A.le}`,
      ({ A, v, jeu }) => `Tout savoir sur les ${v} ${A.du} ${jeu.a}`,
      ({ A, jeu }) => `${A.Le} passe dire bonjour ${jeu.a}`,
      ({ v, jeu }) => `${v} : le chiffre dont parle toute la rédaction, ${jeu.a}`,
      ({ A, v }) => `Notre grand dossier : ${A.le} et les ${v}`,
     ({ A, v, jeu }) => `${A.Le} pose ${v} ${jeu.a}`, ({ A, v, jeu }) => `${v} ${jeu.a} : ${A.le} s'échauffe`, ({ A, jeu }) => `${A.Le} remet ${jeu.nom} au goût du jour`],
    corps: [
      ({ A, v }) => [`Le Rat a mené l'enquête : ${v}, c'est exact, et c'est bien ${A.le}. Affaire résolue avant le goûter.`, `Le dossier complet tient sur un ticket de caisse.`],
      ({ v, jeu }) => [`${v} ${jeu.a}. Posés bout à bout, ils ne vont nulle part, mais ils y vont avec élégance.`, `Le Contrôleur les a rangés par ordre de grandeur.`],
      ({ A, v }) => [`Quatre journalistes, un chiffre : ${v}. Chacun a eu droit à un quart.`, `Le Troll a demandé le quart avec la virgule. ${A.Le} a gardé le total.`],
      ({ A, v, jeu }) => [`Il faut ouvrir la porte, saluer, jouer. ${A.Le} a tout fait dans l'ordre, et ${jeu.nom} a répondu ${v}.`],
      ({ A, v }) => [`Nos lecteurs voulaient du chiffre : ${v}. Ils voulaient un nom : ${A.le}. Ils voulaient une photo : voir ci-dessus.`],
      ({ v }) => [`Le chiffre ${v} fait son entrée dans nos archives, entre une série perdue et un reste de fromage.`],
      ({ A, v }) => [`${v} : le Contrôleur a vérifié le chiffre, la virgule et l'orthographe ${A.du}.`, `Le chiffre a été jugé sympathique par trois journalistes sur quatre. Le Troll réserve son avis.`],
      ({ A, v, jeu }) => [`La séance ${jeu.de} s'est conclue sur ${v}. ${A.Le} a droit à sa photo, et la rédaction à son article.`, `Tout le monde y gagne.`],
      ({ A, v }) => [`Un nombre, un nom : ${v}, ${A.le}. Les grandes histoires commencent souvent par moins que ça.`],
    ],
    legendes: [
      ({ A }) => `${A.Le} a mis sa plus belle tête pour l'occasion.`, () => `Photo prise du bon côté.`, ({ A }) => `Portrait officiel ${A.du}, format journal.`, ({ A }) => `Lumière naturelle, talent aussi. Au centre, ${A.le}.`, ({ A }) => `${A.Le} occupe toute la page, et l'occupe bien.`,
     ({ A }) => `${A.Le} et le chiffre du jour, hors champ.`, () => `Séance de décrassage, tenue correcte.`],
  },
  // Plus rien à raconter, même dans les archives : la rédaction se moque d'elle-même.
  redaction: {
    manchettes: [() => "Calme plat", () => "Page blanche", () => "Rien. Du tout.", () => "Silence", () => "On respire", () => "Sieste", () => "Suspense", () => "Tout va bien"],
    titres: [
      () => `La rédaction a relu ce numéro deux fois : il est sans faute`,
      () => `Le Rat a cherché un scoop, il a trouvé du fromage`,
      () => `Interview exclusive : le Contrôleur pose une question au Troll`,
      () => `Notre photographe a photographié la salle, elle a très bien posé`,
      () => `L'Arbitre a sifflé pour voir, tout le monde s'est retourné`,
      () => `Le Troll a rangé son bureau, une enquête est ouverte`,
      () => `Conférence de presse maintenue, petits fours compris`,
      () => `Le concours de la plus belle agrafe a rendu son verdict`,
    ],
    corps: [
      () => [`Les micros sont branchés, les chaises alignées, l'eau est fraîche. Le Rat a pris la parole, puis les petits fours.`, `La prochaine nouvelle aura droit à toute la place. On lui a gardé la une.`],
      () => [`Le Contrôleur a compté les pages : le compte est bon. Il a compté les mots : le compte est court.`, `Le Troll propose d'inventer. L'Arbitre a sorti un carton. On n'invente pas, ici.`],
      () => [`L'Arbitre et le Contrôleur ont joué à pile ou face. La pièce est tombée sur la tranche, le Rat l'a mangée.`, `Résultat du match : une pièce de moins.`],
      () => [`Une rumeur a traversé le bureau vers la machine à café. C'était le Troll, avec des chaussons.`, `Les chaussons sont verts. Voilà, vous savez tout.`],
      () => [`Le journal profite de cette accalmie pour remercier son lecteur le plus fidèle, qui se reconnaîtra puisqu'il lit cette ligne.`, `Le Rat vous salue. Il a les mains pleines, il salue de la queue.`],
      () => [`Nous avions préparé trois gros titres, tous faux. L'Arbitre en a fait des avions.`, `Le deuxième a très bien volé.`],
    ],
    legendes: [() => `La salle de presse, dans son plus beau rôle.`, () => `De gauche à droite : une chaise, une autre chaise.`, () => `Les micros écoutent. Ils sont très attentifs.`, () => `Photo prise en direct, il ne s'est rien passé pendant la pose.`],
  },
};
