/** Les comédiens : où ils se tiennent, comment ils marchent, parlent, écoutent et encaissent. */
import type { NomExpression } from "@/lib/expressions";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { borne, calme, doux, lisse } from "../commun/kit";
import type { Acteur } from "../commun/plateau";
import { ASSISE, PORTE } from "./decors";
import { JEUX, type Decor, type Jeu } from "./episode";
import type { Reaction } from "./monteur";

export type Place = { x: number; z: number; assis: boolean; lacet: number };
/** Qui se met où : les présents sur la banquette, serrés au milieu ; les arrivants debout à droite, puis là où il reste de la place. */
export function placer(decor: Decor, presents: readonly string[], arrivants: readonly string[]): Map<string, Place> {
  const kebab = decor === "kebab";
  const z = kebab ? -0.88 : -0.74;
  const xs = presents.length === 1 ? [0] : presents.length === 2 ? [-0.8, 0.8] : [-1.52, 0, 1.52];
  const places = new Map<string, Place>(presents.map((q, i) => [q, { x: xs[i], z, assis: true, lacet: xs[i] * -0.1 }]));
  const libres: Place[] = [
    { x: 3.15, z: 0.35, assis: false, lacet: -0.55 },
    kebab ? { x: -3.6, z: 0.35, assis: true, lacet: 0.75 } : { x: -3.93, z: 0.17, assis: true, lacet: 0.8 },
    { x: 4.75, z: 0.75, assis: false, lacet: -0.6 },
    { x: -2.75, z: 2.1, assis: false, lacet: 0.75 },
    { x: 3.1, z: 2.2, assis: false, lacet: -0.75 },
    { x: -4.6, z: 1.9, assis: false, lacet: 0.8 },
    { x: 5.2, z: 2.3, assis: false, lacet: -0.8 },
  ];
  arrivants.forEach((q, i) => places.set(q, libres[Math.min(i, libres.length - 1)]));
  return places;
}

