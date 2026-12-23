/**
 * Le plateau sans carte graphique (le navigateur d'une télé) : le même travail que le moteur 3D, mais avec des images déjà rendues par ce
 * moteur (fabriquer.mjs, dossier fichiers/plat). plateau.ts ne voit pas la différence : mêmes places, mêmes sauts, même caméra.
 */
import type { PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { appliquer, croix, norme, scalaire, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { Envoi, PanneauPose, PleinJour, Scene, Vue } from "@/components/jeux/plein-jour/moteur";
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";
import INDEX from "../fichiers/plat/index.json";
import { fichier } from "./communs";
import { HUMEURS_PLAT } from "./humeurs";
import { ECRAN, PISTE } from "./modeles";
import { LUEURS, LUNE } from "./magot/scene";

/** Une image découpée dans une planche : sa planche, son rectangle, son point d'attache, et combien de pixels pour une unité de scène. */
type Image2D = [planche: string, x: number, y: number, l: number, h: number, ax: number, ay: number, ppu: number];
const IMAGES = INDEX as unknown as Record<string, Image2D>;

/** Les autres humeurs, et celle qui les remplace. */
const PROCHES: Partial<Record<NomExpression, (typeof HUMEURS_PLAT)[number]>> = {
  surpris: "choque", defi: "malicieux", inquiet: "peur", decu: "boude", rire: "fourire", gene: "pensif", sceptique: "pensif", fier: "content", degoute: "ko", concentre: "pensif", siffle: "sourire", suspicieux: "malicieux", blase: "boude", crie: "peur", emu: "content",
};
const dessinee = (h: NomExpression) => PROCHES[h] ?? ((HUMEURS_PLAT as readonly string[]).includes(h) ? h : "sourire");

/** Les images d'une page qui marche seule arrivent dans un fichier à part, demandé seulement par une télé qui en a besoin. */
let paquet: Promise<void> | null = null;
const charger = () =>
  (paquet ??= new Promise<void>((fini, rate) => {
    if (!(globalThis as { GS_IMAGES?: unknown }).GS_IMAGES) return fini();
    const s = Object.assign(document.createElement("script"), { src: "./plat.js" });
    s.onload = () => fini();
    s.onerror = () => rate(new Error("Images du plateau introuvables"));
    document.head.append(s);
  }));

type Pose = Omit<PoseFigurine, "modele" | "proportions"> & { figurine: string; /** Une image précise, plus grande (le bateau). */ image?: string };
export type MoteurPlat = Omit<PleinJour, "charger" | "mailler"> & {
  forme: (nom: string) => Envoi;
  troupe: { charger: (id: string) => void; poser: (id: string, o: Partial<PoseFigurine>) => PoseFigurine[] };
};

export function creerMoteurPlat(toile: HTMLCanvasElement, hauteur: number): MoteurPlat | null {
  const g = toile.getContext("2d");
  if (!g) return null;
  let [L, H, net] = [1, 1, 1];
  let fini = false;

  // --- Les images ---
  const planches = new Map<string, HTMLImageElement | null>();
  function planche(nom: string) {
    if (!planches.has(nom)) {
      planches.set(nom, null);
      void charger().then(async () => {
        const i = new Image();
        i.src = fichier(`/soiree/plat/${nom}.webp`);
        await i.decode();
        planches.set(nom, i);
      }, () => {});
    }
    return planches.get(nom) ?? null;
  }
  const noms = new WeakMap<Envoi, string>();
  const forme = (nom: string) => {
    const e = {} as Envoi; // Rien n'est envoyé à une carte graphique : seul le nom compte.
    noms.set(e, nom);
    const image = IMAGES[nom === "ecran" ? "fond" : nom === "etoiles" ? "ciel" : nom === "porte" ? "porte-fermee" : nom];
    if (image) planche(image[0]);
    return e;
  };

  // --- La caméra : le même calcul que le moteur 3D ---
  let cam = { oeil: [0, 0, 10] as P3, x: [1, 0, 0] as P3, y: [0, 1, 0] as P3, z: [0, 0, 1] as P3, f: 1 };
  function cadrer(v: Vue) {
    const k = Math.min(L / (2 * v.demiL), H / (2 * v.demiH));
    const f = H / 2 / Math.tan(v.fov / 2);
    const D = f / k;
    const c = Math.cos(v.pente);
    const oeil: P3 = [v.cible[0] + Math.sin(v.lacet) * c * D, v.cible[1] + Math.sin(v.pente) * D, v.cible[2] + Math.cos(v.lacet) * c * D];
    const z = norme([oeil[0] - v.cible[0], oeil[1] - v.cible[1], oeil[2] - v.cible[2]]);
    const x = norme(croix([0, 1, 0], z));
    cam = { oeil, x, y: croix(z, x), z, f };
  }
  /** Un point de la scène à l'écran ; `k` : les pixels pour une unité, à cette distance. */
  function vers(p: P3) {
    const d: P3 = [p[0] - cam.oeil[0], p[1] - cam.oeil[1], p[2] - cam.oeil[2]];
    const k = cam.f / -scalaire(d, cam.z);
    return { x: L / 2 + scalaire(d, cam.x) * k, y: H / 2 - scalaire(d, cam.y) * k, k };
  }

  // --- Le dessin ---
  function poser(nom: string, x: number, y: number, k: number, { ex = 1, ey = 1, angle = 0 }: { ex?: number; ey?: number; angle?: number } = {}) {
    const q = IMAGES[nom];
    const i = q && planche(q[0]);
    if (!i) return false;
    const e = k / q[7];
    g!.save();
    g!.translate(x, y);
    if (angle) g!.rotate(angle);
    g!.drawImage(i, q[1], q[2], q[3], q[4], -q[5] * e * ex, -q[6] * e * ey, q[3] * e * ex, q[4] * e * ey);
    g!.restore();
    return true;
  }
  /** Un décor entier : calé sur deux points de la scène, repérés dans l'image. */
  function decor(nom: string, z: number) {
    const q = IMAGES[nom];
    const i = q && planche(q[0]);
    if (!i) return;
    const a = vers([-5, 0, z]);
    const b = vers([5, 0, z]);
    const e = (b.x - a.x) / 10 / q[7];
    const c = vers([0, 0, z]);
    g!.drawImage(i, q[1], q[2], q[3], q[4], c.x - q[5] * e, c.y - q[6] * e, q[3] * e, q[4] * e);
  }
  function forme4(coins: P3[], couleur: string, opacite: number) {
    g!.globalAlpha = opacite;
    g!.fillStyle = couleur;
    g!.beginPath();
    for (const c of coins) {
      const p = vers(c);
      g!.lineTo(p.x, p.y);
    }
    g!.fill();
    g!.globalAlpha = 1;
  }
  function colonne(M: Matrice, couleur: string) {
    const [x, h, z] = [M[12], M[13], M[14]];
    const pied = vers([x, 0.05, z]);
    const haut = vers([x, h, z]);
    const r = pied.k * 0.8;
    g!.save();
    g!.beginPath();
    // Le fût sort du sol : coupé par l'avant de son anneau.
    g!.rect(pied.x - pied.k, -H, pied.k * 2, H + pied.y);
    g!.ellipse(pied.x, pied.y, r, r * 0.07, 0, 0, Math.PI);
    g!.clip();
    poser(`colonne-${couleur}`, haut.x, haut.y, haut.k);
    g!.restore();
  }
  function panneau({ p, M, opacite = 1 }: PanneauPose) {
    const bout = (x: number, y: number) => vers(appliquer(M, [x, y, 0]));
    g!.globalAlpha = opacite;
    // Debout, une bande suffit ; couché par terre, il est coupé en bandes pour suivre la perspective.
    const n = Math.abs(M[5]) > 0.01 ? 1 : 8;
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [bout(-0.5, 0.5 - i / n), bout(0.5, 0.5 - i / n), bout(-0.5, 0.5 - (i + 1) / n)];
      g!.save();
      g!.transform((b.x - a.x) / p.l, (b.y - a.y) / p.l, (c.x - a.x) / (p.h / n), (c.y - a.y) / (p.h / n), a.x, a.y);
      g!.drawImage(p.g.canvas, 0, (i * p.h) / n, p.l, p.h / n, 0, 0, p.l, p.h / n + (n > 1 ? 0.6 : 0));
      g!.restore();
    }
    g!.globalAlpha = 1;
  }
  const surQuai = (s: Scene) => s.vue.pente > 0.4;
  function figurine(f: Pose, quai: boolean) {
    const p = vers([f.x, f.y, f.z]);
    const { figurine: id, humeur, lacet = 0 } = f;
    let nom = `${id}-${humeur ? dessinee(humeur.nom) : "sourire"}`;
    if (f.image && IMAGES[`${id}-${f.image}`]) nom = `${id}-${f.image}`;
    if (f.teinte) nom = `${id}-absent`;
    if (id === "controleur") nom = `controleur-${lacet > 1 ? "dos" : lacet > -0.4 ? "tourne" : "face"}`;
    else if (quai) {
      const j = f.jA ?? 0;
      nom = `${id}-${lacet < 0.5 ? "arrive" : humeur?.nom === "choque" ? "pris" : j > 0.2 ? "court1" : j < -0.2 ? "court2" : "debout"}`;
      forme4([[-0.5, 0], [-0.32, -0.3], [0, -0.42], [0.32, -0.3], [0.5, 0], [0.32, 0.3], [0, 0.42], [-0.32, 0.3]].map(([a, b]) => [f.x + 0.12 + a * f.taille * 0.62, 0.01, f.z + b * f.taille * 0.6]), "#0b1743", 0.24);
    }
    const e = f.ecrase ?? 0;
    poser(nom, p.x, p.y, p.k * f.taille, { ex: 1 - e * 0.5, ey: 1 + e, angle: -(f.roulis ?? 0) });
  }
  function rendre(s: Scene) {
    cadrer(s.vue);
    g!.setTransform(net, 0, 0, net, 0, 0);
    g!.fillStyle = "#1c3a9c";
    if (s.objets.some((o) => noms.get(o.maille) === "pont")) g!.clearRect(0, 0, L, H);
    else g!.fillRect(0, 0, L, H);
    const quai = surQuai(s);
    // Du plus loin au plus près ; à la même place, dans l'ordre où la scène les a demandés.
    const mer = s.objets.some((o) => noms.get(o.maille) === "etoiles");
    const file: { z: number; f: () => void }[] = [];
    const mettre = (z: number, f: () => void) => void file.push({ z, f });
    for (const { maille, M } of s.objets) {
      const nom = noms.get(maille) ?? "";
      const [genre, reste] = nom.split(/-(.*)/);
      const z = M?.[14] ?? 0;
      if (genre === "ecran") mettre(-90, () => decor("fond", ECRAN.z));
      else if (genre === "sol") mettre(-89, () => decor("sol", 0));
      else if (genre === "quai") mettre(-90, () => decor(nom, 0));
      // Le ciel se glisse derrière tout le reste, à la fin (voir « laNuit »).
      else if (genre === "etoiles") continue;
      // Le pont cache qui tombe de la planche : il se dessine après.
      else if (genre === "pont") mettre(-5.15, () => (decor("plancher", 0), decor("pont", -5)));
      else if (!M) continue;
      else if (genre === "trace") {
        const [x0, x1, d] = [M[12], M[12] + M[0], PISTE.large * 0.42];
        mettre(-80, () => forme4([[x0, 0, z - d], [x1, 0, z - d], [x1, 0, z + d], [x0, 0, z + d]], reste, 0.92));
      } else if (genre === "colonne") mettre(z + 0.02, () => colonne(M, reste));
      else if (genre === "anneau" || genre === "anneauAllume") mettre(z, () => {
        const p = vers([M[12], 0, z]);
        poser(nom, p.x, p.y, p.k);
      });
      else if (IMAGES[nom] || genre === "porte") mettre(z + (genre === "plaque" ? -0.4 : nom === "magot-dedans" ? -0.01 : 0), () => {
        const p = vers([M[12], M[13], z]);
        // La porte du coffre : fermée, ou ouverte sur sa charnière.
        if (genre === "porte") poser(M[0] > 0.6 ? "porte-fermee" : "porte-ouverte", p.x, p.y, p.k);
        else if (nom === "magot-couvercle") poser(nom, p.x, p.y, p.k * M[0]);
        else {
          const tourne = genre === "couronne" ? 0 : Math.atan2(M[1], M[0]);
          poser(nom, p.x, p.y, p.k, { ex: genre === "couronne" ? M[5] : Math.hypot(M[0], M[1]), ey: Math.hypot(M[4], M[5]), angle: -tourne });
        }
      });
    }
    for (const p of s.panneaux) if (p.M[14] > -50) mettre(Math.abs(p.M[5]) > 0.01 ? p.M[14] - (quai || mer ? 0 : 0.4) : -79, () => panneau(p));
    for (const f of s.figurines) mettre(f.z + (quai || mer ? 0 : 0.05), () => figurine(f as unknown as Pose, quai));
    file.sort((a, b) => a.z - b.z);
    for (const q of file) q.f();
    for (const c of s.pieces) {
      const p = vers([c.x, c.y, c.z]);
      const [l, h] = [c.e * p.k, c.e * p.k * Math.max(0.15, Math.abs(Math.cos(c.b)))];
      g!.fillStyle = `rgb(${c.c.map((x) => Math.round(255 * Math.min(1, x) ** 0.45)).join()})`;
      g!.translate(p.x, p.y);
      g!.rotate(c.a);
      g!.fillRect(-l / 2, -h / 2, l, h);
      g!.setTransform(net, 0, 0, net, 0, 0);
    }
    if (mer) return laNuit(1 - s.ambiance.cSoleil[0] / LUNE.cSoleil[0]);
    // La couleur des projecteurs, sur toute l'image.
    const lum = quai ? [1.45, 1.36, 1.18] : [1.62, 1.44, 1.16];
    const t = s.ambiance.cSoleil.map((c, i) => Math.min(1, c / lum[i]));
    if (Math.min(...t) < 0.98) {
      g!.globalCompositeOperation = "multiply";
      g!.fillStyle = `rgb(${t.map((x) => Math.round(255 * x ** 0.6)).join()})`;
      g!.fillRect(0, 0, L, H);
      g!.globalCompositeOperation = "source-over";
    }
  }
  /** En mer, la nuit assombrit le pont, puis le ciel derrière lui ; la lune et les lanternes éclairent encore. */
  function laNuit(f: number) {
    const rond = ([P, rayon, force]: (typeof LUEURS)[number], etapes: [number, string][]) => {
      const p = vers(P);
      const e = g!.createRadialGradient(p.x, p.y, 0, p.x, p.y, rayon * p.k);
      for (const [q, c] of etapes) e.addColorStop(q, c.replace("force", (force * f).toFixed(3)));
      g!.fillStyle = e;
      return [p.x - rayon * p.k, p.y - rayon * p.k, 2 * rayon * p.k, 2 * rayon * p.k] as const;
    };
    if (f > 0.02) {
      g!.globalCompositeOperation = "source-atop";
      g!.fillStyle = `rgba(7,5,32,${(f * 0.86).toFixed(3)})`;
      g!.fillRect(0, 0, L, H);
      g!.globalCompositeOperation = "screen";
      for (const l of LUEURS.slice(1)) g!.fillRect(...rond(l, [[0, "rgba(255,196,84,force)"], [0.3, "rgba(255,170,60,force)"], [1, "rgba(255,150,40,0)"]]));
      g!.globalCompositeOperation = "destination-over";
      rond(LUEURS[0], [[0, "rgba(9,8,48,0)"], [0.54, "rgba(9,8,48,0)"], [0.6, "rgba(9,8,48,force)"], [1, "rgba(9,8,48,force)"]]);
      g!.fillRect(0, 0, L, H);
    }
    g!.globalCompositeOperation = "destination-over";
    decor("ciel", -112);
    g!.globalCompositeOperation = "source-over";
  }

  const troupe: MoteurPlat["troupe"] = {
    charger: (id) => void planche(id),
    poser: (figurine, o) => [{ x: 0, y: 0, z: 0, ...o, taille: (o.taille ?? 1) * hauteur, figurine } as unknown as PoseFigurine],
  };
  return {
    forme,
    troupe,
    panneau: (l, h) => {
      const c = Object.assign(document.createElement("canvas"), { width: l, height: h });
      return { g: c.getContext("2d")!, l, h, texture: null as unknown as WebGLTexture, maj: () => {} };
    },
    taille(l, h, finesse) {
      [L, H, net] = [l, h, Math.min(1.5, finesse)];
      const [a, b] = [Math.round(l * net), Math.round(h * net)];
      if (toile.width !== a || toile.height !== b) Object.assign(toile, { width: a, height: b });
    },
    rendre,
    projeter: vers,
    perdue: () => fini,
    detruire: () => void (fini = true),
  };
}
