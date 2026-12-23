/** Tout ce que la soirée raconte : les questions de « Qui de nous », les cartes de la balance pour les joueurs fictifs, les répliques de L'IA. Aucun prénom. */
export const QUI_DE_NOUS: { q: string; plutot?: string[] }[] = [
  { q: "Qui dirait « j'arrive » depuis son lit ?", plutot: ["chat", "ours"] },
  { q: "Qui perdrait une dispute contre un GPS ?", plutot: ["randonneur", "gobelin"] },
  { q: "Qui vendrait les autres pour un kebab ?", plutot: ["parrain", "durag", "ours"] },
  { q: "Qui survivrait le plus longtemps à une invasion de zombies ?", plutot: ["gorille", "randonneur"] },
  { q: "Qui a déjà fait semblant de ne pas voir un message ?", plutot: ["chat", "coureur"] },
  { q: "Qui finirait au poste pour un malentendu ?", plutot: ["durag", "coureur", "gobelin"] },
  { q: "Qui pourrait lancer une secte sans faire exprès ?", plutot: ["parrain", "gobelin"] },
  { q: "Qui raconterait la fin du film sans s'excuser ?", plutot: ["nain", "coureur"] },
  { q: "Qui serait le premier éliminé d'un jeu de survie ?", plutot: ["nain", "ours"] },
  { q: "Qui négocierait le prix d'une baguette ?", plutot: ["durag", "coureur"] },
  { q: "Qui pleurerait devant un dessin animé ?", plutot: ["ours", "gorille"] },
  { q: "Qui triche au Monopoly depuis toujours ?", plutot: ["parrain", "coureur", "gobelin"] },
  { q: "Qui garderait un secret deux minutes, pas plus ?", plutot: ["nain", "coureur"] },
  { q: "Qui se perdrait dans un magasin de meubles ?", plutot: ["randonneur", "chat"] },
  { q: "Qui ferait le meilleur méchant de film ?", plutot: ["parrain", "gobelin"] },
  { q: "Qui commanderait « juste une salade » puis finirait tes frites ?", plutot: ["gorille", "ours"] },
  { q: "Qui se ferait gronder par un robot aspirateur ?", plutot: ["nain", "chat"] },
  { q: "Qui raconterait la même histoire trois fois ce soir ?", plutot: ["parrain", "nain"] },
  { q: "Qui dormirait pendant un feu d'artifice ?", plutot: ["ours", "chat"] },
  { q: "Qui lirait les conditions générales jusqu'au bout ?", plutot: ["randonneur"] },
  { q: "Qui aurait le pire mot de passe ?", plutot: ["gorille", "coureur"] },
  { q: "Qui applaudirait quand l'avion atterrit ?", plutot: ["ours", "nain"] },
  { q: "Qui se vexerait à un jeu pour enfants ?", plutot: ["gobelin", "gorille"] },
  { q: "Qui disparaîtrait au moment de payer ?", plutot: ["coureur", "durag"] },
  { q: "Qui parlerait à son chat comme à un collègue ?", plutot: ["chat"] },
  { q: "Qui serait élu maire sans programme ?", plutot: ["parrain", "gobelin"] },
  { q: "Qui mettrait vingt minutes à choisir un film ?", plutot: ["randonneur", "chat"] },
  { q: "Qui ferait une sieste au milieu de la soirée ?", plutot: ["ours"] },
  { q: "Qui goûterait le piment « pour voir » ?", plutot: ["gorille", "coureur"] },
  { q: "Qui tiendrait une heure sans son téléphone ?", plutot: ["gorille", "randonneur"] },
  { q: "Qui vivrait mille ans juste pour avoir raison ?", plutot: ["gobelin", "nain"] },
  { q: "Qui arriverait déguisé alors que personne ne l'est ?", plutot: ["nain", "gobelin"] },
  { q: "Qui garderait un sac plein de sacs ?", plutot: ["parrain", "ours"] },
  { q: "Qui ferait semblant de connaître la chanson ?", plutot: ["coureur", "chat"] },
  { q: "Qui casserait un truc et dirait « c'était déjà comme ça » ?", plutot: ["gorille", "durag"] },
  { q: "Qui donnerait des conseils sur un sport jamais essayé ?", plutot: ["coureur", "parrain"] },
];

