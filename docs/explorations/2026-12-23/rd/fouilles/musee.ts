/** La salle de l'an 3026 : une forêt de colonnes pâles, un sol poli, dix cloches de verre en cercle, et une statue dont personne ne sait rien. */
import { echelle, suite, tourY, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { Ambiance, Envoi, Objet, PanneauPose, PleinJour } from "@/components/jeux/plein-jour/moteur";
import { ecrire } from "@/components/jeux/plein-jour/panneaux";
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";
import { borne, calme, doux, lisse } from "../commun/kit";
import type { Acteur, Cadre } from "../commun/plateau";
import * as bruits from "./bruits";
import type { Format } from "./chantier";
import { TAU, tourX } from "./formes";
import { FICHES } from "./objets";
import { TROUVAILLES, type NomObjet } from "./textes";
import { reflet } from "./vivante";

export const SALLE: Ambiance = {
  soleil: [-0.42, 0.86, 0.36],
  cSoleil: [1.75, 1.42, 1.05],
  ciel: [0.31, 0.33, 0.38],
  sol: [0.3, 0.25, 0.22],
  brume: [0.4, 0.31, 0.25],
  densite: 0.026,
  haut: [0.7, 0.55, 0.38],
  bas: [0.42, 0.33, 0.26],
  montee: 1.2,
};
export const NB = 10;
const R = 6.7;
const PAS_ANGLE = TAU / NB;
const HAUT_SOCLE = 1.12;
const CENTRE = HAUT_SOCLE + 1.24;
const CREME = "#e9dfcf";
const LAITON = "#c98f2c";

/** Une matière et son reflet : le même volume, à l'endroit et tête en bas. */
type Double = { a: Envoi; b: Envoi };

function socle() {
  const m = new Maille();
  m.peindre("#c4694a", { brille: 0.35 }).tour(0, 0, 0, [[0, 0], [0.98, 0], [1.02, 0.04], [1.0, 0.1], [0.84, 0.2], [0.76, 0.4], [0.76, 0.72], [0.86, 0.92], [1.06, 1.02], [1.1, 1.06]], 44);
  m.peindre(LAITON, { brille: 1 }).tour(0, 1.04, 0, [[1.08, 0], [1.14, 0.02], [1.15, 0.06], [1.1, 0.09], [1.02, 0.1]], 44);
  m.peindre(CREME, { brille: 0.4 }).tour(0, HAUT_SOCLE, 0, [[1.04, 0], [0.9, 0.015], [0, 0.015]], 36);
  return m;
}
/** Le disque de lumière sous l'objet, quand la vitrine est pleine. */
const lampe = () => new Maille().peindre("#ffcf7a", { brille: 0, braise: 0.8 }).tour(0, HAUT_SOCLE + 0.012, 0, [[0.88, 0], [0.84, 0.03], [0, 0.03]], 36);
const bouton = () => new Maille().peindre(LAITON, { brille: 1 }).tour(0, 0, 0, [[0.03, -0.05], [0.16, -0.02], [0.17, 0.01], [0.07, 0.05], [0.07, 0.09], [0.12, 0.14], [0.13, 0.2], [0.09, 0.26], [0, 0.28]], 22);
const pied = () => new Maille().peindre(LAITON, { brille: 0.9 }).tour(0, 0, 0, [[1.0, -0.01], [1.03, 0], [1.03, 0.05], [0.99, 0.06]], 40);
/** Une colonne en nénuphar : elle s'ouvre en grand disque sous le ciel. */
function colonne() {
  const m = new Maille();
  const profil: number[][] = [[0.62, 0], [0.6, 0.12], [0.36, 0.3]];
  for (let i = 0; i <= 8; i++) profil.push([0.34 + (i / 8) * 0.24, 0.4 + (i / 8) * 7]);
  for (const [r, h] of [[0.72, 7.9], [1.05, 8.35], [1.7, 8.75], [2.7, 9.02], [3.5, 9.12], [3.72, 9.2], [3.76, 9.34], [3.6, 9.44], [0, 9.5]]) profil.push([r, h]);
  m.peindre(CREME, { brille: 0.18 }).tour(0, 0, 0, profil, 30);
  m.peindre(LAITON, { brille: 0.9 }).tour(0, 0.3, 0, [[0.37, 0], [0.41, 0.03], [0.41, 0.09], [0.36, 0.12]], 24);
  return m;
}
function estrade() {
  const m = new Maille();
  m.peindre(CREME, { brille: 0.4 }).tour(0, 0, 0, [[2.3, 0], [2.3, 0.22], [2.2, 0.28], [1.7, 0.3], [1.7, 0.56], [1.6, 0.62], [1.1, 0.64], [0.95, 0.8], [0.9, 3.0], [1.02, 3.2], [1.24, 3.3], [1.26, 3.42], [1.16, 3.5], [0, 3.5]], 48);
  m.peindre(LAITON, { brille: 1 }).tour(0, 2.92, 0, [[0.9, 0], [0.98, 0.02], [0.98, 0.09], [0.92, 0.12]], 44);
  return m;
}
/** Le petit rond où se tient un spécimen d'époque. */
const rond = () => new Maille().peindre("#8fa79a", { brille: 0.4 }).tour(0, 0, 0, [[0.66, 0], [0.68, 0.03], [0.66, 0.16], [0.6, 0.2], [0, 0.2]], 34);

export type Expose = { nom: NomObjet; v: number };

export function creerMusee(moteur: PleinJour, gl: WebGL2RenderingContext) {
  const doubler = (m: Maille): Double => ({ a: moteur.mailler(m), b: reflet(gl, m) });
  const D = { socle: doubler(socle()), lampe: doubler(lampe()), bouton: moteur.mailler(bouton()), pied: moteur.mailler(pied()), colonne: doubler(colonne()), estrade: doubler(estrade()), rond: doubler(rond()) };
  const objets = new Map<NomObjet, Double>();
  const volume = (n: NomObjet) => {
    let o = objets.get(n);
    if (!o) objets.set(n, (o = doubler(FICHES[n].modele())));
    return o;
  };
  // --- Le sol poli : un disque dessiné, et un grand plat autour. Ils laissent passer les reflets. ---
  const sol = moteur.panneau(2048, 2048);
  {
    const { g } = sol;
    const k = 2048 / 26;
    g.translate(1024, 1024);
    const disque = (r: number, c: string) => {
      g.beginPath();
      g.arc(0, 0, r * k, 0, TAU);
      g.fillStyle = c;
      g.fill();
    };
    const cercle = (r: number, l: number, c: string) => {
      g.beginPath();
      g.arc(0, 0, r * k, 0, TAU);
      g.lineWidth = l * k;
      g.strokeStyle = c;
      g.stroke();
    };
    disque(12.98, "#8f9a8c");
    disque(9.6, "#77897f");
    disque(4.2, "#b9a88a");
    for (let i = 0; i < NB * 2; i++) {
      g.save();
      g.rotate((i / (NB * 2)) * TAU);
      g.beginPath();
      g.moveTo(0, 4.2 * k);
      g.lineTo(0, 9.6 * k);
      g.lineWidth = 0.05 * k;
      g.strokeStyle = i % 2 ? "#c9a052" : "#64766c";
      g.stroke();
      g.restore();
    }
    for (const [r, l] of [[4.2, 0.12], [9.6, 0.12], [12.9, 0.1]]) cercle(r, l, "#c9a052");
    cercle(R, 2.7, "rgba(190,180,152,.35)");
    sol.maj();
  }
  const autour = moteur.panneau(512, 512);
  {
    const { g } = autour;
    g.fillStyle = "#8f9a8c";
    g.fillRect(0, 0, 512, 512);
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(256, 256, (12.93 / 130) * 512, 0, TAU);
    g.fill();
    autour.maj();
  }
  const couche = (y: number, cote: number) => suite(translation(0, y, 0), tourX(-Math.PI / 2), echelle(cote));
  const MSol = couche(0.002, 26);
  const MAutour = couche(0, 130);
  // --- Le verre : ses bords, deux reflets de fenêtre. ---
  const verre = moteur.panneau(384, 448);
  {
    const { g } = verre;
    const [l, h] = [384, 448];
    const forme = (e: number) => {
      g.beginPath();
      g.moveTo(8 + e, h - 4);
      g.lineTo(8 + e, 186);
      g.bezierCurveTo(8 + e, 60 + e, 86 + e, 8 + e, l / 2, 8 + e);
      g.bezierCurveTo(l - 86 - e, 8 + e, l - 8 - e, 60 + e, l - 8 - e, 186);
      g.lineTo(l - 8 - e, h - 4);
      g.closePath();
    };
    forme(0);
    g.fillStyle = "rgba(255,255,255,.07)";
    g.fill();
    g.save();
    forme(0);
    g.clip();
    for (const [x0, x1, a] of [[0, 74, 0.55], [l, l - 60, 0.42]]) {
      const d = g.createLinearGradient(x0, 0, x1, 0);
      d.addColorStop(0, `rgba(255,255,255,${a})`);
      d.addColorStop(0.35, `rgba(255,255,255,${a * 0.3})`);
      d.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, l, h);
    }
    const haut = g.createRadialGradient(l / 2, 190, 120, l / 2, 190, 190);
    haut.addColorStop(0, "rgba(255,255,255,0)");
    haut.addColorStop(1, "rgba(255,255,255,.34)");
    g.fillStyle = haut;
    g.fillRect(0, 0, l, 186);
    // La fenêtre qui s'y reflète, courbée.
    g.fillStyle = "rgba(255,255,255,.5)";
    g.beginPath();
    g.moveTo(52, 176);
    g.bezierCurveTo(54, 112, 76, 74, 112, 52);
    g.lineTo(130, 66);
    g.bezierCurveTo(98, 90, 82, 124, 80, 176);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(52, 190);
    g.lineTo(80, 190);
    g.lineTo(80, 330);
    g.lineTo(52, 318);
    g.closePath();
    g.fill();
    g.fillStyle = "rgba(255,255,255,.22)";
    g.fillRect(90, 190, 9, 150);
    g.restore();
    forme(2);
    g.lineWidth = 5;
    g.strokeStyle = "rgba(255,255,255,.8)";
    g.stroke();
    verre.maj();
  }
  const lueur = moteur.panneau(128, 128);
  {
    const d = lueur.g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, "rgba(255,206,120,.95)");
    d.addColorStop(0.45, "rgba(255,186,96,.4)");
    d.addColorStop(1, "rgba(255,186,96,0)");
    lueur.g.fillStyle = d;
    lueur.g.fillRect(0, 0, 128, 128);
    lueur.maj();
  }
  const plaques = Array.from({ length: NB }, () => moteur.panneau(256, 128));
  const ecrirePlaques = () => plaques.forEach((p, i) => {
    p.g.clearRect(0, 0, 256, 128);
    ecrire(p.g, `Nº ${i + 1}`, { x: 0, y: 0, l: 256, h: 128, police: '400 $ "Rozha One", serif', max: 92, couleur: "#fff0d4" });
    p.maj();
  });
  ecrirePlaques();
  void document.fonts.load('400 40px "Rozha One"').then(ecrirePlaques, () => {});

  let liste: Expose[] = [];
  /** Où l'on est, en vitrines (2,5 : entre la 3e et la 4e), et où l'on va. */
  let ici = 0;
  let vers = 0;
  let tire: { ici: number } | null = null;
  let arrive = 99; // secondes depuis que le dernier objet descend
  let nouveau = -1;
  let final = 0;
  let versFinal = 0;
  let tour = 0;
  let fier = 0;
  /** Le spécimen qui proteste. */
  let proteste = { k: -1, reste: 0 };
  let statue = 0;
  const rang = (u: number) => ((Math.round(u) % NB) + NB) % NB;
  const place = (a: number, x: number, y: number, z: number): P3 => [Math.sin(a) * z + Math.cos(a) * x, y, Math.cos(a) * z - Math.sin(a) * x];

  return {
    remplir: (l: Expose[]) => void (liste = l),
    /** Devant cette vitrine tout de suite. */
    poserA: (k: number) => void ((ici = vers = k), (tire = null)),
    arriver(k: number) {
      nouveau = k;
      arrive = 0;
      ici = k - (calme ? 0 : 0.6);
      vers = k;
      tire = null;
    },
    /** Une vitrine à gauche ou à droite. */
    tourner(d: number) {
      vers = Math.round(vers) + d;
      bruits.tourner();
    },
    allerA(k: number) {
      let d = k - rang(vers);
      if (d > NB / 2) d -= NB;
      if (d < -NB / 2) d += NB;
      vers = Math.round(vers) + d;
    },
    tirer(d: number) {
      tire ??= { ici };
      ici = vers = tire.ici - d;
    },
    lacher(elan: number) {
      if (!tire) return;
      const depart = tire.ici;
      tire = null;
      const but = Math.round(ici - elan);
      vers = borne(but, Math.round(depart) - 2, Math.round(depart) + 2);
    },
    rang: () => rang(vers),
    pose: () => Math.abs(ici - vers) < 0.12,
    finale: (oui: boolean) => void (versFinal = oui ? 1 : 0),
    saluer: () => void (fier = 1),
    normal: () => void (fier = 0),
    protester: (k: number, duree: number) => void (proteste = { k, reste: duree }),
    /** Le point d'une vitrine à l'écran : l'objet, ou son spécimen. */
    ou(k: number, quoi: "objet" | "specimen"): P3 {
      const a = k * PAS_ANGLE;
      return quoi === "objet" ? place(a, 0, CENTRE, R) : place(a, -1.6, 1.1, R + 0.35);
    },
    /** Où L'IA se tient, dans la salle. */
    placeIA(format: Format): { p: P3; lacet: number } {
      const a = ici * PAS_ANGLE + tour;
      const l = format === "large" ? 1.95 : 1.52;
      const f = lisse(final);
      return { p: place(a, l * (1 - f), 0.42 + 1.35 * f, R + 0.75 + 1.5 * f), lacet: a - 0.32 * (1 - f) };
    },
    cadre(format: Format): Partial<Cadre> {
      const a = ici * PAS_ANGLE + tour;
      const f = lisse(final);
      const L = format === "large";
      const m = (x: number, y: number) => x + (y - x) * f;
      const r = m(R, 0);
      return { cible: [Math.sin(a) * r, m(L ? 2.25 : 1.86, L ? 2.9 : 3.1), Math.cos(a) * r], lacet: a, pente: m(0.075, 0.17), demiL: m(L ? 3 : 2.45, L ? 8.4 : 6.1), demiH: m(L ? 2.5 : 2.1, L ? 4.5 : 4.7), fov: L ? 0.6 : 0.86 };
    },
    pas(dt: number) {
      if (!tire) ici = doux(ici, vers, dt, 5);
      final = doux(final, versFinal, dt, 1.6);
      if (Math.abs(final - versFinal) < 0.002) final = versFinal;
      if (versFinal && !calme) tour += dt * 0.09;
      else tour = doux(tour, Math.round(tour / TAU) * TAU, dt, 3);
      const avant = arrive;
      arrive += dt;
      if (avant < 1.75 && arrive >= 1.75) bruits.verre();
      proteste.reste -= dt;
      const a = ici * PAS_ANGLE + tour;
      statue = doux(statue, a, dt, 0.9);
    },
    enArrivee: () => arrive < 2.1,
    /** Qui se tient dans la salle : les spécimens près des vitrines proches, et la statue. */
    acteurs(t: number): Acteur[] {
      const r: Acteur[] = [{ qui: "dore", x: 0, y: 3.5, z: 0, lacet: statue, taille: 1.5, humeur: "fier" }];
            for (let i = 0; i < liste.length; i++) {
        let d = Math.abs(i - (((ici % NB) + NB) % NB));
        d = Math.min(d, NB - d);
        // Il pousse quand on arrive devant sa vitrine ; pour la conclusion, tout le monde est là.
        const la = Math.max(lisse((0.75 - d) / 0.35), lisse(final * 1.4));
        if (la < 0.02) continue;
        const a = i * PAS_ANGLE;
        const p = place(a, -1.6, 0.2, R + 0.35);
        const f = TROUVAILLES[liste[i].nom];
        const crie = proteste.k === i && proteste.reste > 0;
        const saut = crie && !calme ? Math.abs(Math.sin(t * 9)) * 0.14 : fier && !calme ? Math.max(0, Math.sin(t * 5 + i * 1.3)) * 0.22 : 0;
        r.push({ qui: f.specimen, x: p[0], y: p[1] + saut, z: p[2], lacet: a + 0.32, humeur: fier ? (["victoire", "rire", "fier", "content"] as const)[i % 4] : crie ? "crie" : f.humeur, parle: crie, taille: 0.92 * la, roulis: crie ? Math.sin(t * 17) * 0.05 : 0 });
      }
      return r;
    },
    dessin(t: number, format: Format): { objets: Objet[]; panneaux: PanneauPose[] } {
      const c = this.cadre(format);
      const [lacet, pente] = [c.lacet!, c.pente!];
      const dir: P3 = [Math.sin(lacet), 0, Math.cos(lacet)];
      const o: Objet[] = [];
      const poser = (d: Double, M: Matrice, Mb = M) => o.push({ maille: d.a, M }, { maille: d.b, M: Mb, sansOmbre: true });
      poser(D.estrade, translation(0, 0, 0));
      for (const [r, n, dec] of [[13.6, 10, 0.5], [21.5, 14, 0], [31, 18, 0.5]])
        for (let i = 0; i < n; i++) {
          const a = ((i + dec) / n) * TAU;
          const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
          // Jamais entre nous et les vitrines.
          if (x * dir[0] + z * dir[2] > (final > 0.05 ? 3 : 7)) continue;
          poser(D.colonne, suite(translation(x, 0, z), echelle(r > 25 ? 1.12 : 1)));
        }
      const p: (PanneauPose & { d: number })[] = [];
      const face = (P: P3, avance: number, l: number, h: number): Matrice => suite(translation(P[0] + dir[0] * avance, P[1], P[2] + dir[2] * avance), tourY(lacet), echelle(l, h, 1));
      for (let i = 0; i < NB; i++) {
        const a = i * PAS_ANGLE;
        const P = place(a, 0, 0, R);
        const base = suite(translation(...P), tourY(a));
        poser(D.socle, base);
        const profondeur = P[0] * dir[0] + P[2] * dir[2];
        p.push({ p: plaques[i], M: suite(base, translation(0, 0.56, 0.775), echelle(0.62, 0.31, 1)), d: profondeur + 0.5 });
        const e = liste[i];
        const neuf = i === nouveau ? arrive : 99;
        const leve = calme ? 0 : (1 - lisse((neuf - 0.9) / 0.95)) * 4.4;
        const allume = e ? borne((neuf - 1.75) * 3) : 0;
        if (e) {
          const f = FICHES[e.nom];
          const y = calme ? 0 : (1 - lisse(neuf / 1.25)) * 4.6;
          const flotte = calme ? 0 : Math.sin(t * 1.1 + i) * 0.045;
          const devant = i === rang(vers) ? 1 : 0.45;
          const tourne = calme ? 0.4 : 0.4 + (neuf < 90 ? (1 - lisse(neuf / 2)) * 5 : 0) + t * 0.42 * devant;
          const v = volume(e.nom);
          const M = (s: number) => suite(translation(P[0], s * (CENTRE + y + flotte), P[2]), tourY(a + tourne), tourX(0.06 * s), echelle(f.e * 0.62));
          poser(v, M(1), M(-1));
          if (allume > 0.5) poser(D.lampe, base);
        }
        const yc = HAUT_SOCLE + 0.03 + leve;
        o.push({ maille: D.pied, M: translation(P[0], yc, P[2]), sansOmbre: true }, { maille: D.bouton, M: translation(P[0], yc + 2.42, P[2]) });
        if (allume) p.push({ p: lueur, M: face([P[0], CENTRE - 0.1, P[2]], -1.02, 3.5, 3.5), opacite: allume * 0.9, lueur: 1, d: profondeur - 1.02 });
        p.push({ p: verre, M: face([P[0], yc + 1.22, P[2]], 1.0, 2.1, 2.45), opacite: e ? 0.95 : 0.7, lueur: 0.8, d: profondeur + 1 });
      }
      for (let i = 0; i < liste.length; i++) {
        const a = i * PAS_ANGLE;
        const P = place(a, -1.6, 0, R + 0.35);
        poser(D.rond, translation(...P));
      }
      void pente;
      p.sort((x, y) => x.d - y.d);
      return { objets: o, panneaux: [{ p: autour, M: MAutour, opacite: 0.8 }, { p: sol, M: MSol, opacite: 0.78 }, ...p] };
    },
  };
}
export type Musee = ReturnType<typeof creerMusee>;
