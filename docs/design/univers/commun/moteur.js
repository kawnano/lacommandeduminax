// Le moteur des deux univers (la mine du Nain, la salle de classe de la Tierlist) : de la vraie 3D en WebGL, sans bibliothèque.
// Repris des Neuf vies (src/components/jeux/ville3d/moteur.ts) avec trois choses en plus :
//  - une caméra décalée : l'œil peut monter ou bouger, le plan des réponses reste exactement en face de l'écran, donc les
//    vrais boutons de la page tombent toujours pile sur les objets 3D ;
//  - des images à plat (la craie sur le tableau, le texte d'une carte) qui reçoivent la lumière et les ombres ;
//  - les figurines avec leurs expressions (docs/design/expressions, PR 124), ou leur tête seule.
"use strict";
(function () {
  const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return r; };
  const norme = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sca = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ortho = (hx, hy, p, l) => new Float32Array([1 / hx, 0, 0, 0, 0, 1 / hy, 0, 0, 0, 0, -2 / (l - p), 0, 0, 0, -(l + p) / (l - p), 1]);
  const regarder = (o, c, h) => { const z = norme([o[0] - c[0], o[1] - c[1], o[2] - c[2]]), x = norme(croix(h, z)), y = croix(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -sca(x, o), -sca(y, o), -sca(z, o), 1]); };
  /** La caméra décalée : le rectangle (x, y, demiL, demiH) du plan z = plan remplit l'écran, d'où que l'œil regarde. */
  const decalee = (c) => {
    const n = 2, f = 90, d = c.oeil[2] - c.plan, k = n / d, g = (c.x - c.demiL - c.oeil[0]) * k, dr = (c.x + c.demiL - c.oeil[0]) * k, b = (c.y - c.demiH - c.oeil[1]) * k, h = (c.y + c.demiH - c.oeil[1]) * k;
    const P = new Float32Array([(2 * n) / (dr - g), 0, 0, 0, 0, (2 * n) / (h - b), 0, 0, (dr + g) / (dr - g), (h + b) / (h - b), -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0]);
    return mul(P, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -c.oeil[0], -c.oeil[1], -c.oeil[2], 1]));
  };
  /** Poser un objet : place, tour (rx, ry, rz : z puis x puis y), taille. */
  const placer = (x, y, z, { rx = 0, ry = 0, rz = 0, e = 1, ex = e, ey = e, ez = e } = {}) => {
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), p = Math.cos(rz), q = Math.sin(rz);
    return new Float32Array([(a * p + b * d * q) * ex, c * q * ex, (-b * p + a * d * q) * ex, 0, (-a * q + b * d * p) * ey, c * p * ey, (b * q + a * d * p) * ey, 0, b * c * ez, -d * ez, a * c * ez, 0, x, y, z, 1]);
  };

  const NB = 8;
  const ACES = "vec3 fin(vec3 c){c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}";
  const LUMIERE = `
uniform mat4 LVP;uniform sampler2DShadow ombre;uniform vec3 oeil,soleil,lumSoleil,ciel,sol,loin;uniform vec2 brume;
uniform vec4 lampes[${NB}];uniform vec3 lampesC[${NB}];
${ACES}
float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.04,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0012;float r=texture(ombre,u);const float d=1.6/2048.;
 r+=texture(ombre,u+vec3(d,d*.4,0))+texture(ombre,u+vec3(-d,-d*.4,0))+texture(ombre,u+vec3(-d*.4,d,0))+texture(ombre,u+vec3(d*.4,-d,0));return r*.2;}
vec3 recu(vec3 W,vec3 n,float ao,float o){vec3 L=lumSoleil*max(dot(n,soleil),0.)*o+mix(sol,ciel,n.y*.5+.5)*ao;
 for(int i=0;i<${NB};i++){vec3 d=lampes[i].xyz-W;float r=length(d),k=max(1.-r/lampes[i].w,0.);L+=lampesC[i]*k*k*(.25+.75*max(dot(n,d/r),0.))*mix(ao,1.,.3);}return L;}
vec3 profondeur(vec3 c,float z){return mix(c,loin,smoothstep(brume.x,brume.y,z));}`;
  const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;out vec3 W,N;out vec4 C,E;
