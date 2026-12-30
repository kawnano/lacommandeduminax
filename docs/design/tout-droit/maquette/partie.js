/* Tout droit · une sortie : le mur, les coups, les éboulis, la dynamite, les marmottes, la lampe.
   Ne dessine rien : range ce qui se passe dans `evts`, que la page lit pour l'image et le son. */
(function (g) {
  const R = g.R, RANGS = 6;
  class Partie {
    constructor(etat, hasard) {
      this.e = etat; this.h = hasard || Math.random; this.evts = []; this.rangs = new Map();
      this.marmottes = []; this.preparer();
    }
    /** Avant chaque sortie : les réglages du moment ; le mur est refait s'il a grandi. */
    preparer() {
      const s = (this.s = R.stats(this.e));
      if (this.mur !== s.mur) { this.mur = s.mur; this.rangs.clear(); }
      this.reste = s.lampe; this.rendu = 0; this.coups = 0; this.comete = 0; this.cometeDans = s.comete ? s.lampe * (0.25 + this.h() * 0.3) : -1; this.coulee = s.coulee; this.feux = new Set(); this.allume = false; this.lampeMax = s.lampe; this.partie = false; this.finie = false; this.attente = 0; this.suite = 0; this.elan = 0;
      this.gains = { cailloux: 0, gemmes: [], casses: 0, fleurs: 0, m0: this.e.m }; this.file = []; this.faible = null;
      this.marmottes.length = Math.min(this.marmottes.length, s.marmottes); while (this.marmottes.length < s.marmottes) this.marmottes.push({ i: this.marmottes.length, att: 0.4 + this.marmottes.length * 0.3, cible: null });
      this.garnir();
    }
    get fin() { return R.fin(this.e); }
    /** Le palier d'un rang (donc sa gemme), l'image de sa roche, sa couleur. */
    couche(m) { return R.couche(this.e, m); }
    matiere(m) { return R.roche(this.couche(m)).matiere; }
    teinte(m) { return R.roche(this.couche(m)).teinte; }
    garnir() {
      for (const z of [...this.rangs.keys()]) if (z < this.e.m) this.rangs.delete(z);
      for (let z = this.e.m; z < this.e.m + RANGS; z++) if (!this.rangs.has(z) && z < this.fin) this.rangs.set(z, this.rang(z));
      this.cacher();
    }
    /** La porte cachée : au milieu du mur, trois rangs devant, dès qu'une carte reste à trouver par ici. Plus tard, elle garde un bouquet. */
    cacher() {
      const e = this.e; let z = -1, a = R.cachee(e, e.m + 3); if (a) z = Math.max(R.metre(e, a.q), e.m + (this.partie ? 3 : 1)); else if ((e.m + 3) % 24 === 9 && e.m > 60) z = e.m + 3; if (z < 0 || z >= this.fin) return;
      for (const [, r] of this.rangs) if (r.some((b) => b && b.genre === "porte")) return; const l = this.rangs.get(z); if (!l) return; const n = this.mur, b = l[Math.floor(n / 2) * n + Math.floor(n / 2)]; if (!b || b.pv < b.max) return;
      const pv = R.pv(e, z) * 2.2; Object.assign(b, { genre: "porte", arbre: a ? a.id : null, minerai: -1, gem: 0, gemMax: 0, pv, max: pv });
    }
    rang(z) {
      const s = this.s, n = this.mur, l = [], c = this.couche(z), mat = this.matiere(z), pv = R.pv(this.e, z); const coeur = z > 2 && this.h() < s.coeur, fleur = this.e.arbres.length > 1 && z % R.FLEUR_TOUS === 2 ? Math.floor(this.h() * n * n) : -1;
      for (let i = 0; i < n * n; i++) {
        const h = this.h(); let genre = "roche", minerai = -1, k = 1, gem = 0;
        if (i === fleur) { genre = "fleur"; k = 1.2; }
        else if (s.creuse && !coeur && z > this.e.m && h > 1 - s.creuse) { l.push(null); continue; }
        else if (coeur || h < s.filon) { genre = "minerai"; minerai = this.veine(c); k = R.PV_MINERAI; gem = s.gemmes; }
        else if (h < s.filon + s.dynamite) { genre = "dynamite"; k = 0.35; }
        l.push({ x: i % n, y: Math.floor(i / n), z, c: mat, feu: 0, genre, minerai, gem, gemMax: gem, pv: pv * k, max: pv * k, graine: this.h(), coup: 0 });
      }
      // Le tout premier mur montre un filon, à hauteur des yeux.
      if (z === 1 && !this.e.tour && !this.e.k && n === 3) Object.assign(l[4], { genre: "minerai", minerai: 0, gem: s.gemmes, gemMax: s.gemmes, pv: pv * R.PV_MINERAI, max: pv * R.PV_MINERAI });
      return l;
    }
    /** Le minerai de la couche ; plus souvent, celui qu'il manque à la prochaine pioche s'il vient de plus haut. */
    veine(c) { const p = R.suivante(this.e); return p.prix[0] < c && this.h() < 0.62 ? p.prix[0] : c; }
    bloc(x, y, z) { const r = this.rangs.get(z); return r && x >= 0 && y >= 0 && x < this.mur && y < this.mur ? r[y * this.mur + x] : null; }
    /** Le premier bloc debout dans une colonne du mur. */
    devant(x, y, zMin) { for (let z = zMin ?? this.e.m; z < this.e.m + RANGS; z++) { const b = this.bloc(x, y, z); if (b) return b; } return null; }

    /* Tout ce qui fend « en pourcentage » (éboulis, chant, feu) est aussi borné par ta force : rien ne perce une montagne trop dure tout seul. */
    /** Un pas de temps. `vise` : le bloc sous le doigt, ou rien. `eclat` : le doigt est sur le point faible. */
    avancer(dt, vise, eclat) {
      if (this.finie) return;
      if (vise && !this.partie) { this.partie = true; this.evts.push({ t: "depart" }); }
      if (!this.partie) return;
      this.reste -= dt;
      for (const f of this.file) f.dans -= dt;
      const pretes = this.file.filter((f) => f.dans <= 0); this.file = this.file.filter((f) => f.dans > 0);
      for (const f of pretes) f.fait();
      if (!this.allume) this.allumer();
      if (this.reste <= 0) return this.finir();
      if (this.comete > 0) this.comete -= dt; else if (this.cometeDans > 0 && (this.cometeDans -= dt) <= 0) { this.comete = this.s.comete; this.evts.push({ t: "comete" }); }
      if (this.s.coulee && (this.coulee -= dt) <= 0) { this.coulee = this.s.coulee; const l = (this.rangs.get(this.e.m) || []).filter((b) => b); const bas = Math.min(...l.map((b) => b.y)); for (const b of l) if (b.y === bas) this.bruler(b); if (l.length) this.evts.push({ t: "coulee" }); }
      this.bruleA = (this.bruleA || 0) + dt; if (this.bruleA > 0.25) { for (const b of [...this.feux]) { b.feu -= this.bruleA; if (b.pv <= 0 || b.feu <= 0 || b.z < this.e.m) { this.feux.delete(b); b.feu = 0; } else this.blesser(b, Math.min(b.max * this.s.feu, this.s.force * 5) * this.bruleA, "feu"); } this.bruleA = 0; if (this.finie) return; }
      this.attente -= dt;
      if (vise) {
        if (this.attente <= 0) this.frapper(vise, eclat);
      } else { this.attente = Math.max(this.attente, 0); this.elan = Math.max(0, this.elan - dt * 2); this.suite = Math.max(0, this.suite - dt * 6); }
      for (const m of this.marmottes) this.marmotter(m, dt);
      if (this.s.foreuse) this.forer(dt);
    }
    /** Au premier coup : les caisses déjà posées, le mur entamé par les marmottes. */
    allumer() {
      this.allume = true; const l = (this.rangs.get(this.e.m) || []).filter((b) => b), s = this.s;
      for (let i = 0; i < s.allumette; i++) { const q = l.filter((b) => b.genre === "roche"); if (!q.length) break; const b = q[Math.floor(this.h() * q.length)]; b.genre = "dynamite"; b.max *= 0.35; b.pv = Math.min(b.pv, b.max); this.evts.push({ t: "touche", b, par: "zone" }); }
      if (s.tot) for (const b of l) if (b.genre !== "porte") this.blesser(b, Math.min(b.pv * 0.95, b.max * s.tot, s.force * 25), "marmotte");
    }
    bruler(b) { if (b.pv > 0 && b.genre !== "porte") { if (!b.feu) this.evts.push({ t: "feu", b }); b.feu = 3; this.feux.add(b); } }
    rendre(t) { const v = Math.min(t, this.lampeMax - this.rendu); if (v > 0) { this.rendu += v; this.reste = Math.min(this.lampeMax, this.reste + v); } }
    frapper(b, eclat) {
      const s = this.s; this.elan = Math.min(1, this.elan + 0.05);
      const periode = s.periode / (1 + s.elan * this.elan); this.attente = Math.max(this.attente + periode, 0.02);
      const crit = s.critique > 1 && eclat; const force = s.force * (crit ? s.critique : 1);
      if (crit) this.suite = Math.min(24, this.suite + 1);
      this.evts.push({ t: "frappe", b, crit, periode, suite: this.suite });
      const zone = this.comete > 0 ? this.tout() : s.zone; if (this.comete > 0) b = this.bloc(Math.floor(this.mur / 2), Math.floor(this.mur / 2), this.e.m) || b;
      if (s.braise) this.bruler(b);
      const fois = this.h() < s.echo ? 2 : 1; if (fois > 1) this.evts.push({ t: "echo", b });
      if (s.fusee && ++this.coups >= s.fusee) { this.coups = 0; this.fuser(b); }
      for (let k = 0; k < fois; k++) for (const [dx, dy, dz] of zone) {
        if (b.x + dx < 0 || b.x + dx >= this.mur) continue;
        const v = dx || dy || dz ? this.bloc(b.x + dx, b.y + dy, b.z + dz) : b;
        if (v) this.blesser(v, v === b ? force : force * 0.7, v === b ? "pioche" : "zone");
      }
      if (s.critique > 1) this.faible = { b: b.pv > 0 ? b : null, a: this.h() * 6.28, r: 0.16 + this.h() * 0.13 };
    }
    /** Le mur entier, sur deux rangs, autour de son bloc du milieu. */
    tout() { const n = this.mur, l = [[0, 0, 0]], c = Math.floor(n / 2); for (let z = 0; z < 2; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (x !== c || y !== c || z) l.push([x - c, y - c, z]); return l; }
    /** La fusée creuse trois rangs droit devant. */
    fuser(b) { this.evts.push({ t: "fusee", b }); const d = this.s.force * this.s.souffle; for (let z = 0; z < 3; z++) this.file.push({ dans: 0.12 + z * 0.09, fait: () => { this.evts.push({ t: "boum", b: { ...b, z: b.z + z }, petit: 1 }); for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = this.bloc(b.x + x, b.y + y, b.z + z); if (w) this.blesser(w, d, "souffle"); } } }); }
    blesser(b, d, par) {
      if (b.pv <= 0) return; b.pv -= d; b.coup++;
      if (b.genre === "minerai") {
        const reste = Math.max(0, Math.ceil((b.pv / b.max) * b.gemMax)); const n = b.gem - (b.pv <= 0 ? 0 : reste);
        if (n > 0) { b.gem -= n; this.gemme(b, n); }
      }
      if (b.pv > 0) this.evts.push({ t: "touche", b, par }); else this.casser(b, par);
    }
    gemme(b, n) {
      const e = this.e; if (this.s.pur && this.h() < this.s.pur) n *= 2; e.gemmes[b.minerai] = (e.gemmes[b.minerai] || 0) + n; this.gains.gemmes[b.minerai] = (this.gains.gemmes[b.minerai] || 0) + n; e.vus = Math.max(e.vus, b.minerai + 1);
      const v = R.valeur(e, b.z) * this.s.sac * this.s.chant * 2 * n; e.cailloux += v; this.gains.cailloux += v;
      if (this.s.secours) this.rendre(this.s.secours * n);
      this.evts.push({ t: "gemme", b, n });
    }
    casser(b, par) {
      const e = this.e, r = this.rangs.get(b.z); if (!r) return; r[b.y * this.mur + b.x] = null;
      const v = R.valeur(e, b.z) * this.s.sac * (par === "marmotte" ? this.s.joues : par === "foreuse" ? this.s.benne : 1) * (b.feu > 0 ? this.s.fonte : 1); e.cailloux += v; this.gains.cailloux += v; this.gains.casses++; e.casses++; if (b.feu > 0) { this.feux.delete(b); if (this.s.contagion) for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) { const w = this.bloc(b.x + dx, b.y + dy, b.z + dz); if (w && !w.feu && this.h() < this.s.contagion) this.bruler(w); } }
      this.evts.push({ t: "casse", b, v, par });
      if (b.genre === "fleur") this.cueillir(b, R.fleur(e));
      else if (b.genre === "porte") { if (b.arbre) { R.decouvrir(e, b.arbre); this.evts.push({ t: "porte", b, arbre: b.arbre }); } else this.cueillir(b, R.fleur(e) * 3); }
      else if (b.genre === "minerai") { if (this.s.choeur) this.rendre(this.s.choeur); if (this.s.resonance) { this.evts.push({ t: "resonance", b }); this.file.push({ dans: 0.09, fait: () => { for (const w of [...(this.rangs.get(this.e.m) || [])]) if (w && w !== b) this.blesser(w, Math.min(w.max * this.s.resonance, this.s.force * 8), "chant"); } }); } }
      if (b.genre === "dynamite" || (par === "souffle" && this.s.grappe && this.h() < this.s.grappe)) this.exploser(b);
      else if (this.s.eboulis) this.file.push({ dans: 0.07, fait: () => { for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]]) { const w = this.bloc(b.x + dx, b.y + dy, b.z + dz); if (w) this.blesser(w, Math.min(b.max * this.s.eboulis, this.s.force * 6), "eboulis"); } } });
      this.progresser();
    }
    cueillir(b, n) { const e = this.e; e.fleurs += n; e.cueillies += n; this.gains.fleurs += n; this.evts.push({ t: "fleur", b, n }); }
    exploser(b) {
      if (this.s.air) this.rendre(this.s.air); this.evts.push({ t: "boum", b });
      this.file.push({ dans: 0.05, fait: () => {
        const d = this.s.force * this.s.souffle;
        for (let z = b.z - 1; z <= b.z + 1; z++) for (let y = b.y - 1; y <= b.y + 1; y++) for (let x = b.x - 1; x <= b.x + 1; x++) { const w = this.bloc(x, y, z); if (w) this.blesser(w, d, "souffle"); }
      } });
    }
    progresser() {
      const e = this.e; let r;
      while ((r = this.rangs.get(e.m)) && r.every((b) => !b)) {
        const c = this.couche(e.m); e.m++; e.total++; this.evts.push({ t: "avance", m: e.m });
        if (e.m >= this.fin) { this.finie = true; this.evts.push({ t: "sortie" }); return; }
        if (this.couche(e.m) !== c) e.tetu = 0; if (this.couche(e.m) !== c) this.evts.push({ t: "couche", c: this.couche(e.m), mat: this.matiere(e.m) });
        this.garnir();
      }
    }
    /** La foreuse reste sur un bloc jusqu'à ce qu'il cède, puis passe au voisin. */
    forer(dt) {
      const f = (this.foret ||= { att: 0.4, cible: null, perce: 0 }), s = this.s; f.att -= dt; if (s.perce) f.perce += dt; if (f.att > 0) return;
      if (!f.cible || f.cible.pv <= 0 || f.cible.z < this.e.m) { const l = (this.rangs.get(this.e.m) || []).filter((b) => b); if (!l.length) { f.att = 0.15; return; } const x = f.cible ? f.cible.x : this.mur - 1, y = f.cible ? f.cible.y : 0; f.cible = l.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; f.att = 0.3 / s.moteur; return; }
      f.att = 0.16 / s.moteur; const b = f.cible, d = s.force * s.foreuse * 0.45; this.evts.push({ t: "fore", b });
      const l = s.tete === 9 ? R.pioche(4).zone : s.tete === 5 ? R.pioche(3).zone : [[0, 0, 0]]; const fond = s.perce && f.perce >= s.perce ? 3 : 1; if (fond > 1) { f.perce = 0; this.evts.push({ t: "perce", b }); }
      for (let z = 0; z < fond; z++) for (const [x, y] of l) { const w = this.bloc(b.x + x, b.y + y, b.z + z); if (w) this.blesser(w, d * (fond > 1 ? 14 : 1), "foreuse"); }
    }
    marmotter(m, dt) {
      m.att -= dt; if (m.att > 0) return;
      if (!m.cible || m.cible.pv <= 0 || m.cible.z < this.e.m) {
        // Chacune prend le bloc du premier rang le plus entamé, loin des autres.
        const pris = this.marmottes.filter((o) => o !== m).map((o) => o.cible); const l = (this.rangs.get(this.e.m) || []).filter((b) => b && !pris.includes(b));
        if (!l.length) { m.att = 0.2; return; }
        const g = this.s.nez ? l.filter((b) => b.genre === "minerai" || b.genre === "fleur") : []; const q = g.length ? g : l; m.cible = q[Math.floor(this.h() * q.length)]; m.att = 0.35 / this.s.pattes; this.evts.push({ t: "marmotte-va", m }); return;
      }
      m.att = 0.55 / this.s.pattes; this.evts.push({ t: "marmotte", m, b: m.cible }); this.blesser(m.cible, this.s.force * 0.6 * this.s.dents, "marmotte");
    }
    finir() {
      if (this.s.eclat && !this.eclatee) {
        this.eclatee = true; this.reste = 0.0001; const d = this.s.force * this.s.eclat; this.evts.push({ t: "eclat" });
        const l = []; for (const z of [this.e.m, this.e.m + 1]) for (const b of this.rangs.get(z) || []) if (b) l.push(b);
        for (const b of l) this.blesser(b, d, "souffle");
        if (this.finie) return;
      }
      this.eclatee = false; this.reste = 0; this.comete = 0; for (const b of this.feux) b.feu = 0; this.feux.clear(); this.finie = true; this.file = []; this.e.soif = (this.e.soif || 0) + 1; if (this.e.m === this.gains.m0) this.e.tetu = (this.e.tetu || 0) + 1; this.evts.push({ t: "fin" });
    }
  }
  g.Partie = Partie;
})(typeof window === "undefined" ? globalThis : window);
