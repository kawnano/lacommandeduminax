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
];

/** Pour un joueur fictif qui donne l'indice : la carte, et des indices avec la place qu'ils visent. */
export const CARTES_ROBOT: { gauche: string; droite: string; indices: [number, string][] }[] = [
  { gauche: "Repas de pauvre", droite: "Repas de roi", indices: [[14, "Pâtes au beurre"], [47, "Un couscous du dimanche"], [84, "Homard grillé"]] },
  { gauche: "Froid", droite: "Brûlant", indices: [[12, "La banquise"], [38, "Une piscine en mai"], [90, "La première gorgée de thé"]] },
  { gauche: "Calme", droite: "Chaos total", indices: [[18, "Une bibliothèque"], [66, "Un départ en vacances"], [92, "Un anniversaire de cinq ans"]] },
  { gauche: "Inutile", droite: "Indispensable", indices: [[8, "Le bouton violet"], [55, "Un parapluie"], [93, "Le chargeur"]] },
  { gauche: "Facile", droite: "Impossible", indices: [[20, "Faire une omelette"], [60, "Se garer en créneau"], [88, "Plier un drap-housse"]] },
  { gauche: "Flippant", droite: "Rassurant", indices: [[10, "Un clown dans un parking"], [35, "Un appel masqué"], [86, "L'odeur du pain"]] },
];
export const CARTES_HUMAIN: { gauche: string; droite: string }[] = [
  { gauche: "Surcoté", droite: "Sous-coté" },
  { gauche: "Ringard", droite: "Stylé" },
  { gauche: "Pas cher", droite: "Hors de prix" },
  { gauche: "Arrive à l'heure", droite: "Arrive demain" },
  { gauche: "Aucune autorité", droite: "Le patron" },
  { gauche: "Froid", droite: "Brûlant" },
];