void main(){vec4 w=M*vec4(p,1);W=w.xyz;N=mat3(M)*n.xyz;C=c;E=e;gl_Position=VP*w;}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W,N;in vec4 C,E;out vec4 s;uniform float braise;uniform vec4 teinte;${LUMIERE}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(oeil-W),a=C.rgb*C.rgb*teinte.rgb;float ao=E.g,o=dot(n,soleil)>0.?aLOmbre(W,n):0.;
 vec3 c=a*recu(W,n,ao,o),h=normalize(v+soleil);float f=pow(1.-max(dot(n,v),0.),4.);
 c+=(lumSoleil*pow(max(dot(n,h),0.),mix(10.,90.,C.a))*o*.4+ciel*f*1.2)*C.a*ao;
 for(int i=0;i<${NB};i++){vec3 d=lampes[i].xyz-W;float r=length(d),k=max(1.-r/lampes[i].w,0.);c+=lampesC[i]*k*k*pow(max(dot(n,normalize(v+d/r)),0.),mix(10.,60.,C.a))*C.a*.5*ao;}
 c+=a*E.r*3.2*braise;c=mix(c,vec3(1.),teinte.a);s=vec4(fin(profondeur(c,W.z)),1.);}`;
  const VS_OMBRE = `#version 300 es
layout(location=0)in vec3 p;uniform mat4 VP,M;void main(){gl_Position=VP*M*vec4(p,1);}`;
  const VIDE = `#version 300 es
precision mediump float;void main(){}`;

  // Une image à plat (craie, texte d'une carte) : lumière, ombres et grain de craie.
  const VS_IMAGE = `#version 300 es
uniform mat4 VP,M;uniform vec2 demi;out vec3 W;out vec2 U,Q;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);U=vec2(q.x,1.-q.y);vec4 w=M*vec4((q*2.-1.)*demi,0,1);Q=(q*2.-1.)*demi;W=w.xyz;gl_Position=VP*w;}`;
  const FS_IMAGE = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W;in vec2 U,Q;out vec4 s;uniform sampler2D image;uniform float grain,force;uniform vec3 normale;${LUMIERE}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 t=texture(image,U);if(t.a<.003)discard;vec3 a=t.rgb/t.a;a*=a;float al=t.a;
 if(grain>0.){float b=bruit(Q*62.)*.55+bruit(Q*140.+9.)*.45;al*=mix(1.,smoothstep(.2,.62,b+t.a*.18),grain);}
 vec3 L=recu(W,normale,1.,aLOmbre(W,normale));s=vec4(fin(profondeur(a*L,W.z)),1.)*al*force;}`;

  const CORPS = `
uniform float echelle,portee,pied,cou,hanche,tete,corps,larg,jA,jB,ecrase,regard,taille;uniform vec2 prof;uniform vec3 pos,pivotC;uniform mat3 rot;uniform mat4 VP;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
vec3 bouger(vec3 p,inout vec3 o){vec3 q=p*echelle;
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z)),wA=wl*smoothstep(-.03,.05,q.x),wB=wl*(1.-smoothstep(-.05,.03,q.x));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 float wt=smoothstep(cou-.05,cou+.05,q.y),nc=pied+(cou-pied)*corps;vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr),h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;o=rot*o;return pos+rot*(q*taille-pivotC);}`;
  const VS_FIG = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform vec3 L[9];out vec3 N,D,W;out vec4 C;out vec2 J;out float V;${CORPS}
