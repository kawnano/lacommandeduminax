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
    nom: "Films", plus: "Plus gros", moins: "Moins gros", sous: "recettes",
    ecrire: (v) => [nombre(v), "M$"],
    icone: '<path d="M4 9h16v11H4zM4 9l1-5 15-1v3zM9 4l2 4M14.5 3.5l2 4"/>',
    cartes: [
      ["Avengers: Endgame", 2943, "avengers"], ["Avatar", 2924, "avatar"], ["Titanic", 2223, "titanic"], ["Spider-Man: No Way Home", 1921, "spiderman"], ["Top Gun: Maverick", 1452, "topgun"], ["Barbie", 1448, "barbie"],
      ["Super Mario Bros.", 1367, "mario"], ["La Reine des neiges", 1269, "neige"], ["Le Retour du roi", 1126, "anneaux"], ["Skyfall", 1111, "skyfall"], ["Joker", 1079, "joker"], ["Jurassic Park", 1058, "jurassic"],
      ["The Dark Knight", 1010, "chevalier"], ["Le Roi lion", 988, "lion"], ["Oppenheimer", 986, "oppenheimer"], ["Harry Potter 1", 967, "potter"], ["Le Monde de Nemo", 936, "nemo"], ["Shrek 2", 934, "shrek"],
      ["Bohemian Rhapsody", 879, "bohemian"], ["Inception", 839, "inception"], ["Interstellar", 759, "interstellar"], ["Forrest Gump", 678, "forrest"], ["Les Dents de la mer", 495, "dents"], ["Matrix", 467, "matrix"],
      ["Cars", 462, "cars"], ["300", 454, "troiscents"], ["Gladiator", 452, "gladiator"], ["Ocean's Eleven", 451, "oceans"], ["Django Unchained", 450, "django"], ["Dune", 430, "dune"], ["Seul au monde", 427, "ballon"],
      ["Chihiro", 396, "chihiro"], ["Retour vers le futur", 394, "retour"], ["Le Loup de Wall Street", 390, "loup"], ["Toy Story", 385, "toystory"], ["Le Parrain", 250, "parrain"], ["Pulp Fiction", 213, "pulp"], ["Fight Club", 101, "fight"],
    ].map(([n, v, d]) => [n, null, v, () => film(d)]),
  },
  series: {
    nom: "Séries", plus: "Plus long", moins: "Moins long", sous: "épisodes",
    ecrire: (v) => [nombre(v), ""],
    icone: '<rect x="3" y="7" width="18" height="12" rx="2.5"/><path d="M8 2.500l4 4.500 4-4.500M8 22h8"/>'.replace(/\.500/g, ".5"),
    cartes: [
      ["Kaamelott", 458, "kaamelott"], ["Dragon Ball Z", 291, "boule"], ["The Big Bang Theory", 279, "bang"], ["Friends", 236, "friends"], ["X-Files", 218, "xfiles"], ["How I Met Your Mother", 208, "parapluie"],
      ["24 Heures chrono", 204, "chrono"], ["The Office", 201, "office"], ["The Walking Dead", 177, "marcheurs"], ["Dr House", 177, "house"], ["Malcolm", 151, "malcolm"], ["Suits", 134, "suits"], ["Lost", 121, "lost"],
      ["Dexter", 96, "dexter"], ["Prison Break", 90, "prison"], ["Vikings", 89, "vikings"], ["Game of Thrones", 73, "trone"], ["Breaking Bad", 62, "breaking"], ["Stranger Things", 42, "stranger"], ["La Casa de papel", 41, "casa"],
      ["Death Note", 37, "cahier"], ["Peaky Blinders", 36, "peaky"], ["Black Mirror", 33, "miroir"], ["Squid Game", 22, "squid"], ["Arcane", 18, "arcane"], ["Sherlock", 13, "sherlock"], ["Chernobyl", 5, "chernobyl"],
    ].map(([n, v, d]) => [n, null, v, () => serie(d)]),
  },
  musique: {
    nom: "Musique", plus: "Plus écouté", moins: "Moins écouté", sous: "auditeurs par mois",
    ecrire: (v) => [nombre(v, v < 100 ? 1 : 0), "millions"],
    icone: '<circle cx="7" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M10 18V6l10-2v12"/>',
    cartes: [
      ["Bruno Mars", 122, "#7a2f1f", "#f3b73c", "BM"], ["The Weeknd", 120.5, "#8f1a16", "#ff6a4a", "TW"], ["Rihanna", 114, "#1f8f7a", "#ffd9c2", "R"], ["Taylor Swift", 99.9, "#c9a7d8", "#fff1b8", "TS"], ["Drake", 96.2, "#23262e", "#f0b23c", "D"],
      ["Lady Gaga", 93.9, "#d9327a", "#dff1f8", "LG"], ["Ed Sheeran", 93.4, "#e8742c", "#ffe7a1", "ES"], ["Bad Bunny", 92.7, "#f3c433", "#e2505a", "BB"], ["Coldplay", 89.3, "#2b5fa8", "#ffd23c", "CP"], ["Shakira", 79.1, "#b3602a", "#f7d9a0", "S"],
      ["David Guetta", 77.8, "#3f9bff", "#e6edf0", "DG"], ["Michael Jackson", 77.4, "#c3202b", "#fff", "MJ"], ["Billie Eilish", 76.7, "#2f7d4a", "#b9f26a", "BE"], ["Dua Lipa", 73.5, "#f0418a", "#c5f0ff", "DL"], ["Eminem", 72.7, "#5b6b78", "#f4f0ea", "E"],
      ["Kanye West", 71.7, "#d9702f", "#f7c7a0", "KW"], ["Kendrick Lamar", 69.7, "#4a5a3a", "#e0d2a0", "KL"], ["Travis Scott", 68.6, "#6a4426", "#e0a92e", "TS"], ["Queen", 60.7, "#5a3a8a", "#f3c433", "Q"], ["Adele", 59.9, "#3f4d5a", "#e9e2d2", "A"],
      ["Arctic Monkeys", 58.6, "#17181c", "#fff", "AM"], ["Linkin Park", 53.9, "#9c4a30", "#dfe8ea", "LP"], ["50 Cent", 45.8, "#2a3547", "#c9d3d6", "50"], ["ABBA", 39.8, "#2b7fc0", "#ffe08a", "ABBA"], ["Snoop Dogg", 38.9, "#2f5d3a", "#a5ecae", "SD"],
      ["Nirvana", 37.9, "#1f86b8", "#ffe95a", "N"], ["Gorillaz", 37.4, "#48808a", "#f7a7bd", "G"], ["AC/DC", 34.8, "#8f1a16", "#c9d3d6", "AC"], ["Metallica", 33.4, "#3a3d45", "#8fb3d9", "M"], ["The Beatles", 31.8, "#e59a52", "#fff", "B"],
      ["Daft Punk", 28.5, "#c9a24a", "#e6edf0", "DP"], ["2Pac", 28.2, "#33404d", "#f0a04a", "2P"], ["Bob Marley", 21.7, "#2f7d4a", "#f3c433", "BM"], ["Stromae", 17.3, "#4fb8a0", "#ffd9c2", "S"], ["Céline Dion", 18, "#e6c9d2", "#c98aa0", "CD"],
      ["GIMS", 16.6, "#2a2130", "#f3b73c", "G"], ["Indila", 10.5, "#a3481c", "#f7d9a0", "I"], ["Aya Nakamura", 8.6, "#f08b3e", "#ffe3ec", "AN"], ["Jul", 8.5, "#6fd0f0", "#fff", "J"],
    ].map(([n, v, ...d]) => [n, null, v, () => vinyle(...d)]),
  },
};
/* Le classement, inventé lui aussi : [figurine, nom, kilos]. */
const RANGS = [["ours", "L'Ours", 60], ["parrain", "Le Parrain", 100], ["chat", "Le Chat", 160], ["gobelin", "Le Roi gobelin", 230], ["nain", "Le Nain", 310], ["durag", "Le Dealer", 400], ["randonneur", "Le Randonneur", 520], ["coureur", "Le Roi du mercato", 680]];
