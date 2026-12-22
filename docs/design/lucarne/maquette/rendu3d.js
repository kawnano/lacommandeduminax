// Les figurines 3D du site (public/bande/corps), dessinées en direct avec une grosse tête et des jambes qui bougent.
// Même format et même lumière que src/components/site/tetes3d.ts ; seul le placement change : la tête est agrandie
// autour du cou, chaque jambe pivote autour de la hanche, et la figurine se pose dans le monde du jeu.
"use strict";
(function () {
  const SOMMET = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in float l2;
uniform float angle,echelle,portee,pied,cou,hanche,tete,corps,jA,jB,cote,ecrase,penche,regard,taille,larg;uniform vec2 prof;
uniform vec2 pos;uniform vec4 cam;uniform vec3 L[9];
out vec3 N,D,W;out vec4 C;out float V;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 q=p*echelle;
 // Les jambes : sous la hanche, près de l'axe (pas le sceptre, le bâton ni les mains au sol).
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z));
 float s=q.x*cote,wA=wl*smoothstep(-.03,.05,s),wB=wl*(1.-smoothstep(-.05,.03,s));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 // La grosse tête : agrandie autour du cou, le corps un peu réduit autour des pieds.
 float wt=smoothstep(cou-.05,cou+.05,q.y);
 float nc=pied+(cou-pied)*corps;
 vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr);
 vec3 h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;
 q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;
 float sa=sin(angle),ka=cos(angle);mat3 r=mat3(ka,0,-sa,0,1,0,sa,0,ka);
 vec3 w=r*q;N=r*o;
 float sp=sin(penche),kp=cos(penche);w.xy=vec2(w.x*kp-w.y*sp,w.x*sp+w.y*kp);N.xy=vec2(N.x*kp-N.y*sp,N.x*sp+N.y*kp);
 W=w;C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2);D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 vec2 m=pos+w.xy*taille;
 gl_Position=vec4((m-cam.xy)/cam.zw,-w.z*.12,1);
}`;
  const ENV = `
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}`;
  // Même rendu que le site, avec une teinte de nuit (projecteurs chauds, ciel bleu) et un éclair blanc quand on frappe.
  const PIXEL = `#version 300 es
