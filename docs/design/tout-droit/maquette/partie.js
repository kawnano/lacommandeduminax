/* Tout droit · une sortie : le mur, les coups, les éboulis, la dynamite, les marmottes, la lampe.
   Ne dessine rien : range ce qui se passe dans `evts`, que la page lit pour l'image et le son. */
(function (g) {
  const R = g.R, RANGS = 5;
  class Partie {
    constructor(etat, hasard) {
      this.e = etat; this.h = hasard || Math.random; this.evts = []; this.rangs = new Map();
      this.marmottes = []; this.preparer();
    }
    /** Avant chaque sortie : les réglages du moment ; le mur est refait s'il a grandi. */
    preparer() {
      const s = (this.s = R.stats(this.e));
      if (this.mur !== s.mur) { this.mur = s.mur; this.rangs.clear(); }
      this.reste = s.lampe; this.lampeMax = s.lampe; this.partie = false; this.finie = false; this.attente = 0; this.suite = 0; this.elan = 0;
      this.gains = { cailloux: 0, gemmes: [0, 0, 0, 0, 0, 0], casses: 0, m0: this.e.m }; this.file = []; this.faible = null;
      while (this.marmottes.length < s.marmottes) this.marmottes.push({ i: this.marmottes.length, att: 0.4 + this.marmottes.length * 0.3, cible: null });
      this.garnir();
    }
    couche(m) { return Math.min(R.COUCHES.length - 1, Math.floor(m / R.PAR_COUCHE)); }
    garnir() {
      for (const z of [...this.rangs.keys()]) if (z < this.e.m) this.rangs.delete(z);
      for (let z = this.e.m; z < this.e.m + RANGS; z++) if (!this.rangs.has(z) && z < R.LONGUEUR) this.rangs.set(z, this.rang(z));
    }
    rang(z) {
      const s = this.s, n = this.mur, l = [], c = this.couche(z), pv = R.pv(z, this.e.tour);
      for (let i = 0; i < n * n; i++) {
        const h = this.h(); let genre = "roche", minerai = -1, k = 1, gem = 0;
        if (h < s.filon) { genre = "minerai"; minerai = this.veine(c); k = R.PV_MINERAI; gem = s.gemmes; }
        else if (h < s.filon + s.dynamite) { genre = "dynamite"; k = 0.35; }
        l.push({ x: i % n, y: Math.floor(i / n), z, c, genre, minerai, gem, gemMax: gem, pv: pv * k, max: pv * k, graine: this.h(), coup: 0 });
      }
      // Le tout premier mur montre un filon, à hauteur des yeux.
      if (z === 1 && !this.e.tour && n === 3) Object.assign(l[4], { genre: "minerai", minerai: 0, gem: s.gemmes, gemMax: s.gemmes, pv: pv * R.PV_MINERAI, max: pv * R.PV_MINERAI });
      return l;
    }
    /** Le minerai de la couche ; plus souvent, celui qu'il manque à la prochaine pioche s'il vient de plus haut. */
    veine(c) { const p = R.suivante(this.e); return p && p.prix[0] < c && this.h() < 0.62 ? p.prix[0] : c; }
    bloc(x, y, z) { const r = this.rangs.get(z); return r && x >= 0 && y >= 0 && x < this.mur && y < this.mur ? r[y * this.mur + x] : null; }
    /** Le premier bloc debout dans une colonne du mur. */
    devant(x, y, zMin) { for (let z = zMin ?? this.e.m; z < this.e.m + RANGS; z++) { const b = this.bloc(x, y, z); if (b) return b; } return null; }

    /** Un pas de temps. `vise` : le bloc sous le doigt, ou rien. `eclat` : le doigt est sur le point faible. */
    avancer(dt, vise, eclat) {
      if (this.finie) return;
      if (vise && !this.partie) { this.partie = true; this.evts.push({ t: "depart" }); }
      if (!this.partie) return;
      this.reste -= dt;
      for (const f of this.file) f.dans -= dt;
      const pretes = this.file.filter((f) => f.dans <= 0); this.file = this.file.filter((f) => f.dans > 0);
      for (const f of pretes) f.fait();
      if (this.reste <= 0) return this.finir();
      this.attente -= dt;
      if (vise) {
        if (this.attente <= 0) this.frapper(vise, eclat);
      } else { this.attente = Math.max(this.attente, 0); this.elan = Math.max(0, this.elan - dt * 2); this.suite = Math.max(0, this.suite - dt * 6); }
      for (const m of this.marmottes) this.marmotter(m, dt);
    }
    frapper(b, eclat) {
      const s = this.s; this.elan = Math.min(1, this.elan + 0.05);
      const periode = s.periode / (1 + s.elan * this.elan); this.attente = Math.max(this.attente + periode, 0.02);
      const crit = s.critique > 1 && eclat; const force = s.force * (crit ? s.critique : 1);
      if (crit) this.suite = Math.min(24, this.suite + 1);
      this.evts.push({ t: "frappe", b, crit, periode, suite: this.suite });
      for (const [dx, dy, dz] of s.zone) {
        if (b.x + dx < 0 || b.x + dx >= this.mur) continue;
        const v = dx || dy || dz ? this.bloc(b.x + dx, b.y + dy, b.z + dz) : b;
        if (v) this.blesser(v, v === b ? force : force * 0.7, v === b ? "pioche" : "zone");
      }
      if (s.critique > 1) this.faible = { b: b.pv > 0 ? b : null, a: this.h() * 6.28, r: 0.16 + this.h() * 0.13 };
    }
    blesser(b, d, par) {
      if (b.pv <= 0) return; b.pv -= d; b.coup++;
      if (b.genre === "minerai") {
        const reste = Math.max(0, Math.ceil((b.pv / b.max) * b.gemMax)); const n = b.gem - (b.pv <= 0 ? 0 : reste);
        if (n > 0) { b.gem -= n; this.gemme(b, n); }
      }
      if (b.pv > 0) this.evts.push({ t: "touche", b, par }); else this.casser(b, par);
    }
    gemme(b, n) {
      const e = this.e; e.gemmes[b.minerai] += n; this.gains.gemmes[b.minerai] += n; e.vus = Math.max(e.vus, b.minerai + 1);
      const v = R.valeur(b.z, e.tour) * this.s.sac * 2 * n; e.cailloux += v; this.gains.cailloux += v;
      if (this.s.secours) this.reste = Math.min(this.lampeMax, this.reste + this.s.secours * n);
      this.evts.push({ t: "gemme", b, n });
    }
    casser(b, par) {
      const e = this.e, r = this.rangs.get(b.z); if (!r) return; r[b.y * this.mur + b.x] = null;
      const v = R.valeur(b.z, e.tour) * this.s.sac; e.cailloux += v; this.gains.cailloux += v; this.gains.casses++; e.casses++;
      this.evts.push({ t: "casse", b, v, par });
      if (b.genre === "dynamite") this.exploser(b);
      else if (this.s.eboulis) this.file.push({ dans: 0.07, fait: () => { for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) { const w = this.bloc(b.x + dx, b.y + dy, b.z + dz); if (w) this.blesser(w, b.max * this.s.eboulis, "eboulis"); } } });
      this.progresser();
    }
    exploser(b) {
      this.evts.push({ t: "boum", b });
      this.file.push({ dans: 0.05, fait: () => {
        const d = this.s.force * this.s.souffle;
        for (let z = b.z - 1; z <= b.z + 1; z++) for (let y = b.y - 1; y <= b.y + 1; y++) for (let x = b.x - 1; x <= b.x + 1; x++) { const w = this.bloc(x, y, z); if (w) this.blesser(w, d, "souffle"); }
      } });
    }
    progresser() {
      const e = this.e; let r;
      while ((r = this.rangs.get(e.m)) && r.every((b) => !b)) {
        const c = this.couche(e.m); e.m++; this.evts.push({ t: "avance", m: e.m });
        if (e.m >= R.LONGUEUR) { this.finie = true; this.evts.push({ t: "sortie" }); return; }
        if (this.couche(e.m) !== c) this.evts.push({ t: "couche", c: this.couche(e.m) });
        this.garnir();
      }
    }
    marmotter(m, dt) {
      m.att -= dt; if (m.att > 0) return;
      if (!m.cible || m.cible.pv <= 0 || m.cible.z < this.e.m) {
        // Chacune prend le bloc du premier rang le plus entamé, loin des autres.
        const pris = this.marmottes.filter((o) => o !== m).map((o) => o.cible); const l = (this.rangs.get(this.e.m) || []).filter((b) => b && !pris.includes(b));
        if (!l.length) { m.att = 0.2; return; }
        m.cible = l[Math.floor(this.h() * l.length)]; m.att = 0.35; this.evts.push({ t: "marmotte-va", m }); return;
      }
      m.att = 0.55; this.evts.push({ t: "marmotte", m, b: m.cible }); this.blesser(m.cible, this.s.force * 0.6 * this.s.dents, "marmotte");
    }
    finir() {
      if (this.s.eclat && !this.eclatee) {
        this.eclatee = true; this.reste = 0.0001; const d = this.s.force * this.s.eclat; this.evts.push({ t: "eclat" });
        const l = []; for (const z of [this.e.m, this.e.m + 1]) for (const b of this.rangs.get(z) || []) if (b) l.push(b);
        for (const b of l) this.blesser(b, d, "souffle");
        if (this.finie) return;
      }
      this.eclatee = false; this.reste = 0; this.finie = true; this.file = []; this.e.soif = (this.e.soif || 0) + 1; this.evts.push({ t: "fin" });
    }
  }
  g.Partie = Partie;
})(typeof window === "undefined" ? globalThis : window);
