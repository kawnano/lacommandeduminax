/**
 * Une rue de ville en vraie 3D (WebGL 2), à poser derrière un jeu dessiné en 2D : le ciel, le sol au-delà des trottoirs
 * et les immeubles en jouet de ./immeubles.ts, avec la lumière des figurines, de jour comme de nuit.
 * La caméra est celle d'un jeu en perspective simple : un point (x, y, z) du monde, z compté depuis le joueur, tombe à
 * l'écran en X = W / 2 + x F / D, Y = HZ + (camH - y) F / D, avec D = z + camD. Le jeu dessine par-dessus, en 2D,
 * tout ce qui est plus près que la ligne des façades (route, trottoirs, obstacles, personnages).
 */
import { ENSEIGNES, hasard, immeuble } from "./immeubles";
import { Maillage, PAR_SOMMET, type Couleur } from "./maillage";

export type Camera = { W: number; H: number; dpr: number; F: number; HZ: number; camH: number; camD: number };
export type Ambiance = { nuit: boolean; fond: Couleur; ciel: Couleur; sol: Couleur; decalage?: readonly [number, number] };
/** Un immeuble posé : son côté (-1 à gauche, 1 à droite), son début le long de la rue (z du monde), sa variante. */
export type Pose = { cote: number; z0: number; v: number };
export type Rue3D = {
  /** La largeur de chaque variante déjà prête (la liste s'allonge pendant les premières secondes). */
  largeurs: readonly number[];
  dessiner: (cam: Camera, dist: number, poses: readonly Pose[], a: Ambiance) => void;
  perdue: () => boolean;
  detruire: () => void;
};

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec3 x;layout(location=4)in vec2 t;
uniform float cote,zc,facade,dist,F,HZ,W,H,camH,camD;uniform vec2 dec;
out vec3 N,C,X,V;out vec2 T;out float Z;
void main(){
 vec3 w=vec3(cote*(facade+p.z),p.y,zc-cote*p.x-dist);
 N=vec3(cote*n.z,n.y,-cote*n.x);C=c;X=x;T=t;Z=w.z;
 V=normalize(vec3(0.,camH,-camD)-w);
 float D=w.z+camD;const float a=.3,b=400.;
 gl_Position=vec4((w.x*F+dec.x*D)/(W*.5),((H*.5-HZ-dec.y)*D+(w.y-camH)*F)/(H*.5),D*(b+a)/(b-a)-2.*b*a/(b-a),D);
}`;
const PIXEL = `#version 300 es
precision highp float;
in vec3 N,C,X,V;in vec2 T;in float Z;
uniform sampler2D ens;uniform float nuit;uniform vec3 fond,mul;
out vec4 o;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
 vec3 n=normalize(N),v=normalize(V);
 vec3 b=lin(C*mul);
 float lettres=0.;
 if(X.z>.5){vec4 e=texture(ens,T);b=mix(b,lin(e.rgb),e.a);lettres=e.a;}
 float g=X.x;
 vec3 L=normalize(vec3(.28,.82,-.5));
 float d=max(dot(n,L),0.),hemi=.5+.5*n.y;
 vec3 amb=mix(vec3(.46,.43,.4),vec3(.66,.72,.8),hemi);
 vec3 sol=vec3(1.,.95,.86);
 if(nuit>.5){amb=mix(vec3(.03,.035,.06),vec3(.07,.09,.16),hemi);sol=vec3(.1,.13,.22);}
 vec3 col=b*(amb+sol*d*.8);
 vec3 h=normalize(L+v);
 col+=sol*pow(max(dot(n,h),0.),20.+70.*g)*g*.45;
 col+=amb*pow(1.-max(dot(n,v),0.),3.)*.18*g;
 if(nuit>.5)col=mix(col,lin(vec3(1.,.8,.48))*1.4,max(X.y,lettres*.85));
 col=col/(1.+col*.12);
 float f=clamp((Z-22.)/46.,0.,1.);
 col=mix(col,lin(fond),f);
 o=vec4(pow(col,vec3(1./2.2)),1.);
}`;
const CIEL_S = `#version 300 es
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*4.-1.;gl_Position=vec4(q,0.,1.);}`;
const CIEL_P = `#version 300 es
precision highp float;uniform vec3 ciel,fond;uniform float hz,hp;out vec4 o;
void main(){float y=hp-gl_FragCoord.y;float t=clamp(y/max(hz,1.),0.,1.);o=vec4(mix(ciel,fond,t*t*(3.-2.*t)),1.);}`;

function programme(gl: WebGL2RenderingContext, s: string, p: string) {
  const prog = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, s],
    [gl.FRAGMENT_SHADER, p],
  ] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

/** La texture des enseignes : un nom par ligne, centré, assez large pour un bandeau très allongé. */
const LIGNE = 56,
  RAPPORT = 1024 / LIGNE;
function enseignes(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const x = c.getContext("2d")!;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#f7f1e3";
  ENSEIGNES.forEach((e, i) => {
    let fs = LIGNE * 0.62;
    x.font = `400 ${fs}px Bungee,Geologica,sans-serif`;
    const w = x.measureText(e).width;
    if (w > 400) fs *= 400 / w;
    x.font = `400 ${fs}px Bungee,Geologica,sans-serif`;
    x.fillText(e, 512, i * LIGNE + LIGNE / 2 + fs * 0.06);
  });
  return c;
}

/** Le rendu passe par le processeur (pas de carte graphique) : la 3D serait trop lente, on garde la rue en 2D. */
function logiciel(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const nom = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  return /swiftshader|llvmpipe|software|softpipe/i.test(nom);
}

/**
 * `forcer` : dessiner même sans carte graphique (captures, tests de la 3D). Les variantes se construisent quelques-unes
 * par image, pour ne jamais bloquer la page : les premières sont prêtes tout de suite.
 */
export function creerRue3D(toile: HTMLCanvasElement, o: { facade: number; graine?: number; variantes?: number; forcer?: boolean }): Rue3D | null {
  const gl = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl || (!o.forcer && logiciel(gl))) return null;
  const prog = programme(gl, SOMMET, PIXEL),
    ciel = programme(gl, CIEL_S, CIEL_P);
  if (!prog || !ciel) return null;
  const U = (nom: string) => gl.getUniformLocation(prog, nom);
  const u = Object.fromEntries(["cote", "zc", "facade", "dist", "F", "HZ", "W", "H", "camH", "camD", "dec", "ens", "nuit", "fond", "mul"].map((k) => [k, U(k)])) as Record<string, WebGLUniformLocation | null>;
  const uc = Object.fromEntries(["ciel", "fond", "hz", "hp"].map((k) => [k, gl.getUniformLocation(ciel, k)])) as Record<string, WebGLUniformLocation | null>;

  function envoyer(m: Maillage) {
    const vao = gl!.createVertexArray();
    gl!.bindVertexArray(vao);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(m.s), gl!.STATIC_DRAW);
    const pas = PAR_SOMMET * 4;
    for (const [i, nb, debut] of [
      [0, 3, 0],
      [1, 3, 3],
      [2, 3, 6],
      [3, 3, 9],
      [4, 2, 12],
    ] as const) {
      gl!.enableVertexAttribArray(i);
      gl!.vertexAttribPointer(i, nb, gl!.FLOAT, false, pas, debut * 4);
    }
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl!.STATIC_DRAW);
    gl!.bindVertexArray(null);
    return { vao, nb: m.i.length };
  }

  // Chaque variante en deux versions : arrondie pour les immeubles proches, simple pour ceux du fond.
  const h = hasard(o.graine ?? 11);
  const variantes: { pres: { vao: WebGLVertexArrayObject; nb: number }; loin: { vao: WebGLVertexArrayObject; nb: number } }[] = [];
  const largeurs: number[] = [];
  const zone = (i: number, rapport: number) => {
    const du = Math.min(1, rapport / RAPPORT) / 2;
    return [0.5 - du, (i * LIGNE) / 1024, 0.5 + du, ((i + 1) * LIGNE) / 1024] as const;
  };
  const total = o.variantes ?? 28;
  function construire(budget: number, auMoins = 0) {
    const t0 = performance.now();
    while (variantes.length < total && (variantes.length < auMoins || performance.now() - t0 < budget)) {
      const graine = Math.floor(h() * 4294967296);
      const pres = immeuble(hasard(graine), zone),
        loin = immeuble(hasard(graine), zone, true);
      variantes.push({ pres: envoyer(pres.maillage), loin: envoyer(loin.maillage) });
      largeurs.push(pres.largeur);
    }
  }
  construire(0, 10); // assez de variété pour la première rue
  const solM = new Maillage();
  solM.boite([0, -0.05, 15], [300, 0.05, 15], [1, 1, 1], 0);
  const sol = envoyer(solM);

  const tex = gl.createTexture();
  const chargerEnseignes = () => {
    if (gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, enseignes());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  chargerEnseignes();
  void document.fonts?.load("400 16px Bungee").then(chargerEnseignes, () => {});

  function dessiner(cam: Camera, dist: number, poses: readonly Pose[], a: Ambiance) {
    const g = gl!;
    const l = Math.round(cam.W * cam.dpr),
      hh = Math.round(cam.H * cam.dpr);
    if (toile.width !== l || toile.height !== hh) {
      toile.width = l;
      toile.height = hh;
    }
    g.viewport(0, 0, l, hh);
    // le ciel, du haut de l'écran jusqu'à l'horizon
    g.disable(g.DEPTH_TEST);
    g.useProgram(ciel);
    g.uniform3fv(uc.ciel, a.ciel);
    g.uniform3fv(uc.fond, a.fond);
    g.uniform1f(uc.hz, (cam.HZ + (a.decalage?.[1] ?? 0)) * cam.dpr);
    g.uniform1f(uc.hp, hh);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.clear(g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST);
    g.useProgram(prog);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.uniform1i(u.ens, 0);
    g.uniform1f(u.facade, o.facade);
    g.uniform1f(u.dist, dist);
    g.uniform1f(u.F, cam.F);
    g.uniform1f(u.HZ, cam.HZ);
    g.uniform1f(u.W, cam.W);
    g.uniform1f(u.H, cam.H);
    g.uniform1f(u.camH, cam.camH);
    g.uniform1f(u.camD, cam.camD);
    g.uniform2f(u.dec, a.decalage?.[0] ?? 0, a.decalage?.[1] ?? 0);
    g.uniform1f(u.nuit, a.nuit ? 1 : 0);
    g.uniform3fv(u.fond, a.fond);
    // le sol, de chaque côté, au-delà des façades : blanc, teinté par `mul`
    for (const cote of [-1, 1]) {
      g.uniform1f(u.cote, cote);
      g.uniform1f(u.zc, dist);
      g.uniform3fv(u.mul, a.sol);
      g.bindVertexArray(sol.vao);
      g.drawElements(g.TRIANGLES, sol.nb, g.UNSIGNED_INT, 0);
    }
    g.uniform3f(u.mul, 1, 1, 1);
    for (const p of poses) {
      const v = variantes[p.v % variantes.length];
      const m = p.z0 - dist > 26 ? v.loin : v.pres;
      g.uniform1f(u.cote, p.cote);
      g.uniform1f(u.zc, p.z0 + largeurs[p.v % variantes.length] / 2);
      g.bindVertexArray(m.vao);
      g.drawElements(g.TRIANGLES, m.nb, g.UNSIGNED_INT, 0);
    }
    g.bindVertexArray(null);
    construire(4);
  }

  return {
    largeurs,
    dessiner,
    perdue: () => gl.isContextLost(),
    detruire: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
