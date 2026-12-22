/**
 * Les neuf vies : les règles. Courir, sauter, s'agripper, et ne jamais laisser la brume te toucher.
 * Sans navigateur lui non plus, à pas fixes de 1/120 s : le même parcours et les mêmes appuis donnent la même partie.
 */
import { Parcours, quartier, R, type Plat, type Voisin } from "./parcours";

/** Le pas des règles, en secondes. */
export const PAS = 1 / 120;

const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const vers = (v: number, c: number, d: number) => (v < c ? Math.min(c, v + d) : Math.max(c, v - d));

/** Ce que la personne demande : la direction, et le bouton saut tenu. */
export type Commande = { x: number; saut: boolean };

/** Ce qui vient d'arriver, pour les sons, les poussières et les mots à l'écran. */
export type Evenement =
  | { type: "saut" | "mur" | "griffe" | "store" | "fumee" | "craque" | "vie" | "savate" | "touche" | "depose"; x: number; y: number }
  | { type: "pose"; x: number; y: number; force: number; plat: Plat }
  | { type: "elan"; x: number; y: number; n: number }
  | { type: "sardine"; x: number; y: number; n: number }
  | { type: "perdue"; x: number; y: number; vies: number; sardines: number }
  | { type: "allume"; s: Voisin }
  | { type: "quartier"; q: number }
  | { type: "fin" };

type Savate = { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; touche?: boolean };
type Portage = { t: number; d: number; x0: number; y0: number; x1: number; y1: number; s: Plat };

export type Chat = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sol: Plat | null;
  /** Le mur où il s'agrippe (-1, 0, 1), celui d'où il vient de sauter, et depuis quand il tient. */
  mur: number;
  dernierMur: number;
  murT: number;
  cote: number;
  loin: number;
  prise: number;
  bond: number;
  /** Un saut lancé (mur, store, fumée) ne se raccourcit pas en lâchant le bouton. */
  lance: boolean;
  quitte: Plat | null;
  quitteT: number;
  /** Le décalage à l'écran quand on le remet à sa place d'un coup. */
  decX: number;
  decY: number;
  air: number;
  appui: number;
  tenu: boolean;
  sens: number;
  sonne: number;
  porte: Portage | null;
  pas: number;
  reception: number;
  choc: number;
  invul: number;
  /** Les crans d'élan (0 à R.elanMax), et la plus haute prise qui en a donné un : sauter sur place n'en donne pas. */
  elan: number;
  elanRang: number;
};

/** Où le chat fantôme peut le reposer : du solide, qui ne bouge pas. */
const SURS = new Set<Plat["genre"]>(["balcon", "tuile", "planche", "terrasse", "toit", "cheminee"]);

/**
 * Une partie. `demo` : le pilote joue tout seul et la brume ne le rattrape pas (la vitrine de l'accueil).
 * `pilote` : pour les tests, il joue jusqu'à cette hauteur, puis laisse faire la brume.
 */
