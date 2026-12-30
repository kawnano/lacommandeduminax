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

  const PAR_COUCHE = 12;
  /** Les couches traversées, dans l'ordre. `matiere` : l'image de la roche (textures.js). */
  const COUCHES = [
    { nom: "Terre", matiere: 0, minerai: 0 },
    { nom: "Grès", matiere: 1, minerai: 1 },
    { nom: "Granit", matiere: 2, minerai: 2 },
    { nom: "Glacier", matiere: 3, minerai: 3 },
    { nom: "Géode", matiere: 4, minerai: 4 },
    { nom: "Lave", matiere: 5, minerai: 5 },
  ];
  /** Un minerai par couche, choisi pour trancher avec la roche. */
  const MINERAIS = [
    { nom: "Cuivre", coul: [0.95, 0.2, 0.035], css: "#ff8a4a" },
    { nom: "Turquoise", coul: [0.01, 0.62, 0.5], css: "#2fe0c4" },
    { nom: "Or", coul: [1, 0.47, 0.015], css: "#ffc933" },
    { nom: "Grenat", coul: [0.85, 0.012, 0.07], css: "#ff4468" },
    { nom: "Émeraude", coul: [0.02, 0.68, 0.09], css: "#4dee77" },
    { nom: "Diamant", coul: [0.42, 0.78, 1], css: "#c3efff" },
  ];
  const LONGUEUR = PAR_COUCHE * COUCHES.length;

  /** La pioche : chaque forme se paie avec le minerai de la couche et frappe plus large. [dx, dy, profondeur] */
  const carre = (r, p) => { const l = []; for (let d = 0; d < p; d++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) l.push([x, y, d]); return l; };
  const PIOCHES = [
    { nom: "Piolet", force: 1, prix: null, zone: [[0, 0, 0]], dit: "" },
    { nom: "Pioche de cuivre", force: 2.4, prix: [0, 9], zone: [[0, 0, 0]], dit: "Frappe bien plus fort" },
    { nom: "Pioche turquoise", force: 5.5, prix: [1, 18], zone: [[-1, 0, 0], [0, 0, 0], [1, 0, 0]], dit: "Trois blocs d'un coup" },
    { nom: "Pioche d'or", force: 13, prix: [2, 28], zone: [[0, 0, 0], [-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0]], dit: "Frappe en croix" },
    { nom: "Pioche grenat", force: 30, prix: [3, 46], zone: carre(1, 1), dit: "Neuf blocs d'un coup" },
    { nom: "Pioche émeraude", force: 70, prix: [4, 76], zone: carre(1, 2), dit: "Neuf blocs, sur deux rangs" },
    { nom: "Pioche de diamant", force: 170, prix: [5, 130], zone: carre(2, 2), dit: "Tout le mur, ou presque" },
  ];

  /* Les cartes. La première, « Le sentier », se paie en cailloux et repart de zéro à chaque montagne.
     Les autres se découvrent en cassant une porte cachée dans la roche ; elles se paient en edelweiss et restent pour toujours.
     m : le mètre où dort la porte (première montagne qui a au moins ce `tour`). Une carte de plus = une ligne ici, ses arrêts plus bas. */
  const ARBRES = [
    { id: "sentier", nom: "Le sentier", dit: "" },
    { id: "terrier", nom: "Le terrier", dit: "Des marmottes creusent avec toi", ou: "Dans le grès", m: 14, tour: 0, css: "#8fce5a" },
    { id: "poudriere", nom: "La poudrière", dit: "De la dynamite dans la roche", ou: "Dans le granit", m: 27, tour: 0, css: "#ff8a3c" },
    { id: "grotte", nom: "La grotte qui chante", dit: "Les gemmes cassent la roche autour d'elles", ou: "Dans le glacier", m: 40, tour: 0, css: "#c98bff" },
    { id: "ciel", nom: "Le ciel", dit: "Des étoiles qui aident dès le départ", ou: "De l'autre côté", tour: 1, css: "#8fc4ff" },
    { id: "forge", nom: "La forge", dit: "Ta pioche met le feu à la roche", ou: "Dans la deuxième montagne", m: 20, tour: 1, css: "#ff5a36" },
  ];

  /* Un arrêt : x, y sa place sur sa carte (de 0 à 4, de 0 à 5) ; prix du premier niveau, puis x `monte` à chaque niveau.
     `de` : l'arrêt d'avant. `ou` : l'arrêt d'en face, prendre l'un ferme l'autre jusqu'à la montagne suivante. `dit` : l'effet, avant et après. */
  const s = (v) => String(v < 100 ? Math.round(v * 100) / 100 : Math.round(v)).replace(".", ",");
  const fois = (v) => "x " + (v < 1000 ? s(v) : nombre(v)); const pct = (v) => Math.round(v * 100) + " %"; const oui = (v) => (v > 1 ? fois(v) : "non"); const sec = (v) => s(v) + " s";
  const puis = (b) => (n) => Math.pow(b, n), pas = (b) => (n) => b * n; const SANS_FIN = Infinity;
  const NOEUDS = [
    /* Le sentier */
    { id: "force", nom: "Gros bras", de: null, x: 2, y: 3.75, max: 14, prix: 8, monte: 2.0, val: puis(1.32), dit: ["Force", fois] },
    { id: "lampe", nom: "Pile neuve", de: null, x: 3.05, y: 2.75, max: 10, prix: 14, monte: 2.5, val: (n) => 15 + 1.5 * n, dit: ["Lampe", sec] },
    { id: "cadence", nom: "Poignet souple", de: null, x: 0.95, y: 2.75, max: 10, prix: 24, monte: 2.6, val: (n) => 1 + 0.09 * n, dit: ["Cadence", fois] },
    { id: "sac", nom: "Grand sac", de: null, x: 2, y: 1.6, max: 14, prix: 20, monte: 2.35, val: puis(1.3), dit: ["Cailloux", fois] },
    { id: "critique", nom: "Point faible", de: "force", x: 1, y: 4, max: 5, prix: 110, monte: 4, val: (n) => (n ? 1.75 + 0.35 * n : 1), dit: ["Vise l'éclat", oui] },
    { id: "eboulis", nom: "Éboulis", de: "critique", x: 0.05, y: 4.45, max: 5, prix: 1200, monte: 5, val: (n) => (n ? 0.1 + 0.1 * n : 0), dit: ["Un bloc cassé fend ses voisins", pct] },
    { id: "muscle", nom: "Mollets d'acier", de: "force", x: 3, y: 4, max: 8, prix: 3000, monte: 4.4, val: puis(1.5), dit: ["Force", fois] },
    { id: "souffle2", nom: "Second souffle", de: "muscle", x: 3.95, y: 4.75, max: SANS_FIN, prix: 60000, monte: 2, val: puis(1.4), dit: ["Force et cailloux", fois] },
    { id: "elan", nom: "Élan", de: "cadence", x: 0.05, y: 2.15, max: 5, prix: 320, monte: 4, val: pas(0.15), dit: ["Sans t'arrêter, cadence", (v) => "+ " + pct(v)] },
    { id: "secours", nom: "Pile de secours", de: "lampe", x: 3.95, y: 3.3, max: 4, prix: 600, monte: 5.5, val: pas(0.1), dit: ["Chaque gemme rend", sec] },
    { id: "galerie", nom: "Galerie", de: "lampe", x: 3.95, y: 2.1, max: 3, prix: 450, monte: 40, val: (n) => 3 + n, dit: ["Mur", (v) => v + " x " + v] },
    { id: "eclat", nom: "Dernier éclat", de: "galerie", x: 3.95, y: 1, max: 4, prix: 7000, monte: 6, val: (n) => (n ? 4 * Math.pow(2, n) : 0), dit: ["À la fin, la lampe explose", oui] },
    { id: "filon", nom: "Bon filon", de: "sac", x: 1, y: 1.4, max: 6, prix: 180, monte: 4, val: (n) => 0.075 + 0.015 * n, dit: ["Blocs de minerai", (v) => s(v * 100) + " %"] },
    { id: "gros", nom: "Grosses veines", de: "filon", x: 0.05, y: 0.95, max: 4, prix: 5000, monte: 8, val: (n) => 3 + n, dit: ["Gemmes par bloc", (v) => v] },
    { id: "tri", nom: "Bon tri", de: "sac", x: 3, y: 1.35, max: 5, prix: 7000, monte: 8, val: puis(1.7), dit: ["Cailloux", fois] },
    { id: "brute", nom: "La brute", de: "force", ou: "vif", x: 1.45, y: 5, max: 1, prix: 900, monte: 1, val: (n) => (n ? 3 : 1), dit: ["Lent, mais force", fois] },
    { id: "vif", nom: "La pile électrique", de: "force", ou: "brute", x: 2.55, y: 5, max: 1, prix: 900, monte: 1, val: (n) => (n ? 1.9 : 1), dit: ["Cadence", fois] },
    { id: "veines", nom: "Chasseur de gemmes", de: "sac", ou: "tas", x: 1.45, y: 0.3, max: 1, prix: 1600, monte: 1, val: (n) => (n ? 2 : 1), dit: ["Blocs de minerai", fois] },
    { id: "tas", nom: "Marchand de cailloux", de: "sac", ou: "veines", x: 2.55, y: 0.3, max: 1, prix: 1600, monte: 1, val: (n) => (n ? 4 : 1), dit: ["Cailloux", fois] },

    /* Le terrier : un nid de galeries */
    { a: "terrier", id: "marmotte", nom: "Marmotte", de: null, x: 2, y: 0.5, max: 3, prix: 1, monte: 2.2, val: (n) => n, dit: ["Creusent avec toi", (v) => v || "aucune"] },
    { a: "terrier", id: "dents", nom: "Dents longues", de: "marmotte", x: 0.9, y: 1.4, max: 6, prix: 1, monte: 1.7, val: puis(1.45), dit: ["Force des marmottes", fois] },
    { a: "terrier", id: "pattes", nom: "Petites pattes", de: "marmotte", x: 3.1, y: 1.5, max: 5, prix: 2, monte: 1.6, val: puis(1.2), dit: ["Vitesse des marmottes", fois] },
    { a: "terrier", id: "joues", nom: "Grosses joues", de: "dents", x: 0.3, y: 2.7, max: 4, prix: 3, monte: 1.7, val: (n) => 1 + 0.75 * n, dit: ["Cailloux des marmottes", fois] },
    { a: "terrier", id: "nez", nom: "Bon nez", de: "pattes", x: 3.75, y: 2.75, max: 1, prix: 5, monte: 1, val: (n) => n, dit: ["Elles cherchent les gemmes", (v) => (v ? "oui" : "non")] },
    { a: "terrier", id: "tot", nom: "Lève-tôt", de: "dents", x: 1.75, y: 2.8, max: 4, prix: 4, monte: 1.8, val: pas(0.2), dit: ["Mur déjà entamé à ton arrivée", pct] },
    { a: "terrier", id: "famille", nom: "Grande famille", de: "tot", x: 2.3, y: 4.2, max: SANS_FIN, prix: 6, monte: 1.4, val: puis(1.45), dit: ["Force des marmottes", fois] },

    /* La poudrière : une étoile */
    { a: "poudriere", id: "dynamite", nom: "Dynamite", de: null, x: 2, y: 2.4, max: 4, prix: 1, monte: 2, val: (n) => [0, 0.03, 0.042, 0.054, 0.066][n], dit: ["Caisses dans la roche", pct] },
    { a: "poudriere", id: "souffle", nom: "Souffle", de: "dynamite", x: 2, y: 0.8, max: 5, prix: 2, monte: 1.7, val: (n) => 8 * Math.pow(1.6, n), dit: ["Explosion", fois] },
    { a: "poudriere", id: "allumette", nom: "Allumette", de: "dynamite", x: 0.55, y: 1.7, max: 3, prix: 3, monte: 2, val: (n) => n, dit: ["Caisses au départ", (v) => v] },
    { a: "poudriere", id: "grappe", nom: "En grappe", de: "dynamite", x: 0.9, y: 3.7, max: 4, prix: 4, monte: 1.8, val: pas(0.05), dit: ["Un bloc soufflé explose aussi", pct] },
    { a: "poudriere", id: "air", nom: "Appel d'air", de: "dynamite", x: 3.45, y: 1.7, max: 4, prix: 3, monte: 1.9, val: pas(0.15), dit: ["Chaque explosion rend", sec] },
    { a: "poudriere", id: "fusee", nom: "Fusée", de: "dynamite", x: 3.1, y: 3.7, max: 4, prix: 5, monte: 1.9, val: (n) => (n ? 34 - 5 * n : 0), dit: ["Part tous les", (v) => (v ? v + " coups" : "jamais")] },
    { a: "poudriere", id: "poudre", nom: "Poudre noire", de: "grappe", x: 2, y: 4.7, max: SANS_FIN, prix: 6, monte: 1.4, val: puis(1.45), dit: ["Explosions", fois] },

    /* La grotte qui chante : un cristal */
    { a: "grotte", id: "resonance", nom: "Résonance", de: null, x: 2, y: 4.6, max: 5, prix: 2, monte: 1.7, val: pas(0.14), dit: ["Une gemme cassée fend tout le mur", pct] },
    { a: "grotte", id: "echo", nom: "Écho", de: "resonance", x: 0.6, y: 3.7, max: 5, prix: 3, monte: 1.7, val: pas(0.08), dit: ["Le coup part deux fois", pct] },
    { a: "grotte", id: "coeur", nom: "Coeur de géode", de: "resonance", x: 3.4, y: 3.7, max: 4, prix: 4, monte: 1.9, val: pas(0.02), dit: ["Un mur entier de gemmes", pct] },
    { a: "grotte", id: "pur", nom: "Taille fine", de: "echo", x: 0.6, y: 2, max: 5, prix: 3, monte: 1.7, val: pas(0.15), dit: ["Gemme double", pct] },
    { a: "grotte", id: "choeur", nom: "En choeur", de: "coeur", x: 3.4, y: 2, max: 3, prix: 5, monte: 2, val: pas(0.3), dit: ["Chaque bloc de gemmes rend", sec] },
    { a: "grotte", id: "chant", nom: "Chant sans fin", de: "pur", x: 2, y: 0.8, max: SANS_FIN, prix: 6, monte: 1.4, val: puis(1.45), dit: ["Cailloux des gemmes", fois] },

    /* Le ciel : une constellation */
    { a: "ciel", id: "etoile", nom: "Bonne étoile", de: null, x: 1.1, y: 4.5, max: 5, prix: 6, monte: 2.1, val: (n) => n, dit: ["Pioche au départ d'une montagne", (v) => PIOCHES[v].nom.replace("Pioche ", "")] },
    { a: "ciel", id: "besace", nom: "Besace pleine", de: "etoile", x: 2.1, y: 3.5, max: 8, prix: 4, monte: 1.6, val: (n) => (n ? 60 * Math.pow(6, n) : 0), dit: ["Cailloux au départ d'une montagne", (v) => nombre(v)] },
    { a: "ciel", id: "nuit", nom: "Nuit claire", de: "etoile", x: 0.4, y: 3, max: 5, prix: 4, monte: 1.7, val: pas(2), dit: ["Lampe", (v) => "+ " + sec(v)] },
    { a: "ciel", id: "comete", nom: "Comète", de: "besace", x: 3.4, y: 2.7, max: 4, prix: 6, monte: 1.9, val: (n) => (n ? 1 + n : 0), dit: ["Une fois par sortie, tu frappes tout le mur", (v) => (v ? v + " s" : "non")] },
    { a: "ciel", id: "herbier", nom: "Herbier", de: "nuit", x: 1.2, y: 1.8, max: 5, prix: 8, monte: 2, val: (n) => 1 + 0.25 * n, dit: ["Edelweiss", fois] },
    { a: "ciel", id: "voie", nom: "Voie lactée", de: "herbier", x: 2.8, y: 0.9, max: SANS_FIN, prix: 7, monte: 1.4, val: puis(1.45), dit: ["Force et cailloux", fois] },

    /* La forge : une chaîne qui serpente */
    { a: "forge", id: "braise", nom: "Pioche rougie", de: null, x: 0.7, y: 4.5, max: 5, prix: 4, monte: 1.7, val: pas(0.07), dit: ["Le bloc touché brûle, par seconde", pct] },
    { a: "forge", id: "contagion", nom: "Contagion", de: "braise", x: 2.4, y: 4.2, max: 4, prix: 5, monte: 1.8, val: pas(0.25), dit: ["Le feu passe aux voisins", pct] },
    { a: "forge", id: "fonte", nom: "Fonte", de: "contagion", x: 3.6, y: 3.1, max: 4, prix: 6, monte: 1.7, val: (n) => 1 + 0.6 * n, dit: ["Cailloux d'un bloc brûlé", fois] },
    { a: "forge", id: "trempe", nom: "Trempe", de: "braise", x: 1, y: 2.9, max: 5, prix: 5, monte: 1.8, val: puis(1.4), dit: ["Force", fois] },
    { a: "forge", id: "coulee", nom: "Coulée", de: "fonte", x: 2.5, y: 1.9, max: 3, prix: 8, monte: 2, val: (n) => (n ? 8 - 1.5 * n : 0), dit: ["Le bas du mur prend feu toutes les", (v) => (v ? sec(v) : "jamais")] },
    { a: "forge", id: "brasier", nom: "Brasier", de: "trempe", x: 1.2, y: 0.8, max: SANS_FIN, prix: 7, monte: 1.4, val: puis(1.45), dit: ["Force", fois] },
  ];
  for (const n of NOEUDS) n.a = n.a || "sentier";
  const PAR_ID = Object.fromEntries(NOEUDS.map((n) => [n.id, n]));

  /* Les montagnes. Chacune a son caractère, son ordre de roches et ses couleurs ; `fleurs` : ce qu'elle rapporte en plus. */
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
    { id: "haute", nom: "Immense", dit: "Moitié plus longue", fleurs: 2 },
  ];
  const TRAIT = Object.fromEntries(TRAITS.map((t) => [t.id, t]));
  const DEBUTS = ["Le pic", "La dent", "L'aiguille", "Le dôme", "La corne", "La bosse", "La pointe", "Le mont"];
  const SUITES = ["du sandwich", "des ampoules", "de la sieste", "du lacet défait", "du faux plat", "de la chaussette", "du vertige", "du raccourci", "de la gourde", "du demi-tour", "du genou", "du bâton", "de la boussole", "du casse-croûte", "des crampes", "de l'écho", "du K-way", "du mollet", "de la crevasse", "du panneau"];
  /** Les couleurs possibles de chaque roche (terre, grès, granit, glacier, géode, lave) : la première est la sienne. */
  const TEINTES = [
    [[1, 1, 1], [1.35, 0.72, 0.6], [0.75, 1.12, 0.72], [0.82, 0.8, 1.25]],
    [[1, 1, 1], [1.12, 0.66, 0.62], [0.95, 1.12, 0.78], [1.1, 0.8, 1.05]],
    [[1, 1, 1], [0.72, 1.15, 0.95], [1.3, 0.86, 0.92], [0.7, 0.86, 1.35]],
    [[1, 1, 1], [0.78, 1.22, 0.92], [1.35, 0.8, 1.1], [1.05, 0.95, 1.3]],
    [[1, 1, 1], [0.5, 1.15, 0.95], [1.5, 0.75, 0.75], [0.55, 0.9, 1.4]],
    [[1, 1, 1], [1.5, 0.95, 0.8], [0.85, 0.95, 1.4], [1, 1, 1]],
  ];
  const PREMIERE = { nom: "Le pic du détour", trait: "calme", roches: [0, 1, 2, 3, 4, 5], teintes: [0, 0, 0, 0, 0, 0] };
  /** Des couples roche et minerai qui se confondent : cuivre sur grès, turquoise ou diamant sur glace, or sur grès. */
  const FLOU = ["1:0", "3:1", "1:2", "3:5"];
  function montagne(h, trait) {
    let r; do { r = [0, 1, 2, 3, 4, 5]; for (let i = 5; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } } while (r.some((q, i) => FLOU.includes(q + ":" + i)));
    return { nom: DEBUTS[Math.floor(h() * DEBUTS.length)] + " " + SUITES[Math.floor(h() * SUITES.length)], trait, roches: r, teintes: r.map(() => Math.floor(h() * 4)) };
  }
  /** Les montagnes au choix à la sortie : jamais deux fois le même caractère, toujours une qui rapporte plus. */
  function proposer(e, h, n = 3) {
    const l = [], libres = TRAITS.slice(1).filter((t) => t.id !== e.mont.trait); const rudes = libres.filter((t) => t.fleurs >= 1.5);
    while (l.length < n) { const p = l.length === n - 1 && !l.some((m) => TRAIT[m.trait].fleurs >= 1.5) ? rudes : libres; const t = p[Math.floor(h() * p.length)]; if (l.some((m) => m.trait === t.id)) continue; const m = montagne(h, t.id); if (!l.some((o) => o.nom === m.nom)) l.push(m); }
    return l;
  }
  const longueur = (e) => (e.mont.trait === "haute" ? 1.5 : 1) * LONGUEUR;
  const couche = (e, m) => Math.max(0, Math.min(COUCHES.length - 1, Math.floor((m / longueur(e)) * COUCHES.length)));

  /* La roche durcit avec la distance, puis d'une montagne à l'autre. Une montagne immense n'est pas plus dure au bout, seulement plus longue. */
  const FLEURIT = 1.3;
  /* D'une montagne à l'autre, la dureté suit la puissance qu'on gagne vraiment (réglée par simulation : une dizaine de sorties par montagne). Après la table, une pente fixe, sans fin. */
  const DURETE = [0, 0.8, 2.3, 4.3, 7.2, 10.8, 14.4, 17.2, 21.5, 25.5, 29.6, 32.3, 34.6, 36.8, 38.8, 40.4, 41.9, 43.3, 44.7, 46, 47.2];
  const durete = (t) => Math.exp(t < DURETE.length ? DURETE[t] : DURETE.at(-1) + 1.05 * (t - DURETE.length + 1));
  const pv = (m, tour, e) => { const q = e ? (m * LONGUEUR) / longueur(e) : m, t = e ? e.mont.trait : ""; return 2.6 * Math.exp(0.075 * q + 0.0023 * q * q) * durete(tour || 0) * (t === "dure" ? 2 : t === "riche" ? 1.35 : 1); };
  const valeur = (m) => Math.pow(1.09, m);
  const PV_MINERAI = 1.9, CADENCE = 0.3, FLEUR_TOUS = 4;

  const neuf = () => ({ v: 2, m: 0, cailloux: 0, gemmes: [0, 0, 0, 0, 0, 0], vus: 0, pioche: 0, n: {}, tour: 0, sorties: 0, casses: 0, soif: 0, fleurs: 0, cueillies: 0, arbres: ["sentier"], mont: PREMIERE, total: 0, toutes: 0, carnet: [] });
  /** Une partie d'avant les arbres cachés garde son avancée. */
  const relire = (e) => { if (!e || (e.v !== 1 && e.v !== 2)) return neuf(); const o = Object.assign(neuf(), e, { v: 2 }); if (e.v === 1) { for (const id in o.n) if (!PAR_ID[id] || PAR_ID[id].a !== "sentier") delete o.n[id]; o.total = o.m + o.tour * LONGUEUR; } return o; };
  const niv = (e, id) => e.n[id] || 0;
  const val = (e, id) => PAR_ID[id].val(niv(e, id));
  const prix = (e, id) => { const n = PAR_ID[id]; return Math.round(n.prix * Math.pow(n.monte, niv(e, id))); };
  const plein = (e, id) => niv(e, id) >= PAR_ID[id].max;
  const trouve = (e, a) => e.arbres.includes(a);
  /** Un arrêt se voit quand celui d'avant a été acheté une fois. */
  const visible = (e, n) => trouve(e, n.a) && (!n.de || niv(e, n.de) > 0) && (!n.ou || niv(e, n.de) > 2);
  const ferme = (e, id) => { const o = PAR_ID[id].ou; return !!o && niv(e, o) > 0; };
  const bourse = (id) => (PAR_ID[id].a === "sentier" ? "cailloux" : "fleurs");
  const peut = (e, id) => visible(e, PAR_ID[id]) && !plein(e, id) && !ferme(e, id) && e[bourse(id)] >= prix(e, id);
  const acheter = (e, id) => { if (!peut(e, id)) return false; e[bourse(id)] -= prix(e, id); const avant = PAR_ID[id].val(niv(e, id)); e.n[id] = niv(e, id) + 1;
    // Au pied d'une montagne neuve, une aide de départ achetée sert tout de suite.
    if (!e.m && !e.sorties) { if (id === "etoile") { e.pioche = Math.max(e.pioche, val(e, id)); e.vus = Math.max(e.vus, e.pioche); } if (id === "besace") e.cailloux += val(e, id) - avant; } return true; };
  const suivante = (e) => PIOCHES[e.pioche + 1] || null;
  const peutForger = (e) => { const p = suivante(e); return !!p && e.gemmes[p.prix[0]] >= p.prix[1]; };
  const forger = (e) => { if (!peutForger(e)) return false; const p = suivante(e); e.gemmes[p.prix[0]] -= p.prix[1]; e.pioche++; e.soif = 0; return true; };
  /** La carte cachée qui attend derrière la prochaine porte, s'il en reste une par ici. */
  const cachee = (e, m) => ARBRES.find((a) => a.m && !trouve(e, a.id) && e.tour >= a.tour && m >= a.m) || null;
  const decouvrir = (e, a) => { if (trouve(e, a)) return; e.arbres.push(a); e.fleurs += 2; };
  /** Ce que rapporte une fleur, et la montagne une fois percée. */
  const fleur = (e) => Math.max(1, Math.round(Math.pow(FLEURIT, e.tour) * TRAIT[e.mont.trait].fleurs * val(e, "herbier")));
  const bouquet = (e) => 8 * fleur(e);
  /** La montagne est percée : le ciel s'ouvre la première fois, puis on choisit la suivante. */
  const percer = (e) => { const g = bouquet(e); e.fleurs += g; e.cueillies += g; e.toutes++; e.carnet = [...e.carnet, { nom: e.mont.nom, sorties: e.sorties }].slice(-40); if (!trouve(e, "ciel")) e.arbres.push("ciel"); e.choix = null; return g; };
  /** On repart au pied d'une autre montagne : le sentier s'efface, les cartes trouvées et les edelweiss restent. */
  const partirVers = (e, mont) => { const n = {}; for (const id in e.n) if (PAR_ID[id] && PAR_ID[id].a !== "sentier") n[id] = e.n[id]; Object.assign(e, { m: 0, gemmes: [0, 0, 0, 0, 0, 0], n, tour: e.tour + 1, sorties: 0, soif: 0, tetu: 0, mont, choix: null, percee: false }); e.pioche = val(e, "etoile"); e.vus = e.pioche; e.cailloux = val(e, "besace"); return e; };

  /* `soif` : les sorties depuis la dernière pioche. Plus on attend la suivante, plus la roche montre de minerai : personne ne reste coincé. */
  /* `tetu` : chaque sortie sans gagner un mètre donne x 1,3 en force jusqu'au bout de la montagne. Aucune n'est infranchissable. */
  /** Tout ce qui sert pendant une sortie, calculé une fois au départ. */
  const stats = (e) => { const t = e.mont.trait, voie = val(e, "voie"); return {
    force: PIOCHES[e.pioche].force * val(e, "force") * val(e, "muscle") * val(e, "brute") * val(e, "trempe") * val(e, "brasier") * val(e, "souffle2") * voie * Math.pow(1.3, e.tetu || 0),
    zone: PIOCHES[e.pioche].zone, periode: (CADENCE * (niv(e, "brute") ? 1.35 : 1)) / (val(e, "cadence") * val(e, "vif")), elan: val(e, "elan"), lampe: (val(e, "lampe") + val(e, "nuit")) * (t === "sombre" ? 0.65 : 1),
    sac: val(e, "souffle2") * val(e, "sac") * val(e, "tri") * val(e, "tas") * voie, filon: Math.min(0.45, (val(e, "filon") + (suivante(e) ? Math.min(0.14, 0.012 * e.soif) : 0)) * val(e, "veines") * (t === "riche" ? 2 : 1)), gemmes: val(e, "gros"), secours: val(e, "secours"),
    critique: val(e, "critique"), eboulis: val(e, "eboulis") + (t === "friable" ? 0.3 : 0), mur: Math.min(8, val(e, "galerie") + (t === "geante" ? 2 : 0)), dynamite: val(e, "dynamite") + (t === "minee" ? 0.05 : 0), souffle: val(e, "souffle") * val(e, "poudre"), eclat: val(e, "eclat"),
    marmottes: val(e, "marmotte") + (t === "habitee" ? 2 : 0), dents: val(e, "dents") * val(e, "famille"), pattes: val(e, "pattes"), joues: val(e, "joues"), nez: val(e, "nez"), tot: val(e, "tot"),
    allumette: val(e, "allumette"), grappe: val(e, "grappe"), air: val(e, "air"), fusee: val(e, "fusee"),
    resonance: val(e, "resonance"), echo: val(e, "echo"), coeur: val(e, "coeur"), pur: val(e, "pur"), choeur: val(e, "choeur"), chant: val(e, "chant"),
    braise: val(e, "braise"), contagion: val(e, "contagion"), fonte: val(e, "fonte"), coulee: val(e, "coulee") || (t === "chaude" ? 5 : 0), feu: Math.max(val(e, "braise"), t === "chaude" || niv(e, "coulee") ? 0.12 : 0), comete: val(e, "comete"), creuse: t === "creuse" ? 0.25 : 0,
  }; };

  g.R = { PAR_COUCHE, COUCHES, MINERAIS, LONGUEUR, PIOCHES, ARBRES, NOEUDS, PAR_ID, TRAITS, TRAIT, TEINTES, PV_MINERAI, FLEUR_TOUS, pv, valeur, longueur, couche, neuf, relire, niv, val, prix, plein, trouve, visible, ferme, bourse, peut, acheter, suivante, peutForger, forger, cachee, decouvrir, fleur, bouquet, proposer, percer, partirVers, stats, nombre };
})(typeof window === "undefined" ? globalThis : window);