type Noms = { a?: string; b?: string; n?: number };
/** Les répliques de L'IA, par moment. {a} et {b} : des pseudos ; {n} : un nombre. */
export const REPLIQUES = {
  accueil: ["Installez-vous. Je note déjà tout.", "Les téléphones sont vos manettes. Ne les faites pas tomber.", "Sautez, que je voie si vous êtes réveillés."],
  arrivee: ["{a} est là. La soirée peut enfin mal tourner.", "{a} arrive. Gardez vos affaires.", "Bienvenue {a}. Pose tes excuses à l'entrée.", "{a} entre sur le plateau, très sûr de son coup."],
  depart: ["C'est parti. À la fin, une seule colonne dépassera les autres.", "Je lance la soirée. Les amitiés sont à vos risques."],
  tirage: ["Voyons ce que le hasard vous réserve.", "Le hasard décide. Il n'a aucun goût, lui non plus.", "Suivante."],
  vote: ["Votez. La majorité a parfois raison.", "À vous de choisir. Assumez ensuite."],
  finale: ["Dernière épreuve. Elle compte double, donc personne n'est sauvé.", "La finale vaut double. {a}, ne te retourne pas."],
  controle: ["Personne n'a rien à déclarer ? On va voir.", "Marchez normalement. Enfin, essayez."],
  pris: ["{a} a bougé. J'ai tout vu, lui aussi.", "Flagrant délit pour {a}.", "{a} recule. La loi est la même pour tous."],
  arriveeCourse: ["{a} passe la barrière. Rien à déclarer.", "{a} est passé. On ne posera pas de questions."],
  quiz: ["Cinq questions. Le téléphone sert à répondre, pas à chercher.", "On va voir qui a dormi au fond de la classe."],
  quizTous: ["Tout le monde a bon. C'était trop facile, je change de niveau.", "Sans faute. Je suis presque émue."],
  quizPersonne: ["Personne. Je vais faire comme si je n'avais rien vu.", "Zéro bonne réponse. Magnifique, dans un sens."],
  quizSeul: ["{a} est seul à avoir bon. Il va en parler toute la soirée.", "Seul {a} savait. Suspect."],
  quizVite: ["{a} a répondu avant la fin de la question.", "{a}, {n} dixièmes. Respire."],
  poids: ["Montez sur le ring. Les excuses restent en bas.", "Le ring rétrécit. Comme votre patience."],
  sorti: ["{a} descend du ring. Sans escalier.", "{a} sort. {b} dit que c'était un accident.", "Et {a} s'envole."],
  sortiSeul: ["{a} est tombé tout seul. Je préfère le préciser.", "Personne n'a touché {a}. Personne."],
  qui: ["Pensez à quelqu'un. Pas trop fort.", "Votez comme les autres. C'est le but, pour une fois."],
  elu: ["{a}, à l'unanimité ou presque.", "Le peuple a parlé. Désolée {a}.", "{a}. Personne n'est surpris, à part {a}."],
  egalite: ["Égalité. Vous avez deux problèmes au lieu d'un."],
  quiPersonne: ["Aucun accord entre vous. Belle ambiance."],
  balance: ["{a} connaît la réponse. Regardez son visage.", "{a} donne l'indice. Bonne chance aux autres."],
  balanceBien: ["Vous lisez dans les pensées {a}.", "Pile dessus. C'en est presque gênant."],
  balanceMal: ["{a} pensait être clair.", "Il faudra reparler de cet indice, {a}."],
  coffre: ["Promettez ce que vous voulez. Je ne répéterai rien.", "Regardez-vous dans les yeux. C'est là que ça se voit."],
  partage: ["Tout le monde partage. Je suis déçue et fière.", "Aucun voleur. Vérifiez quand même vos poches."],
  voleur: ["{a} est parti avec le coffre. Merci d'avoir joué.", "{a} a tout pris. Et il sourit."],
  bagarre: ["{n} voleurs pour un coffre. Ils repartent les mains vides.", "Trop de voleurs. Les honnêtes se partagent tout."],
  leader: ["{a} prend la tête. Les autres prennent des notes.", "Nouvelle colonne en tête : {a}.", "{a} passe devant. {b} fait semblant de sourire."],
  serie: ["{a}, encore. Ça devient personnel."],
  dernier: ["{a} garde les fondations. C'est important, les fondations."],
  remonte: ["{a} gagne {n} places. Il se passe quelque chose.", "{a} remonte de {n} places. J'avais prévenu."],
  serre: ["Rien n'est joué. {a} et {b} se tiennent à {n} points."],
  impots: ["Contrôle surprise. {a}, tu as des reçus ?"],
  choix: ["{a} est dernier, donc {a} décide. C'est la démocratie."],
  rideau: ["Je baisse le rideau. Vous saurez à la fin."],
  alliance: ["{a} et {b}, dans le même bateau. Ramez."],
  perdu: ["{a} a disparu. On continue, sa place reste chaude."],
  revient: ["{a} est de retour. Rien ne s'est passé, évidemment."],
  ceremonie: ["Avant le podium, quelques vérités."],
  premier: ["{a} gagne la soirée. Prenez une photo, ça n'arrivera pas deux fois.", "{a}, champion de la soirée. Faites du bruit, sinon il en fera."],
  photo: ["Tout le monde sur le plateau. Choisissez votre plus belle tête."],
  souvenir: ["C'est dans la boîte. Personne n'a les yeux fermés, je crois."],
} as const;
export type Moment = keyof typeof REPLIQUES;

export function creerVoix(hasard: () => number) {
  const dites = new Map<Moment, number>();
  return (moment: Moment, { a = "", b = "", n = 0 }: Noms = {}): string => {
    const l = REPLIQUES[moment];
    const depart = dites.get(moment) ?? Math.floor(hasard() * l.length);
    dites.set(moment, depart + 1);
    const article = (nom: string) => (/^[aeiouyhàâéèêëîïôöùûü]/i.test(nom) ? `d'${nom}` : /^Le /.test(nom) ? `du ${nom.slice(3)}` : `de ${nom}`);
    return l[depart % l.length].replace("dans les pensées {a}", `dans les pensées ${article(a)}`).replaceAll("{a}", a).replaceAll("{b}", b).replaceAll("{n}", String(n));
  };
}
