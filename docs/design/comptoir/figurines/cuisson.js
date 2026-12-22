// Transforme une tête (volumes mathématiques) en vrai maillage 3D léger, avec son matériau et sa lumière.
// Chargé dans moteur.html par cuire.mjs : réutilise COMMUN et FIN.
const SANS_MAIN = FIN.slice(0, FIN.indexOf("void main()")).replace("return map(p);}", "H h=map(p);h.d=max(h.d-.0015,Z0-p.z);return h;}");
const BASE = COMMUN.replace(/layout\(location=0\)out vec4 o0;layout\(location=1\)out vec4 o1;/, "uniform float Z0,T;uniform int KE;uniform vec3 O;uniform sampler2D P,N;int K=-1;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;layout(location=2)out vec4 o2;")
  .replace("void U(inout H h,float d,int m){", "int KO=0;void U(inout H h,float d,int m){if(K>=0&&m+KO!=K)return;");
// Un personnage dans le personnage (le compagnon du randonneur) numérote ses matières à part, décalées de N à l'arrivée (a.m+N) :
// pendant qu'on le dessine, KO=N, pour que le tri par matière reconnaisse les siennes au lieu de toutes les écarter.
const IMBRIQUES = /H a=(\w+)\(([^;]*)\);U\(h,a\.d\*(\w+),a\.m\+(\d+)\);/g;
const avecImbriques = (src) => src.replace(IMBRIQUES, "KO=$4;H a=$1($2);KO=0;U(h,a.d*$3,a.m+$4);");
const MAINS = {
  // Une tranche de la grille : distance à la matière demandée.
  grille: "void main(){K=KE;vec2 u=floor(gl_FragCoord.xy);o0=vec4(scene(O+vec3(u*T,0)).d,0,0,0);}",
  // Pose chaque point sur la surface, puis donne sa normale, sa couleur et sa profondeur dans la tête entière.
  points: `vec3 no(vec3 p){vec2 e=vec2(.0012,-.0012);vec3 v=e.xyy*scene(p+e.xyy).d+e.yyx*scene(p+e.yyx).d+e.yxy*scene(p+e.yxy).d+e.xxx*scene(p+e.xxx).d;return v/max(length(v),1e-9);}
  void main(){ivec2 u=ivec2(gl_FragCoord.xy);vec4 q=texelFetch(P,u,0);K=int(q.w);vec3 p=q.xyz;for(int i=0;i<6;i++){float d=scene(p).d;p-=no(p)*clamp(d,-.01,.01);}
  vec3 n=no(p);float gl=0.;vec3 c=mat(K,p,gl);K=-1;o0=vec4(p,scene(p).d);o1=vec4(n,gl);o2=vec4(c,1);}`,
  // Lumière reçue dans chaque direction (harmoniques sphériques), ombres et rebonds compris : elle reste juste quand la tête tourne.
  lumiere: `void main(){ivec2 u=ivec2(gl_FragCoord.xy);g=uint(u.x)*1973u+uint(u.y)*9277u+uint(S)*26699u+1u;rnd();rnd();vec3 p=texelFetch(P,u,0).xyz,n=texelFetch(N,u,0).xyz,ro=p+n*.004,rd=cosd(n);float th=1.;o0=o1=o2=vec4(0);
  for(int b=0;b<4;b++){int m;vec3 h;if(!hit(ro,rd,h,m)){vec3 d=rd;o0=th*vec4(.282095,.488603*d.y,.488603*d.z,.488603*d.x);o1=th*vec4(1.092548*d.x*d.y,1.092548*d.y*d.z,.315392*(3.*d.z*d.z-1.),1.092548*d.x*d.z);o2=th*vec4(.546274*(d.x*d.x-d.y*d.y),0,0,0);return;}
  float gl=0.;th*=dot(mat(m,h,gl),vec3(.3,.5,.2));vec3 k=nor(h);ro=h+k*.004;rd=cosd(k);}}`,
};
function progCuisson(id, src, nom) {
  const cle = id + nom;
  if (progs[cle]) return progs[cle];
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}"], [gl.FRAGMENT_SHADER, BASE + avecImbriques(src) + SANS_MAIN + MAINS[nom]]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  return (progs[cle] = p);
}
function cible(w, h, n) {
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); const ts = [];
  for (let i = 0; i < n; i++) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); ts.push(t); }
  gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); gl.viewport(0, 0, w, h);
  return { lire(i) { const a = new Float32Array(w * h * 4); gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, a); return a; }, fin() { ts.forEach((t) => gl.deleteTexture(t)); gl.deleteFramebuffer(fb); } };
}
function donnees(a, w, h, unite) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.activeTexture(gl.TEXTURE7); return t; }

