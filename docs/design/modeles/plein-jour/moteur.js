// Le moteur des décors en plein jour : un soleil et ses ombres portées, un ciel, de la brume au loin, les volumes de
// briques.js, des panneaux écrits (enseignes, étiquettes) et les figurines du site. WebGL direct, aucune bibliothèque.
"use strict";
(function () {
  // --- Petites matrices (colonnes) ---
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3]; return o; };
  const translation = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const echelle = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const tourX = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const tourY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const tourZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const suite = (...m) => m.reduce(mul);
  const appliquer = (M, [x, y, z]) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
  const norme = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sca = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const regarder = (oeil, cible) => {
    const z = norme([oeil[0] - cible[0], oeil[1] - cible[1], oeil[2] - cible[2]]), x = norme(croix([0, 1, 0], z)), y = croix(z, x);
    return { x, y, z, M: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -sca(x, oeil), -sca(y, oeil), -sca(z, oeil), 1]) };
  };
  const ID = translation(0, 0, 0);

  const FIN = `vec3 fin(vec3 c){c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}`;
  const OMBRE = `float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.07,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0009;const float d=1.3/2048.;float r=texture(carte,u);
 r+=texture(carte,u+vec3(d,d*.4,0));r+=texture(carte,u+vec3(-d,-d*.4,0));r+=texture(carte,u+vec3(-d*.4,d,0));r+=texture(carte,u+vec3(d*.4,-d,0));r+=texture(carte,u+vec3(d*1.6,-d*1.6,0));r+=texture(carte,u+vec3(-d*1.6,d*1.6,0));return r/7.;}`;
  const LUMIERE = `uniform vec3 oeil,soleil,cSoleil,ciel,sol,brume;uniform float densite,debut;uniform mat4 LVP;uniform sampler2DShadow carte;${FIN}${OMBRE}
vec3 eclairer(vec3 a,vec3 n,vec3 W,float brille,float ao){vec3 v=normalize(oeil-W);float nl=max(dot(n,soleil),0.),o=nl>0.?aLOmbre(W,n):0.;
 vec3 L=cSoleil*nl*o+mix(sol,ciel,n.y*.5+.5)*ao;float f=pow(1.-max(dot(n,v),0.),4.);vec3 h=normalize(v+soleil);
 return a*L+(cSoleil*pow(max(dot(n,h),0.),mix(14.,90.,brille))*o*.4+ciel*f*.7)*brille*ao;}
vec3 loin(vec3 c,vec3 W){return mix(brume,c,exp(-max(length(W-oeil)-debut,0.)*densite));}`;
  const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;out vec3 W,N;out vec4 C,E;void main(){vec4 w=M*vec4(p,1);W=w.xyz;N=mat3(M)*n.xyz;C=c;E=e;gl_Position=VP*w;}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W,N;in vec4 C,E;out vec4 s;uniform vec4 teinte;${LUMIERE}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),a=C.rgb*C.rgb*mix(vec3(1),teinte.rgb,teinte.a);vec3 c=eclairer(a,n,W,C.a,E.g)+a*E.r*2.6;s=vec4(fin(loin(c,W)),1);}`;
  const FS_VIDE = `#version 300 es
precision mediump float;void main(){}`;
  // Un panneau écrit : un rectangle de 1 sur 1 posé par sa matrice, sa face vers +z.
  const VS_P = `#version 300 es
uniform mat4 VP,M;out vec2 u;out vec3 W,N;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);u=vec2(q.x,1.-q.y);vec4 w=M*vec4(q-.5,0,1);W=w.xyz;N=normalize(mat3(M)*vec3(0,0,1));gl_Position=VP*w;}`;
  const FS_P = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 u;in vec3 W,N;out vec4 s;uniform sampler2D image;uniform float opacite,propre;${LUMIERE}
void main(){vec4 t=texture(image,u);if(t.a*opacite<.02)discard;vec3 a=pow(t.rgb/max(t.a,.001),vec3(2.2));vec3 c=mix(eclairer(a,N,W,.12,1.),a*1.35,propre);s=vec4(fin(loin(c,W)),t.a*opacite);}`;
  // Confettis, boulons, débris : la même petite pièce, posée beaucoup de fois.
  const VS_M = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;layout(location=4)in vec4 i0;layout(location=5)in vec2 i1;layout(location=6)in vec3 i2;
