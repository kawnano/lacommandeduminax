/**
 * Le papier : un ruban à deux faces, crème devant, rouge derrière, qui se déroule, se vrille quand on le retourne et prend des tampons.
 * Il est dessiné après la scène, sur la même toile, en pixels de l'écran : il flotte toujours au premier plan, à la place qu'on lui donne.
 */
import { compiler } from "@/components/jeux/plein-jour/programme";
import { borne, lisse } from "../commun/kit";

export const FORMAT = { l: 1240, h: 580 };
export const RAPPORT = FORMAT.l / FORMAT.h;
const TITRE = '400 $ "Rozha One", serif';
const TEXTE = "600 $ Geologica, sans-serif";
const ROUGE = "#a5121f";
const CREME = "#fbf1da";

/** Les espaces qui ne se coupent pas : « mot », mot ? */
export const insecable = (t: string) => t.replace(/« /g, "«\u00a0").replace(/(^|\s)([Nn]i|à) /g, "$1$2\u00a0").replace(/ (?=[»?!:;%])/g, "\u00a0").replace(/(\d) (?=h\b|km|minutes|mars)/g, "$1\u00a0");
type Boite = { x: number; y: number; l: number; h: number; police: string; max: number; min?: number; couleur: string; interligne?: number };
/** Écrit au milieu d'une boîte, aussi gros que possible, en lignes de longueurs voisines (et sans jamais couper après un guillemet). */
function ecrire(g: CanvasRenderingContext2D, texte: string, { x, y, l, h, police, max, min = 12, couleur, interligne = 1.04 }: Boite) {
  const mots = insecable(texte).split(" ");
  const couper = (large: number) => {
    const lignes: string[] = [];
    for (const mot of mots) {
      const essai = lignes.length ? `${lignes[lignes.length - 1]} ${mot}` : mot;
      if (lignes.length && g.measureText(essai).width <= large) lignes[lignes.length - 1] = essai;
      else lignes.push(mot);
    }
    return lignes;
  };
  let taille = max;
  let lignes: string[] = [];
  for (; ; taille -= 2) {
    g.font = police.replace("$", `${taille}px`);
    lignes = couper(l);
    if (taille <= min || (lignes.length * taille * interligne <= h && lignes.every((q) => g.measureText(q).width <= l))) break;
  }
  for (let large = l; large > l * 0.5; large -= 12) {
    const essai = couper(large);
    if (essai.length > lignes.length || essai.some((q) => g.measureText(q).width > l)) break;
    lignes = essai;
  }
  g.fillStyle = couleur;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lignes.forEach((q, i) => g.fillText(q, x + l / 2, y + h / 2 + (i - (lignes.length - 1) / 2) * taille * interligne + taille * 0.04, l));
}

