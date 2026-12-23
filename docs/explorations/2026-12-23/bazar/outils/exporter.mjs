// Prépare ce que prennent les autres pages (loges, photomaton) : ajustements.json et catalogue.json, à côté des modèles.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { BAZAR, RACINE } from "./commun.mjs";

const js = execFileSync(path.join(RACINE, "node_modules/.bin/esbuild"), ["--bundle", "--format=esm", `--alias:@=${path.join(RACINE, "src")}`, "--loader=ts", `--sourcefile=${path.join(BAZAR, "outils/entree.ts")}`], { cwd: path.join(BAZAR, "outils"), input: 'export * from "../moteur/morphologies"; export { POSES, VICTOIRES, ENTREES, MINES, AURAS, DECORS } from "../moteur/gestes";', encoding: "utf8", maxBuffer: 1e8 });
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
const rond = (l) => [...l].map((x) => Math.round(x * 1e4) / 1e4);
const lignes = m.QUI.map((id) => ` ${JSON.stringify(id)}: {${["crane", "yeux", "cou", "dos"].map((r) => `${JSON.stringify(r)}: ${JSON.stringify(rond(m.place(id, r)))}`).join(", ")}, "nu": ${JSON.stringify(m.MORPHOLOGIES[id].nu ?? false)}, "oter": ${JSON.stringify(m.MORPHOLOGIES[id].oter ?? {})}}`);
fs.writeFileSync(path.join(BAZAR, "ajustements.json"), `{\n${lignes.join(",\n")}\n}\n`);
const lire = (f) => JSON.parse(fs.readFileSync(path.join(BAZAR, "catalogue", `${f}.json`), "utf8"));
const nu = (f) => Object.fromEntries(Object.entries(f).filter(([c]) => !["faire", "jets", "signe"].includes(c)));
const tout = { objets: [...lire("compagnons"), ...lire("accessoires"), ...lire("meubles")], gestes: { poses: m.POSES.map(nu), victoires: m.VICTOIRES.map(nu), entrees: m.ENTREES.map(nu), mines: m.MINES }, auras: m.AURAS, decors: m.DECORS, collections: lire("collections") };
fs.writeFileSync(path.join(BAZAR, "catalogue.json"), JSON.stringify(tout, null, 1) + "\n");
console.log(tout.objets.length, "objets ·", m.QUI.length, "figurines");