/** Pour un joueur fictif qui donne l'indice : la carte, et des indices avec la place qu'ils visent. */
export const CARTES_ROBOT: { gauche: string; droite: string; indices: [number, string][] }[] = [
  { gauche: "Repas de pauvre", droite: "Repas de roi", indices: [[14, "Pâtes au beurre"], [47, "Un couscous du dimanche"], [84, "Homard grillé"]] },
  { gauche: "Froid", droite: "Brûlant", indices: [[12, "La banquise"], [38, "Une piscine en mai"], [90, "La première gorgée de thé"]] },
  { gauche: "Calme", droite: "Chaos total", indices: [[18, "Une bibliothèque"], [66, "Un départ en vacances"], [92, "Un anniversaire de cinq ans"]] },
  { gauche: "Inutile", droite: "Indispensable", indices: [[8, "Le bouton violet"], [55, "Un parapluie"], [93, "Le chargeur"]] },
  { gauche: "Facile", droite: "Impossible", indices: [[20, "Faire une omelette"], [60, "Se garer en créneau"], [88, "Plier un drap-housse"]] },
  { gauche: "Flippant", droite: "Rassurant", indices: [[10, "Un clown dans un parking"], [35, "Un appel masqué"], [86, "L'odeur du pain"]] },
  { gauche: "Lundi", droite: "Vendredi soir", indices: [[8, "Un réveil à six heures"], [48, "Un jeudi qui se croit malin"], [92, "La première chanson dans la voiture"]] },
  { gauche: "Discret", droite: "Bruyant", indices: [[10, "Une chaussette sur du carrelage"], [52, "Un paquet de chips au cinéma"], [94, "Un voisin qui perce"]] },
  { gauche: "Radin", droite: "Généreux", indices: [[9, "Compter les glaçons"], [50, "Payer sa part au centime"], [90, "Offrir la dernière part"]] },
  { gauche: "Mou", droite: "Dur", indices: [[12, "Une frite oubliée"], [55, "Une baguette de la veille"], [95, "Un nougat de fête foraine"]] },
  { gauche: "Lent", droite: "Rapide", indices: [[7, "La file d'à côté, la nôtre"], [46, "Un tracteur en descente"], [93, "Quelqu'un qui entend « à table »"]] },
  { gauche: "Petite bêtise", droite: "Affaire d'État", indices: [[14, "Finir le lait sans le dire"], [58, "Oublier un anniversaire"], [92, "Donner la fin d'une série"]] },
];
type Noms = { a?: string; b?: string; n?: number };
/** Les répliques de L'IA, par moment. {a} et {b} : des pseudos ; {n} : un nombre. Jamais « il » ni « elle » pour un joueur. */
export const REPLIQUES = {
  accueil: ["Installez-vous. Je note déjà tout.", "Les téléphones sont vos manettes. Ne les faites pas tomber.", "Sautez, que je voie qui est réveillé.", "Bonsoir. J'ai préparé des épreuves et zéro excuse.", "Prenez place. Les bonnes places n'existent pas."],
  arrivee: ["{a} est là. La soirée peut enfin mal tourner.", "{a} arrive. Gardez vos affaires.", "Bienvenue {a}. Pose tes excuses à l'entrée.", "{a} entre sur le plateau, plein de confiance. Pour l'instant.", "Ah, {a}. Je t'avais mis une chaise. Enfin, une colonne.", "{a} rejoint la soirée. J'ai compté les cuillères.", "Voilà {a}. Quelqu'un a prévenu les autres ?", "{a} est là. Le niveau reste à confirmer.", "{a}, installe-toi. Ne touche à rien.", "Et {a}. Il ne manquait plus que ça.", "{a} arrive pile à l'heure. Notez la date.", "Je reconnais {a}. Malheureusement.", "{a} monte sur le plateau. Applaudissez, c'est gratuit.", "Bonsoir {a}. J'ai lu ton dossier."],
  depart: ["C'est parti. À la fin, une seule colonne dépassera les autres.", "Je lance la soirée. Les amitiés sont à vos risques.", "On commence. Souriez, je garde tout.", "Que le meilleur gagne. Ou à défaut, l'un de vous."],
  tirage: ["Voyons ce que le hasard vous réserve.", "Le hasard décide. Il n'a aucun goût, lui non plus.", "Je fais tourner. Ne me remerciez pas.", "Épreuve suivante. Je n'ai pas choisi, je le jure.", "Tournez manège. Enfin, tournez affiches.", "Regardez bien. Ou pas, ça ne change rien."],
  vote: ["Votez. La majorité a parfois raison.", "À vous de choisir. Assumez ensuite.", "La démocratie, en dix secondes.", "Choisissez votre défaite."],
  finale: ["Dernière épreuve. Elle compte double, donc personne n'est sauvé.", "La finale vaut double. {a}, ne te retourne pas.", "Dernière chance, à prix double.", "C'est la finale. Tout ce qui précède était un échauffement."],
  // L'annonce de chaque épreuve : une phrase, dite pendant la règle.
  controle: ["Personne n'a rien à déclarer ? On va voir.", "Marchez normalement. Enfin, essayez.", "Le contrôleur n'a dormi que deux heures. Bonne chance.", "Tout le monde a son ticket ? C'est bien ce que je pensais."],
  quiz: ["Cinq questions. Le téléphone sert à répondre, pas à chercher.", "On va voir qui a dormi au fond de la classe.", "Culture générale. Pour certains, tourisme.", "Répondez vite. Répondez juste. Un des deux suffira."],
  poids: ["Montez sur le ring. Les excuses restent en bas.", "Le ring rétrécit. Comme votre patience.", "Un seul reste debout. Les autres regarderont ses chaussures.", "On pousse, on ne mord pas."],
  qui: ["Pensez à quelqu'un. Pas trop fort.", "Votez comme les autres. C'est le but, pour une fois.", "On va enfin dire les choses.", "Rien de personnel. Enfin si, justement."],
  balance: ["Un seul sait. Les autres font semblant.", "On va voir si vous vous connaissez vraiment.", "Un indice, une aiguille, beaucoup de déception.", "Qui se ressemble pose l'aiguille au même endroit."],
  coffre: ["Le butin monte. L'alarme aussi.", "Je sais quand l'alarme sonne. Je ne dirai rien.", "La gourmandise est un vilain défaut. Allez-y.", "Sortez à temps. Ou restez, j'adore ça aussi."],
  magot: ["Un coffre, de l'or, et vos promesses. J'ai hâte.", "Mentez si vous voulez. Je regarde les visages.", "Partagez, volez, mais regardez-vous dans les yeux.", "Le dernier de la liste apprendra à nager."],
  magotSilence: ["Silence, cette fois. Vos têtes parleront pour vous.", "Plus un mot. Montrez-moi vos visages.", "Personne ne parle. Pour une fois."],
  magotPerroquet: ["Le perroquet a tout vu. Il se posera sur un menteur.", "Un perroquet surveille ce coffre. Je le paie bien.", "Mentez moins fort, le perroquet écoute."],
  magotDernier: ["Dernier coffre, le plus gros. Les amitiés s'arrêtent là.", "Il reste un coffre. Oubliez vos principes.", "Le gros lot. J'ai rarement vu des sourires aussi faux."],
  magotDoute: ["Quelqu'un a menti. Je ne dirai pas qui.", "J'ai vu une drôle de tête. Et vous ?", "Regardez bien les visages.", "Quelle belle brochette d'honnêtes gens.", "Pointez un doigt. Si c'est le mauvais, ça se paie."],
  magotPose: ["Le perroquet a choisi {a}. Il doit savoir pourquoi.", "{a} a un perroquet sur la tête. C'est mauvais signe.", "Bel oiseau, {a}. Une explication ?"],
  magotVide: ["Le perroquet ne trouve aucun menteur. Il est aussi surpris que moi.", "Aucun menteur, dit le perroquet. Il est peut-être malade.", "Aucun mensonge ce tour-ci. Le perroquet demande à être remboursé."],
  magotVol: ["{a} prend tout. Les autres ont de belles promesses.", "Tout pour {a}. Et vous, vous regardiez ailleurs.", "{a} vide le coffre. Merci de votre confiance.", "Le coffre est vide. Demandez à {a}."],
  magotBagarre: ["{a} et {b}, la même main, le même coffre.", "{a} et {b} se battent. Les honnêtes ramassent.", "Un coffre, trop de voleurs. {a} et {b} n'avaient pas répété."],
  magotPris: ["{a}, la main dans l'or. En direct à la télé.", "{a} avait pourtant l'air sincère. Non.", "Le masque {a} tombe en direct. Merci d'avoir participé.", "On cherchait un voleur. Bonsoir {a}."],
  magotSoude: ["Personne n'a volé. Vous êtes malades ?", "Tout le monde a partagé. Je double le coffre, et je note la date.", "Zéro voleur. Je ne vous reconnais plus."],
  magotTrompe: ["{a} a accusé {b} pour rien. Ça fera dix pièces.", "{b} était honnête. {a} paie.", "Erreur judiciaire. {a}, présente tes excuses à {b}."],
  magotFin: ["{a} a la bourse la plus légère. La planche est par là.", "{a}, l'eau est bonne, paraît-il.", "On allège le bateau. Au revoir {a}."],
  magotCapitaine: ["{a} prend le chapeau, et sans doute l'argenterie.", "Capitaine {a}. Le bateau est perdu.", "{a} commande. Cachez vos poches."],
  pris: ["{a} a bougé. J'ai tout vu, lui aussi.", "Flagrant délit pour {a}.", "{a} recule. La loi est la même pour tous.", "{a}, on avait dit statue.", "Même d'ici, {a}, ça se voyait.", "{a} repart en arrière. Sans correspondance.", "Contrôle pour {a}. Encore.", "{a} a cligné trop fort.", "Belle course, {a}. Dans l'autre sens."],
  siffle: ["{a} siffle. Le contrôleur adore ça.", "Merci {a}. Vraiment, merci.", "{a} a passé la barrière et a oublié ses amis.", "On a sifflé. Je ne citerai pas {a}."],
  arriveeCourse: ["{a} passe la barrière. Rien à déclarer.", "{a} est de l'autre côté. On ne posera pas de questions.", "{a} passe. Les autres, on avance.", "Barrière franchie. {a} peut maintenant siffler."],
  quizTous: ["Tout le monde a bon. C'était trop facile.", "Sans faute. Je suis presque émue.", "Tous d'accord, et tous dans le vrai. Suspect."],
  quizPersonne: ["Personne. Je vais faire comme si je n'avais rien vu.", "Zéro bonne réponse. Magnifique, dans un sens.", "Personne. On ne le dira pas à vos professeurs."],
  quizSeul: ["{a} est le seul nom sur ma liste. On va en entendre parler.", "Seule bonne réponse : {a}. Suspect.", "{a}, et rien que {a}. Les autres étaient là pour l'ambiance.", "Une bonne réponse. Merci {a}, tu sauves le niveau."],
  quizVite: ["{a} a répondu avant la fin de la question.", "{a}, {n} dixièmes. Respire.", "{a} a un doigt très cultivé.", "Trop rapide, {a}. Je vais vérifier le câble."],
  balanceTour: ["{a} connaît la réponse. Regardez son visage.", "{a} donne l'indice. Bonne chance aux autres.", "À {a} de parler. Peu, si possible.", "{a} sait. {a} souffre déjà."],
  balanceBien: ["Vous lisez dans les pensées {a}.", "Pile dessus. C'en est presque gênant.", "Quelle équipe. Je n'y suis pour rien."],
  balanceMal: ["{a} pensait être clair.", "Il faudra reparler de cet indice, {a}.", "Personne n'a compris {a}. C'est une première. Non."],
  sorti: ["{a} descend du ring. Sans escalier.", "{a} sort. {b} dit que c'était un accident.", "Et {a} s'envole.", "{b} raccompagne {a}.", "{a} prend l'air. Beaucoup d'air.", "{a} a vu le ring de très loin.", "Bon voyage {a}. {b} paie le billet.", "{a} quitte le ring par la voie rapide."],
  sortiSeul: ["{a} est tombé sans aide. Je préfère le préciser.", "Personne n'a touché {a}. Personne.", "{a} a cherché le bord. {a} l'a trouvé.", "{a} contre le vide. Victoire du vide."],
  elu: ["{a}, à l'unanimité ou presque.", "Le peuple a parlé. Désolée {a}.", "{a}. Personne n'est surpris, à part {a}.", "{a}, évidemment.", "Pas d'appel possible, {a}.", "{a}. J'avais voté pareil."],
  egalite: ["Égalité. Vous avez deux problèmes au lieu d'un.", "Partagés. Comme d'habitude.", "Égalité. Ils pourront en parler ensemble."],
  quiPersonne: ["Aucun accord entre vous. Belle ambiance.", "Chacun son avis. Quelle fatigue.", "Personne d'accord. Je ne suis pas étonnée."],
  coffreTour: ["Je rouvre. L'alarme a changé d'heure.", "Encore du butin. Vous n'apprenez jamais.", "Même coffre, autre alarme.", "On recommence. Ceux qui rient sont ceux qui sortent."],
  alarme: ["L'alarme. {n} mains dans le coffre.", "Trop tard. {n} personnes très embarrassées.", "{n} de coincés. J'ai les images.", "Ça sonne. {n} ont voulu un peu plus."],
  alarmeUn: ["L'alarme, juste pour {a}.", "{a}, seul nom sur le procès-verbal.", "Il fallait sortir, {a}.", "Une seule victime : {a}, et sa gourmandise."],
  vide: ["Tous dehors. Il restait {n} secondes.", "Personne de coincé. L'alarme était dans {n} secondes.", "Vous êtes sortis {n} secondes trop tôt. Je dis ça.", "Prudents. Encore {n} secondes de butin à prendre."],
  leader: ["{a} prend la tête. Les autres prennent des notes.", "Nouvelle colonne en tête : {a}.", "{a} passe devant. {b} fait semblant de sourire.", "{a} mène. {b}, on se tient droit.", "Changement au sommet. Bonjour {a}, au revoir {b}."],
  serie: ["{a}, encore. Ça devient personnel.", "Deux de suite pour {a}. Quelqu'un vérifie son téléphone ?", "{a} gagne encore. Je m'ennuie presque."],
  dernier: ["{a} garde les fondations. C'est important, les fondations.", "{a} voit le classement d'en bas. Belle vue.", "Courage {a}. Statistiquement, ça remonte.", "{a}, dernier rang, meilleure ambiance.", "{a} économise ses forces. Depuis le début."],
  remonte: ["{a} gagne {n} places. Il se passe quelque chose.", "{a} remonte de {n} places. J'avais prévenu.", "{n} places d'un coup pour {a}. Qui a laissé faire ?"],
  serre: ["Rien n'est joué. {a} et {b} se tiennent à {n} points.", "{n} points entre {a} et {b}. Je sors le mètre.", "{a} devant {b}, de {n} points. Respirez."],
  impots: ["Contrôle surprise. {a}, tu as des reçus ?", "{a}, les impôts ont vu ta colonne.", "Trop haut, {a}. Ça se voit de la rue."],
  choix: ["{a} ferme la marche, donc {a} décide. C'est la démocratie.", "Le pouvoir à {a}. Que pourrait-il arriver ?", "{a} choisit. Vengez-vous poliment."],
  rideau: ["Je baisse le rideau. Vous saurez à la fin.", "Plus de scores. Continuez à faire semblant.", "J'éteins les chiffres. Moi, je vois tout."],
  alliance: ["{a} et {b}, dans le même bateau. Ramez.", "{a} et {b}, faites connaissance.", "Mariage arrangé entre {a} et {b}. Félicitations."],
  prime: ["La tête {a} est mise à prix.", "Tous contre {a}. C'est moi qui invite.", "{a}, ne le prends pas mal. Enfin si."],
  echange: ["{a} et {b} échangent leurs colonnes. Avec le sourire.", "Erreur de vestiaire entre {a} et {b}.", "{a} devient {b}. Et inversement."],
  tomates: ["{n} tomates pour {a}. On ouvre une pizzeria ?", "{a} prend {n} tomates. C'est de saison.", "Arrêtez avec {a}. Non, continuez."],
  moi: ["On ne jette rien sur l'animatrice.", "Une tomate. Sur moi. Je note le nom.", "Je tiens les comptes, vous savez.", "Très mûr, merci."],
  moiFleur: ["Des fleurs. Le classement ne bougera pas.", "Merci. Ça ne t'aidera pas.", "Oh. Enfin quelqu'un de bien."],
  perdu: ["{a} a disparu. On continue, sa place reste chaude.", "Plus de nouvelles {a}. Sa colonne dort.", "{a} a coupé. Sûrement le tunnel."],
  revient: ["{a} est de retour. Rien ne s'est passé, évidemment.", "Revoilà {a}. Tu n'as rien raté. Si, tout.", "{a} revient. On avait commencé à partager tes points."],
  ceremonie: ["Avant le podium, quelques vérités.", "Quelques récompenses, d'abord. Personne n'y échappe.", "Sortez les mouchoirs. Et les dossiers."],
  premier: ["{a} gagne la soirée. Prenez une photo, ça n'arrivera pas deux fois.", "{a}, champion de la soirée. Faites du bruit.", "La soirée est à {a}. Le ménage aussi.", "{a} gagne. Je veux revoir les images."],
  photo: ["Tout le monde sur le plateau. Choisissez votre plus belle tête.", "La photo. Rentrez le ventre.", "Serrez-vous. Faites semblant de vous aimer."],
  souvenir: ["C'est dans la boîte. Personne n'a les yeux fermés, je crois.", "Elle est affreuse. Je la garde.", "Voilà. Vous ne pourrez plus dire que vous n'étiez pas là."],
} as const;
export type Moment = keyof typeof REPLIQUES;

