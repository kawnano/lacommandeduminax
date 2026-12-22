/* Le contenu. Sources dans ../README.md.
   Un paquet = des cartes qui se comparent entre elles : { n: nom, p: précision, art: dessin, une valeur par mesure }. */
const nombre = (n, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: d });

/* Ce qu'on peut comparer. `loin` dit si deux valeurs sont faciles à départager : 1 = égales, 2 = évident.
   Pour une note ou une année, c'est la différence qui compte, pas le rapport. */
const rapport = (a, b) => Math.max(a, b) / Math.min(a, b);
const difference = (pas) => (a, b) => 1 + Math.abs(a - b) / pas;
const IC = {
  pieces: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  temps: '<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>',
  note: '<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>',
  date: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8.5 2.5v5M15.5 2.5v5"/>',
  pile: '<path d="M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5"/>',
  gens: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20q0-7 6.5-7t6.5 7M15.5 5a3.5 3.5 0 0 1 0 6.5M18 13.5q3.5 1.5 3.5 6.5"/>',
  vite: '<path d="M4 18a9 9 0 1 1 16 0M12 14l4-5"/>',
  haut: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
};
const annee = (titre) => ({ titre, plus: "Plus récent", moins: "Plus ancien", icone: IC.date, loin: difference(25), ecrire: (v) => [String(Math.round(v)), ""] });
const noteDuPublic = { titre: "Note du public", plus: "Meilleure", moins: "Moins bonne", icone: IC.note, loin: difference(1.7), ecrire: (v) => [nombre(v, 1), "sur 10"] };
const MESURES = {
  prix: { titre: "Prix du transfert", plus: "Plus cher", moins: "Moins cher", icone: IC.pieces, ecrire: (v) => [nombre(v, v < 100 ? 1 : 0), "M€"] },
  habitants: { titre: "Habitants", plus: "Plus peuplé", moins: "Moins peuplé", icone: IC.gens, ecrire: (v) => (v >= 1000 ? [nombre(v / 1000, 2), "milliard"] : v < 1 ? [nombre(Math.round(v * 1000)), "mille"] : [nombre(v, v < 20 ? 1 : 0), "millions"]) },
  hauteur: { titre: "Hauteur", plus: "Plus haut", moins: "Moins haut", icone: IC.haut, ecrire: (v) => [nombre(v), "m"] },
  recettes: { titre: "Recettes au cinéma", plus: "Plus gros", moins: "Moins gros", icone: IC.pieces, ecrire: (v) => [nombre(v), "M$"] },
  duree: { titre: "Durée du film", plus: "Plus long", moins: "Moins long", icone: IC.temps, loin: difference(75), ecrire: (v) => { const m = Math.round(v); return [`${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`, ""]; } },
  note: noteDuPublic, sortie: annee("Année de sortie"),
  budget: { titre: "Budget du film", plus: "Plus cher", moins: "Moins cher", icone: IC.pieces, ecrire: (v) => [nombre(v), "M$"] },
  episodes: { titre: "Nombre d'épisodes", plus: "Plus", moins: "Moins", icone: IC.pile, ecrire: (v) => [nombre(v), "épisodes"] },
  saisons: { titre: "Nombre de saisons", plus: "Plus", moins: "Moins", icone: IC.pile, ecrire: (v) => [nombre(v), Math.round(v) > 1 ? "saisons" : "saison"] },
  noteSerie: noteDuPublic, debut: annee("Année de début"),
  auditeurs: { titre: "Auditeurs par mois", plus: "Plus écouté", moins: "Moins écouté", icone: IC.gens, ecrire: (v) => [nombre(v, v < 100 ? 1 : 0), "millions"] },
  dureeTitre: { titre: "Durée du morceau", plus: "Plus long", moins: "Moins long", icone: IC.temps, loin: difference(140), ecrire: (v) => { const t = Math.round(v); return [`${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, "min"]; } },
  sortieTitre: annee("Année de sortie"),
  tempo: { titre: "Vitesse du morceau", plus: "Plus rapide", moins: "Moins rapide", icone: IC.vite, loin: difference(45), ecrire: (v) => [nombre(v), "BPM"] },
};
/* Les valeurs d'une carte sont dans l'ordre des mesures de son paquet ; null = on ne sait pas, la question n'est pas posée. */
const paquet = (mesures, lignes, faire) => ({ mesures, cartes: lignes.map((l) => { const { n, p, v, art } = faire(...l); return { n, p, art, ...Object.fromEntries(mesures.map((m, i) => [m, [v].flat()[i] ?? null])) }; }) });
const PAQUETS = {
  mercato: paquet(["prix"], [
      ["Neymar", "Paris, 2017", [222], () => maillot("paris", 10)], ["Isak", "Liverpool, 2025", [144.5], () => maillot("liverpool", 9)],
      ["João Félix", "Atlético, 2019", [126], () => maillot("atletico", 7)], ["Griezmann", "Barcelone, 2019", [120], () => maillot("barcelone", 17)],
      ["Pogba", "Man United, 2016", [105], () => maillot("manutd", 6)], ["Bellingham", "Real Madrid, 2023", [103], () => maillot("madrid", 5)],
      ["Cristiano Ronaldo", "Real Madrid, 2009", [94], () => maillot("madrid", 9)], ["Van Dijk", "Liverpool, 2018", [84.5], () => maillot("liverpool", 4)],
      ["Zidane", "Real Madrid, 2001", [77.5], () => maillot("madrid", 5)], ["De Bruyne", "Man City, 2015", [75], () => maillot("mancity", 17)],
      ["Zlatan", "Barcelone, 2009", [69.5], () => maillot("barcelone", 9)], ["Mahrez", "Man City, 2018", [67.8], () => maillot("mancity", 26)],
      ["Kaká", "Real Madrid, 2009", [65], () => maillot("madrid", 8)], ["Haaland", "Man City, 2022", [60], () => maillot("mancity", 9)],
      ["Hakimi", "Paris, 2021", [60], () => maillot("paris", 2)], ["Enzo Fernández", "Chelsea, 2023", [121], () => maillot("chelsea", 5)],
  ], (n, p, v, art) => ({ n, p, v, art })),
  pays: paquet(["habitants"], [
      ["Inde", 1476.6, "inde"], ["Chine", 1412.9, "chine"], ["États-Unis", 349, "usa"], ["Indonésie", 287.9, "indonesie"], ["Nigéria", 242.4, "nigeria"], ["Brésil", 213.6, "bresil"],
      ["Russie", 143.4, "russie"], ["Japon", 122.4, "japon"], ["Égypte", 120.1, "egypte"], ["Vietnam", 102.2, "vietnam"], ["Turquie", 87.9, "turquie"], ["Allemagne", 83.6, "allemagne"],
      ["France", 66.7, "france"], ["Italie", 58.9, "italie"], ["Algérie", 48, "algerie"], ["Espagne", 47.9, "espagne"], ["Maroc", 38.8, "maroc"], ["Pologne", 37.8, "pologne"],
      ["Côte d'Ivoire", 33.5, "coteivoire"], ["Cameroun", 30.6, "cameroun"], ["Sénégal", 19.4, "senegal"], ["Pays-Bas", 18.4, "paysbas"], ["Tunisie", 12.4, "tunisie"],
      ["Belgique", 11.8, "belgique"], ["Suède", 10.7, "suede"], ["Portugal", 10.4, "portugal"], ["Suisse", 9, "suisse"], ["Islande", 0.402, "islande"],
  ], (n, v, d) => ({ n, v, art: () => drapeau(d) })),
  monuments: paquet(["hauteur"], [
      ["Burj Khalifa", 828, "burj"], ["Tokyo Skytree", 634, "skytree"], ["Tour CN", 553, "cntower"], ["Empire State", 443, "empire"], ["Tour Eiffel", 330, "eiffel"],
      ["Tour Montparnasse", 210, "montparnasse"], ["Mosquée Hassan II", 200, "hassan"], ["Sagrada Família", 172, "sagrada"], ["Khéops", 139, "kheops"], ["Atomium", 102, "atomium"],
      ["Big Ben", 96, "bigben"], ["Statue de la Liberté", 93, "liberte"], ["Taj Mahal", 73, "taj"], ["Tour de Pise", 56, "pise"], ["Arc de Triomphe", 50, "arc"], ["Christ de Rio", 38, "christ"],
  ], (n, v, d) => ({ n, v, art: () => monument(d) })),
  films: paquet(["recettes", "duree", "note", "sortie", "budget"], [
      ["Avengers: Endgame", [2943, 181, 8.2, 2019, 356], "avengers"], ["Avatar", [2924, 162, 7.6, 2009, 237], "avatar"], ["Titanic", [2223, 194, 7.9, 1997, 200], "titanic"], ["Spider-Man: No Way Home", [1921, 148, 7.9, 2021, 200], "spiderman"], ["Top Gun: Maverick", [1452, 131, 8.2, 2022, 170], "topgun"], ["Barbie", [1448, 114, 7, 2023, 145], "barbie"],
      ["Super Mario Bros.", [1367, 92, 7.6, 2023, 100], "mario"], ["La Reine des neiges", [1269, 102, 7.2, 2013, 150], "neige"], ["Le Retour du roi", [1126, 201, 8.5, 2003, 94], "anneaux"], ["Skyfall", [1111, 143, 7.2, 2012, 200], "skyfall"], ["Joker", [1079, 122, 8.1, 2019, 55], "joker"], ["Jurassic Park", [1058, 127, 8, 1993, 63], "jurassic"],
      ["The Dark Knight", [1010, 152, 8.5, 2008, 185], "chevalier"], ["Le Roi lion", [988, 88, 8.3, 1994, 45], "lion"], ["Oppenheimer", [986, 181, 8.1, 2023, 100], "oppenheimer"], ["Harry Potter 1", [967, 152, 7.9, 2001, 125], "potter"], ["Le Monde de Nemo", [936, 100, 7.8, 2003, 94], "nemo"], ["Shrek 2", [934, 93, 7.3, 2004, 150], "shrek"],
      ["Bohemian Rhapsody", [879, 135, 8, 2018, 52], "bohemian"], ["Inception", [839, 148, 8.4, 2010, 160], "inception"], ["Interstellar", [759, 169, 8.5, 2014, 165], "interstellar"], ["Forrest Gump", [678, 142, 8.5, 1994, 55], "forrest"], ["Les Dents de la mer", [495, 124, 7.7, 1975, 7], "dents"], ["Matrix", [467, 136, 8.2, 1999, 63], "matrix"],
      ["Cars", [462, 117, 7, 2006, 120], "cars"], ["300", [454, 117, 7.2, 2007, 65], "troiscents"], ["Gladiator", [452, 155, 8.2, 2000, 103], "gladiator"], ["Ocean's Eleven", [451, 117, 7.4, 2001, 85], "oceans"], ["Django Unchained", [450, 165, 8.2, 2012, 100], "django"], ["Dune", [430, 155, 7.8, 2021, 165], "dune"], ["Seul au monde", [427, 144, 7.7, 2000, 90], "ballon"],
      ["Chihiro", [396, 125, 8.5, 2001, 19], "chihiro"], ["Retour vers le futur", [394, 116, 8.3, 1985, 19], "retour"], ["Le Loup de Wall Street", [390, 180, 8, 2013, 100], "loup"], ["Toy Story", [385, 81, 8, 1995, 30], "toystory"], ["Le Parrain", [250, 175, 8.7, 1972, 6], "parrain"], ["Pulp Fiction", [213, 154, 8.5, 1994, 8], "pulp"], ["Fight Club", [101, 139, 8.4, 1999, 63], "fight"],
  ], (n, v, d) => ({ n, v, art: () => film(d) })),
  series: paquet(["episodes", "saisons", "noteSerie", "debut"], [
      ["Kaamelott", [458, 6, 8.2, 2005], "kaamelott"], ["Dragon Ball Z", [291, 9, 8.3, 1989], "boule"], ["The Big Bang Theory", [279, 12, 7.9, 2007], "bang"], ["Friends", [236, 10, 8.4, 1994], "friends"], ["X-Files", [218, 11, 8.4, 1993], "xfiles"], ["How I Met Your Mother", [208, 9, 8.1, 2005], "parapluie"],
      ["24 Heures chrono", [204, 9, 7.8, 2001], "chrono"], ["The Office", [201, 9, 8.6, 2005], "office"], ["The Walking Dead", [177, 11, 8.1, 2010], "marcheurs"], ["Dr House", [177, 8, 8.6, 2004], "house"], ["Malcolm", [151, 7, 8.5, 2000], "malcolm"], ["Suits", [134, 9, 8.2, 2011], "suits"], ["Lost", [121, 6, 7.9, 2004], "lost"],
      ["Dexter", [96, 8, 8.2, 2006], "dexter"], ["Prison Break", [90, 5, 8.1, 2005], "prison"], ["Vikings", [89, 6, 8.1, 2013], "vikings"], ["Game of Thrones", [73, 8, 8.5, 2011], "trone"], ["Breaking Bad", [62, 5, 8.9, 2008], "breaking"], ["Stranger Things", [42, 5, 8.6, 2016], "stranger"], ["La Casa de papel", [41, null, 8.2, 2017], "casa"],
      ["Death Note", [37, 1, 8.6, 2006], "cahier"], ["Peaky Blinders", [36, 6, 8.5, 2013], "peaky"], ["Black Mirror", [33, 7, 8.3, 2011], "miroir"], ["Squid Game", [22, 3, 7.8, 2021], "squid"], ["Arcane", [18, 2, 8.8, 2021], "arcane"], ["Sherlock", [13, 4, 8.5, 2010], "sherlock"], ["Chernobyl", [5, 1, 8.7, 2019], "chernobyl"],
  ], (n, v, d) => ({ n, v, art: () => serie(d) })),
  artistes: paquet(["auditeurs"], [
      ["Bruno Mars", 122, "#7a2f1f", "#f3b73c", "BM"], ["The Weeknd", 120.5, "#8f1a16", "#ff6a4a", "TW"], ["Rihanna", 114, "#1f8f7a", "#ffd9c2", "R"], ["Taylor Swift", 99.9, "#c9a7d8", "#fff1b8", "TS"], ["Drake", 96.2, "#23262e", "#f0b23c", "D"],
      ["Lady Gaga", 93.9, "#d9327a", "#dff1f8", "LG"], ["Ed Sheeran", 93.4, "#e8742c", "#ffe7a1", "ES"], ["Bad Bunny", 92.7, "#f3c433", "#e2505a", "BB"], ["Coldplay", 89.3, "#2b5fa8", "#ffd23c", "CP"], ["Shakira", 79.1, "#b3602a", "#f7d9a0", "S"],
      ["David Guetta", 77.8, "#3f9bff", "#e6edf0", "DG"], ["Michael Jackson", 77.4, "#c3202b", "#fff", "MJ"], ["Billie Eilish", 76.7, "#2f7d4a", "#b9f26a", "BE"], ["Dua Lipa", 73.5, "#f0418a", "#c5f0ff", "DL"], ["Eminem", 72.7, "#5b6b78", "#f4f0ea", "E"],
      ["Kanye West", 71.7, "#d9702f", "#f7c7a0", "KW"], ["Kendrick Lamar", 69.7, "#4a5a3a", "#e0d2a0", "KL"], ["Travis Scott", 68.6, "#6a4426", "#e0a92e", "TS"], ["Queen", 60.7, "#5a3a8a", "#f3c433", "Q"], ["Adele", 59.9, "#3f4d5a", "#e9e2d2", "A"],
      ["Arctic Monkeys", 58.6, "#17181c", "#fff", "AM"], ["Linkin Park", 53.9, "#9c4a30", "#dfe8ea", "LP"], ["50 Cent", 45.8, "#2a3547", "#c9d3d6", "50"], ["ABBA", 39.8, "#2b7fc0", "#ffe08a", "ABBA"], ["Snoop Dogg", 38.9, "#2f5d3a", "#a5ecae", "SD"],
      ["Nirvana", 37.9, "#1f86b8", "#ffe95a", "N"], ["Gorillaz", 37.4, "#48808a", "#f7a7bd", "G"], ["AC/DC", 34.8, "#8f1a16", "#c9d3d6", "AC"], ["Metallica", 33.4, "#3a3d45", "#8fb3d9", "M"], ["The Beatles", 31.8, "#e59a52", "#fff", "B"],
      ["Daft Punk", 28.5, "#c9a24a", "#e6edf0", "DP"], ["2Pac", 28.2, "#33404d", "#f0a04a", "2P"], ["Bob Marley", 21.7, "#2f7d4a", "#f3c433", "BM"], ["Stromae", 17.3, "#4fb8a0", "#ffd9c2", "S"], ["Céline Dion", 18, "#e6c9d2", "#c98aa0", "CD"],
      ["GIMS", 16.6, "#2a2130", "#f3b73c", "G"], ["Indila", 10.5, "#a3481c", "#f7d9a0", "I"], ["Aya Nakamura", 8.6, "#f08b3e", "#ffe3ec", "AN"], ["Jul", 8.5, "#6fd0f0", "#fff", "J"],
  ], (n, v, ...d) => ({ n, v, art: () => vinyle(...d) })),
  titres: paquet(["dureeTitre", "sortieTitre", "tempo"], [
      ["Billie Jean", "Michael Jackson", [294, 1982, 117], "#c3202b", "#fff", "MJ"],
      ["Bohemian Rhapsody", "Queen", [354, 1975, null], "#5a3a8a", "#f3c433", "Q"],
      ["Blinding Lights", "The Weeknd", [200, 2019, 171], "#8f1a16", "#ff6a4a", "TW"],
      ["Shape of You", "Ed Sheeran", [233, 2017, 96], "#e8742c", "#ffe7a1", "ES"],
      ["Smells Like Teen Spirit", "Nirvana", [301, 1991, 117], "#1f86b8", "#ffe95a", "N"],
      ["Get Lucky", "Daft Punk", [369, 2013, 116], "#c9a24a", "#e6edf0", "DP"],
      ["One More Time", "Daft Punk", [320, 2000, 123], "#c9a24a", "#e6edf0", "DP"],
      ["Lose Yourself", "Eminem", [326, 2002, 171], "#5b6b78", "#f4f0ea", "E"],
      ["Rolling in the Deep", "Adele", [228, 2010, 105], "#3f4d5a", "#e9e2d2", "A"],
      ["Bad Guy", "Billie Eilish", [194, 2019, 135], "#2f7d4a", "#b9f26a", "BE"],
      ["Hips Don't Lie", "Shakira", [218, 2006, 100], "#b3602a", "#f7d9a0", "S"],
      ["Hey Jude", "The Beatles", [431, 1968, null], "#e59a52", "#fff", "B"],
      ["Hotel California", "Eagles", [391, 1976, null], "#d9702f", "#ffe08a", "E"],
      ["Stairway to Heaven", "Led Zeppelin", [482, 1971, null], "#4a5a3a", "#e0d2a0", "LZ"],
      ["Numb", "Linkin Park", [187, 2003, 110], "#9c4a30", "#dfe8ea", "LP"],
      ["In da Club", "50 Cent", [193, 2003, 90], "#2a3547", "#c9d3d6", "50"],
      ["Seven Nation Army", "The White Stripes", [231, 2003, 124], "#e2303c", "#fff", "WS"],
      ["Viva la Vida", "Coldplay", [242, 2008, 138], "#2b5fa8", "#ffd23c", "CP"],
      ["Titanium", "David Guetta", [245, 2011, 126], "#3f9bff", "#e6edf0", "DG"],
      ["Alors on danse", "Stromae", [206, 2009, 120], "#4fb8a0", "#ffd9c2", "S"],
      ["Papaoutai", "Stromae", [232, 2013, 116], "#4fb8a0", "#ffd9c2", "S"],
      ["Dernière danse", "Indila", [213, 2013, null], "#a3481c", "#f7d9a0", "I"],
      ["Djadja", "Aya Nakamura", [171, 2018, null], "#f08b3e", "#ffe3ec", "AN"],
      ["Despacito", "Luis Fonsi", [228, 2017, 89], "#f3c433", "#4fb8a0", "LF"],
      ["Uptown Funk", "Bruno Mars", [270, 2014, 115], "#7a2f1f", "#f3b73c", "BM"],
      ["Dancing Queen", "ABBA", [230, 1976, 101], "#2b7fc0", "#ffe08a", "ABBA"],
      ["Highway to Hell", "AC/DC", [208, 1979, 116], "#8f1a16", "#c9d3d6", "AC"],
      ["Enter Sandman", "Metallica", [331, 1991, 123], "#3a3d45", "#8fb3d9", "M"],
      ["Wonderwall", "Oasis", [258, 1995, 87], "#6a4426", "#dff1f8", "O"],
      ["Levitating", "Dua Lipa", [203, 2020, 103], "#f0418a", "#c5f0ff", "DL"],
  ], (n, p, v, ...d) => ({ n, p, v, art: () => vinyle(...d) })),
};
/* Les sujets à choisir sur l'accueil, et les paquets où chacun pioche. */
const SUJETS = {
  tout: { nom: "Tout", paquets: Object.keys(PAQUETS), icone: '<path d="M4 7h3l10 10h3M4 17h3L10 14M14 10l3-3h3M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>' },
  mercato: { nom: "Mercato", paquets: ["mercato"], icone: '<path d="M8 4q4 3 8 0l5 3-2 5-2-1v9H7v-9l-2 1-2-5z"/>' },
  pays: { nom: "Pays", paquets: ["pays"], icone: '<path d="M5 21V4M5 5q4-2 7 0t7 0v9q-4 2-7 0t-7 0"/>' },
  monuments: { nom: "Monuments", paquets: ["monuments"], icone: '<path d="M12 3l1 8 4 10M12 3l-1 8-4 10M9.5 14h5"/>' },
  films: { nom: "Films", paquets: ["films"], icone: '<path d="M4 9h16v11H4zM4 9l1-5 15-1v3zM9 4l2 4M14.5 3.5l2 4"/>' },
  series: { nom: "Séries", paquets: ["series"], icone: '<rect x="3" y="7" width="18" height="12" rx="2.5"/><path d="M8 2.5l4 4.5 4-4.5M8 22h8"/>' },
  musique: { nom: "Musique", paquets: ["titres", "artistes"], icone: '<circle cx="7" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M10 18V6l10-2v12"/>' },
};
/* Le classement, inventé lui aussi : [figurine, nom, kilos]. */
const RANGS = [["ours", "L'Ours", 60], ["parrain", "Le Parrain", 100], ["chat", "Le Chat", 160], ["gobelin", "Le Roi gobelin", 230], ["nain", "Le Nain", 310], ["durag", "Le Dealer", 400], ["randonneur", "Le Randonneur", 520], ["coureur", "Le Roi du mercato", 680]];