function grille(id, src, z0, m, o, n, pas) {
  const p = progCuisson(id, src, "grille"), c = cible(n[0], n[1], 1), u = (k) => gl.getUniformLocation(p, k), d = new Float32Array(n[0] * n[1] * n[2]);
  gl.disable(gl.BLEND); gl.useProgram(p); gl.uniform1f(u("A"), 0); gl.uniform1f(u("Z0"), z0); gl.uniform1f(u("T"), pas); gl.uniform1i(u("KE"), m);
  for (let z = 0; z < n[2]; z++) { gl.uniform3f(u("O"), o[0], o[1], o[2] + z * pas); gl.drawArrays(gl.TRIANGLES, 0, 3); const a = c.lire(0); for (let i = 0, k = z * n[0] * n[1]; i < n[0] * n[1]; i++) d[k + i] = a[i * 4]; }
  c.fin(); return d;
}
// Surface de la grille : un point par case traversée, des carrés entre cases voisines.
function surface(d, n, o, pas) {
  const [X, Y, Z] = n, id = new Int32Array(X * Y * Z).fill(-1), V = [], F = [], at = (x, y, z) => x + X * (y + Y * z);
  for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) {
    if (Math.abs(d[at(x, y, z)]) > 3 * pas) continue;
    let sx = 0, sy = 0, sz = 0, k = 0; const c = [];
    for (let i = 0; i < 8; i++) c.push(d[at(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]);
    for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { const j = i | b; if (c[i] < 0 !== c[j] < 0) { const t = c[i] / (c[i] - c[j]); sx += (i & 1) + (b === 1 ? t : 0); sy += ((i >> 1) & 1) + (b === 2 ? t : 0); sz += (i >> 2) + (b === 4 ? t : 0); k++; } }
    if (k) { id[at(x, y, z)] = V.length / 3; V.push(o[0] + (x + sx / k) * pas, o[1] + (y + sy / k) * pas, o[2] + (z + sz / k) * pas); }
  }
  for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) {
    const a = d[at(x, y, z)] < 0;
    const q = (A, B, C, D, s) => { if (A < 0 || B < 0 || C < 0 || D < 0) return; if (s) F.push(A, B, C, A, C, D); else F.push(A, C, B, A, D, C); };
    if (a !== d[at(x + 1, y, z)] < 0) q(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], a);
    if (a !== d[at(x, y + 1, z)] < 0) q(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], a);
    if (a !== d[at(x, y, z + 1)] < 0) q(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], a);
  }
  return { V: Float64Array.from(V), F: Int32Array.from(F) };
}
// Simplifie le maillage là où il est lisse, garde le détail là où il y en a (erreur quadrique).
function simplifier({ V, F }, tolerance, maxArete, ombre, nettete, teinte, couleur) {
  const n = V.length / 3, Q = new Float64Array(n * 10), T = Array.from({ length: n }, () => []), vif = new Uint8Array(F.length / 3).fill(1), version = new Uint32Array(n);
  const plan = (a, b, c) => { const ux = V[b * 3] - V[a * 3], uy = V[b * 3 + 1] - V[a * 3 + 1], uz = V[b * 3 + 2] - V[a * 3 + 2], vx = V[c * 3] - V[a * 3], vy = V[c * 3 + 1] - V[a * 3 + 1], vz = V[c * 3 + 2] - V[a * 3 + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1e-12; x /= l; y /= l; z /= l; return [x, y, z, -(x * V[a * 3] + y * V[a * 3 + 1] + z * V[a * 3 + 2])]; };
  for (let f = 0; f < vif.length; f++) { const [a, b, c] = [F[f * 3], F[f * 3 + 1], F[f * 3 + 2]], [x, y, z, w] = plan(a, b, c), q = [x * x, x * y, x * z, x * w, y * y, y * z, y * w, z * z, z * w, w * w]; for (const i of [a, b, c]) { T[i].push(f); for (let k = 0; k < 10; k++) Q[i * 10 + k] += q[k]; } }
  const tas = [], monter = (e) => { tas.push(e); let i = tas.length - 1; while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
  const tirer = () => { const r = tas[0], e = tas.pop(); if (tas.length) { tas[0] = e; let i = 0; for (;;) { let j = 2 * i + 1; if (j >= tas.length) break; if (j + 1 < tas.length && tas[j + 1][0] < tas[j][0]) j++; if (tas[i][0] <= tas[j][0]) break; [tas[i], tas[j]] = [tas[j], tas[i]]; i = j; } } return r; };
  const cout = (a, b) => { const q = []; for (let k = 0; k < 10; k++) q.push(Q[a * 10 + k] + Q[b * 10 + k]); const val = (x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; let m = null; for (const t of [0.5, 0, 1]) { const p = [0, 1, 2].map((k) => V[a * 3 + k] * (1 - t) + V[b * 3 + k] * t), c = val(...p); if (!m || c < m[0] - 1e-12) m = [c, p]; } return m; };
  const ajouter = (a, b) => { if (Math.hypot(V[a * 3] - V[b * 3], V[a * 3 + 1] - V[b * 3 + 1], V[a * 3 + 2] - V[b * 3 + 2]) > maxArete) return; const [c, p] = cout(a, b); const l = Math.hypot(V[a * 3] - V[b * 3], V[a * 3 + 1] - V[b * 3 + 1], V[a * 3 + 2] - V[b * 3 + 2]); const o = (ombre[a] - ombre[b]) * tolerance * nettete, t = couleur ? Math.hypot(teinte[a * 3] - teinte[b * 3], teinte[a * 3 + 1] - teinte[b * 3 + 1], teinte[a * 3 + 2] - teinte[b * 3 + 2]) * tolerance * couleur : 0, e = c + o * o + t * t; if (e < tolerance * tolerance) monter([e + l * l * tolerance * tolerance, a, b, version[a], version[b], p]); };
  for (let f = 0; f < vif.length; f++) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) if (F[f * 3 + i] < F[f * 3 + j]) ajouter(F[f * 3 + i], F[f * 3 + j]);
  const voisins = (a) => { const s = new Set(); for (const f of T[a]) if (vif[f]) for (let k = 0; k < 3; k++) s.add(F[f * 3 + k]); s.delete(a); return s; };
  while (tas.length) {
    const [, a, b, va, vb, p] = tirer(); if (version[a] !== va || version[b] !== vb) continue;
    const na = voisins(a), nb = voisins(b); let communs = 0; for (const v of na) if (nb.has(v)) communs++; if (communs !== 2) continue;
    let bon = true;
    for (const [i, autre] of [[a, b], [b, a]]) { if (!bon) break; for (const f of T[i]) { if (!vif[f]) continue; const t = [F[f * 3], F[f * 3 + 1], F[f * 3 + 2]]; if (t.includes(autre)) continue; const av = plan(...t), garde = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]]; V.set(p, i * 3); const ap = plan(...t); V.set(garde, i * 3); if (av[0] * ap[0] + av[1] * ap[1] + av[2] * ap[2] < 0.5) { bon = false; break; } } }
    if (!bon) continue;
    V.set(p, a * 3); for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k];
    for (const f of T[b]) { if (!vif[f]) continue; const t = [F[f * 3], F[f * 3 + 1], F[f * 3 + 2]]; if (t.includes(a)) vif[f] = 0; else { F[f * 3 + t.indexOf(b)] = a; T[a].push(f); } }
    T[a] = T[a].filter((f) => vif[f]); T[b] = []; version[a]++; version[b]++;
    for (const v of voisins(a)) ajouter(Math.min(a, v), Math.max(a, v));
  }
  const s = []; for (let f = 0; f < vif.length; f++) if (vif[f]) s.push(F[f * 3], F[f * 3 + 1], F[f * 3 + 2]);
  return { V, F: s };
}
// Pose des points sur la surface, puis calcule leur normale, leur couleur et la lumière reçue.
function eclairer(id, src, bz, entree, w, h, passes) {
  const lancer = (nom, n, tex, boucle) => { const p = progCuisson(id, src, nom), c = cible(w, h, n), u = (q) => gl.getUniformLocation(p, q); gl.useProgram(p); gl.uniform1f(u("A"), 0); gl.uniform1f(u("Z0"), bz); tex.forEach((t, i) => gl.uniform1i(u("PN"[i]), i)); boucle(u); const r = Array.from({ length: n }, (_, i) => c.lire(i)); c.fin(); return r; };
  const tP = donnees(entree, w, h, 0); gl.disable(gl.BLEND);
  const [P, N, C] = lancer("points", 3, [tP], () => gl.drawArrays(gl.TRIANGLES, 0, 3));
  const tP2 = donnees(P, w, h, 0), tN = donnees(N, w, h, 1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const L = lancer("lumiere", 3, [tP2, tN], (u) => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (let i = 0; i < passes; i++) { gl.uniform1f(u("S"), i); gl.drawArrays(gl.TRIANGLES, 0, 3); if (i % 8 === 7) gl.finish(); } });
  gl.disable(gl.BLEND); [tP, tP2, tN].forEach((t) => gl.deleteTexture(t));
  return { P, N, C, L };
}
// Un point enfoui sous un sourcil ou une bouche est dans le noir : il prend la lumière de ses voisins visibles, sinon il salit la peau autour.
function deborder(F, P, L, tours) {
  const connu = new Uint8Array(P.length / 4); for (let i = 0; i < connu.length; i++) connu[i] = P[i * 4 + 3] > -0.003 ? 1 : 0;
  for (let t = 0; t < tours; t++) {
    const somme = new Map();
    for (let f = 0; f < F.length; f += 3) for (let a = 0; a < 3; a++) { const i = F[f + a]; if (connu[i]) continue; for (let b = 1; b < 3; b++) { const j = F[f + ((a + b) % 3)]; if (!connu[j]) continue; let s = somme.get(i); if (!s) somme.set(i, (s = new Float64Array(L.length * 4 + 1))); L.forEach((l, k) => { for (let q = 0; q < 4; q++) s[k * 4 + q] += l[j * 4 + q]; }); s[L.length * 4]++; } }
    if (!somme.size) break;
    for (const [i, s] of somme) { L.forEach((l, k) => { for (let q = 0; q < 4; q++) l[i * 4 + q] = s[k * 4 + q] / s[L.length * 4]; }); connu[i] = 1; }
  }
}
// Chaque point prend la moyenne de ses voisins et de lui-même.
function lisser(F, v, tours) {
  for (let t = 0; t < tours; t++) {
    const somme = Float32Array.from(v), n = new Float32Array(v.length).fill(1);
    for (let f = 0; f < F.length; f += 3) for (let a = 0; a < 3; a++) { const i = F[f + a], j = F[f + ((a + 1) % 3)]; somme[i] += v[j]; n[i]++; somme[j] += v[i]; n[j]++; }
    v = somme.map((x, i) => x / n[i]);
  }
  return v;
}
// La lumière cuite, moyennée entre points voisins qui regardent du même côté.
function unir(F, N, L, tours) {
  for (let t = 0; t < tours; t++) {
    const somme = L.map((l) => Float32Array.from(l)), poids = new Float32Array(N.length / 4).fill(1);
    for (let f = 0; f < F.length; f += 3) for (let a = 0; a < 3; a++) {
      const i = F[f + a], j = F[f + ((a + 1) % 3)], w = Math.max(0, (N[i * 4] * N[j * 4] + N[i * 4 + 1] * N[j * 4 + 1] + N[i * 4 + 2] * N[j * 4 + 2] - 0.6) / 0.4) * 0.5;
      if (!(w > 0)) continue;
      poids[i] += w; poids[j] += w; L.forEach((l, k) => { for (let q = 0; q < 4; q++) { somme[k][i * 4 + q] += w * l[j * 4 + q]; somme[k][j * 4 + q] += w * l[i * 4 + q]; } });
    }
    L.forEach((l, k) => { for (let i = 0; i < l.length; i++) l[i] = somme[k][i] / poids[i >> 2]; });
  }
}
// Range les triangles de proche en proche : des numéros voisins se compressent bien.
function suite(tris) {
  const par = new Map(), fait = new Uint8Array(tris.length), age = new Map(), r = []; let top = 0;
  tris.forEach((t, f) => t.forEach((i) => { if (!par.has(i)) par.set(i, []); par.get(i).push(f); }));
  const recents = [];
  const poser = (f) => { fait[f] = 1; const t = tris[f]; r.push(t); for (const i of t) { if (!age.has(i)) age.set(i, top++); const k = recents.indexOf(i); if (k >= 0) recents.splice(k, 1); recents.unshift(i); } recents.length = Math.min(recents.length, 24); };
  for (let depart = 0; depart < tris.length; depart++) {
    if (fait[depart]) continue; poser(depart);
    for (;;) { let mieux = -1, note = -1; recents.forEach((i, rang) => { const libres = par.get(i).filter((f) => !fait[f]); for (const f of libres) { const connus = tris[f].filter((j) => age.has(j)).length, n = connus * 10 - rang * 0.4 - libres.length * 0.3 ; if (n > note) { note = n; mieux = f; } } }); if (mieux < 0) break; poser(mieux); }
  }
  return r;
}
async function cuireTete({ id, src, boule, tolerance, maxArete, nettete, passes, couleur = 0, matieres = 20, finesse = 0 }) {
  const [by, coupe, k] = boule, bz = coupe - 0.05, R = 1.3 / Math.min(k, 1), pos = [], mats = [], tri = [], tranches = new Set();
  for (let m = 1; m <= matieres; m++) {
    const n0 = 88, pas0 = (2 * R) / (n0 - 1), o0 = [-R, by - R, bz - 2 * pas0], d0 = grille(id, src, bz, m, o0, [n0, n0, n0], pas0), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let z = 0, i = 0; z < n0; z++) for (let y = 0; y < n0; y++) for (let x = 0; x < n0; x++, i++) if (d0[i] < pas0) { [x, y, z].forEach((v, j) => { const c = o0[j] + v * pas0; lo[j] = Math.min(lo[j], c); hi[j] = Math.max(hi[j], c); }); }
    if (lo[0] > hi[0]) continue;
    const taille = Math.max(...hi.map((h, j) => h - lo[j])) + 2 * pas0, pas = Math.min(0.006, Math.max(0.0025, taille / 100)), o = lo.map((v) => v - pas0 - pas), n = hi.map((h, j) => Math.ceil((h + pas0 - o[j]) / pas) + 3);
    const g = grille(id, src, bz, m, o, n, pas), s = surface(g, n, o, pas); if (!s.F.length) continue;
    // L'ombre sert à garder des points là où elle change : sous les sourcils, autour des lunettes.
    const ns = s.V.length / 3, ws = 1024, hs = Math.ceil(ns / ws), e = new Float32Array(ws * hs * 4); for (let i = 0; i < ns; i++) e.set([s.V[i * 3], s.V[i * 3 + 1], s.V[i * 3 + 2], m], i * 4);
    // C'est l'étape la plus longue : avec `finesse`, on calcule quatre fois moins de rayons et on lisse le grain entre voisins.
    const essais = finesse ? 40 : 160, r0 = eclairer(id, src, bz, e, ws, hs, essais); deborder(s.F, r0.P, [r0.L[0]], 40);
    let ombre = new Float32Array(ns); for (let i = 0; i < ns; i++) ombre[i] = r0.L[0][i * 4] / essais / 0.2821;
    if (finesse) ombre = lisser(s.F, ombre, 4);
    // La couleur aussi (avec `couleur`) : un col, des rayures ou un numéro de maillot ne sont faits que de couleur, sans relief à garder.
    const teinte = new Float32Array(ns * 3); if (couleur) for (let i = 0; i < ns; i++) for (let j = 0; j < 3; j++) teinte[i * 3 + j] = Math.sqrt(Math.max(0, r0.C[i * 4 + j]));
    // Avec `finesse`, une pièce petite (boucle, lacets) ou mince (numéro, rayures, biais) est moins simplifiée qu'une grande : sinon elle fond.
    let juste = tolerance;
    if (finesse) { let dedans = 0; for (const v of g) if (v < 0) dedans++; juste *= Math.min(1, Math.max(0.3, Math.min(taille / finesse, (dedans * pas) / ns / 0.045))); }
    const { V, F } = simplifier(s, juste, maxArete, ombre, nettete, teinte, couleur), neuf = new Map();
    // Le modèle déborde un peu derrière : on le tranche net, sinon le bord de la face est dentelé.
    const point = (v) => { if (!neuf.has(v)) { neuf.set(v, pos.length / 3); pos.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]); mats.push(m); } return neuf.get(v); };
    const bord = (a, b) => { const c = Math.min(a, b) + "/" + Math.max(a, b); if (!neuf.has(c)) { const t = (coupe - V[a * 3 + 2]) / (V[b * 3 + 2] - V[a * 3 + 2]); neuf.set(c, pos.length / 3); tranches.add(pos.length / 3); pos.push(V[a * 3] + (V[b * 3] - V[a * 3]) * t, V[a * 3 + 1] + (V[b * 3 + 1] - V[a * 3 + 1]) * t, coupe); mats.push(m); } return neuf.get(c); };
    for (let i = 0; i < F.length; i += 3) {
      const poly = []; for (let j = 0; j < 3; j++) { const a = F[i + j], b = F[i + ((j + 1) % 3)], da = V[a * 3 + 2] >= coupe, db = V[b * 3 + 2] >= coupe; if (da) poly.push(point(a)); if (da !== db) poly.push(bord(a, b)); }
      for (let j = 2; j < poly.length; j++) tri.push(poly[0], poly[j - 1], poly[j]);
    }
  }
  const nv = mats.length, w = 128, h = Math.ceil(nv / w), entree = new Float32Array(w * h * 4); for (let i = 0; i < nv; i++) entree.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], mats[i]], i * 4);
  const { P, N, C, L } = eclairer(id, src, bz, entree, w, h, passes);
  // Retire ce qui est caché à l'intérieur de la tête, puis renumérote dans l'ordre des triangles.
  const valide = (i) => Math.hypot(N[i * 4], N[i * 4 + 1], N[i * 4 + 2]) > 0.11; for (let i = 0; i < nv; i++) if (!valide(i)) N[i * 4 + 2] = 0.1;
  const cache = (i) => P[i * 4 + 3] < -0.006 || L[0][i * 4] / passes < 0.0002 || !valide(i);
  const vus = [], douteux = []; for (let f = 0; f < tri.length; f += 3) { const t = tri.slice(f, f + 3); (t.every(cache) ? douteux : vus).push(t); }
  // Un grand triangle peut avoir ses trois coins cachés et son milieu bien visible (un mollet entre le short et la chaussette) :
  // on regarde aussi en vingt-cinq endroits de sa surface avant de le jeter, et ses coins prennent la lumière de l'endroit visible.
  if (douteux.length) {
    const lieux = []; for (let i = 0; i < 6; i++) for (let j = 0; j <= 6 - i; j++) if (j < 6 && i + j) lieux.push([i / 6, j / 6, (6 - i - j) / 6]);
    const nq = douteux.length * lieux.length, wq = 512, hq = Math.ceil(nq / wq), e = new Float32Array(wq * hq * 4), essais = 64;
    douteux.forEach((t, f) => lieux.forEach((b, j) => e.set([0, 1, 2].map((k) => t.reduce((s, i, c) => s + pos[i * 3 + k] * b[c], 0)).concat(mats[t[0]]), (f * lieux.length + j) * 4)));
    const q = eclairer(id, src, bz, e, wq, hq, essais);
    douteux.forEach((t, f) => {
      const ici = lieux.map((_, j) => f * lieux.length + j).filter((i) => q.P[i * 4 + 3] > -0.003 && q.L[0][i * 4] / essais > 0.001);
      if (!ici.length) return;
      vus.push(t);
      for (const i of t) { P[i * 4 + 3] = 0; for (let l = 0; l < 3; l++) for (let k = 0; k < 4; k++) L[l][i * 4 + k] = (ici.reduce((s, x) => s + q.L[l][x * 4 + k], 0) / ici.length / essais) * passes; }
    });
  }
  const ordre = new Map(), T = []; for (const t of suite(vus)) for (const i of t) { if (!ordre.has(i)) ordre.set(i, ordre.size); T.push(ordre.get(i)); }
  const S = [...ordre.keys()]; deborder(T.map((i) => S[i]), P, L, 4);
  // Le tirage laisse du grain, qui fait des taches sur les grandes surfaces lisses : chaque point prend un peu de la lumière de ses voisins, sans franchir une arête.
  if (finesse) unir(T.map((i) => S[i]), N, L, 3);
  return { triangles: T, sommets: S.map((i) => [(P[i * 4]) / k, (P[i * 4 + 1] - by) / k, (tranches.has(i) ? 0 : Math.max(0, P[i * 4 + 2] - coupe)) / k, N[i * 4], N[i * 4 + 1], N[i * 4 + 2], C[i * 4], C[i * 4 + 1], C[i * 4 + 2], N[i * 4 + 3], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((j) => L[j >> 2][i * 4 + (j & 3)] / passes)]) };
}
