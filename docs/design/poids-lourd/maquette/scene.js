// La scène du Poids lourd : le ring et ses panneaux qui tombent, les cordes, le public, les objets, les étincelles,
// et les figurines par-dessus. WebGL écrit à la main, aucune bibliothèque.
"use strict";
(function () {
  const R = window.Regles;
  const COULEURS = { nain: "#4b8df0", gobelin: "#5fc24c", chat: "#ffb52e", parrain: "#8c8fe0", randonneur: "#2fae7b", coureur: "#ffe14d", gorille: "#ff4d3d", ours: "#c98046", durag: "#4cc3ff" };
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

  // --- Petites matrices (colonnes) ---
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return o; };
  const translation = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const echelle = (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const tourY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const tourX = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const tourZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const suite = (...m) => m.reduce(mul);
  const ID = translation(0, 0, 0);
  const norme = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  const vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // --- Fabrique de formes en jouet : tout est arrondi ---
  function atelier() {
    const v = [], idx = [];
    const point = (M, p, n, c) => {
      const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14];
      const q = norme([M[0] * n[0] + M[4] * n[1] + M[8] * n[2], M[1] * n[0] + M[5] * n[1] + M[9] * n[2], M[2] * n[0] + M[6] * n[1] + M[10] * n[2]]);
      v.push(x, y, z, q[0], q[1], q[2], c[0], c[1], c[2]);
      return v.length / 9 - 1;
    };
    const grille = (a, b, f) => { const g = []; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) g.push(f(i / a, j / b)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const k = i * (b + 1) + j; idx.push(g[k], g[k + b + 1], g[k + 1], g[k + 1], g[k + b + 1], g[k + b + 2]); } };
    const F = {
      boule(M, rx, ry, rz, c, a = 12, b = 8) { grille(a, b, (u, w) => { const t = u * 2 * Math.PI, f = w * Math.PI, n = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)]; return point(M, [n[0] * rx, n[1] * ry, n[2] * rz], [n[0] / rx, n[1] / ry, n[2] / rz], c); }); return F; },
      boite(M, w, h, d, r, c, seg = 2) {
        const e = [w / 2 - r, h / 2 - r, d / 2 - r], pas = [];
        for (let i = 0; i <= seg; i++) pas.push([-1, -Math.cos((i / seg) * Math.PI / 4 * 1)]);
        // Sur chaque face, une grille serrée près des bords : le cube est gonflé puis arrondi.
        const t = []; for (let i = 0; i <= seg; i++) t.push(-1 + (i / seg)); const g = [...t.map((x) => [-1, x]), ...t.map((x) => [1, x + 1])];
        for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
          const b1 = (ax + 1) % 3, b2 = (ax + 2) % 3, id = [];
          for (const [c1, a1] of g) for (const [c2, a2] of g) {
            const n = [0, 0, 0]; n[ax] = s; n[b1] = Math.tan(a1 * Math.PI / 4); n[b2] = Math.tan(a2 * Math.PI / 4);
            const q = norme(n), p = [0, 0, 0]; p[ax] = s * e[ax] + q[ax] * r; p[b1] = c1 * e[b1] + q[b1] * r; p[b2] = c2 * e[b2] + q[b2] * r;
            id.push(point(M, p, q, c));
          }
          const m = g.length;
          for (let i = 0; i < m - 1; i++) for (let j = 0; j < m - 1; j++) { const k = i * m + j; if (s > 0) idx.push(id[k], id[k + m], id[k + 1], id[k + 1], id[k + m], id[k + m + 1]); else idx.push(id[k], id[k + 1], id[k + m], id[k + 1], id[k + m + 1], id[k + m]); }
        }
        return F;
      },
      /** Un tube qui suit des points, bouts arrondis, rayon variable. */
      tube(M, pts, r, c, cotes = 8) {
        const n = pts.length, ray = (i) => (typeof r === "function" ? r(i / (n - 1)) : r);
        const cadre = pts.map((p, i) => { const t = norme([0, 1, 2].map((k) => (pts[Math.min(n - 1, i + 1)][k] - pts[Math.max(0, i - 1)][k]))), h = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], a = norme(vec(t, h)); return [a, vec(a, t), t]; });
        grille(n - 1, cotes, (u, w) => { const i = Math.round(u * (n - 1)), t = w * 2 * Math.PI, [a, b] = cadre[i], q = [0, 1, 2].map((k) => a[k] * Math.cos(t) + b[k] * Math.sin(t)), ri = ray(i); return point(M, [0, 1, 2].map((k) => pts[i][k] + q[k] * ri), q, c); });
        for (const i of [0, n - 1]) F.boule(mul(M, translation(...pts[i])), ray(i), ray(i), ray(i), c, cotes, 6);
        return F;
      },
      couronne(M, r0, r1, y, c, n = 48, y1 = y) { grille(n, 1, (u, w) => { const t = -u * 2 * Math.PI, r = r0 + (r1 - r0) * w; return point(M, [Math.cos(t) * r, y + (y1 - y) * w, Math.sin(t) * r], [0, 1, 0], c); }); return F; },
      facette(M, pts, c) { const n = [0, 1, 0], k = pts.map((p) => point(M, p, n, c)); for (let i = 1; i < k.length - 1; i++) idx.push(k[0], k[i], k[i + 1]); return F; },
      fin: () => ({ v: new Float32Array(v), idx: new Uint32Array(idx) }),
    };
    return F;
  }

  const LUMIERE = `
vec3 rendu(vec3 base,vec3 n,vec3 w,vec3 oeil,float sombre){
 vec3 v=normalize(oeil-w),k=normalize(vec3(-.35,1.,.5));float r=length(w.xz),spot=mix(.16,1.,smoothstep(12.5,5.2,r));
 vec3 b=base*base,a=mix(vec3(.30,.22,.36),vec3(.62,.62,.70),n.y*.5+.5);
 float d=max(dot(n,k),0.),h=pow(max(dot(n,normalize(k+v)),0.),40.);
 vec3 c=b*(a*mix(.4,.8,spot)+vec3(.88,.82,.74)*d*spot)+vec3(1.,.95,.85)*h*.12*spot;
 if(sombre>0.){vec3 l=normalize(vec3(-w.x,1.5,-w.z));float e=max(dot(n,l),0.);c=b*(vec3(.075,.04,.12)+vec3(.62,.36,.34)*e*smoothstep(17.,8.5,r))+vec3(.5,.12,.35)*pow(1.-max(dot(n,v),0.),3.)*.07;}
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
  const S_SOLIDE = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;
uniform mat4 vp,mod;uniform float ombre;out vec3 N,W,C,P,Q;
void main(){vec4 w=mod*vec4(p,1);N=mat3(mod)*n;W=w.xyz;C=c;P=p;Q=n;if(ombre>0.){W.x+=max(W.y,0.)*.16;W.z-=max(W.y,0.)*.22;W.y=.012;}gl_Position=vp*vec4(W,1);}`;
  const P_SOLIDE = `#version 300 es
precision highp float;in vec3 N,W,C,P,Q;uniform vec3 oeil,teinte;uniform vec2 origine;uniform float ombre,mode,alerte,alpha,luit;uniform sampler2D tapis,jupe;out vec4 s;${LUMIERE}
void main(){if(ombre>0.){s=vec4(.62,.5,.62,1);return;}
 vec3 b=C*teinte;
 if(mode>.5){vec2 m=origine+P.xz;if(Q.y>.3)b=texture(tapis,m/10.+.5).rgb;
  else{bool bord=max(abs(m.x),abs(m.y))>4.97;float u=abs(Q.z)>abs(Q.x)?m.x*sign(Q.z):-m.y*sign(Q.x);
   b=bord?texture(jupe,vec2(u/10.+.5,-P.y/1.3)).rgb:mix(vec3(.72,.16,.13),vec3(.86,.24,.17),step(.5,fract(u*1.6)));
   b*=mix(1.,.55,smoothstep(.2,1.3,-P.y));}
  b=mix(b,Q.y>.3?vec3(1.,.27,.2):vec3(1.,.5,.3),alerte);}
 if(luit>.5){s=vec4(b*alpha,alpha);return;}
 s=vec4(rendu(b,normalize(N),W,oeil,0.),1)*alpha;}`;
  const S_FOULE = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;
