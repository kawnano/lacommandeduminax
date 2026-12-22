// Le bonnet de Noël des figurines (le PO, 18/12 : un vrai bonnet en 3D, qui suit la tête quand elle tourne).
// Le bonnet est une pièce du modèle, posée tête par tête (BONNETS) : il est cuit avec la tête, éclairé et ombré comme elle.
//
//   node noel.mjs apercu [id…]   aperçu de la tête sous quatre angles (quelques secondes par tête), dans le dossier temporaire
//   NOEL=1 node cuire.mjs        les têtes du logo        → public/bande/<id>-noel.tete
//   NOEL=1 node cuire-corps.mjs  les figurines entières   → public/bande/corps/<id>-noel.corps
//   NOEL=1 node portraits.mjs    les têtes des comptes    → public/bande/portraits/<id>-noel-<taille>.webp
// Session cloud : CHEMIN_CHROMIUM=/opt/pw-browsers/chromium.
//
// Le site les prend à la place des modèles de tous les jours pendant Noël (src/components/site/periode.ts).
// Un nouveau personnage : lui ajouter une ligne dans BONNETS, regarder l'aperçu, puis relancer les trois commandes avec son id.
import fs from "node:fs";
import path from "node:path";

const ici = import.meta.dirname;

/**
 * La place du bonnet sur chaque tête, dans les coordonnées du modèle :
 * c = centre du bord de fourrure, r = rayon du bord, ax = penché en arrière, az = penché sur le côté,
 * cote = côté où retombe la pointe (1 à droite de la figurine, -1 à gauche),
 * sans = lignes du modèle à retirer pendant Noël (le bonnet remplace la couronne du gobelin).
 */
export const BONNETS = {
  base: { c: [0, 1.66, -0.03], r: 0.47, ax: -0.3, az: 0.12, cote: 1 },
  nain: { c: [0, 1.44, -0.03], r: 0.52, ax: -0.3, az: 0.12, cote: 1 },
  gobelin: { c: [0, 1.62, -0.03], r: 0.47, ax: -0.25, az: -0.1, cote: -1, sans: ["// couronne"] },
  // Le chat blanc dort sur sa tête : c'est lui qui porte le bonnet.
  chat: { c: [-0.235, 2.075, 0.08], r: 0.14, ax: -0.15, az: 0.3, cote: -1 },
  parrain: { c: [0, 1.68, -0.02], r: 0.48, ax: -0.28, az: 0.1, cote: 1 },
  randonneur: { c: [0, 1.72, -0.04], r: 0.47, ax: -0.32, az: -0.1, cote: -1 },
  coureur: { c: [0, 1.8, -0.04], r: 0.4, ax: -0.25, az: 0.1, cote: 1 },
  gorille: { c: [0, 1.95, 0.12], r: 0.4, ax: -0.25, az: 0.1, cote: 1 },
  ours: { c: [0, 1.85, -0.05], r: 0.44, ax: -0.25, az: -0.1, cote: -1 },
  durag: { c: [0, 1.7, -0.03], r: 0.48, ax: -0.3, az: 0.12, cote: 1 },
  // Les personnages à débloquer de La lucarne (pas des membres). Le Père Noël a déjà le sien.
  rat: { c: [0, 1.66, -0.04], r: 0.44, ax: -0.3, az: 0.12, cote: 1, sans: ["// casquette à l'envers"] },
  controleur: { c: [0, 1.62, -0.03], r: 0.46, ax: -0.3, az: -0.12, cote: -1 },
  fee: { c: [0, 1.78, -0.03], r: 0.5, ax: -0.25, az: 0.1, cote: 1, sans: ["// antenne"] },
  troll: { c: [0, 1.62, -0.03], r: 0.47, ax: -0.28, az: 0.12, cote: 1, sans: ["// touffe sur le crâne"] },
  livreur: { c: [0, 1.66, -0.03], r: 0.47, ax: -0.3, az: -0.12, cote: -1, sans: ["// casquette à visière"] },
  arbitre: { c: [0, 1.66, -0.03], r: 0.47, ax: -0.3, az: 0.12, cote: 1, sans: ["// chignon"] },
  dore: { c: [0, 1.66, -0.03], r: 0.47, ax: -0.3, az: 0.12, cote: 1, sans: ["// couronne de laurier"] },
};

