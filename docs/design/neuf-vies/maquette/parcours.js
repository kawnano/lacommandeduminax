// Le parcours : une montée sans fin, différente à chaque partie, faite de petites figures enchaînées.
// Sans navigateur : les mêmes règles pourront tourner sur le serveur. Unité : le mètre. Le couloir va de -DEMI à DEMI.
"use strict";
(function () {
  const R = {
    DEMI: 5, L: 0.62, H: 1.5, // le couloir et le corps du Chat
    course: 7.2, accel: 62, accelAir: 44, frein: 70,
    g: 36, gChute: 46, saut: 15.4, coupe: 0.45, chuteMax: 21,
    griffe: 1.6, tient: 0.7, insiste: 0.5, murX: 8.6, murY: 14.2, bond: 0.26, murCoyote: 0.18, murAvance: 0.22, // les murs : tenir, glisser, puis bondir en face tout seul
    store: 21.5, corde: 16.6, // le store renvoie très haut, la corde à linge un peu
    coyote: 0.1, avance: 0.13, rattrape: 0.32, bord: 0.3, // on pardonne un pied un peu trop bas ou un peu à côté
    brume0: 0.35, brumeMax: 2.5, brumeEcart: 13.5, recul: 10,
    sardines: 10, vies: 3,
  };
  const QUARTIERS = [
    { y: 0, nom: "La ville basse" }, { y: 60, nom: "Les tuiles" }, { y: 130, nom: "Les clochers" }, { y: 210, nom: "Au-dessus des nuages" },
  ];
  const quartier = (y) => { let k = 0; while (k < QUARTIERS.length - 1 && y >= QUARTIERS[k + 1].y - 0.5) k++; return k; };

  const alea = (g) => () => { g |= 0; g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  class Parcours {
    constructor(graine) {
      this.graine = graine; this.h = alea(graine); this.plats = []; this.blocs = []; this.sardines = []; this.savates = []; this.maisons = []; this.relais = [];
      this.y = 0; this.x = 0; this.w = 10; this.sens = 1; this.rang = 0; this.yMaison = -14; this.derniere = ""; this.ySavate = 24; this.relaisSuivant = 60; this.nRelais = 0;
      this.prolongerMaisons(20);
      this.ajouter("terrasse", 0, 0, 10, { depart: true });
      this.y = 0; this.prolonger(40);
    }
    r(a, b) { return a + this.h() * (b - a); }
    /** Les maisons du fond : elles se superposent, avec des trous par où l'on voit le ciel. */
    prolongerMaisons(y) {
      while (this.yMaison < y) {
        const h = this.r(8.5, 13), large = this.r(5.6, 8.4), g = this.h() < 0.5;
        const x0 = g ? -5 : 5 - large, x1 = g ? -5 + large : 5;
        this.maisons.push({ y0: this.yMaison, y1: this.yMaison + h, x0, x1, graine: Math.floor(this.h() * 1e9), q: quartier(this.yMaison) });
        this.yMaison += h;
      }
    }
    surMur(x, y, w) { const m = this.maisons.find((q) => y >= q.y0 && y < q.y1); return !m ? 0 : Math.max(0, Math.min(x + w / 2, m.x1) - Math.max(x - w / 2, m.x0)) / w; }
    ajouter(genre, x, y, w, o = {}) {
      const p = { genre, x, y, w, x0: x, rang: o.cote ? null : this.rang++, vers: this.rang, graine: Math.floor(this.h() * 1000), t: 0, sag: 0, vx: 0, ...o };
      this.plats.push(p); return p;
    }
    /** Une marche de plus : à dy au-dessus, décalée, toujours atteignable. */
    marche(genre, dy, o = {}) {
      const d = Math.min(1, this.y / 230), w = o.w ?? this.r(2.7 - d * 0.8, 3.7 - d * 1.1), ecart = o.ecart ?? this.r(0.2, 1.5 + d * 1.1);
      let x;
      for (let k = 0; k < 2; k++) {
        x = this.x + this.sens * (this.w / 2 + ecart + w / 2);
        if (this.w > 6) x = this.sens * this.r(1.2, 3);
        if (Math.abs(x) + w / 2 <= R.DEMI) break;
        this.sens *= -1;
      }
      x = Math.max(-R.DEMI + w / 2, Math.min(R.DEMI - w / 2, x));
      if (this.h() < 0.3) this.sens *= -1;
      this.prolongerMaisons(this.y + dy + 16);
      if (genre === "balcon") genre = this.surMur(x, this.y + dy, w) < 0.55 ? "planche" : this.h() < [0.25, 0.6, 0.4, 0.4][quartier(this.y)] ? "tuile" : "balcon";
      const y = this.y + dy, avant = { x: this.x, y: this.y };
      const p = this.ajouter(genre, x, y, w, o);
      if (o.poissons !== false && this.h() < 0.5) this.sardines.push({ x: (avant.x + x) / 2, y: (avant.y + y) / 2 + 2.1 });
      this.x = x; this.y = y; this.w = w; return p;
    }
    dy() { const d = Math.min(1, this.y / 230); return this.r(1.75 + d * 0.3, 2.35 + d * 0.35); }
    figure(nom) {
      switch (nom) {
        case "escalier": for (let i = 0; i < 3; i++) this.marche("balcon", this.dy()); break;
        case "store": {
          const s = this.marche("store", this.dy(), { w: 2.6 });
          for (let i = 0; i < 3; i++) this.sardines.push({ x: s.x, y: s.y + 2.4 + i * 1.1 });
          this.marche("balcon", 5.0, { ecart: this.r(0.1, 0.7), poissons: false }); break;
        }
        case "linge": for (let i = 0; i < 2; i++) this.marche("corde", this.dy() + 0.15, { w: this.r(3.4, 4.2), ecart: this.r(-0.6, 0.6) }); this.marche("balcon", this.dy()); break;
        case "fragiles": for (let i = 0; i < 3; i++) this.marche("fragile", this.dy() - 0.1, { w: 1.9 }); this.marche("balcon", this.dy()); break;
        case "panier": {
          const y = this.y + this.dy(), w = 2, a = 2.3; this.prolongerMaisons(y + 16);
          this.ajouter("panier", 0, y, w, { ampleur: a, phase: this.h() * 6 }); this.sardines.push({ x: 0, y: y + 2 });
          this.x = 0; this.y = y; this.w = 5.2; this.sens = this.h() < 0.5 ? 1 : -1;
          this.marche("balcon", this.dy(), { ecart: -0.6 }); break;
        }
        case "fumee": {
          const p = this.marche("cheminee", this.dy(), { w: 3.4 }); p.fx = p.x + (p.x > 0 ? -0.9 : 0.9); p.fh = 6.6;
          for (let i = 0; i < 4; i++) this.sardines.push({ x: p.fx, y: p.y + 2.6 + i * 1.1 });
          this.x = p.fx; this.w = 1.4; this.sens = p.x > 0 ? -1 : 1; this.marche("balcon", 6.1, { ecart: 0.15, poissons: false }); break;
        }
        case "puits": {
          const c = this.x > 0 ? 1 : -1, y = this.y + this.dy(), xb = c * (R.DEMI - 1.25); this.prolongerMaisons(y + 22);
          this.ajouter("balcon", xb, y, 2.5); const h = this.r(5.2, 7), bl = { x0: c > 0 ? -1.4 : 2.5 - R.DEMI, x1: c > 0 ? R.DEMI - 2.5 : 1.4, y0: y + 2.7, y1: y + 2.7 + h, graine: Math.floor(this.h() * 1e6), q: quartier(y), c };
          this.blocs.push(bl); for (let i = 0; i < 3; i++) this.sardines.push({ x: xb, y: y + 3.4 + i * 1.7 });
          this.ajouter("toit", (bl.x0 + bl.x1) / 2, bl.y1, bl.x1 - bl.x0, { puits: c });
          this.x = (bl.x0 + bl.x1) / 2; this.y = bl.y1; this.w = bl.x1 - bl.x0; this.sens = -c; break;
        }
      }
    }
    prolonger(jusqua) {
      while (this.y < jusqua) {
        if (this.y > this.relaisSuivant - 12) {
          // Un quartier de passé : une grande terrasse, on souffle.
          while (this.relaisSuivant - this.y > 2.6) this.marche("balcon", Math.min(this.dy(), this.relaisSuivant - this.y - 1.6));
          const c = this.x > 0 ? 1 : -1, w = 7.4; this.y = this.relaisSuivant; this.prolongerMaisons(this.y + 18);
          this.ajouter("terrasse", -c * (R.DEMI - w / 2), this.y, w, { relais: this.nRelais });
          this.relais.push({ y: this.y, n: this.nRelais }); this.nRelais++; this.x = -c * (R.DEMI - w / 2); this.w = w; this.sens = -c;
          this.relaisSuivant += this.nRelais === 1 ? 70 : 80; continue;
        }
        const q = quartier(this.y), choix = [
          ["escalier", "escalier", "store", "linge", "linge", "puits"],
          ["escalier", "fumee", "store", "fragiles", "puits", "linge", "fumee"],
          ["escalier", "fumee", "store", "fragiles", "puits", "panier", "panier"],
          ["escalier", "fumee", "store", "fragiles", "puits", "panier", "linge"]][q];
        let nom = this.y < 5 ? "escalier" : this.y < 14 ? "linge" : this.y < 22 ? "store" : choix[Math.floor(this.h() * choix.length)];
        if (nom === this.derniere && nom !== "escalier") nom = "escalier";
        const y0 = this.y; this.figure(nom); this.derniere = nom;
        // Quelqu'un dort derrière cette fenêtre : la lumière s'allume, une savate part.
        if (nom === "escalier" && y0 > this.ySavate) {
          const m = this.maisons.find((k) => y0 + 1.6 >= k.y0 + 0.6 && y0 + 1.6 < k.y1 - 2.4);
          if (m) {
            const libre = [-3.6, -2.4, -1, 0.4, 1.6, 2.8, 3.6].filter((x) => x - 1 > m.x0 && x + 1 < m.x1).map((x) => [x, Math.min(...this.plats.filter((p) => p.y > y0 - 0.6 && p.y < y0 + 4).map((p) => Math.max(0, Math.abs(p.x - x) - p.w / 2)))]).sort((a, b) => b[1] - a[1])[0];
            if (libre && libre[1] > 0.55) { this.savates.push({ x: libre[0], y: y0 + 1.1, qui: Math.floor(this.h() * 4), etat: "dort", t: 0, reste: 2, braise: 0 }); this.ySavate = y0 + this.r(16, 26); }
          }
        }
      }
    }
    oublier(y) {
      for (const k of ["plats", "sardines", "savates"]) this[k] = this[k].filter((p) => p.y > y);
      this.blocs = this.blocs.filter((b) => b.y1 > y); this.maisons = this.maisons.filter((m) => m.y1 > y);
    }
  }
  const api = { R, QUARTIERS, quartier, alea, Parcours };
  globalThis.Parcours9 = api;
  if (typeof module !== "undefined") module.exports = api;
})();