precision highp float;in vec3 N,D,W;in vec4 C;in float V;uniform float flash;uniform vec3 teinte;out vec4 s;${ENV}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-vec3(0,1.2,7.5));float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.56*teinte;c+=vec3(.35,.45,.9)*pow(clamp(1.-abs(n.z),0.,1.),3.)*.18;
 c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);if(!gl_FrontFacing)c*=.85;c=mix(c,vec3(1),flash);
 s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`;

  const pause = () => new Promise((ok) => setTimeout(ok, 0));

  async function deballer(brut) {
    const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const vue = new DataView(o.buffer);
    const n = vue.getUint32(0, true), ni = vue.getUint32(4, true);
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
        const a = parents[i * 2];
        const prevu = a < 0 ? 0 : (sortie[a * pas + debut] + sortie[parents[i * 2 + 1] * pas + debut]) >> 1;
        const z = large ? o[ou + i] | (o[ou + n + i] << 8) : o[ou + i];
        sortie[i * pas + debut] = prevu + (large ? (z >> 1) ^ -(z & 1) : z);
      }
      ou += large ? n * 2 : n;
    };
    await pause();
    const points = new Int16Array(n * 4);
    for (let k = 0; k < 3; k++) colonne(points, 4, k);
    const reste = new Int8Array(n * 12), couleurs = new Uint8Array(n * 4);
    for (let k = 0; k < 2; k++) colonne(reste, 12, k);
    for (let k = 0; k < 4; k++) colonne(couleurs, 4, k);
    await pause();
    for (let k = 0; k < 9; k++) colonne(reste, 12, 2 + k);
    return { n, echelle: vue.getFloat32(8, true), portee: vue.getFloat32(12, true), indices, points, reste, couleurs };
  }

  function lumiere() {
    const norme = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
    const vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const sca = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const pente = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const sources = [[norme([-0.75, 0.85, 0.7]), 0.55, 0.5, [5.2, 4.94, 4.576]], [norme([1, 0.35, 0.25]), 0.3, 0.8, [1.28, 1.44, 1.6]], [norme([0.5, 0.7, -1]), 0.7, 0.35, [2.6, 2.6, 2.6]]];
    const L = new Float32Array(27), N = 12000;
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;
      const d = [r * Math.cos(a), y, r * Math.sin(a)];
      const t = pente(-0.2, 0.9, y);
      const c = y < 0 ? [0.45, 0.62, 0.42] : [0.5 + 0.36 * t, 0.52 + 0.36 * t, 0.55 + 0.37 * t]; // dessous : le gazon renvoie un peu de vert
      if (y >= 0) for (const [nn, l, h, force] of sources) {
        const k = sca(d, nn);
        if (k <= 0) continue;
        const q = [d[0] / k - nn[0], d[1] / k - nn[1], d[2] / k - nn[2]], x = norme(vec([0, 1, 0], nn)), w = norme(vec(nn, x));
        const e = pente(1.15, 0.85, Math.max(Math.abs(sca(q, x)) / l, Math.abs(sca(q, w)) / h));
        for (let j = 0; j < 3; j++) c[j] += force[j] * e;
      }
      const [X, Y, Z] = d;
      const b = [0.282095, 0.488603 * Y, 0.488603 * Z, 0.488603 * X, 1.092548 * X * Y, 1.092548 * Y * Z, 0.315392 * (3 * Z * Z - 1), 1.092548 * X * Z, 0.546274 * (X * X - Y * Y)];
      for (let j = 0; j < 9; j++) for (let v = 0; v < 3; v++) L[j * 3 + v] += (b[j] * c[v] * 4 * Math.PI) / N;
    }
    return L;
  }

  function tourner(L, a, R) {
    const c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(2 * a), s2 = Math.sin(2 * a), r3 = Math.sqrt(3);
    for (let v = 0; v < 3; v++) {
      const g = (i) => L[i * 3 + v];
      const z = g(2), x = g(3), xy = g(4), yz = g(5), zz = g(6), xz = g(7), xx = g(8);
      R[v] = g(0); R[3 + v] = g(1);
      R[6 + v] = c * z + s * x; R[9 + v] = c * x - s * z;
      R[12 + v] = c * xy - s * yz; R[15 + v] = c * yz + s * xy;
      const haut = -(zz + r3 * xx) / 2, plan = (xx - r3 * zz) / 2, p2 = c2 * plan - s2 * xz;
      R[21 + v] = c2 * xz + s2 * plan; R[18 + v] = -(haut + r3 * p2) / 2; R[24 + v] = (p2 - r3 * haut) / 2;
    }
    return R;
  }

  function creer(toile) {
    const gl = toile.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl || typeof DecompressionStream === "undefined") return null;
    const prog = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, PIXEL]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    const U = {};
    for (const nom of ["angle", "echelle", "portee", "pied", "cou", "hanche", "tete", "corps", "jA", "jB", "cote", "ecrase", "penche", "regard", "taille", "larg", "prof", "pos", "cam", "L", "flash", "teinte"]) U[nom] = gl.getUniformLocation(prog, nom);
    const L = lumiere(), R = new Float32Array(27);
    gl.uniform3f(U.teinte, 1, 1, 1);

    async function charger(base64) {
      const bin = atob(base64), brut = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) brut[i] = bin.charCodeAt(i);
      const m = await deballer(brut);
      const echelle = m.echelle / 2047;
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
      return { vao, nb: m.indices.length, echelle, portee: (m.portee * 127) / 63, bas, haut };
    }

    function effacer(l, h, cam) {
      if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
      gl.viewport(0, 0, l, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(U.cam, cam.x, cam.y, cam.hx, cam.hy);
    }

    // f : { modele, reglage {cou, hanche, tete, corps, larg}, x, y, angle, jA, jB, ecrase, penche, regard, taille, flash }
    function dessiner(f) {
      const m = f.modele, r = f.reglage;
      gl.clear(gl.DEPTH_BUFFER_BIT); // chaque figurine a sa propre profondeur : jamais l'une dans l'autre
      gl.uniform1f(U.angle, f.angle);
      gl.uniform1f(U.echelle, m.echelle);
      gl.uniform1f(U.portee, m.portee);
      gl.uniform1f(U.pied, m.bas);
      gl.uniform1f(U.cou, r.cou);
      gl.uniform1f(U.hanche, r.hanche);
      gl.uniform1f(U.tete, r.tete);
      gl.uniform1f(U.corps, r.corps);
      gl.uniform1f(U.larg, r.larg);
      gl.uniform2f(U.prof, r.zmin ?? -0.45, r.zmax ?? 0.45);
      gl.uniform1f(U.jA, f.jA || 0);
      gl.uniform1f(U.jB, f.jB || 0);
      gl.uniform1f(U.cote, f.angle > 0 ? -1 : 1); // la jambe côté écran frappe
      gl.uniform1f(U.ecrase, f.ecrase || 0);
      gl.uniform1f(U.penche, f.penche || 0);
      gl.uniform1f(U.regard, f.regard || 0);
      gl.uniform1f(U.taille, f.taille);
      gl.uniform1f(U.flash, f.flash || 0);
      gl.uniform3fv(U.teinte, f.teinte || [1, 1, 1]);
      gl.uniform2f(U.pos, f.x, f.y);
      gl.uniform3fv(U.L, tourner(L, f.angle, R));
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.nb, gl.UNSIGNED_SHORT, 0);
    }

    return { gl, charger, effacer, dessiner, perdue: () => gl.isContextLost() };
  }

  window.Rendu3D = { creer };
})();
