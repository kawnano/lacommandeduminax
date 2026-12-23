/**
 * Le moteur d'une loge, en WebGL direct, sans bibliothèque : la pièce ouverte comme une maison de poupée, ses meubles, ses lampes, les
 * figurines du site. Il reprend la lumière, les modèles et les visages du site (figurines3d.ts, visage-jeu.ts, ville3d/briques.ts).
 */
import { ouvrirModele, type Humeur, type Preparateur, type VisageJeu } from "@/components/figurines/visage-jeu";
import type { Deballe } from "@/components/jeux/figurines3d";
import { lumiere, tourner } from "@/components/jeux/figurines3d";
import { croix, IDENTITE, mul, norme, scalaire, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { compiler, type Programme } from "@/components/jeux/plein-jour/programme";
import type { Proportions } from "@/lib/figurines-animees";
import { FS, FS_FIGURINE, FS_HALO, FS_IMAGE, FS_POSE, FS_VERRE, FS_VIDE, VS, VS_FIGURINE, VS_HALO, VS_IMAGE, VS_POSE } from "./glsl";
import { ombrer, type P3, type Volume } from "./volume";

export type Envoi = { vao: WebGLVertexArrayObject; nb: number; liberer: () => void };
/** Un volume posé. `mobile` : il bouge en ce moment, son ombre se redessine à chaque image. `piece` : un mur ou le sol. `allume` : 0 à 1, sa lumière propre. `opacite` : pour un mur qui s'efface. */
export type Objet = { maille: Envoi; M: Matrice; piece?: boolean; mobile?: boolean; sansOmbre?: boolean; allume?: number; choisi?: number; alerte?: number };
export type Image3d = { texture: WebGLTexture; M: Matrice; lueur?: number; opacite?: number; fenetre?: readonly [number, number, number, number] };
/** genre : 0 halo de lumière, 1 cœur, 2 étincelle, 3 note, 4 « z » du dormeur, 5 bulle. */
export type Halo = { x: number; y: number; z: number; e: number; c: P3; a: number; genre?: number; tour?: number };
export type Lampe = { x: number; y: number; z: number; portee: number; c: P3 };
export type ModeleFigurine = { vao: WebGLVertexArrayObject; nb: number; echelle: number; portee: number; bas: number; haut: number; visage?: VisageJeu; liberer: () => void };
export type PoseFigurine = {
  modele: ModeleFigurine;
  proportions: Proportions;
  x: number;
  y: number;
  z: number;
  taille: number;
  lacet?: number;
  tangage?: number;
  roulis?: number;
  jA?: number;
  jB?: number;
  ecrase?: number;
  regard?: number;
  humeur?: Humeur;
  choisi?: number;
  /** De 0 (opaque) à 1 (invisible) : le Fantôme. */
  fantome?: number;
  /** Un modèle en plusieurs pièces (pieces.ts) : quoi dessiner, et où. */
  pieces?: readonly { debut: number; nb: number; M: Matrice }[];
};
export type Vue = { cible: P3; lacet: number; pente: number; dist: number; fov: number; marges: [number, number, number, number] };
export type Scene = {
  vue: Vue;
  /** La couleur de la lumière du jour, en pleine lumière et à l'ombre. */
  clair: P3;
  sombre: P3;
  salle: { l: number; p: number; h: number };
  /** Change dès qu'un objet immobile a changé : les ombres de tout ce qui ne bouge pas ne sont dessinées qu'une fois. */
  version: number;
  /** Le milieu et le rayon de ce qui porte une ombre (sinon : la salle). */
  ombre?: { x: number; r: number };
  objets: readonly Objet[];
  verres: readonly Objet[];
  figurines: readonly PoseFigurine[];
  images: readonly Image3d[];
  halos: readonly Halo[];
  lampes: readonly Lampe[];
  grille: number;
  empreinte: { x: number; z: number; l: number; p: number; ry: number; bon: boolean } | null;
  /** L'ombre posée sur la page, et sa hauteur. */
  pose: { c: P3; a: number; y: number };
};

export type Moteur = {
  mailler: (m: Volume, o?: { sol?: boolean; ao?: boolean }) => Envoi;
  texture: (source: TexImageSource, ancienne?: WebGLTexture) => WebGLTexture;
  charger: (source: string | ((s?: AbortSignal) => Promise<Deballe>), visage?: Preparateur, signal?: AbortSignal) => Promise<ModeleFigurine>;
  /** La trace sombre des meubles sur le sol. */
  traces: (dessin: HTMLCanvasElement) => void;
  taille: (l: number, h: number, finesse: number) => void;
  rendre: (s: Scene) => void;
  /** Place l'œil sans rien dessiner. */
  cadrer: (v: Vue) => void;
  projeter: (p: P3) => { x: number; y: number; devant: boolean };
  /** Le rayon qui part de l'œil et passe par ce point de l'écran. */
  rayon: (x: number, y: number) => { o: P3; d: P3 };
  oeil: () => P3;
  ombres: (cote: number) => void;
  perdue: () => boolean;
  detruire: () => void;
  gl: WebGL2RenderingContext;
};

const regarder = (oeil: P3, cible: P3) => {
  const z = norme([oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]]);
  const x = norme(croix([0, 1, 0], z));
  const y = croix(z, x);
  return { x, y, z, M: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -scalaire(x, oeil), -scalaire(y, oeil), -scalaire(z, oeil), 1]) as Matrice };
};
function rotation(lacet: number, tangage: number, roulis: number) {
  const a = Math.cos(lacet), b = Math.sin(lacet), c = Math.cos(tangage), d = Math.sin(tangage), e = Math.cos(roulis), f = Math.sin(roulis);
  return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]);
}

