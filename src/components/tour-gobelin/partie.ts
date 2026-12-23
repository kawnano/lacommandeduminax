/* La tour du Roi gobelin · la partie en cours, côté navigateur : l'état (src/lib/tour-gobelin/regles.ts),
   plus ce qui ne se sauvegarde pas (frénésie, pépite). La scène et l'écran l'écoutent. */
import {
  acheter, acheterAmelioration, acheterDecret, batir, dureeFrenesie, gagner, gainAbsence, intervallePepite, lireEtat, neuf, prod, prodBase, R,
  valeurClic, vieDeLaPepite, type Amelioration, type Decret, type Etat,
} from "@/lib/tour-gobelin/regles";

export type Signal =
  | { type: "achat"; k: number; premier: boolean }
  | { type: "amelioration"; u: Amelioration }
  | { type: "decret"; d: Decret }
  | { type: "pepite" }
  | { type: "frenesie"; duree: number }
  | { type: "tas"; gain: number }
  | { type: "tour"; gain: number }
  | { type: "absence"; gain: number };

/** La pépite : position en fractions de la scène, âge en secondes. */
export type Pepite = { x: number; y: number; t: number };

export const MEMOIRE = "tour-gobelin";

export class Partie {
  e: Etat;
  frenesie = 0;
  pep: Pepite | null = null;
  private tPep: number = R.pepite[0];
  private ecouteurs = new Set<(s: Signal) => void>();
  /** Change à chaque modification : l'écran se redessine quand il change. */
  version = 0;

  constructor(e?: Etat | null) {
    this.e = e ?? neuf();
  }

  /**
   * Lit la sauvegarde de l'appareil. Elle note à quel compte elle appartient : une partie jouée sans compte
   * est reprise par le premier compte qui se connecte ; celle d'un autre compte est ignorée.
   */
  static depuisAppareil(compte: string | null): Partie {
    try {
      const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "null") as { compte?: unknown; etat?: unknown } | null;
      const sienne = !!m && (m.compte === compte || (compte !== null && (m.compte === null || m.compte === undefined)));
      return new Partie(sienne ? lireEtat(m.etat) : null);
    } catch {
      return new Partie();
    }
  }

  sauverAppareil(compte: string | null) {
    this.e.vu = Date.now();
    try {
      localStorage.setItem(MEMOIRE, JSON.stringify({ compte, etat: this.e }));
    } catch {
      /* navigation privée : tant pis */
    }
  }

  ecouter(f: (s: Signal) => void) {
    this.ecouteurs.add(f);
    return () => {
      this.ecouteurs.delete(f);
    };
  }
  private signaler(s: Signal) {
    this.version++;
    this.ecouteurs.forEach((f) => f(s));
  }

  get enFrenesie() {
    return this.frenesie > 0;
  }
  prod() {
    return prod(this.e, this.enFrenesie);
  }
  valeurClic() {
    return valeurClic(this.e, this.enFrenesie);
  }

  avancer(dt: number) {
    const p = this.prod();
    if (p > 0) gagner(this.e, p * dt);
    if (this.frenesie > 0) this.frenesie = Math.max(0, this.frenesie - dt);
    // La pépite dorée : rare, elle passe toute seule.
    if (this.e.total < R.pepiteApres) return;
    if (this.pep) {
      this.pep.t += dt;
      if (this.pep.t > vieDeLaPepite(this.e)) this.pep = null;
    } else if ((this.tPep -= dt) <= 0) {
      this.tPep = intervallePepite(this.e, Math.random());
      this.pep = { x: 0.15 + Math.random() * 0.55, y: 0.2 + Math.random() * 0.35, t: 0 };
      this.signaler({ type: "pepite" });
    }
  }

  toucher(): number {
    const v = this.valeurClic();
    gagner(this.e, v);
    this.e.clics++;
    this.version++;
    return v;
  }

  attraper() {
    if (!this.pep) return;
    this.pep = null;
    this.e.pepVue = 1;
    if (Math.random() < R.frenChance) {
      this.frenesie = dureeFrenesie(this.e);
      this.signaler({ type: "frenesie", duree: this.frenesie });
    } else {
      const g = Math.max(13, Math.min(this.e.or * 0.15, prodBase(this.e) * 900));
      gagner(this.e, g);
      this.signaler({ type: "tas", gain: g });
    }
  }

  acheter(k: number): boolean {
    if (!acheter(this.e, k)) return false;
    this.signaler({ type: "achat", k, premier: this.e.b[k] === 1 });
    return true;
  }
  acheterAmelioration(id: string) {
    const u = acheterAmelioration(this.e, id);
    if (u) this.signaler({ type: "amelioration", u });
  }
  acheterDecret(id: string) {
    const d = acheterDecret(this.e, id);
    if (d) this.signaler({ type: "decret", d });
  }
  batir() {
    const r = batir(this.e);
    if (!r) return;
    this.e = r.etat;
    this.frenesie = 0;
    this.pep = null;
    this.tPep = R.pepite[0];
    this.signaler({ type: "tour", gain: r.gain });
  }
  /** Les gains d'absence depuis le dernier passage. */
  absence(maintenant = Date.now()) {
    const g = gainAbsence(this.e, (maintenant - this.e.vu) / 1000);
    this.e.vu = maintenant;
    if (g < 1) return;
    gagner(this.e, g);
    this.signaler({ type: "absence", gain: g });
  }
  /** Remplace l'état (sauvegarde du compte plus avancée que celle de l'appareil). */
  remplacer(e: Etat) {
    this.e = e;
    this.version++;
  }
}