/** Le bonnet : un bord de fourrure, un cône de velours qui retombe sur le côté, un pompon. */
const BONNET = `
void bonnetNoel(inout H h,vec3 p,vec3 c,float r,float ax,float az,float cote){
 vec3 b=p-c;b.xy=rot(az)*b.xy;b.yz=rot(ax)*b.yz;b.x*=cote;
 float fo=length(vec2(length(b.xz)-r,b.y*.85))-r*.2;fo+=r*.016*sin(atan(b.x,b.z)*26.)*sin(b.y*60./r+1.);
 float co=rc(b,vec3(0,.05,0)*r,vec3(.08,.85,-.04)*r,.96*r,.6*r);
 co=smin(co,rc(b,vec3(.08,.85,-.04)*r,vec3(.62,1.22,-.08)*r,.6*r,.27*r),.18*r);
 co=smin(co,rc(b,vec3(.62,1.22,-.08)*r,vec3(1.05,.86,-.1)*r,.27*r,.12*r),.1*r);
 co=smax(co,-b.y-.03*r,.05*r);
 vec3 o=b-vec3(1.1,.72,-.1)*r;float po=length(o)-.21*r;po+=r*.014*sin(o.x*95./r)*sin(o.y*95./r)*sin(o.z*95./r);
 U(h,co,18);U(h,fo*.8,19);U(h,po*.8,19);}
`;
const MATIERES = "if(m==18){g=.3;return vec3(.6,.035,.03);}if(m==19){g=.2;return vec3(.92,.9,.86);}";

/** Le modèle d'un personnage, avec son bonnet de Noël. */
export function habiller(id, src = fs.readFileSync(path.join(ici, id + ".glsl"), "utf8")) {
  const b = BONNETS[id];
  if (!b) throw new Error(`${id} : pas de place pour son bonnet dans BONNETS (noel.mjs)`);
  return habillerAvec(src, b, id);
}

/** Un modèle quelconque (le Père Noël du décor, par exemple), avec un bonnet posé où on le dit. */
export function habillerAvec(src, b, id = "modèle") {
  for (const marque of b.sans ?? []) {
    // Retire la ligne marquée et les suivantes jusqu'au prochain commentaire ou à la fin de la fonction.
    const lignes = src.split("\n"), i = lignes.findIndex((l) => l.includes(marque));
    if (i < 0) throw new Error(`${id} : « ${marque} » introuvable`);
    let j = i + 1;
    while (j < lignes.length && !lignes[j].trim().startsWith("//") && !lignes[j].includes("return h;}")) j++;
    lignes.splice(i, j - i);
    src = lignes.join("\n");
  }
  const debut = src.indexOf("H map(vec3 p){"), fin = src.indexOf("return h;}", debut);
  // Le bonnet va sur la dernière ligne de la fonction : elle est gardée pour la tête seule (cuire.mjs, portraits.mjs),
  // avant la remise à l'échelle finale (h.d*=…) pour rester dans les mêmes coordonnées que la tête.
  const echelle = src.lastIndexOf("h.d*=", fin), ou = echelle > fin - 24 && echelle > src.lastIndexOf("\n", fin) ? echelle : fin;
  const appel = `bonnetNoel(h,p,vec3(${b.c.join(",")}),${b.r},${b.ax},${b.az},${b.cote}.);`;
  src = src.slice(0, ou) + appel + src.slice(ou);
  src = src.replace(/vec3 mat\(int m,vec3 p,out float g\)\{/, (m) => m + MATIERES);
  return src.slice(0, debut) + BONNET + src.slice(debut);
}

export const avecNoel = () => process.env.NOEL === "1";
export const suffixeNoel = () => (avecNoel() ? "-noel" : "");

// --- L'aperçu --------------------------------------------------------------------------------
if (import.meta.url === `file://${process.argv[1]}` && process.argv[2] === "apercu") {
  const { chromium } = await import("@playwright/test");
  const sharp = (await import("sharp")).default;
  const os = await import("node:os");
  const bande = JSON.parse(fs.readFileSync(path.join(ici, "bande.json"), "utf8"));
  const source = fs.readFileSync(path.join(ici, "cuire.mjs"), "utf8");
  const tete = new Function("fs", "path", "ici", source.slice(source.indexOf("function tete"), source.indexOf("/** Range le modèle")) + "; return tete;")(fs, path, ici);
  const ids = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(BONNETS);
  const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
  const nav = await chromium.launch({ args: gpu, ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
  const page = await nav.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => m.type() === "error" && console.error(m.text().slice(0, 400)));
  await page.goto("file://" + path.join(ici, "moteur.html"));
  const lignes = [];
  for (const id of ids) {
    const boule = bande.find((b) => b.id === id)?.boule ?? [1.42, 0, 1];
    const src = tete(id, habiller(id));
    const vues = [];
    for (const angle of [0.28, 1.4, 2.6, -0.9]) {
      const url = await page.evaluate((a) => globalThis.rendre(a), { nom: id + "-noel", src, w: 300, h: 300, n: Number(process.env.PASSES ?? 16), angle, zoom: 3.4, vue: [0.55, 7.5, boule[0] + 0.12] });
      vues.push({ input: Buffer.from(url.split(",")[1], "base64"), left: vues.length * 300, top: lignes.length * 300 });
    }
    lignes.push(...vues);
    console.log("aperçu", id);
  }
  await nav.close();
  const sortie = path.join(os.tmpdir(), `bonnets-${ids.join("-").slice(0, 60)}.png`);
  await sharp({ create: { width: 1200, height: 300 * ids.length, channels: 4, background: "#e4e8ea" } }).composite(lignes).png().toFile(sortie);
  console.log("Aperçu :", sortie);
}
