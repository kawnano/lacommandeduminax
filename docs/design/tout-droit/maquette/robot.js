/* Tout droit · un robot qui joue à ta place, en accéléré : il règle le rythme (simuler.mjs) et sert le bouton « Voir plus loin ». */
(function (g) {
  const R = g.R;
  function sortie(e, p, adresse) {
    p.preparer(); let vise = null, retard = 0; const dt = 1 / 30;
    while (!p.finie) {
      retard -= dt;
      if (!vise || vise.pv <= 0) { if (retard < -0.2) retard = 0.12; if (retard <= 0) { const l = []; for (let i = 0; i < p.mur ** 2; i++) { const b = p.devant(i % p.mur, Math.floor(i / p.mur)); if (b) l.push(b); } vise = l.sort((a, b) => (b.genre === "minerai") - (a.genre === "minerai") || a.z - b.z || a.y - b.y)[0]; } else vise = null; }
      p.avancer(dt, vise && vise.pv > 0 ? vise : null, Math.random() < adresse); p.evts.length = 0;
    }
  }
  function achats(e) {
    const l = []; while (R.peutForger(e)) { R.forger(e); l.push(R.PIOCHES[e.pioche].nom); }
    for (;;) { const k = R.NOEUDS.filter((n) => R.peut(e, n.id)).sort((a, b) => R.prix(e, a.id) - R.prix(e, b.id))[0]; if (!k) return l; R.acheter(e, k.id); l.push(k.id); }
  }
  /** Joue jusqu'au mètre voulu, sans jamais percer la montagne. */
  g.robot = { sortie, achats, jusqua(e, m) { const p = new g.Partie(e); let n = 0; while (e.m < m && e.m < R.LONGUEUR && n++ < 200) { sortie(e, p, 0.3); e.sorties++; if (e.m >= R.LONGUEUR) break; achats(e); } if (e.m >= R.LONGUEUR) e.m = R.LONGUEUR - 2; } };
})(typeof window === "undefined" ? globalThis : window);