type Marche = { points: [number, number][]; t: number; d: number; attend: number; fin: () => void };
export type Comedien = {
  qui: string;
  place: Place;
  x: number;
  y: number;
  z: number;
  assis: number;
  lacet: number;
  regard: number;
  tangage: number;
  roulis: number;
  la: boolean;
  humeur: NomExpression;
  jeu: Jeu | null;
  parle: boolean;
  regarde: string | "public" | "porte" | null;
  marche: Marche | null;
  /** Un sursaut : 1 au départ, retombe à 0. */
  saut: number;
  danse: boolean;
  graine: number;
};
/** Un regard plein côté devient un trois-quarts. */
const tricher = (a: number) => Math.sign(a) * Math.min(0.72, Math.abs(a) * 0.46);
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function creerComediens(hauteurTete: (qui: string) => number) {
  let decor: Decor = "salon";
  let liste: Comedien[] = [];
  let t = 0;
  const de = (qui: string) => liste.find((c) => c.qui === qui);
  const assise = () => ASSISE[decor];

  /** Tout le monde à sa place, d'un coup. `la` : qui est déjà sur le plateau. */
  function installer(d: Decor, places: Map<string, Place>, la: readonly string[]) {
    decor = d;
    liste = [...places].map(([qui, place], i) => ({
      qui,
      place,
      x: place.x,
      z: place.z,
      y: place.assis ? assise() : 0,
      assis: place.assis ? 1 : 0,
      lacet: place.lacet,
      regard: 0,
      tangage: 0,
      roulis: 0,
      la: la.includes(qui),
      humeur: "neutre",
      jeu: null,
      parle: false,
      regarde: null,
      marche: null,
      saut: 0,
      danse: false,
      graine: i * 1.7 + qui.length,
    }));
  }
  function chemin(p: Place): [number, number][] {
    const pts: [number, number][] = [[PORTE.x, -4.3], [PORTE.x, -2.1]];
    if (p.x < 0) pts.push([3.2, 1.9], [-2.4, 2.15]);
    else if (p.z > 1.5) pts.push([4.2, 0.6]);
    pts.push([p.x, p.z]);
    return pts;
  }
  /** Entre par la porte, en `d` secondes, après avoir savouré `attend` secondes sur le seuil. */
  function entrer(qui: string, d: number, attend: number) {
    const c = de(qui);
    if (!c) return;
    const points = chemin(c.place);
    Object.assign(c, { la: true, x: points[0][0], z: points[0][1], y: 0, assis: 0, lacet: 0, regarde: "public" });
    c.marche = { points, t: 0, d, attend, fin: () => void (c.regarde = null) };
  }
  function sortir(qui: string, d: number) {
    const c = de(qui);
    if (!c) return;
    const points = [[c.x, c.z] as [number, number], ...chemin(c.place).slice(0, -1).reverse()];
    c.marche = { points, t: 0, d, attend: 0, fin: () => void (c.la = false) };
    c.regarde = null;
    c.parle = false;
  }

  function marcher(c: Comedien, dt: number) {
    const m = c.marche!;
    const { points } = m;
    const longs = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    const total = longs.reduce((a, b) => a + b, 0);
    // L'arrêt sur le seuil : au bout du premier segment
    const seuil = longs[0] / total;
    const mobile = m.d - m.attend;
    m.t += dt;
    const passe = m.t < mobile * seuil ? m.t : Math.max(mobile * seuil, m.t - m.attend);
    const u = borne(passe / mobile);
    let s = u * total;
    let i = 0;
    while (i < longs.length - 1 && s > longs[i]) s -= longs[i++];
    const k = borne(s / longs[i]);
    const [a, b] = [points[i], points[i + 1]];
    c.x = a[0] + (b[0] - a[0]) * k;
    c.z = a[1] + (b[1] - a[1]) * k;
    const arret = m.attend > 0 && m.t > mobile * seuil && m.t < mobile * seuil + m.attend;
    const vers = arret ? -0.35 : Math.atan2(b[0] - a[0], b[1] - a[1]);
    c.lacet += angle(vers - c.lacet) * (1 - Math.exp(-dt * 11));
    c.y = 0;
    // S'asseoir : les derniers pas
    if (c.place.assis && points.at(-1)![0] === c.place.x) {
      const v = lisse((u - 0.86) / 0.14);
      c.assis = v;
      c.y = assise() * v + Math.sin(v * Math.PI) * 0.25;
    }
    if (m.t >= m.d) {
      c.marche = null;
      m.fin();
    }
    return arret ? 0 : Math.min(1, total / mobile / 2.4);
  }

  function avancer(dt: number) {
    t += dt;
    for (const c of liste) {
      const but = c.regarde === "public" ? 0 : c.regarde === "porte" ? Math.atan2(PORTE.x - c.x, PORTE.z + 0.6 - c.z) : c.regarde && de(c.regarde) ? Math.atan2(de(c.regarde)!.x - c.x, de(c.regarde)!.z - c.z) : null;
      if (c.marche) pas.set(c, marcher(c, dt));
      else {
        pas.set(c, 0);
        c.x = doux(c.x, c.place.x, dt, 8);
        c.z = doux(c.z, c.place.z, dt, 8);
        // On triche comme à la télévision : le corps suit un peu, la tête davantage, et le visage reste toujours vers le public
        const vise = but === null ? c.place.lacet * 0.6 : tricher(but);
        c.lacet = doux(c.lacet, c.danse ? Math.sin(t * 2.2 + c.graine) * 0.25 : c.place.lacet * 0.45 + vise * 0.35, dt, 6);
      }
      const vise = but === null ? c.lacet : tricher(but);
      c.regard = doux(c.regard, c.danse ? 0 : borne(c.marche ? angle(vise - c.lacet) * 0.4 : vise - c.lacet, -0.7, 0.7), dt, c.regarde === "porte" ? 9 : 7);
      c.saut = Math.max(0, c.saut - dt * 2.6);
      const J = c.jeu;
      const tangage = c.parle ? (J === "colere" ? 0.16 : J === "gene" ? -0.05 : J === "malicieux" ? 0.12 : 0.07) : c.humeur === "rire" || c.humeur === "fourire" ? -0.09 : c.humeur === "choque" ? -0.08 : 0;
      c.tangage = doux(c.tangage, tangage, dt, 8);
      c.roulis = doux(c.roulis, c.parle && J === "malicieux" ? 0.09 : c.parle && J === "gene" ? -0.08 : c.humeur === "sceptique" ? 0.07 : 0, dt, 6);
    }
  }
  const pas = new Map<Comedien, number>();

  /** Les poses du moment. `vus` : ceux dont le visage doit vivre ; les autres le gardent. */
  function poses(): Acteur[] {
    return liste
      .filter((c) => c.la)
      .map((c) => {
        const m = pas.get(c) ?? 0;
        const phase = t * 11.5 + c.graine;
        const bouge = calme ? 0 : 1;
        const rit = c.humeur === "rire" || c.humeur === "fourire" || c.humeur === "larmes";
        const syllabe = c.parle ? Math.sin(t * 19 + c.graine) * 0.5 + Math.sin(t * 12.3) * 0.5 : 0;
        const danse = c.danse ? Math.abs(Math.sin(t * 6 + c.graine)) : 0;
        const saut = Math.sin(borne(c.saut) * Math.PI) * 0.22;
        const jambe = c.danse && c.assis < 0.5 ? Math.sin(t * 6 + c.graine) * 0.5 : Math.sin(phase) * 0.75 * m;
        const balance = c.assis > 0.5 && !c.parle ? Math.sin(t * 1.3 + c.graine) * 0.05 : 0;
        return {
          qui: c.qui,
          x: c.x + (c.humeur === "colere" && c.parle ? Math.sin(t * 40) * 0.012 * bouge : 0),
          y: c.y + bouge * (Math.abs(Math.sin(phase)) * 0.085 * m + saut + danse * 0.12 * (c.assis > 0.5 ? 0.5 : 1)),
          z: c.z,
          jA: -1.45 * c.assis + jambe + balance,
          jB: -1.45 * c.assis - jambe - balance,
          lacet: c.lacet,
          tangage: c.tangage + bouge * syllabe * 0.035,
          roulis: c.roulis + bouge * (Math.sin(phase) * 0.05 * m + (c.parle ? Math.sin(t * 5.1 + c.graine) * 0.035 : 0) + (c.danse ? Math.sin(t * 6 + c.graine) * 0.08 : 0)),
          regard: c.regard,
          ecrase: bouge * (Math.sin(t * 2.1 + c.graine) * 0.007 + syllabe * 0.02 + (rit ? Math.sin(t * 24) * 0.022 : 0) - (c.saut > 0.75 ? 0.06 : 0)),
          humeur: c.humeur,
          parle: c.parle,
        };
      });
  }
  return {
    installer,
    entrer,
    sortir,
    avancer,
    poses,
    de,
    tous: () => liste,
    presents: () => liste.filter((c) => c.la),
    /** Le milieu de son visage, là où il est (ou là où il sera, s'il marche). */
    tete(qui: string, ici = false): P3 {
      const c = de(qui);
      if (!c) return [0, 1.5, 0];
      if (c.marche && !ici && c.la) return [c.place.x, (c.place.assis ? assise() : 0) + hauteurTete(qui), c.place.z];
      return [c.x, (c.la ? c.y : 0) + hauteurTete(qui), c.z];
    },
    jouer(qui: string, jeu: Jeu) {
      const c = de(qui);
      if (!c) return;
      c.jeu = jeu;
      c.humeur = JEUX[jeu].visage;
      if (jeu === "choque" || jeu === "colere") c.saut = 1;
    },
    encaisser(qui: string, r: Reaction) {
      const c = de(qui);
      if (!c) return;
      c.humeur = r in JEUX ? JEUX[r as Jeu].visage : (r as NomExpression);
      if (r === "choque" || r === "surpris") c.saut = 1;
    },
    temps: () => t,
  };
}
