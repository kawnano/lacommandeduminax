/** Le chantier : le carré de terre, l'objet qui y dort, l'outil sous le doigt, le campement et le désert. */
import { echelle, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { Ambiance, Envoi, Objet, PanneauPose, PleinJour } from "@/components/jeux/plein-jour/moteur";
import { ecrire } from "@/components/jeux/plein-jour/panneaux";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { borne, calme, doux, lisse } from "../commun/kit";
import type { Cadre } from "../commun/plateau";
import * as bruits from "./bruits";
import * as C from "./camp";
import { tourX } from "./formes";
import { FICHES } from "./objets";
import { creerPoussiere } from "./poussiere";
import { bruit, couleurTerre, creerTerrain, surface, type Rectangle } from "./terrain";
import type { NomObjet } from "./textes";
import { PAS, rendreVivante, type Vivante } from "./vivante";

export type Format = "haut" | "large";
export const SOIR: Ambiance = {
  soleil: [-0.86, 0.56, 0.22],
  cSoleil: [2.35, 1.72, 1.08],
  ciel: [0.4, 0.42, 0.55],
  sol: [0.42, 0.28, 0.18],
  brume: [0.74, 0.38, 0.17],
  densite: 0.011,
  haut: [0.5, 0.2, 0.19],
  bas: [1.0, 0.54, 0.19],
  montee: 1.5,
};
const CARRES: Record<Format, Rectangle> = { haut: { a: 2.75, b: 4.45 }, large: { a: 4.8, b: 2.95 } };
export const CADRES: Record<Format, { creuse: Partial<Cadre>; expert: Partial<Cadre>; arrivee: Partial<Cadre> }> = {
  haut: {
    creuse: { cible: [0, -0.1, -0.35], lacet: 0, pente: 0.98, demiL: 2.98, demiH: 4.1, fov: 0.5, vite: 3 },
    expert: { cible: [0.1, 2.0, 0], lacet: 0.1, pente: 0.1, demiL: 2.15, demiH: 2.6, fov: 0.5, vite: 2.6 },
    arrivee: { cible: [0, 1.6, -2], lacet: 0.25, pente: 0.24, demiL: 4.6, demiH: 4.5, fov: 0.5 },
  },
  large: {
    creuse: { cible: [0.15, -0.1, -0.5], lacet: 0, pente: 0.86, demiL: 6.75, demiH: 3.55, fov: 0.46, vite: 3 },
    expert: { cible: [-0.2, 2.1, 0], lacet: 0.16, pente: 0.08, demiL: 3.1, demiH: 2.15, fov: 0.46, vite: 2.6 },
    arrivee: { cible: [0, 1.8, -2], lacet: 0.3, pente: 0.16, demiL: 8, demiH: 4.4, fov: 0.46 },
  },
};
/** Où flotte L'IA. */
export const PLACES_IA: Record<Format, { creuse: P3; expert: P3 }> = {
  haut: { creuse: [1.35, 0.75, -5.35], expert: [1.25, 0.45, 1.1] },
  large: { creuse: [5.2, 0.55, -1.9], expert: [1.75, 0.8, 0.5] },
};
const CENTRES: Record<Format, P3> = { haut: [-0.25, 3.25, 0], large: [-1.55, 2.25, 0] };
const SOUS = 0.3;

type Pierre = { x: number; y: number; z: number; r: number; k: number; vx: number; vy: number; vz: number; tourne: number; libre: boolean; pose: boolean };

export function creerChantier(moteur: PleinJour, gl: WebGL2RenderingContext) {
  const terrain = creerTerrain(gl);
  const poussiere = creerPoussiere(moteur, gl);
  const mailles = {
    desert: moteur.mailler(C.desert()),
    cordes: { haut: moteur.mailler(C.cordage(CARRES.haut)), large: moteur.mailler(C.cordage(CARRES.large)) },
    truelle: moteur.mailler(C.truelle()),
    pinceau: moteur.mailler(C.pinceau()),
    seaux: [moteur.mailler(C.seau("#d9432f")), moteur.mailler(C.seau("#2f7f86"))],
    tamis: moteur.mailler(C.tamis()),
    caisse: moteur.mailler(C.caisse()),
    tente: moteur.mailler(C.tente()),
    pancarte: moteur.mailler(C.pancarte()),
    chevalet: moteur.mailler(C.chevalet()),
    cailloux: [0, 1, 2, 3, 4].map((k) => moteur.mailler(C.caillou(k))),
    bus: moteur.mailler(C.vieuxBus()),
    lampe: moteur.mailler(C.lampadaire()),
    but: moteur.mailler(C.but()),
    monolithe: moteur.mailler(C.monolithe()),
  };
  // --- Ce qui est écrit ---
  const titre = moteur.panneau(1024, 380);
  const numeros = [1, 2, 3, 4].map(() => moteur.panneau(128, 128));
  const ecrireTout = () => {
    titre.g.clearRect(0, 0, 1024, 380);
    ecrire(titre.g, "FOUILLES", { x: 30, y: 14, l: 964, h: 180, police: "800 $ Chiffres, sans-serif", max: 200, couleur: "#4a2a12" });
    ecrire(titre.g, "3026", { x: 30, y: 176, l: 964, h: 200, police: "800 $ Chiffres, sans-serif", max: 220, couleur: "#a3281a" });
    titre.maj();
    numeros.forEach((p, i) => {
      p.g.clearRect(0, 0, 128, 128);
      ecrire(p.g, String(i + 1), { x: 0, y: 4, l: 128, h: 124, police: "800 $ Chiffres, sans-serif", max: 118, couleur: "#2d1c08" });
      p.maj();
    });
  };
  ecrireTout();
  void document.fonts.load('800 60px "Chiffres"').then(ecrireTout, () => {});

  let format: Format = "haut";
  let nom: NomObjet = "ballon";
  let objet: Vivante | null = null;
  const objets = new Map<NomObjet, { vivante: Vivante; propre: Uint8Array; salete: Float32Array }>();
  let enterre: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  let phase: "terre" | "leve" | "parti" = "terre";
  let sorti = 0; // secondes depuis que l'objet se lève
  let touche = false;
  let secousse = 0;
  /** Combien de temps on a frotté : sans rien trouver, puis depuis qu'on a touché l'objet. */
  let frotte = 0;
  let pierres: Pierre[] = [];
  const outil = { x: 0.6, y: 0.6, z: 1, vx: 0, vz: 0, appuye: false, pose: 0, vu: 1, quoi: 0, penche: 0, demo: 0 };
  let but: { x: number; z: number } | null = null;

  /** La saleté d'un objet : chaque sommet a la sienne ; le pinceau l'enlève. */
  function charger(n: NomObjet) {
    let o = objets.get(n);
    if (!o) {
      const { sommets, indices } = FICHES[n].modele().emballer();
      o = { propre: sommets.slice(), vivante: rendreVivante(gl, sommets, indices), salete: new Float32Array(sommets.length / PAS) };
      objets.set(n, o);
    }
    return o;
  }
  function salir(de: number, a: number) {
    const { propre, vivante, salete } = objets.get(nom)!;
    for (let i = de; i < a; i++) {
      const o = i * PAS;
      const s = salete[i];
      for (let c = 0; c < 3; c++) vivante.c[o + 16 + c] = propre[o + 16 + c] + ([186, 122, 66][c] - propre[o + 16 + c]) * s * 0.82;
      vivante.c[o + 19] = propre[o + 19] * (1 - s * 0.9);
      vivante.c[o + 20] = propre[o + 20] * (1 - s);
    }
    vivante.envoyer(de, a);
  }
  const couche = (y: number): Matrice => {
    const f = FICHES[nom];
    return suite(translation(enterre.x, y, enterre.z), tourY(f.ry), tourZ(f.rz), tourX(f.rx), echelle(f.e));
  };
  /** L'objet : couché dans sa terre, puis levé, redressé, et qui tourne. */
  function pose(t: number): Matrice {
    if (phase === "terre") return couche(enterre.y);
    const f = FICHES[nom];
    const [cx, cy, cz] = CENTRES[format];
    const s = Math.max(0, sorti - 0.55);
    const k = lisse(s / 1.5);
    const elan = Math.sin(borne(s / 1.5) * Math.PI) * 0.35;
    const tremble = sorti < 0.75 ? Math.sin(sorti * 70) * 0.035 * Math.min(1, sorti * 4) : 0;
    const ry = f.ry * (1 - k) + (calme ? 0.35 : k * (0.35 + s * 0.55));
    return suite(translation(enterre.x + (cx - enterre.x) * k + tremble, enterre.y + (cy - enterre.y) * k + elan + Math.min(0.1, sorti * 0.2) * (1 - k) + (calme ? 0 : Math.sin(t * 1.4) * 0.06 * k), enterre.z + (cz - enterre.z) * k), tourX(0.1 * k), tourY(ry), tourZ(f.rz * (1 - k)), tourX(f.rx * (1 - k)), echelle(f.e * (1 - 0.1 * k)));
  }

  const reglerFormat = (f: Format) => void (format = f);
  /** Un nouveau trou, avec cet objet dedans. */
  function ouvrir(n: NomObjet, f: Format) {
    nom = n;
    format = f;
    const o = charger(n);
    objet = o.vivante;
    phase = "terre";
    sorti = 0;
    touche = false;
    frotte = 0;
    but = null;
    outil.demo = 0;
    outil.quoi = 0;
    outil.appuye = false;
    outil.vu = 1;
    [outil.x, outil.z] = f === "haut" ? [1.3, 1.9] : [2.6, 1.2];
    outil.y = 0.8;
    poussiere.vider();
    terrain.neuf(CARRES[f]);
    const h = (a: number) => (Math.random() - 0.5) * a;
    enterre = f === "haut" ? { x: h(0.3), y: 0, z: -0.3 + h(1.6) } : { x: h(3), y: 0, z: -0.1 + h(0.5) };
    enterre.y = terrain.enterrer(FICHES[n].modele(), couche(0), SOUS);
    for (let i = 0; i < o.salete.length; i++) o.salete[i] = 0.55 + bruit(o.vivante.f[i * 6] * 4 + 9, o.vivante.f[i * 6 + 1] * 4 + o.vivante.f[i * 6 + 2] * 3) * 0.6;
    for (let i = 0; i < o.salete.length; i++) o.salete[i] = Math.min(1, o.salete[i]);
    salir(0, o.salete.length);
    // Des pierres dans la terre, à toutes les profondeurs, jamais sur l'objet.
    pierres = [];
    const { a, b } = CARRES[f];
    for (let i = 0; pierres.length < 15 && i < 90; i++) {
      const [x, z] = [h(a * 1.8), h(b * 1.8)];
      if (Math.hypot(x - enterre.x, z - enterre.z) < 1.75) continue;
      const y = pierres.length < 6 ? surface(x, z) - 0.02 : -0.12 - Math.random() * 0.5;
      pierres.push({ x, y, z, r: Math.random() * 6, k: pierres.length % 5, vx: 0, vy: 0, vz: 0, tourne: 0, libre: false, pose: false });
    }
  }

  /** Où est le doigt, sur la terre. */
  function viser(px: number, py: number): { x: number; z: number } {
    let [x, z] = [outil.x, outil.z];
    let y = -0.1;
    for (let i = 0; i < 9; i++) {
      const p = moteur.projeter([x, y, z]);
      const e = 0.02;
      const a = moteur.projeter([x + e, y, z]);
      const b = moteur.projeter([x, y, z + e]);
      const [ax, ay, bx, by] = [(a.x - p.x) / e, (a.y - p.y) / e, (b.x - p.x) / e, (b.y - p.y) / e];
      const D = ax * by - bx * ay || 1;
      const [ex, ey] = [px - p.x, py - p.y];
      x = borne(x + borne((ex * by - bx * ey) / D, -3, 3), -8, 8);
      z = borne(z + borne((ax * ey - ex * ay) / D, -3, 3), -8, 8);
      if (i > 3) y = terrain.toucher(x, z);
    }
    return { x, z };
  }

  /** Un coup de l'outil en x, z, en allant vers vx, vz. */
  function frapper(x: number, z: number, vx: number, vz: number, fort = 1) {
    const brosse = outil.quoi > 0.5;
    const vite = Math.hypot(vx, vz) || 1;
    const [dx, dz] = [vx / vite, vz / vite];
    const prof = terrain.profondeur(x, z);
    const { volume, nouvelles } = terrain.creuser(x, z, brosse ? 0.74 : 0.68, (brosse ? 0.085 : 0.105) * fort, dx, dz, brosse ? 0 : 0.022);
    const y = terrain.toucher(x, z);
    const nb = Math.min(5, volume * (brosse ? 26 : 60) + Math.random() * 0.6) | 0;
    for (let i = 0; i < nb; i++) {
      const a = Math.random() * 6.28;
      const f = 0.6 + Math.random() * 1.7;
      poussiere.motte(x + Math.cos(a) * 0.35, y + 0.12, z + Math.sin(a) * 0.35, dx * 1.7 + Math.cos(a) * f, 2 + Math.random() * 2.6, dz * 1.7 + Math.sin(a) * f, (brosse ? 0.07 : 0.1) + Math.random() ** 2 * (brosse ? 0.13 : 0.3), couleurTerre(prof + Math.random() * 0.15));
    }
    if (volume > 0.004 && Math.random() < (brosse ? 0.55 : 0.3)) poussiere.bouffee(x + dx * 0.3, y + 0.25, z + dz * 0.3, brosse ? 1.5 : 1.2, brosse ? 0.55 : 0.42, 1, dx * 1.2 + (Math.random() - 0.5), 0.5 + Math.random() * 0.4, dz * 1.2 + (Math.random() - 0.5));
    // Le pinceau nettoie l'objet là où il passe.
    const o = objets.get(nom)!;
    if (brosse || nouvelles) {
      const M = couche(enterre.y);
      let [de, a] = [1e9, 0];
      for (let i = 0; i < o.salete.length; i++) {
        if (o.salete[i] <= 0) continue;
        const [px, py, pz] = [o.vivante.f[i * 6], o.vivante.f[i * 6 + 1], o.vivante.f[i * 6 + 2]];
        const wx = M[0] * px + M[4] * py + M[8] * pz + M[12] - x;
        const wz = M[2] * px + M[6] * py + M[10] * pz + M[14] - z;
        const d = Math.hypot(wx, wz) / 0.72;
        if (d > 1) continue;
        o.salete[i] = Math.max(0, o.salete[i] - 0.17 * (1 - d * d));
        de = Math.min(de, i);
        a = Math.max(a, i + 1);
      }
      if (a > de) salir(de, a);
    }
    if (volume > 0.0015 || terrain.affleure(x, z)) (brosse ? bruits.pinceau : bruits.truelle)(vite);
    for (const p of pierres)
      if (!p.libre && Math.hypot(p.x - x, p.z - z) < 0.75 && terrain.hauteur(p.x, p.z) < p.y - 0.02) {
        p.libre = true;
        const s = Math.sign(p.x) || 1;
        Object.assign(p, { vx: s * (1.4 + Math.random() * 1.4), vy: 3.6 + Math.random() * 1.4, vz: (Math.random() - 0.4) * 1.6, tourne: 6 + Math.random() * 6 });
        bruits.caillou();
      }
    return nouvelles;
  }

  return {
    ouvrir,
    reglerFormat,
    format: () => format,
    terrain,
    outil,
    phase: () => phase,
    /** Le doigt appuie ou glisse ; hors de la terre, rien. */
    frotter(px: number, py: number, debut = false) {
      if (phase !== "terre") return;
      const p = viser(px, py);
      but = p;
      outil.demo = 9;
      if (debut) {
        outil.x = p.x;
        outil.z = p.z;
      }
      outil.appuye = true;
    },
    survoler(px: number, py: number) {
      if (phase !== "terre" || outil.appuye) return;
      if (outil.demo > 2) but = viser(px, py);
    },
    lacher: () => void ((outil.appuye = false), (outil.pose = 0)),
    /** Au clavier : l'outil avance d'un pas et creuse. */
    pousser(dx: number, dz: number) {
      if (phase !== "terre") return;
      outil.demo = 9;
      outil.appuye = true;
      const { a, b } = CARRES[format];
      but = { x: borne((but?.x ?? outil.x) + dx, -a, a), z: borne((but?.z ?? outil.z) + dz, -b, b) };
    },
    /** Rend ce qui vient d'arriver : premier contact, ou objet dégagé. */
    pas(dt: number, t: number): "contact" | "degage" | "cherche" | null {
      let quoi: "contact" | "degage" | "cherche" | null = null;
      if (phase === "terre") {
        // Au début, l'outil montre le geste tout seul.
        if (outil.demo < 2.4) {
          outil.demo += dt;
          const u = outil.demo - 0.9;
          const [cx, cz] = format === "haut" ? [0.9, 2.5] : [2.7, 1.3];
          if (u > 0 && u < 1.3) {
            but = { x: cx + Math.sin(u * 7.2) * 0.75, z: cz + 0.35 - u * 0.5 };
            outil.appuye = true;
          } else if (u >= 1.3) {
            outil.appuye = false;
            but = { x: cx + 0.5, z: cz };
          } else but = { x: cx, z: cz + 0.35 };
        }
        const [ax, az] = [outil.x, outil.z];
        if (but) {
          const v = outil.appuye ? 26 : 9;
          outil.x = doux(outil.x, but.x, dt, v);
          outil.z = doux(outil.z, but.z, dt, v);
        }
        const [mx, mz] = [outil.x - ax, outil.z - az];
        const long = Math.hypot(mx, mz);
        outil.vx = doux(outil.vx, mx / Math.max(dt, 1e-3), dt, 12);
        outil.vz = doux(outil.vz, mz / Math.max(dt, 1e-3), dt, 12);
        let apparu = 0;
        if (outil.appuye && terrain.dedans(outil.x, outil.z)) {
          outil.pose += long;
          const n = Math.min(7, Math.floor(outil.pose / 0.13));
          outil.pose -= n * 0.13;
          for (let i = 0; i < n; i++) {
            const u = (i + 1) / n;
            apparu += frapper(ax + mx * u, az + mz * u, outil.vx, outil.vz);
          }
        }
        if (apparu && !touche && terrain.degage() > 0.015) {
          touche = true;
          frotte = 0;
          secousse = 1;
          bruits.choc(FICHES[nom].matiere);
          for (let i = 0; i < 5; i++) poussiere.bouffee(outil.x + (Math.random() - 0.5) * 0.8, outil.y + 0.2, outil.z + (Math.random() - 0.5) * 0.8, 1.4, 0.6);
          quoi = "contact";
        } else if (apparu > 6 && Math.random() < 0.12) bruits.choc(FICHES[nom].matiere, 0.35);
        if (outil.appuye && outil.demo >= 9) {
          const avant = frotte;
          frotte += dt;
          if (!touche && Math.floor(avant / 7) < Math.floor(frotte / 7)) quoi = "cherche";
        }
        outil.quoi = doux(outil.quoi, touche ? 1 : 0, dt, 7);
        // Plus on a frotté, moins on est exigeant : jamais de dernier grain introuvable.
        if (terrain.degage() > borne(0.77 - (frotte - 10) * 0.025, 0.4, 0.77) && touche) {
          phase = "leve";
          quoi = "degage";
          outil.appuye = false;
          bruits.lever();
          secousse = 1;
        }
        const h = terrain.toucher(outil.x, outil.z);
        outil.y = doux(outil.y, h + (outil.appuye ? 0.02 : 0.45 + (calme ? 0 : Math.sin(t * 2.2) * 0.06)), dt, 16);
      } else {
        const avant = sorti;
        sorti += dt;
        outil.vu = Math.max(0, outil.vu - dt * 3);
        if (sorti < 0.75) for (let i = 0; i < 3; i++) {
          const a = Math.random() * 6.28;
          const r = 0.7 + Math.random() * 0.7;
          poussiere.motte(enterre.x + Math.cos(a) * r, -0.4, enterre.z + Math.sin(a) * r, Math.cos(a) * 1.4, 2 + Math.random() * 3, Math.sin(a) * 1.4, 0.08 + Math.random() * 0.2, couleurTerre(0.3 + Math.random() * 0.7));
        }
        if (avant < 0.55 && sorti >= 0.55) {
          terrain.empreinte();
          for (let i = 0; i < 9; i++) poussiere.bouffee(enterre.x + (Math.random() - 0.5) * 2.4, -0.1, enterre.z + (Math.random() - 0.5) * 2.4, 2.2, 0.6, 1.5);
        }
        // La terre qui restait dessus tombe pendant qu'il monte.
        const o = objets.get(nom)!;
        if (sorti > 0.5 && sorti < 3.4) {
          const M = pose(t);
          let reste = 0;
          for (let i = 0; i < o.salete.length; i++) if (o.salete[i] > 0) {
            o.salete[i] = Math.max(0, o.salete[i] - dt * (0.25 + bruit(o.vivante.f[i * 6] * 3, o.vivante.f[i * 6 + 1] * 3) * 0.9));
            reste++;
          }
          if (reste) salir(0, o.salete.length);
          const nb = Math.random() < (3 - sorti) / 2.6 ? 2 : 0;
          for (let i = 0; i < nb; i++) {
            const k = Math.floor(Math.random() * o.salete.length);
            const [x, y, z] = [o.vivante.f[k * 6], o.vivante.f[k * 6 + 1], o.vivante.f[k * 6 + 2]];
            poussiere.motte(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14], (Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8, 0.07 + Math.random() * 0.15, couleurTerre(0.2 + Math.random() * 0.6), 1.6);
          }
        }
      }
      for (const p of pierres) if (p.libre && !p.pose) {
        p.vy -= 11 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.r += p.tourne * dt;
        const sol = terrain.hauteur(p.x, p.z) + 0.06;
        if (p.y < sol && p.vy < 0) {
          p.y = sol;
          p.vy = -p.vy * 0.35;
          p.vx *= 0.6;
          p.vz *= 0.6;
          p.tourne *= 0.5;
          if (Math.abs(p.vy) < 0.5) p.pose = true;
        }
      }
      secousse = Math.max(0, secousse - dt * 3);
      terrain.reposer();
      poussiere.pas(dt, (x, z) => (Math.abs(x) < 5.1 && Math.abs(z) < 5.1 ? terrain.hauteur(x, z) : C.dune(x, z)));
      return quoi;
    },
    /** L'objet est parti au musée. */
    emporter: () => void (phase = "parti"),
    /** De quel côté chercher, quand on creuse à côté. */
    indice() {
      const [dx, dz] = [enterre.x - outil.x, enterre.z - outil.z];
      if (Math.hypot(dx, dz) < 1.2) return "Plus profond.";
      return Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? "Plus à gauche." : "Plus à droite.") : dz < 0 ? "Plus haut." : "Plus bas.";
    },
    degage: () => terrain.degage(),
    touche: () => touche,
    /** De combien la caméra tremble. */
    secousse: () => (calme ? 0 : secousse),
    enterre: () => enterre,
    vers: () => ({ x: phase === "terre" ? outil.x : CENTRES[format][0], z: phase === "terre" ? outil.z : 0 }),
    dessin(t: number, vue: { lacet: number; pente: number }): { objets: Objet[]; panneaux: PanneauPose[] } {
      const { a, b } = CARRES[format];
      const L = format === "large";
      const o: Objet[] = [{ maille: mailles.desert }, { maille: terrain.maille }, { maille: mailles.cordes[format] }];
      const mettre = (maille: Envoi, x: number, y: number, z: number, ry = 0, e = 1, incline: Matrice | null = null) => o.push({ maille, M: suite(translation(x, y, z), tourY(ry), ...(incline ? [incline] : []), echelle(e)) });
      const panneaux: PanneauPose[] = [];
      // Le campement. Rien ne passe devant la terre.
      const T = L ? { x: -4.6, z: -7.4, r: 0.5 } : { x: -3.7, z: -9.4, r: 0.42 };
      mettre(mailles.tente, T.x, C.dune(T.x, T.z), T.z, T.r, 1.15);
      const P = L ? { x: 0.3, z: -4.35, r: 0.03, e: 0.92 } : { x: -0.95, z: -5.75, r: 0.12, e: 0.94 };
      mettre(mailles.pancarte, P.x, -0.12, P.z, P.r, P.e);
      panneaux.push({ p: titre, M: suite(translation(P.x, -0.12, P.z), tourY(P.r), echelle(P.e), translation(0, 1.42, 0.075), echelle(2.75, 1.02, 1)) });
      if (L) {
        mettre(mailles.seaux[0], -a - 0.95, 0, -0.5, 0.6);
        mettre(mailles.seaux[1], -a - 1.05, 0.0, 0.75, 1.9, 0.92);
        mettre(mailles.tamis, -a - 1.5, 0, -2.1, 0.4);
        mettre(mailles.caisse, a + 1.15, 0, -3.5, -0.35, 1.05);
        mettre(mailles.caisse, a + 2.7, C.dune(a + 2.7, -4.2), -4.2, 0.5, 1.05);
        mettre(mailles.seaux[0], 3.6, 0, -4.5, 2.6, 0.9);
      } else {
        mettre(mailles.caisse, 2.7, C.dune(2.7, -7.4), -7.4, -0.35, 1.05);
        mettre(mailles.seaux[0], -a - 0.75, 0, -4.2, 0.6, 0.9);
        mettre(mailles.seaux[1], a + 0.8, 0, 1.2, 0.8, 0.9);
        mettre(mailles.tamis, -a - 0.95, 0, 2.6, 0.4, 0.95);
        mettre(mailles.seaux[0], -1.6, 0, b + 0.85, 1.4, 0.9);
      }
      const reperes: [number, number, number][] = L ? [[-a + 0.7, b + 0.42, 0.1], [1.5, b + 0.42, -0.08], [-a - 0.5, -b - 0.1, 0.5], [a + 0.5, b - 0.3, -0.2]] : [[-a + 0.5, b + 0.45, 0.1], [a - 0.6, b + 0.45, -0.12], [-a - 0.35, 0.4, 0.5], [a + 0.3, -2.4, -0.4]];
      reperes.forEach(([x, z, r], i) => {
        mettre(mailles.chevalet, x, 0, z, r, 0.95);
        panneaux.push({ p: numeros[i], M: suite(translation(x, 0, z), tourY(r), echelle(0.95), tourX(-0.35), translation(0, 0.225, 0.074), echelle(0.34)) });
      });
      // Notre époque, au loin.
      mettre(mailles.bus, L ? -13 : -7.5, C.dune(L ? -13 : -7.5, -21) - 0.55, -21, 0.5, 1, suite(tourZ(-0.2), tourX(0.16)));
      mettre(mailles.lampe, L ? 5.5 : 3.4, C.dune(L ? 5.5 : 3.4, -17) - 0.6, -17, 2.7, 0.9, tourZ(0.2));
      mettre(mailles.but, L ? 14 : 7.8, C.dune(L ? 14 : 7.8, -20) - 0.1, -20, -0.45, 1, tourZ(-0.08));
      mettre(mailles.monolithe, L ? 1 : -0.4, C.dune(L ? 1 : -0.4, -38) - 1.2, -38, 0.15, 1.25, suite(tourZ(-0.1), tourX(-0.08)));
      for (const p of pierres) mettre(mailles.cailloux[p.k], p.x, p.y, p.z, p.r, 1, p.libre ? tourX(p.r) : null);
      if (objet && phase !== "parti") o.push({ maille: objet, M: pose(t) });
      if (outil.vu > 0.02) {
        // Le manche penche vers la droite et s'incline avec le geste.
        outil.penche = doux(outil.penche, borne(outil.vx * 0.07, -0.5, 0.5), 0.03, 6);
        const change = 1 - Math.abs(outil.quoi * 2 - 1);
        const quoi = outil.quoi > 0.5 ? mailles.pinceau : mailles.truelle;
        const vibre = outil.appuye ? Math.sin(t * 26) * 0.05 : 0;
        o.push({ maille: quoi, M: suite(translation(outil.x, outil.y + change * 0.0, outil.z), tourY(outil.quoi > 0.5 ? 0.25 : 0.5), tourZ(-0.62 + outil.penche + vibre), tourX(-0.42 - borne(outil.vz * 0.04, -0.3, 0.3)), echelle(1.12 * outil.vu * (1 - change * 0.55))) });
      }
      panneaux.push(...poussiere.panneaux(vue));
      o.push(...poussiere.mottes());
      return { objets: o, panneaux };
    },
  };
}
export type Chantier = ReturnType<typeof creerChantier>;
