/**
 * Le couloir des loges : une porte par ami, son papier peint, son objet fétiche, de la lumière sous la porte s'il est là.
 * On le parcourt du doigt ; sa propre figurine marche avec nous et entre.
 */
import { surnomDe } from "@/lib/bande";
import { echelle, mul, suite, tourY, tourZ, translation } from "@/components/jeux/plein-jour/matrices";
import { AMBIANCES } from "./ambiances";
import { parId } from "./catalogue";
import type { Decor } from "./decor";
import type { P3 } from "./format";
import type { Envoi, Halo, Image3d, Lampe, ModeleFigurine, Moteur, Objet, PoseFigurine, Scene } from "./moteur";
import { MURS, SOLS } from "./piece";
import { mouvoir, RIGIDE, type ModelePieces } from "./pieces";
import { PROFILS, type Profil } from "./profils";
import type { sons as Sons } from "./sons";
import { nuance, Volume } from "./volume";

const TRAVEE = 3.7;
const HAUT = 3.5;
/** La porte dans sa travée, et l'objet fétiche à côté. */
const PORTE = { x: -0.78, l: 1.22, h: 2.3, z: 0.2 };
const FETICHE = 0.98;
const LARGEUR_SOL = 5.6;
const PORTES_COULEURS = ["#c8443a", "#2f8078", "#5a62a8", "#d99a3c", "#8a3a5a", "#3f62b5", "#4d7a45"];