void main(){vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);W=bouger(p,o);N=o;C=vec4(c.rgb*c.rgb,c.a*2.);
 float h[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);D=vec3(0);for(int i=0;i<9;i++)D+=h[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);J=vec2(l2.y,p.y*echelle-cou);gl_Position=VP*vec4(W,1);}`;
  const VS_FIG_OMBRE = `#version 300 es
layout(location=0)in vec3 p;layout(location=5)in vec2 l2;out vec2 J;${CORPS}
void main(){vec3 o=vec3(0);J=vec2(l2.y,p.y*echelle-cou);gl_Position=VP*vec4(bouger(p,o),1);}`;
  const FS_FIG_OMBRE = `#version 300 es
precision mediump float;in vec2 J;uniform float seule;void main(){if(seule>0.&&J.y<seule-1.)discard;}`;
  const FS_FIG = `#version 300 es
precision highp float;in vec3 N,D,W;in vec4 C;in vec2 J;in float V;uniform float flash,seule;uniform vec3 teinte,oeil,bord;out vec4 s;
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(J.x<0.||(seule>0.&&J.y<seule-1.))discard;vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.58*teinte;c+=bord*pow(clamp(1.+dot(v,n),0.,1.),3.)*smoothstep(-.4,.5,n.y);c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;
  const VS_ROND = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec4 c;layout(location=2)in vec2 k;uniform mat4 VP;out vec2 u;out vec4 C;out float dur;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=q;C=c;dur=k.y;gl_Position=VP*vec4(p.xyz+vec3(q*p.w,0),1);C.a=k.x;}`;
  const FS_ROND = `#version 300 es
