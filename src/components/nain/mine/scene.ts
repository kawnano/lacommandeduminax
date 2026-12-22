/**
 * La scène de la mine : les deux joueurs et le Nain marchent d'une galerie à l'autre, la mèche brûle, les dalles éclatent. Elle ne décide de
 * rien : l'écran (useMine.ts) dit dans quelle galerie on est, où en est la mèche et ce que montre chaque dalle.
 * Suite de la maquette docs/design/univers/mine/.
 */
import { adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import { hauteurDe, type FigurineDeFace, type ModeleDeFace } from "@/components/jeux/de-face/figurines";
import { creerDeFace, placer, type Lampe, type ObjetDeFace, type Rond, type Volume } from "@/components/jeux/de-face/moteur";
import { Maille, melange, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { FIGURINE_BASE } from "@/lib/figurines";
import { estAnimable, PROPORTIONS, PROPORTIONS_BASE } from "@/lib/figurines-animees";
import { batirGalerie, BRINS, FACE, type Galerie, type Plan } from "./galerie";
import { CAILLOU, caillou, dynamite, GALERIES, gemme, lanterne, mix, PIERRE, pioche } from "./roche";

export type Qui = "toi" | "adv";
export type Mineur = { figurine: string; couleur: string };
export type EtatDalle = "choisi" | "juste" | "faux" | "eteint" | null;
export type EtatMine = { galerie: number; plan: Plan; joueurs: Record<Qui, Mineur | null>; dalles: EtatDalle[] };

/** La marche d'une galerie à l'autre : la question s'ouvre quand on arrive (AVANT_QUESTION_MS). */
const MARCHE_S = 0.85;
/** La réponse tombe : la flamme file au bout de la mèche en ce temps-là, puis ça saute. */
export const FILE_S = 0.25;
const COUP_S = 0.42;
const NAIN = "nain";
const GEMME: P3 = [0.5, 0.5, 0.5];
const FEU = [1, 0.8, 0.4];

const lisse = (t: number) => t * t * (3 - 2 * t);
const vers = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const lineaire = (c: string | number[]) => nuance(c, 1).map((v) => (v / 255) ** 2) as P3;

type Joueur = Mineur & { cle: string; modele: ModeleDeFace | null; x: number; y: number; h: number; choc: number; joie: number; coup: number; frappe: boolean; entre: number };
type Vol = { qui: Qui; roc?: boolean; gemme?: string; x0: number; y0: number; t: number; d: number; fin: () => void };
type Eclat = { forme: number; c: string; x: number; y: number; z: number; e: number; vx: number; vy: number; vz: number; tour: number; t: number };
type Etincelle = { x: number; y: number; z: number; vx: number; vy: number; r: number; c: readonly number[]; t: number; d: number };

export type SceneMine = NonNullable<ReturnType<typeof creerMine>>;

export function creerMine(toile: HTMLCanvasElement, { forcer, calme }: { forcer: boolean; calme: boolean }) {
  const moteur = creerDeFace(toile, { forcer, soleil: [-0.3, 0.7, 1], reflet: [0.5, 0.44, 0.4] });
  if (!moteur) return null;
  const m3 = moteur;
  const arret = new AbortController();
  const vue = { L: 390, H: 664, demiL: 4.2, demiH: 7, W: 10, tel: true };
  let temps = 0;

  const volumes = new Map<string, Volume>();
  const petit = (nom: string, f: (m: Maille) => void) => {
    let v = volumes.get(nom);
    if (!v) {
      const m = new Maille();
      f(m);
      volumes.set(nom, (v = m3.mailler(m)));
    }
    return v;
  };

  // --- Les galeries : celle où l'on est, et celle qu'on quitte ---
  const plans = new Map<number, { plan: Plan; cle: string }>();
  const galeries = new Map<number, Galerie>();
  let ici = 0;
  let marche: { de: number; t: number } | null = null;
  let camX = 0;
  function batir(k: number): Galerie | null {
    const p = plans.get(k);
    if (!p) return null;
    let g = galeries.get(k);
    if (!g) galeries.set(k, (g = batirGalerie(k, p.plan, vue, m3.mailler, petit)));
    return g;
  }
  const raser = (k: number) => {
    galeries.get(k)?.liberer();
    galeries.delete(k);
  };

  // --- Ce qui se passe dans la galerie ---
  const dalles = [0, 1, 2, 3].map(() => ({ etat: null as EtatDalle, teinte: 1, z: 0, depuis: 0 }));
  /** La mèche : ce qu'il en reste (0 à 1), allumée ou non ; `file` : la flamme court au bout. */
  const meche = { reste: 1, allumee: false, file: false };
  const plusTard: { t: number; f: () => void }[] = [];
  const dans = (s: number, f: () => void) => void plusTard.push({ t: calme ? 0 : s, f });
  const eclats: Eclat[] = [];
  const etincelles: Etincelle[] = [];
  const vols: Vol[] = [];

  // --- Les mineurs ---
  const modeles = new Map<string, Promise<ModeleDeFace | null>>();
  const charger = (id: string) => {
    let m = modeles.get(id);
    if (!m) {
      m = m3.charger(adresseVisage(id), { arret: arret.signal, visage: preparerVisage(id) }).catch(() => null);
      modeles.set(id, m);
    }
    return m;
  };
  const joueurs: Record<Qui, Joueur | null> = { toi: null, adv: null };
  let nain: ModeleDeFace | null = null;
  void charger(NAIN).then((m) => (nain = m));
  const humeurs = new Map<string, { nom: NomExpression; fin: number }>();
  const humeur = (qui: Qui | "nain", nom: NomExpression, s = 2.2) => void humeurs.set(qui, { nom, fin: temps + s });
  const humeurDe = (qui: string): NomExpression => {
    const h = humeurs.get(qui);
    return h && h.fin > temps ? h.nom : "neutre";
  };
  let joieNain = 0;
  let parle = 0;
  let pas = 0;
  let regard = 0;
  let vaRegarder = 0;

  function installer(qui: Qui, m: Mineur | null) {
    const cle = m ? `${m.figurine} ${m.couleur}` : "";
    if ((joueurs[qui]?.cle ?? "") === cle) return;
    if (!m) return void (joueurs[qui] = null);
    const j: Joueur = { ...m, cle, modele: null, x: 0, y: 0, h: 2, choc: 0, joie: 0, coup: 0, frappe: true, entre: 0.4 };
    joueurs[qui] = j;
    void charger(estAnimable(m.figurine) ? m.figurine : FIGURINE_BASE).then((modele) => {
      j.modele = modele;
      j.entre = 0.4;
    });
  }

  function taille(l: number, h: number, finesse: number) {
    m3.taille(l, h, finesse);
    if (l === vue.L && h === vue.H) return;
    const tel = l < 760;
    const U = tel ? l / 8.4 : Math.max(l / 26, h / 11.4);
    Object.assign(vue, { L: l, H: h, tel, demiL: l / U / 2, demiH: h / U / 2 });
    vue.W = vue.demiL * 2.3;
    for (const k of [...galeries.keys()]) raser(k);
    plans.clear();
    marche = null;
  }

  /** L'écran a changé. */
  function suivre({ galerie, plan, joueurs: qui, dalles: etats }: EtatMine) {
    const cle = JSON.stringify(plan);
    if (plans.get(galerie)?.cle !== cle) {
      raser(galerie);
      plans.set(galerie, { plan, cle });
    }
    if (galerie !== ici) {
      marche = !calme && galerie === ici + 1 && galeries.has(ici) ? { de: ici, t: 0 } : null;
      ici = galerie;
      Object.assign(meche, { reste: 1, allumee: false, file: false });
      plusTard.length = 0;
      for (const d of dalles) Object.assign(d, { etat: null, teinte: 1, z: 0 });
    }
    installer("toi", qui.toi);
    installer("adv", qui.adv);
    dalles.forEach((d, i) => {
      const e = etats[i] ?? null;
      if (d.etat === e) return;
      // Les dalles changent quand ça saute, pas avant.
      if (e === "choisi" || !meche.file) Object.assign(d, { etat: e, depuis: 0 });
      else dans(meche.reste > 0 ? FILE_S : 0, () => Object.assign(d, { etat: e, depuis: 0 }));
    });
  }

  // --- Les événements ---
  function etinceler(nb: number, x: number, y: number, c: readonly number[], v = 3, z = 0.9) {
    if (calme) return;
    for (let i = 0; i < nb; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = v * (0.3 + Math.random());
      etincelles.push({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 0.05 + Math.random() * 0.05, c, t: 0, d: 0.35 + Math.random() * 0.35 });
    }
  }
  function casser(x: number, y: number, z: number, e: number, c = PIERRE, v = 1) {
    if (calme) return;
    eclats.push({ forme: (eclats.length % 3) + 1, c, x, y, z, e, vx: (Math.random() - 0.5) * 5 * v, vy: 1 + Math.random() * 3 * v, vz: 1 + Math.random() * 3, tour: (Math.random() - 0.5) * 10, t: 0 });
  }
  /** La flamme file au bout, la bonne dalle éclate et montre sa gemme. À appeler avant `suivre`, qui donne les dalles. */
  const filer = () => void (meche.file = true);
  function eclater(juste: number, fini: () => void) {
    dans(FILE_S, () => {
      const g = batir(ici);
      const d = g?.dalles[juste];
      if (d) {
        for (let i = 0; i < 14; i++) casser(d.x + (Math.random() - 0.5) * d.l, d.y + (Math.random() - 0.5) * d.h, 0.8, 0.12 + Math.random() * 0.14);
        etinceler(14, d.x, d.y, lineaire(GALERIES[ici].gemme), 4.5);
      }
      fini();
    });
  }
  /** Des gemmes vont de la bonne dalle au joueur : d'autant plus qu'il a été rapide. */
  function verser(qui: Qui, juste: number, nb: number) {
    const d = batir(ici)?.dalles[juste];
    if (!d) return;
    const c = GALERIES[ici].gemme;
    const n = Math.min(6, Math.max(2, nb));
    for (let i = 0; i < n; i++)
      vols.push({
        qui,
        gemme: c,
        x0: d.x + (i / n - 0.5) * d.l * 0.5,
        y0: d.y,
        t: -0.2 - i * 0.07,
        d: 0.6,
        fin: () => {
          const j = joueurs[qui];
          if (j) etinceler(3, j.x, j.y + j.h * 0.5, lineaire(c), 1.8, 0.6);
        },
      });
  }
  /** Raté : un caillou tombe du plafond sur la tête. */
  function plomber(qui: Qui) {
    vols.push({
      qui,
      roc: true,
      x0: 0,
      y0: 0,
      t: -0.2,
      d: 0.4,
      fin: () => {
        const j = joueurs[qui];
        if (!j) return;
        j.choc = 0.35;
        for (let i = 0; i < 4; i++) casser(j.x, j.y + j.h, 0, 0.07, CAILLOU, 0.6);
      },
    });
  }
  function piocher(qui: Qui) {
    const j = joueurs[qui];
    if (j && !calme) Object.assign(j, { coup: COUP_S, frappe: false });
  }
  function feter(qui: Qui | "nain", s = 1.2) {
    if (qui === "nain") joieNain = s;
    else if (joueurs[qui]) joueurs[qui].joie = s;
  }

  const objets: ObjetDeFace[] = [];
  const figurines: FigurineDeFace[] = [];
  const ronds: Rond[] = [];
  const lampes: Lampe[] = [];
  let ton: P3 = lineaire(GALERIES[0].roche);
  let sol = 0;

  /** Une galerie : la roche, le bois, les lanternes, la mèche et les dalles. */
  function dessinerGalerie(g: Galerie, dt: number) {
    const present = g.k === ici;
    const dy = sol - g.sol; // chaque galerie a sa hauteur : le sol reste de niveau en marchant
    const M = dy ? placer(0, dy, 0) : undefined;
    const lueur = (k: number) => ton.map((v) => v * k) as P3;
    objets.push(
      { maille: g.roche, M, teinte: lueur(0.55), sansOmbre: true },
      { maille: g.fond, M, teinte: lueur(0.42), sansOmbre: true },
      { maille: g.bois, M, teinte: [0.8, 0.78, 0.76] },
      { maille: g.gemmes, M, teinte: [0.3, 0.3, 0.3], sansOmbre: true },
    );
    if (g.mur && present) objets.push({ maille: g.mur, M: placer(camX - g.X, dy, 0), teinte: lueur(0.55), sansOmbre: true });
    const accrocher = (x: number, y: number, z: number, e: number, halo: number, force: number, a: number) => {
      objets.push({ maille: petit("lanterne", lanterne), M: placer(x, y, z, { rz: calme ? 0 : Math.sin(temps * 1.1 + a) * 0.05, e }), sansOmbre: true });
      ronds.push({ x, y, z: z + 0.3, r: halo, c: [0.4, 0.24, 0.09], a: 0 });
      lampes.push({ x, y, z: z + 0.6, r: 5, c: [2.2 * force, 1.3 * force, 0.55 * force] });
    };
    accrocher(g.X, sol + g.couloir - 0.62, -5.6, 0.6, 1.1, 1.45, g.k);
    for (const s of [-1, 1]) accrocher(g.X + s * g.cadre * 0.8, g.toit + dy - 0.85, -1.3, 0.75, 1.5, 1, g.k + s);
    if (!calme)
      for (const [x, y, z, a] of g.eclats) {
        const e = Math.max(0, Math.sin(temps * 0.9 + a)) ** 12;
        if (e > 0.03) ronds.push({ x, y: y + dy, z, r: 0.3 * e, c: [0.7, 0.68, 0.6], a: 0 });
      }
    if (g.meche) {
      const { x0, x1, corde } = g.meche;
      const y = g.meche.y + dy;
      const reste = present ? meche.reste : 0;
      const x = mix(x0, x1, reste);
      if (reste > 0.01) objets.push({ maille: corde, M, nb: Math.ceil(reste * BRINS) * 8 * 6 });
      objets.push({ maille: petit("baton", dynamite), M: placer(x0 - 0.18, y, FACE, { rz: Math.PI / 2, e: 0.82 }), teinte: reste > 0.01 ? [1, 1, 1] : [0.4, 0.4, 0.4] });
      if (present && meche.allumee && reste > 0) {
        const s = calme ? 0.9 : 0.85 + 0.2 * Math.sin(temps * 40);
        ronds.push({ x, y, z: 0.7, r: 0.5 * s, c: [1, 0.62, 0.2], a: 0 }, { x, y, z: 0.72, r: 0.17, c: [1, 0.95, 0.75], a: 0.3 });
        if (Math.random() < dt * 22) etinceler(1, x, y, FEU, 1.6);
      }
    }
    g.dalles.forEach((d, i) => {
      const e = present ? dalles[i] : { etat: "eteint" as EtatDalle, teinte: 0.1, z: 0, depuis: 1 };
      if (present) {
        e.teinte += ((e.etat === "faux" ? 0.3 : e.etat === "eteint" ? 0.1 : 1) - e.teinte) * vers(10, dt);
        e.depuis += dt;
        e.z += ((e.etat === "choisi" ? -0.07 : 0) - e.z) * vers(18, dt);
      }
      const y = d.y + dy;
      objets.push({ maille: d.trou, M: placer(d.x, y, 0.24), teinte: lueur(0.2) });
      if (e.etat === "juste") {
        const saut = calme ? 1 : 1 + 0.07 * Math.sin(Math.min(1, e.depuis / 0.3) * Math.PI);
        objets.push({ maille: d.gemme, M: placer(d.x, y, FACE - 0.2, { e: saut }), teinte: [0.85, 0.85, 0.85] });
      } else {
        const t = e.teinte * 0.74;
        objets.push({ maille: d.pierre, M: placer(d.x, y, FACE - 0.3 + e.z), teinte: e.etat === "faux" ? [t * 1.25, t * 0.42, t * 0.34] : [t, t, t] });
      }
    });
  }

  const PROFONDEUR = -0.75;
  type Allure = { qui: string; phase: number; lacet: number; saut: number; ecrase?: number; roulis?: number; parle?: boolean };
  function debout(modele: ModeleDeFace, figurine: string, x: number, h: number, elan: number, a: Allure) {
    const p = pas + a.phase;
    const proportions = estAnimable(figurine) ? PROPORTIONS[figurine] : PROPORTIONS_BASE;
    figurines.push({
      modele,
      proportions,
      x,
      y: sol + a.saut + Math.abs(Math.sin(p)) * 0.07 * elan,
      z: PROFONDEUR,
      taille: h / hauteurDe(modele, proportions),
      lacet: mix(a.lacet, 1.05, elan),
      jA: Math.sin(p) * 0.65 * elan,
      jB: -Math.sin(p) * 0.65 * elan,
      roulis: a.roulis ?? 0,
      ecrase: (calme ? 0 : Math.sin(temps * 2.2 + a.phase) * 0.01) + (a.ecrase ?? 0),
      teinte: [1.1, 1.04, 0.96],
      bord: [0.3, 0.22, 0.14],
      humeur: { nom: humeurDe(a.qui), t: temps * 1000, qui: a.qui, parle: a.parle },
    });
  }

  /** Un joueur, sa pioche à la main ; elle se lève et mord le sol quand il répond. */
  function dessinerJoueur(qui: Qui, x: number, h: number, elan: number, dt: number) {
    const j = joueurs[qui];
    if (!j?.modele) return;
    const s = qui === "toi" ? -1 : 1;
    for (const k of ["choc", "joie", "entre", "coup"] as const) j[k] = Math.max(0, j[k] - dt);
    Object.assign(j, { x, y: sol, h });
    const c = j.coup / COUP_S;
    const saut = j.joie > 0 && !calme ? Math.abs(Math.sin(j.joie * 7)) * 0.3 : 0;
    const leve = c > 0.45 ? lisse((1 - c) / 0.55) * 0.9 : c > 0 ? mix(-1.25, 0.9, lisse(Math.max(0, (c - 0.25) / 0.2))) : 0;
    const e = h / 2.45;
    const px = x - s * (0.62 + (c && leve < 0 ? 0.12 : 0)) * e;
    if (c > 0 && c < 0.28 && !j.frappe) {
      j.frappe = true;
      etinceler(9, px - s * 0.7, sol + 0.1, FEU, 2.4, PROFONDEUR + 0.6);
      for (let i = 0; i < 5; i++) casser(px - s * 0.7, sol + 0.1, PROFONDEUR + 0.5, 0.06, PIERRE, 0.5);
    }
    const entree = calme ? 0 : s * j.entre * 3;
    debout(j.modele, j.figurine, x + entree, h, elan, { qui, phase: s, lacet: -s * 0.32, saut, ecrase: j.choc ? -Math.sin((j.choc / 0.35) * Math.PI) * 0.16 : 0, roulis: c ? s * -leve * 0.08 : 0 });
    objets.push({
      maille: petit(`pioche${j.couleur}`, (m) => pioche(m, j.couleur)),
      M: placer(px + entree + elan * (s > 0 ? 0.9 : 0.1), sol + h * 0.34 + saut + Math.abs(Math.sin(pas + s)) * 0.05 * elan, PROFONDEUR + 0.55, { rz: s * leve + (c ? 0 : s * 0.35), ry: s * 0.35, e }),
      sansOmbre: true,
    });
  }

  /** Ce qui vole : les gemmes gagnées, le caillou, les éclats de pierre et les étincelles. */
  function dessinerVols(toit: number, dt: number) {
    for (let i = vols.length - 1; i >= 0; i--) {
      const v = vols[i];
      v.t += dt;
      if (v.t < 0) continue;
      const j = joueurs[v.qui];
      const k = calme ? 1 : Math.min(1, v.t / v.d);
      const w = lisse(k);
      if (j && v.roc) objets.push({ maille: petit("roc", (m) => caillou(m, 0.26, 2, CAILLOU)), M: placer(j.x, mix(toit + 0.2, j.y + j.h + 0.1, k * k), PROFONDEUR, { rx: v.t * 4 }) });
      else if (j && v.gemme) {
        const c = v.gemme;
        objets.push({ maille: petit(`gemme${c}`, (m) => gemme(m, 0.19, c, 0)), teinte: GEMME, M: placer(mix(v.x0, j.x, w), mix(v.y0, j.y + j.h * 0.45, w), 0.9 + Math.sin(k * Math.PI) * 1.2 - w * 0.9, { ry: v.t * 6, rx: v.t * 4, e: 1 - w * 0.3 }), sansOmbre: true });
      }
      if (k >= 1) {
        vols.splice(i, 1);
        v.fin();
      }
    }
    for (let i = eclats.length - 1; i >= 0; i--) {
      const p = eclats[i];
      p.t += dt;
      if (p.t > 0.8) {
        eclats.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      objets.push({ maille: petit(`eclat${p.forme}${p.c}`, (m) => caillou(m, 1, p.forme, p.c)), M: placer(p.x, p.y, p.z, { rx: p.tour * p.t, e: p.e * Math.min(1, (0.8 - p.t) * 5) }), sansOmbre: true });
    }
    for (let i = etincelles.length - 1; i >= 0; i--) {
      const p = etincelles[i];
      p.t += dt;
      if (p.t > p.d) {
        etincelles.splice(i, 1);
        continue;
      }
      p.vy -= 4 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = 1 - p.t / p.d;
      ronds.push({ x: p.x, y: p.y, z: p.z, r: p.r, c: p.c.map((v) => v * k), a: 0, dur: 0.6 });
    }
  }

  /** La hauteur d'un joueur dans une galerie ; le Nain est un peu plus petit. */
  const hauteurMineur = (g: number) => Math.min(g * 0.66, vue.tel ? 2.45 : 3);
  const PETIT = 0.8;

  let pasDe = 0;
  function dessiner() {
    // La marche suit la vraie heure : elle finit quand la question s'ouvre, même sur un appareil lent.
    const vrai = pasDe;
    const dt = Math.min(vrai, 0.1);
    pasDe = 0;
    objets.length = figurines.length = ronds.length = lampes.length = 0;
    let elan = 0;
    let u = 1;
    let de = ici;
    if (marche) {
      marche.t += vrai;
      const t = Math.min(1, marche.t / MARCHE_S);
      de = marche.de;
      u = lisse(t);
      elan = Math.min(1, Math.sin(t * Math.PI) * 2.2);
      if (t >= 1) marche = null;
    }
    const b = batir(ici);
    const a = batir(de) ?? b;
    if (!a || !b) return;
    for (const k of [...galeries.keys()]) if (k !== ici && k !== de) raser(k);
    camX = mix(de, ici, u) * vue.W;
    pas += dt * elan * 13;
    sol = mix(a.sol, b.sol, u);
    ton = lineaire(melange(GALERIES[de].roche, GALERIES[ici].roche, u));
    regard += (vaRegarder - regard) * vers(3, dt);
    if (meche.file) meche.reste = Math.max(0, meche.reste - (calme ? 1 : dt / FILE_S));
    for (let i = plusTard.length - 1; i >= 0; i--) {
      plusTard[i].t -= dt;
      if (plusTard[i].t <= 0) plusTard.splice(i, 1)[0].f();
    }

    for (const g of galeries.values()) if (Math.abs(g.X - camX) < vue.W / 2 + vue.demiL * 1.2) dessinerGalerie(g, dt);
    const haut = mix(hauteurMineur(a.h), hauteurMineur(b.h), u);
    dessinerJoueur("toi", camX + mix(a.ecart.toi, b.ecart.toi, u), haut, elan, dt);
    dessinerJoueur("adv", camX + mix(a.ecart.adv, b.ecart.adv, u), haut, elan, dt);
    if (nain) {
      joieNain = Math.max(0, joieNain - dt);
      const dit = parle > temps;
      debout(nain, NAIN, camX, haut * PETIT, elan, {
        qui: "nain",
        phase: 0.7,
        lacet: calme ? 0 : Math.sin(temps * 0.8) * 0.1,
        saut: joieNain > 0 && !calme ? Math.abs(Math.sin(joieNain * 7)) * 0.28 : 0,
        ecrase: dit && !calme ? Math.abs(Math.sin(temps * 11)) * 0.03 : 0,
        parle: dit,
      });
    }
    dessinerVols(b.toit, dt);
    lampes.sort((p, q) => Math.abs(p.x - camX) - Math.abs(q.x - camX));
    m3.dessiner({
      camera: { x: camX, y: 0, demiL: vue.demiL, demiH: vue.demiH, plan: FACE, oeil: [camX + regard * 0.8, sol + 2.1, 20] },
      ambiance: { fond: ton.map((v) => Math.sqrt(v * 0.7)) as P3, loin: ton.map((v) => v * 0.25) as P3, brume: [-20, -40], lumSoleil: [1.3, 1.24, 1.12], ciel: [0.7, 0.72, 0.78], sol: [0.5, 0.46, 0.44] },
      objets,
      images: [],
      figurines,
      ronds,
      lampes,
      t: temps,
    });
  }

  return {
    suivre,
    filer,
    eclater,
    verser,
    plomber,
    piocher,
    feter,
    humeur,
    parler: (s: number) => void (parle = temps + s),
    regarder: (x: number) => void (vaRegarder = calme ? 0 : x),
    /** Ce qu'il reste de mèche, de 1 à 0. */
    bruler(reste: number, allumee: boolean) {
      if (meche.file) return;
      meche.reste = reste;
      meche.allumee = allumee;
    },
    /** Le haut de la tête des joueurs au-dessus du sol, en pixels, dans une galerie de cette hauteur. */
    teteDans(hauteur: number) {
      const U = vue.L / (vue.demiL * 2);
      return hauteurMineur(hauteur / U) * U;
    },
    pret: async (figurines: string[]) => void (await Promise.all([NAIN, ...figurines.map((f) => (estAnimable(f) ? f : FIGURINE_BASE))].map(charger))),
    avancer(dt: number) {
      temps += dt;
      pasDe += dt;
    },
    dessiner,
    taille,
    perdue: m3.perdue,
    detruire() {
      arret.abort();
      m3.detruire();
    },
  };
}
