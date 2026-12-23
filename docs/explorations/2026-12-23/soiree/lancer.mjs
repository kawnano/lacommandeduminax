// Une soirée chez soi, en une commande : node docs/explorations/2026-12-23/soiree/lancer.mjs [--port 4321] [--fictifs 4] [--code ABCD]
import { execFileSync, spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const sortie = join(tmpdir(), "la-grande-soiree");
execFileSync(process.execPath, [join(ici, "construire.mjs"), sortie], { stdio: ["ignore", "ignore", "inherit"] });
const s = spawn(process.execPath, [join(sortie, "serveur/soiree.mjs"), ...process.argv.slice(2)], { stdio: "inherit" });
s.on("exit", (c) => process.exit(c ?? 0));
for (const x of ["SIGINT", "SIGTERM"]) process.on(x, () => s.kill(x));
