// Les figurines tête nue, pour les chapeaux : le Roi gobelin sans couronne (crâne refermé), le Rat et l'Ours sans oreilles, L'IA sans antenne,
// les cheveux aplatis et le maillet écarté. Les sculptures du site ne sont pas modifiées : on en travaille une copie.
//   node tetes-nues.mjs [gobelin coureur ours fee]   → figurines/<id>-nu.corps     (2 à 10 minutes chacune sans carte graphique)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { BAZAR, FIGURINES, RACINE } from "./commun.mjs";

/** Remplace un morceau, ou retire les lignes qui suivent une note (`["// note", nombre de lignes]`). */
const RETOUCHES = {
  gobelin: [["// couronne", 2]],
  coureur: [["// oreilles de souris", 1]],
  ours: [["ca=smin(ca,smax(length(q-vec3(.42,1.93,-.06))-.185,abs(p.z+.06)-.09,.06),.06);", ""], ["U(h,ell(q-vec3(.42,1.93,.02),vec3(.115,.115,.035)),4);", ""]],
  fee: [
    ["// antenne (", 1],
    ["m.xy=rot(.12)*m.xy;", "m.xy=rot(-.62)*m.xy;"],
    ["ch=smax(ch,fr-p.y,.04);", "ch=smax(ch,fr-p.y,.04);ch=smax(ch,length(p.xz+vec2(0,.03))-mix(.47,.62,smoothstep(1.85,1.6,p.y)),.08);"],
    ["float te=box(p-vec3(0,1.45,0),vec3(.47,.4,.33),.15);", "float te=box(p-vec3(0,1.45,0),vec3(.47,.4,.33),.15);te=smax(te,length(p.xz)-mix(.44,.6,smoothstep(1.85,1.65,p.y)),.06);"],
    ["rc(q,vec3(.46,1.74,.05),vec3(.56,1.36,.02),.1,.1)", "rc(q,vec3(.45,1.56,.05),vec3(.56,1.3,.02),.08,.1)"],
    ["vec3(.56,1.36,.02),vec3(.6,1.06,.08),.1,.03", "vec3(.56,1.3,.02),vec3(.6,1.06,.08),.1,.03"],
  ],
};
const copie = "/tmp/bazar/tetes-nues", la = path.join(copie, "docs/design/comptoir/figurines"), visages = path.join(copie, "docs/design/expressions"), sortie = path.join(BAZAR, "figurines");
fs.rmSync(copie, { recursive: true, force: true });
for (const d of [la, visages, sortie]) fs.mkdirSync(d, { recursive: true });
fs.symlinkSync(path.join(RACINE, "node_modules"), path.join(copie, "node_modules"));
for (const f of fs.readdirSync(FIGURINES)) if (/\.(mjs|js|html|glsl)$/.test(f)) fs.copyFileSync(path.join(FIGURINES, f), path.join(la, f));
fs.copyFileSync(path.join(RACINE, "docs/design/expressions/nus.mjs"), path.join(visages, "nus.mjs"));

for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RETOUCHES)) {
  const f = path.join(la, `${id}.glsl`);
  let src = fs.readFileSync(f, "utf8");
  for (const [quoi, par] of RETOUCHES[id]) {
    if (!src.includes(quoi)) throw new Error(`${id} : « ${quoi} » introuvable, la sculpture du site a changé`);
    if (typeof par === "string") src = src.replace(quoi, par);
    else { const l = src.split("\n"), i = l.findIndex((x) => x.includes(quoi)); l.splice(i, par + 1); src = l.join("\n"); }
  }
  fs.writeFileSync(f, src);
  execFileSync("node", [path.join(visages, "nus.mjs"), id], { stdio: "inherit", env: { ...process.env, SORTIE: copie, CHEMIN_CHROMIUM: process.env.CHEMIN_CHROMIUM ?? (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : "") } });
  fs.copyFileSync(path.join(copie, `${id}.corps`), path.join(sortie, `${id}-nu.corps`));
}
