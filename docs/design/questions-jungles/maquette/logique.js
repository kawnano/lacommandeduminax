const PISTE = "/*PISTE*/";
const THEMES = /*THEMES*/[];
const IMAGES = /*IMAGES*/{};
const HOTES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"];
// Piste B : chaque figurine grandit jusqu'à ce que sa tête touche la bulle (le vide au-dessus de la tête varie d'une image à l'autre).
const GRANDIR = [1.36, 1.14, 1.06, 1.26, 1.18, 1.1, 1.24, 1.1, 1.2];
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
// Le temps laissé pour ajouter un deuxième ou un troisième choix avant de passer tout seul.
const ATTENTE = 1700;
const DEPART = () => ({
  t: 1, q: 2, fin: false,
  rep: { note: ["8"], mot: ["Intense"], moment: ["Une semaine à Lisbonne"], "m-artiste": ["Theodora"], "m-son": ["melodrama"] },
  passe: {}, cherche: false, texte: "", photo: "", bulle: "", bulleN: 0, vol: null, secoue: false, compte: 0, cloche: false,
});

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { ...DEPART(), l: 354, h: 420, large: false };
    this.minuteurs = [];
    this.coup = 0;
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
  dire(bulle, ms = 1500) {
    const n = this.state.bulleN + 1;
    this.setState({ bulle, bulleN: n });
    this.plusTard(() => { if (this.state.bulleN === n) this.setState({ bulle: "" }); }, ms);
  }

  // La prochaine question sans réponse : après celle-ci dans le thème, puis dans les thèmes suivants. Sinon, la fin.
  prochaine(t, q, rep, passe) {
    for (let i = t; i < THEMES.length; i++) {
      const qs = THEMES[i].q;
      for (let k = i === t ? q + 1 : 0; k < qs.length; k++) if (!rep[qs[k].c]?.length && !passe[qs[k].c]) return [i, k];
    }
    return null;
  }
  // Tout geste arrête le passage automatique en cours.
  arreter() { this.coup++; this.pris = false; if (this.state.compte) this.setState({ compte: 0 }); }
  aller(t, q) {
    this.arreter();
    this.setState({ t, q, fin: false, cherche: false, texte: this.texteDe(t, q), photo: "", bulle: "", vol: null, cloche: false });
  }
  texteDe(t, q) { const x = THEMES[t].q[q]; return x.g === "mot" || x.g === "moment" ? this.state.rep[x.c]?.[0] ?? "" : ""; }
  ouvrirTheme(t) {
    const qs = THEMES[t].q, i = qs.findIndex((x) => !this.state.rep[x.c]?.length);
    this.aller(t, Math.max(0, i));
  }
  avancer(rep = this.state.rep, passe = this.state.passe) {
    const { t, q } = this.state, n = this.prochaine(t, q, rep, passe);
    const partir = () => (n ? this.aller(...n) : (this.arreter(), this.setState({ fin: true, cloche: false, bulle: "" })));
    // La cloche ne tombe qu'à la fin d'un thème.
    if (PISTE === "a" && (!n || n[0] !== t) && rep[THEMES[t].q[q].c]?.length && !calme()) {
      this.arreter();
      const coup = this.coup;
      this.pris = true;
      this.setState({ cloche: true });
      this.dire("C'est servi !");
      return this.plusTard(() => { if (coup === this.coup) partir(); }, 750);
    }
    partir();
  }

  // Un toucher : la réponse se pose et la question suivante arrive.
  repondre(titre, evenement) {
    if (this.pris) return;
    this.arreter();
    const { t, q, rep, passe } = this.state, x = THEMES[t].q[q], avant = rep[x.c] ?? [];
    if (avant.includes(titre)) return this.retirer(titre);
    if (x.max > 1 && avant.length >= x.max) {
      this.setState({ secoue: true });
      this.plusTard(() => this.setState({ secoue: false }), 400);
      return this.dire("Trois, c'est le maximum.");
    }
    const apres = x.max > 1 ? [...avant, titre] : [titre], suivantes = { ...rep, [x.c]: apres }, plusPasse = { ...passe, [x.c]: false };
    const complet = apres.length === x.max, coup = this.coup, vaut = () => coup === this.coup;
    const vol = this.trajet(evenement, Math.min(apres.length, x.max) - 1, titre, x.forme);
    this.pris = true;
    this.setState({ vol, cherche: false });
    this.dire(REACTIONS[hachage(x.c + titre) % REACTIONS.length], complet ? 1500 : 900);
    this.plusTard(() => {
      if (!vaut()) return;
      this.setState({ rep: suivantes, passe: plusPasse, vol: null });
      if (complet) return this.plusTard(() => { if (vaut()) this.avancer(suivantes, plusPasse); }, 260);
      this.pris = false;
      if (calme()) return;
      this.setState({ compte: coup });
      this.plusTard(() => { if (vaut()) this.avancer(suivantes, plusPasse); }, ATTENTE);
    }, vol ? 390 : 0);
  }
  retirer(titre) {
    this.arreter();
    const { t, q, rep } = this.state, x = THEMES[t].q[q];
    this.setState({ rep: { ...rep, [x.c]: rep[x.c].filter((r) => r !== titre) } });
    this.dire("Tu changes d'avis ?");
  }
  trajet(evenement, k, titre, forme) {
    const visuel = evenement?.currentTarget?.querySelector?.(".visuel"), racine = this.elRacine;
    const cible = racine?.querySelector(`[data-place="${k}"]`);
    if (!visuel || !cible || calme()) return null;
    const r = racine.getBoundingClientRect(), z = r.width / racine.offsetWidth || 1;
    const a = visuel.getBoundingClientRect(), b = cible.getBoundingClientRect();
    return {
      cle: titre, titre, forme, taille: taille(titre), h: teinte(titre), w: visuel.offsetWidth, ht: visuel.offsetHeight,
      ax: (a.left - r.left) / z, ay: (a.top - r.top) / z, bx: (b.left - r.left) / z, by: (b.top - r.top) / z, s: b.width / z / visuel.offsetWidth,
    };
  }

  renderVals() {
    const s = this.state, theme = THEMES[s.t], x = theme.q[s.q], rep = s.rep, b = PISTE === "b";
    const choisis = rep[x.c] ?? [];
    const faites = (t) => t.q.filter((y) => rep[y.c]?.length).length;
    const total = THEMES.reduce((n, t) => n + faites(t), 0);

    // Les idées de la question. « Œuvre de l'année » commence par ce que tu as déjà choisi.
    let idees = [], miens = [];
    if (x.g === "mur") {
      if (x.c === "b-oeuvre") miens = ["s-top", "a-top", "f-top", "j-top", "m-album"].map((c) => rep[c]?.[0]).filter(Boolean);
      idees = [...miens.map((m) => [m, "Ton choix"]), ...x.s.filter(([titre]) => !miens.includes(titre))];
      for (const c of choisis) if (!idees.some(([titre]) => titre === c)) idees.unshift([c, ""]);
    }
    const tuile = ([titre, detail]) => {
      const n = choisis.indexOf(titre), nb = x.cat && !miens.length ? [3, 2][x.s.findIndex(([y]) => y === titre)] : 0;
      return {
        titre, detail, taille: taille(titre), h: teinte(titre), choisie: n >= 0 ? "true" : "false", numero: n < 0 ? "" : String(n + 1),
        fois: nb ? `${nb} fois` : "", dit: `${titre}${detail ? `, ${detail}` : ""}${nb ? `, proposé ${nb} fois` : ""}`, choisir: (e) => this.repondre(titre, e), r: 0, y: 0,
      };
    };

    // Le mur tient toujours à l'écran : les plus grandes affiches qui rentrent toutes, « Autre » compris.
    const main = b && s.large; // sur ordinateur, la main tient sur une seule rangée
    const legende = idees.some(([, d]) => d) ? 20 : 0, ecart = s.large ? 16 : 10, ratio = x.forme === "carre" ? 1 : 1.5;
    const min = main ? Math.max(6, idees.length + 1) : s.large ? 4 : 3, max = main ? min : b ? 4 : s.large ? 7 : 4;
    const mise = (c) => {
      let w = Math.min(main ? 150 : s.large ? 190 : 150, Math.floor((s.l - ecart * (c - 1)) / c));
      if (main) w = Math.min(w, Math.floor((s.h - legende - 34) / ratio));
      const rangs = Math.ceil((idees.length + 1) / c), juste = Math.floor(((s.h + ecart) / rangs - legende - ecart) / ratio);
      if (!main && juste < w && juste >= w * 0.8) w = juste; // un peu plus petites si, ainsi, toutes rentrent
      return { c, w, r: Math.max(1, Math.floor((s.h + ecart) / (w * ratio + legende + ecart))) };
    };
    // À taille proche, on préfère les rangées pleines ; une ou deux idées de trop passent derrière « Autre ».
    const tient = [];
    for (let c = min; c <= max; c++) { const y = mise(c), n = idees.length + 1, trop = n - y.c * y.r; if (trop <= (n > 8 ? 2 : 0)) tient.push({ ...y, note: y.w - (trop > 0 ? 6 * trop : 20 * (Math.ceil(n / c) * c - n)) }); }
    const m = tient.sort((p, q) => q.note - p.note)[0] ?? mise(max);
    const visibles = idees.slice(0, m.c * m.r - 1), nb = visibles.length + 1;
    const mr = b && s.large ? { c: 8, w: 118 } : { c: max, w: mise(max).w };
    // Les cartes en main : un éventail sur ordinateur, à peine de travers au téléphone.
    const pose = (i) => {
      if (!b) return { r: 0, y: 0 };
      if (s.large) { const d = i - (nb - 1) / 2; return { r: (d * 1.7).toFixed(2), y: Math.round(d * d * (26 / ((nb / 2) ** 2))) }; }
      const col = i % m.c, d = col - (m.c - 1) / 2;
      return { r: (d * 1.6).toFixed(2), y: Math.round(d * d * 2.2) };
    };

    // La recherche : dans toutes les idées du site, plus ce qu'on écrit.
    let resultats = [];
    if (s.cherche) {
      const f = simple(s.texte), dans = new Map(idees.map((y) => [y[0], y]));
      if (f) for (const t of THEMES) for (const y of t.q) if (y.forme === x.forme) for (const z of y.s) if (!dans.has(z[0])) dans.set(z[0], z);
      resultats = [...dans.values()].filter(([titre, d]) => !f || simple(`${titre} ${d}`).includes(f)).slice(0, 24);
      if (f && !resultats.some(([titre]) => simple(titre) === f)) resultats.push([s.texte.trim(), "Ajouter"]);
    }

    const options = x.g === "note" ? Array.from({ length: 10 }, (_, i) => String(i + 1)) : x.g === "choix" ? x.o : x.g === "humeurs" ? x.s.map(([y]) => y) : [];
    const secret = x.cat ? "Anonyme" : x.sec ? "Secret" : "";
    const vide = THEMES.findIndex((t) => faites(t) < t.q.length);
    const avecPlat = x.g === "mur";
    const reagit = b && s.bulle && (s.vol || !choisis.length || s.secoue || x.max === 1);
    const derniere = !this.prochaine(s.t, s.q, rep, s.passe);
    return {
      racine: this.racine, cadre: this.cadre, champ: this.champ, themeNom: theme.nom,
      piste: THEMES.map((t, i) => {
        const f = faites(t);
        return { i: TRACES[t.i], p: (f / t.q.length) * 100, etat: `${!s.fin && i === s.t ? "ici" : ""} ${f === t.q.length ? "fini" : ""}`, dit: `${t.nom}, ${f} sur ${t.q.length}`, ouvrir: () => this.ouvrirTheme(i) };
      }),
      segments: theme.q.map((y, i) => ({ etat: `${rep[y.c]?.length ? "faite" : ""} ${i === s.q ? "ici" : ""}`, dit: `${y.t}${rep[y.c]?.length ? ", faite" : ""}`, ouvrir: () => this.aller(s.t, i) })),
      compteur: `${s.q + 1} / ${theme.q.length}`,
      enFin: s.fin, enCours: !s.fin, cle: `${s.t}-${s.q}`,
      titre: x.t, sous: [secret, x.a].filter(Boolean).join(" · "), cadenas: Boolean(secret),
      dit: reagit ? s.bulle : `${x.t}${x.g === "mot" || x.g === "moment" ? "" : " ?"}`, parole: reagit ? `r${s.bulleN}` : `${s.t}-${s.q}`,
      avecSous: !reagit && Boolean(secret || x.a),
      geste: s.vol ? "attrape" : s.secoue ? "refuse" : "",
      hote: IMAGES[HOTES[s.fin ? 0 : s.t]], hoteCle: `h${s.t}`, hoteK: GRANDIR[s.fin ? 0 : s.t], bulle: s.bulle, bulleCle: `b${s.bulleN}`, bulleL: s.bulle || RELANCES[hachage(x.c) % RELANCES.length],
      vueMur: x.g === "mur" && !s.cherche, vueRecherche: s.cherche, vueNotes: x.g === "note", vueChoix: x.g === "choix", vueHumeurs: x.g === "humeurs",
      vueTexte: x.g === "mot" || x.g === "moment",
      forme: `${x.forme === "carre" ? "carre" : "portrait"} ${legende ? "" : "sans-detail"}`, cols: main ? nb : m.c, w: m.w, colsR: mr.c, wR: mr.w,
      tuiles: x.g === "mur" ? visibles.map((y, i) => ({ ...tuile(y), ...pose(i) })) : [], autreR: pose(nb - 1).r, autreY: pose(nb - 1).y, resultats: resultats.map(tuile),
      options: options.map((titre) => ({ titre, choisie: choisis.includes(titre) ? "true" : "false", choisir: () => this.repondre(titre, null) })),
      ouvrirRecherche: () => { this.arreter(); this.aCibler = true; this.setState({ cherche: true, texte: "" }); },
      fermerRecherche: () => this.setState({ cherche: false, texte: "" }),
      texte: s.texte, taper: (e) => this.setState({ texte: e.target.value }),
      ajouter: (e) => { e.preventDefault(); const v = resultats[0]?.[0]; if (v && !choisis.includes(v)) this.repondre(v, null); },
      validerTexte: (e) => { e.preventDefault(); const v = s.texte.trim(); if (!v && !s.photo) return; const suite = { ...rep, [x.c]: [v || "Photo"] }; this.setState({ rep: suite }); this.avancer(suite, s.passe); },
      sansTexte: !s.texte.trim() && !s.photo, invite: x.g === "moment" ? "Quelques mots" : "Ta réponse", avecPhoto: x.g === "moment",
      photo: s.photo, sansPhoto: !s.photo, choisirPhoto: (e) => { const f = e.target.files?.[0]; if (f) this.setState({ photo: URL.createObjectURL(f) }); },
      avecPlat, sert: `${s.cloche ? "sert" : ""} ${s.secoue ? "secoue" : ""} ${avecPlat ? "" : "sans-plat"}`,
      formePlaces: `${x.forme === "carre" ? "carre" : "portrait"} ${x.max > 1 ? "trois" : "seul"}`,
      places: avecPlat ? Array.from({ length: x.max }, (_, k) => { const titre = choisis[k] ?? ""; return { k, plein: Boolean(titre), vide: !titre, titre, taille: taille(titre), h: teinte(titre), dit: titre ? `Retirer ${titre}` : `Place ${k + 1}, vide`, retirer: () => titre && !this.pris && this.retirer(titre) }; }) : [],
      auDebut: s.t === 0 && s.q === 0,
      reculer: () => { if (s.q > 0) return this.aller(s.t, s.q - 1); if (s.t > 0) this.aller(s.t - 1, THEMES[s.t - 1].q.length - 1); },
      passerMot: derniere ? "Terminer" : choisis.length ? "Suivant" : "Passer", suiteRouge: choisis.length ? "rouge" : "", compte: s.compte > 0, compteCle: `c${s.compte}`,
      passer: () => { if (this.pris) return; this.arreter(); const passe = choisis.length ? s.passe : { ...s.passe, [x.c]: true }; this.setState({ passe }); this.avancer(rep, passe); },
      finTitre: total === 41 ? "Tout est servi" : `${total} réponses sur 41`, finSous: "Touche une case pour la changer",
      rangs: s.fin ? THEMES.map((t, i) => ({ i: TRACES[t.i], nom: t.nom, cases: t.q.map((y, j) => { const r = rep[y.c] ?? [], plein = r.length > 0; return { i: TRACES[y.i], plein, vide: !plein, texte: r[0] ?? "", taille: taille(r[0] ?? ""), h: teinte(r[0] ?? ""), dit: `${y.t}, ${t.court} : ${plein ? r.join(", ") : "sans réponse"}`, ouvrir: () => this.aller(i, j) }; }) })) : [],
      resteAFaire: vide >= 0, completer: () => { this.setState({ passe: {} }); this.ouvrirTheme(vide); },
      recommencer: () => { this.arreter(); this.setState({ ...DEPART(), t: 0, q: 0, rep: {} }); },
      vol: s.vol,
    };
  }
}
