/** Tout ce que montre la maquette. Joueurs, scores et statues sont inventés. */

export const FIGURINES = {
  nain: "Le Nain", gobelin: "Le Roi gobelin", chat: "Le Chat", parrain: "Le Parrain", randonneur: "Le Randonneur",
  coureur: "Le Roi du mercato", gorille: "Le Gorille", ours: "L'Ours", durag: "Le Dealer",
};
/** Au milieu d'une phrase : « le Nain », « l'Ours ». */
export const dans = (id) => FIGURINES[id].replace(/^L/, "l");
/** Après « de » : « du Nain », « de l'Ours ». */
export const de = (id) => dans(id).replace(/^le /, "du ").replace(/^l'/, "de l'");
export const aLa = (id) => dans(id).replace(/^le /, "au ").replace(/^l'/, "à l'");

/** Les jeux : leur objet, et les seuils du trophée (en couleurs dès la première partie, puis bronze, argent, or). Mêmes seuils que les loges. */
export const JEUX = [
  { id: "lucarne", nom: "La lucarne", quoi: "buts marqués", paliers: [1, 20, 50, 100], moi: 62, titre: "Ballon d'or" },
  { id: "course", nom: "La course du rat", quoi: "€ en une course", paliers: [1, 200, 500, 1000], moi: 740, titre: "L'évadé fiscal" },
  { id: "neuf", nom: "Les neuf vies", quoi: "mètres grimpés", paliers: [1, 30, 75, 150], moi: 162, titre: "Le chat de gouttière" },
  { id: "poids", nom: "Le poids lourd", quoi: "victoires", paliers: [1, 10, 25, 50], moi: 12, titre: "Le mur porteur" },
  { id: "plus", nom: "Plus ou moins", quoi: "kg soulevés", paliers: [1, 100, 250, 500], moi: 90, titre: "La barre pliée" },
  { id: "bal", nom: "Le bal masqué", quoi: "intrus démasqués", paliers: [1, 5, 13, 25], moi: 6, titre: "Le masque à gaz" },
  { id: "tour", nom: "La tour du Roi gobelin", quoi: "couronnes", paliers: [1, 20, 50, 100], moi: 55, titre: "Le bras droit du Roi" },
  { id: "etage", nom: "Dernier étage", quoi: "étages", paliers: [1, 5, 10, 15], moi: 11, titre: "Tout en haut" },
  { id: "nain", nom: "Le nain et les 5 questions", quoi: "bonnes réponses", paliers: [1, 3, 4, 5], moi: 5, titre: "Le premier de la classe" },
  { id: "balance", nom: "La balance", quoi: "manches gagnées", paliers: [1, 10, 25, 50], moi: 0, titre: "L'indic" },
  { id: "file", nom: "La file", quoi: "tours parfaits", paliers: [1, 5, 13, 25], moi: 3, titre: "Le premier arrivé" },
  { id: "contrat", nom: "Le contrat", quoi: "contrats remplis", paliers: [1, 2, 5, 10], moi: 3, titre: "Le grand patron" },
  { id: "tierlist", nom: "Tierlist", quoi: "tierlists classées", paliers: [1, 5, 13, 25], moi: 14, titre: "La craie du maître" },
];
export const FINITIONS = ["", "-bronze", "-argent", "-or"];
export const NOMS_FINITIONS = ["En couleurs", "Bronze", "Argent", "Or"];
export const finition = (jeu) => jeu.paliers.filter((p) => jeu.moi >= p).length - 1;

/** Les huit objets d'une saison, un par semaine. L'ordre est celui de la planche images/arrivages.webp. */
export const SAISONS = [
  { id: "temple", nom: "Le temple", quand: "Janvier, février", compagnons: ["dragon", "ninja"], hote: "Le Dragon et Le Ninja", titre: "Le maître de rien", fond: ["#f7d9d4", "#4a201f"],
    objets: ["Lanterne", "Paravent", "Cristaux", "Tapis rond", "Gong", "Grande plante", "Wagonnet", "Sac de frappe"] },
  { id: "western", nom: "La ville sans loi", quand: "Mars, avril", compagnons: ["cowboy"], hote: "Le Cow-boy", titre: "Le hors-la-loi du mardi", fond: ["#fadfb0", "#4b3013"],
    objets: ["Cactus à lunettes", "Tonneau", "Piano", "Coffre-fort", "Cheval de bois", "Bar", "Tableau d'enquête", "Réverbère"] },
  { id: "abordage", nom: "L'abordage", quand: "Mai, juin", compagnons: ["pirate"], hote: "La Pirate", titre: "Le moussaillon en chef", fond: ["#bfdcf5", "#16324f"],
    objets: ["Coffre au trésor", "Lampe canard", "Globe", "Gouttière habitée", "Fenêtre", "Panier", "Gramophone", "Tas d'or"] },
  { id: "lagon", nom: "Le lagon", quand: "Juillet, août", compagnons: ["sirene"], hote: "La Sirène", titre: "Le noyé volontaire", fond: ["#b9ece2", "#0f4540"],
    objets: ["Parasol", "Aquarium", "Pouf", "Coiffeuse", "Fauteuil suspendu", "Barbe à papa", "Bouquet", "Lampe éventail"] },
  { id: "lune", nom: "Mission Lune", quand: "Août à octobre", compagnons: ["astronaute"], hote: "L'Astronaute", titre: "Le perdu dans l'espace", fond: ["#d3d0f4", "#282452"],
    objets: ["Lampe à lave", "Petite lune", "Néon étoile", "Borne d'arcade", "Tapis étoile", "Télé", "Boule disco", "Projecteur"] },
  { id: "manoir", nom: "Le manoir", quand: "Octobre à décembre", compagnons: ["fantome", "sorciere"], hote: "Le Fantôme et La Sorcière", titre: "Le locataire du dessous", fond: ["#dccdf0", "#33204c"],
    objets: ["Chandelier", "Squelette diplômé", "Coucou", "Bibliothèque", "Machine à écrire", "Arbre à chat", "Masque à plumes", "Rideau de velours"] },
];
export const NOMS_ARRIVAGES = [...SAISONS.flatMap((s) => s.objets), "Guirlande", "Réveil", "Cheminée", "Canapé"];

/** Les raisons d'une statue. Le groupe vote ; jamais pour soi. */
export const STATUES = {
  parrain: "Quatorze défaites de suite, la tête haute",
  nain: "Dernier partout, mais avec élégance",
  gorille: "A soulevé 620 kg et une rancune",
  chat: "Tombé 212 fois, jamais sur les pattes",
  coureur: "Trois buts vides ratés le même soir",
  ours: "A gagné sans comprendre les règles",
  randonneur: "Perdu quatre fois dans le menu",
  gobelin: "A gagné honnêtement, une fois",
  durag: "N'a rien vu, n'a rien dit, a tout vendu",
};

/** Un titre tous les cinq niveaux. Les trois premiers existent déjà sur le site (« Le pilier du comptoir » y est à renommer). */
export const TITRES_NIVEAU = [
  [5, "L'habitué"], [10, "Le pilier"], [15, "Le client douteux"], [20, "Le meuble"], [25, "Le dernier à partir"], [30, "Le patrimoine"],
  [35, "L'espèce protégée"], [40, "La légende urbaine"], [45, "Le cas d'école"], [50, "Le problème"], [55, "Le fondateur, soi-disant"], [60, "Le Minax"],
];

/** Les exploits secrets : l'indice que l'on voit, le titre gagné, et ce qu'il faut faire. `trouve` : déjà gagné dans la maquette. */
export const SECRETS = [
  { indice: "L'important, c'est de participer.", titre: "Le sportif", fait: "Perdre dix matchs de suite à La lucarne", trouve: true },
  { indice: "Courir, d'accord, mais pour l'argent, non.", titre: "Le bénévole", fait: "Finir une course du rat avec 0 €" },
  { indice: "Pour une fois, tout le monde est d'accord.", titre: "Le consensus", fait: "Être mis en D par tout le monde sur une même Tierlist" },
  { indice: "Il faut savoir rester objectif.", titre: "L'impartial", fait: "Se classer soi-même en S", trouve: true },
  { indice: "Il a une tête à ça.", titre: "Le suspect habituel", fait: "Être éliminé au premier vote trois bals de suite" },
  { indice: "Le meilleur buteur d'en face.", titre: "L'agent double", fait: "Marquer contre son camp dans les cinq dernières secondes" },
  { indice: "Même les gobelins dorment.", titre: "Le veilleur", fait: "Finir une partie entre 4 h et 5 h du matin" },
  { indice: "Un mètre. Un seul.", titre: "Le presque", fait: "Tomber à un mètre de son record aux Neuf vies", trouve: true },
  { indice: "La générosité n'a pas de prix. Enfin, si.", titre: "Le grand mécène", fait: "Offrir un seul Minax à la statue" },
  { indice: "L'hiver sera long.", titre: "L'écureuil", fait: "Garder 500 Minax un mois sans rien acheter" },
  { indice: "On avait vidé ton assiette.", titre: "Le revenant", fait: "Revenir après deux mois d'absence" },
  { indice: "Toujours le mariage des autres.", titre: "L'éternel second", fait: "Finir deuxième cinq fois de suite" },
  { indice: "Cinq sur cinq, dans l'autre sens.", titre: "Le contre-exemple", fait: "Rater les cinq questions du Nain" },
  { indice: "On voyait déjà la vue.", titre: "Le palier de trop", fait: "Tomber au 14e étage" },
  { indice: "La violence ne résout rien.", titre: "Le pacifiste", fait: "Gagner Le poids lourd sans pousser personne" },
  { indice: "Ni pour ni contre, bien au contraire.", titre: "Le Suisse", fait: "Mettre tout le monde sur la même ligne d'une Tierlist" },
  { indice: "Un peu de tout, s'il vous plaît.", titre: "Le buffet à volonté", fait: "Jouer aux treize jeux dans la même journée" },
  { indice: "À quoi ça sert ? Justement.", titre: "L'utile", fait: "Appuyer cent fois sur le bouton inutile" },
  { indice: "Rien ne va plus.", titre: "Le casino", fait: "Avoir exactement 777 Minax" },
  { indice: "La dernière goutte compte plus que les autres.", titre: "La goutte d'or", fait: "Verser l'or qui termine une statue" },
];

/** Ce que porte le perdant d'un défi entre amis, trois jours, si les deux ont dit oui. */
export const GAGES = ["Le paillasson", "En stage", "Le fan numéro 1", "Sous tutelle", "La doublure", "L'apprenti"];