/**
 * Ce que la soirée d'avant a déjà montré, pour ne pas se répéter à la suivante. Tout est du JSON : le serveur peut le garder, la maquette aussi.
 * Le plus ancien d'abord.
 */
export type Memoire = { vus: string[]; dites: string[]; surprises: string[]; ordre: string[] };
export const memoireVide = (): Memoire => ({ vus: [], dites: [], surprises: [], ordre: [] });
/** Un au hasard parmi ceux qui n'ont jamais servi ; sinon parmi ceux qui ont servi il y a le plus longtemps. Il passe en fin de liste. */
export function piocher<T>(l: readonly T[], cle: (x: T) => string, servis: string[], hasard: () => number): T {
  const jamais = l.filter((x) => !servis.includes(cle(x)));
  const choix = jamais.length ? jamais : [...l].sort((a, b) => servis.indexOf(cle(a)) - servis.indexOf(cle(b))).slice(0, Math.max(1, Math.floor(l.length / 3)));
  const x = choix[Math.floor(hasard() * choix.length)];
  const deja = servis.indexOf(cle(x));
  if (deja >= 0) servis.splice(deja, 1);
  servis.push(cle(x));
  return x;
}

const article = (nom: string) => (/^[aeiouyhàâéèêëîïôöùûü]/i.test(nom) ? `d'${nom}` : /^Le /.test(nom) ? `du ${nom.slice(3)}` : `de ${nom}`);
export function creerVoix(hasard: () => number, dites: string[]) {
  return (moment: Moment, { a = "", b = "", n = 0 }: Noms = {}): string =>
    piocher(REPLIQUES[moment] as readonly string[], (x) => x, dites, hasard)
      .replace(/(pensées|nouvelles|La tête|Le masque) \{a\}/, (_, m: string) => `${m} ${article(a)}`)
      .replaceAll("{a}", a)
      .replaceAll("{b}", b)
      .replaceAll("{n}", String(n))
      .replace(/\b([01]) (point|seconde|place)s\b/, "$1 $2");
}