uniform mat4 vp;uniform float t,joie;out vec3 N,W,C;
void main(){float a=atan(-i0.x,-i0.z),ca=cos(a),sa=sin(a),f=i1.w;vec3 q=p;
 float saut=abs(sin(t*(3.4+fract(f*7.)*2.2)+f*40.))*(.05+joie*.42*step(fract(f*13.),.35+joie*.7));
 if(c.b>.95){float leve=clamp(joie*1.6-fract(f*5.)*.9,0.,1.);q.y=mix(min(q.y,.62)-.12,q.y,leve);q.x+=sin(t*7.+f*30.)*.07*leve*step(.8,q.y);}
 q*=i0.w>0.?i0.w:1.;q=vec3(q.x*ca+q.z*sa,q.y+saut,-q.x*sa+q.z*ca);N=vec3(n.x*ca+n.z*sa,n.y,-n.x*sa+n.z*ca);
 W=q+i0.xyz;C=c.r>.5?mix(vec3(.95,.76,.62),vec3(.42,.26,.19),fract(f*17.)):i1.rgb;gl_Position=vp*vec4(W,1);}`;
  const P_FOULE = `#version 300 es
precision highp float;in vec3 N,W,C;uniform vec3 oeil;out vec4 s;${LUMIERE}
void main(){s=vec4(rendu(C,normalize(N),W,oeil,1.),1);}`;
  const S_GRAIN = `#version 300 es
layout(location=0)in vec2 p;layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;layout(location=3)in vec2 i2;
uniform mat4 vp;uniform vec3 dr,ha;out vec2 U;out vec4 C;out float F;
void main(){float c=cos(i2.x),s=sin(i2.x);vec2 q=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*i0.w;if(i2.y>1.5&&i2.y<2.5)q.y*=.55;U=p;C=i1;F=i2.y;
 vec3 w=i2.y>2.5&&i2.y<3.5?i0.xyz+vec3(q.x,0.,q.y):i0.xyz+dr*q.x+ha*q.y;gl_Position=vp*vec4(w,1);}`;
  const P_GRAIN = `#version 300 es
