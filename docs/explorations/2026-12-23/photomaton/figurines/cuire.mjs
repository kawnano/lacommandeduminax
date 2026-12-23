// Calcule les modèles du photomaton : node cuire.mjs <nom…>, vers modeles/<nom>.corps (même format que public/bande/visages/).
// Un nom de figurine donne le corps aux bras tendus, sans visage (il est modelé en direct) ; les autres sont les mains et les accessoires.
// « bras-<figurine> » : son bras seul (« bras-coureur-g » avec son brassard).
// « -nu » à la fin (gobelin-nu, coureur-nu, ours-nu, fee-nu) : la même, tête nue, pour porter un chapeau.
// Session cloud : 3 à 6 minutes par figurine, 20 à 30 pour le nain et le randonneur, une minute ou deux par accessoire ; quatre à la fois au plus.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { articulee, BRAS, D, figurines, membre, retirer } from "./sculptures.mjs";
import { ECHELLE_MAIN, MODELES } from "./accessoires.mjs";
void ECHELLE_MAIN;

const ici = import.meta.dirname, sortie = path.join(ici, "modeles");
// Les traits à retirer, la place des têtes et les réglages sont ceux du site : on les lit dans ses propres outils.
const nus = fs.readFileSync(path.join(ici, "../../../../design/expressions/nus.mjs"), "utf8");
const { TRAITS, PLACES } = new Function(nus.slice(nus.indexOf("const YEUX"), nus.indexOf("/** Retire du modèle")) + "return {TRAITS,PLACES};")();
const reglages = fs.readFileSync(path.join(figurines, "cuire-corps.mjs"), "utf8");
const { CENTRE, COUPE, K, TOLERANCE, MAX_ARETE, NETTETE, COULEUR, FINESSE } = new Function(
  ["ECHELLE", "TOLERANCE"].map((n) => reglages.match(new RegExp(`^const ${n}.*$`, "m"))[0]).join("\n") + "\nreturn {CENTRE,COUPE,K,TOLERANCE,MAX_ARETE,NETTETE,COULEUR,FINESSE};")();
const source = fs.readFileSync(path.join(figurines, "cuire.mjs"), "utf8");
const emballer = new Function("gzipSync", "Buffer", source.slice(source.indexOf("function emballer"), source.indexOf("const nav = await")).replace("(k === 10 ? 1 : k < 14 ? 2 : 4)", "(k === 10 ? 1 : k < 14 ? 4 : 16)") + "; return emballer;")(gzipSync, Buffer);
const cuisson = fs.readFileSync(path.join(figurines, "cuisson.js"), "utf8").replace("> maxArete) return;", "> (globalThis.areteMax?.(V, a, maxArete) ?? maxArete)) return;");
if (!cuisson.includes("areteMax")) throw new Error("cuisson.js a changé : la limite des arêtes est introuvable");

const nav = await chromium.launch({ args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
fs.mkdirSync(sortie, { recursive: true });
for (const nom of process.argv.slice(2)) {
  const t = Date.now(), seul = nom.startsWith("bras-"), id = nom.replace(/^bras-|-nu$|-g$/g, ""), corps = BRAS[id], objet = MODELES[nom];
  let src = seul ? membre(id, nom.endsWith("-g")) : corps ? articulee(id, id !== nom) : objet.src;
  if (corps && !seul) for (const m of TRAITS[id]) src = retirer(src, m, id);
  const page = await nav.newPage();
  page.on("pageerror", (e) => console.error(nom, e.message.slice(0, 300)));
  await page.goto("file://" + path.join(figurines, "moteur.html"));
  await page.addScriptTag({ content: cuisson });
  const e = corps?.e ?? 1;
  try {
    const r = await page.evaluate(({ place: [e, x, y, z], bras, ...o }) => {
      // des arêtes courtes sur le visage et le long des bras : c'est là que la peau se plie
      globalThis.areteMax = (V, a, max) => {
        const X = V[a * 3], Y = V[a * 3 + 1], Z = V[a * 3 + 2];
        if (!bras) return max;
        if (!bras.seul && Math.abs((X - x) / e) < 0.42 && Math.abs((Y - y) / e - 1.33) < 0.36 && (Z - z) / e > 0.12) return 0.03 * e;
        const s = (Math.abs(X) - bras.E[0]) * bras.D[0] + (Y - bras.E[1]) * bras.D[1], b = Math.hypot(Math.abs(X) - bras.E[0] - s * bras.D[0], Y - bras.E[1] - s * bras.D[1], Z - bras.E[2]);
        return bras.seul && s > -0.12 && b < bras.r ? 0.04 : max;
      };
      return globalThis.cuireTete(o);
    }, { place: PLACES[id] ?? [1, 0, 0, 0], bras: corps ? { seul, E: corps.epaule.map((c) => c * e), D, r: corps.r[0] * e * 1.5 } : null, id, src, boule: [CENTRE, COUPE, K], tolerance: objet ? 0.02 : TOLERANCE, nettete: NETTETE, maxArete: MAX_ARETE, couleur: COULEUR, finesse: FINESSE, matieres: corps ? 48 : objet.main ? 1 : 24, passes: corps ? 768 : 512 });
    for (const s of r.sommets) s[2] += COUPE / K;
    const o = emballer(r);
    fs.writeFileSync(path.join(sortie, nom + ".corps"), o);
    console.log(nom, r.sommets.length, "points,", Math.round(o.length / 1024), "Ko,", Math.round((Date.now() - t) / 1000), "s");
  } catch (e) { console.error(nom, "ECHEC", e.message.slice(0, 600)); }
  await page.close();
}
await nav.close();
