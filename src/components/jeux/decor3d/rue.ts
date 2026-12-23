/**
 * Une rue de ville en vraie 3D (WebGL 2) : le ciel, la chaussée et ses trottoirs, les immeubles en jouet de ./immeubles.ts
 * et les objets de ./objets.ts (obstacles, billets, lampadaires, arbres), avec la lumière des figurines, de jour comme de nuit.
 * La caméra est celle d'un jeu en perspective simple : un point (x, y, z) du monde, z compté depuis le joueur, tombe à
 * l'écran en X = W / 2 + x F / D, Y = HZ + (camH - y) F / D, avec D = z + camD. Les figurines articulées
 * (../figurines-articulees.ts) se dessinent ensuite dans la même toile, avec la même caméra.
 * Tout ce qui est au loin se fond dans la brume avant d'apparaître : la rue se prolonge sans qu'on la voie se construire.
 */
import { logiciel } from "../carte-graphique";
import { hasard, immeuble } from "./immeubles";
import { dessinerLettres, zone, zoneMot } from "./lettres";
import { Maillage, PAR_SOMMET, type Couleur } from "./maillage";
import { rendreToile } from "../toile-rendue";
import { LONGUEUR_ROUTE, modeles, type Modeles } from "./objets";
import type { Commande, Livraison } from "./atelier";

export type Camera = { W: number; H: number; dpr: number; F: number; HZ: number; camH: number; camD: number };
export type Ambiance = { nuit: boolean; fond: Couleur; ciel: Couleur; sol: Couleur; decalage?: readonly [number, number] };
/** Un immeuble posé : son côté (-1 à gauche, 1 à droite), son début le long de la rue (z du monde), sa variante. */
export type Pose = { cote: number; z0: number; v: number };
export type Modele = { vao: WebGLVertexArrayObject; nb: number };
/** Un objet posé : où (z compté depuis le joueur), tourné de `a` autour de la verticale, agrandi de `e`. */
export type Objet3D = { m: Modele; x: number; y: number; z: number; a?: number; e?: number };
/** Une ombre douce au sol, sous un objet ou une figurine. */
export type Ombre = { x: number; z: number; r: number; a: number; y?: number };
export type Scene = { immeubles: readonly Pose[]; objets: readonly Objet3D[]; ombres: readonly Ombre[]; lampes: readonly (readonly [number, number, number])[]; /** Sans la chaussée ni le sol (un jeu qui dessine son propre lieu, sous terre par exemple). */ sansRue?: boolean };
type ModelesPrets = { [K in keyof Modeles]: Modeles[K] extends Maillage[] ? Modele[] : Modele };
export type Rue3D = {
  gl: WebGL2RenderingContext;
  /** La largeur de chaque variante d'immeuble déjà prête (la liste s'allonge pendant les premières secondes). */
  largeurs: readonly number[];
  modeles: ModelesPrets;
  dessiner: (cam: Camera, dist: number, scene: Scene, a: Ambiance) => void;
  /** Pose un maillage de plus sur la carte graphique (un objet propre à un jeu), à dessiner comme les autres. */
  poser: (m: Maillage) => Modele;
  perdue: () => boolean;
  /** Rend la carte graphique (on repasse en 2D). */
  detruire: () => void;
};