uniform mat4 VP;out vec3 W,N;out vec4 C,E;void main(){float a=i1.x,b=i1.y;mat3 r=mat3(cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1)*mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b));W=i0.xyz+r*p*i0.w;N=r*n.xyz;C=vec4(sqrt(i2),c.a);E=e;gl_Position=VP*vec4(W,1);}`;
  const VS_CIEL = `#version 300 es
out vec2 u;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=q*2.-1.;gl_Position=vec4(u,.99999,1);}`;
  const FS_CIEL = `#version 300 es
precision highp float;in vec2 u;out vec4 s;uniform vec3 X,Y,Z,haut,bas,sousH,soleil,cSoleil;uniform vec4 opt;uniform float t,pente;${FIN}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return bruit(p)*.5+bruit(p*2.1+3.)*.28+bruit(p*4.3+7.)*.14+bruit(p*8.7)*.08;}
void main(){vec3 d=normalize(X*(u.x*opt.x-opt.z)+Y*(u.y*opt.y-opt.w)-Z);float y=d.y;vec3 c=mix(bas,haut,pow(clamp(y*pente+.03,0.,1.),.7));c=mix(c,sousH,smoothstep(.0,-.35,y));
 float k=max(dot(d,soleil),0.);c+=cSoleil*(pow(k,900.)*3.+pow(k,40.)*.16+pow(k,6.)*.1);
 if(y>0.){vec2 q=d.xz/(y+.22)*1.1+vec2(t*.006,0.);float n=fbm(q*1.3);c=mix(c,mix(vec3(1.),cSoleil*.42,.3),smoothstep(.55,.86,n)*.5*smoothstep(.02,.3,y));}
 s=vec4(fin(c),1);}`;

  function creer(toile) {
    const gl = toile.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl || typeof DecompressionStream === "undefined") return null;
    const programme = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0, nb = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < nb; i++) { const nom = gl.getActiveUniform(p, i).name; u[nom] = gl.getUniformLocation(p, nom); }
      return { p, u };
    };
    const P = { decor: programme(VS, FS), ombre: programme(VS, FS_VIDE), panneau: programme(VS_P, FS_P), multi: programme(VS_M, FS), ciel: programme(VS_CIEL, FS_CIEL) };
    const figs = Figurines.creer(gl), vide = gl.createVertexArray();

    // La carte des ombres
    const TO = 2048, carte = gl.createTexture(), cadre = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, carte); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TO, TO);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadre); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, carte, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const tampon = (d, cible = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(cible, b); gl.bufferData(cible, d, gl.STATIC_DRAW); return b; };
    function champs() {
      [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20]].forEach(([i, nb, type, n, d]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, nb, type, n, 24, d); });
    }
    function mailler(m) {
      const { sommets, indices } = m.emballer(), vao = gl.createVertexArray();
      gl.bindVertexArray(vao); tampon(sommets); champs(); tampon(indices, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
      return { vao, nb: indices.length };
    }
    // Les petites pièces : une boîte plate, un tampon réécrit à chaque image.
    const MAX = 420, pieces = new Float32Array(MAX * 9), petite = new Briques.Maille(); petite.peindre("#ffffff", { brille: 0.3 }).boite(0, 0, 0, 0.5, 0.32, 0.09, 0.03, "");
    const vPieces = gl.createVertexArray(), bPieces = gl.createBuffer(); let nbPiece = 0;
    { const { sommets, indices } = petite.emballer(); gl.bindVertexArray(vPieces); tampon(sommets); champs(); tampon(indices, gl.ELEMENT_ARRAY_BUFFER); nbPiece = indices.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, bPieces); gl.bufferData(gl.ARRAY_BUFFER, pieces.byteLength, gl.DYNAMIC_DRAW);
      [[4, 4, 0], [5, 2, 16], [6, 3, 24]].forEach(([i, nb, d]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, nb, gl.FLOAT, false, 36, d); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); }

    /** Un panneau écrit : on dessine dans p.g (un contexte 2D de l sur h), puis p.maj(). */
    function panneau(l, h) {
      const c = document.createElement("canvas"); c.width = l; c.height = h; const g = c.getContext("2d"), tex = gl.createTexture();
      const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      const maj = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); };
      return { g, l, h, tex, maj };
    }

    let VP = ID, L = 1, H = 1, oeil = [0, 0, 10];
    /**
     * La caméra : elle montre au moins demiL sur demiH autour de `cible`, dans la place laissée par `marges` (haut, droite, bas,
     * gauche, en pixels) aux textes de l'écran. lacet et pente la font tourner autour de la cible.
     */
    function cadrer(v) {
      const [mh, md, mb, mg] = v.marges || [0, 0, 0, 0], lu = Math.max(60, L - mg - md), hu = Math.max(60, H - mh - mb), k = Math.min(lu / (2 * v.demiL), hu / (2 * v.demiH));
      const fov = v.fov || 0.5, ty = Math.tan(fov / 2), tx = (ty * L) / H, D = H / 2 / k / ty, c = Math.cos(v.pente), d = [Math.sin(v.lacet) * c, Math.sin(v.pente), Math.cos(v.lacet) * c];
      oeil = [v.cible[0] + d[0] * D, v.cible[1] + d[1] * D, v.cible[2] + d[2] * D];
      const V = regarder(oeil, v.cible), dx = (mg - md) / L, dy = (mb - mh) / H, pres = Math.max(0.3, D * 0.06), loin = 420;
      const proj = new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, -dx, -dy, (loin + pres) / (pres - loin), -1, 0, 0, (2 * loin * pres) / (pres - loin), 0]);
      VP = mul(proj, V.M);
      return { V, tx, ty, dx: dx * tx, dy: dy * ty, k, D };
    }
    /** Un point de la scène, en pixels de l'écran. */
    const projeter = ([x, y, z]) => { const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; return { x: ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * 0.5 + 0.5) * L, y: (0.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * 0.5) * H, devant: w > 0 }; };

    function taille(l, h, finesse) { L = l; H = h; const a = Math.round(l * finesse), b = Math.round(h * finesse); if (toile.width !== a || toile.height !== b) { toile.width = a; toile.height = b; } }

    // s : { vue, amb, objets: [{ maille, M, teinte }], figurines, panneaux: [{ p, M, opacite, propre }], pieces: [{ x, y, z, e, a, b, c }], ombre: { centre, rayon }, t }
    function rendre(s) {
      const cam = cadrer(s.vue), A = s.amb, so = norme(A.soleil), oc = s.ombre.centre, R = s.ombre.rayon, prof = s.ombre.prof || 60;
      const VL = regarder([oc[0] + so[0] * prof, oc[1] + so[1] * prof, oc[2] + so[2] * prof], oc), LVP = mul(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / prof, 0, 0, 0, -1, 1]), VL.M);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      // 1. les ombres
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cadre); gl.viewport(0, 0, TO, TO); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      gl.useProgram(P.ombre.p); gl.uniformMatrix4fv(P.ombre.u.VP, false, LVP);
      for (const o of s.objets) { if (o.sansOmbre) continue; gl.uniformMatrix4fv(P.ombre.u.M, false, o.M || ID); gl.bindVertexArray(o.maille.vao); gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0); }
      figs.dessiner(LVP, oeil, s.figurines, true);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, carte);
      const lumiere = (u) => { gl.uniform3fv(u.oeil, oeil); gl.uniform3fv(u.soleil, so); gl.uniform3fv(u.cSoleil, A.cSoleil); gl.uniform3fv(u.ciel, A.ciel); gl.uniform3fv(u.sol, A.sol); gl.uniform3fv(u.brume, A.brume); gl.uniform1f(u.densite, A.densite); gl.uniform1f(u.debut, cam.D); gl.uniformMatrix4fv(u.LVP, false, LVP); gl.uniform1i(u.carte, 0); gl.uniformMatrix4fv(u.VP, false, VP); };
      // 2. le décor, les pièces, les figurines
      gl.useProgram(P.decor.p); lumiere(P.decor.u);
      for (const o of s.objets) { gl.uniformMatrix4fv(P.decor.u.M, false, o.M || ID); gl.uniform4fv(P.decor.u.teinte, o.teinte || [1, 1, 1, 0]); gl.bindVertexArray(o.maille.vao); gl.drawElements(gl.TRIANGLES, o.maille.nb, gl.UNSIGNED_INT, 0); }
      const nb = Math.min(MAX, (s.pieces || []).length);
      if (nb) {
        for (let i = 0; i < nb; i++) { const q = s.pieces[i]; pieces.set([q.x, q.y, q.z, q.e, q.a, q.b, q.c[0], q.c[1], q.c[2]], i * 9); }
        gl.bindVertexArray(vPieces); gl.bindBuffer(gl.ARRAY_BUFFER, bPieces); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pieces, 0, nb * 9);
        gl.useProgram(P.multi.p); lumiere(P.multi.u); gl.uniform4f(P.multi.u.teinte, 1, 1, 1, 0); gl.drawElementsInstanced(gl.TRIANGLES, nbPiece, gl.UNSIGNED_INT, 0, nb);
      }
      figs.dessiner(VP, oeil, s.figurines, false, { brume: A.brume, densite: A.densite, debut: cam.D, LVP });
      // 3. le ciel, puis les panneaux
      gl.depthFunc(gl.LEQUAL); gl.useProgram(P.ciel.p); const c = P.ciel.u; gl.uniform3fv(c.X, cam.V.x); gl.uniform3fv(c.Y, cam.V.y); gl.uniform3fv(c.Z, cam.V.z); gl.uniform4f(c.opt, cam.tx, cam.ty, cam.dx, cam.dy);
      gl.uniform3fv(c.haut, A.haut); gl.uniform3fv(c.bas, A.bas); gl.uniform3fv(c.sousH, A.brume); gl.uniform3fv(c.soleil, so); gl.uniform3fv(c.cSoleil, A.cSoleil); gl.uniform1f(c.t, s.t || 0); gl.uniform1f(c.pente, A.montee || 1.7); gl.bindVertexArray(vide); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (s.panneaux && s.panneaux.length) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.panneau.p); lumiere(P.panneau.u); gl.uniform1i(P.panneau.u.image, 1);
        for (const q of s.panneaux) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.p.tex); gl.uniformMatrix4fv(P.panneau.u.M, false, q.M); gl.uniform1f(P.panneau.u.opacite, q.opacite ?? 1); gl.uniform1f(P.panneau.u.propre, q.propre || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.activeTexture(gl.TEXTURE0); gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null);
    }
    return { gl, mailler, panneau, rendre, projeter, cadrer, taille, charger: figs.charger, hauteur: figs.hauteur };
  }

  /** Écrire un texte au centre d'une boîte, en réduisant la taille jusqu'à ce qu'il tienne (lignes coupées aux espaces). */
  function ecrire(g, texte, { x, y, l, h, police, max, min = 12, couleur, interligne = 1.04, aligne = "center" }) {
    let lignes = [], t = max;
    for (; t >= min; t -= 2) {
      g.font = police.replace("$", t + "px"); lignes = []; let ligne = "";
      for (const mot of texte.split(" ")) { const essai = ligne ? ligne + " " + mot : mot; if (ligne && g.measureText(essai).width > l) { lignes.push(ligne); ligne = mot; } else ligne = essai; }
      lignes.push(ligne);
      if (lignes.length * t * interligne <= h && lignes.every((q) => g.measureText(q).width <= l)) break;
    }
    g.fillStyle = couleur; g.textAlign = aligne; g.textBaseline = "middle";
    const px = aligne === "left" ? x : aligne === "right" ? x + l : x + l / 2;
    lignes.forEach((q, i) => g.fillText(q, px, y + h / 2 + (i - (lignes.length - 1) / 2) * t * interligne + t * 0.04));
    return t;
  }
  const arrondi = (g, x, y, l, h, r, c) => { g.beginPath(); g.roundRect(x, y, l, h, r); g.fillStyle = c; g.fill(); };

  window.PleinJour = { creer, mul, translation, echelle, tourX, tourY, tourZ, suite, appliquer, ecrire, arrondi, ID };
})();
