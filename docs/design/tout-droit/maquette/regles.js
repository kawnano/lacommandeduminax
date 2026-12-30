/* Tout droit · les règles : la montagne, les minerais, la pioche, la carte des améliorations.
   Aucune image ni aucun son ici : tout est en listes, pour ajouter une couche ou une amélioration en une ligne.
   Lu par la page (window.R) et par la simulation (simuler.mjs). */
(function (g) {
  /** 1 240, 12,4 k, 3,1 M : jamais plus de quatre signes utiles. */
  const nombre = (v) => {
    v = Math.floor(v + 1e-6);
    if (v < 10000) return v.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, "\u2009");
    const u = ["k", "M", "Md", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"]; let i = -1;
    while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
    return (v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v)).toString().replace(".", ",") + "\u2009" + u[i];
  };

  /* LES PALIERS. La route ne s'arrête jamais : tous les douze mètres, une nouvelle roche, sa gemme et sa pioche.
     Pour ajouter un palier : une ligne à la fin de PALIERS. Au-delà de la liste, le jeu en fabrique tout seul (`palier`). Rien d'autre à changer.
     roche : son nom, son image (0 terre, 1 grès, 2 granit, 3 glace, 4 cristaux, 5 lave), sa couleur. gemme : son nom, sa couleur, sa forme. pioche : son nom. */
  const PAR_PALIER = 12, PAR_MONTAGNE = 6; const LONGUEUR = PAR_PALIER * PAR_MONTAGNE;
  const PALIERS = [
    { roche: ["Terre", 0, [1, 1, 1]], gemme: ["Cuivre", [0.95, 0.2, 0.035], "#ff8a4a", "pepite"], pioche: "Pioche de cuivre" },
    { roche: ["Grès", 1, [1, 1, 1]], gemme: ["Turquoise", [0.01, 0.62, 0.5], "#2fe0c4", "pepite"], pioche: "Pioche turquoise" },
    { roche: ["Granit", 2, [1, 1, 1]], gemme: ["Or", [1, 0.47, 0.015], "#ffc933", "pepite"], pioche: "Pioche d'or" },
    { roche: ["Glacier", 3, [1, 1, 1]], gemme: ["Grenat", [0.85, 0.012, 0.07], "#ff4468", "brillant"], pioche: "Pioche grenat" },
    { roche: ["Géode", 4, [1, 1, 1]], gemme: ["Émeraude", [0.02, 0.68, 0.09], "#4dee77", "cristal"], pioche: "Pioche émeraude" },
    { roche: ["Lave", 5, [1, 1, 1]], gemme: ["Diamant", [0.42, 0.78, 1], "#c3efff", "brillant"], pioche: "Pioche de diamant" },
    // La deuxième montagne
    { roche: ["Mousse", 0, [0.55, 1.3, 0.5]], gemme: ["Argent", [0.8, 0.86, 0.95], "#e6eefc", "pepite"], pioche: "Pioche d'argent" },
    { roche: ["Ardoise", 2, [0.5, 0.6, 0.85]], gemme: ["Ambre", [1, 0.33, 0.01], "#ffa02e", "brillant"], pioche: "Pioche d'ambre" },
    { roche: ["Sel rose", 4, [2, 1.05, 1.15]], gemme: ["Saphir", [0.02, 0.12, 0.95], "#5a8cff", "cristal"], pioche: "Pioche saphir" },
    { roche: ["Marbre", 3, [1.5, 1.2, 1.05]], gemme: ["Rubis", [0.95, 0.01, 0.1], "#ff3b5c", "brillant"], pioche: "Pioche rubis" },
    { roche: ["Malachite", 4, [0.3, 2.1, 0.42]], gemme: ["Topaze", [1, 0.7, 0.08], "#ffd84a", "cristal"], pioche: "Pioche topaze" },
    { roche: ["Obsidienne", 5, [0.65, 0.6, 1.5]], gemme: ["Opale", [0.95, 0.72, 0.95], "#ffd9f6", "pepite"], pioche: "Pioche d'opale" },
    // La troisième montagne
    { roche: ["Rouille", 1, [1.2, 0.5, 0.34]], gemme: ["Jade", [0.08, 0.62, 0.3], "#58e08d", "pepite"], pioche: "Pioche de jade" },
    { roche: ["Basalte bleu", 2, [0.42, 0.7, 1.45]], gemme: ["Perle", [1, 0.92, 0.8], "#fff2dc", "boule"], pioche: "Pioche de perle" },
    { roche: ["Glace de nuit", 3, [0.26, 0.27, 0.34]], gemme: ["Améthyste", [0.55, 0.07, 0.95], "#c77dff", "cristal"], pioche: "Pioche améthyste" },
    { roche: ["Soufre", 1, [1.25, 1.35, 0.5]], gemme: ["Aigue-marine", [0.12, 0.72, 0.9], "#6fe3ff", "brillant"], pioche: "Pioche aigue-marine" },
    { roche: ["Corail", 4, [2.1, 0.75, 0.38]], gemme: ["Météorite", [0.2, 0.16, 0.42], "#9d8cff", "pepite"], pioche: "Pioche de météorite" },
    { roche: ["Coeur de la Terre", 5, [1.9, 1, 0.75]], gemme: ["Étoile", [1, 0.85, 0.35], "#fff0a0", "brillant"], pioche: "Pioche d'étoile" },
  ];
  /* Plus loin que la liste : des gemmes que personne n'a encore nommées. */
  const INCONNUES = ["Chaussettite", "Ampoulite", "Crampite", "Gourdite", "Siestite", "Mollétite", "Boussolite", "Lacétite", "Vertigite", "Sandwichite", "Raccourcite", "Kawayite"];
  const ROCHES = ["Terre", "Grès", "Granit", "Glace", "Cristal", "Lave"], TONS = [["rouge", [1.6, 0.6, 0.55]], ["vert", [0.55, 1.35, 0.6]], ["bleu", [0.55, 0.75, 1.6]], ["rose", [1.6, 0.8, 1.25]], ["noir", [0.4, 0.4, 0.45]], ["doré", [1.5, 1.15, 0.5]], ["turquoise", [0.5, 1.25, 1.2]]]; const FEMININ = { Terre: 1, Glace: 1, Lave: 1 };
  const romain = (n) => ["", " II", " III", " IV", " V", " VI", " VII", " VIII", " IX", " X"][n] ?? " " + (n + 1);
  const accorder = (nom, ton) => nom + " " + (FEMININ[nom] ? { vert: "verte", bleu: "bleue", noir: "noire", doré: "dorée" }[ton] || ton : ton);
  const faits = new Map();
  /** Le palier i : roche, gemme et pioche, que la liste le connaisse ou non. */
  function palier(i) {
    let p = faits.get(i); if (p) return p; const q = PALIERS[i]; if (q) p = { roche: { nom: q.roche[0], matiere: q.roche[1], teinte: q.roche[2] }, gemme: { nom: q.gemme[0], coul: q.gemme[1], css: q.gemme[2], forme: q.gemme[3] }, pioche: q.pioche };
    else {
      const j = i - PALIERS.length, m = (i * 5 + 1) % 6, t = TONS[(j * 3 + 2) % TONS.length]; const h = (j * 0.381966 + 0.08) % 1; const rvb = [0, 1 / 3, 2 / 3].map((d) => { const x = ((h - d + 1.5) % 1) - 0.5; return Math.max(0.02, Math.min(1, 1.45 - Math.abs(x) * 5)); }); const nom = INCONNUES[j % INCONNUES.length] + romain(Math.floor(j / INCONNUES.length));
      p = { roche: { nom: accorder(ROCHES[m], t[0]), matiere: m, teinte: t[1] }, gemme: { nom, coul: rvb, css: "#" + rvb.map((v) => Math.round(255 * Math.min(1, Math.pow(v, 0.45) * 0.85 + 0.15)).toString(16).padStart(2, "0")).join(""), forme: ["brillant", "cristal", "pepite"][j % 3] }, pioche: "Pioche en " + nom.toLowerCase().replace(/ [ivx]+$/, (x) => x.toUpperCase()) };
    }
    faits.set(i, p); return p;
  }
  const roche = (i) => palier(i).roche, minerai = (i) => palier(i).gemme;

  /** La pioche i se paie avec la gemme du palier d'avant. Les formes s'élargissent ; ensuite, elle frappe toujours plus fort. [dx, dy, profondeur] */
  const carre = (r, p) => { const l = []; for (let d = 0; d < p; d++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) l.push([x, y, d]); return l; };
  const FORMES = [
    [[[0, 0, 0]], ""], [[[0, 0, 0]], "Frappe bien plus fort"], [[[-1, 0, 0], [0, 0, 0], [1, 0, 0]], "Trois blocs d'un coup"], [[[0, 0, 0], [-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0]], "Frappe en croix"],
    [carre(1, 1), "Neuf blocs d'un coup"], [carre(1, 2), "Neuf blocs, sur deux rangs"], [carre(2, 2), "Vingt-cinq blocs, sur deux rangs"], [carre(2, 3), "Vingt-cinq blocs, sur trois rangs"], [carre(3, 2), "Presque tout le mur"], [carre(3, 3), "Presque tout le mur, sur trois rangs"], [carre(4, 3), "Tout le mur, sur trois rangs"], [carre(4, 4), "Tout le mur, sur quatre rangs"],
  ];
  const FORCES = [1, 2.4, 5.5, 13, 30, 70, 170], PRIX = [0, 9, 18, 28, 46, 76, 130]; const pioches = new Map();
  function pioche(i) {
    let p = pioches.get(i); if (p) return p; const f = FORMES[Math.min(i, FORMES.length - 1)]; p = { nom: i ? palier(i - 1).pioche : "Piolet", force: FORCES[i] ?? 170 * Math.pow(2.4, i - 6), prix: i ? [i - 1, PRIX[i] ?? 130 + 22 * (i - 6)] : null, zone: f[0], dit: i < FORMES.length ? f[1] : "Frappe encore bien plus fort" };
    pioches.set(i, p); return p;
  }

  /* LES CARTES. Pour en ajouter une : une ligne ici, ses arrêts dans NOEUDS, sa couleur dans jeu.css.
     Le sentier se paie en cailloux. Les cartes cachées se découvrent en cassant une porte et se paient en edelweiss. Le ciel se paie en étoiles, gagnées à chaque tour de la Terre.
     q : le palier où dort la porte (1,2 : un peu après le début du deuxième). */
  const ARBRES = [
    { id: "sentier", nom: "Le sentier", dit: "", monnaie: "cailloux" },
    { id: "terrier", nom: "Le terrier", dit: "Des marmottes creusent avec toi", ou: "Dans le grès", q: 1.17, css: "#8fce5a", monnaie: "fleurs" },
    { id: "poudriere", nom: "La poudrière", dit: "De la dynamite dans la roche", ou: "Dans le granit", q: 2.25, css: "#ff8a3c", monnaie: "fleurs" },
    { id: "grotte", nom: "La grotte qui chante", dit: "Les gemmes cassent la roche autour d'elles", ou: "Dans le glacier", q: 3.34, css: "#c98bff", monnaie: "fleurs" },
    { id: "forge", nom: "La forge", dit: "Ta pioche met le feu à la roche", ou: "Dans la deuxième montagne", q: 7.4, css: "#ff5a36", monnaie: "fleurs" },
    { id: "atelier", nom: "L'atelier", dit: "Une foreuse creuse à côté de toi", ou: "Dans la troisième montagne", q: 13.4, css: "#ffd23c", monnaie: "fleurs" },
    { id: "ciel", nom: "Le ciel", dit: "Fais le tour de la Terre et gagne des étoiles", ou: "Après la deuxième montagne", css: "#8fc4ff", monnaie: "etoiles" },
  ];

  /* Un arrêt : x, y sa place sur sa carte (de 0 à 4, de 0 à 5) ; prix du premier niveau, puis x `monte` à chaque niveau.
     `de` : l'arrêt d'avant. `ou` : l'arrêt d'en face, prendre l'un ferme l'autre jusqu'au prochain tour de la Terre. `plus` : les niveaux ajoutés au maximum à chaque montagne percée : il reste toujours quelque chose à acheter. `dit` : l'effet, avant et après. */
  const s = (v) => String(v < 100 ? Math.round(v * 100) / 100 : Math.round(v)).replace(".", ",");
  const fois = (v) => "x " + (v < 1000 ? s(v) : nombre(v)); const pct = (v) => Math.round(v * 100) + " %"; const oui = (v) => (v > 1 ? fois(v) : "non"); const sec = (v) => s(v) + " s";
  const puis = (b) => (n) => Math.pow(b, n), pas = (b) => (n) => b * n; const SANS_FIN = Infinity;
  const NOEUDS = [
    /* Le sentier */
    { id: "force", nom: "Gros bras", de: null, x: 2, y: 3.75, max: 14, plus: 8, prix: 8, monte: 2.0, val: puis(1.32), dit: ["Force", fois] },
    { id: "lampe", nom: "Pile neuve", de: null, x: 3.05, y: 2.75, max: 10, plus: 2, prix: 14, monte: 2.5, val: (n) => 15 + 1.5 * n, dit: ["Lampe", sec] },
    { id: "cadence", nom: "Poignet souple", de: null, x: 0.95, y: 2.75, max: 10, plus: 2, prix: 24, monte: 2.6, val: (n) => 1 + 0.09 * n, dit: ["Cadence", fois] },
    { id: "sac", nom: "Grand sac", de: null, x: 2, y: 1.6, max: 14, plus: 8, prix: 20, monte: 2.35, val: puis(1.3), dit: ["Cailloux", fois] },
    { id: "critique", nom: "Point faible", de: "force", x: 1, y: 4, max: 5, plus: 2, prix: 110, monte: 4, val: (n) => (n ? 1.75 + 0.35 * n : 1), dit: ["Vise l'éclat", oui] },
    { id: "eboulis", nom: "Éboulis", de: "critique", x: 0.05, y: 4.45, max: 5, prix: 1200, monte: 5, val: (n) => (n ? 0.1 + 0.1 * n : 0), dit: ["Un bloc cassé fend ses voisins", pct] },
    { id: "muscle", nom: "Mollets d'acier", de: "force", x: 3, y: 4, max: 8, plus: 5, prix: 3000, monte: 4.4, val: puis(1.5), dit: ["Force", fois] },
    { id: "souffle2", nom: "Second souffle", de: "muscle", x: 3.95, y: 4.75, max: SANS_FIN, prix: 60000, monte: 2.8, val: puis(1.3), dit: ["Force et cailloux", fois] },
    { id: "elan", nom: "Élan", de: "cadence", x: 0.05, y: 2.15, max: 5, prix: 320, monte: 4, val: pas(0.15), dit: ["Sans t'arrêter, cadence", (v) => "+ " + pct(v)] },
    { id: "secours", nom: "Pile de secours", de: "lampe", x: 3.95, y: 3.3, max: 4, plus: 1, prix: 600, monte: 5.5, val: pas(0.1), dit: ["Chaque gemme rend", sec] },
    { id: "galerie", nom: "Galerie", de: "lampe", x: 3.95, y: 2.1, max: 5, prix: 450, monte: 60, val: (n) => 3 + n, dit: ["Mur", (v) => v + " x " + v] },
    { id: "eclat", nom: "Dernier éclat", de: "galerie", x: 3.95, y: 1, max: 4, plus: 3, prix: 7000, monte: 6, val: (n) => (n ? 4 * Math.pow(2, n) : 0), dit: ["À la fin, la lampe explose", oui] },
    { id: "filon", nom: "Bon filon", de: "sac", x: 1, y: 1.4, max: 6, plus: 1, prix: 180, monte: 4, val: (n) => 0.075 + 0.015 * n, dit: ["Blocs de minerai", (v) => s(v * 100) + " %"] },
    { id: "gros", nom: "Grosses veines", de: "filon", x: 0.05, y: 0.95, max: 4, plus: 2, prix: 5000, monte: 8, val: (n) => 3 + n, dit: ["Gemmes par bloc", (v) => v] },
    { id: "tri", nom: "Bon tri", de: "sac", x: 3, y: 1.35, max: 5, plus: 4, prix: 7000, monte: 10, val: puis(1.7), dit: ["Cailloux", fois] },
    { id: "brute", nom: "La brute", de: "force", ou: "vif", x: 1.45, y: 5, max: 1, prix: 900, monte: 1, val: (n) => (n ? 3 : 1), dit: ["Lent, mais force", fois] },
    { id: "vif", nom: "La pile électrique", de: "force", ou: "brute", x: 2.55, y: 5, max: 1, prix: 900, monte: 1, val: (n) => (n ? 1.9 : 1), dit: ["Cadence", fois] },
    { id: "veines", nom: "Chasseur de gemmes", de: "sac", ou: "tas", x: 1.45, y: 0.3, max: 1, prix: 1600, monte: 1, val: (n) => (n ? 2 : 1), dit: ["Blocs de minerai", fois] },
    { id: "tas", nom: "Marchand de cailloux", de: "sac", ou: "veines", x: 2.55, y: 0.3, max: 1, prix: 1600, monte: 1, val: (n) => (n ? 4 : 1), dit: ["Cailloux", fois] },

    /* Le terrier : un nid de galeries */
    { a: "terrier", id: "marmotte", nom: "Marmotte", de: null, x: 2, y: 0.5, max: 3, prix: 1, monte: 2.2, val: (n) => n, dit: ["Creusent avec toi", (v) => v || "aucune"] },
    { a: "terrier", id: "dents", nom: "Dents longues", de: "marmotte", x: 0.9, y: 1.4, max: 6, plus: 2, prix: 1, monte: 1.7, val: puis(1.45), dit: ["Force des marmottes", fois] },
    { a: "terrier", id: "pattes", nom: "Petites pattes", de: "marmotte", x: 3.1, y: 1.5, max: 5, prix: 2, monte: 1.6, val: puis(1.2), dit: ["Vitesse des marmottes", fois] },
    { a: "terrier", id: "joues", nom: "Grosses joues", de: "dents", x: 0.3, y: 2.7, max: 4, plus: 2, prix: 3, monte: 1.7, val: (n) => 1 + 0.75 * n, dit: ["Cailloux des marmottes", fois] },
    { a: "terrier", id: "nez", nom: "Bon nez", de: "pattes", x: 3.75, y: 2.75, max: 1, prix: 5, monte: 1, val: (n) => n, dit: ["Elles cherchent les gemmes", (v) => (v ? "oui" : "non")] },
    { a: "terrier", id: "tot", nom: "Lève-tôt", de: "dents", x: 1.75, y: 2.8, max: 4, prix: 4, monte: 1.8, val: pas(0.2), dit: ["Mur déjà entamé à ton arrivée", pct] },
    { a: "terrier", id: "famille", nom: "Grande famille", de: "tot", x: 2.3, y: 4.2, max: SANS_FIN, prix: 6, monte: 1.4, val: puis(1.45), dit: ["Force des marmottes", fois] },

    /* La poudrière : une étoile */
    { a: "poudriere", id: "dynamite", nom: "Dynamite", de: null, x: 2, y: 2.4, max: 4, prix: 1, monte: 2, val: (n) => [0, 0.03, 0.042, 0.054, 0.066][n], dit: ["Caisses dans la roche", pct] },
    { a: "poudriere", id: "souffle", nom: "Souffle", de: "dynamite", x: 2, y: 0.8, max: 5, plus: 2, prix: 2, monte: 1.7, val: (n) => 8 * Math.pow(1.6, n), dit: ["Explosion", fois] },
    { a: "poudriere", id: "allumette", nom: "Allumette", de: "dynamite", x: 0.55, y: 1.7, max: 3, prix: 3, monte: 2, val: (n) => n, dit: ["Caisses au départ", (v) => v] },
    { a: "poudriere", id: "grappe", nom: "En grappe", de: "dynamite", x: 0.9, y: 3.7, max: 4, prix: 4, monte: 1.8, val: pas(0.05), dit: ["Un bloc soufflé explose aussi", pct] },
    { a: "poudriere", id: "air", nom: "Appel d'air", de: "dynamite", x: 3.45, y: 1.7, max: 4, prix: 3, monte: 1.9, val: pas(0.15), dit: ["Chaque explosion rend", sec] },
    { a: "poudriere", id: "fusee", nom: "Fusée", de: "dynamite", x: 3.1, y: 3.7, max: 4, prix: 5, monte: 1.9, val: (n) => (n ? 34 - 5 * n : 0), dit: ["Part tous les", (v) => (v ? v + " coups" : "jamais")] },
    { a: "poudriere", id: "poudre", nom: "Poudre noire", de: "grappe", x: 2, y: 4.7, max: SANS_FIN, prix: 6, monte: 1.4, val: puis(1.45), dit: ["Explosions", fois] },

    /* La grotte qui chante : un cristal */
    { a: "grotte", id: "resonance", nom: "Résonance", de: null, x: 2, y: 4.6, max: 5, prix: 2, monte: 1.7, val: pas(0.14), dit: ["Une gemme cassée fend tout le mur", pct] },
    { a: "grotte", id: "echo", nom: "Écho", de: "resonance", x: 0.6, y: 3.7, max: 5, prix: 3, monte: 1.7, val: pas(0.08), dit: ["Le coup part deux fois", pct] },
    { a: "grotte", id: "coeur", nom: "Coeur de géode", de: "resonance", x: 3.4, y: 3.7, max: 4, prix: 4, monte: 1.9, val: pas(0.02), dit: ["Un mur entier de gemmes", pct] },
    { a: "grotte", id: "pur", nom: "Taille fine", de: "echo", x: 0.6, y: 2, max: 5, plus: 1, prix: 3, monte: 1.7, val: pas(0.15), dit: ["Gemme double", pct] },
    { a: "grotte", id: "choeur", nom: "En choeur", de: "coeur", x: 3.4, y: 2, max: 3, prix: 5, monte: 2, val: pas(0.3), dit: ["Chaque bloc de gemmes rend", sec] },
    { a: "grotte", id: "chant", nom: "Chant sans fin", de: "pur", x: 2, y: 0.8, max: SANS_FIN, prix: 6, monte: 1.4, val: puis(1.45), dit: ["Cailloux des gemmes", fois] },

    /* Le ciel : une constellation. Tout ce qui s'y achète sert à repartir plus vite et à aller plus loin. */
    { a: "ciel", id: "voie", nom: "Voie lactée", de: null, x: 2, y: 3.9, max: SANS_FIN, prix: 3, monte: 1.35, val: puis(1.8), dit: ["Force et cailloux", fois] },
    { a: "ciel", id: "etoile", nom: "Bonne étoile", de: "voie", x: 0.8, y: 3.1, max: 6, plus: 1, prix: 3, monte: 1.6, val: (n) => n, dit: ["Pioche au départ", (v) => pioche(v).nom.replace("Pioche ", "")] },
    { a: "ciel", id: "memoire", nom: "Bonne mémoire", de: "etoile", x: 0.3, y: 1.7, max: 10, prix: 4, monte: 1.6, val: pas(2), dit: ["Niveaux du sentier gardés", (v) => v] },
    { a: "ciel", id: "besace", nom: "Besace pleine", de: "voie", x: 3.2, y: 3.1, max: SANS_FIN, prix: 2, monte: 1.5, val: (n) => (n ? 60 * Math.pow(6, n) : 0), dit: ["Cailloux au départ", (v) => nombre(v)] },
    { a: "ciel", id: "nuit", nom: "Nuit claire", de: "besace", x: 3.75, y: 1.7, max: 6, prix: 3, monte: 1.7, val: pas(2), dit: ["Lampe", (v) => "+ " + sec(v)] },
    { a: "ciel", id: "comete", nom: "Comète", de: "nuit", x: 2.75, y: 0.7, max: 4, prix: 5, monte: 1.9, val: (n) => (n ? 1 + n : 0), dit: ["Une fois par sortie, tu frappes tout le mur", (v) => (v ? v + " s" : "non")] },
    { a: "ciel", id: "herbier", nom: "Herbier", de: "memoire", x: 1.35, y: 0.7, max: SANS_FIN, prix: 5, monte: 1.7, val: (n) => 1 + 0.35 * n, dit: ["Edelweiss", fois] },

    /* La forge : une chaîne qui serpente */
    { a: "forge", id: "braise", nom: "Pioche rougie", de: null, x: 0.7, y: 4.5, max: 5, plus: 1, prix: 4, monte: 1.7, val: pas(0.07), dit: ["Le bloc touché brûle, par seconde", pct] },
    { a: "forge", id: "contagion", nom: "Contagion", de: "braise", x: 2.4, y: 4.2, max: 4, prix: 5, monte: 1.8, val: pas(0.25), dit: ["Le feu passe aux voisins", pct] },
    { a: "forge", id: "fonte", nom: "Fonte", de: "contagion", x: 3.6, y: 3.1, max: 4, plus: 2, prix: 6, monte: 1.7, val: (n) => 1 + 0.6 * n, dit: ["Cailloux d'un bloc brûlé", fois] },
    { a: "forge", id: "trempe", nom: "Trempe", de: "braise", x: 1, y: 2.9, max: 5, plus: 3, prix: 5, monte: 1.8, val: puis(1.4), dit: ["Force", fois] },
    { a: "forge", id: "coulee", nom: "Coulée", de: "fonte", x: 2.5, y: 1.9, max: 3, prix: 8, monte: 2, val: (n) => (n ? 8 - 1.5 * n : 0), dit: ["Le bas du mur prend feu toutes les", (v) => (v ? sec(v) : "jamais")] },
    { a: "forge", id: "brasier", nom: "Brasier", de: "trempe", x: 1.2, y: 0.8, max: SANS_FIN, prix: 7, monte: 1.4, val: puis(1.45), dit: ["Force", fois] },

    /* L'atelier : la foreuse et ses pièces */
    { a: "atelier", id: "foreuse", nom: "Foreuse", de: null, x: 2, y: 2.5, max: 6, plus: 2, prix: 6, monte: 1.6, val: (n) => (n ? 0.8 * Math.pow(1.7, n) : 0), dit: ["Force de la foreuse", (v) => (v ? fois(v) : "aucune")] },
    { a: "atelier", id: "moteur", nom: "Gros moteur", de: "foreuse", x: 0.7, y: 1.5, max: 6, prix: 5, monte: 1.6, val: puis(1.2), dit: ["Vitesse de la foreuse", fois] },
    { a: "atelier", id: "tete", nom: "Large tête", de: "foreuse", x: 3.3, y: 1.5, max: 2, prix: 12, monte: 5, val: (n) => [1, 5, 9][n], dit: ["Blocs à la fois", (v) => v] },
    { a: "atelier", id: "perce", nom: "Perce-mur", de: "tete", x: 2, y: 0.5, max: 4, prix: 14, monte: 1.9, val: (n) => (n ? 13 - 2 * n : 0), dit: ["Traverse trois rangs toutes les", (v) => (v ? sec(v) : "jamais")] },
    { a: "atelier", id: "benne", nom: "Benne", de: "moteur", x: 0.8, y: 3.7, max: 5, plus: 2, prix: 6, monte: 1.7, val: puis(1.6), dit: ["Cailloux de la foreuse", fois] },
    { a: "atelier", id: "turbine", nom: "Turbine", de: "benne", x: 2.5, y: 4.4, max: SANS_FIN, prix: 8, monte: 1.4, val: puis(1.45), dit: ["Force de la foreuse", fois] },
  ];
  for (const n of NOEUDS) n.a = n.a || "sentier";
  const PAR_ID = Object.fromEntries(NOEUDS.map((n) => [n.id, n]));

  /* Les montagnes : six paliers chacune, à la suite. Chacune a son caractère ; `fleurs` : ce qu'elle rapporte en plus. */
  const TRAITS = [
    { id: "calme", nom: "", dit: "", fleurs: 1 },
    { id: "creuse", nom: "Creuse", dit: "Un bloc sur quatre manque déjà", fleurs: 1 },
    { id: "habitee", nom: "Habitée", dit: "Deux marmottes de plus", fleurs: 1 },
    { id: "minee", nom: "Minée", dit: "De la dynamite partout", fleurs: 1 },
    { id: "friable", nom: "Friable", dit: "Tout s'écroule en chaîne", fleurs: 1 },
    { id: "geante", nom: "Géante", dit: "Le mur est bien plus grand", fleurs: 1.5 },
    { id: "riche", nom: "Riche", dit: "Deux fois plus de gemmes, roche plus dure", fleurs: 1.25 },
    { id: "chaude", nom: "Brûlante", dit: "La roche prend feu toute seule", fleurs: 1.25 },
    { id: "sombre", nom: "Sombre", dit: "Ta lampe s'use plus vite", fleurs: 1.75 },
    { id: "dure", nom: "Dure", dit: "Roche deux fois plus dure", fleurs: 2 },
    { id: "haute", nom: "Immense", dit: "Moitié plus longue", fleurs: 1.75 },
  ];
  const TRAIT = Object.fromEntries(TRAITS.map((t) => [t.id, t]));
  const DEBUTS = ["Le pic", "La dent", "L'aiguille", "Le dôme", "La corne", "La bosse", "La pointe", "Le mont"];
  const SUITES = ["du sandwich", "des ampoules", "de la sieste", "du lacet défait", "du faux plat", "de la chaussette", "du vertige", "du raccourci", "de la gourde", "du demi-tour", "du genou", "du bâton", "de la boussole", "du casse-croûte", "des crampes", "de l'écho", "du K-way", "du mollet", "de la crevasse", "du panneau"];
  const PREMIERE = { nom: "Le pic du détour", trait: "calme" };
  const montagne = (h, trait) => ({ nom: DEBUTS[Math.floor(h() * DEBUTS.length)] + " " + SUITES[Math.floor(h() * SUITES.length)], trait });
  /** Les montagnes au choix à la sortie : jamais deux fois le même caractère, toujours une qui rapporte plus. */
  function proposer(e, h, n = 3) {
    const l = [], libres = TRAITS.slice(1).filter((t) => t.id !== e.mont.trait); const rudes = libres.filter((t) => t.fleurs >= 1.5);
    while (l.length < n) { const p = l.length === n - 1 && !l.some((m) => TRAIT[m.trait].fleurs >= 1.5) ? rudes : libres; const t = p[Math.floor(h() * p.length)]; if (l.some((m) => m.trait === t.id)) continue; const m = montagne(h, t.id); if (!l.some((o) => o.nom === m.nom)) l.push(m); }
    return l;
  }
  /* Où on en est. e.k : les montagnes déjà percées dans ce tour ; e.base : le mètre où commence celle-ci ; e.m : les mètres depuis le départ. */
  const longueur = (e) => (e.mont.trait === "haute" ? 1.5 : 1) * LONGUEUR;
  const fin = (e) => e.base + longueur(e);
  /** La place sur la route, en paliers (7,5 : au milieu du huitième), et le mètre d'une place. */
  const place = (e, m) => e.k * PAR_MONTAGNE + Math.min(0.9999, Math.max(0, (m - e.base) / longueur(e))) * PAR_MONTAGNE;
  const metre = (e, q) => Math.ceil(e.base + ((q - e.k * PAR_MONTAGNE) / PAR_MONTAGNE) * longueur(e));
  const couche = (e, m) => Math.floor(place(e, m) + 1e-9);

  /* La dureté, palier par palier (en puissances de e), réglée par simulation (calibrer.mjs). Après la table, une pente fixe, plus raide que ce qu'on gagne : c'est le plafond, qui recule à chaque tour de la Terre. */
  const DURETE = [0, 1.2, 3.1, 5.7, 9.2, 13.6, 18.4, 23.6, 27.6, 30, 31.7, 33.1, 35.2, 39, 42, 44.2, 45.9, 47.5, 49.2];
  const PENTE = [2.6, 0.2, 5], FLEURIT = 1.3;
  const durs = [...DURETE]; const dur = (i) => { while (durs.length <= i) durs.push(durs.at(-1) + Math.min(PENTE[2], PENTE[0] + PENTE[1] * (durs.length - DURETE.length))); return durs[i]; };
  const durete = (q) => { const i = Math.floor(q), a = dur(i); return a + (dur(i + 1) - a) * (q - i); };
  const pv = (e, m) => { const t = e.mont.trait; return 2.6 * Math.exp(durete(place(e, m))) * (t === "dure" ? 2 : t === "riche" ? 1.35 : 1); };
  const valeur = (e, m) => Math.pow(1.09, place(e, m) * PAR_PALIER);
  const PV_MINERAI = 1.9, CADENCE = 0.3, FLEUR_TOUS = 4;

  const neuf = () => ({ v: 3, m: 0, base: 0, k: 0, cailloux: 0, gemmes: [], vus: 0, pioche: 0, n: {}, tour: 0, sorties: 0, casses: 0, soif: 0, tetu: 0, fleurs: 0, cueillies: 0, etoiles: 0, arbres: ["sentier"], mont: PREMIERE, total: 0, toutes: 0, record: 0 });
  /** Une partie d'une version d'avant garde tout ; ce que l'ancien reset avait repris est rendu. */
  const relire = (e) => {
    if (!e || !(e.v >= 1 && e.v <= 3)) return neuf(); const o = Object.assign(neuf(), e, { v: 3 }); if (e.v === 3) return o;
    const k = e.tour || 0; for (const id in o.n) if (!PAR_ID[id] || (e.v === 1 && PAR_ID[id].a !== "sentier")) delete o.n[id];
    Object.assign(o, { k, base: k * LONGUEUR, m: k * LONGUEUR + e.m, tour: 0, pioche: Math.max(e.pioche, k * PAR_MONTAGNE), mont: e.mont ? { nom: e.mont.nom, trait: e.mont.trait } : PREMIERE, choix: null, tetu: 0 }); o.vus = Math.max(k * PAR_MONTAGNE + (e.vus || 0), o.pioche); o.gemmes = Array.from({ length: o.vus }, (_, i) => (i >= k * PAR_MONTAGNE ? (e.gemmes || [])[i - k * PAR_MONTAGNE] || 0 : 0)); o.record = o.m;
    if (k) for (const n of NOEUDS) if (n.a === "sentier" && !n.ou && n.max < SANS_FIN) o.n[n.id] = Math.max(niv(o, n.id), n.max); if (!k || (k === 1 && !e.percee)) o.arbres = o.arbres.filter((a) => a !== "ciel"); for (const id in o.n) if (!trouve(o, PAR_ID[id].a)) delete o.n[id]; return o;
  };
  const niv = (e, id) => e.n[id] || 0;
  const val = (e, id) => PAR_ID[id].val(niv(e, id));
  const prix = (e, id) => { const n = PAR_ID[id]; return Math.round(n.prix * Math.pow(n.monte, niv(e, id))); };
  const maxi = (e, id) => PAR_ID[id].max + (PAR_ID[id].plus || 0) * Math.max(e.k, e.loin || 0);
  const plein = (e, id) => niv(e, id) >= maxi(e, id);
  const trouve = (e, a) => e.arbres.includes(a);
  /** Un arrêt se voit quand celui d'avant a été acheté une fois. */
  const visible = (e, n) => trouve(e, n.a) && (!n.de || niv(e, n.de) > 0) && (!n.ou || niv(e, n.de) > 2);
  const ferme = (e, id) => { const o = PAR_ID[id].ou; return !!o && niv(e, o) > 0; };
  const bourse = (id) => ARBRES.find((a) => a.id === PAR_ID[id].a).monnaie;
  const peut = (e, id) => visible(e, PAR_ID[id]) && !plein(e, id) && !ferme(e, id) && e[bourse(id)] >= prix(e, id);
  const acheter = (e, id) => { if (!peut(e, id)) return false; e[bourse(id)] -= prix(e, id); const avant = PAR_ID[id].val(niv(e, id)); e.n[id] = niv(e, id) + 1;
    // Au départ d'un tour, une aide de départ achetée sert tout de suite.
    if (!e.m && !e.sorties) { if (id === "etoile") { e.pioche = Math.max(e.pioche, val(e, id)); e.vus = Math.max(e.vus, e.pioche); } if (id === "besace") e.cailloux += val(e, id) - avant; } return true; };
  const suivante = (e) => pioche(e.pioche + 1);
  const peutForger = (e) => { const p = suivante(e); return (e.gemmes[p.prix[0]] || 0) >= p.prix[1]; };
  const forger = (e) => { if (!peutForger(e)) return false; const p = suivante(e); e.gemmes[p.prix[0]] -= p.prix[1]; e.pioche++; e.soif = 0; return true; };
  /** La carte cachée qui attend derrière la prochaine porte, s'il en reste une par ici. */
  const cachee = (e, m) => ARBRES.find((a) => a.q && !trouve(e, a.id) && m >= metre(e, a.q)) || null;
  const decouvrir = (e, a) => { if (trouve(e, a)) return; e.arbres.push(a); e.fleurs += a === "atelier" ? 8 : a === "forge" ? 4 : 2; };
  /** Ce que rapporte une fleur, et la montagne une fois percée. */
  const fleur = (e) => Math.max(1, Math.round(Math.pow(FLEURIT, e.k) * TRAIT[e.mont.trait].fleurs * val(e, "herbier")));
  const bouquet = (e) => 8 * fleur(e);
  /** La montagne est percée. On garde tout ; à la deuxième, le ciel s'ouvre. */
  const percer = (e) => { const g = bouquet(e); e.fleurs += g; e.cueillies += g; e.toutes++; if (e.k >= 1 && !trouve(e, "ciel")) e.arbres.push("ciel"); e.choix = null; return g; };
  /** La montagne suivante, tout de suite derrière : rien ne repart de zéro, et les maximums montent. */
  const partirVers = (e, mont) => Object.assign(e, { base: e.m, k: e.k + 1, mont, choix: null, percee: false, tetu: 0 });

  /* LE TOUR DE LA TERRE, le seul reset : on le choisit, au plafond. Plus on est allé loin, plus il rapporte d'étoiles. */
  const TOUR_DES = 2 * PAR_MONTAGNE;
  const gainEtoiles = (e) => { const q = e.percee ? (e.k + 1) * PAR_MONTAGNE : place(e, e.m); return q < TOUR_DES || !trouve(e, "ciel") ? 0 : Math.floor(1.5 * Math.pow(1.42, q - TOUR_DES)); };
  /** Chaque tour déjà fait compte aussi tout seul : force et cailloux x 2. */
  const elanTour = (e) => Math.pow(2, e.tour);
  const tourner = (e, mont) => {
    const g = gainEtoiles(e); if (!g) return 0; const garde = val(e, "memoire"), n = {}; for (const id in e.n) { const a = PAR_ID[id]; if (a.a !== "sentier") n[id] = e.n[id]; else if (!a.ou && garde) n[id] = Math.min(e.n[id], garde); }
    Object.assign(e, { etoiles: e.etoiles + g, record: Math.max(e.record, e.m), loin: Math.max(e.loin || 0, e.k), m: 0, base: 0, k: 0, n, tour: e.tour + 1, sorties: 0, soif: 0, tetu: 0, mont: mont || PREMIERE, choix: null, percee: false, gemmes: [] }); e.pioche = val(e, "etoile"); e.vus = e.pioche; e.cailloux = val(e, "besace"); return g;
  };

  /* `soif` : les sorties depuis la dernière pioche. Plus on attend la suivante, plus la roche montre de minerai : personne ne reste coincé. */
  /* `tetu` : chaque sortie sans gagner un mètre donne x 1,3 en force jusqu'au palier suivant : le plafond se pousse à la main, mais lentement. */
  /** Tout ce qui sert pendant une sortie, calculé une fois au départ. */
  const stats = (e) => { const t = e.mont.trait, voie = val(e, "voie") * elanTour(e); return {
    force: pioche(e.pioche).force * val(e, "force") * val(e, "muscle") * val(e, "brute") * val(e, "trempe") * val(e, "brasier") * val(e, "souffle2") * voie * Math.pow(1.3, e.tetu || 0),
    zone: pioche(e.pioche).zone, periode: (CADENCE * (niv(e, "brute") ? 1.35 : 1)) / (val(e, "cadence") * val(e, "vif")), elan: val(e, "elan"), lampe: (val(e, "lampe") + val(e, "nuit")) * (t === "sombre" ? 0.65 : 1),
    sac: val(e, "souffle2") * val(e, "sac") * val(e, "tri") * val(e, "tas") * voie, filon: Math.min(0.45, (val(e, "filon") + Math.min(0.14, 0.012 * e.soif)) * val(e, "veines") * (t === "riche" ? 2 : 1)), gemmes: val(e, "gros"), secours: val(e, "secours"),
    critique: val(e, "critique"), eboulis: val(e, "eboulis") + (t === "friable" ? 0.3 : 0), mur: Math.min(8, val(e, "galerie") + (t === "geante" ? 2 : 0)), dynamite: val(e, "dynamite") + (t === "minee" ? 0.05 : 0), souffle: val(e, "souffle") * val(e, "poudre"), eclat: val(e, "eclat"),
    marmottes: val(e, "marmotte") + (t === "habitee" ? 2 : 0), dents: val(e, "dents") * val(e, "famille"), pattes: val(e, "pattes"), joues: val(e, "joues"), nez: val(e, "nez"), tot: val(e, "tot"),
    allumette: val(e, "allumette"), grappe: val(e, "grappe"), air: val(e, "air"), fusee: val(e, "fusee"),
    resonance: val(e, "resonance"), echo: val(e, "echo"), coeur: val(e, "coeur"), pur: val(e, "pur"), choeur: val(e, "choeur"), chant: val(e, "chant"),
    braise: val(e, "braise"), contagion: val(e, "contagion"), fonte: val(e, "fonte"), coulee: val(e, "coulee") || (t === "chaude" ? 5 : 0), feu: Math.max(val(e, "braise"), t === "chaude" || niv(e, "coulee") ? 0.12 : 0), comete: val(e, "comete"), foreuse: val(e, "foreuse") * val(e, "turbine"), moteur: val(e, "moteur"), tete: val(e, "tete"), perce: val(e, "perce"), benne: val(e, "benne"), creuse: t === "creuse" ? 0.25 : 0,
  }; };

  g.R = { PAR_PALIER, PAR_MONTAGNE, LONGUEUR, PALIERS, palier, roche, minerai, pioche, ARBRES, NOEUDS, PAR_ID, TRAITS, TRAIT, PV_MINERAI, FLEUR_TOUS, TOUR_DES, pv, valeur, longueur, fin, place, metre, couche, durete, neuf, relire, niv, val, prix, maxi, plein, trouve, visible, ferme, bourse, peut, acheter, suivante, peutForger, forger, cachee, decouvrir, fleur, bouquet, montagne, proposer, percer, partirVers, gainEtoiles, elanTour, tourner, stats, nombre };
})(typeof window === "undefined" ? globalThis : window);
