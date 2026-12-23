/**
 * La scène du Bal masqué : la salle de bal, son lustre, le parquet qui brille, les figurines et leurs masques. WebGL2, sans
 * bibliothèque. Elle ne connaît pas la partie : le moteur (moteur.ts) place les gens, éteint, pointe le projecteur, fait tomber un masque.
 */
import { programme, creerFigurines, hauteurFigurine, matriceTete, type PosePerspective } from "@/components/jeux/figurines-perspective";
import { logiciel } from "@/components/jeux/carte-graphique";
import type { Modele } from "@/components/jeux/figurines3d";
import { rendreToile } from "@/components/jeux/toile-rendue";
import { preparerVisage } from "@/components/figurines/visage-jeu";
import type { NomExpression } from "@/lib/expressions";
import { echelle, hex, ID, mul, passer, suite, tourX, tourY, tourZ, translation, vec, type Mat, type Vec } from "@/components/jeux/matrices";
import type { IdBal } from "@/lib/bal-masque/regles";
import { PROPORTIONS } from "@/lib/figurines-animees";
import { atelier, BOUGIES, dessinParquet, FLAMMES, lustre, PAR_POINT, PARQUET, salle, type Forme } from "./formes";
import { centreMasque, coudreMasque, mouler, type Moule } from "./masques";

const TAILLES: Record<IdBal, number> = { nain: 1.03, gobelin: 0.88, chat: 0.86, parrain: 0.98, randonneur: 0.92, coureur: 0.86, gorille: 1.02, ours: 1.02, durag: 0.96 };
const MIROIR = echelle(1, -1, 1);

const COMMUN = `
uniform vec3 oeil,projo;uniform float nuit,force;
vec3 ton(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float cone(vec3 w){return force*smoothstep(1.35,.75,length(w.xz-projo.xy)/projo.z);}
vec3 eclaire(vec3 b,vec3 n,vec3 w,float br){
 vec3 v=normalize(oeil-w),dl=vec3(0.,4.3,0.)-w;float d2=dot(dl,dl);dl/=sqrt(d2);
 float l=max(dot(n,dl)*.75+.25,0.)*18./(12.+d2),f=max(dot(n,normalize(vec3(-.4,.7,.75))),0.),s=cone(w);
 vec3 a=mix(vec3(.15,.12,.12),vec3(.27,.25,.25),n.y*.5+.5),lum=a+vec3(1.2,.9,.56)*l*.78+vec3(.6,.54,.46)*f*.5;
 lum=lum*mix(1.,.13,nuit)+vec3(.05,.1,.16)*nuit*(.4+.6*max(n.y,0.))+vec3(1.25,1.15,.95)*s*(.35+.65*max(n.y,f));
 vec3 h=normalize(v+normalize(vec3(-.4,.7,.75))),r=reflect(-v,n);
 if(br>.9){float k=smoothstep(-.35,.95,r.y+.25*r.x),z=smoothstep(.55,.95,r.y)+.6*pow(max(dot(n,h),0.),24.);return b*b*(.28+1.5*k)*lum*1.1+vec3(1.,.86,.55)*z*(.75*mix(1.,.12,nuit)+s*.6);}
 return b*b*lum+vec3(1.,.95,.86)*pow(max(dot(n,h),0.),mix(14.,46.,br))*br*.55*(mix(1.,.1,nuit)+s*.6);}`;
