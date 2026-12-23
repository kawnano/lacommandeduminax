/**
 * Le studio : la scène entière et sa caméra. Trois décors, les comédiens, le public, le titre pendu en lettres jouets,
 * et de quoi prendre une photo d'un plan (affiches, pellicule, têtes) sans déranger ce qui se joue.
 */
import { creerPleinJour, type Ambiance, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import { echelle, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { ecrire, type Panneau } from "@/components/jeux/plein-jour/panneaux";
import { creerTroupe } from "@/components/jeux/plein-jour/troupe";
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import { PROPORTIONS } from "@/lib/figurines-animees";
import { boucle, borne, calme, doux, lisse, netteteSuivie } from "../commun/kit";
import type { Acteur } from "../commun/plateau";
import { creerComediens, placer } from "./comediens";
import { ASSISE, BROCHE, CLOU, construireKebab, construireSalon, PORTE } from "./decors";
import { COMEDIENS, SERIE, type Decor } from "./episode";
import { largeurMot, lettre } from "./lettres";
import type { Cadrage } from "./monteur";
import { applaudissez, camera, clap, main, perche, regle, SIEGES, spectateur, studio } from "./studio-decor";

const H = 2;
const tourX = (a: number): Matrice => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
const AMBIANCE: Ambiance = {
  soleil: [-0.26, 0.74, 0.68],
  cSoleil: [1.62, 1.42, 1.14],
  ciel: [0.5, 0.47, 0.54],
  sol: [0.4, 0.31, 0.29],
  brume: [0.012, 0.007, 0.016],
  densite: 0.012,
  haut: [0.012, 0.007, 0.016],
  bas: [0.02, 0.012, 0.026],
  montee: 1,
};
/** Les figurines gardent les couleurs qu'elles ont partout sur le site. */
const TEINTE = [1.07, 1.03, 1] as const;
/** Les couleurs des lettres du titre. */
const COULEURS = ["#f25c3a", "#ffc53d", "#35b5a6", "#f58fae", "#5a8ff0"];

export function creerStudio(toile: HTMLCanvasElement) {
  const moteur = creerPleinJour(toile, { forcer: true });
  if (!moteur) return null;
  const troupe = creerTroupe(moteur, H, new AbortController().signal);
  COMEDIENS.forEach(troupe.charger);
  /** Le milieu du visage, d'après les proportions : entre le cou et le haut. */
  const hauteurTete = (qui: string) => {
    const f = troupe.poser(qui, {})[0];
    const p = PROPORTIONS[qui as keyof typeof PROPORTIONS];
    if (!f || !p) return 1.3;
    const cou = (p.cou - f.modele.bas) * p.corps * f.taille;
    return cou + Math.min(p.hr * p.tete * f.taille, (H - cou) * 0.55);
  };
  const comediens = creerComediens(hauteurTete);
  const nettete = netteteSuivie();
  const tailler = () => moteur.taille(toile.clientWidth, toile.clientHeight, nettete.valeur());
  new ResizeObserver(tailler).observe(toile);
  tailler();
  const debout = () => toile.clientHeight > toile.clientWidth * 1.05;

  // Les volumes, une fois pour toutes ; un décor se construit quand on y va
  const m = {
    studio: moteur.mailler(studio()),
    eteint: moteur.mailler(applaudissez(false)),
    allume: moteur.mailler(applaudissez(true)),
    camera: moteur.mailler(camera()),
    perche: moteur.mailler(perche()),
    tetes: SIEGES.slice(0, 12).map((_, i) => moteur.mailler(spectateur(i))),
    main: moteur.mailler(main()),
    clap: moteur.mailler(clap()),
    regleBas: moteur.mailler(regle(true)),
    regleHaut: moteur.mailler(regle(false)),
    fond: moteur.mailler(new Maille().peindre("#f2b640", { braise: 0.4, brille: 0.05 }).boite(0, 1, -2.4, 9, 7, 0.1, 0, "z-")),
  };
  type Pret = { fixe: Objet; porte: Objet["maille"]; cadre: Objet["maille"] | null; tourne: Objet["maille"] | null };
  const decors = new Map<Decor, Pret>();
  function decorDe(d: Decor): Pret {
    let p = decors.get(d);
    if (!p) {
      const c = d === "kebab" ? construireKebab() : construireSalon(d === "voisin");
      decors.set(d, (p = { fixe: { maille: moteur!.mailler(c.fixe) }, porte: moteur!.mailler(c.porte), cadre: c.cadre && moteur!.mailler(c.cadre), tourne: c.tourne && moteur!.mailler(c.tourne) }));
    }
    return p;
  }

  // Le titre de la série : une maille par lettre, avec ses deux câbles
  const mots = SERIE.split(" ");
  const lignes = [`${mots[0]} ${mots[1]}`, mots.slice(2).join(" ")];
  const lettres = [...SERIE].flatMap((c, i) => {
    if (c === " ") return [];
    const maille = new Maille();
    lettre(maille, c, -largeurMot(c, 1) / 2, 0, -0.16, { taille: 1, epais: 0.32, biseau: 0.03, face: COULEURS[i % COULEURS.length], cote: "#fbf1dc", matiere: { brille: 0.85, braise: 0.05 } });
    maille.peindre("#cfc8d2", { brille: 0.6 });
    for (const x of [-0.16, 0.16]) maille.tube([[x, 0.6, -0.02], [x, 14, -0.02]], 0.013, 4);
    return [{ c, i, maille: moteur.mailler(maille), y: 12, v: 0, a: 0, va: 0 }];
  });
  /** Où pend chaque lettre : sur une ligne, ou deux quand l'écran est debout. */
  function grille() {
    const deux = debout();
    const taille = deux ? 6.1 / Math.max(...lignes.map((l) => largeurMot(l, 1))) : 10.6 / largeurMot(SERIE, 1);
    let x = 0;
    return lettres.map((q) => {
      const avant = SERIE.slice(0, q.i);
      const ligne = deux && q.i >= lignes[0].length + 1 ? 1 : 0;
      const debut = ligne ? avant.slice(lignes[0].length + 1) : avant;
      const texte = deux ? lignes[ligne] : SERIE;
      x = -largeurMot(texte, taille) / 2 + largeurMot(debut, taille) + largeurMot(q.c, taille) / 2;
      return { x, y: deux ? (ligne ? 6.05 : 6.05 + taille * 0.98) : 5.55, z: 1.9 + (q.i % 2) * 0.12, taille };
    });
  }

  // Ce qui s'écrit ou luit
  const peindre = (l: number, h: number, f: (g: CanvasRenderingContext2D) => void): Panneau => {
    const p = moteur.panneau(l, h);
    f(p.g);
    p.maj();
    return p;
  };
  const halo = peindre(128, 128, (g) => {
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, "rgba(255,224,160,.75)");
    d.addColorStop(0.35, "rgba(255,206,130,.26)");
    d.addColorStop(1, "rgba(255,196,120,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 128);
  });
  const faisceau = peindre(128, 256, (g) => {
    const d = g.createLinearGradient(0, 0, 0, 256);
    d.addColorStop(0, "rgba(255,236,200,.55)");
    d.addColorStop(1, "rgba(255,236,200,0)");
    g.fillStyle = d;
    g.filter = "blur(6px)";
    g.beginPath();
    g.moveTo(54, 0);
    g.lineTo(74, 0);
    g.lineTo(118, 256);
    g.lineTo(10, 256);
    g.fill();
  });
  const ciel = peindre(16, 256, (g) => {
    const d = g.createLinearGradient(0, 0, 0, 256);
    for (const [k, c] of [[0, "#1f2a63"], [0.35, "#4a3a8c"], [0.62, "#a04f94"], [0.82, "#f0846a"], [1, "#ffc07a"]] as const) d.addColorStop(k, c);
    g.fillStyle = d;
    g.fillRect(0, 0, 16, 256);
  });
  const craie = moteur.panneau(360, 310);
  const ouvert = moteur.panneau(256, 96);
  // Les panneaux écrits attendent la police du site
  void Promise.all([document.fonts.load("400 20px Geologica"), document.fonts.load("600 20px Geologica")]).then(() => {
    const g = craie.g;
    ecrire(g, "Le menu", { x: 10, y: 4, l: 340, h: 60, police: "600 $ Geologica", max: 46, couleur: "#fff3d6" });
    ["Complet …… 8", "Très complet … 11", "Trop …… 15", "Une eau …… 2"].forEach((l, i) => ecrire(g, l, { x: 24, y: 74 + i * 56, l: 312, h: 52, police: "400 $ Geologica", max: 34, couleur: i === 3 ? "#8fe0b0" : "#f3ead6", aligne: "left" }));
    craie.maj();
    ecrire(ouvert.g, "OUVERT", { x: 8, y: 4, l: 240, h: 88, police: "600 $ Geologica", max: 62, couleur: "#d8432c" });
    ouvert.maj();
  });
  const ardoise = moteur.panneau(512, 300);

  const S = {
    decor: "salon" as Decor,
    porte: 0,
    porteBut: 0,
    panneau: 0,
    panneauBut: 0,
    allume: false,
    cadre: 0.1,
    vCadre: 0,
    cadreBut: 0.1,
    rit: 0,
    applaudit: 0,
    perche: 0,
    percheBut: 0,
    percheEn: [0, 3, 0] as P3,
    lettres: false,
    clap: -1,
    gel: false,
    accueil: true,
    t: 0,
  };
  let plan: Cadrage & { t0: number; d: number } = { type: "large", t0: 0, d: 1 };
  let vue: Vue = { cible: [0, 2.4, 0], lacet: 0, pente: 0.1, demiL: 7, demiH: 4.4, fov: 0.42, marges: [0, 0, 0, 0] };
  let marges: Vue["marges"] = [0, 0, 0, 0];
  let douceur = 0;

  /** Le cadre d'un plan, d'après l'endroit où sont les comédiens et la forme de l'écran. */
  function resoudre(c: Cadrage, u: number): Vue {
    const v = debout();
    const k = 1 - (c.pousse ?? 0) * (calme ? 0 : lisse(u));
    const cote = c.cote ?? 0;
    const base = { fov: 0.42, marges };
    const tete = c.qui ? comediens.tete(c.qui, c.type === "porte") : ([0, 1.7, -0.7] as P3);
    const seul = (demiL: number, demiH: number, bas: number, lacet: number): Vue => ({ ...base, cible: [tete[0] + cote * 0.16, tete[1] - bas, tete[2]], lacet: lacet * cote + tete[0] * 0.03, pente: 0.05, demiL: demiL * k, demiH: demiH * k });
    if (c.type === "gros") return seul(0.92, 0.92, 0.02, 0.26);
    if (c.type === "serre") return seul(v ? 1.02 : 1.12, 1.12, 0.1, 0.3);
    if (c.type === "poitrine") return seul(v ? 1.2 : 1.32, 1.42, 0.3, 0.24);
    if (c.type === "porte") return { ...base, cible: [PORTE.x - 0.05, 1.5, PORTE.z + 0.7], lacet: -0.2, pente: 0.05, demiL: 1.55 * k, demiH: 1.85 * k };
    if (c.type === "large") {
      if (S.accueil || S.lettres) return v ? { ...base, cible: [0, 3.35, -0.4], lacet: 0, pente: 0.08, demiL: 3.75, demiH: 4.4 } : { ...base, cible: [0, 3.1, 0], lacet: Math.sin(S.t * 0.15) * (calme ? 0 : 0.03), pente: 0.08, demiL: 6.3, demiH: 4.1 };
      if (v) return { ...base, cible: [0.5, 2.3, -0.4], lacet: 0, pente: 0.1, demiL: 4.1 * k, demiH: 4 * k };
      return { ...base, cible: [0, 2.75, 0], lacet: 0, pente: 0.1, demiL: 7 * k, demiH: 4.15 * k };
    }
    const ceux = c.type === "duo" && c.qui && c.avec ? [c.qui, c.avec] : comediens.presents().map((q) => q.qui);
    const pts = (ceux.length ? ceux : [""]).map((q) => comediens.tete(q));
    const [g, d] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
    const z = pts.reduce((s, p) => s + p[2], 0) / pts.length;
    const y = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const large = Math.min((d - g) / 2 + (v ? 0.95 : 1.2), v ? 3.9 : 6);
    return { ...base, cible: [(g + d) / 2, y - 0.25, z], lacet: ((g + d) / 2) * 0.03, pente: 0.07, demiL: large * k, demiH: 1.62 * k };
  }
  function filmer(c: Cadrage, d: number, glisse = 0) {
    plan = { ...c, t0: S.t, d };
    douceur = calme ? 0 : glisse;
    // La perche tombe parfois dans le champ, jamais deux fois de suite
    if (c.type === "duo" || c.type === "ensemble") {
      S.percheBut = S.percheBut ? 0 : 1;
      const x = c.qui ? comediens.tete(c.qui)[0] : 0;
      S.percheEn = [x * 0.4 + 0.25, debout() ? 3.0 : 2.62, 0.3];
    } else S.percheBut = 0;
    if (!douceur) S.perche = S.percheBut ? 0.2 : 0;
  }

  function avancer(dt: number) {
    if (S.gel) return;
    S.t += dt;
    comediens.avancer(dt);
    S.porte = doux(S.porte, S.porteBut, dt, S.porteBut ? 7 : 13);
    S.panneau = doux(S.panneau, S.panneauBut, dt, 4);
    S.perche = doux(S.perche, S.percheBut, dt, 2.2);
    S.rit = Math.max(0, S.rit - dt);
    S.applaudit = Math.max(0, S.applaudit - dt);
    S.vCadre += ((S.cadreBut - S.cadre) * 60 - S.vCadre * 4.5) * dt;
    S.cadre += S.vCadre * dt;
    if (S.clap >= 0) S.clap += dt;
    grille().forEach((g, i) => {
      const q = lettres[i];
      const retard = S.lettres ? tombe + i * 0.13 : 0;
      const but = S.lettres && S.t > retard ? g.y : g.y + 9;
      if (calme) q.y = but;
      else {
        q.v += ((but - q.y) * 90 - q.v * 11) * Math.min(dt, 0.03);
        q.y += q.v * Math.min(dt, 0.03);
        q.va += (-q.a * 26 - q.va * 1.6) * dt + (S.lettres && S.t > retard && S.t - dt <= retard ? (i % 2 ? 1 : -1) * 0.9 : 0);
        q.a += q.va * dt;
      }
    });
    const v = resoudre(plan, borne((S.t - plan.t0) / plan.d));
    if (!douceur) vue = v;
    else {
      const k = 1 - Math.exp(-dt * douceur);
      const g = (a: number, b: number) => a + (b - a) * k;
      vue = { cible: vue.cible.map((x, i) => g(x, v.cible[i])) as P3, lacet: g(vue.lacet, v.lacet), pente: g(vue.pente, v.pente), demiL: g(vue.demiL, v.demiL), demiH: g(vue.demiH, v.demiH), fov: v.fov, marges: vue.marges.map((x, i) => g(x, v.marges[i])) as Vue["marges"] };
    }
    if (nettete.mesurer(dt)) tailler();
  }
  let tombe = 0;

  function objets(large: boolean): Objet[] {
    const d = decorDe(S.decor);
    const o: Objet[] = [d.fixe, { maille: d.porte, M: suite(translation(PORTE.x + PORTE.l / 2, 0, PORTE.z + 0.04), tourY(lisse(S.porte) * 1.72)) }];
    if (d.cadre) o.push({ maille: d.cadre, M: suite(translation(...CLOU[S.decor]), tourZ(S.cadre), echelle(S.decor === "kebab" ? 1 : 0.86)) });
    if (d.tourne) o.push({ maille: d.tourne, M: suite(translation(...BROCHE), tourY(S.t * 0.7)) });
    if (S.perche > 0.02) o.push({ maille: m.perche, M: translation(S.percheEn[0] + Math.sin(S.t * 1.7) * 0.05, S.percheEn[1] + (1 - S.perche) * 2.4 + Math.sin(S.t * 2.3) * 0.03, S.percheEn[2]), sansOmbre: true });
    o.push({ maille: m.studio, sansOmbre: true });
    if (large) {
      const y = 5.75 + (1 - S.panneau) * 5;
      if (S.panneau > 0.02) {
        const M = suite(translation(debout() ? 0.5 : 0, y, 2.4), tourX(0.1), echelle(debout() ? 0.92 : 1.12));
        o.push({ maille: m.eteint, M, sansOmbre: true });
        if (S.allume && (calme || Math.sin(S.t * 13) > -0.8)) o.push({ maille: m.allume, M: suite(M, translation(0, 0, 0.012)), sansOmbre: true });
      }
      if (plan.type === "large") o.push({ maille: m.camera, M: suite(translation(debout() ? 3.4 : 6.6, -0.32, 5.6), tourY(0.5 + Math.sin(S.t * 0.3) * 0.08), echelle(1.05)), sansOmbre: true });
      SIEGES.forEach(([x, by, z], i) => {
        // Les gradins du bas ne se voient que sur un écran debout
        if (debout() ? Math.abs(x - vue.cible[0]) > 5 : i > 15) return;
        const rit = !calme && S.rit > 0 ? Math.abs(Math.sin(S.t * 13 + i * 2.1)) * 0.1 * Math.min(1, S.rit) : 0;
        const saute = !calme && S.applaudit > 0 ? Math.abs(Math.sin(S.t * 7 + i)) * 0.07 : 0;
        const M = suite(translation(x, by + rit + saute, z), tourZ(Math.sin(S.t * 0.7 + i * 3) * 0.05 + (S.rit > 0 && !calme ? Math.sin(S.t * 6 + i) * 0.08 : 0)), tourY(Math.sin(i * 9) * 0.3));
        o.push({ maille: m.tetes[i % m.tetes.length], M, sansOmbre: true });
        if (S.applaudit > 0 && i % 2 === 0) {
          const e = calme ? 0.12 : 0.05 + Math.abs(Math.sin(S.t * 15 + i * 1.3)) * 0.2;
          const h = Math.min(1, S.applaudit * 2) * 1.0;
          for (const s of [-1, 1]) o.push({ maille: m.main, M: suite(translation(x + s * e + 0.35, by + h, z - 0.3), tourZ(s * 0.12)), sansOmbre: true });
        }
      });
    }
    const g = grille();
    lettres.forEach((q, i) => {
      if (q.y > g[i].y + 7) return;
      const { x, z, taille } = g[i];
      // La lettre se balance au bout de ses câbles : le pivot est loin au-dessus
      o.push({ maille: q.maille, M: suite(translation(x, q.y + 5, z), tourZ(q.a * 0.16), translation(0, -5, 0), echelle(taille)), sansOmbre: true });
    });
    if (S.clap >= 0) {
      const a = S.clap < 0.55 ? 0.62 : S.clap < 0.64 ? 0.62 * (1 - (S.clap - 0.55) / 0.09) : 0;
      const entre = lisse(S.clap / 0.3) - lisse((S.clap - 0.95) / 0.25);
      const M = clapM(entre);
      o.push({ maille: m.clap, M, sansOmbre: true }, { maille: m.regleBas, M: suite(M, translation(-1, 0.74, 0.02)), sansOmbre: true }, { maille: m.regleHaut, M: suite(M, translation(-1, 0.8, 0.02), tourZ(a)), sansOmbre: true });
    }
    return o;
  }
  const clapM = (entre: number) => {
    const k = Math.min(1.55, vue.demiL * 0.56, vue.demiH * 0.56); // il tient dans le cadre, même serré
    return suite(translation(vue.cible[0], vue.cible[1] - (1 - entre) * 9 - 0.15, 3.4), tourZ(calme ? 0 : (1 - entre) * 0.5 - 0.04), echelle(k));
  };

  function panneaux(large: boolean): PanneauPose[] {
    const o: PanneauPose[] = [];
    const luit = (x: number, y: number, z: number, r: number, opacite: number): PanneauPose => ({ p: halo, M: suite(translation(x, y, z), echelle(r, r, 1)), opacite, lueur: 1 });
    if (S.decor === "kebab") {
      o.push({ p: craie, M: suite(translation(...CLOU.kebab), tourZ(S.cadre), translation(0, -0.72, 0.045), echelle(1.36, 1.17, 1)), lueur: 0.6 });
      const M = suite(translation(PORTE.x + PORTE.l / 2, 0, PORTE.z + 0.04), tourY(lisse(S.porte) * 1.72), translation(-PORTE.l / 2, 2.35, 0.056), echelle(0.8, 0.29, 1));
      o.push({ p: ouvert, M, lueur: 0.5 }, luit(-4.7, 2.9, -2.9, 3.4, 0.35), luit(-0.95, 4.1, -2.85, 5.6, 0.22));
    } else {
      o.unshift({ p: ciel, M: suite(translation(0, 2.35, PORTE.z - 4.7), echelle(13, 4.7, 1)), lueur: 1 });
      o.push(luit(-2.75, 2.6, -1.4, 3.6, 0.75));
      if (S.decor === "salon") o.push(luit(-4.35, 4.0, -1.3, 2.6, 0.6));
      else o.push(luit(-5.35, 3.5, -2.3, 2.6, 0.4));
    }
    if (large) {
      for (const [x, z, a] of [[-6.4, 1.7, 0.18], [-4, 1.7, 0.1], [4, 1.7, -0.1], [6.4, 1.7, -0.18]] as const) o.push({ p: faisceau, M: suite(translation(x, 5.6, z), tourZ(a), translation(0, -2.2, 0), echelle(3.2, 4.6, 1)), opacite: 0.3, lueur: 1 });
      if (S.allume) o.push(luit(0, 5.75, 2.7, 8.5, 0.35));
    }
    if (S.clap >= 0) {
      const entre = lisse(S.clap / 0.3) - lisse((S.clap - 0.95) / 0.25);
      o.push({ p: ardoise, M: suite(clapM(entre), translation(0, -0.02, 0.045), echelle(1.92, 1.2, 1)), lueur: 0.8 });
    }
    return o;
  }

  const enPose = (a: Acteur, i: number, t: number, vit: boolean) => {
    const { qui, humeur, parle, ...pose } = a;
    return troupe.poser(qui, { teinte: TEINTE, ...pose, humeur: vit ? { nom: humeur ?? "neutre", t, qui: "scene", parle } : undefined });
  };
  let lieu = 0;
  function dessiner() {
    if (moteur!.perdue()) return;
    const large = plan.type === "large" || (debout() && vue.demiL > 1.75);
    const poses = comediens.poses();
    // Quand ils sont nombreux, un visage hors champ n'a pas besoin de vivre
    const champ = (vue.demiL + 1.2) * (debout() ? 1 : Math.max(1, (toile.clientWidth / toile.clientHeight) * (vue.demiH / vue.demiL)));
    const figurines = poses.flatMap((a, i) => enPose(a, i, S.t * 1000 + lieu, poses.length < 6 || Math.abs((a.x ?? 0) - vue.cible[0]) < champ + 0.4));
    moteur!.rendre({ vue, ambiance: AMBIANCE, objets: objets(large), panneaux: panneaux(large), figurines, pieces: [], ombre: { centre: [0, 1.2, -0.6], rayon: 7.6 }, t: S.t });
  }

  /** La pose d'une photo : immobile, avec la tête qu'il faut. Le visage a fini de changer, et ne cligne pas. */
  function figer(qui: string, humeur: NomExpression, pose: Partial<Acteur>, cleVisage: string) {
    const f = troupe.poser(qui, { teinte: TEINTE, ...(pose as object) })[0];
    if (!f) return [];
    const graine = [...qui].reduce((s, c) => s + c.charCodeAt(0), 0) % 17;
    lieu += 3400 * 3;
    const base = S.t * 1000 + lieu;
    const n = Math.ceil(base / 3400 + graine * 0.37);
    const T = (n + 0.955 - graine * 0.37) * 3400;
    f.modele.visage?.vivre({ nom: "neutre", t: T - 900, qui: cleVisage });
    f.modele.visage?.vivre({ nom: humeur, t: T - 800, qui: cleVisage });
    lieu = T + 200 - S.t * 1000;
    return [{ ...f, humeur: { nom: humeur, t: T, qui: cleVisage } }];
  }
  type Photo = { decor?: Decor; vue: Omit<Vue, "marges" | "fov"> & { fov?: number }; acteurs: { qui: string; humeur: NomExpression; pose: Partial<Acteur> }[]; fond?: boolean };
  function photo(cible: HTMLCanvasElement, p: Photo) {
    const [L, Ht] = [toile.clientWidth, toile.clientHeight];
    if (!L || !Ht || moteur!.perdue()) return;
    const avant = S.decor;
    const [porte, clapAvant, tableau] = [S.porte, S.clap, S.panneau];
    if (p.decor) S.decor = p.decor;
    Object.assign(S, { porte: 0, clap: -1, panneau: 0 });
    const v: Vue = { fov: 0.42, ...p.vue, marges: [0, 0, 0, 0] };
    const figurines = p.acteurs.flatMap((a) => figer(a.qui, a.humeur, a.pose, "photo"));
    const lettresLa = S.lettres;
    moteur!.rendre({ vue: v, ambiance: AMBIANCE, objets: p.fond ? [{ maille: m.fond, sansOmbre: true }] : objets(false).filter((o) => !lettres.some((q) => q.maille === o.maille)), panneaux: p.fond ? [] : panneaux(false), figurines, pieces: [], ombre: { centre: [0, 1.2, -0.6], rayon: 7.6 }, t: S.t });
    // Le cadre demandé, au milieu de la toile
    const k = Math.min(L / (2 * v.demiL), Ht / (2 * v.demiH)) * (toile.width / L);
    const [l, h] = [v.demiL * 2 * k, v.demiH * 2 * k];
    const g = cible.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    const r = Math.max(cible.width / l, cible.height / h);
    const [sl, sh] = [cible.width / r, cible.height / r];
    g.drawImage(toile, (toile.width - sl) / 2, (toile.height - sh) / 2, sl, sh, 0, 0, cible.width, cible.height);
    Object.assign(S, { decor: avant, porte, clap: clapAvant, panneau: tableau, lettres: lettresLa });
    dessiner();
  }

  return {
    S,
    comediens,
    debout,
    filmer,
    photo,
    hauteurTete,
    /** Prépare un décor et sa distribution. */
    regler(decor: Decor, presents: readonly string[], arrivants: readonly string[], la: readonly string[]) {
      decorDe(decor);
      S.decor = decor;
      Object.assign(S, { porte: 0, porteBut: 0, cadre: 0.1, vCadre: 0, cadreBut: 0.1 });
      comediens.installer(decor, placer(decor, presents, arrivants), la);
    },
    margesA(v: Vue["marges"], sec = true) {
      marges = v;
      if (sec) vue = { ...vue, marges: v };
    },
    lettresA(la: boolean) {
      S.lettres = la;
      tombe = S.t + 0.05;
    },
    ecrireClap(titre: string) {
      const { g, l, h } = ardoise;
      g.clearRect(0, 0, l, h);
      ecrire(g, titre, { x: 24, y: 14, l: l - 48, h: 170, police: "600 $ Geologica", max: 84, couleur: "#fbf1dc" });
      g.fillStyle = "#fbf1dc55";
      g.fillRect(20, 196, l - 40, 4);
      ecrire(g, "Prise 1, sans doute la bonne", { x: 24, y: 208, l: l - 48, h: 74, police: "400 $ Geologica", max: 34, couleur: "#ffc53d" });
      ardoise.maj();
    },
    claquer() {
      S.cadreBut = S.cadreBut > 0.3 ? 0.1 : 0.42;
      S.vCadre = 5;
    },
    projeter: moteur.projeter,
    assise: () => ASSISE[S.decor],
    prete: () => COMEDIENS.every((q) => troupe.poser(q, {}).length > 0),
    lancer: (pas: (dt: number) => void) => boucle((dt) => (pas(dt), avancer(dt)), dessiner),
  };
}
export type Studio = NonNullable<ReturnType<typeof creerStudio>>;
