/* Le contenu : [nom, précision, valeur, dessin]. Sources dans ../README.md. Toutes les cartes d'un sujet se comparent entre elles. */
const nombre = (n, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: d });
const SUJETS = {
  mercato: {
    nom: "Mercato", plus: "Plus cher", moins: "Moins cher",
    ecrire: (v) => [nombre(v, v < 100 ? 1 : 0), "M€"],
    icone: '<path d="M8 4q4 3 8 0l5 3-2 5-2-1v9H7v-9l-2 1-2-5z"/>',
    cartes: [
      ["Neymar", "Paris, 2017", 222, () => maillot("paris", 10)], ["Isak", "Liverpool, 2025", 144.5, () => maillot("liverpool", 9)],
      ["João Félix", "Atlético, 2019", 126, () => maillot("atletico", 7)], ["Griezmann", "Barcelone, 2019", 120, () => maillot("barcelone", 17)],
      ["Pogba", "Man United, 2016", 105, () => maillot("manutd", 6)], ["Bellingham", "Real Madrid, 2023", 103, () => maillot("madrid", 5)],
      ["Cristiano Ronaldo", "Real Madrid, 2009", 94, () => maillot("madrid", 9)], ["Van Dijk", "Liverpool, 2018", 84.5, () => maillot("liverpool", 4)],
      ["Zidane", "Real Madrid, 2001", 77.5, () => maillot("madrid", 5)], ["De Bruyne", "Man City, 2015", 75, () => maillot("mancity", 17)],
      ["Zlatan", "Barcelone, 2009", 69.5, () => maillot("barcelone", 9)], ["Mahrez", "Man City, 2018", 67.8, () => maillot("mancity", 26)],
      ["Kaká", "Real Madrid, 2009", 65, () => maillot("madrid", 8)], ["Haaland", "Man City, 2022", 60, () => maillot("mancity", 9)],
      ["Hakimi", "Paris, 2021", 60, () => maillot("paris", 2)], ["Enzo Fernández", "Chelsea, 2023", 121, () => maillot("chelsea", 5)],
    ],
  },
  pays: {
    nom: "Pays", plus: "Plus peuplé", moins: "Moins peuplé", sous: "habitants",
    ecrire: (v) => (v >= 1000 ? [nombre(v / 1000, 2), "milliard"] : v < 1 ? [nombre(Math.round(v * 1000)), "mille"] : [nombre(v, v < 20 ? 1 : 0), "millions"]),
    icone: '<path d="M5 21V4M5 5q4-2 7 0t7 0v9q-4 2-7 0t-7 0"/>',
    cartes: [
      ["Inde", 1476.6, "inde"], ["Chine", 1412.9, "chine"], ["États-Unis", 349, "usa"], ["Indonésie", 287.9, "indonesie"], ["Nigéria", 242.4, "nigeria"], ["Brésil", 213.6, "bresil"],
      ["Russie", 143.4, "russie"], ["Japon", 122.4, "japon"], ["Égypte", 120.1, "egypte"], ["Vietnam", 102.2, "vietnam"], ["Turquie", 87.9, "turquie"], ["Allemagne", 83.6, "allemagne"],
      ["France", 66.7, "france"], ["Italie", 58.9, "italie"], ["Algérie", 48, "algerie"], ["Espagne", 47.9, "espagne"], ["Maroc", 38.8, "maroc"], ["Pologne", 37.8, "pologne"],
      ["Côte d'Ivoire", 33.5, "coteivoire"], ["Cameroun", 30.6, "cameroun"], ["Sénégal", 19.4, "senegal"], ["Pays-Bas", 18.4, "paysbas"], ["Tunisie", 12.4, "tunisie"],
      ["Belgique", 11.8, "belgique"], ["Suède", 10.7, "suede"], ["Portugal", 10.4, "portugal"], ["Suisse", 9, "suisse"], ["Islande", 0.402, "islande"],
    ].map(([n, v, d]) => [n, null, v, () => drapeau(d)]),
  },
  monuments: {
    nom: "Monuments", plus: "Plus haut", moins: "Moins haut", sous: "hauteur",
    ecrire: (v) => [nombre(v), "m"],
    icone: '<path d="M12 3l1 8 4 10M12 3l-1 8-4 10M9.500 14h5"/>'.replace("9.500", "9.5"),
    cartes: [
      ["Burj Khalifa", 828, "burj"], ["Tokyo Skytree", 634, "skytree"], ["Tour CN", 553, "cntower"], ["Empire State", 443, "empire"], ["Tour Eiffel", 330, "eiffel"],
      ["Tour Montparnasse", 210, "montparnasse"], ["Mosquée Hassan II", 200, "hassan"], ["Sagrada Família", 172, "sagrada"], ["Khéops", 139, "kheops"], ["Atomium", 102, "atomium"],
      ["Big Ben", 96, "bigben"], ["Statue de la Liberté", 93, "liberte"], ["Taj Mahal", 73, "taj"], ["Tour de Pise", 56, "pise"], ["Arc de Triomphe", 50, "arc"], ["Christ de Rio", 38, "christ"],
    ].map(([n, v, d]) => [n, null, v, () => monument(d)]),
  },
  films: {
    nom: "Films", plus: "Plus long", moins: "Moins long", sous: "durée",
    ecrire: (v) => { const m = Math.round(v); return [`${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`, ""]; },
    icone: '<path d="M4 9h16v11H4zM4 9l1-5 15-1v3zM9 4l2 4M14.500 3.500l2 4"/>'.replace("14.500 3.500", "14.5 3.5"),
    cartes: [
      ["Le Retour du roi", 201, "anneaux"], ["Titanic", 194, "titanic"], ["Le Parrain", 175, "parrain"], ["Interstellar", 169, "interstellar"], ["Gladiator", 155, "gladiator"], ["Inception", 148, "inception"],
      ["Forrest Gump", 142, "forrest"], ["Matrix", 136, "matrix"], ["Jurassic Park", 127, "jurassic"], ["Les Dents de la mer", 124, "dents"], ["Retour vers le futur", 116, "retour"],
      ["Shrek", 90, "shrek"], ["Le Roi lion", 88, "lion"], ["Toy Story", 81, "toystory"],
    ].map(([n, v, d]) => [n, null, v, () => film(d)]),
  },
  nous: {
    nom: "Entre nous", plus: "Plus", moins: "Moins", sous: "parties jouées",
    ecrire: (v) => [nombre(v), ""],
    icone: '<circle cx="9" cy="8" r="3.5"/><path d="M2.500 20q0-7 6.500-7t6.500 7M15.500 5a3.500 3.500 0 0 1 0 6.500M18 13.500q3.500 1.500 3.500 6.500"/>'.replace(/(\.\d)00/g, "$1"),
    /* Nombres inventés pour la maquette : sur le site, ceux de l'historique des parties. */
    cartes: [["Le Nain", 212, "nain"], ["Le Roi gobelin", 164, "gobelin"], ["Le Chat", 148, "chat"], ["Le Parrain", 57, "parrain"], ["Le Randonneur", 96, "randonneur"], ["Le Roi du mercato", 301, "coureur"], ["Le Gorille", 121, "gorille"], ["L'Ours", 34, "ours"], ["Le Dealer", 78, "durag"]].map(([n, v, d]) => [n, null, v, () => membre(d)]),
  },
};
/* Le classement, inventé lui aussi : [figurine, nom, kilos]. */
const RANGS = [["ours", "L'Ours", 60], ["parrain", "Le Parrain", 100], ["chat", "Le Chat", 160], ["gobelin", "Le Roi gobelin", 230], ["nain", "Le Nain", 310], ["durag", "Le Dealer", 400], ["randonneur", "Le Randonneur", 520], ["coureur", "Le Roi du mercato", 680]];