const SOMMET_FORME = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;
uniform mat4 vp,mod;uniform float ombre;out vec3 N,W,C;out float B;
void main(){vec4 w=mod*vec4(p,1);N=mat3(mod)*n;W=w.xyz;C=c;B=m;if(ombre>0.){W.x+=max(W.y,0.)*.1;W.z-=max(W.y,0.)*.24;W.y=.012;}gl_Position=vp*vec4(W,1);}`;
const PIXEL_FORME = `#version 300 es
precision highp float;in vec3 N,W,C;in float B;uniform float ombre;uniform vec3 teinte;out vec4 s;${COMMUN}
void main(){if(ombre>0.){s=vec4(.52,.6,.58,1);return;}
 if(B>1.5){s=vec4(C*teinte*mix(1.,.34,nuit),1);return;}
 s=vec4(ton(eclaire(C*teinte,normalize(gl_FrontFacing?N:-N),W,B)),1);}`;
const SOMMET_SOL = `#version 300 es
layout(location=0)in vec2 p;uniform mat4 vp;out vec3 W;void main(){W=vec3(p.x,0,p.y);gl_Position=vp*vec4(W,1);}`;
const PIXEL_SOL = `#version 300 es
precision highp float;in vec3 W;uniform sampler2D dessin;uniform float reflet;out vec4 s;${COMMUN}
void main(){vec3 b=texture(dessin,W.xz/${PARQUET.toFixed(1)}+.5).rgb,v=normalize(oeil-W);float r=length(W.xz),f=pow(1.-max(v.y,0.),3.);
 vec3 c=ton(eclaire(b,vec3(0,1,0),W,.15)*mix(1.,.62,smoothstep(4.,9.,r)));
 s=vec4(c,1.-reflet*clamp(.13+f*.55,0.,.6));}`;
/** Lueurs (forme 0), poussière (1) et confettis (2) : des petits carrés tournés vers la caméra. */
const SOMMET_GRAIN = `#version 300 es
layout(location=0)in vec2 p;layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;layout(location=3)in vec2 i2;
uniform mat4 vp;uniform vec3 dr,ha;out vec2 U;out vec4 C;out float F;
void main(){float c=cos(i2.x),s=sin(i2.x);vec2 q=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*i0.w;if(i2.y>1.5)q.y*=abs(cos(i2.x*1.7));U=p;C=i1;F=i2.y;gl_Position=vp*vec4(i0.xyz+dr*q.x+ha*q.y,1);}`;
const PIXEL_GRAIN = `#version 300 es
precision highp float;in vec2 U;in vec4 C;in float F;out vec4 s;
void main(){float r=length(U),a=F<.5?pow(max(1.-r,0.),2.2):F<1.5?smoothstep(1.,.2,r)*.7:step(abs(U.y),.55);a*=C.a;s=vec4(C.rgb*a,F<.5?0.:a);}`;

export type Humeur = "" | "parle" | "tremble" | "choque" | "fete" | "boude";
const VISAGE: Record<Humeur, NomExpression> = { "": "neutre", parle: "neutre", tremble: "peur", choque: "choque", fete: "victoire", boude: "boude" };
/** Ce que la caméra regarde (x, y, z), d'où, et la part de l'écran prise par la page (haut, bas, gauche). */
export type Camera = { x: number; y: number; z: number; lacet: number; pente: number; dist: number; haut?: number; bas?: number; gauche?: number; vite?: number };
type Cadre = Required<Omit<Camera, "vite">>;
export type Marges = { haut?: number; bas?: number; gauche?: number };

type Place = { x: number; z: number; lacet: number };
/** Le masque en l'air ou par terre : d'où il est parti (`m`), son centre, et le chemin depuis. */
type Chute = { m: Mat; axe: Vec; lacet: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; vr: number; repos: boolean };
type Personne = Place & {
  id: IdBal;
  k: number;
  but: Place;
  pas: number;
  allure: number;
  /** « pose » : sur le visage ; une chute ; ou plus de masque du tout. */
  masque: "pose" | Chute | null;
  humeur: Humeur;
  depuis: number;
  roulis: number;
  tangage: number;
  ecrase: number;
  regard: number;
  regardVers: number;
  pose: PosePerspective | null;
  matMasque: Mat | null;
};
type Grain = { x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; rot: number; vr: number; forme: number; age: number; vie: number; taille: number; c: Vec };
type Maille = { vao: WebGLVertexArrayObject; tampons: WebGLBuffer[]; nb: number };
/** À distance : la couleur de chaque joueur ; null pour l'ordinateur. */
export type Marques = ReadonlyMap<IdBal, string | null>;

/** Le cercle au sol, à teindre. */
function rond(): Forme {
  const F = atelier();
  F.tourner(ID, [[0.55, 0.02], [0.7, 0.02]], [1, 1, 1], 40, 2);
  return F.fin();
}

const CONFETTIS = ["#f0bf4a", "#d23e72", "#f3e6cd", "#2fa184", "#ee7ba0"].map(hex);
const POUSSIERE = [1, 0.85, 0.45];
const entre = (a: number, b: number) => a + Math.random() * (b - a);
/** L'ouverture de la caméra. */
const FOCALE = 1 / Math.tan(0.26);
const MAX_GRAINS = 460;
const PAR_GRAIN = 10;

export function creerScene(toile: HTMLCanvasElement) {
  const contexte = toile.getContext("webgl2", { alpha: false, antialias: true, stencil: true, powerPreference: "high-performance" });
  if (!contexte || typeof DecompressionStream === "undefined") return null;
  const gl = contexte;
  const figs = creerFigurines(gl, { x: 0.1, z: -0.24, teinte: [0.52, 0.6, 0.58] });
  const forme = programme(gl, SOMMET_FORME, PIXEL_FORME);
  const sol = programme(gl, SOMMET_SOL, PIXEL_SOL);
  const grain = programme(gl, SOMMET_GRAIN, PIXEL_GRAIN);
  if (!figs || !forme || !sol || !grain) return null;

  const tampon = (d: AllowSharedBufferSource, cible: number = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer();
    gl.bindBuffer(cible, b);
    gl.bufferData(cible, d, gl.STATIC_DRAW);
    return b;
  };
  const champ = (i: number, nb: number, pas: number, debut: number) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, nb, gl.FLOAT, false, pas * 4, debut * 4);
  };
  const maille = (f: Forme): Maille => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const points = tampon(f.v);
    champ(0, 3, PAR_POINT, 0);
    champ(1, 3, PAR_POINT, 3);
    champ(2, 3, PAR_POINT, 6);
    champ(3, 1, PAR_POINT, 9);
    const triangles = tampon(f.idx, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
    return { vao, tampons: [points, triangles], nb: f.idx.length };
  };
  const laSalle = maille(salle());
  const leLustre = maille(lustre());
  const leRond = maille(rond());
  const leSol = gl.createVertexArray();
  gl.bindVertexArray(leSol);
  tampon(new Float32Array([-16, -12, 16, -12, -16, 14, 16, 14]));
  champ(0, 2, 2, 0);
  const lesGrains = gl.createVertexArray();
  gl.bindVertexArray(lesGrains);
  tampon(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  champ(0, 2, 2, 0);
  const donnees = new Float32Array(MAX_GRAINS * PAR_GRAIN);
  const tamponGrains = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tamponGrains);
  gl.bufferData(gl.ARRAY_BUFFER, donnees.byteLength, gl.DYNAMIC_DRAW);
  champ(1, 4, PAR_GRAIN, 0);
  champ(2, 4, PAR_GRAIN, 4);
  champ(3, 2, PAR_GRAIN, 8);
  for (const i of [1, 2, 3]) gl.vertexAttribDivisor(i, 1);
  gl.bindVertexArray(null);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dessinParquet());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const net = gl.getExtension("EXT_texture_filter_anisotropic");
  if (net) gl.texParameteri(gl.TEXTURE_2D, net.TEXTURE_MAX_ANISOTROPY_EXT, 8);

  const S = {
    t: 0,
    l: 1,
    h: 1,
    dpr: 1,
    /** Points dessinés par point d'écran, au plus. */
    finesse: 2,
    reflet: true,
    calme: matchMedia("(prefers-reduced-motion: reduce)").matches,
    nuit: 0,
    nuitVers: 0,
    projo: { x: 0, z: 0, r: 1.3, k: 0 },
    projoVers: { x: 0, z: 0, r: 1.3, k: 0, vite: 7 },
  };
  const modeles = new Map<IdBal, Modele>();
  const moules = new Map<IdBal, Moule>();
  /** Les masques cousus, et de quelle couleur. */
  const masques = new Map<IdBal, Maille & { couleur: string | null | undefined }>();
  let marques: Marques | null = null;
  let gens = new Map<IdBal, Personne>();
  let grains: Grain[] = [];
  let cam: Cadre | null = null;
  let vp: Mat = ID;
  let oeil: number[] = [0, 2, 10];
  let droite: number[] = [1, 0, 0];
  let haut: number[] = [0, 1, 0];

  // --- Les gens : chacun a une place, une humeur, un masque ---

  /** Qui est là ; ceux qui y étaient déjà gardent leur place. */
  function installer(ids: readonly IdBal[], neuf = true) {
    const avant = gens;
    gens = new Map(
      ids.map((id, i) => [
        id,
        (!neuf && avant.get(id)) || {
          ...{ id, k: i * 1.7, x: 0, z: 0, lacet: 0, but: { x: 0, z: 0, lacet: 0 }, pas: 0, allure: 0, masque: "pose", humeur: "", depuis: 0 },
          ...{ roulis: 0, tangage: 0, ecrase: 0, regard: 0, regardVers: 0, pose: null, matMasque: null },
        },
      ]),
    );
    if (neuf) grains = [];
    for (const id of ids) coudre(id);
  }
  /** Envoie quelqu'un à sa place, à pied, ou d'un coup (`net`). */
  function placer(id: IdBal, x: number, z: number, lacet = 0, d_un_coup = false) {
    const g = gens.get(id);
    if (!g) return;
    g.but = { x, z, lacet };
    if (d_un_coup) Object.assign(g, g.but);
  }
  /** Il entre par le côté et rejoint sa place. */
  function arriver(id: IdBal) {
    const g = gens.get(id);
    if (g) Object.assign(g, { x: g.but.x + (g.but.x < 0 ? -3.5 : 3.5), z: g.but.z });
  }
  /** Tout le monde à sa place, tout de suite : pour une image fixe. */
  const arranger = () => {
    for (const g of gens.values()) Object.assign(g, g.but);
    S.nuit = S.nuitVers;
    Object.assign(S.projo, { x: S.projoVers.x, z: S.projoVers.z, r: S.projoVers.r, k: S.projoVers.k });
  };
  /** En fer à cheval, face à la caméra. */
  function cercle(ids: readonly IdBal[], d_un_coup: boolean, { rx = 3.1, rz = 2.1, z = -0.55, ouvre = 1.75 } = {}) {
    ids.forEach((id, i) => {
      const a = ids.length < 2 ? 0 : (i / (ids.length - 1) - 0.5) * 2 * ouvre;
      placer(id, Math.sin(a) * rx, z - Math.cos(a) * rz, -Math.sin(a) * 0.75, d_un_coup);
    });
  }
  function humeur(id: IdBal, h: Humeur) {
    const g = gens.get(id);
    if (!g) return;
    g.humeur = h;
    g.depuis = 0;
  }
  /** Tourne la tête vers quelqu'un (null : devant soi). */
  function regarder(id: IdBal, vers: IdBal | null) {
    const a = gens.get(id);
    const b = vers && gens.get(vers);
    if (a) a.regardVers = b ? Math.max(-0.7, Math.min(0.7, Math.atan2(b.x - a.x, b.z - a.z + 2.2) - a.lacet)) : 0;
  }

  /** Coud le masque à la bonne couleur, seulement si elle a changé. */
  function coudre(id: IdBal) {
    const moule = moules.get(id);
    const avant = masques.get(id);
    // Un absent du salon garde ses couleurs : son masque ne se voit pas.
    const couleur = marques?.get(id);
    if (!moule || (avant && avant.couleur === couleur)) return;
    masques.set(id, { ...maille(coudreMasque(id, moule, couleur)), couleur });
    if (!avant) return;
    gl.deleteVertexArray(avant.vao);
    for (const b of avant.tampons) gl.deleteBuffer(b);
  }
  /** Masques et cercles à la couleur des joueurs (null : chacun son masque à lui, sans cercle). */
  function marquer(m: Marques | null) {
    marques = m;
    for (const id of gens.keys()) coudre(id);
  }

  const poser = (g: Pick<Grain, "x" | "y" | "z"> & Partial<Grain>) => {
    if (grains.length < 260) grains.push({ vx: 0, vy: 0, vz: 0, g: 0, rot: entre(0, 6), vr: 0, forme: 0, age: 0, vie: 1, taille: 0.05, c: POUSSIERE, ...g });
  };
  /** Le masque se détache et tombe, dans un nuage d'or. */
  function tomber(id: IdBal) {
    const g = gens.get(id);
    if (!g || g.masque !== "pose") return;
    if (!g.pose) return void (g.masque = null);
    const m = matriceTete(g.pose);
    const axe = passer(m, centreMasque(id));
    g.masque = { m, axe, lacet: g.lacet, x: 0, y: 0, z: 0, vx: Math.sin(g.lacet) * 0.9, vy: 1.6, vz: Math.cos(g.lacet) * 0.9 + 0.3, rx: 0, vr: 3.2, repos: false };
    for (let i = 0; i < 26; i++) {
      const a = entre(0, 6.28);
      poser({ x: g.x + Math.sin(g.lacet) * 0.5, y: axe[1], z: g.z + 0.5, vx: Math.cos(a) * entre(0.4, 1.6), vy: entre(0.4, 2.4), vz: Math.sin(a) * entre(0.4, 1.6), g: 3.4, taille: entre(0.03, 0.08), vie: entre(0.6, 1.3) });
    }
  }
  /** Le masque resté par terre disparaît dans une poussière d'or. */
  function ramasser(id: IdBal) {
    const g = gens.get(id);
    if (!g?.masque || g.masque === "pose") return;
    const { axe, x, z } = g.masque;
    g.masque = null;
    for (let i = 0; i < 14; i++) poser({ x: axe[0] + x + entre(-0.4, 0.4), y: 0.15, z: axe[2] + z + entre(-0.2, 0.2), vy: entre(0.3, 1), g: 0.6, taille: entre(0.03, 0.07), vie: entre(0.5, 1) });
  }
  const masquer = (id: IdBal, oui: boolean) => {
    const g = gens.get(id);
    if (g) g.masque = oui ? "pose" : null;
  };
  function confettis(n: number) {
    for (let i = 0; i < n; i++)
      poser({ x: entre(-4, 4), y: entre(4.5, 7), z: entre(-3.5, 2.5), vx: entre(-0.4, 0.4), vz: entre(-0.3, 0.3), vy: entre(-1.4, -0.7), g: 0.25, taille: entre(0.05, 0.1), c: CONFETTIS[i % CONFETTIS.length], forme: 2, vr: entre(-5, 5), vie: entre(3, 6) });
  }

  // --- La caméra ---

  function camera(c: Camera, dt: number) {
    const but: Cadre = { x: c.x, y: c.y, z: c.z, lacet: c.lacet, pente: c.pente, dist: c.dist, haut: c.haut ?? 0, bas: c.bas ?? 0, gauche: c.gauche ?? 0 };
    // Image fixe (dt 0, téléphone lent ou sans carte graphique) : la caméra y est tout de suite, sinon elle resterait sur l'écran d'avant.
    const k = !cam || S.calme || !dt ? 1 : 1 - Math.exp(-(c.vite ?? 3) * dt);
    const o = (cam ??= { ...but });
    for (const q of Object.keys(but) as (keyof Cadre)[]) o[q] += (but[q] - o[q]) * k;
    const pres = 0.5;
    const loin = 60;
    const cp = Math.cos(o.pente);
    const av = [Math.sin(o.lacet) * cp, Math.sin(o.pente), Math.cos(o.lacet) * cp];
    droite = [Math.cos(o.lacet), 0, -Math.sin(o.lacet)];
    haut = vec(av, droite);
    oeil = [o.x + av[0] * o.dist, o.y + av[1] * o.dist, o.z + av[2] * o.dist];
    const d = (p: Vec) => -(p[0] * oeil[0] + p[1] * oeil[1] + p[2] * oeil[2]);
    vp = mul(
      new Float32Array([(FOCALE * S.h) / S.l, 0, 0, 0, 0, FOCALE, 0, 0, -o.gauche, o.haut - o.bas, (pres + loin) / (pres - loin), -1, 0, 0, (2 * pres * loin) / (pres - loin), 0]),
      new Float32Array([droite[0], haut[0], av[0], 0, droite[1], haut[1], av[1], 0, droite[2], haut[2], av[2], 0, d(droite), d(haut), d(av), 1]),
    );
  }
  /** De combien reculer pour voir une largeur et une hauteur, dans la partie libre de l'écran. */
  const distance = (largeur: number, hauteur: number, { haut: h = 0, bas = 0, gauche = 0 }: Marges = {}) =>
    Math.max((largeur * FOCALE * S.h) / S.l / (1 - gauche), (hauteur * FOCALE) / (1 - h - bas)) / 2;
  const projeter = (x: number, y: number, z: number) => {
    const [a, b] = passer(vp, [x, y, z]);
    const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    return { x: ((a / w) * 0.5 + 0.5) * (S.l / S.dpr), y: (0.5 - (b / w) * 0.5) * (S.h / S.dpr) };
  };
  const taille = (id: IdBal) => {
    const m = modeles.get(id);
    return m ? hauteurFigurine(m, PROPORTIONS[id], TAILLES[id]) : 0;
  };
  /** Le point de l'écran au-dessus de sa tête, ou au milieu du corps (`part` de sa hauteur) ; null s'il n'est pas encore là. */
  function surEcran(id: IdBal, part = 1.05) {
    const g = gens.get(id);
    return g && modeles.has(id) ? projeter(g.x, taille(id) * part, g.z) : null;
  }
  /** Qui est sous le doigt ? */
  function toucher(px: number, py: number): IdBal | null {
    let qui: IdBal | null = null;
    let min = 60;
    for (const id of gens.keys()) {
      const p = surEcran(id, 0.6);
      const d = p ? Math.hypot(p.x - px, (p.y - py) * 0.7) : 1e9;
      if (d < min) {
        min = d;
        qui = id;
      }
    }
    return qui;
  }

  // --- Comment chacun se tient ---

  function animer(g: Personne, dt: number) {
    const modele = modeles.get(g.id)!;
    g.depuis += dt;
    const u = g.depuis;
    let tangage = 0;
    let roulis = 0;
    let ecrase = Math.sin(S.t * 2.3 + g.k) * 0.012;
    let jA = 0;
    let y = 0;
    let lacet = g.but.lacet;
    const dx = g.but.x - g.x;
    const dz = g.but.z - g.z;
    const d = Math.hypot(dx, dz);
    const pas = Math.min(d, Math.min(3.1, d * 5 + 0.15) * dt);
    if (d > 1e-4) {
      g.x += (dx / d) * pas;
      g.z += (dz / d) * pas;
    }
    g.allure += ((dt > 0 ? pas / dt : 0) - g.allure) * Math.min(1, dt * 12);
    g.pas += pas;
    if (g.allure > 0.35) {
      const m = g.pas * 4.8;
      jA = Math.sin(m) * Math.min(0.7, g.allure * 0.3);
      roulis = Math.sin(m) * 0.09;
      y = Math.abs(Math.cos(m)) * 0.07;
      tangage = 0.08;
      if (d > 0.5) lacet = Math.atan2(dx, dz);
    } else if (g.humeur === "parle") {
      ecrase = Math.sin(u * 13) * 0.045 * Math.exp(-u * 1.1) + 0.01;
      y = u < 0.45 ? Math.sin((u / 0.45) * Math.PI) * 0.2 : 0;
      tangage = Math.sin(u * 6) * 0.05 * Math.exp(-u * 0.7);
      roulis = Math.sin(u * 4.4) * 0.05;
    } else if (g.humeur === "tremble") {
      roulis = Math.sin(S.t * 38) * 0.03;
      ecrase = -0.05;
    } else if (g.humeur === "choque") {
      tangage = -0.28 * Math.exp(-u * 1.4) * Math.cos(u * 5);
      ecrase = 0.07 * Math.exp(-u * 2) * Math.sin(u * 16);
    } else if (g.humeur === "fete") {
      const s = S.t * 4.4 + g.k;
      y = Math.abs(Math.sin(s)) * 0.3;
      ecrase = Math.abs(Math.sin(s)) < 0.25 ? -0.09 : 0.03;
      jA = Math.sin(s) * 0.45;
      roulis = Math.sin(s * 0.5) * 0.08;
    } else if (g.humeur === "boude") {
      tangage = 0.16;
      ecrase = -0.04;
    } else roulis = Math.sin(S.t * 1.25 + g.k) * 0.03;
    if (S.calme) {
      y = roulis = 0;
      if (!g.allure) tangage = 0;
    }
    const k = Math.min(1, dt * 14);
    g.tangage += (tangage - g.tangage) * k;
    g.roulis += (roulis - g.roulis) * k;
    g.ecrase += (ecrase - g.ecrase) * Math.min(1, dt * 18);
    g.regard += (g.regardVers - g.regard) * Math.min(1, dt * 6);
    let tour = (lacet - g.lacet) % (2 * Math.PI);
    if (tour > Math.PI) tour -= 2 * Math.PI;
    if (tour < -Math.PI) tour += 2 * Math.PI;
    g.lacet += tour * Math.min(1, dt * 8);
    // Sa lumière : la salle, plus le projecteur s'il est dessus.
    const s = S.projo.k * Math.max(0, Math.min(1, (1.35 - Math.hypot(g.x - S.projo.x, g.z - S.projo.z) / S.projo.r) / 0.6));
    const l = 1 - 0.8 * S.nuit + s * (0.12 + 0.95 * S.nuit);
    g.pose = {
      ...{ modele, proportions: PROPORTIONS[g.id], x: g.x, y, z: g.z, lacet: g.lacet, tangage: g.tangage, roulis: g.roulis, pivotY: 0, jA, jB: -jA, ecrase: g.ecrase, regard: g.regard },
      ...{ taille: TAILLES[g.id], flash: 0, teinte: [l, l * (1 - 0.02 * S.nuit), l * (0.97 + 0.1 * S.nuit * (1 - s))], sansOmbre: false },
      // Sous le masque, seule la bouche joue : un sourcil levé passerait au travers.
      humeur: { nom: g.masque === "pose" ? "neutre" : VISAGE[g.humeur], t: S.t * 1000, parle: g.humeur === "parle" && u < 1.6 },
    };
    const q = g.masque;
    if (q === "pose") g.matMasque = matriceTete(g.pose);
    else if (q) {
      chuter(q, dt);
      const [ax, ay, az] = q.axe;
      g.matMasque = suite(translation(q.x + ax, q.y + ay, q.z + az), tourY(q.lacet), tourX(q.rx), tourY(-q.lacet), translation(-ax, -ay, -az), q.m);
    } else g.matMasque = null;
  }
  /** Il tombe, rebondit un peu, puis se couche à plat. */
  function chuter(q: Chute, dt: number) {
    if (!q.repos) {
      q.vy -= 9.5 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.rx += q.vr * dt;
      if (q.axe[1] + q.y < 0.17) {
        q.y = 0.17 - q.axe[1];
        if (Math.abs(q.vy) > 1.2) {
          q.vy *= -0.38;
          q.vx *= 0.6;
          q.vz *= 0.6;
          q.vr *= 0.5;
        } else q.repos = true;
      }
      return;
    }
    const penche = 0.42 - Math.PI / 2;
    const plat = penche + Math.round((q.rx - penche) / (2 * Math.PI)) * 2 * Math.PI;
    q.rx += (plat - q.rx) * Math.min(1, dt * 10);
  }

  // --- Le dessin ---

  const lumieres = (pr: { p: WebGLProgram; U: Record<string, WebGLUniformLocation | null> }, v: Mat) => {
    gl.useProgram(pr.p);
    gl.uniformMatrix4fv(pr.U.vp, false, v);
    gl.uniform3fv(pr.U.oeil, oeil);
    gl.uniform1f(pr.U.nuit, S.nuit);
    gl.uniform1f(pr.U.force, S.projo.k);
    gl.uniform3f(pr.U.projo, S.projo.x, S.projo.z, S.projo.r);
  };
  const dessinerMaille = (q: Maille, mod: Mat, teinte: Vec = [1, 1, 1]) => {
    gl.uniformMatrix4fv(forme.U.mod, false, mod);
    gl.uniform3f(forme.U.teinte, teinte[0], teinte[1], teinte[2]);
    gl.bindVertexArray(q.vao);
    gl.drawElements(gl.TRIANGLES, q.nb, gl.UNSIGNED_INT, 0);
  };

  /** Une image. `dt` : le temps écoulé (secondes) ; `vue` est lue une fois la taille de l'écran connue. */
  function rendre(dt: number, vue: () => Camera) {
    S.t += dt;
    S.dpr = Math.min(window.devicePixelRatio || 1, S.finesse);
    S.l = Math.max(1, Math.round(toile.clientWidth * S.dpr));
    S.h = Math.max(1, Math.round(toile.clientHeight * S.dpr));
    if (toile.width !== S.l || toile.height !== S.h) {
      toile.width = S.l;
      toile.height = S.h;
    }
    S.nuit += (S.nuitVers - S.nuit) * Math.min(1, dt * 4);
    for (const q of ["x", "z", "r", "k"] as const) S.projo[q] += (S.projoVers[q] - S.projo[q]) * Math.min(1, dt * (q === "k" ? 6 : S.projoVers.vite));
    camera(vue(), dt);
    const la = [...gens.values()].filter((g) => modeles.has(g.id));
    for (const g of la) animer(g, dt);
    const figurines = la.map((g) => g.pose!);
    const portes = la.filter((g) => g.matMasque && masques.has(g.id));
    const balance = S.calme ? 0 : Math.sin(S.t * 0.7) * 0.025;
    const duLustre = suite(translation(0, 6.75, -0.6), tourZ(balance), tourX(balance * 0.6), tourY(S.calme ? 0 : S.t * 0.04));
    const tout = (v: Mat) => {
      lumieres(forme!, v);
      gl.uniform1f(forme!.U.ombre, 0);
      dessinerMaille(laSalle, ID);
      dessinerMaille(leLustre, duLustre);
      for (const g of portes) dessinerMaille(masques.get(g.id)!, g.matMasque!, g.masque === "pose" ? g.pose!.teinte.map((x) => 0.75 + 0.25 * x) : undefined);
      figs!.dessiner(v, oeil, figurines, false);
    };

    gl.viewport(0, 0, S.l, S.h);
    gl.clearColor(0.03, 0.1, 0.09, 1);
    gl.clearStencil(0);
    gl.disable(gl.BLEND);
    gl.disable(gl.STENCIL_TEST);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    // Le reflet dans le parquet : la même scène, à l'envers sous le sol.
    if (S.reflet) {
      gl.frontFace(gl.CW);
      tout(mul(vp, MIROIR));
      gl.frontFace(gl.CCW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    lumieres(sol!, vp);
    gl.uniform1i(sol!.U.dessin, 0);
    gl.uniform1f(sol!.U.reflet, S.reflet ? 1 : 0);
    gl.bindVertexArray(leSol);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // Les ombres portées, une seule épaisseur même quand elles se croisent.
    gl.enable(gl.STENCIL_TEST);
    gl.stencilFunc(gl.EQUAL, 0, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.depthMask(false);
    figs!.dessiner(vp, oeil, figurines, true);
    lumieres(forme!, vp);
    gl.uniform1f(forme!.U.ombre, 1);
    for (const g of portes) dessinerMaille(masques.get(g.id)!, g.matMasque!);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    lumieres(forme!, vp);
    gl.uniform1f(forme!.U.ombre, 0);
    for (const g of la) {
      const c = marques?.get(g.id);
      if (c) dessinerMaille(leRond, translation(g.x, 0, g.z), hex(c));
    }
    tout(vp);
    lueurs(duLustre, dt);
  }

  /** Les lueurs des bougies, la poussière d'or, les confettis. */
  function lueurs(duLustre: Mat, dt: number) {
    let n = 0;
    const mettre = (x: number, y: number, z: number, t: number, c: Vec, a: number, rot = 0, f = 0) => {
      if (n < MAX_GRAINS) donnees.set([x, y, z, t, c[0], c[1], c[2], a, rot, f], n++ * PAR_GRAIN);
    };
    const eclat = 0.4 * (1 - 0.72 * S.nuit);
    const vacille = (i: number, de: number) => (S.calme ? 0 : Math.sin(S.t * 8.5 + i * 1.7) * de);
    BOUGIES.forEach((b, i) => {
      const [x, y, z] = passer(duLustre, b);
      mettre(x, y, z, 0.42 + vacille(i, 0.03), [1, 0.66, 0.28], eclat);
    });
    FLAMMES.forEach(([x, y, z, t], i) => mettre(x, y, z, t * (1 + vacille(i, 0.06)), [1, 0.62, 0.26], eclat));
    grains = grains.filter((g) => (g.age += dt) <= g.vie);
    for (const g of grains) {
      g.vy -= g.g * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      g.rot += g.vr * dt;
      if (g.y < 0.03) {
        g.y = 0.03;
        g.vx = g.vz = g.vr = 0;
      }
      mettre(g.x, g.y, g.z, g.taille, g.c, Math.min(1, (g.vie - g.age) / 0.5), g.rot, g.forme);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(grain!.p);
    gl.uniformMatrix4fv(grain!.U.vp, false, vp);
    gl.uniform3fv(grain!.U.dr, droite);
    gl.uniform3fv(grain!.U.ha, haut);
    gl.bindVertexArray(lesGrains);
    gl.bindBuffer(gl.ARRAY_BUFFER, tamponGrains);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, donnees, 0, n * PAR_GRAIN);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  /** Charge une figurine (la première adresse qui répond) et moule son masque. */
  async function charger(id: IdBal, adresses: readonly string[], signal?: AbortSignal) {
    for (const [i, a] of adresses.entries())
      try {
        const m = await figs!.charger(a, signal, (r, modele) => void moules.set(id, mouler(id, modele, r)), preparerVisage(id, S.calme));
        coudre(id);
        modeles.set(id, m);
        return;
      } catch (e) {
        if (signal?.aborted || i === adresses.length - 1) throw e;
      }
  }

  return {
    ...{ S, charger, installer, placer, arriver, arranger, cercle, humeur, regarder, tomber, ramasser, masquer, marquer, confettis, distance, surEcran, toucher, rendre },
    /** Où il se tient, pour la caméra et le projecteur. */
    place: (id: IdBal): Readonly<Place> | null => gens.get(id) ?? null,
    /** La place où il va. */
    but: (id: IdBal): Readonly<Place> | null => gens.get(id)?.but ?? null,
    presente: (id: IdBal) => modeles.has(id),
    nuit: (v: number) => void (S.nuitVers = v),
    projo: (p: Partial<typeof S.projoVers>) => void Object.assign(S.projoVers, { vite: 7, ...p }),
    /** Le projecteur part d'ici, sans glisser depuis sa dernière place. */
    projoDepuis: (x: number, z: number) => void Object.assign(S.projo, { x, z }),
    perdue: () => gl.isContextLost(),
    detruire: () => rendreToile(gl),
    logiciel: logiciel(gl),
  };
}
export type SceneBal = NonNullable<ReturnType<typeof creerScene>>;
