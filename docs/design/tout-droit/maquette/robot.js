/* Tout droit · un robot qui joue à ta place, en accéléré : il règle le rythme (simuler.mjs) et sert le bouton « Voir plus loin ». */
(function (g) {
  const R = g.R; const UTILE = (b) => (b.genre === "roche" || b.genre === "dynamite" ? 0 : 1);
  function sortie(e, p, adresse) {
    p.preparer(); let vise = null, retard = 0; const dt = 1 / 30;
    while (!p.finie) {
      retard -= dt;
      if (!vise || vise.pv <= 0) { if (retard < -0.2) retard = 0.12; if (retard <= 0) { const l = []; for (let i = 0; i < p.mur ** 2; i++) { const b = p.devant(i % p.mur, Math.floor(i / p.mur)); if (b) l.push(b); } vise = l.sort((a, b) => UTILE(b) - UTILE(a) || a.z - b.z || a.y - b.y)[0]; } else vise = null; }
      p.avancer(dt, vise && vise.pv > 0 ? vise : null, Math.random() < adresse); p.evts.length = 0;
    }
  }
  function achats(e) {
    const l = []; while (R.peutForger(e)) { R.forger(e); l.push(R.PIOCHES[e.pioche].nom); }
    for (;;) { const k = R.NOEUDS.filter((n) => R.peut(e, n.id)).sort((a, b) => R.prix(e, a.id) - R.prix(e, b.id) || (a.ou ? Math.random() - 0.5 : 0))[0]; if (!k) return l; R.acheter(e, k.id); l.push(k.id); }
  }
  /** Joue jusqu'au mètre voulu, sans jamais percer la montagne. */
  g.robot = { sortie, achats, jusqua(e, m) { const p = new g.Partie(e), L = R.longueur(e); let n = 0; while (e.m < m && e.m < L && n++ < 200) { sortie(e, p, 0.3); e.sorties++; if (e.m >= L) break; achats(e); } if (e.m >= L) { e.m = L - 2; e.total -= 2; } } };
})(typeof window === "undefined" ? globalThis : window);
