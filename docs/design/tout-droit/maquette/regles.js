/* Tout droit · les règles : la montagne, les minerais, la pioche, la carte des améliorations.
   Aucune image ni aucun son ici : tout est en listes, pour ajouter une couche ou une amélioration en une ligne.
   Lu par la page (window.R) et par la simulation (simuler.mjs). */
(function (g) {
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

  /* La carte : chaque arrêt est relié au précédent par un sentier. x, y : la place sur la carte (5 x 6).
     prix du premier niveau, puis x `monte` à chaque niveau. `dit` : l'effet, avant et après. */
  const s = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
  const fois = (v) => "x " + s(v);
  const pct = (v) => Math.round(v * 100) + " %";
  const NOEUDS = [
    { id: "force", nom: "Gros bras", de: null, x: 2, y: 4, max: 14, prix: 8, monte: 2.0, val: (n) => Math.pow(1.32, n), dit: ["Force", fois] },
    { id: "lampe", nom: "Pile neuve", de: null, x: 3, y: 3, max: 10, prix: 14, monte: 2.5, val: (n) => 15 + 1.5 * n, dit: ["Lampe", (v) => s(v) + " s"] },
    { id: "cadence", nom: "Poignet souple", de: "force", x: 1, y: 3, max: 10, prix: 24, monte: 2.6, val: (n) => 1 + 0.09 * n, dit: ["Cadence", fois] },
    { id: "sac", nom: "Grand sac", de: "lampe", x: 2, y: 2, max: 14, prix: 20, monte: 2.35, val: (n) => Math.pow(1.3, n), dit: ["Cailloux", fois] },
    { id: "critique", nom: "Point faible", de: "force", x: 1, y: 4, max: 5, prix: 110, monte: 4, val: (n) => (n ? 1.75 + 0.35 * n : 1), dit: ["Vise l'éclat", (v) => (v > 1 ? fois(v) : "non")] },
    { id: "eboulis", nom: "Éboulis", de: "critique", x: 0, y: 4, max: 5, prix: 1500, monte: 5, val: (n) => (n ? 0.1 + 0.1 * n : 0), dit: ["Un bloc cassé fend ses voisins", pct] },
    { id: "elan", nom: "Élan", de: "cadence", x: 0, y: 3, max: 5, prix: 320, monte: 4, val: (n) => 0.15 * n, dit: ["Sans t'arrêter, cadence", (v) => "+ " + pct(v)] },
    { id: "galerie", nom: "Galerie", de: "lampe", x: 3, y: 2, max: 3, prix: 450, monte: 40, val: (n) => 3 + n, dit: ["Mur", (v) => v + " x " + v] },
    { id: "dynamite", nom: "Dynamite", de: "force", x: 3, y: 4, max: 4, prix: 260, monte: 6, val: (n) => [0, 0.03, 0.042, 0.054, 0.066][n], dit: ["Caisses dans la roche", pct] },
    { id: "souffle", nom: "Souffle", de: "dynamite", x: 4, y: 4, max: 5, prix: 2400, monte: 4.5, val: (n) => 8 * Math.pow(1.6, n), dit: ["Explosion", fois] },
    { id: "filon", nom: "Bon filon", de: "sac", x: 2, y: 1, max: 6, prix: 180, monte: 4, val: (n) => 0.075 + 0.015 * n, dit: ["Blocs de minerai", (v) => s(v * 100) + " %"] },
    { id: "marmotte", nom: "Marmotte", de: "cadence", x: 1, y: 2, max: 3, prix: 700, monte: 22, val: (n) => n, dit: ["Creusent avec toi", (v) => v || "aucune"] },
    { id: "dents", nom: "Dents longues", de: "marmotte", x: 0, y: 2, max: 6, prix: 2600, monte: 4, val: (n) => Math.pow(1.45, n), dit: ["Force des marmottes", fois] },
    { id: "secours", nom: "Pile de secours", de: "lampe", x: 4, y: 3, max: 4, prix: 600, monte: 5.5, val: (n) => 0.1 * n, dit: ["Chaque gemme rend", (v) => s(v) + " s"] },
    { id: "gros", nom: "Grosses veines", de: "filon", x: 2, y: 0, max: 4, prix: 5000, monte: 8, val: (n) => 3 + n, dit: ["Gemmes par bloc", (v) => v] },
    { id: "tri", nom: "Bon tri", de: "filon", x: 1, y: 1, max: 5, prix: 9000, monte: 9, val: (n) => Math.pow(1.7, n), dit: ["Cailloux", fois] },
    { id: "muscle", nom: "Mollets d'acier", de: "force", x: 2, y: 5, max: 8, prix: 4000, monte: 4.6, val: (n) => Math.pow(1.5, n), dit: ["Force", fois] },
    { id: "eclat", nom: "Dernier éclat", de: "galerie", x: 4, y: 2, max: 4, prix: 7000, monte: 6, val: (n) => (n ? 4 * Math.pow(2, n) : 0), dit: ["À la fin, la lampe explose", (v) => (v ? fois(v) : "non")] },
  ];
  const PAR_ID = Object.fromEntries(NOEUDS.map((n) => [n.id, n]));

  const pv = (m, tour) => 2.6 * Math.exp(0.075 * m + 0.0021 * m * m) * Math.pow(5, tour || 0);
  const valeur = (m, tour) => Math.pow(1.09, m) * Math.pow(4, tour || 0);
  const PV_MINERAI = 1.9, CADENCE = 0.3;

  const neuf = () => ({ v: 1, m: 0, cailloux: 0, gemmes: [0, 0, 0, 0, 0, 0], vus: 0, pioche: 0, n: {}, tour: 0, sorties: 0, casses: 0, soif: 0 });
  const niv = (e, id) => e.n[id] || 0;
  const val = (e, id) => PAR_ID[id].val(niv(e, id));
  const prix = (e, id) => { const n = PAR_ID[id]; return Math.round(n.prix * Math.pow(n.monte, niv(e, id))); };
  const plein = (e, id) => niv(e, id) >= PAR_ID[id].max;
  /** Un arrêt se voit quand celui d'avant a été acheté une fois. */
  const visible = (e, n) => !n.de || niv(e, n.de) > 0;
  const peut = (e, id) => visible(e, PAR_ID[id]) && !plein(e, id) && e.cailloux >= prix(e, id);
  const acheter = (e, id) => { if (!peut(e, id)) return false; e.cailloux -= prix(e, id); e.n[id] = niv(e, id) + 1; return true; };
  const suivante = (e) => PIOCHES[e.pioche + 1] || null;
  const peutForger = (e) => { const p = suivante(e); return !!p && e.gemmes[p.prix[0]] >= p.prix[1]; };
  const forger = (e) => { if (!peutForger(e)) return false; const p = suivante(e); e.gemmes[p.prix[0]] -= p.prix[1]; e.pioche++; e.soif = 0; return true; };

  /* `soif` : les sorties depuis la dernière pioche. Plus on attend la suivante, plus la roche montre de minerai : personne ne reste coincé. */
  /** Tout ce qui sert pendant une sortie, calculé une fois au départ. L'edelweiss gagné à chaque montagne percée compte triple. */
  const stats = (e) => ({
    force: PIOCHES[e.pioche].force * val(e, "force") * val(e, "muscle") * Math.pow(3, e.tour),
    zone: PIOCHES[e.pioche].zone, periode: CADENCE / val(e, "cadence"), elan: val(e, "elan"), lampe: val(e, "lampe"),
    sac: val(e, "sac") * val(e, "tri") * Math.pow(3, e.tour), filon: val(e, "filon") + (suivante(e) ? Math.min(0.14, 0.012 * e.soif) : 0), gemmes: val(e, "gros"), secours: val(e, "secours"),
    critique: val(e, "critique"), eboulis: val(e, "eboulis"), mur: val(e, "galerie"), dynamite: val(e, "dynamite"), souffle: val(e, "souffle"),
    marmottes: val(e, "marmotte"), dents: val(e, "dents"), eclat: val(e, "eclat"),
  });

  /** 1 240, 12,4 k, 3,1 M : jamais plus de quatre signes utiles. */
  const nombre = (v) => {
    v = Math.floor(v + 1e-6);
    if (v < 10000) return v.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, "\u2009");
    const u = ["k", "M", "Md", "T"]; let i = -1;
    while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
    return (v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v)).toString().replace(".", ",") + "\u2009" + u[i];
  };

  g.R = { PAR_COUCHE, COUCHES, MINERAIS, LONGUEUR, PIOCHES, NOEUDS, PAR_ID, PV_MINERAI, pv, valeur, neuf, niv, val, prix, plein, visible, peut, acheter, suivante, peutForger, forger, stats, nombre };
})(typeof window === "undefined" ? globalThis : window);
