// Photographie la loge de chacun, pour la version sans 3D : node outils/photos.mjs     → photos/<id>.webp et <id>-480.webp   (après node construire.mjs)
import fs from "node:fs";
import path from "node:path";
import { ICI } from "./empaqueter.mjs";
import { maquette } from "./essai.mjs";

const D = path.join(ICI, "photos");
fs.mkdirSync(D, { recursive: true });
const m = await maquette();
const file = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"];
await Promise.all([0, 1, 2].map(async () => {
  for (let id; (id = file.shift()); ) {
    const p = await m.page("apercu", `moi=${id}`);
    await p.pret();
    await p.avancer(2);
    await p.waitForTimeout(400);
    await p.avancer(0.5);
    const [grande, petite] = await p.evaluate(async () => {
      const grande = window.loges.photo(1200, 1000);
      const i = new Image();
      i.src = grande;
      await i.decode();
      const c = Object.assign(document.createElement("canvas"), { width: 480, height: 400 });
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(i, 0, 0, 480, 400);
      return [grande, c.toDataURL("image/webp", 0.84)];
    });
    for (const [f, d] of [[`${id}.webp`, grande], [`${id}-480.webp`, petite]]) fs.writeFileSync(path.join(D, f), Buffer.from(d.split(",")[1], "base64"));
    await p.context().close();
  }
}));
console.log(fs.readdirSync(D).map((f) => `${f} ${Math.round(fs.statSync(path.join(D, f)).size / 1024)} Ko`).join(", "), m.erreurs);
await m.fermer();