const MAX_HALOS = 160;
const LOIN = 90;
const PROFONDEUR = 24;
/** La lumière du jour vient d'en haut à gauche, comme sur toutes les figurines du site. */
const SOLEIL = norme([-0.62, 1.25, 0.72]);

export function creerMoteur(toile: HTMLCanvasElement): Moteur | null {
  if (typeof WebGL2RenderingContext === "undefined") return null;
  const contexte = toile.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!contexte || typeof DecompressionStream === "undefined") return null;
  const gl: WebGL2RenderingContext = contexte;
  const P = {
    decor: compiler(gl, VS, FS),
    verre: compiler(gl, VS, FS_VERRE),
    ombre: compiler(gl, VS, FS_VIDE),
    image: compiler(gl, VS_IMAGE, FS_IMAGE),
    halo: compiler(gl, VS_HALO, FS_HALO),
    pose: compiler(gl, VS_POSE, FS_POSE),
    fig: compiler(gl, VS_FIGURINE, FS_FIGURINE),
  };
  const vide = gl.createVertexArray();
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const SH = lumiere([0.56, 0.52, 0.47]);
  const R = new Float32Array(27);

  // La carte des ombres, refaite à la taille voulue (plus petite sur un téléphone lent)
  let coteOmbre = 0;
  /** La carte lue par les dessins, et celle des objets immobiles, recopiée dedans à chaque image. */
  let carte: WebGLTexture | null = null;
  let fixe: WebGLTexture | null = null;
  const cadre = gl.createFramebuffer();
  const cadreFixe = gl.createFramebuffer();
  let versionFixe = NaN;
  function carteOmbre(cote: number, c: WebGLFramebuffer) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, cote, cote);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return t;
  }
  function ombres(cote: number) {
    if (cote === coteOmbre) return;
    coteOmbre = cote;
    versionFixe = NaN;
    gl.deleteTexture(carte);
    gl.deleteTexture(fixe);
    carte = carteOmbre(cote, cadre);
    fixe = carteOmbre(cote, cadreFixe);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  ombres(2048);

  const tampon = (d: BufferSource, cible: number = gl.ARRAY_BUFFER, usage: number = gl.STATIC_DRAW) => {
    const b = gl.createBuffer();
    gl.bindBuffer(cible, b);
    gl.bufferData(cible, d, usage);
    return b;
  };
  function mailler(m: Volume, { sol = true, ao = true }: { sol?: boolean; ao?: boolean } = {}): Envoi {
    const e = m.emballer();
    if (ao) ombrer(e, sol);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const s = tampon(e.sommets);
    for (const [i, nb, type, normalise, debut] of [
      [0, 3, gl.FLOAT, false, 0],
      [1, 4, gl.BYTE, true, 12],
      [2, 4, gl.UNSIGNED_BYTE, true, 16],
      [3, 4, gl.UNSIGNED_BYTE, true, 20],
    ] as const) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, normalise, 24, debut);
    }
    const x = tampon(e.indices, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao, nb: e.indices.length, liberer: () => (gl.deleteVertexArray(vao), gl.deleteBuffer(s), gl.deleteBuffer(x)) };
  }

  function texture(source: TexImageSource, ancienne?: WebGLTexture) {
    const t = ancienne ?? gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }
  let tTraces = texture(new ImageData(new Uint8ClampedArray([0, 0, 0, 255]), 1, 1));
  const traces = (d: HTMLCanvasElement) => void (tTraces = texture(d, tTraces));

  // Les halos : un petit carré, posé autant de fois qu'il faut
  const halos = new Float32Array(MAX_HALOS * 10);
  const vaoHalos = gl.createVertexArray();
  gl.bindVertexArray(vaoHalos);
  const tHalos = tampon(halos, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  for (const [i, nb, debut] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, nb, gl.FLOAT, false, 40, debut);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);

  async function charger(source: string | ((s?: AbortSignal) => Promise<Deballe>), preparer?: Preparateur, signal?: AbortSignal): Promise<ModeleFigurine> {
    const { m, visage } = await ouvrirModele(gl, source, preparer, signal);
    const echelle = m.echelle / 2047;
    let bas = 1e9;
    let haut = -1e9;
    for (let i = 0; i < m.n; i++) {
      const y = m.points[i * 4 + 1] * echelle;
      bas = Math.min(bas, y);
      haut = Math.max(haut, y);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const usage = visage ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
    const champ = (i: number, nb: number, type: number, norm: boolean, pas: number, debut: number) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, nb, type, norm, pas, debut);
    };
    const points = tampon(m.points as BufferSource, gl.ARRAY_BUFFER, usage);
    champ(0, 3, gl.SHORT, false, 8, 0);
    const reste = tampon(m.reste as BufferSource, gl.ARRAY_BUFFER, usage);
    champ(1, 2, gl.BYTE, true, 12, 0);
    champ(3, 4, gl.BYTE, true, 12, 2);
    champ(4, 4, gl.BYTE, true, 12, 6);
    champ(5, 2, gl.BYTE, true, 12, 10);
    const couleurs = tampon(m.couleurs as BufferSource, gl.ARRAY_BUFFER, usage);
    champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    const indices = tampon(m.indices as BufferSource, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    visage?.brancher(gl, [points, reste, couleurs]);
    return { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut, visage, liberer: () => (gl.deleteVertexArray(vao), [points, reste, couleurs, indices].forEach((b) => gl.deleteBuffer(b))) };
  }

  let VP: Matrice = IDENTITE;
  let L = 1;
  let H = 1;
  let oeil: P3 = [0, 0, 10];
  let cam = { x: [1, 0, 0] as P3, y: [0, 1, 0] as P3, z: [0, 0, 1] as P3, tx: 1, ty: 1, dx: 0, dy: 0 };

  function cadrer(v: Vue) {
    const [mh, md, mb, mg] = v.marges;
    const ty = Math.tan(v.fov / 2);
    const tx = (ty * L) / H;
    const c = Math.cos(v.pente);
    oeil = [v.cible[0] + Math.sin(v.lacet) * c * v.dist, v.cible[1] + Math.sin(v.pente) * v.dist, v.cible[2] + Math.cos(v.lacet) * c * v.dist];
    const V = regarder(oeil, v.cible);
    const dx = (mg - md) / L;
    const dy = (mb - mh) / H;
    const pres = 0.6;
    VP = mul(new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, -dx, -dy, (LOIN + pres) / (pres - LOIN), -1, 0, 0, (2 * LOIN * pres) / (pres - LOIN), 0]), V.M);
    cam = { x: V.x, y: V.y, z: V.z, tx, ty, dx, dy };
  }
  const projeter = ([x, y, z]: P3) => {
    const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    return { x: (((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * 0.5 + 0.5) * L, y: (0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * 0.5) * H, devant: w > 0 };
  };
  const rayon = (px: number, py: number) => {
    const a = ((px / L) * 2 - 1 - cam.dx) * cam.tx;
    const b = (1 - (py / H) * 2 - cam.dy) * cam.ty;
    return { o: oeil, d: norme([0, 1, 2].map((k) => cam.x[k] * a + cam.y[k] * b - cam.z[k]) as P3) };
  };
  function taille(l: number, h: number, finesse: number) {
    L = Math.max(1, l);
    H = Math.max(1, h);
    const a = Math.max(1, Math.round(l * finesse));
    const b = Math.max(1, Math.round(h * finesse));
    if (toile.width !== a || toile.height !== b) {
      toile.width = a;
      toile.height = b;
    }
  }

  function figurines(vp: Matrice, liste: readonly PoseFigurine[], pourOmbre: boolean) {
    const { p, u } = P.fig;
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.VP, false, vp);
    gl.uniform1f(u.ombre, pourOmbre ? 1 : 0);
    for (const f of liste) {
      const { modele: m, proportions: r } = f;
      if (pourOmbre && f.fantome) continue;
      const lacet = f.lacet ?? 0;
      if (!pourOmbre && f.humeur) m.visage?.vivre(f.humeur);
      gl.uniform1f(u.echelle, m.echelle);
      gl.uniform1f(u.portee, m.portee);
      gl.uniform1f(u.pied, m.bas);
      for (const k of ["cou", "hanche", "tete", "corps", "larg"] as const) gl.uniform1f(u[k], r[k]);
      gl.uniform2f(u.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
      for (const k of ["jA", "jB", "ecrase", "regard", "choisi", "fantome"] as const) gl.uniform1f(u[k], f[k] ?? 0);
      gl.uniform1f(u.taille, f.taille);
      gl.uniform3f(u.pos, f.x, f.y, f.z);
      gl.uniformMatrix3fv(u.rot, false, rotation(lacet, f.tangage ?? 0, f.roulis ?? 0));
      if (!pourOmbre) gl.uniform3fv(u.L, tourner(SH, lacet, R));
      gl.bindVertexArray(m.vao);
      if (f.fantome && !pourOmbre) {
        // Deux passages : sa profondeur d'abord, pour ne voir que sa surface.
        gl.colorMask(false, false, false, false);
        gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
        gl.colorMask(true, true, true, true);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthFunc(gl.LEQUAL);
        gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
        gl.depthFunc(gl.LESS);
        gl.disable(gl.BLEND);
      } else if (f.pieces) {
        const r = rotation(lacet, f.tangage ?? 0, f.roulis ?? 0);
        for (const { debut, nb, M } of f.pieces) {
          const q = new Float32Array(9);
          const o = [0, 0, 0];
          for (let l = 0; l < 3; l++) {
            for (let c = 0; c < 3; c++) q[c * 3 + l] = r[l] * M[c * 4] + r[3 + l] * M[c * 4 + 1] + r[6 + l] * M[c * 4 + 2];
            o[l] = (r[l] * M[12] + r[3 + l] * M[13] + r[6 + l] * M[14]) * f.taille;
          }
          gl.uniformMatrix3fv(u.rot, false, q);
          gl.uniform3f(u.pos, f.x + o[0], f.y + o[1], f.z + o[2]);
          gl.drawElements(gl.TRIANGLES, nb, gl.UNSIGNED_SHORT, debut * 2);
        }
      } else gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
    }
  }

  function rendre(s: Scene) {
    cadrer(s.vue);
    const { l, p } = s.salle;
    const centre: P3 = [s.ombre?.x ?? 0, 1, 0];
    const large = s.ombre?.r ?? Math.hypot(l, p) / 2 + 0.6;
    const VL = regarder([centre[0] + SOLEIL[0] * (PROFONDEUR / 2), centre[1] + SOLEIL[1] * (PROFONDEUR / 2), centre[2] + SOLEIL[2] * (PROFONDEUR / 2)], centre);
    const LVP = mul(new Float32Array([1 / large, 0, 0, 0, 0, 1 / large, 0, 0, 0, 0, -2 / PROFONDEUR, 0, 0, 0, -1, 1]), VL.M);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    // 1. Les ombres
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.viewport(0, 0, coteOmbre, coteOmbre);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    gl.useProgram(P.ombre.p);
    gl.uniformMatrix4fv(P.ombre.u.VP, false, LVP);
    const ombrerLes = (mobiles: boolean) => {
      for (const o of s.objets) {
        if (o.piece || o.sansOmbre || !!o.mobile !== mobiles) continue;
        gl.uniformMatrix4fv(P.ombre.u.M, false, o.M);
        gl.bindVertexArray(o.maille.vao);
        gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0);
      }
    };
    if (versionFixe !== s.version) {
      versionFixe = s.version;
      gl.bindFramebuffer(gl.FRAMEBUFFER, cadreFixe);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      ombrerLes(false);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, cadreFixe);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, cadre);
    gl.blitFramebuffer(0, 0, coteOmbre, coteOmbre, 0, 0, coteOmbre, coteOmbre, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadre);
    ombrerLes(true);
    figurines(LVP, s.figurines, true);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, toile.width, toile.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, carte);

    // L'ombre de la maison sur la page
    if (s.pose.a > 0) {
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P.pose.p);
      gl.uniformMatrix4fv(P.pose.u.VP, false, VP);
      const X = l + 4.4 + 0.6;
      const Z = p + 4.4 + 0.6;
      gl.uniformMatrix4fv(P.pose.u.M, false, new Float32Array([X, 0, 0, 0, 0, 0, Z, 0, 0, 1, 0, 0, 0.35, s.pose.y, 0.25, 1]));
      gl.uniform4f(P.pose.u.teinte, ...s.pose.c, s.pose.a);
      gl.uniform2f(P.pose.u.dem, l / 2 + 0.3, p / 2 + 0.3);
      gl.bindVertexArray(vide);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }

    const nbL = Math.min(6, s.lampes.length);
    const places = new Float32Array(24);
    const teintes = new Float32Array(18);
    for (let i = 0; i < nbL; i++) {
      const q = s.lampes[i];
      places.set([q.x, q.y, q.z, q.portee], i * 4);
      teintes.set(q.c, i * 3);
    }
    const eclairer = ({ p: prog, u }: Programme) => {
      gl.useProgram(prog);
      gl.uniformMatrix4fv(u.VP, false, VP);
      gl.uniform3fv(u.oeil, oeil);
      gl.uniform3fv(u.clair, s.clair);
      gl.uniform3fv(u.sombre, s.sombre);
      gl.uniformMatrix4fv(u.LVP, false, LVP);
      gl.uniform1i(u.carte, 0);
      gl.uniform1i(u.nbL, nbL);
      gl.uniform4fv(u.lp, places);
      gl.uniform3fv(u.lc, teintes);
    };
    // 2. La pièce et ses meubles
    eclairer(P.decor);
    const d = P.decor.u;
    gl.uniform3fv(d.L, SH);
    gl.uniform3f(d.salle, l, p, s.salle.h);
    gl.uniform1f(d.opacite, 1);
    gl.uniform1i(d.traces, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tTraces);
    const g = s.grille;
    gl.uniform4f(d.grille, 0.5, 0, 0, g);
    const e = s.empreinte;
    gl.uniform4f(d.empreinte, e?.x ?? 0, e?.z ?? 0, e ? e.l / 2 : 0, e ? e.p / 2 : 0);
    gl.uniform2f(d.rEmp, Math.cos(e?.ry ?? 0), Math.sin(e?.ry ?? 0));
    gl.uniform3f(d.cEmp, ...((e?.bon ?? true) ? [0.12, 0.62, 0.3] : [0.85, 0.08, 0.04]) as P3);
    for (const o of s.objets) {
      gl.uniform1f(d.piece, o.piece ? 1 : 0);
      gl.uniform1f(d.allume, o.allume ?? 1);
      gl.uniform1f(d.choisi, o.choisi ?? 0);
      gl.uniform1f(d.alerte, o.alerte ?? 0);
      gl.uniformMatrix4fv(d.M, false, o.M);
      gl.bindVertexArray(o.maille.vao);
      gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0);
    }
    // 3. Les affiches et les écrans
    if (s.images.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-1, -2);
      eclairer(P.image);
      gl.uniform1i(P.image.u.image, 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindVertexArray(vide);
      for (const q of s.images) {
        gl.bindTexture(gl.TEXTURE_2D, q.texture);
        gl.uniformMatrix4fv(P.image.u.M, false, q.M);
        gl.uniform1f(P.image.u.opacite, q.opacite ?? 1);
        gl.uniform1f(P.image.u.lueur, q.lueur ?? 0);
        gl.uniform4f(P.image.u.fenetre, ...(q.fenetre ?? ([0, 0, 1, 1] as const)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.disable(gl.BLEND);
    }
    // 4. Les figurines
    eclairer(P.fig);
    figurines(VP, s.figurines, false);
    // 5. Les vitres
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (s.verres.length) {
      eclairer(P.verre);
      for (const o of s.verres) {
        gl.uniform1f(P.verre.u.allume, o.allume ?? 1);
        gl.uniformMatrix4fv(P.verre.u.M, false, o.M);
        gl.bindVertexArray(o.maille.vao);
        gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0);
      }
    }
    // 6. Les halos
    const nb = Math.min(MAX_HALOS, s.halos.length);
    if (nb) {
      for (let i = 0; i < nb; i++) {
        const q = s.halos[i];
        halos.set([q.x, q.y, q.z, q.e, ...q.c, q.a, q.genre ?? 0, q.tour ?? 0], i * 10);
      }
      gl.useProgram(P.halo.p);
      gl.uniformMatrix4fv(P.halo.u.VP, false, VP);
      gl.uniform3fv(P.halo.u.X, cam.x);
      gl.uniform3fv(P.halo.u.Y, cam.y);
      gl.bindVertexArray(vaoHalos);
      gl.bindBuffer(gl.ARRAY_BUFFER, tHalos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, halos, 0, nb * 10);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nb);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(null);
  }

  return {
    mailler, texture, charger, traces, taille, rendre, cadrer, projeter, rayon, ombres, gl,
    oeil: () => oeil,
    perdue: () => gl.isContextLost(),
    // Safari ne rend la mémoire d'une toile que si on la vide soi-même.
    detruire: () => {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      toile.width = toile.height = 0;
    },
  };
}
