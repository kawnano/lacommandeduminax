// Regarde un décor cuit : quatre vues côte à côte dans /tmp/decors/<nom>.png.   node voir.mjs <nom> [nom…]
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ici = import.meta.dirname;
const nav = await chromium.launch({ executablePath: process.env.CHEMIN_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await nav.newPage();
page.on("console", (m) => m.text().includes("GL Driver") || console.log(m.text()));
page.on("pageerror", (e) => console.error(e.message));
await page.setContent("<canvas></canvas>");
for (const nom of process.argv.slice(2)) {
  const b64 = fs.readFileSync(path.join(ici, nom + ".decor")).toString("base64");
  const url = await page.evaluate(voir, b64);
  fs.mkdirSync("/tmp/decors", { recursive: true });
  fs.writeFileSync(`/tmp/decors/${nom}.jpg`, Buffer.from(url.split(",")[1], "base64"));
  console.log(`/tmp/decors/${nom}.jpg`);
}
await nav.close();

async function voir(b64) {
  const brut = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const lt = new DataView(o.buffer).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(o.subarray(4, 4 + lt)));
  let ou = 4 + lt;
  const n = t.n, prendre = (k) => o.subarray(ou, (ou += k));
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), L = new Float32Array(n * 3), M = new Float32Array(n * 2);
  for (let k = 0; k < 3; k++) { const b = prendre(n), h = prendre(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + (b[i] | (h[i] << 8))) & 65535; P[i * 3 + k] = t.centre[k] + ((v << 16) >> 16) / 32767 * t.echelle; } }
  const u = [prendre(n), prendre(n)].map((a) => new Int8Array(a));
  for (let i = 0; i < n; i++) { let x = u[0][i] / 127, y = u[1][i] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; const l = Math.hypot(x, y, z); N.set([x / l, y / l, z / l], i * 3); }
  for (let k = 0; k < 3; k++) { const a = prendre(n); for (let i = 0; i < n; i++) C[i * 3 + k] = (a[i] / 255) ** 2; }
  for (let k = 0; k < 3; k++) { const a = prendre(n); for (let i = 0; i < n; i++) L[i * 3 + k] = (a[i] / 255) ** 2 * t.lum; }
  for (let k = 0; k < 2; k++) { const a = prendre(n); for (let i = 0; i < n; i++) M[i * 2 + k] = a[i] / 255; }
  const I = new Uint32Array(t.ni), [a, b, c] = [prendre(t.ni), prendre(t.ni), prendre(t.ni)];
  for (let i = 0, v = 0; i < t.ni; i++) { const z = a[i] | (b[i] << 8) | (c[i] << 16); v += z & 1 ? -(z + 1) / 2 : z / 2; I[i] = v; }
  const e = prendre(t.env.l * t.env.h * 3), E = new Float32Array(t.env.l * t.env.h * 4); for (let i = 0; i < t.env.l * t.env.h; i++) for (let k = 0; k < 3; k++) E[i * 4 + k] = (e[i * 3 + k] / 255) ** 2 * t.env.max;
  if (ou !== o.length) console.log("ATTENTION : reste", o.length - ou);
  const toile = document.createElement("canvas"); toile.width = toile.height = 1100;
  const gl = toile.getContext("webgl2", { preserveDrawingBuffer: true, antialias: true });
  const p = gl.createProgram();
  for (const [g, s] of [[gl.VERTEX_SHADER, `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec3 l;layout(location=4)in vec2 m;uniform mat4 vp;out vec3 W,N,C,L;out vec2 M;void main(){W=p;N=n;C=c;L=l;M=m;gl_Position=vp*vec4(p,1);}`],
  [gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec3 W,N,C,L;in vec2 M;uniform vec3 oeil;uniform sampler2D env;out vec4 s;
vec3 miroir(vec3 d,float r){vec2 u=vec2(atan(d.x,d.z)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/3.14159265);vec3 t=vec3(0);float q=0.;for(int i=-2;i<3;i++)for(int j=-2;j<3;j++){t+=texture(env,u+vec2(i,j)*r*.06).rgb;q++;}return t/q;}
vec3 neutre(vec3 c){float s0=.8-.04,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s0)return c;float d=1.-s0,n=1.-d*d/(p+d-s0);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,n*vec3(1),g);}
void main(){vec3 n=normalize(N),v=normalize(W-oeil);if(!gl_FrontFacing&&false){s=vec4(1,0,1,1);return;}float f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 r=reflect(v,n),e=miroir(r,M.x),c;
float recu=clamp(dot(L,vec3(.33))/max(dot(C,vec3(.33)),.02)*1.4,.12,1.);
if(M.y>.9)c=C*e*mix(1.,recu,.75);else c=L*(1.-f*.5)+e*f*recu*(1.-M.x)*(M.y>.1?1.:.6);c=neutre(c);s=vec4(mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1);}`]]) { const h = gl.createShader(g); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); gl.useProgram(p); gl.enable(gl.DEPTH_TEST);
  [[P, 3], [N, 3], [C, 3], [L, 3], [M, 2]].forEach(([d, k], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, t.env.l, t.env.h, 0, gl.RGBA, gl.FLOAT, E); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  const V = t.vue, F = document.createElement("canvas"); F.width = 1600; F.height = 1180; const x2 = F.getContext("2d");
  const vues = [[V.azimut, 0, 0, 480, 640, V.hauteur], [t.limites.azimut[0], 490, 0, 480, 640, V.hauteur], [t.limites.azimut[1], 980, 0, 480, 640, V.hauteur], [V.azimut, 0, 650, 940, 529, V.hauteur], [t.limites.azimut[1], 950, 650, 640, 360, t.limites.hauteur[1]]];
  for (const [az, X, Y, l, h, ht] of vues) {
    toile.width = l; toile.height = h; gl.viewport(0, 0, l, h); gl.clearColor(1, 0, 1, 1); gl.clear(16640);
    const A = az * Math.PI / 180, H = ht * Math.PI / 180, D = l > h && ht !== V.hauteur ? t.limites.distance[1] : V.distance, dir = [Math.sin(A) * Math.cos(H), Math.sin(H), Math.cos(A) * Math.cos(H)], oe = V.cible.map((q, i) => q + dir[i] * D), r = [Math.cos(A), 0, -Math.sin(A)], up = [dir[1] * r[2] - dir[2] * r[1], dir[2] * r[0] - dir[0] * r[2], dir[0] * r[1] - dir[1] * r[0]];
    const k = V.focale / 18, w = 0.1, z = 200, dot = (q) => -(q[0] * oe[0] + q[1] * oe[1] + q[2] * oe[2]), kx = k * h / l, a1 = (z + w) / (w - z), b1 = 2 * z * w / (w - z);
    gl.uniformMatrix4fv(gl.getUniformLocation(p, "vp"), false, [kx * r[0], k * up[0], a1 * dir[0], -dir[0], kx * r[1], k * up[1], a1 * dir[1], -dir[1], kx * r[2], k * up[2], a1 * dir[2], -dir[2], kx * dot(r), k * dot(up), a1 * dot(dir) + b1, -dot(dir)]);
    gl.uniform3fv(gl.getUniformLocation(p, "oeil"), oe); gl.drawElements(gl.TRIANGLES, t.ni, gl.UNSIGNED_INT, 0);
    x2.drawImage(toile, X, Y);
  }
  // une boule grise éclairée par `sh`, et la petite image du décor
  const im = x2.createImageData(100, 100), ton = (q) => 255 * Math.min(1, Math.max(0, q)) ** (1 / 2.2); for (let j = 0; j < 100; j++) for (let i = 0; i < 100; i++) { const X = (i - 50) / 49, Y = (50 - j) / 49, q = 1 - X * X - Y * Y; if (q < 0) continue; const Z = Math.sqrt(q), B = [0.282095, 0.488603 * Y * 2 / 3, 0.488603 * Z * 2 / 3, 0.488603 * X * 2 / 3, 1.092548 * X * Y / 4, 1.092548 * Y * Z / 4, 0.315392 * (3 * Z * Z - 1) / 4, 1.092548 * X * Z / 4, 0.546274 * (X * X - Y * Y) / 4]; for (let k = 0; k < 3; k++) im.data[(j * 100 + i) * 4 + k] = ton(0.6 * B.reduce((s, b, m) => s + b * t.sh[m * 3 + k], 0)); im.data[(j * 100 + i) * 4 + 3] = 255; }
  x2.putImageData(im, 1470, 20);
  const i2 = x2.createImageData(t.env.l, t.env.h); for (let i = 0; i < t.env.l * t.env.h; i++) { for (let k = 0; k < 3; k++) i2.data[i * 4 + k] = ton(E[i * 4 + k]); i2.data[i * 4 + 3] = 255; } x2.putImageData(i2, 1465, 140);
  console.log(JSON.stringify({ n, tri: t.ni / 3, Ko: Math.round(brut.length / 1024), lum: t.lum, cle: t.cle, sh0: t.sh.slice(0, 3) }));
  return F.toDataURL("image/jpeg", 0.9);
}
