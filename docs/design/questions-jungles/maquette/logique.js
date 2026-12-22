const THEMES = /*THEMES*/[];
const IMAGES = /*IMAGES*/{};
const HOTES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"];
const TRACES = {
  etoile: "M12 3l2.600 5.600 6 .7-4.500 4.100 1.200 6L12 16.400 6.700 19.400l1.200-6-4.500-4.100 6-.7Z",
  note: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  ecran: "M3 6h18v12H3ZM8 2l4 4 4-4M8 21h8",
  bulle: "M21 12a8 8 0 0 1-11.600 7.100L4 20l1-4.600A8 8 0 1 1 21 12Z",
  film: "M3 10h18v10H3ZM3 10l1.500-5.500 17 4.500L21 10M8 5.500l2 4.500M13.500 7l2 3",
  manette: "M6 8h12a4 4 0 0 1 3.900 4.900l-1 4A3 3 0 0 1 15.600 18L14 16h-4l-1.600 2a3 3 0 0 1-5.300-1.100l-1-4A4 4 0 0 1 6 8ZM8 11v3M6.500 12.500h3M16 11.500h.01M17.500 13.500h.01",
  livre: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2ZM4 21a2 2 0 0 1 2-2h13v2M9 8h6M9 11h4",
  trophee: "M8 4h8v6a4 4 0 0 1-8 0ZM8 6H4.500c0 3 1.500 4.500 3.700 4.800M16 6h3.500c0 3-1.500 4.500-3.700 4.800M12 14v3.500M8.500 20h7",
  boule: "M12 3a7 7 0 1 0 .01 0ZM7 20h10M9 17l-1 3M15 17l1 3M9 8.500a3.500 3.500 0 0 1 3-2.400",
  plume: "M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3",
  photo: "M4 7h4l1.500-2.500h5L16 7h4v12H4ZM12 9.500a3.200 3.200 0 1 0 .01 0Z",
  disque: "M12 3.500a8.500 8.500 0 1 0 .01 0ZM12 9.500a2.500 2.500 0 1 0 .01 0Z",
  nul: "M7 4v9M7 13H4V4h3l9 0c1.500 0 2.200 1 2.500 2.200l1 4.800c.3 1.500-.6 2.500-2 2.500H13l.8 4c.2 1.300-.6 2.500-2 2.500L7 13",
  boucle: "M4 11a6 6 0 0 1 6-5h9M16 3l3 3-3 3M20 13a6 6 0 0 1-6 5H5M8 21l-3-3 3-3",
  boussole: "M12 3.500a8.500 8.500 0 1 0 .01 0ZM15.500 8.500l-2 5-5 2 2-5Z",
  ticket: "M4 7h16v3.500a1.700 1.700 0 0 0 0 3.300V17H4v-3.200a1.700 1.700 0 0 0 0-3.300ZM14 7v10",
  humeur: "M12 3.500a8.500 8.500 0 1 0 .01 0ZM9 10h.01M15 10h.01M8.500 14c1.800 2.300 5.200 2.300 7 0",
  lache: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  oeil: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9.500a2.500 2.500 0 1 0 .01 0Z",
  horloge: "M12 3.500a8.500 8.500 0 1 0 .01 0ZM12 7.500V12l3 2",
  perso: "M12 3a4.500 4.500 0 1 0 .01 0ZM5.500 20.500a6.500 6.500 0 0 1 13 0",
  lecture: "M8 5.200v13.600L19 12Z",
};
const REACTIONS = ["Logique.", "Validé.", "Respect.", "Bien vu.", "Ça se défend.", "Osé."];
const RELANCES = ["Alors ?", "À toi.", "On t'écoute.", "Sois honnête.", "Pas de pression."];
const hachage = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
// La taille du titre sur sa couverture, en part de la largeur : le mot le plus long tient toujours sur une ligne.
// Une teinte par titre, bien répartie autour du cercle.
const teinte = (s) => Math.round((hachage(s) % 997) * 137.5) % 360;
const taille = (s) => Math.min(150 / Math.max(3, ...s.split(/[\s-]+/).map((m) => m.length)), /^\d+$/.test(s) ? 60 : s.length <= 7 ? 22 : s.length <= 18 ? 17 : s.length <= 28 ? 14 : 12.5).toFixed(1);
const simple = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const calme = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const DEPART = () => ({
  t: 1, q: 2, fin: false,
  rep: { note: ["8"], mot: ["Intense"], moment: ["Une semaine à Lisbonne"], "m-artiste": ["Theodora"], "m-son": ["melodrama"] },
  passe: {}, cherche: false, texte: "", photo: "", bulle: "", bulleN: 0, vol: null, secoue: false,
});

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { ...DEPART(), l: 354, h: 420, large: false };
    this.minuteurs = [];
    this.racine = (e) => { this.elRacine = e; };
    this.champ = (e) => { if (e && this.aCibler) { this.aCibler = false; e.focus({ preventScroll: true }); } };
    this.cadre = (e) => {
      if (this.elCadre === e) return;
      this.elCadre = e;
      if (this.guet) this.guet.disconnect();
      if (e && typeof ResizeObserver === "function") { this.guet = new ResizeObserver(() => this.mesurer()); this.guet.observe(e); }
    };
  }
  componentDidMount() { this.mesurer(); }
  componentWillUnmount() { this.minuteurs.forEach(clearTimeout); if (this.guet) this.guet.disconnect(); }
  mesurer() {
    const e = this.elCadre;
    if (!e || !e.clientWidth) return;
    const l = e.clientWidth - 12, h = e.clientHeight - 12, large = this.elRacine.clientWidth >= 900;
    if (l !== this.state.l || h !== this.state.h || large !== this.state.large) this.setState({ l, h, large });
  }
  plusTard(f, ms) { this.minuteurs.push(setTimeout(f, ms)); }
  dire(bulle, ms = 2200) {
    const n = this.state.bulleN + 1;
    this.setState({ bulle, bulleN: n });
    this.plusTard(() => { if (this.state.bulleN === n) this.setState({ bulle: "" }); }, ms);
  }

  // Où aller : la question suivante sans réponse du thème, sinon l'assiette est servie (q = -1).
  prochaine(t, depuis, rep, passe) {
    const qs = THEMES[t].q, libre = (i) => !rep[qs[i].c]?.length && !passe[qs[i].c];
    for (let k = 1; k <= qs.length; k++) { const i = (depuis + k) % qs.length; if (libre(i)) return i; }
    return -1;
  }
  aller(t, q) { this.setState({ t, q, fin: false, cherche: false, texte: this.texteDe(t, q), photo: "" }); }
  texteDe(t, q) { const x = q >= 0 ? THEMES[t].q[q] : null; return x && (x.g === "mot" || x.g === "moment") ? this.state.rep[x.c]?.[0] ?? "" : ""; }
  ouvrirTheme(t) {
    const { rep, passe } = this.state;
    this.aller(t, this.prochaine(t, -1, rep, passe));
  }
  avancer(rep, passe) {
    const { t, q } = this.state;
    const n = this.prochaine(t, q, rep, passe);
    this.setState({ q: n, cherche: false, texte: n >= 0 ? (rep[THEMES[t].q[n].c]?.[0] ?? "") : "", photo: "" });
    if (n < 0) this.dire("C'est servi.");
  }

  // Un toucher : la réponse se pose dans sa case et la question suivante arrive.
  repondre(titre, evenement) {
    if (this.pris) return;
    const { t, q, rep, passe } = this.state, x = THEMES[t].q[q], avant = rep[x.c] ?? [];
    if (avant.includes(titre)) {
      const reste = avant.filter((r) => r !== titre);
      this.setState({ rep: { ...rep, [x.c]: reste } });
      return this.dire("Tu changes d'avis ?");
    }
    if (x.max > 1 && avant.length >= x.max) {
      this.setState({ secoue: true });
      this.plusTard(() => this.setState({ secoue: false }), 400);
      return this.dire("C'est complet.");
    }
    const apres = x.max > 1 ? [...avant, titre] : [titre];
    const suivantes = { ...rep, [x.c]: apres }, plusPasse = { ...passe, [x.c]: false };
    const part = x.max === 1 || avant.length === 0 || apres.length === x.max;
    const premier = x.max > 1 && avant.length === 0 && !this.explique;
    const poser = () => {
      this.pris = false;
      this.setState({ rep: suivantes, passe: plusPasse, vol: null });
      if (premier) { this.explique = true; this.dire("Jusqu'à 3 : retouche sa case.", 4200); }
      else this.dire(REACTIONS[hachage(x.c + titre) % REACTIONS.length]);
      if (part) this.avancer(suivantes, plusPasse);
    };
    const vol = this.trajet(evenement, x.c, titre, x.forme);
    if (!vol) return poser();
    this.pris = true;
    this.setState({ vol });
    this.plusTard(poser, 390);
  }
  trajet(evenement, code, titre, forme) {
    const visuel = evenement?.currentTarget?.querySelector?.(".visuel"), racine = this.elRacine;
    const cible = racine?.querySelector(`[data-case="${code}"]`);
    if (!visuel || !cible || calme()) return null;
    const r = racine.getBoundingClientRect(), z = r.width / racine.offsetWidth || 1;
    const a = visuel.getBoundingClientRect(), b = cible.getBoundingClientRect();
    return {
      cle: `${code}-${titre}`, titre, forme, taille: taille(titre), h: teinte(titre), w: a.width / z, ht: a.height / z,
      ax: (a.left - r.left) / z, ay: (a.top - r.top) / z, bx: (b.left - r.left) / z, by: (b.top - r.top) / z, s: b.width / a.width,
    };
  }

  caseDe(t, x, i) {
    const { rep, q, fin, passe } = this.state, r = rep[x.c] ?? [], plein = r.length > 0, ici = !fin && t === this.state.t && i === q;
    return {
      c: x.c, nom: x.n, i: TRACES[x.i], plein, vide: !plein, texte: r[0] ?? "", taille: taille(r[0] ?? ""), h: teinte(r[0] ?? ""),
      etat: `${ici ? "ici" : ""} ${!plein && passe[x.c] ? "passee" : ""}`,
      points: plein && x.max > 1 ? [0, 1, 2].map((k) => ({ v: k < r.length ? "plein" : "vide" })) : null,
      dit: `${x.t}${THEMES[t].court ? `, ${THEMES[t].court}` : ""} : ${plein ? r.join(", ") : "sans réponse"}`,
      ouvrir: () => this.aller(t, i),
    };
  }

  renderVals() {
    const s = this.state, theme = THEMES[s.t], x = s.q >= 0 ? theme.q[s.q] : null, servi = !x && !s.fin, rep = s.rep;
    const choisis = x ? rep[x.c] ?? [] : [];
    const faites = (t) => t.q.filter((y) => rep[y.c]?.length).length;
    const total = THEMES.reduce((n, t) => n + faites(t), 0);

    // Les idées de la question. « Œuvre de l'année » commence par ce que tu as déjà choisi.
    let idees = [], miens = [];
    if (x?.g === "mur") {
      if (x.c === "b-oeuvre") miens = ["s-top", "a-top", "f-top", "j-top", "m-album"].map((c) => rep[c]?.[0]).filter(Boolean);
      idees = [...miens.map((m) => [m, "Ton choix"]), ...x.s.filter(([titre]) => !miens.includes(titre))];
      for (const c of choisis) if (!idees.some(([titre]) => titre === c)) idees.unshift([c, ""]);
    }
    const tuile = ([titre, detail], i) => {
      const n = choisis.indexOf(titre), nb = x.cat && !miens.length ? [3, 2][x.s.findIndex(([y]) => y === titre)] : 0;
      return {
        titre, detail, taille: taille(titre), h: teinte(titre), choisie: n >= 0 ? "true" : "false", numero: n < 0 ? "" : x.max > 1 ? String(n + 1) : "1",
        fois: nb ? `${nb} fois` : "", dit: `${titre}${detail ? `, ${detail}` : ""}${nb ? `, proposé ${nb} fois` : ""}`, choisir: (e) => this.repondre(titre, e),
      };
    };

    // Le mur tient toujours à l'écran : les plus grandes affiches qui rentrent toutes, « Autre » compris.
    const legende = idees.some(([, d]) => d) ? 20 : 0, ecart = s.large ? 16 : 10, ratio = x?.forme === "carre" ? 1 : 1.5, min = s.large ? 4 : 3, max = s.large ? 7 : 4;
    const mise = (c) => { const w = Math.min(s.large ? 190 : 150, Math.floor((s.l - ecart * (c - 1)) / c)); return { c, w, r: Math.max(1, Math.floor((s.h + ecart) / (w * ratio + legende + ecart))) }; };
    // À taille proche, on préfère les rangées pleines ; une ou deux idées de trop passent derrière « Autre ».
    const tient = [];
    for (let c = min; c <= max; c++) { const y = mise(c), n = idees.length + 1, trop = n - y.c * y.r; if (trop <= (n > 8 ? 2 : 0)) tient.push({ ...y, note: y.w - (trop > 0 ? 6 * trop : 14 * (Math.ceil(n / c) * c - n)) }); }
    const m = tient.sort((a, b) => b.note - a.note)[0] ?? mise(max);
    const visibles = idees.slice(0, m.c * m.r - 1);
    const mr = mise(max);

    // La recherche : dans toutes les idées du site, plus ce qu'on écrit.
    let resultats = [];
    if (s.cherche && x) {
      const f = simple(s.texte), dans = new Map(idees.map((y) => [y[0], y]));
      if (f) for (const t of THEMES) for (const y of t.q) if (y.forme === x.forme) for (const z of y.s) if (!dans.has(z[0])) dans.set(z[0], z);
      resultats = [...dans.values()].filter(([titre, d]) => !f || simple(`${titre} ${d}`).includes(f)).slice(0, 24);
      if (f && !resultats.some(([titre]) => simple(titre) === f)) resultats.push([s.texte.trim(), "Ajouter"]);
    }

    const options = x?.g === "note" ? Array.from({ length: 10 }, (_, i) => String(i + 1)) : x?.g === "choix" ? x.o : x?.g === "humeurs" ? x.s.map(([y]) => y) : [];
    const suivant = THEMES[s.t + 1];
    const bulle = s.bulle, n = theme.q.length;
    const avecNom = x && /^(Ta découverte|Pire)/.test(x.t);
    const secret = x?.cat ? "Anonyme" : x?.sec ? "Secret" : "";
    const sous = servi ? "Touche une case pour la changer" : x ? [secret, x.a].filter(Boolean).join(" · ") : "";
    const vide = THEMES.findIndex((t) => faites(t) < t.q.length);
    return {
      racine: this.racine, cadre: this.cadre, champ: this.champ,
      themeNom: s.fin ? "The Jungles" : theme.nom,
      piste: THEMES.map((t, i) => {
        const f = faites(t);
        return { i: TRACES[t.i], p: (f / t.q.length) * 100, etat: `${!s.fin && i === s.t ? "ici" : ""} ${f === t.q.length ? "fini" : ""}`, dit: `${t.nom}, ${f} sur ${t.q.length}`, ouvrir: () => this.ouvrirTheme(i) };
      }),
      enFin: s.fin, enCours: !s.fin, cle: `${s.t}-${s.q}`,
      quel: avecNom ? `${theme.nom}${sous ? " · " : ""}` : "", bout: s.fin ? "au-bout" : "",
      titre: servi ? `${theme.court}, c'est servi` : x ? x.t : "", sous, cadenas: Boolean(secret),
      hote: IMAGES[HOTES[s.fin ? 0 : s.t]], bulle, bulleCle: `b${s.bulleN}`, bulleL: bulle || (s.fin ? "Merci." : servi ? "Suivant !" : RELANCES[hachage(x.c) % RELANCES.length]),
      vueMur: x?.g === "mur" && !s.cherche, vueRecherche: s.cherche, vueNotes: x?.g === "note", vueChoix: x?.g === "choix", vueHumeurs: x?.g === "humeurs",
      vueTexte: x?.g === "mot" || x?.g === "moment", vueServi: servi,
      forme: `${x?.forme === "carre" ? "carre" : "portrait"} ${legende ? "" : "sans-detail"}`, cols: m.c, w: m.w, colsR: mr.c, wR: mr.w,
      tuiles: x?.g === "mur" ? visibles.map(tuile) : [], resultats: resultats.map(tuile),
      options: options.map((titre) => ({ titre, choisie: choisis.includes(titre) ? "true" : "false", choisir: () => this.repondre(titre, null) })),
      ouvrirRecherche: () => { this.aCibler = true; this.setState({ cherche: true, texte: "" }); },
      fermerRecherche: () => this.setState({ cherche: false, texte: "" }),
      texte: s.texte, taper: (e) => this.setState({ texte: e.target.value }),
      ajouter: (e) => { e.preventDefault(); const v = resultats[0]?.[0]; if (v && !choisis.includes(v)) this.repondre(v, null); },
      validerTexte: (e) => { e.preventDefault(); const v = s.texte.trim(); if (!v && !s.photo) return; const suite = { ...rep, [x.c]: [v || "Photo"] }; this.setState({ rep: suite }); this.dire("Bien dit."); this.avancer(suite, s.passe); },
      sansTexte: !s.texte.trim() && !s.photo, invite: x?.g === "moment" ? "Quelques mots" : "Ta réponse", avecPhoto: x?.g === "moment",
      photo: s.photo, sansPhoto: !s.photo, choisirPhoto: (e) => { const f = e.target.files?.[0]; if (f) this.setState({ photo: URL.createObjectURL(f) }); },
      servis: servi ? theme.q.map((y, i) => this.caseDe(s.t, y, i)) : [],
      cases: theme.q.map((y, i) => this.caseDe(s.t, y, i)), large: n <= 5 ? 372 : n === 6 ? 222 : 296, sert: `${servi ? "sert" : ""} ${n <= 5 ? "simple" : ""} ${s.secoue ? "secoue" : ""}`, estServi: servi,
      auDebut: s.t === 0 && s.q === 0,
      reculer: () => { if (servi) return this.aller(s.t, n - 1); if (s.q > 0) return this.aller(s.t, s.q - 1); this.aller(s.t - 1, THEMES[s.t - 1].q.length - 1); },
      passerMot: choisis.length ? "Suivant" : "Passer",
      passer: () => { const passe = choisis.length ? s.passe : { ...s.passe, [x.c]: true }; this.setState({ passe }); this.avancer(rep, passe); },
      suiteMot: suivant ? suivant.court : "Terminer", suiteRouge: servi ? "rouge" : "",
      suite: () => (suivant ? this.ouvrirTheme(s.t + 1) : this.setState({ fin: true, bulle: "" })),
      finTitre: total === 41 ? "Tout est servi" : `${total} réponses sur 41`, finSous: "Touche une case pour la changer",
      rangs: s.fin ? THEMES.map((t, i) => ({ i: TRACES[t.i], nom: t.nom, cases: t.q.map((y, j) => this.caseDe(i, y, j)) })) : [],
      resteAFaire: vide >= 0, completer: () => { this.setState({ passe: {} }); this.aller(vide, this.prochaine(vide, -1, rep, {})); },
      recommencer: () => this.setState({ ...DEPART(), t: 0, q: 0, rep: {} }),
      vol: s.vol,
    };
  }
}
