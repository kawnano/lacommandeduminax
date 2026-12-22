// Les figurines 3D du site dans une scène en plein jour : la figurine animée commune (src/components/jeux/figurines3d.ts :
// même format, même lumière, mêmes proportions), posée sur un support qui bouge (une poutre, un wagon : `parent`),
// et à l'ombre du soleil de la scène (moteur.js). Reprise du Bal masqué.
"use strict";
(function () {
  // src/lib/figurines-animees.ts
  const PROPORTIONS = {
    nain: { cou: -0.66, hanche: -1.2, larg: 0.34, tete: 1.25, corps: 0.95 },
    gobelin: { cou: -0.36, hanche: -1.12, larg: 0.38, zmin: -0.25, tete: 1.4, corps: 0.8 },
    chat: { cou: -0.27, hanche: -1.0, larg: 0.4, zmax: 0.22, tete: 1.45, corps: 0.8 },
    parrain: { cou: -0.18, hanche: -1.28, larg: 0.42, tete: 1.5, corps: 0.8 },
    randonneur: { cou: -0.26, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8 },
    coureur: { cou: -0.34, hanche: -1.0, larg: 0.42, tete: 1.4, corps: 0.82 },
    gorille: { cou: -0.36, hanche: -1.1, larg: 0.48, tete: 1.0, corps: 1.0 },
    ours: { cou: -0.25, hanche: -1.0, larg: 0.42, tete: 1.45, corps: 0.8 },
    durag: { cou: -0.15, hanche: -1.25, larg: 0.4, tete: 1.5, corps: 0.8 },
    controleur: { cou: -0.26, hanche: -1.12, larg: 0.38, tete: 1.45, corps: 0.8 },
  };

  const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in float l2;
uniform float echelle,portee,pied,cou,hanche,tete,corps,jA,jB,ecrase,regard,taille,larg,ombre;uniform vec2 prof;
uniform mat4 vp,parent;uniform mat3 rot;uniform vec3 pos,pivotC,L[9];
out vec3 N,D,W;out vec4 C;out float V;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 q=p*echelle;
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z));
 float wA=wl*smoothstep(-.03,.05,q.x),wB=wl*(1.-smoothstep(-.05,.03,q.x));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 float wt=smoothstep(cou-.05,cou+.05,q.y),nc=pied+(cou-pied)*corps;
 vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr);
 vec3 h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;
 q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;
 W=(parent*vec4(pos+rot*(q*taille-pivotC),1)).xyz;N=mat3(parent)*(rot*o);
 C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2);D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=vp*vec4(W,1);
}`;
  const PIXEL = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,D,W;in vec4 C;in float V;uniform float flash,ombre;uniform vec3 teinte,oeil,soleil,brume;uniform float densite,debut;uniform highp sampler2DShadow carte;uniform mat4 LVP;out vec4 s;
float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.06,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0012;const float d=1.2/2048.;return (texture(carte,u)+texture(carte,u+vec3(d,d,0))+texture(carte,u+vec3(-d,d,0))+texture(carte,u+vec3(d,-d,0))+texture(carte,u+vec3(-d,-d,0)))*.2;}
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(ombre>0.){s=vec4(1);return;}
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.64*teinte*mix(vec3(.62,.66,.78),vec3(1.05,1.,.94),aLOmbre(W,n));
 c=mix(brume,c,exp(-max(length(W-oeil)-debut,0.)*densite));
 c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

  const pause = () => new Promise((ok) => setTimeout(ok, 0));

  async function deballer(brut) {
    const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const vue = new DataView(o.buffer), n = vue.getUint32(0, true), ni = vue.getUint32(4, true);
    let ou = 16;
    const ecarts = new Uint16Array(ni);
    for (let i = 0; i < ni; i++) ecarts[i] = o[ou + i] | (o[ou + ni + i] << 8);
    ou += ni * 2;
    const indices = new Uint16Array(ni);
    for (let i = 0, neuf = 0; i < ni; i++) { indices[i] = neuf - ecarts[i]; if (!ecarts[i]) neuf++; }
    const parents = new Int32Array(n * 2).fill(-1);
    for (let i = 0, neuf = 0; i < ni; i++) {
      if (ecarts[i]) continue;
      const f = i - (i % 3);
      let premier = -1, dernier = -1;
      for (let k = f; k < f + 3; k++) { if (indices[k] >= neuf) continue; if (premier < 0) premier = indices[k]; dernier = indices[k]; }
      parents[neuf * 2] = premier; parents[neuf * 2 + 1] = dernier; neuf++;
    }
    const colonne = (sortie, pas, debut) => {
      const large = sortie instanceof Int16Array;
      for (let i = 0; i < n; i++) {
        const a = parents[i * 2], prevu = a < 0 ? 0 : (sortie[a * pas + debut] + sortie[parents[i * 2 + 1] * pas + debut]) >> 1;
        const z = large ? o[ou + i] | (o[ou + n + i] << 8) : o[ou + i];
        sortie[i * pas + debut] = prevu + (large ? (z >> 1) ^ -(z & 1) : z);
      }
      ou += large ? n * 2 : n;
    };
    const points = new Int16Array(n * 4);
    for (let k = 0; k < 3; k++) colonne(points, 4, k);
    await pause();
    const reste = new Int8Array(n * 12), couleurs = new Uint8Array(n * 4);
    for (let k = 0; k < 2; k++) colonne(reste, 12, k);
    for (let k = 0; k < 4; k++) colonne(couleurs, 4, k);
    for (let k = 0; k < 9; k++) colonne(reste, 12, 2 + k);
    return { n, echelle: vue.getFloat32(8, true), portee: vue.getFloat32(12, true), indices, points, reste, couleurs };
  }

  // La lumière du studio des figurines ; dessous, un sol clair renvoie un peu de chaleur.
  function lumiere() {
    const norme = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
    const vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const sca = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const pente = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const sources = [[norme([-0.75, 0.85, 0.7]), 0.55, 0.5, [5.2, 4.94, 4.576]], [norme([1, 0.35, 0.25]), 0.3, 0.8, [1.28, 1.44, 1.6]], [norme([0.5, 0.7, -1]), 0.7, 0.35, [2.6, 2.6, 2.6]]];
    const L = new Float32Array(27), N = 12000;
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963, d = [r * Math.cos(a), y, r * Math.sin(a)], t = pente(-0.2, 0.9, y);
      const c = y < 0 ? [0.58, 0.55, 0.47] : [0.5 + 0.36 * t, 0.52 + 0.36 * t, 0.55 + 0.37 * t];
      if (y >= 0) for (const [nn, l, h, force] of sources) {
        const k = sca(d, nn);
        if (k <= 0) continue;
        const q = [d[0] / k - nn[0], d[1] / k - nn[1], d[2] / k - nn[2]], x = norme(vec([0, 1, 0], nn)), w = norme(vec(nn, x));
        const e = pente(1.15, 0.85, Math.max(Math.abs(sca(q, x)) / l, Math.abs(sca(q, w)) / h));
        for (let j = 0; j < 3; j++) c[j] += force[j] * e;
      }
      const [X, Y, Z] = d, b = [0.282095, 0.488603 * Y, 0.488603 * Z, 0.488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, 0.315392 * (3 * Z * Z - 1), 1.092548 * X * Z, 0.546274 * (X * X - Y * Y)];
      for (let j = 0; j < 9; j++) for (let v = 0; v < 3; v++) L[j * 3 + v] += (b[j] * c[v] * 4 * Math.PI) / N;
    }
    return L;
  }

  function tourner(L, a, R) {
    const c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(2 * a), s2 = Math.sin(2 * a), r3 = Math.sqrt(3);
    for (let v = 0; v < 3; v++) {
      const g = (i) => L[i * 3 + v], z = g(2), x = g(3), xy = g(4), yz = g(5), zz = g(6), xz = g(7), xx = g(8);
      R[v] = g(0); R[3 + v] = g(1); R[6 + v] = c * z + s * x; R[9 + v] = c * x - s * z; R[12 + v] = c * xy - s * yz; R[15 + v] = c * yz + s * xy;
      const haut = -(zz + r3 * xx) / 2, plan = (xx - r3 * zz) / 2, p2 = c2 * plan - s2 * xz;
      R[21 + v] = c2 * xz + s2 * plan; R[18 + v] = -(haut + r3 * p2) / 2; R[24 + v] = (p2 - r3 * haut) / 2;
    }
    return R;
  }

  /** Tourné vers `lacet`, basculé en avant de `tangage`, penché de côté de `roulis`. */
  function rotation(lacet, tangage, roulis) {
    const a = Math.cos(lacet), b = Math.sin(lacet), c = Math.cos(tangage), d = Math.sin(tangage), e = Math.cos(roulis), f = Math.sin(roulis);
    // Ry * Rx * Rz, colonnes
    return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]);
  }

  function creer(gl) {
    const prog = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, PIXEL]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(prog));
    const U = {};
    for (const nom of ["echelle", "portee", "pied", "cou", "hanche", "tete", "corps", "jA", "jB", "ecrase", "regard", "taille", "larg", "ombre", "prof", "vp", "rot", "pos", "pivotC", "L", "flash", "teinte", "oeil", "parent", "soleil", "brume", "densite", "debut", "carte", "LVP"]) U[nom] = gl.getUniformLocation(prog, nom);
    const L = lumiere(), R = new Float32Array(27);

    async function charger(base64) {
      const bin = atob(base64), brut = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) brut[i] = bin.charCodeAt(i);
      const m = await deballer(brut), echelle = m.echelle / 2047;
      let bas = 1e9, haut = -1e9;
      for (let i = 0; i < m.n; i++) { const y = m.points[i * 4 + 1] * echelle; if (y < bas) bas = y; if (y > haut) haut = y; }
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const tampon = (d, cible = gl.ARRAY_BUFFER) => { gl.bindBuffer(cible, gl.createBuffer()); gl.bufferData(cible, d, gl.STATIC_DRAW); };
      const champ = (i, nb, type, norm, pas, debut) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, nb, type, norm, pas, debut); };
      tampon(m.points); champ(0, 3, gl.SHORT, false, 8, 0);
      tampon(m.reste); champ(1, 2, gl.BYTE, true, 12, 0); champ(3, 4, gl.BYTE, true, 12, 2); champ(4, 4, gl.BYTE, true, 12, 6); champ(5, 1, gl.BYTE, true, 12, 10);
      tampon(m.couleurs); champ(2, 4, gl.UNSIGNED_BYTE, true, 4, 0);
      tampon(m.indices, gl.ELEMENT_ARRAY_BUFFER);
      gl.bindVertexArray(null);
      return { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut, points: m.points, indices: m.indices };
    }

    /** Hauteur de la figurine posée (tête agrandie comprise), pour une taille donnée. */
    const hauteur = (m, r, taille) => ((r.cou - m.bas) * r.corps + (m.haut - r.cou) * r.tete) * taille;

    // f : { modele, prop, x, y, z, lacet, tangage, roulis, pivotY, jA, jB, ecrase, regard, taille, flash, teinte }
    // et, si besoin, parent (la matrice du support) et lum (l'angle du support, pour tourner la lumière avec lui).
    const SOL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    function dessiner(vp, oeil, liste, ombre, amb) {
      gl.useProgram(prog);
      if (amb) { gl.uniform3fv(U.brume, amb.brume); gl.uniform1f(U.densite, amb.densite); gl.uniform1f(U.debut, amb.debut); gl.uniformMatrix4fv(U.LVP, false, amb.LVP); gl.uniform1i(U.carte, 0); }
      gl.uniformMatrix4fv(U.vp, false, vp);
      gl.uniform3fv(U.oeil, oeil);
      gl.uniform1f(U.ombre, ombre ? 1 : 0);
      for (const f of liste) {
        if (ombre && f.sansOmbre) continue;
        const m = f.modele, r = f.prop;
        gl.uniform1f(U.echelle, m.echelle); gl.uniform1f(U.portee, m.portee); gl.uniform1f(U.pied, m.bas);
        gl.uniform1f(U.cou, r.cou); gl.uniform1f(U.hanche, r.hanche); gl.uniform1f(U.tete, r.tete); gl.uniform1f(U.corps, r.corps); gl.uniform1f(U.larg, r.larg);
        gl.uniform2f(U.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
        gl.uniform1f(U.jA, f.jA || 0); gl.uniform1f(U.jB, f.jB || 0);
        gl.uniform1f(U.ecrase, f.ecrase || 0); gl.uniform1f(U.regard, f.regard || 0);
        gl.uniform1f(U.taille, f.taille); gl.uniform1f(U.flash, f.flash || 0);
        gl.uniform3fv(U.teinte, f.teinte || [1, 1, 1]);
        const pv = f.pivotY || 0;
        gl.uniform3f(U.pivotC, 0, pv, 0);
        gl.uniform3f(U.pos, f.x, f.y + pv, f.z);
        gl.uniformMatrix4fv(U.parent, false, f.parent || SOL);
        gl.uniformMatrix3fv(U.rot, false, rotation(f.lacet, f.tangage || 0, f.roulis || 0));
        if (!ombre) gl.uniform3fv(U.L, tourner(L, f.lacet + (f.lum || 0), R));
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
      }
      gl.bindVertexArray(null);
    }
    /** Du repère du fichier à la scène, pour ce qui est posé sur la tête (colonnes). */
    function matriceTete(f, mul) {
      const m = f.modele, r = f.prop, pv = f.pivotY || 0, e = f.ecrase || 0, R = rotation(f.lacet, f.tangage || 0, f.roulis || 0), t = f.taille * r.tete;
      const c = Math.cos(f.regard || 0), s = Math.sin(f.regard || 0), kx = t * (1 - e / 2), ky = t * (1 + e);
      const dy = f.taille * (1 + e) * (m.bas + (r.cou - m.bas) * r.corps - r.cou * r.tete - m.bas) - pv;
      return mul(new Float32Array([R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, f.x, f.y + pv, f.z, 1]), new Float32Array([kx * c, 0, -kx * s, 0, 0, ky, 0, 0, kx * s, 0, kx * c, 0, 0, dy, 0, 1]));
    }
    return { charger, dessiner, hauteur, matriceTete };
  }

  window.Figurines = { creer, PROPORTIONS };
})();
