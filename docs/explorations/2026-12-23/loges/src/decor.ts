/** La loge à l'écran : modèle chaque objet une seule fois, le pose, le fait bouger, allume ses lampes et ses écrans. */
import { appliquer, echelle, mul, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { parId } from "./catalogue";
import { creerEcrans } from "./ecrans";
import type { Bouge, Meuble, P3 } from "./format";
import { COTES, longueurMur, matriceBouge, meubleDe, poseDe, repereMur, SALLE, type Cote, type Heure, type Loge, type Objet as Pose, type Pose3d } from "./monde";
import type { Envoi, Halo, Image3d, Lampe, Moteur, Objet, PoseFigurine, Scene } from "./moteur";
import { MURS, socle, SOLS } from "./piece";
import { chargerPieces, mouvoir, RIGIDE, TAILLE, type ModelePieces } from "./pieces";
import { Volume } from "./volume";

type Maillage = { corps: Envoi; verre?: Envoi; parties: Envoi[]; triangles: number; /** Un meuble rare : son modèle, une fois chargé. */ modele?: ModelePieces };
/** Un objet vivant : sa place suit celle de la loge avec un peu de retard, comme si on le portait. */
export type Vivant = {
  o: Pose;
  m: Meuble;
  maille: Maillage | null;
  but: Pose3d;
  x: number;
  y: number;
  z: number;
  ry: number;
  leve: number;
  penche: [number, number];
  /** Sa taille : 0 avant d'arriver, 1 posé. */
  e: number;
  ve: number;
  /** Quand il arrive (secondes), pour qu'ils arrivent l'un après l'autre. */
  quand: number;
  /** Il s'en va. */
  part: boolean;
  allume: number;
  depuis: number;
  occupe: boolean;
  /** On vient de le toucher : il se secoue. */
  secoue: number;
  choisi: number;
  alerte: number;
  tenu: boolean;
  parties: Required<Bouge>[];
  M: Matrice;
};

/** La lumière selon l'heure : le jour au soleil, à l'ombre, et ce qui reste des lampes. */
export const HEURES: Record<Heure, { clair: P3; sombre: P3; lampes: number; halo: number }> = {
  jour: { clair: [1.05, 1.0, 0.93], sombre: [0.62, 0.64, 0.74], lampes: 0.32, halo: 0.12 },
  soir: { clair: [0.98, 0.62, 0.42], sombre: [0.42, 0.34, 0.46], lampes: 0.75, halo: 0.26 },
  nuit: { clair: [0.31, 0.36, 0.6], sombre: [0.17, 0.19, 0.36], lampes: 1, halo: 0.36 },
};
/** Ce qui tremble comme une flamme. */
const FLAMMES = new Set(["cheminee", "bazar-cheminee-noel", "chandelier", "lustre", "lanterne-mine"]);
const ZERO: Required<Bouge> = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, e: 1 };
const vers = (a: number, b: number, k: number) => a + (b - a) * k;
const versAngle = (a: number, b: number, k: number) => a + (((((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * k;
export const estAllume = (o: Pose, m = meubleDe(o)) => (m.allume ?? !!m.lampe) !== !!o.e;

export type Decor = ReturnType<typeof creerDecor>;
export function creerDecor(moteur: Moteur, calme: boolean) {
  const mailles = new Map<string, Maillage>();
  const pieces = new Map<string, Envoi>();
  const vivants = new Map<number, Vivant>();
  const ecrans = creerEcrans(moteur);
  const visibles: Record<Cote, number> = { fond: 1, gauche: 1, droite: 0 };
  let loge: Loge | null = null;
  let version = 0;
  let traces = "";
  let teinte = { ...HEURES.jour, clair: [...HEURES.jour.clair] as P3, sombre: [...HEURES.jour.sombre] as P3 };
  let premier = true;

  const cle = (m: Meuble, c: number) => `${m.id}|${m.couleurs ? c % m.couleurs.length : 0}`;
  /** Les modèles des meubles rares arrivent par le réseau : ils se posent quand ils sont là. */
  const modeles = new Map<string, Promise<void>>();
  function rare(m: Meuble) {
    let p = modeles.get(m.id);
    if (!p) {
      p = chargerPieces(moteur, m.fichier!).then((modele) => {
        mailles.set(cle(m, 0), { corps: moteur.mailler(new Volume(), { ao: false }), parties: [], triangles: modele.nb / 3, modele });
      });
      p.catch(() => modeles.delete(m.id));
      modeles.set(m.id, p);
    }
    return p;
  }
  function maillage(m: Meuble, c = 0): Maillage {
    const k = cle(m, c);
    let r = mailles.get(k);
    if (r) return r;
    const teintes = m.couleurs?.[c % m.couleurs.length] ?? [];
    const v = new Volume();
    m.corps(v, teintes);
    const corps = moteur.mailler(v, { sol: m.pose !== "mur" && m.pose !== "plafond" });
    let verre: Envoi | undefined;
    if (m.verre) {
      const w = new Volume();
      m.verre(w, teintes);
      verre = moteur.mailler(w, { ao: false });
    }
    const parties = (m.parties ?? []).map((p) => {
      const w = new Volume();
      p.faire(w, teintes);
      return moteur.mailler(w, { sol: false });
    });
    mailles.set(k, (r = { corps, verre, parties, triangles: (corps.nb + (verre?.nb ?? 0) + parties.reduce((s, p) => s + p.nb, 0)) / 3 }));
    return r;
  }
  function piece(k: string, faire: (v: Volume) => void) {
    let r = pieces.get(k);
    if (!r) {
      const v = new Volume();
      faire(v);
      pieces.set(k, (r = moteur.mailler(v, { ao: false })));
    }
    return r;
  }

  /** Accorde ce qu'on voit à la loge. `arrivee` : les objets arrivent l'un après l'autre. */
  function poser(l: Loge, t: number, arrivee = false) {
    loge = l;
    const par = new Map(l.objets.map((o) => [o.i, o]));
    for (const v of vivants.values()) if (!par.has(v.o.i)) v.part = true;
    let rang = 0;
    for (const o of l.objets) {
      const m = meubleDe(o);
      const but = poseDe(l, o, par);
      let v = vivants.get(o.i);
      if (!v || v.m !== m) {
        v = {
          o, m, but, maille: null, x: but.x, y: but.y, z: but.z, ry: but.ry, leve: 0, penche: [0, 0], e: calme ? 1 : 0, ve: 0,
          quand: arrivee ? t + 0.05 * rang++ : t, part: false, allume: estAllume(o, m) ? 1 : 0, depuis: 0, occupe: false, secoue: 0, choisi: 0, alerte: 0, tenu: false,
          parties: (m.parties ?? []).map(() => ({ ...ZERO })), M: translation(0, 0, 0),
        };
        vivants.set(o.i, v);
      } else if (cle(m, v.o.c ?? 0) !== cle(m, o.c ?? 0)) v.maille = null;
      v.o = o;
      v.but = but;
      v.part = false;
    }
    // Les traces : une ombre douce sous chaque meuble. Sans filtre de flou, que Safari n'a pas.
    const dessin = l.objets.filter((o) => !o.mur && o.sur === undefined && ["sol", "objet"].includes(meubleDe(o).pose));
    const empreinte = JSON.stringify(dessin.map((o) => [o.m, o.x, o.z, o.r]));
    if (empreinte !== traces) {
      traces = empreinte;
      const c = document.createElement("canvas");
      const u = 40;
      c.width = SALLE.l * u;
      c.height = SALLE.p * u;
      const g = c.getContext("2d")!;
      g.fillStyle = "#000";
      g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "lighter";
      g.shadowColor = "rgb(150 0 0)";
      g.shadowBlur = 11;
      g.shadowOffsetX = 4000;
      g.fillStyle = "#f00";
      for (const o of dessin) {
        const m = meubleDe(o);
        const p = par.get(o.i) && poseDe(l, o, par);
        if (!p) continue;
        g.save();
        g.translate((p.x + SALLE.l / 2) * u - 4000, (p.z + SALLE.p / 2) * u);
        g.rotate(-p.ry);
        g.fillRect((-m.l / 2 + 0.05) * u, (-m.p / 2 + 0.05) * u, (m.l - 0.1) * u, (m.p - 0.1) * u);
        g.restore();
      }
      moteur.traces(c);
    }
    version++;
  }

  /** Fait vivre le décor d'une image à l'autre. Renvoie faux tant que des objets restent à modeler. */
  /** Le mur qui porte un objet, directement ou par une étagère. */
  const murDe = (v: Vivant): Cote | undefined => v.o.mur ?? (v.o.sur !== undefined ? vivants.get(v.o.sur)?.o.mur : undefined);
  function vivre(dt: number, t: number, lacet: number) {
    if (!loge) return;
    const k = 1 - Math.exp(-dt * 16);
    const h = HEURES[loge.heure];
    const kh = premier || calme ? 1 : 1 - Math.exp(-dt * 3.2);
    premier = false;
    teinte = {
      clair: teinte.clair.map((v, i) => vers(v, h.clair[i], kh)) as P3,
      sombre: teinte.sombre.map((v, i) => vers(v, h.sombre[i], kh)) as P3,
      lampes: vers(teinte.lampes, h.lampes, kh),
      halo: vers(teinte.halo, h.halo, kh),
    };
    // Un mur qu'on verrait de dos s'enfonce dans le sol.
    const voir: Record<Cote, boolean> = { fond: true, gauche: lacet > -0.16, droite: lacet < 0.16 };
    for (const c of COTES) {
      const but = voir[c] ? 1 : 0;
      if (visibles[c] === but) continue;
      const q = calme ? but : vers(visibles[c], but, 1 - Math.exp(-dt * 9));
      visibles[c] = Math.abs(q - but) < 0.004 ? but : q;
      version++;
    }
    let budget = 9;
    for (const v of vivants.values()) {
      const avant = v.x + v.y * 7 + v.z * 13 + v.ry * 3 + v.e * 5 + v.leve;
      if (!v.maille && v.m.fichier && !mailles.has(cle(v.m, 0))) void rare(v.m);
      else if (!v.maille && t >= v.quand && budget > 0) {
        const d = performance.now();
        v.maille = maillage(v.m, v.o.c);
        budget -= performance.now() - d;
        version++;
      }
      if (v.part) {
        v.e = calme ? 0 : v.e - dt * 7;
        if (v.e <= 0) vivants.delete(v.o.i);
        version++;
        continue;
      }
      if (v.maille && v.e !== 1) {
        if (calme) v.e = 1;
        else {
          // Un ressort : l'objet arrive en grossissant, dépasse un peu, se pose.
          for (let r = Math.min(dt, 0.05); r > 0; r -= 0.008) {
            v.ve += ((1 - v.e) * 260 - v.ve * 19) * 0.008;
            v.e += v.ve * 0.008;
          }
          if (Math.abs(1 - v.e) < 0.002 && Math.abs(v.ve) < 0.02) [v.e, v.ve] = [1, 0];
        }
      }
      const [px, pz] = [v.x, v.z];
      const suivre = (a: number, b: number) => (Math.abs(a - b) < 0.0006 ? b : vers(a, b, k));
      v.x = suivre(v.x, v.but.x);
      v.y = suivre(v.y, v.but.y);
      v.z = suivre(v.z, v.but.z);
      v.ry = Math.abs(versAngle(v.ry, v.but.ry, 1) - v.ry) < 0.002 ? v.but.ry : versAngle(v.ry, v.but.ry, k);
      const porteur = v.o.sur !== undefined ? vivants.get(v.o.sur) : undefined;
      const leve = porteur ? porteur.leve : v.tenu ? 0.16 : 0;
      v.leve = Math.abs(v.leve - leve) < 0.001 ? leve : vers(v.leve, leve, k);
      // Porté, il se penche dans le sens du mouvement.
      const [ax, az] = v.tenu && !calme ? [Math.max(-0.2, Math.min(0.2, ((v.x - px) / Math.max(dt, 0.004)) * -0.05)), Math.max(-0.2, Math.min(0.2, ((v.z - pz) / Math.max(dt, 0.004)) * 0.05))] : [0, 0];
      v.penche = [Math.abs(v.penche[0]) < 0.0005 && !ax ? 0 : vers(v.penche[0], ax, k * 0.6), Math.abs(v.penche[1]) < 0.0005 && !az ? 0 : vers(v.penche[1], az, k * 0.6)];
      v.secoue = Math.max(0, v.secoue - dt * 2.2);
      v.choisi = v.choisi > 0 ? Math.max(0, v.choisi) : 0;
      v.allume = vers(v.allume, estAllume(v.o, v.m) ? 1 : 0, 1 - Math.exp(-dt * 12));
      if (v.occupe) v.depuis += dt;
      const etat = { allume: v.allume > 0.5, depuis: v.depuis, occupe: v.occupe || v.secoue > 0, t };
      v.m.parties?.forEach((p, i) => {
        const b = calme && !v.occupe ? p.bouger({ ...etat, t: 0 }) : p.bouger(etat);
        const q = v.parties[i];
        const kp = 1 - Math.exp(-dt * 20);
        for (const c of ["x", "y", "z", "e"] as const) q[c] = vers(q[c], b[c] ?? ZERO[c], kp);
        for (const c of ["rx", "ry", "rz"] as const) q[c] = versAngle(q[c], b[c] ?? 0, kp);
      });
      const cote = murDe(v);
      const mur = cote ? visibles[cote] : 1;
      const e = Math.max(0.001, v.e) * Math.max(0.001, mur);
      const s = v.secoue > 0 && !calme ? Math.sin((1 - v.secoue) * 34) * v.secoue * 0.05 : 0;
      v.M = suite(translation(v.x, v.y * mur + v.leve, v.z), tourZ(v.penche[0] + s), matriceBouge({ rx: v.penche[1] }), tourY(v.ry), echelle(e, e * (1 + s * 0.6), e));
      if (avant !== v.x + v.y * 7 + v.z * 13 + v.ry * 3 + v.e * 5 + v.leve || v.secoue > 0) version++;
    }
    ecrans.vivre(t, calme);
  }

  /** Tout ce que le moteur dessine de la loge. */
  function scene(t: number): Pick<Scene, "objets" | "verres" | "images" | "lampes" | "clair" | "sombre" | "version" | "figurines"> & { halos: Halo[] } {
    const objets: Objet[] = [];
    const verres: Objet[] = [];
    const images: Image3d[] = [];
    const halos: Halo[] = [];
    const lampes: (Lampe & { f: number })[] = [];
    const figurines: PoseFigurine[] = [];
    if (loge) {
      const { l, p, h } = SALLE;
      const s = SOLS.find((q) => q.id === loge!.sol) ?? SOLS[0];
      const w = MURS.find((q) => q.id === loge!.mur) ?? MURS[0];
      const cs = s.couleurs[loge.cs % s.couleurs.length];
      const cm = w.couleurs[loge.cm % w.couleurs.length];
      objets.push({ maille: piece("socle", (v) => socle(v, l, p, "#3a2a24", "#f0b63a")), M: translation(0, 0, 0), piece: true });
      objets.push({ maille: piece(`sol|${s.id}|${loge.cs % s.couleurs.length}`, (v) => s.faire(v, l, p, cs)), M: translation(0, 0, 0), piece: true });
      for (const c of COTES)
        if (visibles[c] > 0.01) {
          const L = longueurMur(c);
          objets.push({ maille: piece(`mur|${w.id}|${loge.cm % w.couleurs.length}|${L}`, (v) => w.faire(v, L, h, cm)), M: mul(repereMur(c), echelle(1, visibles[c], 1)), piece: true });
        }
    }
    for (const v of vivants.values()) {
      const cote = murDe(v);
      if (!v.maille || v.e < 0.01 || (cote && visibles[cote] < 0.02)) continue;
      const mobile = v.tenu || v.e !== 1 || v.secoue > 0;
      const commun = { allume: v.allume, choisi: v.choisi, alerte: v.alerte };
      const r = v.maille.modele;
      if (r)
        figurines.push({
          modele: r, proportions: RIGIDE, x: v.x, y: v.y + v.leve, z: v.z, lacet: v.ry, roulis: v.penche[0] + (v.secoue > 0 && !calme ? Math.sin((1 - v.secoue) * 34) * v.secoue * 0.05 : 0), taille: TAILLE * (v.m.echelle ?? 1) * v.e, choisi: v.choisi,
          pieces: mouvoir(r, v.occupe || v.secoue > 0 ? "joie" : "repos", t + v.o.i * 0.7, calme),
        });
      else objets.push({ maille: v.maille.corps, M: v.M, mobile, sansOmbre: v.m.pose === "tapis", ...commun });
      v.m.parties?.forEach((p, i) => objets.push({ maille: v.maille!.parties[i], M: mul(v.M, mul(translation(...p.pivot), matriceBouge(v.parties[i]))), mobile: true, ...commun }));
      if (v.maille.verre) verres.push({ maille: v.maille.verre, M: v.M, allume: v.allume });
      for (const q of v.m.ecrans ?? []) {
        const texture = ecrans.texture(q.quoi, v.o.c ?? 0, v.allume > 0.5);
        if (texture) images.push({ texture, M: suite(v.M, translation(q.x, q.y, q.z), matriceBouge({ ry: q.ry, rx: q.rx }), echelle(q.l, q.h, 1)), lueur: (q.lueur ?? 0) * v.allume });
      }
      const a = v.m.lampe;
      if (a && v.allume > 0.02) {
        const [x, y, z] = appliquer(v.M, [a.x, a.y, a.z]);
        const f = FLAMMES.has(v.m.id) && !calme ? 0.86 + 0.09 * Math.sin(t * 11.3 + v.o.i) + 0.05 * Math.sin(t * 23.1) : 1;
        let c = a.c;
        if (!calme && v.m.id === "gyrophare") c = a.c.map((q) => q * (0.35 + 0.65 * Math.max(0, Math.sin(t * 6)))) as P3;
        if (!calme && v.m.id === "boule-disco") c = [0.5 + 0.5 * Math.sin(t * 1.7), 0.5 + 0.5 * Math.sin(t * 1.7 + 2.1), 0.5 + 0.5 * Math.sin(t * 1.7 + 4.2)];
        const force = a.force * v.allume * f * Math.min(1, v.e);
        lampes.push({ x, y, z, portee: a.portee, c: c.map((q) => q * force * teinte.lampes) as P3, f: force * a.portee });
        halos.push({ x, y, z, e: 0.42 + a.force * 0.24, c: c as P3, a: teinte.halo * v.allume * f });
      }
    }
    lampes.sort((a, b) => b.f - a.f);
    return { objets, verres, images, halos, figurines, lampes: lampes.slice(0, 6), clair: teinte.clair, sombre: teinte.sombre, version };
  }

  /** L'objet touché par ce rayon : le plus proche dont la boîte est traversée. */
  function viser(o: P3, d: P3, garder: (v: Vivant) => boolean = () => true): { v: Vivant; t: number } | null {
    let mieux: { v: Vivant; t: number } | null = null;
    for (const v of vivants.values()) {
      const cote = murDe(v);
      if (v.part || !v.maille || (cote && visibles[cote] < 0.5) || !garder(v)) continue;
      const c = Math.cos(v.ry);
      const s = Math.sin(v.ry);
      const dans = (q: P3, point: boolean): P3 => {
        const [x, y, z] = point ? [q[0] - v.x, q[1] - v.y, q[2] - v.z] : q;
        return [x * c - z * s, y, x * s + z * c];
      };
      const a = dans(o, true);
      const b = dans(d, false);
      const marge = v.m.pose === "objet" ? 0.05 : 0;
      const [bas, haut] = v.m.pose === "mur" ? [-v.m.h / 2, v.m.h / 2] : v.m.pose === "plafond" ? [-v.m.h, 0] : [0, Math.max(0.08, v.m.h)];
      const [arr, av] = v.m.pose === "mur" ? [0, v.m.p] : [-v.m.p / 2, v.m.p / 2];
      let t0 = 0;
      let t1 = 1e9;
      for (const [i, min, max] of [[0, -v.m.l / 2 - marge, v.m.l / 2 + marge], [1, bas, haut + marge], [2, arr - marge, av + marge]]) {
        const inv = 1 / (b[i] || 1e-9);
        const [p, q] = [(min - a[i]) * inv, (max - a[i]) * inv];
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
      if (t0 > t1) continue;
      // Un tapis passe après tout le reste, un petit objet avant le meuble qui le porte.
      const t = t0 + (v.m.pose === "tapis" ? 3 : v.o.sur !== undefined ? -0.6 : 0);
      if (!mieux || t < mieux.t) mieux = { v, t };
    }
    return mieux;
  }

  return {
    poser, vivre, scene, viser, maillage, rare, ecrans,
    vivant: (i: number) => vivants.get(i),
    vivants: () => vivants.values(),
    /** Tout est modelé et posé. */
    pret: () => [...vivants.values()].every((v) => v.maille && v.e === 1),
    triangles: () => [...vivants.values()].reduce((s, v) => s + (v.maille?.triangles ?? 0), 0),
    murVisible: (c: Cote) => visibles[c] > 0.5,
    bouge: () => void version++,
    vider: () => void (vivants.clear(), (traces = ""), version++),
    /** Rend la mémoire de ce que cette loge n'a pas, sauf les objets `aussi` (ceux du couloir). À appeler pièce vide. */
    menage(l: Loge, aussi: ReadonlySet<string>) {
      const gardes = new Set(l.objets.map((o) => cle(meubleDe(o), o.c ?? 0)));
      for (const [k, r] of mailles) {
        const id = k.split("|")[0];
        if (gardes.has(k) || (aussi.has(id) && k.endsWith("|0"))) continue;
        for (const e of [r.corps, r.verre, ...r.parties, r.modele]) e?.liberer();
        mailles.delete(k);
        modeles.delete(id);
      }
      for (const [k, e] of pieces) if (k !== "socle") (e.liberer(), pieces.delete(k));
      ecrans.menage();
    },
    changerHeure: () => void (premier = true),
    parId,
  };
}
