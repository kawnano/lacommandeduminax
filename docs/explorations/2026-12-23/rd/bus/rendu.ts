/**
 * Le rendu du dernier bus, en WebGL direct. À chaque image : les doigts essuient la buée, la ville se dessine dans une image à part (avec
 * ses versions floues), puis l'intérieur, les figurines, et la vitre par-dessus la ville. Aucune règle du voyage ici.
 */
import { ouvrirModele, type Humeur, type VisageJeu, adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import { lumiere, tourner } from "@/components/jeux/figurines3d";
import { croix, IDENTITE, mul, norme, scalaire, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { compiler as assembler, type Programme } from "@/components/jeux/plein-jour/programme";
import type { Maille, P3 } from "@/components/jeux/ville3d/briques";
import { PROPORTIONS, type IdAnimable, type Proportions } from "@/lib/figurines-animees";
import * as G from "./nuanceurs";

export type Envoi = { vao: WebGLVertexArrayObject; nb: number };
/** `allume` : force de la lumière propre du modèle (1 par défaut). */
export type Objet = { maille: Envoi; M?: Matrice; allume?: number; sansOmbre?: boolean; /** Demi-largeur : hors de la vue, on ne le dessine pas. */ large?: number };
export type Image2D = { g: CanvasRenderingContext2D; l: number; h: number; texture: WebGLTexture; maj: () => void };
/** Un panneau : une image à sa place ; `boite` en prend un morceau ; `points` en fait un afficheur à points. */
export type Panneau = { image: Image2D; M: Matrice; boite?: [number, number, number, number]; points?: [number, number]; decale?: number; lueur?: number };
type Modele = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; bas: number; haut: number; visage?: VisageJeu };
export type Pose = {
  qui: IdAnimable;
  x: number;
  y: number;
  z: number;
  taille?: number;
  lacet?: number;
  tangage?: number;
  roulis?: number;
  jA?: number;
  jB?: number;
  ecrase?: number;
  /** La tête : hocher, regarder de côté, pencher. */
  nuque?: P3;
  humeur?: Humeur;
  teinte?: P3;
};
/** Un halo ou un trait de pluie (`trait`), demi-tailles et couleur (la force est dedans). */
export type Halo = { x: number; y: number; z: number; rx: number; ry: number; c: P3; trait?: boolean };
/** Un trait de doigt, une coulure, un souffle : un segment de rayon `r`. `garde` : ce qui reparaîtra à l'aube. */
export type Trait = { x0: number; y0: number; x1: number; y1: number; r: number; force: number; garde: number };
export type Perle = { x: number; y: number; z: number; r: number; forme: [number, number]; bulle?: boolean };
export type Vitre = { x0: number; x1: number; y0: number; y1: number; z: number };

export type Scene = {
  t: number;
  /** Le centre de la vue et ce qu'elle montre au moins. */
  vue: { x: number; y: number; demiL: number; demiH: number; coteV: number };
  /** Le chemin parcouru, et le pas des réverbères. */
  avance: number;
  pas: number;
  /** Où la ville s'arrête et où commence la mer. */
  mer: number;
  nuit: number;
  aube: number;
  tube: number;
  pluie: number;
  /** 1 : vitre sans buée (réglage du matin). */
  nette: number;
  lampe: P3;
  cLampe: P3;
  assis: Float32Array;
  objets: Objet[];
  figurines: Pose[];
  panneaux: Panneau[];
  perles: Perle[];
  halos: Halo[];
  ville: { objets: Objet[]; panneaux: Panneau[]; halos: Halo[]; figurines: Pose[] };
  portes: Vitre[];
  traits: Trait[];
  /** Les dessins de la nuit, remis en page une fois, juste avant l'aube. */
  memoire: Trait[] | null;
  /** La buée qui revient depuis la dernière image, en 255es ; négatif : tout effacer (nouvelle nuit). */
  buee: number;
};

const D = 22;
const FOV_VILLE = 9.5;
const COTE_OMBRE = 1024;
const MAX_HALOS = 420;
export const BUEE = { l: 1536, h: 448 };
export const VITRE: Vitre = { x0: -6.5, x1: 6.5, y0: 2.72, y1: 6.5, z: -0.92 };
/** Haut et bas de la bande de ville calculée : la vitre, un peu plus. */
const BANDE = { y0: 2.4, y1: 6.7 };
/** La taille d'une figurine, en unités de scène. */
export const HAUTEUR = 2.45;

const regarder = (oeil: P3, cible: P3) => {
  const z = norme([oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]]);
  const x = norme(croix([0, 1, 0], z));
  const y = croix(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -scalaire(x, oeil), -scalaire(y, oeil), -scalaire(z, oeil), 1]);
};
const tronc = (g: number, d: number, b: number, h: number, n: number, f: number): Matrice => new Float32Array([(2 * n) / (d - g), 0, 0, 0, 0, (2 * n) / (h - b), 0, 0, (d + g) / (d - g), (h + b) / (h - b), (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
function rotation(lacet: number, tangage: number, roulis: number) {
  const a = Math.cos(lacet), b = Math.sin(lacet), c = Math.cos(tangage), d = Math.sin(tangage), e = Math.cos(roulis), f = Math.sin(roulis);
  return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]);
}
const melange3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Ce que l'on accepte de calculer ; baisse quand l'appareil peine. */
export type Qualite = { ville: number; reflet: boolean; ombres: number; lissage: number };

export type Rendu = NonNullable<ReturnType<typeof creerRendu>>;

export function creerRendu(toile: HTMLCanvasElement) {
  const ctx = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!ctx || typeof DecompressionStream === "undefined") return null;
  const gl: WebGL2RenderingContext = ctx;
  // Beaucoup de nos fondus vont de haut en bas, ce que `smoothstep` ne garantit pas : le nôtre, si.
  const entete = "#version 300 es\nprecision highp float;\nfloat fondu(float a,float b,float x){float k=clamp((x-a)/(b-a),0.,1.);return k*k*(3.-2.*k);}\n#define smoothstep fondu\n";
  const preparer = (code: string) => code.replace("#version 300 es\n", entete);
  const compiler = (g: WebGL2RenderingContext, sommet: string, pixel: string) => assembler(g, preparer(sommet), preparer(pixel));
  const P = {
    decor: compiler(gl, G.VS_DECOR, G.FS_DECOR),
    ombre: compiler(gl, G.VS_DECOR, G.FS_VIDE),
    ville: compiler(gl, G.VS_DECOR, G.FS_VILLE),
    figurine: compiler(gl, G.VS_FIGURINE, G.FS_FIGURINE),
    panneau: compiler(gl, G.VS_PANNEAU, G.FS_PANNEAU),
    ciel: compiler(gl, G.VS_PLEIN, G.FS_CIEL),
    sol: compiler(gl, G.VS_SOL, G.FS_SOL),
    halo: compiler(gl, G.VS_HALO, G.FS_HALO),
    vitre: compiler(gl, G.VS_VITRE, G.FS_VITRE),
    trait: compiler(gl, G.VS_TRAIT, G.FS_TRAIT),
    revient: compiler(gl, G.VS_PLEIN, G.FS_REVIENT),
    perle: compiler(gl, G.VS_PERLE, G.FS_PERLE),
    voile: compiler(gl, G.VS_PLEIN, G.FS_VOILE),
  };
  const qualite: Qualite = { ville: 1, reflet: true, ombres: 1, lissage: 4 };
  /** Ce qu'a coûté la dernière image. */
  const compte = { dessins: 0, triangles: 0 };
  const dessine = (triangles: number) => {
    compte.dessins++;
    compte.triangles += triangles;
  };
  // Chaque genre d'image garde sa place, une fois pour toutes.
  for (const { p, u } of Object.values(P)) {
    gl.useProgram(p);
    for (const [nom, i] of [["carte", 0], ["ville", 1], ["tissu", 2], ["image", 2], ["buee", 3]] as const) if (u[nom]) gl.uniform1i(u[nom], i);
  }
  // Des lumières plus fortes que le blanc, pour de beaux halos flous ; sans cette option, la ville reste juste un peu plus terne.
  const large = !!gl.getExtension("EXT_color_buffer_float");
  const FORMAT = large ? gl.R11F_G11F_B10F : gl.RGBA8;
  const vide = gl.createVertexArray();
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const reglage = (cible: number, liste: [number, number][]) => liste.forEach(([k, v]) => gl.texParameteri(cible, k, v));

  // La carte des ombres du réverbère.
  const carte = gl.createTexture();
  const cadreOmbre = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, carte);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, COTE_OMBRE, COTE_OMBRE);
  reglage(gl.TEXTURE_2D, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, cadreOmbre);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, carte, 0);
  gl.drawBuffers([gl.NONE]);

  // La buée : une seule image, où l'on multiplie (essuyer) et où l'on ajoute (elle revient).
  const buee = gl.createTexture();
  const cadreBuee = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, buee);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, BUEE.l, BUEE.h);
  reglage(gl.TEXTURE_2D, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, cadreBuee);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, buee, 0);
  gl.clearColor(1, 1, 1, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // La ville : dessinée lissée, puis recopiée dans une image avec ses versions floues.
  let ville: { tex: WebGLTexture; lisse: WebGLFramebuffer; simple: WebGLFramebuffer; tampons: WebGLRenderbuffer[]; l: number; h: number; n: number } | null = null;
  function taillerVille(l: number, h: number) {
    if (ville && ville.l === l && ville.h === h && ville.n === qualite.lissage) return ville;
    if (ville) {
      gl.deleteTexture(ville.tex);
      gl.deleteFramebuffer(ville.lisse);
      gl.deleteFramebuffer(ville.simple);
      ville.tampons.forEach((b) => gl.deleteRenderbuffer(b));
    }
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(l, h))) + 1, FORMAT, l, h);
    reglage(gl.TEXTURE_2D, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]);
    const simple = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, simple);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const lisse = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, lisse);
    const nb = Math.min(qualite.lissage, gl.getInternalformatParameter(gl.RENDERBUFFER, FORMAT, gl.SAMPLES)?.[0] ?? 0);
    const tampons = [FORMAT, gl.DEPTH_COMPONENT24].map((f, i) => {
      const b = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, nb, f, l, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b);
      return b;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return (ville = { tex, lisse, simple, tampons, l, h, n: qualite.lissage });
  }

  const tampon = (d: BufferSource, cible: number = gl.ARRAY_BUFFER, usage: number = gl.STATIC_DRAW) => {
    const b = gl.createBuffer();
    gl.bindBuffer(cible, b);
    gl.bufferData(cible, d, usage);
    return b;
  };
  function mailler(m: Maille): Envoi {
    const { sommets, indices } = m.emballer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    tampon(sommets);
    ([[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20]] as const).forEach(([i, nb, type, n, debut]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, n, 24, debut);
    });
    tampon(indices, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao, nb: indices.length };
  }
  const halos = new Float32Array(MAX_HALOS * 9);
  const vaoHalos = gl.createVertexArray();
  gl.bindVertexArray(vaoHalos);
  const tHalos = tampon(halos, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  [[0, 3, 0], [1, 2, 12], [2, 3, 20], [3, 1, 32]].forEach(([i, nb, debut]) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, nb, gl.FLOAT, false, 36, debut);
    gl.vertexAttribDivisor(i, 1);
  });
  gl.bindVertexArray(null);

  /** Une image dessinée à la main (affiche, afficheur, enseigne). `points` : lue sans flou, `boucle` : elle se répète. */
  function image(l: number, h: number, { points = false, boucle = false } = {}): Image2D {
    const c = document.createElement("canvas");
    c.width = l;
    c.height = h;
    const texture = gl.createTexture();
    const maj = () => {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      const bord = boucle ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      reglage(gl.TEXTURE_2D, [[gl.TEXTURE_WRAP_S, bord], [gl.TEXTURE_WRAP_T, bord], [gl.TEXTURE_MIN_FILTER, points ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, points ? gl.NEAREST : gl.LINEAR]]);
      if (!points) gl.generateMipmap(gl.TEXTURE_2D);
      if (aniso && !points) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    };
    return { g: c.getContext("2d", { willReadFrequently: points })!, l, h, texture, maj };
  }

  const modeles = new Map<string, Modele | null>();
  const etude = lumiere([0.6, 0.5, 0.42]);
  const tournee = new Float32Array(27);
  async function lire(id: IdAnimable): Promise<Modele> {
    const { m, visage } = await ouvrirModele(gl, adresseVisage(id), preparerVisage(id));
    const echelle = m.echelle / 2047;
    let bas = 1e9, haut = -1e9;
    for (let i = 0; i < m.n; i++) {
      bas = Math.min(bas, m.points[i * 4 + 1] * echelle);
      haut = Math.max(haut, m.points[i * 4 + 1] * echelle);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const champs = (d: BufferSource, liste: [number, number, number, boolean, number, number][]) => {
      const b = tampon(d, gl.ARRAY_BUFFER, visage ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      for (const [i, nb, type, n, pas, debut] of liste) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, nb, type, n, pas, debut);
      }
      return b;
    };
    const points = champs(m.points as BufferSource, [[0, 3, gl.SHORT, false, 8, 0]]);
    const reste = champs(m.reste as BufferSource, [[1, 2, gl.BYTE, true, 12, 0], [3, 4, gl.BYTE, true, 12, 2], [4, 4, gl.BYTE, true, 12, 6], [5, 2, gl.BYTE, true, 12, 10]]);
    const couleurs = champs(m.couleurs as BufferSource, [[2, 4, gl.UNSIGNED_BYTE, true, 4, 0]]);
    tampon(m.indices as BufferSource, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    visage?.brancher(gl, [points, reste, couleurs]);
    return { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut, visage };
  }
  function charger(...liste: IdAnimable[]) {
    for (const id of liste) {
      if (modeles.has(id)) continue;
      modeles.set(id, null);
      lire(id).then((m) => modeles.set(id, m), () => {}); // Absente, elle ne monte pas : le bus roule quand même.
    }
  }
  /** Les mesures d'une figurine à sa taille dans la scène : du pied à la hanche, au cou, au sommet. */
  function mesures(id: IdAnimable) {
    const r: Proportions = PROPORTIONS[id];
    const m = modeles.get(id);
    const bas = m?.bas ?? r.bas;
    const haut = Math.min(m?.haut ?? 1, 1.05);
    const e = HAUTEUR / ((r.cou - bas) * r.corps + (haut - r.cou) * r.tete);
    return { e, hanche: (r.hanche - bas) * r.corps * e, cou: (r.cou - bas) * r.corps * e, tete: r.tete * e, crane: (haut - r.cou) * r.tete * e };
  }

  let L = 1, H = 1, finesse = 1;
  let VP: Matrice = IDENTITE;
  let cadreV = new Float32Array(4);
  let oeil: P3 = [0, 4, D];
  let px = 80;

  function cadrer(v: Scene["vue"], bercement: number) {
    px = Math.min(L / (2 * v.demiL), H / (2 * v.demiH));
    const hv = H / 2 / px;
    const lv = L / 2 / px;
    const pente = 0.075;
    oeil = [v.x + v.coteV, v.y + Math.sin(pente) * D, Math.cos(pente) * D];
    const f = 0.25;
    const V = regarder(oeil, [v.x, v.y, 0]);
    const a = Math.cos(bercement), b = Math.sin(bercement);
    const R: Matrice = new Float32Array([a, b, 0, 0, -b, a, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    VP = mul(mul(tronc((-lv / D) * f * 4, (lv / D) * f * 4, (-hv / D) * f * 4, (hv / D) * f * 4, f * 4, 120), R), V);
    return { hv, lv };
  }
  /** Un point de la scène, en pixels de l'écran. */
  const projeter = ([x, y, z]: P3) => {
    const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    return { x: (((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * 0.5 + 0.5) * L, y: (0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * 0.5) * H };
  };
  /** Le point du plan z = `z` sous un pixel de l'écran. */
  function viser(sx: number, sy: number, z: number) {
    // Le plan est presque de face : deux corrections suffisent.
    let x = oeil[0], y = 4;
    for (let i = 0; i < 6; i++) {
      const p = projeter([x, y, z]);
      x += (sx - p.x) / px;
      y -= (sy - p.y) / px;
    }
    return { x, y };
  }
  function taille(l: number, h: number, f: number) {
    [L, H, finesse] = [l, h, f];
    const a = Math.max(1, Math.round(l * f)), b = Math.max(1, Math.round(h * f));
    if (toile.width !== a || toile.height !== b) [toile.width, toile.height] = [a, b];
  }

  const objets = (u: Programme["u"], vp: Matrice, liste: readonly Objet[], ombre = false, avant?: Matrice) => {
    gl.uniformMatrix4fv(u.VP, false, vp);
    for (const o of liste) {
      if (ombre && o.sansOmbre) continue;
      gl.uniformMatrix4fv(u.M, false, avant ? mul(avant, o.M ?? IDENTITE) : (o.M ?? IDENTITE));
      if (u.allume) gl.uniform1f(u.allume, o.allume ?? 1);
      gl.bindVertexArray(o.maille.vao);
      gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0);
      dessine(o.maille.nb / 3);
    }
  };
  function figurines(u: Programme["u"], vp: Matrice, liste: readonly Pose[], teinte: P3, ombre = false) {
    gl.uniformMatrix4fv(u.VP, false, vp);
    gl.uniform1f(u.ombre, ombre ? 1 : 0);
    for (const f of liste) {
      const m = modeles.get(f.qui);
      if (!m) continue;
      const r: Proportions = PROPORTIONS[f.qui];
      if (!ombre && f.humeur) m.visage?.vivre(f.humeur);
      gl.uniform1f(u.echelle, m.echelle);
      gl.uniform1f(u.portee, m.portee);
      gl.uniform1f(u.pied, m.bas);
      for (const k of ["cou", "hanche", "tete", "corps", "larg"] as const) gl.uniform1f(u[k], r[k]);
      gl.uniform2f(u.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
      for (const k of ["jA", "jB", "ecrase"] as const) gl.uniform1f(u[k], f[k] ?? 0);
      gl.uniform1f(u.taille, mesures(f.qui).e * (f.taille ?? 1));
      gl.uniform3fv(u.nuque, f.nuque ?? [0, 0, 0]);
      gl.uniform3f(u.pos, f.x, f.y, f.z);
      gl.uniformMatrix3fv(u.rot, false, rotation(f.lacet ?? 0, f.tangage ?? 0, f.roulis ?? 0));
      if (!ombre) {
        gl.uniform3fv(u.teinte, (f.teinte ?? [1, 1, 1]).map((x, i) => x * teinte[i]));
        gl.uniform3fv(u.L, tourner(etude, f.lacet ?? 0, tournee));
      }
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
      dessine(m.nb / 3);
    }
  }
  function dessinerHalos(vp: Matrice, liste: readonly Halo[], sorti: boolean, biais = 0) {
    const nb = Math.min(MAX_HALOS, liste.length);
    if (!nb) return;
    for (let i = 0; i < nb; i++) {
      const q = liste[i];
      halos.set([q.x, q.y, q.z, q.rx, q.ry, q.c[0], q.c[1], q.c[2], q.trait ? 1 : 0], i * 9);
    }
    gl.bindVertexArray(vaoHalos);
    gl.bindBuffer(gl.ARRAY_BUFFER, tHalos);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, halos, 0, nb * 9);
    gl.useProgram(P.halo.p);
    gl.uniformMatrix4fv(P.halo.u.VP, false, vp);
    gl.uniform1f(P.halo.u.sorti, sorti ? 1 : 0);
    gl.uniform1f(P.halo.u.biais, biais);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nb);
    dessine(nb * 2);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function essuyer(traits: readonly Trait[], n: number, tirage: number, memoire: readonly Trait[] | null) {
    if (!traits.length && !n && !memoire) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadreBuee);
    gl.viewport(0, 0, BUEE.l, BUEE.h);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(vide);
    if (n < 0) {
      gl.clearColor(1, 1, 1, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else if (n > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(P.revient.p);
      gl.uniform1f(P.revient.u.n, n);
      gl.uniform1f(P.revient.u.tirage, tirage % 97);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (memoire) {
      // Seule la mémoire change : la buée, elle, reste comme elle est.
      gl.colorMask(false, false, false, true);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      tracer(memoire);
      gl.colorMask(true, true, true, true);
    }
    if (traits.length) tracer(traits);
    gl.disable(gl.BLEND);
  }
  function tracer(traits: readonly Trait[]) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const { p, u } = P.trait;
      gl.useProgram(p);
      gl.uniform4f(u.cadre, VITRE.x0, VITRE.x1, VITRE.y0, VITRE.y1);
      for (const s of traits) {
        gl.uniform4f(u.seg, s.x0, s.y0, s.x1, s.y1);
        gl.uniform1f(u.r, s.r);
        gl.uniform1f(u.force, s.force);
        gl.uniform1f(u.garde, s.garde);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        dessine(2);
      }
  }

  function dessinerVille(s: Scene, lv: number) {
    const lw = (lv * (D + 0.92)) / D + Math.abs(s.vue.coteV) * 0.06;
    const cx = s.vue.x - s.vue.coteV * 0.04;
    cadreV = new Float32Array([cx, lw, BANDE.y0, BANDE.y1]);
    const l = Math.min(1600, Math.round(L * finesse * (finesse > 1.3 ? 0.62 : 0.9) * qualite.ville));
    const v = taillerVille(l, Math.max(16, Math.round((l * (BANDE.y1 - BANDE.y0)) / (2 * lw))));
    const eye: P3 = [cx + s.vue.coteV * 1.4, 4.75, FOV_VILLE + VITRE.z];
    const n = 0.8, k = n / FOV_VILLE;
    const dx = cx - eye[0];
    const vp = mul(tronc((dx - lw) * k, (dx + lw) * k, (BANDE.y0 - eye[1]) * k, (BANDE.y1 - eye[1]) * k, n, 240), new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], -eye[2], 1]));
    const { nuit, aube } = s;
    const haut = melange3([0.006, 0.01, 0.035], [0.07, 0.11, 0.33], aube);
    const horizon = melange3([0.05, 0.045, 0.085], [0.95, 0.3, 0.13], aube);
    const ciel = melange3([0.13, 0.15, 0.27], [0.34, 0.26, 0.36], aube);
    const soleil = [1.15, 0.55, 0.24].map((x) => x * aube) as P3;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, carte);
    gl.bindFramebuffer(gl.FRAMEBUFFER, v.lisse);
    gl.viewport(0, 0, v.l, v.h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    const lampes = (u: Programme["u"]) => {
      gl.uniform3fv(u.ciel, ciel);
      gl.uniform3fv(u.horizon, horizon);
      gl.uniform1f(u.nuit, nuit);
      gl.uniform1f(u.avance, s.avance);
      gl.uniform1f(u.pas, s.pas);
      if (u.oeil) gl.uniform3fv(u.oeil, eye);
    };
    gl.useProgram(P.ciel.p);
    gl.uniform3fv(P.ciel.u.haut, haut);
    gl.uniform3fv(P.ciel.u.horizon, horizon);
    gl.uniform3fv(P.ciel.u.soleil, [1.6, 0.8, 0.35]);
    gl.uniform1f(P.ciel.u.aube, aube);
    // Il se lève juste derrière le visage dessiné au-dessus de ma place.
    gl.uniform2f(P.ciel.u.pSoleil, (0.81 - cx) / (2 * lw) + 0.5, 0.36 + 0.233 * aube);
    gl.uniform1f(P.ciel.u.rapport, v.l / v.h);
    gl.bindVertexArray(vide);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P.ville.p);
    lampes(P.ville.u);
    gl.uniform3fv(P.ville.u.soleil, soleil);
    gl.uniform1f(P.ville.u.miroir, 0);
    objets(P.ville.u, vp, s.ville.objets);
    // La même ville renversée sous le sol mouillé, étirée comme un reflet de pluie.
    const miroir: Matrice = new Float32Array([1, 0, 0, 0, 0, -1.25, 0, 0, 0, 0, 1, 0, 0, 1.3 * 2.25, 0, 1]);
    gl.uniform1f(P.ville.u.miroir, 1);
    if (qualite.reflet) objets(P.ville.u, vp, s.ville.objets.filter((o) => !o.sansOmbre), false, miroir);
    if (qualite.reflet) dessinerHalos(vp, s.ville.halos.filter((h) => !h.trait).map((h) => ({ ...h, y: 2.925 - h.y * 1.25, ry: h.ry * 3.2, rx: h.rx * 0.55, c: h.c.map((x) => x * 0.8) as P3 })), true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.sol.p);
    lampes(P.sol.u);
    gl.uniform1f(P.sol.u.t, s.t);
    gl.uniform1f(P.sol.u.mer, s.mer);
    gl.uniform3fv(P.sol.u.soleil, soleil);
    gl.uniformMatrix4fv(P.sol.u.VP, false, vp);
    gl.bindVertexArray(vide);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.BLEND);
    if (s.ville.figurines.length) {
      gl.useProgram(P.figurine.p);
      gl.uniform1f(P.figurine.u.dehors, 1);
      gl.uniform3fv(P.figurine.u.oeil, eye);
      // Dehors aussi, seulement ceux que l'on voit.
      figurines(P.figurine.u, vp, s.ville.figurines.filter((f) => Math.abs(f.x - cx) < (lw * (eye[2] - f.z)) / FOV_VILLE + 1.3), melange3([0.75, 0.62, 0.6], [1, 0.9, 0.85], aube));
    }
    if (s.ville.panneaux.length) panneaux(vp, s.ville.panneaux, [1, 1, 1], [0, 0, 0], true);
    dessinerHalos(vp, s.ville.halos, true, 0.12);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, v.lisse);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, v.simple);
    gl.blitFramebuffer(0, 0, v.l, v.h, 0, 0, v.l, v.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, v.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  function panneaux(vp: Matrice, liste: readonly Panneau[], ambiant: P3, cTube: P3, eteint = false) {
    const { p, u } = P.panneau;
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.VP, false, vp);
    gl.uniform3fv(u.ambiant, ambiant);
    gl.uniform3fv(u.cTube, cTube);
    if (eteint) gl.uniform3f(u.cLampe, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-1, -2);
    gl.bindVertexArray(vide);
    gl.activeTexture(gl.TEXTURE2);
    for (const q of liste) {
      gl.bindTexture(gl.TEXTURE_2D, q.image.texture);
      gl.uniformMatrix4fv(u.M, false, q.M);
      gl.uniform4fv(u.boite, q.boite ?? [0, 0, 1, 1]);
      gl.uniform1f(u.mode, q.points ? 1 : 0);
      if (q.points) gl.uniform2f(u.points, ...q.points);
      gl.uniform1f(u.decale, q.decale ?? 0);
      gl.uniform1f(u.lueur, q.lueur ?? 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      dessine(2);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.disable(gl.BLEND);
  }

  let tirage = 0;
  let LVP: Matrice = IDENTITE;
  function rendre(s: Scene, tissu: Image2D, bercement: number) {
    compte.dessins = compte.triangles = 0;
    const { lv } = cadrer(s.vue, bercement);
    // Ce qui est hors de la vue ne coûte rien ; un peu de marge pour les ombres qui y entrent.
    const vus = s.objets.filter((o) => !o.large || !o.M || Math.abs(o.M[12] - s.vue.x) < lv * 1.05 + o.large + 0.4);
    const gens = s.figurines.filter((f) => Math.abs(f.x - s.vue.x) < lv * 1.05 + 1.7);
    essuyer(s.traits, s.buee, tirage++, s.memoire);
    dessinerVille(s, lv);

    // Les ombres du réverbère d'en face.
    const forte = s.cLampe[0] > 0.02;
    const centre: P3 = [s.vue.x, 2.4, 0];
    const lum = norme([s.lampe[0] - centre[0], s.lampe[1] - centre[1], s.lampe[2]]);
    const rayon = Math.min(9, lv + 1.2);
    const neuve = !(tirage % qualite.ombres) || LVP === IDENTITE;
    if (neuve) LVP = mul(new Float32Array([1 / rayon, 0, 0, 0, 0, 1 / rayon, 0, 0, 0, 0, -1 / 24, 0, 0, 0, -1, 1]), regarder([centre[0] + lum[0] * 24, centre[1] + lum[1] * 24, lum[2] * 24], centre));
    gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    if (neuve) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, cadreOmbre);
      gl.viewport(0, 0, COTE_OMBRE, COTE_OMBRE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    if (forte && neuve) {
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3);
      gl.useProgram(P.ombre.p);
      objets(P.ombre.u, LVP, vus, true);
      gl.useProgram(P.figurine.p);
      figurines(P.figurine.u, LVP, gens, [1, 1, 1], true);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, toile.width, toile.height);
    gl.clearColor(0.012, 0.01, 0.016, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, carte);

    const cTube = [1.2, 0.8, 0.42].map((x) => x * s.tube) as P3;
    const ambiant = melange3(melange3([0.07, 0.085, 0.16], [0.165, 0.135, 0.175], s.tube), [0.26, 0.17, 0.2], s.aube * 0.85);
    const cAube = [1.05, 0.44, 0.18].map((x) => x * s.aube) as P3;
    const commun = ({ p, u }: Programme) => {
      gl.useProgram(p);
      gl.uniform4fv(u.cadreV, cadreV);
      gl.uniform3fv(u.lampe, s.lampe);
      gl.uniform3fv(u.cLampe, s.cLampe);
      gl.uniformMatrix4fv(u.LVP, false, LVP);
      gl.uniform3fv(u.oeil, oeil);
      gl.uniform3fv(u.cAube, cAube);
      gl.uniform3fv(u.cTube, cTube);
      gl.uniform3fv(u.ambiant, ambiant);
      gl.uniform1f(u.tube, s.tube);
      return u;
    };
    const uD = commun(P.decor);
    gl.uniform1fv(uD.assis, s.assis);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, tissu.texture);
    objets(uD, VP, vus);
    const uF = commun(P.figurine);
    gl.uniform1f(uF.dehors, 0);
    figurines(uF, VP, gens, melange3(melange3([0.24, 0.28, 0.46], [0.86, 0.7, 0.56], s.tube), [0.8, 0.56, 0.5], s.aube * 0.85));

    // La vitre, puis celles des portes.
    const uV = commun(P.vitre);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, buee);
    gl.uniformMatrix4fv(uV.VP, false, VP);
    gl.uniform1f(uV.t, s.t);
    gl.uniform1f(uV.pluie, s.pluie);
    gl.uniform1f(uV.aube, s.aube);
    gl.bindVertexArray(vide);
    [VITRE, ...s.portes].forEach((v, i) => {
      gl.uniform4f(uV.cadre, v.x0, v.x1, v.y0, v.y1);
      gl.uniform1f(uV.prof, v.z);
      gl.uniform1f(uV.porte, i ? 1 : 0);
      gl.uniform1f(uV.nette, i > 2 ? 1 : s.nette);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    commun(P.panneau);
    panneaux(VP, s.panneaux, ambiant, cTube);
    if (s.perles.length) {
      const u = commun(P.perle);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniformMatrix4fv(u.VP, false, VP);
      gl.bindVertexArray(vide);
      for (const q of s.perles) {
        gl.uniform4f(u.place, q.x, q.y, q.z, q.r);
        gl.uniform2f(u.forme, ...q.forme);
        gl.uniform1f(u.bulle, q.bulle ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        dessine(2);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    dessinerHalos(VP, s.halos, false);
    // Les coins de l'image s'éteignent un peu : on est au fond du bus, la nuit.
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.voile.p);
    gl.uniform1f(P.voile.u.force, 0.8 - 0.3 * s.aube);
    gl.uniform1f(P.voile.u.rapport, L / H);
    gl.bindVertexArray(vide);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  return {
    mailler,
    image,
    charger,
    mesures,
    poids: () => [...modeles].map(([k, m]) => `${k} ${m ? Math.round(m.nb / 3000) : 0}k`),
    prete: (...ids: IdAnimable[]) => ids.every((i) => modeles.get(i)),
    taille,
    projeter,
    viser,
    rendre,
    echelle: () => px,
    qualite,
    compte: () => ({ dessins: compte.dessins, triangles: Math.round(compte.triangles) }),
    perdue: () => gl.isContextLost(),
  };
}