export class Partie {
  p: Parcours;
  c: Chat;
  /** La dernière prise touchée. */
  sur: Plat;
  t = 0;
  vies = R.vies;
  perdues = 0;
  sardines = 0;
  totalSardines = 0;
  /** Le score : le plus haut mètre où il s'est posé. */
  haut = 0;
  brume = -7;
  fini = false;
  evts: Evenement[] = [];
  tirs: Savate[] = [];
  readonly demo: boolean;
  private pilote: number;
  private rang = 0;
  private q = 0;
  private attente = 0;
  constructor(graine: number, { demo = false, pilote = 0 }: { demo?: boolean; pilote?: number } = {}) {
    this.p = new Parcours(graine);
    this.demo = demo;
    this.pilote = demo ? Infinity : pilote;
    this.sur = this.p.plats[0];
    this.c = {
      x: -1.5,
      y: 0,
      vx: 0,
      vy: 0,
      sol: this.sur,
      mur: 0,
      dernierMur: 0,
      murT: 0,
      cote: 0,
      loin: 0,
      prise: 0,
      bond: 0,
      lance: false,
      quitte: null,
      quitteT: 0,
      decX: 0,
      decY: 0,
      air: 0,
      appui: 9,
      tenu: false,
      sens: 1,
      sonne: 0,
      porte: null,
      pas: 0,
      reception: 9,
      choc: 0,
      invul: 0,
      elan: 0,
      elanRang: 0,
    };
  }
  /** Avancer d'un pas. */
  pas(dt: number, cmd: Commande) {
    if (this.fini) return;
    this.t += dt;
    const c = this.c,
      P = this.p;
    P.prolonger(c.y + 34);
    this.brumer(dt);
    this.bougerPlats(dt);
    this.bougerSavates(dt);
    if (c.porte) return this.porter(dt, c.porte);
    if (this.haut < this.pilote) cmd = this.piloter();
    if (cmd.saut && !c.tenu) c.appui = 0;
    else c.appui += dt;
    const relache = c.tenu && !cmd.saut;
    c.tenu = cmd.saut;
    c.sonne = Math.max(0, c.sonne - dt);
    c.invul = Math.max(0, c.invul - dt);
    c.bond = Math.max(0, c.bond - dt);
    c.murT = Math.max(0, c.murT - dt);
    c.quitteT = Math.max(0, c.quitteT - dt);
    c.reception += dt;
    c.decX *= Math.exp(-16 * dt);
    c.decY *= Math.exp(-16 * dt);
    const dx = c.sonne > 0 ? 0 : cmd.x;

    // Courir
    if (c.sol && c.reception > R.elanPerd) c.elan = 0;
    const cible = dx * R.course * (1 + c.elan * R.elanCourse),
      a = c.sol ? (dx ? R.accel : R.frein) : dx ? R.accelAir : R.freinAir;
    // Accroché, il tient tout seul, même si on appuie déjà de l'autre côté ; il ne lâche que si on insiste.
    if (c.mur) {
      c.loin = dx === -c.mur ? c.loin + dt : 0;
      if (c.loin > (c.mur === c.dernierMur ? 0.05 : R.insiste)) this.lacher();
    }
    if (c.mur) c.vx = c.mur;
    else if (c.bond > 0) c.vx = c.sens * R.murX;
    else {
      c.vx = vers(c.vx, cible, a * dt);
      if (dx) c.sens = Math.sign(dx);
    }
    if (c.sol) {
      c.air = 0;
      c.dernierMur = 0;
      c.pas += Math.abs(c.vx) * dt;
    } else c.air += dt;

    // Sauter : du sol (avec un peu d'indulgence), ou d'un mur
    const parMur = c.mur || (c.murT > 0 ? c.cote : 0);
    if (c.appui < (parMur ? R.murAvance : R.avance) && c.sonne <= 0) {
      if (c.sol || (c.air < R.coyote && c.vy <= 0)) {
        if (c.sol && c.reception < R.elanRythme) this.elancer(c.sol);
        c.vy = (c.sol && c.sol.genre === "corde" ? R.corde : R.saut) * (1 + c.elan * R.elanSaut);
        if (c.sol) {
          c.vx += c.sol.vx * 0.6;
          c.sol.sag = c.sol.genre === "corde" ? 0.6 : c.sol.sag;
        }
        c.sol = null;
        c.air = 1;
        c.appui = 9;
        c.mur = 0;
        this.evts.push({ type: "saut", x: c.x, y: c.y });
      } else if (parMur && parMur !== c.dernierMur) {
        // Un seul bouton : il part en face quelle que soit la flèche tenue, et l'appui court monte autant que le long.
        c.vy = R.murY;
        c.vx = -parMur * R.murX;
        c.sens = -parMur;
        c.bond = R.bond;
        c.lance = true;
        c.dernierMur = parMur;
        c.appui = 9;
        this.evts.push({ type: "mur", x: c.x + parMur * 0.3, y: c.y + 0.7 });
        c.mur = 0;
        c.murT = 0;
      }
    }
    if (relache && c.vy > 5 && !c.lance) c.vy *= R.coupe;
    if (c.vy <= 0) c.lance = false;

    // Tomber, glisser contre un mur, monter dans la fumée
    if (c.sol && c.sol.genre === "cheminee" && Math.abs(c.x - c.sol.fx) < 0.7) {
      c.sol = null;
      c.vy = 6.5;
      c.air = 1;
      this.evts.push({ type: "fumee", x: c.x, y: c.y });
    }
    if (!c.sol) {
      c.vy -= (c.vy > 0 ? R.g : R.gChute) * dt;
      c.vy = Math.max(c.vy, -R.chuteMax);
      for (const f of P.plats)
        if (f.genre === "cheminee" && Math.abs(c.x - f.fx) < 0.85 && c.y > f.y - 0.1 && c.y < f.y + f.fh) {
          c.vy = vers(c.vy, 12, 150 * dt);
          c.lance = true;
          c.dernierMur = 0;
          this.sur = f;
          this.rang = Math.max(this.rang, f.rang);
        }
    }
    const x0 = c.x,
      y0 = c.y,
      vyAvant = c.vy;
    c.x += c.vx * dt;
    c.y += c.vy * dt;

    // Les murs : les côtés du couloir et les maisons en surplomb
    let mur = 0;
    const dl = R.L / 2;
    if (c.x > R.DEMI - dl) {
      c.x = R.DEMI - dl;
      mur = 1;
    }
    if (c.x < -R.DEMI + dl) {
      c.x = -R.DEMI + dl;
      mur = -1;
    }
    for (const b of P.blocs)
      if (c.y + R.H > b.y0 && c.y < b.y1 - 0.05 && c.x + dl > b.x0 && c.x - dl < b.x1) {
        if (y0 >= b.y1 - R.rattrape) continue; // au-dessus : c'est le toit qui reçoit
        const g = c.x + dl - b.x0,
          d = b.x1 - c.x + dl,
          cote = x0 + dl <= b.x0 + 0.02 ? 1 : x0 - dl >= b.x1 - 0.02 ? -1 : 0;
        if (!cote) {
          // la tête cogne dessous ; un coin seulement, et il glisse à côté
          if (g < 0.35) c.x = b.x0 - dl;
          else if (d < 0.35) c.x = b.x1 + dl;
          else {
            c.y = Math.min(c.y, b.y0 - R.H);
            c.vy = Math.min(c.vy, 0);
          }
        } else if (b.y1 - c.y < 0.8 && c.vy < 9) {
          // presque en haut : il se hisse
          const x = cote > 0 ? b.x0 + 0.1 : b.x1 - 0.1;
          this.caler(x, b.y1);
          c.vy = Math.min(c.vy, 0);
          c.vx = cote * 2;
          c.bond = 0;
          break;
        } else {
          c.x = cote > 0 ? b.x0 - dl : b.x1 + dl;
          mur = cote;
        }
      }
    if (mur && Math.sign(c.vx) === mur) c.vx = 0;
    if (mur && !c.sol && c.sonne <= 0) {
      if (c.mur !== mur) {
        c.mur = mur;
        c.loin = 0;
        c.prise = 0;
        c.bond = 0;
      }
      if (c.vy < 4) {
        if (!c.prise) this.evts.push({ type: "griffe", x: c.x + mur * 0.3, y: c.y + 0.8 });
        c.prise += dt;
        c.sens = mur;
        c.vy = Math.max(c.vy, mur === c.dernierMur ? -9 : c.prise < R.tient ? -0.3 : -R.griffe);
      }
    } else if (c.mur) this.lacher();

    // Se poser : on traverse par dessous, on se pose par dessus
    if (c.sol) {
      const s = c.sol;
      c.x += s.vx * dt;
      c.y = s.y + s.dy;
      if (Math.abs(c.x - s.x) > s.w / 2 + 0.2 || s.tombe > R.craque) {
        c.sol = null;
        c.quitte = s;
        c.quitteT = 0.3;
      } else c.vy = 0;
    }
    if (!c.sol && c.vy <= 0)
      for (const s of P.plats) {
        const sy = s.y + s.dy;
        if (s.tombe > R.craque || y0 < sy - R.rattrape || c.y > sy || Math.abs(c.x - s.x) > s.w / 2 + R.bord || (c.quitteT > 0 && c.quitte === s)) continue;
        this.caler(borne(c.x, s.x - s.w / 2 - 0.05, s.x + s.w / 2 + 0.05), sy);
        c.mur = 0;
        c.bond = 0;
        if (Math.abs(c.x - s.x) > s.w / 2 - 0.25 && c.vx * (c.x - s.x) > 0) c.vx = 0; // au bord, il ne glisse pas dans le vide
        this.sur = s;
        this.rang = Math.max(this.rang, s.rang);
        if (s.genre === "store") {
          c.vy = R.store;
          c.lance = true;
          c.dernierMur = 0;
          s.sag = 1;
          c.reception = 0;
          this.elancer(s);
          this.evts.push({ type: "store", x: c.x, y: sy });
          break;
        }
        c.sol = s;
        c.vy = 0;
        c.reception = 0;
        c.choc = Math.min(1, -vyAvant / R.chuteMax);
        s.sag = Math.max(s.sag, c.choc);
        if (s.genre === "fragile" && !s.tombe) {
          s.tombe = 0.0001;
          this.evts.push({ type: "craque", x: s.x, y: sy });
        }
        this.evts.push({ type: "pose", x: c.x, y: sy, force: c.choc, plat: s });
        break;
      }

    // Les sardines
    for (const s of P.sardines)
      if (!s.prise && Math.abs(s.x - c.x) < 0.75 && Math.abs(s.y - c.y - 0.8) < 1.05) {
        s.prise = 0.0001;
        this.sardines++;
        this.totalSardines++;
        this.evts.push({ type: "sardine", x: s.x, y: s.y, n: this.sardines });
        // Le compte est bon : une vie. Toutes ses vies ? La jauge reste pleine, jusqu'à la prochaine chute.
        if (this.sardines >= R.sardines) {
          this.sardines = R.sardines;
          if (this.vies < R.vies) {
            this.sardines = 0;
            this.vies++;
            this.evts.push({ type: "vie", x: c.x, y: c.y + 1.6 });
          }
        }
      }
    if (c.sol) {
      const h = Math.floor(c.y);
      if (h > this.haut) this.haut = h;
    }
    const q = quartier(c.sol ? c.y : this.haut);
    if (q > this.q) {
      this.q = q;
      this.evts.push({ type: "quartier", q });
    }
    if (c.y < this.brume - 0.7) this.perdre();
    if (this.t % 2 < dt) P.oublier(Math.min(this.brume, c.y) - 26);
  }
  /** Un cran d'élan de plus : une prise plus haute que toutes les autres, quittée à peine touchée. */
  private elancer(s: Plat) {
    const c = this.c;
    if (s.rang <= c.elanRang) return;
    c.elanRang = s.rang;
    c.elan = Math.min(R.elanMax, c.elan + 1);
    this.evts.push({ type: "elan", x: c.x, y: c.y, n: c.elan });
  }
  private lacher() {
    const c = this.c;
    c.cote = c.mur;
    c.murT = R.murCoyote;
    c.mur = 0;
    c.prise = 0;
  }
  /** Le remettre à sa place d'un coup pour les règles, en douceur à l'écran. */
  private caler(x: number, y: number) {
    const c = this.c;
    c.decX = borne(c.decX + c.x - x, -0.8, 0.8);
    c.decY = borne(c.decY + c.y - y, -0.9, 0);
    c.x = x;
    c.y = y;
  }
  private brumer(dt: number) {
    if (this.demo) {
      this.brume = Math.max(this.brume, this.haut - 10.5);
      return;
    }
    if (this.t < 3 && this.haut < 2) return;
    const v = Math.min(R.brumeMax, R.brume0 + this.haut * R.brumeMonte),
      souffle = this.sur.genre === "terrasse" && this.c.sol ? 0.35 : 1;
    if (!this.c.porte) this.brume = Math.max(this.brume + v * souffle * dt, this.haut - R.brumeEcart);
  }
  private bougerPlats(dt: number) {
    for (const s of this.p.plats) {
      s.t += dt;
      if (s.genre === "panier") {
        const x = Math.sin(this.t * 1.2 + s.phase) * s.ampleur;
        s.vx = (x - s.x) / dt;
        if (Math.abs(s.vx) > 20) s.vx = 0;
        s.x = x;
      }
      if (s.tombe) {
        s.tombe += dt;
        if (s.tombe > R.craque) {
          s.vChute += 30 * dt;
          s.dy -= s.vChute * dt;
          if (s.tombe > 4.5) {
            s.tombe = 0;
            s.dy = 0;
            s.vChute = 0;
          }
        }
      }
      // Le ressort : tissu, corde et planches plient sous les pieds puis reviennent.
      const pose = this.c.sol === s ? (s.genre === "corde" ? 0.34 : 0.06) : 0;
      s.vs += ((pose - s.sag) * 190 - s.vs * 11) * dt;
      s.sag += s.vs * dt;
      if (s.genre === "corde") s.dy = -s.sag * 0.55;
    }
    for (const s of this.p.sardines) if (s.prise) s.prise += dt;
    this.p.sardines = this.p.sardines.filter((s) => (s.prise ?? 0) <= 0.4);
  }
  private bougerSavates(dt: number) {
    const c = this.c;
    for (const s of this.p.savates) {
      s.t += dt;
      const pres = Math.abs(c.y - s.y) < 4.2 && !c.porte;
      if (s.etat === "dort" && pres) {
        s.etat = "allume";
        s.t = 0;
        this.evts.push({ type: "allume", s });
      } else if (s.etat === "allume" && s.t > 1) {
        s.etat = "lance";
        s.t = 0;
        s.reste--;
        const T = 0.62,
          tx = borne(c.x + c.vx * 0.25, -4.6, 4.6);
        this.tirs.push({ x: s.x, y: s.y + 1.1, z: -0.9, vx: (tx - s.x) / T, vy: (c.y + 0.8 - s.y - 1.1) / T + 9 * T, vz: 0.9 / T, t: 0 });
        this.evts.push({ type: "savate", x: s.x, y: s.y });
      } else if (s.etat === "lance" && s.t > 0.9) {
        s.etat = s.reste > 0 && pres ? "allume" : "fini";
        s.t = 0;
      }
      s.braise = vers(s.braise, s.etat === "allume" || s.etat === "lance" ? 1 : 0, dt * 7);
    }
    for (const k of this.tirs) {
      k.t += dt;
      k.vy -= 18 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.z = Math.min(0, k.z + k.vz * dt);
      if (!k.touche && k.z > -0.35 && c.invul <= 0 && !c.porte && Math.abs(k.x - c.x) < 0.62 && k.y > c.y - 0.2 && k.y < c.y + 1.7) {
        k.touche = true;
        c.vx = (Math.sign(k.vx) || 1) * 8;
        c.vy = 9;
        c.elan = 0;
        c.sol = null;
        c.air = 1;
        c.mur = 0;
        c.bond = 0;
        c.sonne = 0.42;
        c.invul = 1;
        k.vx *= -0.3;
        k.vy = 6;
        this.evts.push({ type: "touche", x: c.x, y: c.y + 0.9 });
      }
    }
    this.tirs = this.tirs.filter((k) => k.t < 3 && k.y > this.brume - 3);
  }
  /** La brume prend une vie : un petit chat fantôme remonte le Chat sur un toit sûr. */
  private perdre() {
    const c = this.c;
    this.vies--;
    this.perdues++;
    this.evts.push({ type: "perdue", x: c.x, y: this.brume, vies: this.vies, sardines: this.sardines });
    // Tomber fait aussi perdre ses sardines : une vie se regagne en grimpant proprement
    this.sardines = 0;
    if (this.vies <= 0) {
      this.fini = true;
      this.evts.push({ type: "fin" });
      return;
    }
    // Jamais plus haut que là où il est déjà monté : perdre une vie ne fait pas gagner de mètres. C'est la brume qui recule.
    let s = this.p.plats[0];
    for (const k of this.p.plats) if (k.rang <= this.rang && SURS.has(k.genre) && k.y < this.haut + 1 && k.y >= s.y) s = k;
    c.porte = { t: 0, x0: c.x, y0: this.brume - 0.9, x1: s.x, y1: s.y, s, d: 0.95 };
    c.sol = null;
    c.elan = 0;
    c.mur = 0;
    c.vx = c.vy = 0;
    c.sonne = 0;
    c.dernierMur = 0;
    this.brume = Math.min(this.brume, s.y - R.recul);
  }
  private porter(dt: number, q: Portage) {
    const c = this.c;
    q.t += dt;
    const u = Math.min(1, q.t / q.d),
      e = u * u * (3 - 2 * u);
    c.x = q.x0 + (q.x1 - q.x0) * e;
    c.y = q.y0 + (q.y1 - q.y0) * e + Math.sin(u * Math.PI) * 1.4;
    c.sens = Math.sign(q.x1 - q.x0) || 1;
    if (u >= 1) {
      c.porte = null;
      c.y = q.y1;
      c.sol = q.s;
      this.sur = q.s;
      c.vy = 0;
      c.invul = 1.6;
      c.reception = 0;
      c.choc = 0.3;
      c.tenu = true;
      this.evts.push({ type: "depose", x: c.x, y: c.y });
    }
  }
  /** Le pilote : il joue la vitrine de l'accueil, et vérifie que chaque parcours se monte. */
  private piloter(): Commande {
    const c = this.c,
      P = this.p,
      s = this.sur,
      but = P.plats.find((k) => k.rang === s.vers) || s,
      cmd: Commande = { x: 0, saut: false };
    const bx = but.x + but.vx * 0.35,
      marge = Math.min(0.55, but.w / 4),
      ax = borne(c.x, bx - but.w / 2 + marge, bx + but.w / 2 - marge),
      ecart = ax - c.x,
      aller = (d: number) => (Math.abs(d) < 0.12 ? 0 : Math.sign(d));
    const puits = but.puits && c.y < but.y - 0.2;
    if (c.sol) {
      this.attente += PAS;
      if (puits) {
        const m = but.puits;
        cmd.x = m;
        cmd.saut = c.x * m > R.DEMI - 0.9 && !c.tenu;
        return cmd;
      }
      if (s.genre === "cheminee") {
        cmd.x = aller(s.fx - c.x);
        return cmd;
      }
      const dy = but.y - c.y,
        portee = dy > 3.3 ? 0 : 2.5;
      const bord = s.x + Math.sign(ecart) * (s.w / 2 - 0.15),
        presque = Math.abs(ecart) < portee || Math.abs(bord - c.x) < 0.25;
      cmd.x = aller(ecart);
      if (presque && this.attente > 0.1) {
        cmd.saut = !c.tenu;
        if (cmd.saut) this.attente = 0;
      }
      return cmd;
    }
    if (puits) {
      const m = c.mur;
      if (m && m !== c.dernierMur) {
        cmd.saut = !c.tenu && c.vy < 6;
        cmd.x = m;
      } else cmd.x = c.dernierMur ? -c.dernierMur : but.puits;
      if (c.vy > 0) cmd.saut = cmd.saut || c.bond > 0 || (c.tenu && !m);
      if (c.y > but.y - 0.5) cmd.x = -but.puits;
      return cmd;
    }
    if (s.genre === "cheminee" && but.y > s.y + 3 && c.y < but.y + 0.25 && c.y > s.y - 0.5) {
      cmd.x = aller(s.fx - c.x);
      cmd.saut = c.tenu;
      return cmd;
    }
    cmd.x = aller(ecart - c.vx * 0.025);
    cmd.saut = c.vy > 0 && c.tenu;
    return cmd;
  }
}