/** Distance où la brume couvre tout : ce qui naît plus loin apparaît doucement. */
export const BRUME = { debut: 20, fin: 62 };
const NB_LAMPES = 8;

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec3 x;layout(location=4)in vec2 t;
uniform vec3 o;uniform vec2 r;uniform float e,F,HZ,W,H,camH,camD;uniform vec2 dec;
out vec3 N,C,X,V,P;out vec2 T;
void main(){
 vec3 l=p*e;
 vec3 w=o+vec3(r.x*l.x+r.y*l.z,l.y,-r.y*l.x+r.x*l.z);
 N=vec3(r.x*n.x+r.y*n.z,n.y,-r.y*n.x+r.x*n.z);C=c;X=x;T=t;P=w;
 V=normalize(vec3(0.,camH,-camD)-w);
 float D=w.z+camD;const float a=.3,b=400.;
 gl_Position=vec4((w.x*F+dec.x*D)/(W*.5),((H*.5-HZ-dec.y)*D+(w.y-camH)*F)/(H*.5),D*(b+a)/(b-a)-2.*b*a/(b-a),D);
}`;
const PIXEL = `#version 300 es
precision highp float;
in vec3 N,C,X,V,P;in vec2 T;
uniform sampler2D ens;uniform float nuit;uniform vec3 fond,mul;uniform vec4 lampes[${NB_LAMPES}];
out vec4 o;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
 vec3 n=normalize(N),v=normalize(V);
 vec3 b=lin(C*mul);
 float lettres=0.;
 if(X.z>.5){vec4 e=texture(ens,T);vec3 k=X.z<1.5?e.rgb:X.z<2.5?vec3(.11,.15,.2):X.z<3.5?vec3(1.):X.z<4.5?vec3(.78,.16,.1):vec3(.95,.76,.19);b=mix(b,lin(k),e.a);lettres=X.z<1.5?e.a:0.;}
 float g=X.x;
 vec3 L=normalize(vec3(.28,.82,-.5));
 float d=max(dot(n,L),0.),hemi=.5+.5*n.y;
 vec3 amb=mix(vec3(.46,.43,.4),vec3(.66,.72,.8),hemi);
 vec3 sol=vec3(1.,.95,.86);
 if(nuit>.5){amb=mix(vec3(.035,.04,.07),vec3(.08,.1,.18),hemi);sol=vec3(.1,.13,.22);}
 vec3 col=b*(amb+sol*d*.8);
 vec3 h=normalize(L+v);
 col+=sol*pow(max(dot(n,h),0.),20.+70.*g)*g*.45;
 col+=amb*pow(1.-max(dot(n,v),0.),3.)*.18*g;
 if(nuit>.5){
  // la lumière chaude des lampadaires sur la chaussée, les trottoirs et les obstacles
  vec3 chaud=lin(vec3(1.,.8,.5));float s=0.;
  for(int i=0;i<${NB_LAMPES};i++){vec3 q=lampes[i].xyz-P;float dd=dot(q,q);s+=lampes[i].w*max(dot(n,normalize(q)),0.)*2.6/(1.+dd*.55);}
  col+=b*chaud*s;
  // lum de 0 à 1 : s'allume en chaud (fenêtres) ; de 1 à 2 : s'allume dans sa propre couleur (écrans, néons)
  float l=X.y>1.?X.y-1.:X.y;
  col=mix(col,X.y>1.?b*2.4:chaud*1.4,max(l,lettres*.85));
 }
 col=col/(1.+col*.12);
 float f=clamp((P.z-${BRUME.debut.toFixed(1)})/${(BRUME.fin - BRUME.debut).toFixed(1)},0.,1.);
 col=mix(col,lin(fond),f);
 o=vec4(pow(col,vec3(1./2.2)),1.);
}`;
const CIEL_S = `#version 300 es
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*4.-1.;gl_Position=vec4(q,0.,1.);}`;
const CIEL_P = `#version 300 es
precision highp float;uniform vec3 ciel,fond;uniform float hz,hp;out vec4 o;
void main(){float y=hp-gl_FragCoord.y;float t=clamp(y/max(hz,1.),0.,1.);o=vec4(mix(ciel,fond,t*t*(3.-2.*t)),1.);}`;
// Les ombres : un disque doux posé sur le sol, plus sombre au centre.
const OMBRE_S = `#version 300 es
uniform vec4 om;uniform float F,HZ,W,H,camH,camD;uniform vec2 dec;out vec2 q;
void main(){q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;
 vec3 w=vec3(om.x+q.x*om.z,om.w,om.y+q.y*om.z*.8);float D=w.z+camD;const float a=.3,b=400.;
 gl_Position=vec4((w.x*F+dec.x*D)/(W*.5),((H*.5-HZ-dec.y)*D+(w.y-camH)*F)/(H*.5),D*(b+a)/(b-a)-2.*b*a/(b-a)-.002*D,D);}`;
const OMBRE_P = `#version 300 es
precision highp float;in vec2 q;uniform float force;out vec4 o;
void main(){float r=length(q);o=vec4(.04,.07,.1,1)*force*smoothstep(1.,.15,r);}`;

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

/**
 * `forcer` : dessiner même sans carte graphique (captures, tests de la 3D). Les variantes d'immeubles se construisent
 * en arrière-plan (./atelier.ts) ; les premières sont prêtes tout de suite. `voie` : écart entre deux couloirs,
 * `route` : demi-largeur de la chaussée, `facade` : distance des façades à l'axe de la rue.
 */
export function creerRue3D(toile: HTMLCanvasElement, o: { facade: number; voie: number; route: number; graine?: number; variantes?: number; forcer?: boolean }): Rue3D | null {
  const gl = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) return null;
  if (!o.forcer && logiciel(gl)) {
    rendreToile(gl);
    return null;
  }
  const prog = programme(gl, SOMMET, PIXEL),
    ciel = programme(gl, CIEL_S, CIEL_P),
    ombre = programme(gl, OMBRE_S, OMBRE_P);
  if (!prog || !ciel || !ombre) return null;
  const uniformes = (p: WebGLProgram, noms: string[]) => Object.fromEntries(noms.map((k) => [k, gl.getUniformLocation(p, k)])) as Record<string, WebGLUniformLocation | null>;
  const CAM = ["F", "HZ", "W", "H", "camH", "camD", "dec"];
  const u = uniformes(prog, [...CAM, "o", "r", "e", "ens", "nuit", "fond", "mul", "lampes"]);
  const uc = uniformes(ciel, ["ciel", "fond", "hz", "hp"]);
  const uo = uniformes(ombre, [...CAM, "om", "force"]);

  function envoyer(s: ArrayLike<number>, i: ArrayLike<number>): Modele {
    const vao = gl!.createVertexArray();
    gl!.bindVertexArray(vao);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ARRAY_BUFFER, s instanceof Float32Array ? s : new Float32Array(s), gl!.STATIC_DRAW);
    const pas = PAR_SOMMET * 4;
    for (const [k, nb, debut] of [
      [0, 3, 0],
      [1, 3, 3],
      [2, 3, 6],
      [3, 3, 9],
      [4, 2, 12],
    ] as const) {
      gl!.enableVertexAttribArray(k);
      gl!.vertexAttribPointer(k, nb, gl!.FLOAT, false, pas, debut * 4);
    }
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, i instanceof Uint32Array ? i : new Uint32Array(i), gl!.STATIC_DRAW);
    gl!.bindVertexArray(null);
    return { vao, nb: i.length };
  }
  const poser = (m: Maillage) => envoyer(m.s, m.i);

  // Les immeubles : chaque variante en deux versions, arrondie de près, simple au loin (dans la brume, on ne voit pas le passage).
  const total = o.variantes ?? 28;
  const h = hasard(o.graine ?? 11);
  const graines = Array.from({ length: total }, () => Math.floor(h() * 4294967296));
  const variantes: { pres: Modele; loin: Modele }[] = [];
  const largeurs: number[] = [];
  const PREMIERES = 6;
  function construire(n: number) {
    const pres = immeuble(hasard(graines[n]), zone),
      loin = immeuble(hasard(graines[n]), zone, true);
    variantes.push({ pres: poser(pres.maillage), loin: poser(loin.maillage) });
    largeurs.push(pres.largeur);
  }
  for (let n = 0; n < PREMIERES; n++) construire(n);
  const attente: Livraison[] = [];
  let atelier: Worker | null = null;
  try {
    atelier = new Worker(new URL("./atelier.ts", import.meta.url));
    atelier.onmessage = (e: MessageEvent<Livraison>) => {
      attente.push(e.data);
      // Tout est livré : l'atelier ferme, au lieu de garder son fil et sa mémoire toute la partie.
      if (e.data.n === total - 1) {
        atelier?.terminate();
        atelier = null;
      }
    };
    atelier.onerror = () => {
      atelier?.terminate();
      atelier = null;
    };
    atelier.postMessage({ graine: o.graine ?? 11, depart: PREMIERES, total } satisfies Commande);
  } catch {
    atelier = null;
  }
  /** Une variante de plus par image au plus : la carte graphique la reçoit sans à-coup. */
  function recevoir() {
    const l = attente.shift();
    if (l) {
      if (l.n === variantes.length) {
        variantes.push({ pres: envoyer(l.pres[0], l.pres[1]), loin: envoyer(l.loin[0], l.loin[1]) });
        largeurs.push(l.largeur);
      }
      return;
    }
    // sans atelier, une variante de temps en temps, dans la page
    if (!atelier && variantes.length < total && Math.random() < 0.15) construire(variantes.length);
  }

  // Les objets, la route, et le sol au-delà des façades
  const M = modeles(hasard((o.graine ?? 11) + 1), zoneMot, { voie: o.voie, route: o.route, facade: o.facade });
  const pretes = Object.fromEntries(Object.entries(M).map(([k, v]) => [k, Array.isArray(v) ? v.map(poser) : poser(v)])) as ModelesPrets;
  const solM = new Maillage();
  solM.boite([0, 0.07, LONGUEUR_ROUTE / 2], [30, 0.05, LONGUEUR_ROUTE / 2 + 0.01], [1, 1, 1], 0, { g: 0.1 });
  const sol = poser(solM);

  const tex = gl.createTexture();
  const chargerLettres = () => {
    if (gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dessinerLettres());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  chargerLettres();
  void document.fonts?.load("400 16px Bungee").then(chargerLettres, () => {});

  const lampes = new Float32Array(NB_LAMPES * 4);
  function camera(uu: Record<string, WebGLUniformLocation | null>, cam: Camera, a: Ambiance) {
    gl!.uniform1f(uu.F, cam.F);
    gl!.uniform1f(uu.HZ, cam.HZ);
    gl!.uniform1f(uu.W, cam.W);
    gl!.uniform1f(uu.H, cam.H);
    gl!.uniform1f(uu.camH, cam.camH);
    gl!.uniform1f(uu.camD, cam.camD);
    gl!.uniform2f(uu.dec, a.decalage?.[0] ?? 0, a.decalage?.[1] ?? 0);
  }
  function placer(x: number, y: number, z: number, a: number, e: number) {
    gl!.uniform3f(u.o, x, y, z);
    gl!.uniform2f(u.r, Math.cos(a), Math.sin(a));
    gl!.uniform1f(u.e, e);
  }
  function tracer(m: Modele) {
    gl!.bindVertexArray(m.vao);
    gl!.drawElements(gl!.TRIANGLES, m.nb, gl!.UNSIGNED_INT, 0);
  }

  function dessiner(cam: Camera, dist: number, sc: Scene, a: Ambiance) {
    const g = gl!;
    recevoir();
    const l = Math.round(cam.W * cam.dpr),
      hh = Math.round(cam.H * cam.dpr);
    if (toile.width !== l || toile.height !== hh) {
      toile.width = l;
      toile.height = hh;
    }
    g.viewport(0, 0, l, hh);
    // le ciel, du haut de l'écran jusqu'à l'horizon
    g.disable(g.DEPTH_TEST);
    g.disable(g.BLEND);
    g.useProgram(ciel);
    g.uniform3fv(uc.ciel, a.ciel);
    g.uniform3fv(uc.fond, a.fond);
    g.uniform1f(uc.hz, (cam.HZ + (a.decalage?.[1] ?? 0)) * cam.dpr);
    g.uniform1f(uc.hp, hh);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.clear(g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST);
    g.depthMask(true);
    g.useProgram(prog);
    camera(u, cam, a);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.uniform1i(u.ens, 0);
    g.uniform1f(u.nuit, a.nuit ? 1 : 0);
    g.uniform3fv(u.fond, a.fond);
    lampes.fill(0);
    sc.lampes.slice(0, NB_LAMPES).forEach((p, i) => lampes.set([p[0], p[1], p[2], 1], i * 4));
    g.uniform4fv(u.lampes, lampes);
    // la rue, par morceaux qui se répètent, et le sol au-delà des façades
    const reste = dist % LONGUEUR_ROUTE;
    g.uniform3f(u.mul, 1, 1, 1);
    if (!sc.sansRue) for (let z = -reste - LONGUEUR_ROUTE; z < BRUME.fin + 4; z += LONGUEUR_ROUTE) {
      placer(0, 0, z, 0, 1);
      tracer(pretes.route);
    }
    g.uniform3fv(u.mul, a.sol);
    if (!sc.sansRue) for (const cote of [-1, 1])
      for (let z = -reste - LONGUEUR_ROUTE; z < BRUME.fin + 4; z += LONGUEUR_ROUTE) {
        placer(cote * (o.facade + 30), 0, z, 0, 1);
        tracer(sol);
      }
    g.uniform3f(u.mul, 1, 1, 1);
    for (const p of sc.immeubles) {
      const k = p.v % variantes.length;
      const z = p.z0 - dist + largeurs[k] / 2;
      placer(p.cote * o.facade, 0, z, p.cote * (Math.PI / 2), 1);
      tracer(z - largeurs[k] / 2 > 40 ? variantes[k].loin : variantes[k].pres);
    }
    for (const ob of sc.objets) {
      placer(ob.x, ob.y, ob.z, ob.a ?? 0, ob.e ?? 1);
      tracer(ob.m);
    }
    g.bindVertexArray(null);
    // les ombres, par-dessus le sol, sans écrire la profondeur
    if (sc.ombres.length) {
      g.useProgram(ombre);
      camera(uo, cam, a);
      g.enable(g.BLEND);
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      g.depthMask(false);
      for (const s of sc.ombres) {
        g.uniform4f(uo.om, s.x, s.z, s.r, (s.y ?? 0) + 0.006);
        g.uniform1f(uo.force, s.a * (a.nuit ? 0.7 : 1));
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      }
      g.depthMask(true);
      g.disable(g.BLEND);
    }
  }

  return {
    gl,
    largeurs,
    modeles: pretes,
    dessiner,
    poser,
    perdue: () => gl.isContextLost(),
    detruire: () => {
      atelier?.terminate();
      rendreToile(gl);
    },
  };
}
