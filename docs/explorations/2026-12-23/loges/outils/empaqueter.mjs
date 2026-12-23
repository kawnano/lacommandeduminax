// Assemble un point d'entrée TypeScript et le code du site qu'il reprend en un seul script lisible.
import { build } from "esbuild";
import path from "node:path";
export const ICI = path.join(import.meta.dirname, "..");
export const RACINE = path.join(ICI, "../../../..");
export const options = { bundle: true, format: "iife", target: "safari16.4", jsx: "automatic", charset: "utf8", legalComments: "none", define: { "process.env.NODE_ENV": '"production"' }, alias: { "@": path.join(RACINE, "src") }, tsconfig: path.join(RACINE, "tsconfig.json"), logLevel: "warning" };
export const empaqueter = (entree, sortie) => build({ ...options, entryPoints: [path.join(ICI, "src", entree)], outfile: sortie });
