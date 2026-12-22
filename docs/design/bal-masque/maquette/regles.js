// Les règles du Bal masqué, sans navigateur ni minuterie : elles peuvent tourner telles quelles sur le serveur des salons.
// Une partie : des invités qui ont tous le même mot, un intrus (deux à partir de huit) qui a un mot proche sans le savoir,
// et, à partir de cinq, quelqu'un dont le carton est blanc (lui le sait). Chaque tour : un indice chacun, une valse, un vote, un masque tombe.
"use strict";
(function () {
  const Mots = typeof module !== "undefined" ? require("./mots.js") : window.Mots;
  const IDS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"];

  const connus = new Map();
  const simple = (t) => { let r = connus.get(t); if (r === undefined) { if (connus.size > 4000) connus.clear(); connus.set(t, (r = reduire(t))); } return r; };
  const reduire = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/^(le|la|les|l|un|une|des|du|de) /, "").replace(/s\b/g, "");
  const melanger = (t, h) => { const r = t.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

  const nbIntrus = (n) => (n > 7 ? 2 : 1);
  /** ids : les joueurs ; joueur : celui qui tient l'écran ; blanc : y a-t-il un carton blanc ? */
  function creer({ ids, joueur, blanc = ids.length > 4, hasard = Math.random, paire, roles }) {
    const p = Mots.PAIRES[paire ?? Math.floor(hasard() * Mots.PAIRES.length)], sens = hasard() < 0.5;
    const [ka, kb] = sens ? ["a", "b"] : ["b", "a"]; // ka : le mot des invités ; kb : celui de l'intrus
    const tirage = melanger(ids, hasard), qui = roles || {};
    if (!roles) { const n = nbIntrus(ids.length); tirage.slice(0, n).forEach((id) => (qui[id] = "intrus")); if (blanc) qui[tirage[n]] = "blanc"; }
    const m = {
      p, ka, kb, mot: p.mots[sens ? 0 : 1], motIntrus: p.mots[sens ? 1 : 0], joueur, hasard, tour: 1, dits: [],
      gens: ids.map((id) => ({ id, role: qui[id] || "invite", vivant: true, indices: [], secrets: [] })),
      valses: [], fin: null,
    };
    for (const g of m.gens) { g.mot = g.role === "blanc" ? null : g.role === "intrus" ? m.motIntrus : m.mot; g.cote = g.role === "blanc" ? null : g.role === "intrus" ? kb : ka; }
    m.ordre = melanger(ids, hasard);
    ordonner(m);
    return m;
  }
  const de = (m, id) => m.gens.find((g) => g.id === id);
  const vivants = (m) => m.gens.filter((g) => g.vivant);
  /** Celui qui n'a pas de mot ne parle jamais en premier : ce serait injuste. */
  function ordonner(m) {
    let o = m.ordre.filter((id) => de(m, id).vivant);
    o = [...o.slice((m.tour - 1) % o.length), ...o.slice(0, (m.tour - 1) % o.length)];
    while (de(m, o[0]).role === "blanc") o.push(o.shift());
    m.passage = o;
  }

  /** Pourquoi cet indice est refusé, ou null. */
  function refus(m, id, texte, secret) {
    const t = simple(texte), g = de(m, id);
    if (!t) return "Écris un mot.";
    if (texte.trim().length > 20 || texte.trim().split(/\s+/).length > 3) return "Plus court : un seul mot.";
    if (g.mot && (t.includes(simple(g.mot)) || (t.length > 3 && simple(g.mot).split(" ").includes(t)))) return "Pas ton mot lui-même.";
    if (!secret && m.dits.includes(t)) return "Déjà dit.";
    return null;
  }
  function dire(m, id, texte) { m.dits.push(simple(texte)); de(m, id).indices.push(texte.trim()); }
  function chuchoter(m, qui, a, texte) { de(m, a).secrets.push({ de: qui, mot: texte.trim() }); }

  const sorte = (m, texte) => { const t = simple(texte); for (const k of ["deux", "a", "b"]) if (m.p[k].some((x) => simple(x) === t)) return k; return Mots.VAGUES.some((x) => simple(x) === t) ? "vague" : "?"; };

  // --- Comment pense l'ordinateur --------------------------------------------------------------------

  /** Le côté qu'il croit être celui des invités : l'intrus finit par comprendre, le carton blanc devine. */
  function croit(m, g) {
    let a = 0, b = 0;
    for (const o of m.gens) if (o !== g) for (const i of o.indices) { const s = sorte(m, i); if (s === "a") a++; if (s === "b") b++; }
    if (g.cote) { const autre = g.cote === "a" ? "b" : "a", eux = autre === "a" ? a : b, nous = autre === "a" ? b : a; return eux >= 2 && eux > nous ? autre : g.cote; }
    return a + b === 0 ? null : a >= b ? "a" : "b";
  }
  function idee(m, id, secret) {
    const g = de(m, id), h = m.hasard, c = croit(m, g), libre = (l) => melanger(l, h).filter((x) => !refus(m, id, x, secret) && !m.dits.includes(simple(x)));
    if (!c) return libre(Mots.VAGUES)[0] || "Pareil";
    const mien = libre(m.p[c]), deux = libre(m.p.deux), vague = libre(Mots.VAGUES);
    // Sans mot, on imite ce qu'on a entendu, ou on reste vague. Un intrus qui a compris se cache.
    if (!g.cote) return (h() < 0.42 ? vague[0] : h() < 0.6 ? deux[0] : mien[0]) || vague[0] || "Pareil";
    const cache = c !== g.cote;
    return (h() < (cache ? 0.7 : 0.52) ? deux[0] || mien[0] : mien[0] || deux[0]) || vague[0] || "Pareil";
  }
  function soupcon(m, g, o) {
    const c = croit(m, g); let s = 0;
    const peser = (texte, k) => { const q = sorte(m, texte); s += k * (q === "vague" ? 1.1 : q === "?" ? 0.5 : q === "deux" || !c ? 0.15 : q === c ? -1.1 : 2.4); };
    for (const i of o.indices) peser(i, 1);
    for (const x of g.secrets) if (x.de === o.id) peser(x.mot, 1.2);
    return s;
  }
  function vote(m, id) {
    const g = de(m, id); let qui = null, max = -1e9;
    for (const o of vivants(m)) if (o !== g) { const s = soupcon(m, g, o) + (m.hasard() + m.hasard() - 1) * 2.4; if (s > max) { max = s; qui = o.id; } }
    return qui;
  }
  /** L'indice qui fait tiquer quelqu'un, pour la discussion. */
  function remarque(m) {
    let mieux = null;
    for (const g of vivants(m)) if (g.id !== m.joueur) for (const o of vivants(m)) if (o !== g) for (const i of o.indices) {
      const c = croit(m, g), q = sorte(m, i), s = (q === "vague" ? 1 : q === "deux" || q === "?" || !c ? 0 : q === c ? -1 : 2) + m.hasard() * 0.8;
      if (!mieux || s > mieux.s) mieux = { s, de: g.id, sur: o.id, mot: i };
    }
    return mieux && mieux.s > 0.9 ? mieux : null;
  }

  // --- La valse ----------------------------------------------------------------------------------------

  /** Des couples au hasard, jamais deux fois le même si possible ; à nombre impair, un trio qui se passe le mot en rond. */
  function valse(m) {
    const v = vivants(m).map((g) => g.id), cle = (a, b) => [a, b].sort().join("-");
    let mieux = null;
    for (let k = 0; k < 30; k++) {
      const o = melanger(v, m.hasard), t = [];
      while (o.length > 3 || o.length === 2) t.push(o.splice(0, 2));
      if (o.length) t.push(o.splice(0, 3));
      const deja = t.reduce((n, c) => n + (c.length === 2 && m.valses.includes(cle(c[0], c[1])) ? 1 : 0), 0);
      if (!mieux || deja < mieux.deja) mieux = { t, deja };
    }
    for (const c of mieux.t) if (c.length === 2) m.valses.push(cle(c[0], c[1]));
    return mieux.t;
  }
  /** À qui on chuchote dans son groupe : son cavalier, ou le suivant du trio. */
  const oreille = (groupe, id) => groupe[(groupe.indexOf(id) + 1) % groupe.length];

  // --- Le vote et la fin ------------------------------------------------------------------------------

  /** votes : { qui: cible }. À égalité, le projecteur choisit parmi les ex æquo. */
  function depouiller(m, votes) {
    const n = {}; for (const q in votes) n[votes[q]] = (n[votes[q]] || 0) + 1;
    const max = Math.max(...Object.values(n)), tete = Object.keys(n).filter((k) => n[k] === max);
    return { n, tete, cible: tete[Math.floor(m.hasard() * tete.length)] };
  }
  function demasquer(m, id) { const g = de(m, id); g.vivant = false; g.tombe = m.tour; return g.role; }
  /** Démasqué, l'intrus (ou le carton blanc) a une dernière chance : trouver le mot des invités. */
  function deviner(m, id, texte) {
    const t = simple(texte), v = simple(m.mot), ok = t === v || (v.includes(" ") && t.length > 4 && v.includes(t)) || (v.length > 4 && ecart(t, v) <= 1);
    if (ok) m.fin = { gagne: "vol", qui: [id] };
    return ok;
  }
  function devineIA(m, id) {
    const g = de(m, id), c = croit(m, g), nets = m.gens.reduce((n, o) => n + o.indices.filter((i) => sorte(m, i) === m.ka).length, 0);
    const chance = c === m.ka ? Math.min(0.26, 0.05 + nets * 0.022) : 0.03;
    if (m.hasard() < chance) return m.mot;
    const autres = melanger(Mots.PAIRES, m.hasard).find((q) => q !== m.p); return g.mot || autres.mots[0];
  }
  function issue(m) {
    if (m.fin) return m.fin;
    const v = vivants(m), louches = v.filter((g) => g.role !== "invite");
    if (!louches.length) m.fin = { gagne: "invites", qui: m.gens.filter((g) => g.role === "invite").map((g) => g.id) };
    else if (louches.length >= v.length - louches.length) m.fin = { gagne: "intrus", qui: louches.map((g) => g.id) };
    return m.fin;
  }
  function tourSuivant(m) { m.tour++; ordonner(m); }

  function ecart(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 9;
    let l = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, l[j] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); l = n; }
    return l[b.length];
  }

  const R = { IDS, nbIntrus, simple, melanger, creer, de, vivants, refus, dire, chuchoter, sorte, idee, vote, remarque, valse, oreille, depouiller, demasquer, deviner, devineIA, issue, tourSuivant };
  if (typeof module !== "undefined") module.exports = R; else window.Regles = R;
})();