precision highp float;in vec2 U;in vec4 C;in float F;out vec4 s;
void main(){float r=length(U),a;if(F<.5)a=smoothstep(1.,.2,r)*.8;else if(F<1.5){float t=atan(U.y,U.x),k=.62+.38*cos(5.*t);a=smoothstep(k*.95,k*.85,r);}else if(F<2.5)a=1.;else a=smoothstep(1.,.92,r)*smoothstep(.62,.8,r);
 a*=C.a;s=vec4(C.rgb*a,a);}`;

  function programme(gl, sv, sf) {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, sv], [gl.FRAGMENT_SHADER, sf]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nom = gl.getActiveUniform(p, i).name; U[nom] = gl.getUniformLocation(p, nom); }
    return { p, U };
  }

  // --- Le dessin du tapis et de la jupe du ring (canvas 2D, puis textures) ---
  function dessinTapis() {
    const T = 1024, c = document.createElement("canvas"); c.width = c.height = T;
    const g = c.getContext("2d"), u = T / 10;
    g.fillStyle = "#46b3a8"; g.fillRect(0, 0, T, T);
    // Les bandes concentriques : ce sont les bords qui tomberont l'un après l'autre.
    ["#3ba398", "#52bdb1", "#6accbf", "#f3dfae"].forEach((k, i) => { const m = i * 1.25 * u; g.fillStyle = k; g.fillRect(m, m, T - 2 * m, T - 2 * m); });
    g.strokeStyle = "#fff6e3"; g.lineWidth = 7;
    for (const i of [1, 2]) { const m = i * 1.25 * u; g.strokeRect(m, m, T - 2 * m, T - 2 * m); }
    g.fillStyle = "#fff6e3";
    for (const [x, y] of [[1.9, 1.9], [8.1, 1.9], [1.9, 8.1], [8.1, 8.1]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = (k % 2 ? 0.2 : 0.46) * u; g.lineTo(x * u + Math.cos(a) * r, y * u + Math.sin(a) * r); } g.fill(); }
    // Le poids au centre.
    const x = T / 2, y = T / 2 + 14;
    g.fillStyle = "#e23a28"; g.beginPath(); g.arc(x, T / 2, 1.18 * u, 0, 7); g.fill();
    g.strokeStyle = "#2b0f2e"; g.lineWidth = 20; g.beginPath(); g.arc(x, y - 44, 27, Math.PI * 0.85, Math.PI * 2.15); g.stroke();
    g.fillStyle = "#2b0f2e"; g.beginPath(); g.arc(x, y + 14, 56, 0, 7); g.fill();
    g.fillStyle = "#ffcf33"; g.font = "54px 'Bowlby One', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KG", x, y + 18);
    return c;
  }
  function dessinJupe() {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 133;
    const g = c.getContext("2d");
    g.fillStyle = "#dc3726"; g.fillRect(0, 0, 1024, 133);
    g.fillStyle = "#ffcf33"; g.fillRect(0, 0, 1024, 14);
    g.fillStyle = "#fff4e0"; g.font = "72px 'Bowlby One', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("LE POIDS LOURD", 512, 74);
    for (const x of [70, 954]) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 14 : 34; g.lineTo(x + Math.cos(a) * r, 74 + Math.sin(a) * r); } g.fill(); }
    return c;
  }

  // --- Les objets et le décor, en formes simples ---
  const P = { rouge: hex("#e23a28"), jaune: hex("#ffcf33"), blanc: hex("#fff4e0"), prune: hex("#3a1440"), nuit: hex("#220b2a"), acier: hex("#b9c2cf"), turquoise: hex("#3fb8ad"), brun: hex("#c5743a"), os: hex("#fff1dc"), encre: hex("#2b0f2e") };
  const formes = {
    tuile: () => atelier().boite(translation(0, -0.65, 0), R.TUILE - 0.006, 1.3, R.TUILE - 0.006, 0.03, P.blanc, 1).fin(),
    poteau: () => atelier().tube(ID, [[0, -1.3, 0], [0, 0, 0], [0, 1.5, 0]], 0.085, P.acier, 10).boite(translation(0, 0.8, 0), 0.32, 1.12, 0.32, 0.12, P.rouge, 3).boule(translation(0, 1.6, 0), 0.15, 0.15, 0.15, P.jaune).fin(),
    chaise: () => {
      const f = atelier(), a = P.acier, r = hex("#3c6fe0");
      for (const s of [-1, 1]) f.tube(ID, [[s * 0.27, 0, 0.26], [s * 0.27, 0.45, -0.08], [s * 0.27, 1.05, -0.26]], 0.035, a, 7).tube(ID, [[s * 0.23, 0, -0.28], [s * 0.23, 0.46, 0.2]], 0.035, a, 7);
      return f.boite(translation(0, 0.48, 0.04), 0.54, 0.09, 0.46, 0.04, r).boite(mul(translation(0, 0.88, -0.21), tourX(-0.28)), 0.56, 0.32, 0.08, 0.035, r).fin();
    },
    banane: () => {
      const f = atelier(), j = hex("#ffd83a");
      f.boule(translation(0, 0.13, 0), 0.13, 0.13, 0.13, j).tube(ID, [[0, 0.2, 0], [0.02, 0.34, 0]], 0.045, hex("#7a5a1c"), 7);
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.4, c = Math.cos(a), s = Math.sin(a); f.tube(ID, [0, 0.35, 0.7, 1].map((u) => [c * (0.06 + 0.42 * u), 0.17 - 0.13 * u * u + 0.05 * Math.sin(u * 3), s * (0.06 + 0.42 * u)]), (u) => 0.1 * (1 - u * 0.65), k % 2 ? j : hex("#ffe880"), 8); }
      return f.fin();
    },
    poulet: () => atelier().boule(mul(translation(0, 0.3, 0), tourX(0.2)), 0.28, 0.24, 0.36, P.brun, 16, 12).tube(ID, [[0.18, 0.28, 0.16], [0.24, 0.42, 0.38]], (u) => 0.15 - 0.06 * u, hex("#b8652e"), 9).tube(ID, [[-0.18, 0.28, 0.16], [-0.24, 0.42, 0.38]], (u) => 0.15 - 0.06 * u, hex("#b8652e"), 9)
      .tube(ID, [[0.24, 0.42, 0.4], [0.27, 0.5, 0.52]], 0.045, P.os, 7).tube(ID, [[-0.24, 0.42, 0.4], [-0.27, 0.5, 0.52]], 0.045, P.os, 7).boule(translation(0.28, 0.3, -0.05), 0.09, 0.14, 0.18, hex("#b8652e")).boule(translation(-0.28, 0.3, -0.05), 0.09, 0.14, 0.18, hex("#b8652e")).boite(translation(0, 0.04, 0.05), 0.75, 0.06, 0.95, 0.03, P.blanc).fin(),
    ceinture: () => {
      const f = atelier(), pts = []; for (let k = 0; k <= 24; k++) { const a = -2.2 + (k / 24) * 4.4; pts.push([Math.sin(a) * 0.62, 0, Math.cos(a) * 0.4 - 0.1]); }
      for (const y of [-0.09, 0, 0.09]) f.tube(translation(0, y, 0), pts, 0.065, P.encre, 7);
      return f.boule(translation(0, 0, 0.36), 0.32, 0.25, 0.07, P.jaune, 20, 12).boule(translation(0, 0, 0.41), 0.17, 0.14, 0.05, P.rouge, 16, 10).boule(translation(0.42, 0, 0.23), 0.13, 0.13, 0.07, P.jaune).boule(translation(-0.42, 0, 0.23), 0.13, 0.13, 0.07, P.jaune).fin();
    },
    cercle: () => atelier().couronne(ID, 0.8, 1, 0, [1, 1, 1], 40).fin(),
    fleche: () => atelier().facette(ID, [[-0.16, 0, 0], [-0.16, 0, 0.7], [0.16, 0, 0.7], [0.16, 0, 0]], [1, 1, 1]).facette(ID, [[-0.36, 0, 0.66], [0, 0, 1], [0.36, 0, 0.66]], [1, 1, 1]).fin(),
    pointe: () => atelier().tube(ID, [[0, 0, 0], [0, 0.34, 0]], (u) => 0.02 + u * 0.2, P.jaune, 10).fin(),
    faisceau: () => atelier().tube(ID, [[0, 0, 0], [0, -1, 0]], (u) => 0.02 + u * 0.24, [1, 1, 1], 20).fin(),
    salle: () => {
      const f = atelier();
      f.couronne(ID, 0, 30, R.SOL, hex("#54244f"), 64);
      for (let i = 0; i < 7; i++) f.couronne(ID, 9.3 + i * 1.15, 9.3 + (i + 1) * 1.15, R.SOL + 0.15 + i * 0.42, P.nuit, 48).couronne(ID, 9.3 + i * 1.15, 9.3 + i * 1.15, R.SOL - 0.27 + i * 0.42, P.nuit, 48, R.SOL + 0.15 + i * 0.42);
      for (let k = 0; k < 36; k++) { const a = (k / 36) * 2 * Math.PI; f.boite(suite(tourY(a), translation(0, R.SOL + 0.42, 8.75)), 1.42, 0.84, 0.16, 0.07, k % 3 === 0 ? P.jaune : k % 3 === 1 ? P.rouge : P.turquoise, 1); }
      return f.fin();
    },
    /** Le portique des projecteurs : montré seulement quand la caméra descend, sinon il barrerait le ring. */
    portique: () => {
      const f = atelier();
      for (const s of [-1, 1]) f.tube(ID, [[s * 7, 7.4, -7], [s * 7, 7.4, 7]], 0.1, hex("#6b4a72"), 6).tube(ID, [[-7, 7.4, s * 7], [7, 7.4, s * 7]], 0.1, hex("#6b4a72"), 6);
      return f.fin();
    },
    spectateur: () => {
      // rouge > .5 : peau ; bleu > .95 : bras (levés quand le public s'excite)
      const f = atelier(), corps = [0, 0, 0], peau = [1, 0, 0], bras = [0, 0, 1];
      f.boule(translation(0, 0.42, 0), 0.32, 0.46, 0.25, corps, 9, 6).boule(translation(0, 1.05, 0), 0.25, 0.26, 0.25, peau, 10, 7);
      for (const s of [-1, 1]) f.boule(mul(translation(s * 0.38, 0.95, 0.04), tourZ(-s * 0.25)), 0.075, 0.36, 0.075, bras, 5, 4);
      return f.fin();
    },
  };

  function creer(toile) {
    const gl = toile.getContext("webgl2", { alpha: false, antialias: true, stencil: true, powerPreference: "high-performance" });
    if (!gl || typeof DecompressionStream === "undefined") return null;
    const figs = window.Figurines.creer(gl);
    const solide = programme(gl, S_SOLIDE, P_SOLIDE), foule = programme(gl, S_FOULE, P_FOULE), grain = programme(gl, S_GRAIN, P_GRAIN);

    const maille = (f, dyn) => {
      const vao = gl.createVertexArray(), vb = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, f.v, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, k * 12); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f.idx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      return { vao, vb, nb: f.idx.length };
    };
    const M = {};
    for (const k in formes) M[k] = maille(formes[k]());

    // Le public : une seule forme, répétée.
    const places = [];
    for (let i = 0; i < 7; i++) { const r = 9.85 + i * 1.15, n = Math.floor((2 * Math.PI * r) / 0.92); for (let k = 0; k < n; k++) { const a = ((k + (i % 2) * 0.5) / n) * 2 * Math.PI, z = Math.cos(a) * r; if (z > 11.5) continue; places.push([Math.sin(a) * r, R.SOL + 0.15 + i * 0.42, z, 0.92 + Math.random() * 0.2]); } }
    const HABITS = ["#e2473a", "#ffb52e", "#3fb8ad", "#f07ab0", "#7a5bd0", "#f4e7d0", "#3d7de0", "#ff8a3c"].map(hex);
    const inst = new Float32Array(places.length * 8);
    places.forEach((p, i) => inst.set([...p, ...HABITS[Math.floor(Math.random() * HABITS.length)], Math.random()], i * 8));
    gl.bindVertexArray(M.spectateur.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
    for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(3 + k, 1); }
    gl.bindVertexArray(null);

    // Les étincelles, étoiles, poussières et confettis.
    const MAXG = 420, grains = [], donnees = new Float32Array(MAXG * 10), vaoG = gl.createVertexArray(), tamponG = gl.createBuffer();
    gl.bindVertexArray(vaoG);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, tamponG); gl.bufferData(gl.ARRAY_BUFFER, donnees.byteLength, gl.DYNAMIC_DRAW);
    [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); });
    gl.bindVertexArray(null);

    // Les cordes : 12 tubes recalculés à chaque image.
    const NP = 25, NC = 6, cordesV = new Float32Array(12 * NP * NC * 9), ci = [];
    for (let r = 0; r < 12; r++) for (let i = 0; i < NP - 1; i++) for (let j = 0; j < NC; j++) { const a = r * NP * NC + i * NC + j, b = r * NP * NC + i * NC + ((j + 1) % NC); ci.push(a, a + NC, b, b, a + NC, b + NC); }
    const cordes = maille({ v: cordesV, idx: new Uint32Array(ci) }, true);
    const vieillesV = new Float32Array(cordesV.length), vieilles = maille({ v: vieillesV, idx: new Uint32Array(ci) }, true);
    const TEINTES = [P.blanc, P.jaune, P.rouge], HAUTEURS = [0.42, 0.8, 1.18];

    const texture = (c, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    const peindre = () => { texture(dessinTapis(), 0); texture(dessinJupe(), 1); };
    peindre();

    const S = { modeles: {}, cam: null, vp: ID, oeil: [0, 10, 10], joie: 0.2, secousse: 0, t: 0, l: 1, h: 1, cotes: null, calme: false, dpr: 1 };

    // --- Effets ---
    const poser = (g) => { if (grains.length < MAXG) grains.push(Object.assign({ vx: 0, vy: 0, vz: 0, g: 0, rot: 0, vr: 0, forme: 0, age: 0, vie: 0.6, grandit: 0, a: 1, c: [1, 1, 1] }, g)); };
    const h = (a, b) => a + Math.random() * (b - a);
    const eclats = (x, y, z, n, force, couleurs, forme = 1) => { for (let i = 0; i < n; i++) { const a = h(0, 6.28), v = h(0.4, 1) * force; poser({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: h(0.3, 1) * force * 0.7, g: 9, taille: h(0.08, 0.2), c: couleurs[i % couleurs.length], forme, rot: h(0, 6), vr: h(-6, 6), vie: h(0.4, 0.8) }); } };
    const poussiere = (x, z, n, force) => { for (let i = 0; i < n; i++) { const a = h(0, 6.28); poser({ x: x + Math.cos(a) * 0.2, y: 0.12, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * force, vz: Math.sin(a) * force, vy: h(0.1, 0.6), taille: h(0.12, 0.25), grandit: 0.5, a: 0.5, c: [1, 0.97, 0.9], vie: h(0.35, 0.6) }); } };
    const onde = (x, z, t, c) => poser({ x, y: 0.05, z, taille: 0.2, grandit: t * 5, c, forme: 3, vie: 0.32 });
    const secouer = (f) => { if (!S.calme) S.secousse = Math.min(0.5, Math.max(S.secousse, f)); };

    function evenement(e, joueur) {
      const moi = (f) => f && f.id === joueur, V = (f) => (f.vis || (f.vis = {}));
      switch (e.type) {
        case "choc": {
          const k = Math.min(1, e.force / 9);
          eclats(e.x, e.y, e.z, 5 + Math.round(9 * k), 3 + 3 * k, [P.jaune, P.blanc, P.rouge]); onde(e.x, e.z, 0.8 + k, P.blanc);
          V(e.b).flash = 1; S.joie = Math.min(1, S.joie + 0.18 + 0.3 * k); secouer((moi(e.a) || moi(e.b) ? 0.22 : 0.07) * (0.4 + k));
          if (e.chaise) eclats(e.x, 1, e.z, 12, 5, [hex("#3c6fe0"), P.acier], 2);
          break;
        }
        case "boule": V(e.b).flash = 0.7; eclats(e.x, 0.7, e.z, 5, 3, [P.blanc, P.jaune]); secouer(0.06); break;
        case "duel": onde(e.x, e.z, 2, P.jaune); break;
        case "ruee": poussiere(e.f.x, e.f.z, 5, 1.2); break;
        case "tapis": poussiere(e.f.x, e.f.z, 7, 1.6); secouer(0.08); break;
        case "jet": S.joie = Math.min(1, S.joie + 0.35); poussiere(e.a.x, e.a.z, 5, 1); break;
        case "corde": S.cotes[e.c].casse[e.reste] = 0.001; S.cotes[e.c].osc = 0.6; eclats(e.x, 0.9, e.z, 10, 4, [P.jaune, P.blanc]); S.joie = Math.min(1, S.joie + 0.4); break;
        case "cordes": // les cordes partent avec le bord ; des neuves montent autour du ring plus petit
          vieillesV.set(cordesV); gl.bindBuffer(gl.ARRAY_BUFFER, vieilles.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vieillesV);
          S.vieilles = 0.0001; S.monte = 0; S.nbCordes = e.n; S.etape = e.etape;
          for (const c of S.cotes) { c.casse = [0, 0, 0]; c.osc = 0; }
          break;
        case "cordesTouche": S.cotes[e.c].osc = Math.min(0.5, e.v * 0.05); break;
        case "dehors": S.joie = 1; poussiere(e.x, e.z, 6, 1.4); secouer(0.16); V(e.f).sol = { x: e.x, z: e.z, t: 0 }; if (e.par) eclats(e.par.x, 1.6, e.par.z, 8, 2.5, [P.jaune]); break;
        case "tuile": poussiere(e.t.x, e.t.z, 2, 1.2); break;
        case "poulet": eclats(e.f.x, 1.4, e.f.z, 8, 2.5, [P.jaune, hex("#ff8a3c")]); break;
        case "chaise": eclats(e.f.x, 1.2, e.f.z, 6, 2, [P.acier, P.blanc]); break;
        case "glisse": eclats(e.x, 0.3, e.z, 6, 2.5, [hex("#ffd83a")]); break;
        case "libere": eclats(e.f.x, 1.5, e.f.z, 6, 3, [P.blanc]); break;
      }
    }
    const confettis = (x, z, n = 6) => { for (let i = 0; i < n; i++) poser({ x: x + h(-3, 3), y: h(4, 6), z: z + h(-2.5, 2.5), vy: h(-1.6, -0.8), vx: h(-0.4, 0.4), taille: h(0.05, 0.1), c: HABITS[Math.floor(Math.random() * 8)], forme: 2, rot: h(0, 6), vr: h(-7, 7), vie: h(2.5, 4) }); };

    function nouveau() { S.cotes = R.COTES.map(() => ({ casse: [0, 0, 0], osc: 0, ph: 0 })); S.vieilles = 0; S.monte = 1; S.nbCordes = 3; S.etape = 0; grains.length = 0; }
    nouveau();

    // --- La caméra : vise un point, à une distance, sous un angle ; `bas`/`haut` = part de l'écran prise par l'interface ---
    function camera(c, dt) {
      if (!S.cam || c.net) S.cam = Object.assign({}, c);
      const k = 1 - Math.exp(-(c.vite || 3.2) * dt), o = S.cam;
      for (const q of ["x", "y", "z", "lacet", "pente", "dist", "haut", "bas", "gauche"]) o[q] = (o[q] || 0) + ((c[q] || 0) - (o[q] || 0)) * k;
      S.secousse *= Math.exp(-9 * dt);
      const sx = S.secousse * Math.sin(S.t * 71), sy = S.secousse * Math.cos(S.t * 83);
      const fov = 0.52, f = 1 / Math.tan(fov / 2), a = S.l / S.h, pr = 0.5, lo = 70;
      const cp = Math.cos(o.pente), sp = Math.sin(o.pente), cy = Math.cos(o.lacet), sy2 = Math.sin(o.lacet);
      const av = [sy2 * cp, sp, cy * cp], dr = [cy, 0, -sy2], ha = vec(av, dr);
      const e = [0, 1, 2].map((i) => [o.x, o.y, o.z][i] + av[i] * o.dist + dr[i] * sx + ha[i] * sy);
      const vue = new Float32Array([dr[0], ha[0], av[0], 0, dr[1], ha[1], av[1], 0, dr[2], ha[2], av[2], 0, -(dr[0] * e[0] + dr[1] * e[1] + dr[2] * e[2]), -(ha[0] * e[0] + ha[1] * e[1] + ha[2] * e[2]), -(av[0] * e[0] + av[1] * e[1] + av[2] * e[2]), 1]);
      const proj = new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, -o.gauche, -(o.bas - o.haut), (pr + lo) / (pr - lo), -1, 0, 0, (2 * pr * lo) / (pr - lo), 0]);
      S.vp = mul(proj, vue); S.oeil = e; S.dr = dr; S.ha = ha; S.av = av;
      S.fov = f;
    }
    /** La distance pour que le ring (demi-largeur w) tienne dans l'écran. */
    function distance(w, pente, haut, bas) {
      const f = 1 / Math.tan(0.26), a = S.l / S.h, util = 1 - haut - bas;
      return Math.max((w * f) / a + w * Math.cos(pente), ((w * Math.sin(pente) + 0.7) * f) / util + w * Math.cos(pente) * 0.2);
    }
    function projeter(x, y, z) { const v = S.vp, w = v[3] * x + v[7] * y + v[11] * z + v[15]; return { x: ((v[0] * x + v[4] * y + v[8] * z + v[12]) / w * 0.5 + 0.5) * S.l / S.dpr, y: (0.5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) / w * 0.5) * S.h / S.dpr }; }
    /** Le point du tapis sous le doigt. */
    function viser(px, py) {
      const nx = (px * S.dpr / S.l) * 2 - 1, ny = 1 - (py * S.dpr / S.h) * 2, a = S.l / S.h, o = S.cam;
      const u = (nx - o.gauche) * a / S.fov, v = (ny - (o.bas - o.haut)) / S.fov, d = [0, 1, 2].map((i) => S.dr[i] * u + S.ha[i] * v - S.av[i]);
      if (d[1] > -0.01) return null;
      const t = -S.oeil[1] / d[1];
      return { x: S.oeil[0] + d[0] * t, z: S.oeil[2] + d[2] * t };
    }

    // --- Comment chaque figurine se tient, selon ce qui lui arrive ---
    function poser3d(f, m, dt, fin) {
      const v = f.vis || (f.vis = {}), mo = S.modeles[f.id];
      if (!mo) return null;
      const prop = window.Figurines.PROPORTIONS[f.id];
      v.gros = (v.gros || 1) + (f.gros - (v.gros || 1)) * Math.min(1, dt * 6);
      const taille = f.F.taille * v.gros * (1 + 0.12 * Math.max(0, f.gros - v.gros) * 4), H = figs.hauteur(mo, prop, taille);
      const vit = Math.hypot(f.vx, f.vz), T = S.t;
      let x = f.x, y = f.y, z = f.z, lac = f.angle, tan = 0, rou = 0, ecr = 0, jA = 0, jB = 0, sauteOmbre = false, raide = 14;
      const marche = f.pas * 4.6, amp = Math.min(0.75, vit * 0.24);
      switch (f.etat) {
        case "libre": case "recup": case "porte":
          jA = Math.sin(marche) * amp; jB = -jA; rou = Math.sin(marche) * Math.min(0.13, vit * 0.05); tan = Math.min(0.2, vit * 0.05);
          y += Math.abs(Math.cos(marche)) * Math.min(0.09, vit * 0.03);
          if (vit < 0.4) ecr = Math.sin(T * 5 + f.k) * 0.018;
          if (f.etat === "porte") { ecr -= 0.07; rou *= 1.5; }
          if (f.etat === "recup") tan = 0.28;
          break;
        case "arme": ecr = -0.1 - 0.13 * f.c; tan = -0.1 - 0.22 * f.c; jA = Math.sin(T * 24) * 0.5 * f.c; if (f.c >= 1) x += Math.sin(T * 70) * 0.025; break;
        case "ruee": tan = 0.62; jA = Math.sin(T * 34) * 0.9; jB = -jA; ecr = 0.06; raide = 30; break;
        case "sonne": if (f.jete && f.y > 0.05) { tan = (v.tan || 0) + dt * 9; raide = 999; } else { tan = -Math.min(1.25, 0.35 + vit * 0.2); rou = Math.sin(T * 9 + f.k) * 0.16; if (vit < 1.4) { tan = Math.sin(T * 7) * 0.12; } } jA = 0.4; jB = -0.3; break;
        case "glisse": tan = -0.75; jA = 0.9; jB = 0.7; break;
        case "leve": {
          const a = f.par, ma = S.modeles[a.id], Ha = ma ? figs.hauteur(ma, window.Figurines.PROPORTIONS[a.id], a.F.taille * ((a.vis && a.vis.gros) || 1)) : 1.6;
          tan = 1.5; lac = a.angle + Math.PI / 2; rou = Math.sin(T * 13) * 0.14; jA = Math.sin(T * 22) * 0.8; jB = -jA; y = Ha + 0.26 * v.gros - H / 2 + Math.sin(T * 13) * 0.03; raide = 20; break;
        }
        case "chute": tan = (v.tan || 0) - dt * 5; raide = 999; jA = Math.sin(T * 25); jB = -jA; sauteOmbre = true; break;
        case "dehors": { // il tombe au pied du ring, puis rejoint le premier rang et s'agite
          const s = v.sol || (v.sol = { x: f.x, z: f.z, t: 0 }), P0 = f.place0; s.t += dt; sauteOmbre = true;
          const u = Math.min(1, Math.max(0, (s.t - 0.7) / 1.1)), k = u * u * (3 - 2 * u);
          x = s.x + (P0.x - s.x) * k; z = s.z + (P0.z - s.z) * k; y = R.SOL + Math.sin(u * Math.PI) * 3;
          if (u <= 0) { tan = -1.35; y += 0.1; } else if (u < 1) { tan = u * 6.28; raide = 999; } else { if (v.tan > 3) v.tan -= 6.28; y += Math.abs(Math.sin(T * 5 + f.k)) * 0.35 * (0.3 + S.joie); jA = Math.sin(T * 9 + f.k) * 0.4; jB = -jA; }
          lac = Math.atan2(-x, -z); break;
        }
      }
      if (fin && f === m.vainqueur) { const s = T * 4.6, j = Math.abs(Math.sin(s)); y = f.y + j * 0.42; ecr = j < 0.25 ? -0.12 : 0.05; lac = Math.sin(T * 1.1) * 0.35; jA = Math.sin(s) * 0.5; jB = -jA; tan = 0; rou = Math.sin(s * 0.5) * 0.09; }
      const k = raide > 900 ? 1 : 1 - Math.exp(-raide * dt);
      v.tan = (v.tan || 0) + (tan - (v.tan || 0)) * k; v.rou = (v.rou || 0) + (rou - (v.rou || 0)) * Math.min(1, dt * 18); v.ecr = (v.ecr || 0) + (ecr - (v.ecr || 0)) * Math.min(1, dt * 20);
      let dl = (lac - (v.lac ?? lac)) % (2 * Math.PI); if (dl > Math.PI) dl -= 2 * Math.PI; if (dl < -Math.PI) dl += 2 * Math.PI; v.lac = (v.lac ?? lac) + dl * Math.min(1, dt * 16);
      v.flash = Math.max(0, (v.flash || 0) - dt * 6);
      const loin = Math.hypot(x, z) > 6.5 ? [0.72, 0.6, 0.74] : [1, 1, 1];
      f.haut = y + H;
      return { modele: mo, prop, x, y, z, lacet: v.lac, tangage: v.tan, roulis: v.rou, pivotY: Math.abs(v.tan) > 0.3 || f.etat === "leve" ? H * 0.5 : 0, jA, jB, ecrase: v.ecr, taille, flash: v.flash * 0.75, teinte: loin, sansOmbre: sauteOmbre || y < -0.05 };
    }

    // --- Les cordes ---
    function majCordes(m, dt) {
      const L = m.L;
      S.monte = Math.min(1, S.monte + dt / 0.55); if (S.vieilles) S.vieilles += dt;
      const monte = 1 - Math.pow(1 - S.monte, 3);
      let o = 0;
      const mettre = (x, y, z, nx, ny, nz, c) => { cordesV[o++] = x; cordesV[o++] = y; cordesV[o++] = z; cordesV[o++] = nx; cordesV[o++] = ny; cordesV[o++] = nz; cordesV[o++] = c[0]; cordesV[o++] = c[1]; cordesV[o++] = c[2]; };
      for (let c = 0; c < 4; c++) {
        const n = R.COTES[c], tx = -n.z, tz = n.x, vis = S.cotes[c], pousse = [];
        vis.osc *= Math.exp(-4.5 * dt);
        for (const f of m.lutteurs) if (f.tend[c]) { const p = f.x * n.x + f.z * n.z + f.r * 0.55 - L; if (p > 0) pousse.push([f.x * tx + f.z * tz, p]); }
        for (let r = 0; r < 3; r++) {
          if (vis.casse[r]) vis.casse[r] += dt;
          const mort = vis.casse[r];
          for (let i = 0; i < NP; i++) {
            const s = -L + (2 * L * i) / (NP - 1);
            let d = 0, y = HAUTEURS[r], a = s;
            for (const [q, p] of pousse) d = Math.max(d, p * Math.min((s + L) / Math.max(0.3, q + L), (L - s) / Math.max(0.3, L - q)));
            d += Math.sin(((s + L) / (2 * L)) * Math.PI) * vis.osc * Math.sin(S.t * 26 + r);
            if (mort) { // cassée : chaque moitié fouette puis pend à son poteau
              const u = Math.min(1, mort / 0.45), bout = Math.min(1, Math.abs(Math.abs(s) - L) / L), e = Math.sign(s) || 1;
              y = HAUTEURS[r] * (1 - u) + u * Math.max(0.05 - 1.2 * (n.z === 1 || 1 ? 1 : 0), HAUTEURS[r] - bout * 3.2);
              a = e * (L - bout * L * (1 - 0.86 * u)); d = u * (0.12 + bout * 0.35) + Math.sin(mort * 20 + bout * 5) * Math.exp(-mort * 3) * bout * 0.8;
            }
            y = r < S.nbCordes ? y - (1 - monte) * 1.8 : -4;
            const px = n.x * (L + d) + tx * a, pz = n.z * (L + d) + tz * a, ray = 0.05;
            for (let j = 0; j < NC; j++) { const g = (j / NC) * 2 * Math.PI, cn = Math.cos(g), sn = Math.sin(g); mettre(px + n.x * cn * ray, y + sn * ray, pz + n.z * cn * ray, n.x * cn, sn, n.z * cn, TEINTES[r]); }
          }
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, cordes.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cordesV);
    }

    function dessinerMaille(q, mod, opt = {}) {
      const U = solide.U;
      gl.uniformMatrix4fv(U.mod, false, mod);
      gl.uniform3fv(U.teinte, opt.teinte || [1, 1, 1]);
      gl.uniform1f(U.alpha, opt.alpha ?? 1); gl.uniform1f(U.luit, opt.luit ? 1 : 0); gl.uniform1f(U.mode, opt.mode || 0); gl.uniform1f(U.alerte, opt.alerte || 0);
      if (opt.origine) gl.uniform2f(U.origine, opt.origine[0], opt.origine[1]);
      gl.bindVertexArray(q.vao); gl.drawElements(gl.TRIANGLES, q.nb, gl.UNSIGNED_INT, 0);
    }

    function rendre(m, o) {
      const dt = o.dt;
      S.t += o.dtReel ?? dt; S.joie += ((o.joie ?? 0.22) - S.joie) * Math.min(1, dt * 0.9);
      const dpr = Math.min(window.devicePixelRatio || 1, S.net ?? 2), l = Math.round(toile.clientWidth * dpr), ha = Math.round(toile.clientHeight * dpr);
      if (toile.width !== l || toile.height !== ha) { toile.width = l; toile.height = ha; }
      S.l = l; S.h = ha; S.dpr = dpr;
      camera(o.camera, o.dtReel ?? dt);
      gl.viewport(0, 0, l, ha);
      gl.clearColor(0.1, 0.035, 0.12, 1); gl.clearStencil(0);
      gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

      const liste = [];
      for (const f of m.lutteurs) { if (o.seul && f.id !== o.seul) continue; const p = poser3d(f, m, dt, o.fin); if (p) liste.push(p); }
      majCordes(m, dt);

      // La salle, les cordes, les poteaux.
      gl.useProgram(solide.p);
      const U = solide.U;
      gl.uniformMatrix4fv(U.vp, false, S.vp); gl.uniform3fv(U.oeil, S.oeil); gl.uniform1f(U.ombre, 0); gl.uniform1i(U.tapis, 0); gl.uniform1i(U.jupe, 1);
      dessinerMaille(M.salle, ID);
      const bas = S.cam.pente < 0.42;
      if (bas) dessinerMaille(M.portique, ID);
      const coin = (t) => { const u = t.tombe, tr = t.alerte && !u && !S.calme ? 0.035 : 0; return suite(translation(t.x + Math.sin(S.t * 60 + t.i) * tr, -8 * u * u + (tr ? Math.sin(S.t * 47 + t.j) * tr : 0), t.z), tourX(u * (0.5 + (t.i % 3) * 0.3)), tourZ(u * (t.j % 2 ? 0.7 : -0.6))); };
      for (let e = 0; e <= Math.min(3, S.etape); e++) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const q = R.CORDES - R.TUILE * e, t = m.tuiles.find((t) => t.x * sx > 0 && t.z * sz > 0 && t.anneau === e && Math.abs(t.x) === Math.abs(t.z));
        if (t.tombe > 1.2) continue;
        const y = e === S.etape ? -1.8 * Math.pow(1 - S.monte, 3) : 0;
        dessinerMaille(M.poteau, suite(translation(0, y - 8 * t.tombe * t.tombe, 0), translation(sx * q, 0, sz * q), tourZ(-sx * t.tombe * 1.2)));
      }
      if (S.nbCordes) dessinerMaille(cordes, ID);
      if (S.vieilles && S.vieilles < 1.2) dessinerMaille(vieilles, translation(0, -8 * S.vieilles * S.vieilles, 0));

      // Le tapis, panneau par panneau ; il marque où les ombres ont le droit de tomber.
      gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilFunc(gl.ALWAYS, 1, 255);
      for (const t of m.tuiles) {
        if (t.tombe > 1.3) continue;
        const a = t.alerte && !t.tombe ? (S.calme || Math.sin(S.t * 5 + t.alerte * t.alerte * 4) > 0 ? 0.88 : 0.08) : t.tombe ? 0.5 : 0;
        if (t.tombe) gl.stencilFunc(gl.ALWAYS, 0, 255); else gl.stencilFunc(gl.ALWAYS, 1, 255);
        dessinerMaille(M.tuile, coin(t), { mode: 1, alerte: a, origine: [t.x, t.z] });
      }
      // Les objets et leurs ombres.
      const objs = m.objets.map((q) => [M[q.type], suite(translation(q.x, q.y + (q.pose && !S.calme ? Math.abs(Math.sin(S.t * 4 + q.n)) * 0.08 : 0), q.z), tourY(q.r + (q.pose ? S.t * 1.2 : q.t * 5)), tourX(q.pose ? 0 : q.t * 6), echelle(1.15, 1.15, 1.15))]);
      for (const f of m.lutteurs) if (f.chaise && f.etat !== "dehors" && !o.fin) objs.push([M.chaise, suite(translation(f.x, f.y, f.z), tourY(f.vis.lac), translation(0, 0.5 * f.gros, f.r + 0.22), tourX(0.5), echelle(0.85, 0.85, 0.85))]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false);
      gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      gl.uniform1f(U.ombre, 1);
      for (const [q, mod] of objs) dessinerMaille(q, mod);
      figs.dessiner(S.vp, S.oeil, liste, true);
      gl.useProgram(solide.p); gl.uniform1f(U.ombre, 0);

      // Au sol : le cercle de chacun, la flèche de charge, là où un objet va tomber.
      gl.disable(gl.STENCIL_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (!o.fin && !o.seul) for (const f of m.lutteurs) {
        if (f.etat === "dehors" || f.etat === "chute" || f.par || f.y > 0.6) continue;
        const moi = f.id === o.joueur, r = f.r * (moi ? 1.5 + Math.sin(S.t * 5) * 0.06 : 1.22), c = moi ? P.jaune : hex(COULEURS[f.id]);
        dessinerMaille(M.cercle, suite(translation(f.x, 0.02, f.z), echelle(r, 1, r)), { luit: 1, alpha: moi ? 0.95 : 0.6, teinte: c });
        if (f.etat === "arme") { const L = (1.1 + 2.3 * f.c) * (f.chaise ? 1.2 : 1); dessinerMaille(M.fleche, suite(translation(f.x, 0.025, f.z), tourY(f.angle), translation(0, 0, f.r * 1.4), echelle(1, 1, L)), { luit: 1, alpha: moi ? 0.95 : 0.55, teinte: f.c >= 1 ? P.rouge : moi ? P.jaune : [1, 0.75, 0.6] }); }
      }
      for (const q of m.objets) if (!q.pose) { const r = 0.75 - 0.35 * (q.t / q.vol); dessinerMaille(M.cercle, suite(translation(q.x1, 0.022, q.z1), echelle(r, 1, r)), { luit: 1, alpha: 0.8, teinte: P.rouge }); }
      if (o.vise) dessinerMaille(M.cercle, suite(translation(o.vise.x, 0.024, o.vise.z), echelle(0.6, 1, 0.6)), { luit: 1, alpha: 0.95, teinte: P.jaune });
      gl.disable(gl.BLEND); gl.depthMask(true);
      for (const [q, mod] of objs) dessinerMaille(q, mod);
      const moi = o.joueur && m.lutteurs.find((f) => f.id === o.joueur);
      if (moi && !o.fin && !o.seul && moi.haut) dessinerMaille(M.pointe, translation(moi.etat === "dehors" ? moi.place0.x : moi.x, (moi.etat === "dehors" ? 0.75 : moi.haut) + 0.22 + Math.sin(S.t * 5) * 0.07, moi.etat === "dehors" ? moi.place0.z : moi.z));
      if (o.fin && m.vainqueur && m.vainqueur.haut) { const v = m.vainqueur; dessinerMaille(M.ceinture, suite(translation(v.x, v.haut + 0.3, v.z), tourY(v.vis.lac), tourX(-0.15), echelle(1.25, 1.25, 1.25))); }

      // Le public.
      gl.useProgram(foule.p);
      gl.uniformMatrix4fv(foule.U.vp, false, S.vp); gl.uniform3fv(foule.U.oeil, S.oeil); gl.uniform1f(foule.U.t, S.calme ? 0 : S.t); gl.uniform1f(foule.U.joie, S.joie);
      gl.bindVertexArray(M.spectateur.vao); gl.drawElementsInstanced(gl.TRIANGLES, M.spectateur.nb, gl.UNSIGNED_INT, 0, places.length);

      figs.dessiner(S.vp, S.oeil, liste, false);

      // Projecteurs, étincelles.
      gl.enable(gl.BLEND); gl.depthMask(false);
      gl.useProgram(solide.p); gl.blendFunc(gl.ONE, gl.ONE);
      if (bas) for (const [x, z, k] of [[-7, -7, 0], [7, -7, 1], [-7, 7, 2], [7, 7, 3]]) dessinerMaille(M.faisceau, suite(translation(x, 7.4, z), tourY(Math.atan2(-x, -z)), tourX(-0.86 + (S.calme ? 0 : Math.sin(S.t * 0.8 + k * 1.7) * 0.1)), echelle(9, 12, 9)), { luit: 1, alpha: 0.016, teinte: k % 2 ? [1, 0.8, 0.5] : [1, 0.55, 0.75] });
      let n = 0;
      for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i]; g.age += dt;
        if (g.age > g.vie) { grains.splice(i, 1); continue; }
        g.vy -= g.g * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.rot += g.vr * dt; g.taille += g.grandit * dt;
        if (g.g && g.y < 0.04 && Math.max(Math.abs(g.x), Math.abs(g.z)) < 5) { g.y = 0.04; g.vy *= -0.4; g.vx *= 0.7; g.vz *= 0.7; }
        donnees.set([g.x, g.y, g.z, g.taille, g.c[0], g.c[1], g.c[2], g.a * Math.min(1, (g.vie - g.age) / (g.vie * 0.5)), g.rot, g.forme], n++ * 10);
      }
      if (n) {
        gl.useProgram(grain.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniformMatrix4fv(grain.U.vp, false, S.vp); gl.uniform3fv(grain.U.dr, S.dr); gl.uniform3fv(grain.U.ha, S.ha);
        gl.bindVertexArray(vaoG); gl.bindBuffer(gl.ARRAY_BUFFER, tamponG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, donnees, 0, n * 10);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    }

    /** L'image d'un objet, pour les boutons (dessinée une fois au chargement). */
    function vignette(type, fond) {
      const T = 128, sauve = S.cam, l = S.l, h = S.h, t = S.t; toile.width = toile.height = T; S.l = S.h = T; S.cam = null;
      camera({ x: 0, y: type === "chaise" ? 0.55 : 0.24, z: 0, lacet: 0.5, pente: 0.5, dist: type === "chaise" ? 2.9 : 2.1 }, 0);
      gl.viewport(0, 0, T, T); gl.clearColor(...hex(fond), 1); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(solide.p); gl.uniformMatrix4fv(solide.U.vp, false, S.vp); gl.uniform3fv(solide.U.oeil, S.oeil); gl.uniform1f(solide.U.ombre, 0);
      dessinerMaille(M[type], ID);
      const u = toile.toDataURL("image/png"); S.cam = sauve; S.l = l; S.h = h; S.t = t; return u;
    }

    return { S, gl, vignette, rendre, evenement, confettis, nouveau, distance, projeter, viser, peindre, charger: async (id, b64) => { S.modeles[id] = await figs.charger(b64); }, hauteur: (id) => figs.hauteur(S.modeles[id], window.Figurines.PROPORTIONS[id], R.FICHES[id].taille) };
  }

  window.Scene = { creer, COULEURS };
})();