/** Des fibres et un grain, pour que ce soit du papier. */
function matierePapier(g: CanvasRenderingContext2D, fond: string, fibres: string[]) {
  const { l, h } = FORMAT;
  g.globalAlpha = 1;
  g.fillStyle = fond;
  g.fillRect(0, 0, l, h);
  let n = 7;
  const h1 = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  g.lineWidth = 1.4;
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = fibres[i % fibres.length];
    g.globalAlpha = 0.1 + h1() * 0.16;
    const [x, y, a, d] = [h1() * l, h1() * h, h1() * 6.3, 8 + h1() * 34];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a + 0.7) * d * 1.6, y + Math.sin(a + 0.7) * d * 1.6);
    g.stroke();
  }
  g.globalAlpha = 1;
}
export type Tampon = { t: string; ton: "rouge" | "or" | "noir" };
/** L'encre d'un tampon, usée par endroits, au milieu d'un dessin de `l` sur `h`. */
export function encrer(g: CanvasRenderingContext2D, { t, ton }: Tampon, x: number, y: number, l: number, angle: number) {
  const c = document.createElement("canvas");
  const h = l * 0.34;
  c.width = Math.ceil(l);
  c.height = Math.ceil(h);
  const k = c.getContext("2d")!;
  const encre = { rouge: "#c3202b", or: "#ffd77a", noir: "#33262a" }[ton];
  k.strokeStyle = encre;
  k.lineWidth = l * 0.02;
  k.beginPath();
  k.roundRect(l * 0.02, l * 0.02, l * 0.96, h - l * 0.04, l * 0.05);
  k.stroke();
  k.lineWidth = l * 0.007;
  k.beginPath();
  k.roundRect(l * 0.045, l * 0.045, l * 0.91, h - l * 0.09, l * 0.03);
  k.stroke();
  ecrire(k, t.toUpperCase(), { x: l * 0.08, y: h * 0.17, l: l * 0.84, h: h * 0.68, police: '800 $ "Big Shoulders", sans-serif', max: h * 0.66, couleur: encre, interligne: 0.92 });
  k.globalCompositeOperation = "destination-out";
  let n = 99;
  const h1 = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 420; i++) {
    k.globalAlpha = 0.25 + h1() * 0.6;
    k.beginPath();
    k.arc(h1() * l, h1() * h, h1() ** 3 * l * 0.012 + 0.6, 0, 7);
    k.fill();
  }
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.globalAlpha = 0.94;
  g.drawImage(c, -l / 2, -h / 2);
  g.restore();
}
/** Où se pose le tampon sur une face, en parts du papier. */
export const COUP = { x: 0.755, y: 0.79, l: 0.36, a: -0.07 };
const poserTampon = (g: CanvasRenderingContext2D, q: Tampon) => encrer(g, q, FORMAT.l * COUP.x, FORMAT.h * COUP.y, FORMAT.l * COUP.l, COUP.a);

/** La case du tampon, en pointillés : on voit tout de suite qu'il manque quelque chose. */
function caseTampon(g: CanvasRenderingContext2D, couleur: string) {
  const [l, h] = [FORMAT.l * COUP.l, FORMAT.l * COUP.l * 0.3];
  g.save();
  g.translate(FORMAT.l * COUP.x, FORMAT.h * COUP.y);
  g.strokeStyle = couleur;
  g.lineWidth = 3;
  g.setLineDash([12, 11]);
  g.beginPath();
  g.roundRect(-l / 2, -h / 2, l, h, 14);
  g.stroke();
  g.restore();
}
export function imprimerDevant(g: CanvasRenderingContext2D, texte: string, chiffres: string, tampon?: Tampon) {
  const { l, h } = FORMAT;
  matierePapier(g, CREME, ["#c9a56a", "#e7cf9a", "#b9854e", "#fff"]);
  g.strokeStyle = "#b5232c";
  g.lineWidth = 5;
  g.strokeRect(30, 30, l - 60, h - 60);
  g.lineWidth = 2;
  g.strokeRect(42, 42, l - 84, h - 84);
  // Quatre coins pliés, comme une frise
  for (const [x, y] of [[36, 36], [l - 36, 36], [36, h - 36], [l - 36, h - 36]]) {
    g.save();
    g.translate(x, y);
    g.rotate(Math.PI / 4);
    g.fillStyle = CREME;
    g.fillRect(-24, -24, 48, 48);
    g.strokeRect(-17, -17, 34, 34);
    g.fillStyle = "#b5232c";
    g.fillRect(-8, -8, 16, 16);
    g.restore();
  }
  ecrire(g, texte, { x: 90, y: 60, l: l - 180, h: 300, police: TITRE, max: 100, min: 40, couleur: "#6d0f1b", interligne: 1.06 });
  ecrire(g, chiffres, { x: 84, y: h - 186, l: 590, h: 120, police: TEXTE, max: 40, couleur: "#96502c", interligne: 1.24 });
  if (!tampon) caseTampon(g, "#d9b27c");
  if (tampon) poserTampon(g, tampon);
}
/** Le dos : l'ordre, et le visage de la personne visée. `visage` à null : c'est moi. */
export function imprimerDos(g: CanvasRenderingContext2D, texte: string, visage: CanvasImageSource | null, tampon?: Tampon) {
  const { l, h } = FORMAT;
  matierePapier(g, ROUGE, ["#7d0a15", "#c42a35", "#8b0d19", "#d6434c"]);
  // Des vagues, ton sur ton
  g.strokeStyle = "#8b0e1a";
  g.lineWidth = 5;
  for (let y = 0; y < 8; y++)
    for (let x = -1; x < 15; x++)
      for (const r of [46, 30, 14]) {
        g.beginPath();
        g.arc(x * 94 + (y % 2) * 47, h - y * 84 + 44, r, Math.PI, 0);
        g.stroke();
      }
  g.fillStyle = ROUGE;
  g.globalAlpha = 0.78;
  g.fillRect(330, 70, l - 400, h - 140);
  g.globalAlpha = 1;
  g.strokeStyle = "#f0c265";
  g.lineWidth = 4;
  g.strokeRect(30, 30, l - 60, h - 60);
  const [cx, cy, r] = [212, h / 2, 132];
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, 7);
  g.fillStyle = "#f7dfb0";
  g.fill();
  g.clip();
  if (visage) g.drawImage(visage, cx - r * 1.04, cy - r * 1.02, r * 2.08, r * 2.08);
  g.restore();
  if (!visage) ecrire(g, "TOI", { x: cx - 100, y: cy - 70, l: 200, h: 146, police: TITRE, max: 104, couleur: ROUGE });
  g.lineWidth = 9;
  g.beginPath();
  g.arc(cx, cy, r + 3, 0, 7);
  g.stroke();
  ecrire(g, texte, { x: 388, y: 54, l: l - 388 - 70, h: 306, police: TITRE, max: 92, min: 40, couleur: "#fff1d2", interligne: 1.08 });
  ecrire(g, "Personne ne doit savoir.", { x: 374, y: h - 182, l: 316, h: 120, police: TEXTE, max: 40, couleur: "#ffc9a3", interligne: 1.24 });
  if (!tampon) caseTampon(g, "#d3525a");
  if (tampon) poserTampon(g, tampon);
}

