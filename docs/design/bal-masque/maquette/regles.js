// Les règles du Bal masqué, sans navigateur ni minuterie : elles peuvent tourner telles quelles sur le serveur des salons.
// Une partie : des invités qui ont tous le même mot, un intrus qui a un mot proche sans le savoir,
// ou pas de mot du tout, et là il le sait.
// Deux tours d'indices, puis un vote : quelqu'un, ou « encore un tour ». L'intrus démasqué, les invités gagnent ; sinon, c'est lui.
"use strict";
(function () {
  const Mots = globalThis.Mots;
  const IDS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"];

  const connus = new Map();
  const simple = (t) => { let r = connus.get(t); if (r === undefined) { if (connus.size > 4000) connus.clear(); connus.set(t, (r = reduire(t))); } return r; };
  const reduire = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/^(le|la|les|l|un|une|des|du|de) /, "").replace(/s\b/g, "");
  const melanger = (t, h) => { const r = t.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

  // Un vote après deux tours ; on peut en ajouter jusqu'à quatre en tout, pour que la partie finisse.
  const TOURS = 2, MAX = 4, ENCORE = "encore", FLOU = 1.9; // FLOU : combien l'ordinateur se trompe en votant
  /** L'intrus reçoit un mot proche, parfois rien (une partie sur trois), ou toujours rien. */
  const VIDE = { proche: 0, parfois: 1 / 3, rien: 1 };
  /** ids : les joueurs ; joueur : celui qui tient l'écran ; sans : le réglage ci-dessus ; intrus et paire : pour les essais. */
  function creer({ ids, joueur, sans = "parfois", hasard = Math.random, paire, intrus }) {
    const p = Mots.PAIRES[paire ?? Math.floor(hasard() * Mots.PAIRES.length)], sens = hasard() < 0.5;
    const [ka, kb] = sens ? ["a", "b"] : ["b", "a"]; // ka : le mot des invités ; kb : celui de l'intrus
    const m = { p, ka, kb, mot: p.mots[sens ? 0 : 1], motIntrus: p.mots[sens ? 1 : 0], joueur, hasard, tour: 1, dits: [], fin: null };
    const lui = intrus || ids[Math.floor(hasard() * ids.length)];
    if (hasard() < VIDE[sans]) m.motIntrus = null;
    m.gens = ids.map((id) => (id === lui ? { id, role: "intrus", mot: m.motIntrus, cote: m.motIntrus && kb, indices: [] } : { id, role: "invite", mot: m.mot, cote: ka, indices: [] }));
    m.ordre = melanger(ids, hasard);
    ordonner(m);
    return m;
  }
  const de = (m, id) => m.gens.find((g) => g.id === id);
  /** Au deuxième tour, c'est le suivant qui ouvre : parler en premier est le plus dur. Sans mot, on n'ouvre jamais. */
  function ordonner(m) { const k = (m.tour - 1) % m.ordre.length; m.passage = [...m.ordre.slice(k), ...m.ordre.slice(0, k)]; if (!de(m, m.passage[0]).mot) m.passage.push(m.passage.shift()); }

  /** Pourquoi cet indice est refusé, ou null. */
  function refus(m, id, texte) {
    const t = simple(texte), g = de(m, id);
    if (!t) return "Écris un mot.";
    if (texte.trim().length > 20 || texte.trim().split(/\s+/).length > 3) return "Plus court : un seul mot.";
    if (g.mot && (t.includes(simple(g.mot)) || (t.length > 3 && simple(g.mot).split(" ").includes(t)))) return "Pas ton mot lui-même.";
    if (m.dits.includes(t)) return "Déjà dit.";
    return null;
  }
  function dire(m, id, texte) { m.dits.push(simple(texte)); de(m, id).indices.push(texte.trim()); }

  const sorte = (m, texte) => { const t = simple(texte); for (const k of ["deux", "a", "b"]) if (m.p[k].some((x) => simple(x) === t)) return k; return Mots.VAGUES.some((x) => simple(x) === t) ? "vague" : "?"; };

  // --- Comment pense l'ordinateur --------------------------------------------------------------------

  /** Le côté qu'il croit être celui des invités : l'intrus finit par comprendre, ou devine s'il n'a rien. */
  function croit(m, g) {
    if (!g.cote) { let n = 0; for (const o of m.gens) for (const i of o.indices) { const s = sorte(m, i); n += s === "a" ? 1 : s === "b" ? -1 : 0; } return n > 0 ? "a" : n < 0 ? "b" : null; }
    const eux = g.cote === "a" ? "b" : "a"; let a = 0, b = 0;
    for (const o of m.gens) if (o !== g) for (const i of o.indices) { const s = sorte(m, i); if (s === eux) a++; if (s === g.cote) b++; }
    return a >= 2 && a > b ? eux : g.cote;
  }
  function idee(m, id) {
    const g = de(m, id), h = m.hasard, c = croit(m, g), libre = (l) => melanger(l, h).filter((x) => !refus(m, id, x));
    if (!c || (!g.cote && h() < 0.42)) return libre(Mots.VAGUES)[0] || "Pareil"; // sans mot : vague, ou comme les autres
    const mien = libre(m.p[c]), deux = libre(m.p.deux);
    // Un intrus qui a compris se cache derrière ce que les deux mots ont en commun.
    return (h() < (c !== g.cote ? 0.7 : 0.52) ? deux[0] || mien[0] : mien[0] || deux[0]) || libre(Mots.VAGUES)[0] || "Pareil";
  }
  function soupcon(m, g, o) {
    const c = croit(m, g); let s = 0;
    for (const i of o.indices) { const q = sorte(m, i); s += q === "vague" ? 1.1 : q === "?" ? 0.5 : q === "deux" || !c ? 0.15 : q === c ? -1.1 : 2.4; }
    return s;
  }
  /** Celui qu'il soupçonne le plus ; s'il hésite entre deux, il redemande parfois un tour. */
  function vote(m, id) {
    const g = de(m, id), l = m.gens.filter((o) => o !== g).map((o) => ({ id: o.id, s: soupcon(m, g, o) + (m.hasard() + m.hasard() - 1) * FLOU })).sort((a, b) => b.s - a.s);
    return m.tour < MAX && l[0].s - l[1].s < 0.6 && m.hasard() < 0.6 ? ENCORE : l[0].id;
  }
  /** L'indice qui fait tiquer quelqu'un, pour la discussion. */
  function remarque(m) {
    let mieux = null;
    for (const g of m.gens) if (g.id !== m.joueur) for (const o of m.gens) if (o !== g) for (const i of o.indices) {
      const c = croit(m, g), q = sorte(m, i), s = (q === "vague" ? 1 : q === "deux" || q === "?" || !c ? 0 : q === c ? -1 : 2) + m.hasard() * 0.8;
      if (!mieux || s > mieux.s) mieux = { s, de: g.id, sur: o.id, mot: i };
    }
    return mieux && mieux.s > 0.9 ? mieux : null;
  }

  // --- Le vote et la fin ------------------------------------------------------------------------------

  /** votes : { qui: cible ou ENCORE }. Un masque tombe si quelqu'un est seul en tête ; sinon on rejoue un tour, tant qu'il en reste. */
  function depouiller(m, votes) {
    const n = {}; for (const q in votes) n[votes[q]] = (n[votes[q]] || 0) + 1;
    const max = Math.max(...Object.values(n)), tete = Object.keys(n).filter((k) => n[k] === max), voulu = tete.includes(ENCORE), egal = tete.length > 1 && !voulu;
    return { n, egal, encore: m.tour < MAX && (voulu || egal), cible: voulu || egal ? null : tete[0] };
  }
  /** id : celui dont le masque tombe, ou null si le dernier vote est à égalité (l'intrus s'en sort). */
  function demasquer(m, id) {
    const g = id && de(m, id), eu = !!g && g.role === "intrus"; if (g) g.tombe = true;
    m.fin = { gagne: eu ? "invites" : "intrus", qui: m.gens.filter((x) => (x.role === "intrus") !== eu).map((x) => x.id) };
    return g ? g.role : null;
  }
  function tourSuivant(m) { m.tour++; ordonner(m); }

  const R = { IDS, TOURS, MAX, ENCORE, VIDE, simple, melanger, creer, de, refus, dire, sorte, idee, vote, remarque, depouiller, demasquer, tourSuivant };
  globalThis.Regles = R;
})();