export type Couloir = ReturnType<typeof creerCouloir>;
export function creerCouloir(moteur: Moteur, decor: Decor, sons: typeof Sons, calme: boolean) {
  const mailles = new Map<string, Envoi>();
  const maille = (cle: string, faire: (v: Volume) => void, sol = false) => {
    let e = mailles.get(cle);
    if (!e) {
      const v = new Volume();
      faire(v);
      mailles.set(cle, (e = moteur.mailler(v, { ao: sol })));
    }
    return e;
  };
  const plaques = new Map<string, WebGLTexture>();
  const plaque = (p: Profil) => ecrit(surnomDe(p.id).toUpperCase(), "#2a1c08");
  function ecrit(nom: string, encre: string, corps = 62) {
    let t = plaques.get(nom);
    if (!t) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 112;
      const g = c.getContext("2d")!;
      g.textAlign = "center";
      g.textBaseline = "middle";
      let k = corps;
      do g.font = `${(k -= 2)}px Bungee, sans-serif`;
      while (g.measureText(nom).width > 470 && k > 20);
      g.fillStyle = encre;
      g.fillText(nom, 256, 60);
      plaques.set(nom, (t = moteur.texture(c)));
    }
    return t;
  }
  const centre = (i: number) => i * TRAVEE;
  const xPorte = (i: number) => centre(i) + PORTE.x;

  let x = 0;
  let but = 0;
  let vitesse = 0;
  let moi: { modele: ModeleFigurine; pose: Omit<PoseFigurine, "modele" | "x" | "y" | "z" | "taille" | "lacet"> } | null = null;
  const corps = { x: 0, z: 1.5, lacet: 0.2, phase: 0, marche: false };
  let version = 0;
  let survol = -1;
  let entree: { i: number; t: number } | null = null;
  const ouvertes = PROFILS.map(() => 0);
  const amis = new Map<string, ModeleFigurine | null>();
  let chargerAmi: ((id: string) => Promise<ModeleFigurine>) | null = null;

  /** Chez qui il y a du nouveau depuis notre dernière visite. */
  let neufs: ReadonlySet<string> = new Set();

  function vivre(dt: number, t: number, tenu: boolean) {
    const max = centre(PROFILS.length - 1);
    if (!tenu) {
      if (Math.abs(vitesse) > 0.3) {
        x += vitesse * dt;
        vitesse *= Math.exp(-dt * 4);
        but = Math.max(0, Math.min(PROFILS.length - 1, Math.round(x / TRAVEE)));
      } else x += (centre(but) - x) * (calme ? 1 : 1 - Math.exp(-dt * 7));
    }
    x = Math.max(-1, Math.min(max + 1, x));
    // La figurine marche jusqu'à la porte que l'on regarde, puis se tourne vers nous ; pour entrer, elle passe la porte.
    const dans = entree ? Math.max(0, entree.t - 0.35) : 0;
    const vx = entree ? xPorte(entree.i) : xPorte(Math.round(x / TRAVEE)) + 1.15;
    const vz = entree ? (ouvertes[entree.i] > 0.6 ? 0.25 : 1.0) : 1.35;
    const d = Math.hypot(vx - corps.x, vz - corps.z);
    if (Math.abs(vx - corps.x) > 9) corps.x = vx - Math.sign(vx - corps.x) * 5;
    corps.marche = d > 0.06;
    if (corps.marche) {
      const v = Math.min(d / dt, Math.min(6, 1.9 + d * 0.8));
      corps.x += ((vx - corps.x) / d) * v * dt;
      corps.z += ((vz - corps.z) / d) * v * dt;
      const avant = corps.phase;
      corps.phase += dt * (8 + v);
      if (Math.floor(avant / Math.PI) !== Math.floor(corps.phase / Math.PI)) sons.pas();
    }
    const vise = corps.marche ? Math.atan2(vx - corps.x, vz - corps.z) : entree ? Math.PI : 0.15;
    corps.lacet += ((((vise - corps.lacet) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * (1 - Math.exp(-dt * 11));
    PROFILS.forEach((_, i) => {
      const o = entree?.i === i && entree.t > 0.25 ? 1 : survol === i && !entree ? 0.16 : 0;
      const q = calme ? o : ouvertes[i] + (o - ouvertes[i]) * (1 - Math.exp(-dt * 8));
      if (Math.abs(q - ouvertes[i]) > 1e-4) version++;
      ouvertes[i] = q;
    });
    if (entree) entree.t += dt;
    void dans;
    // Les compagnons attendent devant la porte de ceux qui sont là.
    for (const [i, p] of PROFILS.entries())
      if (p.ici && p.compagnon && chargerAmi && Math.abs(centre(i) - x) < TRAVEE * 1.4 && !amis.has(p.compagnon)) {
        const id = p.compagnon;
        amis.set(id, null);
        void chargerAmi(id).then((m) => amis.has(id) && amis.set(id, m)).catch(() => {});
      }
    void t;
  }

  function scene(l: number, h: number, t: number, marges: [number, number, number, number]): Scene {
    const objets: Objet[] = [];
    const images: Image3d[] = [];
    const halos: Halo[] = [];
    const lampes: Lampe[] = [];
    const figurines: PoseFigurine[] = [];
    const utile = h - marges[0] - marges[2];
    const tan = Math.tan(0.25);
    // En hauteur, la porte et sa plaque ; en largeur, une travée entière.
    const dist = Math.max((HAUT + 0.55) / 2 / tan / (utile / h), 3.3 / 2 / (tan * (l / h)));
    const demi = (dist + 1) * tan * (l / h) + 1;
    const premier = Math.max(-2, Math.floor((x - demi) / TRAVEE + 0.5));
    const dernier = Math.min(PROFILS.length + 1, Math.ceil((x + demi) / TRAVEE - 0.5));
    for (let i = premier; i <= dernier; i++) {
      const p = PROFILS[i];
      const X = translation(centre(i), 0, 0);
      const a = AMBIANCES.find((q) => q.id === p?.ou)?.loge;
      const mur = MURS.find((q) => q.id === a?.mur) ?? MURS[3];
      const cm = mur.couleurs[(a?.cm ?? 2) % mur.couleurs.length];
      const sol = SOLS.find((q) => q.id === a?.sol) ?? SOLS[0];
      const cs = sol.couleurs[(a?.cs ?? 1) % sol.couleurs.length];
      objets.push({ maille: maille(`mur|${mur.id}|${a?.cm ?? 2}`, (v) => mur.faire(v, TRAVEE, HAUT, cm)), M: X, piece: true });
      objets.push({ maille: maille(`sol|${sol.id}|${a?.cs ?? 1}`, (v) => sol.faire(v, TRAVEE, LARGEUR_SOL, cs)), M: translation(centre(i), 0, LARGEUR_SOL / 2), piece: true });
      objets.push({
        maille: maille("pilier", (v) => {
          v.bois("#4a2c22").bloc(0, HAUT / 2, 0.14, 0.15, HAUT / 2, 0.16, 0.05);
          v.or().bloc(0, HAUT - 0.12, 0.16, 0.2, 0.06, 0.2, 0.04).bloc(0, 0.14, 0.16, 0.2, 0.14, 0.2, 0.05).etoile(0, 2.55, 0.32, 0.11, 0.05);
          v.bois("#33201a").bloc(0, 0.03, LARGEUR_SOL / 2 + 0.1, 0.05, 0.02, LARGEUR_SOL / 2 - 0.15, 0.015);
        }, true),
        M: translation(centre(i) - TRAVEE / 2, 0, 0),
      });
      if (!p) continue;
      const couleur = PORTES_COULEURS[i % PORTES_COULEURS.length];
      const { l: L, h: H, z: Z } = PORTE;
      const D = mul(X, translation(PORTE.x, 0, 0));
      objets.push({
        maille: maille("cadre", (v) => {
          v.or("#e8ae3a");
          for (const s of [-1, 1]) v.bloc(s * (L / 2 + 0.09), H / 2 + 0.05, Z * 0.6, 0.09, H / 2 + 0.05, Z * 0.6 + 0.05, 0.05);
          v.bloc(0, H + 0.12, Z * 0.6, L / 2 + 0.24, 0.1, Z * 0.6 + 0.08, 0.05);
          v.or("#f5cf6c").bloc(0, H + 0.48, Z * 0.5 + 0.1, 0.86, 0.2, 0.07, 0.06);
          v.or("#c98d2a").bloc(0, H + 0.48, Z * 0.5 + 0.06, 0.92, 0.26, 0.06, 0.06);
        }, true),
        M: D,
      });
      // Ce qu'on voit derrière : la lumière de sa loge.
      objets.push({ maille: maille("fond", (v) => v.lueur("#ffd08a", 0.7).bloc(0, H / 2, 0.06, L / 2, H / 2, 0.01, 0.005)), M: D, allume: p.ici ? 1 : 0.25, sansOmbre: true });
      objets.push({ maille: maille("fente", (v) => v.lueur("#ffcf80", 1).bloc(0, 0.018, Z + 0.09, L / 2 - 0.03, 0.012, 0.015, 0.005)), M: D, allume: p.ici ? 1.6 : 0, sansOmbre: true });
      const o = ouvertes[i];
      objets.push({
        maille: maille(`porte|${couleur}`, (v) => {
          v.laque(couleur).bloc(L / 2, H / 2 + 0.015, 0, L / 2 - 0.015, H / 2 - 0.02, 0.05, 0.03);
          for (const [y, d] of [[0.55, 0.36], [1.68, 0.42]]) v.laque(nuance(couleur, 0.82)).bloc(L / 2, y, 0.045, L / 2 - 0.17, d, 0.02, 0.018);
          v.or().etoile(L / 2, 1.7, 0.075, 0.3, 0.07).boule(L - 0.13, 1.08, 0.12, 0.062, 0.062, 0.062, 16).fut(L - 0.13, 1.0, 0.05, 0.03, 0.01, 0.005, 10);
          v.or("#c98d2a").bloc(L / 2, 0.14, 0.05, L / 2 - 0.06, 0.09, 0.012, 0.01);
        }, true),
        M: suite(D, translation(-L / 2, 0, Z), tourY(-o * 1.75)),
        choisi: survol === i && !entree ? 0.35 : 0,
        mobile: o > 0.001,
      });
      if (neufs.has(p.id)) {
        // Un petit panneau pendu à la poignée : quelque chose a changé derrière cette porte.
        const pend = calme ? 0.05 : Math.sin(t * 1.9 + i) * 0.07 + 0.03;
        const N = suite(D, translation(-L / 2, 0, Z), tourY(-o * 1.75), translation(L - 0.13, 1.07, 0.15), tourZ(pend));
        objets.push({
          maille: maille("neuf", (v) => {
            v.or().tube([[-0.16, -0.17, 0], [0, 0.02, 0.01], [0.16, -0.17, 0]], 0.012);
            v.or("#d99a2b").bloc(0, -0.36, 0, 0.29, 0.2, 0.02, 0.05).laque("#c8281c").bloc(0, -0.36, 0.012, 0.265, 0.175, 0.02, 0.045);
            v.or("#ffd45c").etoile(0, -0.28, 0.034, 0.075, 0.03);
          }),
          M: N, mobile: true, allume: 1,
        });
        images.push({ texture: ecrit("NOUVEAU", "#fff4d6", 98), M: suite(N, translation(0, -0.45, 0.04), echelle(0.54, 0.118, 1)) });
      }
      images.push({ texture: plaque(p), M: suite(D, translation(0, H + 0.48, Z * 0.5 + 0.18), echelle(1.62, 0.354, 1)) });
      objets.push({
        maille: maille(`paillasson|${couleur}`, (v) => {
          v.tissu(nuance(couleur, 0.7)).bloc(0, 0.02, 0.95, 0.62, 0.02, 0.32, 0.018);
          v.tissu("#f0d9a8").bloc(0, 0.026, 0.95, 0.52, 0.02, 0.23, 0.015).tissu(nuance(couleur, 0.85)).bloc(0, 0.032, 0.95, 0.47, 0.02, 0.18, 0.012);
        }),
        M: D,
      });
      const f = parId.get(p.signe);
      if (f) {
        const g = decor.maillage(f, f.id === "affiche-jeu" ? 0 : 0);
        const k = Math.min(1, 1.5 / f.l);
        const M = suite(X, f.pose === "mur" ? translation(FETICHE, 1.85, 0.12) : translation(FETICHE, 0, 0.35 + (f.p * k) / 2), echelle(k));
        objets.push({ maille: g.corps, M, allume: 1 });
        if (g.verre) {
          /* rien : les vitres d'un objet fétiche ne se voient pas de si loin */
        }
        f.parties?.forEach((q, n) => objets.push({ maille: g.parties[n], M: mul(M, translation(...q.pivot)) }));
        for (const e of f.ecrans ?? []) {
          const texture = decor.ecrans.texture(e.quoi, 0, true);
          if (texture) images.push({ texture, M: suite(M, translation(e.x, e.y, e.z), echelle(e.l, e.h, 1)) });
        }
      }
      // L'applique au-dessus de la porte
      const y = H + 0.98;
      objets.push({ maille: maille("applique", (v) => v.or().fut(0, y - 0.13, 0.13, 0.07, 0.07, 0.03, 16).lueur("#fff0c4", 1).boule(0, y, 0.15, 0.1, 0.1, 0.1, 18)), M: D, allume: p.ici ? 1 : 0.06 });
      if (p.ici) {
        const pres = Math.abs(centre(i) - x);
        lampes.push({ x: xPorte(i), y: y - 0.05, z: 0.55, portee: 4.4, c: [1.5, 1.05, 0.55] });
        halos.push({ x: xPorte(i), y, z: 0.28, e: 0.62, c: [1, 0.78, 0.42], a: 0.34 });
        const ami = p.compagnon ? amis.get(p.compagnon) : null;
        if (ami && pres < TRAVEE * 2.4) {
          const s = calme ? 0 : Math.abs(Math.sin(t * 2.2 + i));
          const m = "groupes" in ami ? (ami as ModelePieces) : null;
          const ou = { x: xPorte(i) - 0.98, z: 0.95, lacet: 0.5 };
          if (m) figurines.push({ modele: m, proportions: RIGIDE, y: 0, ...ou, taille: 0.36, pieces: mouvoir(m, pres < 0.5 ? "joie" : "repos", t + i, calme) });
          else figurines.push({ modele: ami, proportions: { hr: 0.5, cou: -0.4, hanche: -1.12, larg: 0.4, tete: 1, corps: 1, bas: -1.44 }, x: xPorte(i) - 0.98, y: s * 0.05, z: 0.95, taille: 0.3, lacet: 0.5, ecrase: calme ? 0 : (0.5 - s) * -0.05, fantome: p.compagnon === "fantome" ? 0.28 : 0 });
        }
      }
    }
    lampes.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    if (moi) {
      const s = corps.marche ? Math.sin(corps.phase) * 0.72 : 0;
      figurines.push({
        modele: moi.modele, ...moi.pose, x: corps.x, y: corps.marche && !calme ? Math.abs(Math.cos(corps.phase)) * 0.055 : 0, z: corps.z, taille: 0.68, lacet: corps.lacet, jA: s, jB: -s,
        ecrase: calme ? 0 : corps.marche ? 0 : Math.sin(t * 2) * 0.013, humeur: { nom: corps.marche ? "sourire" : "content", t: t * 1000, qui: "couloir" },
      });
    }
    const zoom = entree && !calme ? Math.min(1, Math.max(0, entree.t - 0.55) / 0.75) : 0;
    const z2 = zoom * zoom;
    const cx = entree ? x + (xPorte(entree.i) - x) * Math.min(1, entree.t * 1.4) : x;
    return {
      vue: { cible: [cx, 1.72 - z2 * 0.5, 0], lacet: calme ? 0 : Math.max(-0.12, Math.min(0.12, vitesse * 0.012)), pente: 0.09, dist: dist * (1 - z2 * 0.72), fov: 0.5, marges },
      clair: [0.86, 0.74, 0.66], sombre: [0.4, 0.36, 0.44], salle: { l: 400, p: 0, h: HAUT }, version: version + Math.round(x * 24) * 1000 + premier, ombre: { x: Math.round(x * 24) / 24, r: Math.min(12, demi + 1) },
      objets, verres: [], images, halos, lampes: lampes.slice(0, 6), figurines, grille: 0, empreinte: null, pose: { c: [0, 0, 0], a: 0, y: 0 },
    };
  }

  return {
    vivre,
    scene,
    /** La porte à cet endroit du mur. */
    porte(o: P3, d: P3) {
      const t = (0.25 - o[2]) / d[2];
      const [a, b] = [o[0] + d[0] * t, o[1] + d[1] * t];
      const i = Math.round(a / TRAVEE);
      return t > 0 && b > -0.7 && b < HAUT && PROFILS[i] ? i : -1;
    },
    ouvrir(i: number, qui: { modele: ModeleFigurine; proportions: PoseFigurine["proportions"] }, ami: typeof chargerAmi, nouveaux: ReadonlySet<string>) {
      neufs = nouveaux;
      x = centre(i);
      but = i;
      vitesse = 0;
      entree = null;
      ouvertes.fill(0);
      amis.clear(); // leurs modèles ont pu être rendus depuis
      moi = { modele: qui.modele, pose: { proportions: { ...qui.proportions, tete: 1, corps: 1 } } };
      Object.assign(corps, { x: xPorte(i) + 0.1, z: 0.7, lacet: 0, marche: false });
      chargerAmi = ami;
      version++;
      moteur.traces(Object.assign(document.createElement("canvas"), { width: 1, height: 1 }));
    },
    glisser: (dx: number) => void ((x -= dx), (but = Math.max(0, Math.min(PROFILS.length - 1, Math.round(x / TRAVEE))))),
    lancer: (v: number) => void (vitesse = -v),
    vers: (i: number) => void ((but = Math.max(0, Math.min(PROFILS.length - 1, i))), (vitesse = 0)),
    but: () => but,
    survoler: (i: number) => void (survol = i),
    entrer(i: number) {
      if (entree) return false;
      but = i;
      vitesse = 0;
      entree = { i, t: 0 };
      sons.porte();
      return true;
    },
    entre: () => entree,
    /** Le milieu d'une porte. */
    ou: (i: number): P3 => [xPorte(i), PORTE.h / 2, 0.2],
  };
}