const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 u;uniform vec4 ou;uniform vec2 ecran;uniform vec4 pose;out vec3 N,U;
void main(){float c=cos(pose.x),s=sin(pose.x);vec3 q=p*pose.y;q.xy=mat2(c,s,-s,c)*q.xy;q.xy+=pose.zw;float w=1.-q.z/1500.;vec2 o=vec2(ou.x/ecran.x*2.-1.,1.-ou.y/ecran.y*2.);
 N=n;U=u;gl_Position=vec4(o*w+q.xy*2./ecran,-q.z/3000.*w,w);}`;
const FS = `#version 300 es
precision highp float;in vec3 N,U;out vec4 s;uniform sampler2D devant,dos;uniform float alpha,ombre,plat;uniform vec3 jour;
void main(){if(ombre>0.){vec2 e=smoothstep(vec2(0),vec2(.05,.11),U.xy)*smoothstep(vec2(0),vec2(.05,.11),1.-U.xy);s=vec4(.06,.01,.02,e.x*e.y*alpha*.42);return;}
 bool f=gl_FrontFacing;vec4 t=f?texture(devant,U.xy):texture(dos,vec2(U.x,1.-U.y));if(plat>0.){s=vec4(t.rgb/max(t.a,.01),t.a*alpha);return;}
 vec3 n=normalize(f?N:-N);float d=max(dot(n,normalize(vec3(-.35,.55,.76))),0.),b=max(dot(-n,normalize(vec3(-.35,.55,.76))),0.);
 vec3 c=t.rgb*(jour*(.5+.62*d)+vec3(.3,.16,.08)*b);c*=1.-.45*U.z;c+=vec3(1.,.9,.7)*pow(max(dot(n,normalize(vec3(-.2,.3,1.))),0.),40.)*.05;s=vec4(c,alpha);}`;

const COLONNES = 72;

type Feuille = { c: HTMLCanvasElement; g: CanvasRenderingContext2D; texture: WebGLTexture; maj: () => void };
type Glisse = { x: number; y: number; l: number; alpha: number; roule: number; tour: number; coin: number; penche: number };
/**
 * Un papier : sa place (en pixels), et vers quoi il glisse (`but`). `roule` : 1 comme dans le biscuit, 0 à plat. `tour` : ses demi-tours
 * (pair, on lit le devant). `coin` : le coin qui se recourbe et montre l'autre face. `frappe` : un tampon qui tombe, de 1 (en l'air) à 0.
 */
export type Ruban = Glisse & { devant: Feuille; dos: Feuille; montre: boolean; choc: number; frappe: number; but: Glisse; vite: number };

export function creerPapeterie(toile: HTMLCanvasElement) {
  const gl = toile.getContext("webgl2")!;
  const P = compiler(gl, VS, FS);
  const vao = gl.createVertexArray();
  const tampon = gl.createBuffer();
  const donnees = new Float32Array((COLONNES + 1) * 2 * 9);
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
  gl.bufferData(gl.ARRAY_BUFFER, donnees.byteLength, gl.DYNAMIC_DRAW);
  for (const i of [0, 1, 2]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12);
  }
  gl.bindVertexArray(null);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  function feuille(): Feuille {
    const c = document.createElement("canvas");
    c.width = FORMAT.l;
    c.height = FORMAT.h;
    const g = c.getContext("2d")!;
    const texture = gl.createTexture();
    return {
      c,
      g,
      texture,
      maj() {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        gl.activeTexture(gl.TEXTURE0);
      },
    };
  }
  const encre = feuille();

  const ruban = (): Ruban => {
    const depart: Glisse = { x: 0, y: 0, l: 300, alpha: 1, roule: 1, tour: 0, coin: 0, penche: 0 };
    return { ...depart, devant: feuille(), dos: feuille(), montre: false, choc: 0, frappe: -1, but: { ...depart, roule: 0 }, vite: 7 };
  };

  function calculer(r: Ruban, t: number) {
    const W = r.l;
    const H = r.l / RAPPORT;
    const milieu = COLONNES / 2;
    const ouvert = 1 - r.roule;
    const base = Math.floor(r.tour);
    const f = r.tour - base;
    const pas = 1 / COLONNES / 2;
    /** Le fil d'un bord du ruban : [x, z, angle, creux] par colonne. `coin` : combien son bout droit se recourbe. */
    const fil = (coin: number) => {
      const points: number[][] = [];
      for (const sens of [1, -1]) {
        let [x, z, a] = [0, 0, 0];
        for (let i = 0; i <= milieu; i++) {
          const d = i / milieu;
          const c = sens > 0 ? coin * lisse((d - 0.72) / 0.14) : 0;
          points[milieu + sens * i] = [x * sens * W, z * W, a * sens, borne((d - ouvert) * 5) * 0.6 + Math.abs(c) * 0.12];
          const roule = lisse((d - ouvert) / 0.05);
          const rayon = 0.05 - 0.022 * borne(d - ouvert);
          const k = roule / rayon - (1 - roule) * 0.32 + c * 40;
          for (let n = 0; n < 2; n++) {
            a += k * pas;
            x += Math.cos(a) * pas;
            z += Math.sin(a) * pas;
          }
        }
      }
      return points;
    };
    // Le coin du bas se recourbe vers nous, celui du haut à peine. De dos, c'est l'inverse.
    const coin = r.coin * (1 - f);
    const fils = base % 2 === 0 ? [fil(coin * 0.12), fil(coin)] : [fil(-coin), fil(-coin * 0.12)];
    for (let i = 0; i <= COLONNES; i++) {
      const s = i / COLONNES;
      const vrille = Math.PI * (base + lisse(f * 1.7 - s * 0.7)) + Math.sin(t * 1.3 + s * 3.2) * 0.035 * (1 - r.roule);
      const [cv, sv] = [Math.cos(vrille), Math.sin(vrille)];
      for (const b of [0, 1]) {
        const [x, z, a, creux] = fils[b][i];
        const [ca, sa] = [Math.cos(a), Math.sin(a)];
        // La largeur du ruban, tournée autour de son fil, et la normale de sa face
        const k = (0.5 - b) * H;
        donnees.set([x - sa * sv * k, cv * k, z + ca * sv * k, -sa * cv, -sv, ca * cv, s, b, creux], (i * 2 + b) * 9);
      }
    }
  }
  /** Le tampon qui tombe, à plat devant le papier. */
  function plaque(l: number, z: number) {
    const h = l / RAPPORT;
    donnees.fill(0);
    [[-0.5, 0.5, 0, 0], [-0.5, -0.5, 0, 1], [0.5, 0.5, 1, 0], [0.5, -0.5, 1, 1]].forEach(([x, y, u, v], i) => donnees.set([x * l, y * h, z, 0, 0, 1, u, v, 0], i * 9));
  }

  return {
    ruban,
    /** Prépare l'encre d'un tampon qui va tomber. */
    preparer(q: Tampon) {
      encre.g.clearRect(0, 0, FORMAT.l, FORMAT.h);
      poserTampon(encre.g, q);
      encre.maj();
    },
    avancer(r: Ruban, dt: number) {
      const k = 1 - Math.exp(-dt * r.vite);
      for (const c of ["x", "y", "l", "alpha", "roule", "coin", "penche"] as const) r[c] += (r.but[c] - r[c]) * (c === "roule" ? 1 - Math.exp(-dt * 3.6) : k);
      // Le demi-tour va à son rythme, sans freiner au début
      const reste = r.but.tour - r.tour;
      r.tour += Math.sign(reste) * Math.min(Math.abs(reste), dt * (0.35 + Math.min(2.2, Math.abs(reste) * 5)));
      r.choc = Math.max(0, r.choc - dt * 3.4);
    },
    dessiner(rubans: readonly Ruban[], L: number, H: number, t: number, jour: readonly number[]) {
      const vus = rubans.filter((r) => r.montre && r.alpha > 0.01);
      if (!vus.length) return;
      gl.useProgram(P.p);
      gl.uniform2f(P.u.ecran, L, H);
      gl.uniform3f(P.u.jour, jour[0], jour[1], jour[2]);
      gl.uniform1i(P.u.devant, 2);
      gl.uniform1i(P.u.dos, 3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
      for (const r of vus) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
        calculer(r, t);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, donnees);
        gl.uniform4f(P.u.ou, r.x, r.y, 0, 0);
        gl.uniform1f(P.u.plat, 0);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, r.devant.texture);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, r.dos.texture);
        const penche = r.penche + Math.sin(r.choc * 21) * r.choc * 0.035;
        const taille = 1 - r.choc * 0.05;
        const n = (COLONNES + 1) * 2;
        gl.depthMask(false);
        gl.uniform1f(P.u.alpha, r.alpha);
        gl.uniform1f(P.u.ombre, 1);
        gl.uniform4f(P.u.pose, penche, taille * 1.05, r.l * 0.012, -r.l * 0.045);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, n);
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(P.u.ombre, 0);
        gl.uniform4f(P.u.pose, penche, taille, 0, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, n);
        if (r.frappe >= 0) {
          gl.clear(gl.DEPTH_BUFFER_BIT);
          plaque(r.l * (1 + r.frappe * 1.5), 20);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, donnees);
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, encre.texture);
          gl.activeTexture(gl.TEXTURE3);
          gl.bindTexture(gl.TEXTURE_2D, encre.texture);
          gl.uniform1f(P.u.plat, 1);
          gl.uniform1f(P.u.alpha, borne(1.15 - r.frappe));
          // Le coup grossit autour de l'endroit où il tombe
          const g = r.frappe * 1.5;
          gl.uniform4f(P.u.pose, penche, taille, -(COUP.x - 0.5) * r.l * g, (COUP.y - 0.5) * (r.l / RAPPORT) * g);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    },
  };
}