precision mediump float;in vec2 u;in vec4 C;in float dur;out vec4 s;void main(){float r=length(u);float a=mix(pow(max(1.-r,0.),2.2),smoothstep(1.,.86,r),dur);s=vec4(C.rgb*a,C.a*a);}`;

  // --- Lire un modèle (même format que public/bande/corps) ---
  async function deballer(brut) {
    const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const vue = new DataView(o.buffer), n = vue.getUint32(0, true), ni = vue.getUint32(4, true); let ou = 16;
    const ecarts = new Uint16Array(ni); for (let i = 0; i < ni; i++) ecarts[i] = o[ou + i] | (o[ou + ni + i] << 8); ou += ni * 2;
    const indices = new Uint16Array(ni); for (let i = 0, neuf = 0; i < ni; i++) { indices[i] = neuf - ecarts[i]; if (!ecarts[i]) neuf++; }
    const parents = new Int32Array(n * 2).fill(-1);
    for (let i = 0, neuf = 0; i < ni; i++) { if (ecarts[i]) continue; const f = i - (i % 3); let a = -1, b = -1; for (let k = f; k < f + 3; k++) { if (indices[k] >= neuf) continue; if (a < 0) a = indices[k]; b = indices[k]; } parents[neuf * 2] = a; parents[neuf * 2 + 1] = b; neuf++; }
    const colonne = (s, pas, debut) => { const large = s instanceof Int16Array; for (let i = 0; i < n; i++) { const a = parents[i * 2], prevu = a < 0 ? 0 : (s[a * pas + debut] + s[parents[i * 2 + 1] * pas + debut]) >> 1, z = large ? o[ou + i] | (o[ou + n + i] << 8) : o[ou + i]; s[i * pas + debut] = prevu + (large ? (z >> 1) ^ -(z & 1) : z); } ou += large ? n * 2 : n; };
    const points = new Int16Array(n * 4); for (let k = 0; k < 3; k++) colonne(points, 4, k);
    const reste = new Int8Array(n * 12), couleurs = new Uint8Array(n * 4); for (let k = 0; k < 2; k++) colonne(reste, 12, k); for (let k = 0; k < 4; k++) colonne(couleurs, 4, k); for (let k = 0; k < 9; k++) colonne(reste, 12, 2 + k);
    return { n, echelle: vue.getFloat32(8, true), portee: vue.getFloat32(12, true), indices, points, reste, couleurs };
  }

  // --- La lumière du studio des figurines (src/components/jeux/figurines3d.ts), avec le reflet du sol de la scène ---
  function lumiere(sol) {
    const pente = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const sources = [[norme([-0.75, 0.85, 0.7]), 0.55, 0.5, [5.2, 4.94, 4.576]], [norme([1, 0.35, 0.25]), 0.3, 0.8, [1.28, 1.44, 1.6]], [norme([0.5, 0.7, -1]), 0.7, 0.35, [2.6, 2.6, 2.6]]], L = new Float32Array(27), N = 9000;
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963, d = [r * Math.cos(a), y, r * Math.sin(a)], t = pente(-0.2, 0.9, y), c = y < 0 ? [...sol] : [0.5 + 0.36 * t, 0.52 + 0.36 * t, 0.55 + 0.37 * t];
      if (y >= 0) for (const [nn, l, h, force] of sources) { const k = sca(d, nn); if (k <= 0) continue; const q = [d[0] / k - nn[0], d[1] / k - nn[1], d[2] / k - nn[2]], x = norme(croix([0, 1, 0], nn)), w = norme(croix(nn, x)), e = pente(1.15, 0.85, Math.max(Math.abs(sca(q, x)) / l, Math.abs(sca(q, w)) / h)); for (let j = 0; j < 3; j++) c[j] += force[j] * e; }
      const [X, Y, Z] = d, b = [0.282095, 0.488603 * Y, 0.488603 * Z, 0.488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, 0.315392 * (3 * Z * Z - 1), 1.092548 * X * Z, 0.546274 * (X * X - Y * Y)];
      for (let j = 0; j < 9; j++) for (let v = 0; v < 3; v++) L[j * 3 + v] += (b[j] * c[v] * 4 * Math.PI) / N;
    }
    return L;
  }
  function tourner(L, a, R) {
    const c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(2 * a), s2 = Math.sin(2 * a), r3 = Math.sqrt(3);
    for (let v = 0; v < 3; v++) { const g = (i) => L[i * 3 + v], z = g(2), x = g(3), xy = g(4), yz = g(5), zz = g(6), xz = g(7), xx = g(8); R[v] = g(0); R[3 + v] = g(1); R[6 + v] = c * z + s * x; R[9 + v] = c * x - s * z; R[12 + v] = c * xy - s * yz; R[15 + v] = c * yz + s * xy; const haut = -(zz + r3 * xx) / 2, plan = (xx - r3 * zz) / 2, p2 = c2 * plan - s2 * xz; R[21 + v] = c2 * xz + s2 * plan; R[18 + v] = -(haut + r3 * p2) / 2; R[24 + v] = (p2 - r3 * haut) / 2; }
    return R;
  }
  const rotation = (lacet, tangage, roulis) => { const a = Math.cos(lacet), b = Math.sin(lacet), c = Math.cos(tangage), d = Math.sin(tangage), e = Math.cos(roulis), f = Math.sin(roulis); return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]); };
  // src/lib/figurines-animees.ts ; sommet : le haut de la tête, pour les bulles.
  const PROPORTIONS = {
    base: { hr: 0.55, cou: -0.27, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8 }, nain: { hr: 0.45, cou: -0.66, hanche: -1.2, larg: 0.34, tete: 1.25, corps: 0.95 }, gobelin: { hr: 0.52, cou: -0.36, hanche: -1.12, larg: 0.38, zmin: -0.25, tete: 1.4, corps: 0.8 }, chat: { hr: 0.55, cou: -0.27, hanche: -1.0, larg: 0.4, zmax: 0.22, tete: 1.45, corps: 0.8 }, parrain: { hr: 0.6, cou: -0.18, hanche: -1.28, larg: 0.42, tete: 1.5, corps: 0.8 }, randonneur: { hr: 0.55, cou: -0.26, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8 }, coureur: { hr: 0.51, cou: -0.34, hanche: -1.0, larg: 0.42, tete: 1.4, corps: 0.82 }, gorille: { hr: 0.39, cou: -0.36, hanche: -1.1, larg: 0.48, tete: 1.0, corps: 1.0 }, ours: { hr: 0.62, cou: -0.25, hanche: -1.0, larg: 0.42, tete: 1.45, corps: 0.8 }, durag: { hr: 0.55, cou: -0.15, hanche: -1.25, larg: 0.4, tete: 1.5, corps: 0.8 }, controleur: { hr: 0.55, cou: -0.26, hanche: -1.12, larg: 0.38, tete: 1.45, corps: 0.8 },
  };

  /** o.sol : le reflet du sol sur les figurines ; o.soleil : d'où vient la lumière. */
  function creer(toile, o = {}) {
    const gl = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!o.photo });
    if (!gl || typeof DecompressionStream === "undefined") return null;
    const programme = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
      const u = {}, nb = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < nb; i++) { const nom = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[nom] = gl.getUniformLocation(p, nom); }
      return { p, u };
    };
    const P = { objet: programme(VS, FS), ombre: programme(VS_OMBRE, VIDE), image: programme(VS_IMAGE, FS_IMAGE), fig: programme(VS_FIG, FS_FIG), figOmbre: programme(VS_FIG_OMBRE, FS_FIG_OMBRE), rond: programme(VS_ROND, FS_ROND) };
    const TO = 2048, texOmbre = gl.createTexture(), cadre = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texOmbre); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TO, TO);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadre); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texOmbre, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const vide = gl.createVertexArray(), S = norme(o.soleil || [-0.45, 0.8, 0.7]), L = lumiere(o.sol || [0.5, 0.45, 0.4]), R = new Float32Array(27), UNITE = placer(0, 0, 0);
    const MAX = 600, ronds = new Float32Array(MAX * 10), bR = gl.createBuffer(), vR = gl.createVertexArray();
    gl.bindVertexArray(vR); gl.bindBuffer(gl.ARRAY_BUFFER, bR); gl.bufferData(gl.ARRAY_BUFFER, ronds.byteLength, gl.DYNAMIC_DRAW);
    [[0, 4, 0], [1, 4, 16], [2, 2, 32]].forEach(([i, nb, d]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, nb, gl.FLOAT, false, 40, d); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null);

    const tampon = (d, cible = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(cible, b); gl.bufferData(cible, d, usage); return b; };
    /** Envoyer un volume (Briques.Maille) à la carte graphique. */
    function mailler(m) {
      const { sommets, indices } = m.emballer(), vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b1 = tampon(sommets);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 24, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 20);
      const b2 = tampon(indices, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
      return { vao, nb: indices.length, liberer() { gl.deleteVertexArray(vao); gl.deleteBuffer(b1); gl.deleteBuffer(b2); } };
    }
    /** Une image à plat, refaite quand son dessin change (maj). */
    function texture(canvas) {
      const t = gl.createTexture(), maj = () => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); };
      maj(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { t, maj, liberer: () => gl.deleteTexture(t) };
    }
    /** Une figurine : son modèle, son visage qui bouge (jeu) et ses proportions. */
    async function charger(id, base64) {
      const bin = atob(base64), brut = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) brut[i] = bin.charCodeAt(i);
      const cru = await deballer(brut), V = window.Visages, v = V && V.VISAGES[id], m = v ? V.creerVisage3d(cru, v) : cru, echelle = m.echelle / 2047;
      let bas = 1e9, haut = -1e9; for (let i = 0; i < cru.n; i++) { const y = cru.points[i * 4 + 1] * cru.echelle / 2047; if (y < bas) bas = y; if (y > haut) haut = y; }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const champ = (i, nb, type, norm, pas, debut) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, nb, type, norm, pas, debut); }, usage = v ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW;
      const b0 = tampon(m.points, gl.ARRAY_BUFFER, usage); champ(0, 3, gl.SHORT, false, 8, 0);
      const b1 = tampon(m.reste, gl.ARRAY_BUFFER, usage); champ(1, 2, gl.BYTE, true, 12, 0); champ(3, 4, gl.BYTE, true, 12, 2); champ(4, 4, gl.BYTE, true, 12, 6); champ(5, 2, gl.BYTE, true, 12, 10);
      const b2 = tampon(m.couleurs, gl.ARRAY_BUFFER, usage); champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
      tampon(m.indices, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
      const jeu = v ? V.creerJeu({ graine: id.length * 7 + id.charCodeAt(0), calme: !!o.calme }) : null, r = PROPORTIONS[id];
      const f = { id, vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut, r, jeu };
      /** Donner au visage son expression du moment (à appeler avant de dessiner). */
      f.modeler = (ms) => { if (!v) return; const de = m.modeler(jeu.traits(v, ms)); if (de < 0) return; const n = m.mobiles - de; for (const [b, d, k] of [[b0, m.points, 4], [b1, m.reste, 12], [b2, m.couleurs, 4]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, de * k * d.BYTES_PER_ELEMENT, d, de * k, n * k); } };
      f.hauteur = ((r.cou - bas) * r.corps + (haut - r.cou) * r.tete); // pour une taille de 1
      f.centreTete = ((r.cou - bas) * r.corps + r.hr * 0.98 * r.tete);
      f.rayonTete = r.hr * r.tete;
      return f;
    }

    function poserFigurine(pr, f, VP) {
      const u = pr.u, m = f.modele, r = m.r, t = f.taille, seule = f.seule;
      gl.uniformMatrix4fv(u.VP, false, VP);
      const un = { echelle: m.echelle, pied: m.bas, cou: r.cou, hanche: r.hanche, tete: r.tete, corps: r.corps, larg: r.larg, jA: f.jA || 0, jB: f.jB || 0, ecrase: f.ecrase || 0, regard: f.regard || 0, taille: t, seule: seule ? 1.0 + (f.coupe ?? 0.0) : 0 };
      for (const k in un) if (u[k]) gl.uniform1f(u[k], un[k]);
      gl.uniform2f(u.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
      // Tête seule : posée par son milieu ; en entier : par ses pieds (elle penche autour de pivotY).
      const pv = seule ? m.centreTete * t : f.pivotY || 0; gl.uniform3f(u.pivotC, 0, pv, 0); gl.uniform3f(u.pos, f.x, f.y + (seule ? 0 : pv), f.z);
      gl.uniformMatrix3fv(u.rot, false, rotation(f.lacet || 0, f.tangage || 0, f.roulis || 0));
      if (u.L) { gl.uniform1f(u.portee, m.portee); gl.uniform1f(u.flash, f.flash || 0); gl.uniform3fv(u.teinte, f.teinte || [1, 1, 1]); gl.uniform3fv(u.bord, f.bord || [0, 0, 0]); gl.uniform3fv(u.L, tourner(L, f.lacet || 0, R)); }
      gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
    }
    const objet = (u, x) => { if (!x.maille) return; gl.uniformMatrix4fv(u.M, false, x.M || UNITE); if (u.braise) { gl.uniform1f(u.braise, x.braise ?? 1); gl.uniform4f(u.teinte, ...(x.teinte || [1, 1, 1]), x.flash || 0); } gl.bindVertexArray(x.maille.vao); const n = x.nb ?? x.maille.nb; if (n > 0) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); };

    /** Dessiner. s : { cam, amb, objets, images, figurines, ronds, lampes }. Rend la matrice de vue. */
    function dessiner(s) {
      const { cam, amb } = s, VP = decalee(cam), l = toile.width, h = toile.height;
      // 1. Les ombres
      const rx = cam.demiL * 1.25 + 2, ry = cam.demiH * 1.15 + 3, c = [cam.x, cam.y, -1], LVP = mul(ortho(rx, ry, 1, 70), regarder([c[0] + S[0] * 34, c[1] + S[1] * 34, c[2] + S[2] * 34], c, [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, cadre); gl.viewport(0, 0, TO, TO); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.8, 2.5);
      let p = P.ombre; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.VP, false, LVP); for (const x of s.objets) if (!x.sansOmbre) objet(p.u, x);
      p = P.figOmbre; gl.useProgram(p.p); for (const f of s.figurines) if (!f.sansOmbre) poserFigurine(p, f, LVP);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      // 2. La scène
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, l, h); gl.clearColor(...amb.fond, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const la = new Float32Array(NB * 4).fill(0.001), lc = new Float32Array(NB * 3); s.lampes.slice(0, NB).forEach((q, i) => { la.set([q.x, q.y, q.z, q.r], i * 4); lc.set(q.c, i * 3); });
      const eclairer = (u) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texOmbre); gl.uniform1i(u.ombre, 0); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniformMatrix4fv(u.LVP, false, LVP); gl.uniform3fv(u.oeil, cam.oeil); gl.uniform3fv(u.soleil, S); for (const k of ["lumSoleil", "ciel", "sol", "loin"]) gl.uniform3fv(u[k], amb[k]); gl.uniform2fv(u.brume, amb.brume); gl.uniform4fv(u.lampes, la); gl.uniform3fv(u.lampesC, lc); };
      p = P.objet; gl.useProgram(p.p); eclairer(p.u); for (const x of s.objets) objet(p.u, x);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (s.images && s.images.length) { gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); p = P.image; gl.useProgram(p.p); eclairer(p.u); gl.bindVertexArray(vide); gl.activeTexture(gl.TEXTURE1); gl.uniform1i(p.u.image, 1); for (const i of s.images) { gl.bindTexture(gl.TEXTURE_2D, i.texture.t); gl.uniformMatrix4fv(p.u.M, false, i.M); gl.uniform2f(p.u.demi, i.l / 2, i.h / 2); gl.uniform1f(p.u.grain, i.grain || 0); gl.uniform1f(p.u.force, i.force ?? 1); gl.uniform3fv(p.u.normale, norme([i.M[8], i.M[9], i.M[10]])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); }
      gl.disable(gl.BLEND);
      p = P.fig; gl.useProgram(p.p); gl.uniform3fv(p.u.oeil, cam.oeil); for (const f of s.figurines) poserFigurine(p, f, VP);
      const n = Math.min(s.ronds.length, MAX);
      if (n) { gl.enable(gl.BLEND); gl.depthMask(false); for (let i = 0; i < n; i++) { const r = s.ronds[i]; ronds.set([r.x, r.y, r.z, r.r, r.c[0], r.c[1], r.c[2], 1, r.a ?? 0, r.dur ?? 0], i * 10); } p = P.rond; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.VP, false, VP); gl.bindVertexArray(vR); gl.bindBuffer(gl.ARRAY_BUFFER, bR); gl.bufferSubData(gl.ARRAY_BUFFER, 0, ronds, 0, n * 10); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.depthMask(true); }
      gl.bindVertexArray(null);
      return VP;
    }
    const infos = gl.getExtension("WEBGL_debug_renderer_info"), nomCarte = infos ? String(gl.getParameter(infos.UNMASKED_RENDERER_WEBGL)) : "";
    return { gl, mailler, texture, charger, dessiner, logiciel: /swiftshader|llvmpipe|software/i.test(nomCarte) };
  }
  /** Un point de la scène, en part de l'écran (0 à 1). */
  const projeter = (VP, x, y, z) => { const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; return [((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * 0.5 + 0.5, 0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * 0.5]; };
  window.Moteur = { creer, placer, mul, projeter, PROPORTIONS };
})();
