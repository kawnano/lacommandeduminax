/** Lit les vraies règles du site (src/lib/progression.ts, bazar.ts) : la simulation d'« aujourd'hui » ne peut pas s'en éloigner. */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const LIB = path.join(import.meta.dirname, "../../../../../src/lib");
/** Le code du site en JavaScript, sans ses types. */
export const enJavaScript = (nom) => ts.transpileModule(fs.readFileSync(path.join(LIB, nom), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false } }).outputText;
const charger = (nom) => import(`data:text/javascript;base64,${Buffer.from(enJavaScript(nom)).toString("base64")}`);

const [progression, bazar] = await Promise.all([charger("progression.ts"), charger("bazar.ts")]);
export const site = { ...progression, OBJETS: bazar.OBJETS };
