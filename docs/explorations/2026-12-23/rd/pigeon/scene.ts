/**
 * La scène du toit : le pigeon devant, les coupables qui sortent de derrière le muret, les bulles au-dessus des têtes.
 * Elle se met en veille quand la page du site la recouvre.
 */
import { creerPleinJour, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import { echelle, mul, suite, tourZ, translation } from "@/components/jeux/plein-jour/matrices";
import { creerTroupe } from "@/components/jeux/plein-jour/troupe";
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { $, borne, calme, doux, netteteSuivie } from "../commun/kit";
import { ampoules, ENSEIGNE, HEURES, NUAGES, nuage, toit, ville, type Heure } from "./decor";
import { modelerPlume } from "./calque";
import { modelerPigeon, Pigeon, tourX, type Partie } from "./pigeon";

const alea = (large: number) => (Math.random() - 0.5) * large;

export type Acteur = { qui: string; x: number; haut: number; vh: number; but: number; humeur: NomExpression; parle: number; lacet: number; saute: number };
export type Cadre = Pick<Vue, "cible" | "lacet" | "pente" | "demiL" | "demiH" | "fov">;

/** Une bulle qui suit une tête. */
type Bulle = { el: HTMLElement; ou: () => P3; reste: number; fin: () => void };

export function creerScene(toile: HTMLCanvasElement) {
  const moteur = creerPleinJour(toile, { forcer: true });
  if (!moteur) return null;
  const troupe = creerTroupe(moteur, 2.05, new AbortController().signal);
  const nettete = netteteSuivie();
  const decor = moteur.mailler(toit());
  const villes = { jour: moteur.mailler(ville(0)), nuit: moteur.mailler(ville(0.85)) };
  const lampes = [0, 1].map((k) => ({ eteinte: moteur.mailler(ampoules(k, 0.12)), allumee: moteur.mailler(ampoules(k, 1)) }));
  const nuages = NUAGES.map((n) => ({ ...n, maille: moteur.mailler(nuage(n.g)) }));
  const pieces = Object.fromEntries(Object.entries(modelerPigeon()).map(([k, m]) => [k, moteur.mailler(m)])) as Record<Partie, Objet["maille"]>;
  const plume = moteur.mailler(modelerPlume());
  let plumes: { x: number; y: number; z: number; vx: number; vy: number; r: number; b: number; vie: number; e: number }[] = [];
  const enseigne = moteur.panneau(1024, 300);
  void Promise.all([document.fonts.load("80px Enseigne"), document.fonts.load("600 40px Geologica")]).then(() => {
    const { g, l, h } = enseigne;
    g.clearRect(0, 0, l, h);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "154px Enseigne";
    g.fillStyle = "#7c1810";
    g.fillText("Le pigeon", l / 2, 124, l - 70);
    g.fillStyle = "#fff3d2";
    g.fillText("Le pigeon", l / 2, 114, l - 70);
    g.font = "600 52px Geologica";
    g.fillStyle = "#ffd76a";
    g.fillText("Courrier. À pied.", l / 2, 244);
    enseigne.maj();
  });

  const pigeon = new Pigeon(calme);
  // Les collègues qui volent, au loin : ça l'agace.
  const collegues = [0, 1, 2].map((i) => Object.assign(new Pigeon(calme), { vole: true, e: 0.62, lacet: 1.35, butLacet: 1.35, tangage: 0.45, x: -99, y: 6 - (i % 2) * 0.9, z: -5 - i }));
  const acteurs = new Map<string, Acteur>();
  const bulles = new Set<Bulle>();
  const couche = $("#bulles");
  let heure: Heure = "matin";
  let but: Cadre = { cible: [0, 1.6, 0], lacet: 0, pente: 0.06, demiL: 2.2, demiH: 2.2, fov: 0.42 };
  let vue: Vue = { ...but, marges: [0, 0, 0, 0] };
  let marges: Vue["marges"] = [0, 0, 0, 0];
  let vite = 3;
  let t = 0;
  let active = true;
  const ambiance = structuredClone(HEURES.matin);

  const tailler = () => moteur.taille(toile.clientWidth, toile.clientHeight, nettete.valeur());
  new ResizeObserver(tailler).observe(toile);
  tailler();

  const s = {
    pigeon,
    moteur,
    charger: (...qui: string[]) => qui.forEach(troupe.charger),
    prete: (...qui: string[]) => qui.every((q) => troupe.poser(q, {}).length > 0),
    veille: (oui: boolean) => void (active = !oui),
    viser(c: Partial<Cadre>, { sec = false, allure = 3 } = {}) {
      but = { ...but, ...c };
      vite = allure;
      if (sec) vue = { ...but, marges };
    },
    marges(m: Vue["marges"], sec = false) {
      marges = m;
      if (sec) vue.marges = m;
    },
    heure(h: Heure) {
      heure = h;
      Object.assign(ambiance, structuredClone(HEURES[h]));
    },
    /** Une figurine jaillit de derrière le muret. */
    sortir(qui: string, x: number, humeur: NomExpression, haut = 0.62) {
      const a = acteurs.get(qui) ?? { qui, x, haut: -1.3, vh: 0, but: haut, humeur, parle: 0, lacet: 0, saute: 0 };
      Object.assign(a, { x, but: haut, humeur, lacet: borne(-x * 0.16, -0.4, 0.4) });
      acteurs.set(qui, a);
      return a;
    },
    rentrer(...qui: string[]) {
      for (const a of acteurs.values()) if (!qui.length || qui.includes(a.qui)) a.but = -1.4;
    },
    vider() {
      acteurs.clear();
      plumes = [];
      for (const b of [...bulles]) retirer(b);
    },
    acteur: (qui: string) => acteurs.get(qui),
    /** Trois collègues passent au-dessus, en volant. */
    survol() {
      collegues.forEach((c, i) => (c.x = pigeon.x - 3 - i * 1.7));
    },
    /** Une pluie de plumes. */
    lacherPlumes(n: number, x: number, y: number) {
      for (let i = 0; i < n; i++) plumes.push({ x: x + alea(3), y: y + Math.random(), z: 0.4 + alea(1), vx: alea(3), vy: 1.5 + Math.random() * 3, r: Math.random() * 6, b: Math.random() * 6, vie: 3.5 + Math.random(), e: 0.55 + Math.random() * 0.4 });
    },
    /** Une bulle au-dessus du pigeon, ou de la figurine `qui`. Se ferme seule après `s` secondes. */
    bulle(texte: string, secondes: number, qui?: string, nom?: string) {
      const el = document.createElement("div");
      el.className = qui ? "dit" : "dit pigeon";
      if (nom) el.append(Object.assign(document.createElement("b"), { textContent: nom }));
      el.append(Object.assign(document.createElement("span"), { textContent: texte }));
      const ou = (): P3 => {
        const a = qui ? acteurs.get(qui) : null;
        return a ? [a.x, a.haut + 2.12, -2.25] : [pigeon.x + Math.sin(pigeon.lacet) * 0.3, pigeon.y + (acteurs.size > 1 ? 3.0 : 2.2) * pigeon.e, pigeon.z];
      };
      for (const b of [...bulles]) if (b.el.className === el.className && (!qui || b.el.dataset.qui === qui)) retirer(b);
      if (qui) el.dataset.qui = qui;
      couche.append(el);
      return new Promise<void>((fin) => {
        const b = { el, ou, reste: secondes, fin };
        bulles.add(b);
        placer(b);
      });
    },
    taire() {
      for (const b of [...bulles]) retirer(b);
    },
    avancer(dt: number) {
      t += dt;
      for (const b of [...bulles]) if ((b.reste -= dt) <= 0) retirer(b);
      if (!active) return;
      pigeon.avancer(dt);
      for (const c of collegues) {
        if (c.x > 40 || c.x < -90) continue;
        c.avancer(dt);
        c.x += dt * 2.9;
      }
      // Une plume tombe en se balançant.
      for (const p of plumes) {
        p.vy += (-0.75 - p.vy) * Math.min(1, dt * 2.4);
        p.vx *= 1 - dt * 1.4;
        p.x += (p.vx + Math.sin(p.vie * 3.4 + p.e * 9) * 0.7) * dt;
        p.y += p.vy * dt;
        p.r += Math.cos(p.vie * 3.4 + p.e * 9) * 1.6 * dt;
        p.vie -= dt;
      }
      plumes = plumes.filter((p) => p.vie > 0 && p.y > 0.02);
      const k = 1 - Math.exp(-dt * vite);
      for (const c of ["lacet", "pente", "demiL", "demiH", "fov"] as const) vue[c] = doux(vue[c], but[c], dt, vite);
      vue.cible = vue.cible.map((x, i) => x + (but.cible[i] - x) * k) as P3;
      vue.marges = vue.marges.map((m, i) => m + (marges[i] - m) * (1 - Math.exp(-dt * 7))) as Vue["marges"];
      for (const a of [...acteurs.values()]) {
        // Un ressort : elles jaillissent, dépassent un peu, et se posent.
        const pas = Math.min(dt, 1 / 30);
        for (let q = dt; q > 1e-4; q -= pas) {
          a.vh += ((a.but - a.haut) * (a.but < 0 ? 60 : 130) - a.vh * (calme || a.but < 0 ? 18 : 11)) * Math.min(pas, q);
          a.haut += a.vh * Math.min(pas, q);
        }
        a.parle = Math.max(0, a.parle - dt);
        a.saute = Math.max(0, a.saute - dt * 2.2);
        if (a.but < 0 && a.haut < -1.25) acteurs.delete(a.qui);
      }
      if (nettete.mesurer(dt)) tailler();
    },
    dessiner() {
      if (!active || moteur.perdue()) return;
      const nuit = heure === "nuit";
      const clignote = calme ? 0 : Math.floor(t * (nuit ? 1.6 : 0.8)) % 2;
      const objets: Objet[] = [
        { maille: decor },
        { maille: heure === "matin" ? villes.jour : villes.nuit, sansOmbre: true },
        ...lampes.map((l, i) => ({ maille: heure !== "matin" && (i === clignote || calme) ? l.allumee : l.eteinte, sansOmbre: true })),
        ...(nuit ? [] : nuages.map((n) => ({ maille: n.maille, M: suite(translation(n.x + (calme ? 0 : Math.sin(t * 0.03 + n.g) * 4), n.y, n.z), echelle(1.6)), sansOmbre: true }))),
        ...collegues.filter((c) => Math.abs(c.x) < 14).flatMap((c) => c.pose().map(({ partie, M }) => ({ maille: pieces[partie], M, sansOmbre: true }))),
        ...plumes.map((p) => ({ maille: plume, M: suite(translation(p.x, p.y, p.z), tourZ(p.r), tourX(p.b), echelle(p.e * Math.min(1, p.vie * 2))) })),
        ...pigeon.pose().map(({ partie, M }) => ({ maille: pieces[partie], M })),
      ];
      const panneaux: PanneauPose[] = [{ p: enseigne, M: mul(translation(...ENSEIGNE.centre), echelle(ENSEIGNE.l, ENSEIGNE.h, 1)), lueur: heure === "matin" ? 0 : nuit ? 0.75 : 0.35 }];
      const figurines = [...acteurs.values()].flatMap((a, i) =>
        troupe.poser(a.qui, {
          x: a.x,
          y: a.haut + Math.sin(a.saute * Math.PI) * 0.22 + (a.parle > 0 && !calme ? Math.abs(Math.sin(t * 9)) * 0.045 : 0),
          z: -2.25,
          lacet: a.lacet,
          tangage: 0.06,
          ecrase: borne(a.vh * 0.02, -0.1, 0.14),
          roulis: a.parle > 0 && !calme ? Math.sin(t * 6.5) * 0.04 : 0,
          teinte: nuit ? [0.72, 0.76, 1.05] : [1.05, 1, 0.98],
          humeur: { nom: a.humeur, t: t * 1000, qui: i, parle: a.parle > 0 },
        }),
      );
      moteur.rendre({ vue, ambiance, objets, figurines, panneaux, pieces: [], ombre: { centre: [vue.cible[0], 0.8, -0.6], rayon: 7.5 }, t });
      bulles.forEach(placer);
    },
  };
  function retirer(b: Bulle) {
    bulles.delete(b);
    b.el.classList.add("part");
    setTimeout(() => b.el.remove(), calme ? 0 : 180);
    b.fin();
  }
  /** La bulle reste entière à l'écran ; sa pointe suit la tête. */
  function placer(b: Bulle) {
    const p = moteur!.projeter(b.ou());
    const l = b.el.offsetWidth;
    const h = b.el.offsetHeight;
    const y = Math.max(h + 12, p.y - 10);
    // En haut, elle laisse sa place au bouton du son.
    const x = borne(p.x, l / 2 + 10, innerWidth - l / 2 - (y - h < 62 ? 64 : 10));
    b.el.style.transform = `translate(${Math.round(x - l / 2)}px,${Math.round(y - h)}px)`;
    // Au-dessus d'une rangée de têtes, sa queue descend jusqu'au pigeon.
    const loin = !b.el.dataset.qui && acteurs.size > 1;
    b.el.classList.toggle("loin", loin);
    if (loin) b.el.style.setProperty("--fil", `${Math.round(Math.max(9, moteur!.projeter([pigeon.x + 0.1, 2.14, 0]).y - y))}px`);
    b.el.style.setProperty("--pointe", `${Math.round(borne(p.x - x + l / 2, 18, l - 18))}px`);
  }
  return s;
}
export type SceneToit = NonNullable<ReturnType<typeof creerScene>>;
