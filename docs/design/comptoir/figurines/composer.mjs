// Les images où plusieurs figurines posent ensemble, ou recadrées pour un jeu : aperçu des liens, carte Inviter, Le nain et les 5 questions, affiche de Plus ou moins.
//   node composer.mjs      après images-site.mjs (il part de docs/design/comptoir/images/). Quelques secondes, sans navigateur.
import sharp from "sharp";
import path from "node:path";

const ici = import.meta.dirname, images = path.join(ici, "../images"), racine = path.join(ici, "../../../..");
const VIDE = { r: 0, g: 0, b: 0, alpha: 0 };

/** Une figurine à l'échelle, coupée au cadre ; `relief` : une ombre douce derrière elle, vers la droite. */
async function poser(id, { x, y, e }, l, h, relief) {
  const w = Math.round(720 * e), t = Math.round(960 * e), dx = Math.max(0, -x), dy = Math.max(0, -y);
  const image = await sharp(path.join(images, `${id}.webp`)).resize(w, t).png().toBuffer();
  const coupee = await sharp(image).extract({ left: dx, top: dy, width: Math.min(w - dx, l - Math.max(0, x)), height: Math.min(t - dy, h - Math.max(0, y)) }).png().toBuffer();
  const pleine = await sharp({ create: { width: l, height: h, channels: 4, background: VIDE } }).composite([{ input: coupee, left: Math.max(0, x), top: Math.max(0, y) }]).png().toBuffer();
  if (!relief) return [{ input: pleine }];
  const alpha = await sharp({ create: { width: l, height: h, channels: 4, background: VIDE } }).composite([{ input: await sharp(pleine).extract({ left: 0, top: 0, width: l - 8, height: h - 6 }).toBuffer(), left: 8, top: 6 }]).png().toBuffer();
  const ombre = await sharp(await sharp(alpha).ensureAlpha().extractChannel(3).blur(8).toBuffer()).toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
  const noire = Buffer.alloc(l * h * 4);
  for (let i = 0; i < l * h; i++) { noire[i * 4] = 20; noire[i * 4 + 1] = 22; noire[i * 4 + 2] = 28; noire[i * 4 + 3] = ombre.data[i * ombre.info.channels] * 0.28; }
  return [{ input: noire, raw: { width: l, height: h, channels: 4 } }, { input: pleine }];
}
async function scene(sortie, l, h, figures, { relief = false, qualite = 84 } = {}) {
  const couches = [];
  for (const [id, place] of figures) couches.push(...(await poser(id, place, l, h, relief)));
  await sharp({ create: { width: l, height: h, channels: 4, background: VIDE } }).composite(couches).webp({ quality: qualite, alphaQuality: 90, effort: 6 }).toFile(path.join(racine, sortie));
  console.log(sortie);
}

// L'aperçu des liens : les neuf côte à côte (le Coureur derrière le Chat, le Nain devant), le Roi gobelin et le Chat seuls.
const RANG = ["gorille", "parrain", "randonneur", "gobelin", "nain", "chat", "coureur", "ours", "durag"];
await scene("src/server/apercu/images/alignement.webp", 1061, 312, ["gorille", "parrain", "randonneur", "gobelin", "coureur", "chat", "nain", "ours", "durag"].map((id) => [id, id === "nain" ? { x: 423, y: 34, e: 0.26 } : { x: RANG.indexOf(id) * 100, y: -24, e: 0.32 }]), { relief: true });
await scene("src/server/apercu/images/gobelin.webp", 512, 602, [["gobelin", { x: -20, y: -100, e: 0.7 }]], { relief: true });
await scene("src/server/apercu/images/chat.webp", 340, 434, [["chat", { x: -15, y: -35, e: 0.46 }]], { relief: true });
await scene("public/partage/potes.webp", 362, 300, [["chat", { x: -10, y: 10, e: 0.3 }], ["gobelin", { x: 100, y: -50, e: 0.367 }]]);

// Le nain et les 5 questions : la figurine recadrée, et les 24 vues de son tour dans le même cadre.
await scene("public/jeux/nain/nain.webp", 320, 318, [["nain", { x: -50, y: -230, e: 0.583 }]]);
const cases = [];
for (let i = 0; i < 24; i++) {
  const vue = await sharp(path.join(images, "tour-nain.webp")).extract({ left: (i % 6) * 360, top: Math.floor(i / 6) * 480, width: 360, height: 480 }).png().toBuffer();
  const grande = await sharp(vue).resize(236, 315).png().toBuffer();
  cases.push({ input: await sharp(grande).extract({ left: 28, top: 129, width: 180, height: 180 }).png().toBuffer(), left: (i % 6) * 180, top: Math.floor(i / 6) * 180 });
}
await sharp({ create: { width: 1080, height: 720, channels: 4, background: VIDE } }).composite(cases).webp({ quality: 80, alphaQuality: 80, effort: 6 }).toFile(path.join(racine, "public/jeux/nain/tour.webp"));
console.log("public/jeux/nain/tour.webp");

// L'affiche de Plus ou moins : la barre derrière, le Gorille devant, ses poings dessus (après rendre.mjs, qui écrit gorille-tient.webp).
const plus = path.join(racine, "public/jeux/plus-ou-moins"), E = 0.578;
await sharp(path.join(ici, "../../plus-ou-moins/maquette/img/barre-affiche.webp"))
  .composite([{ input: await sharp(await sharp(path.join(plus, "gorille-tient.webp")).resize(Math.round(714 * E), Math.round(840 * E)).png().toBuffer()).extract({ left: 0, top: 16, width: Math.round(714 * E), height: 470 }).png().toBuffer(), left: 113, top: 0 }])
  .webp({ quality: 84, alphaQuality: 90, effort: 6 })
  .toFile(path.join(plus, "gorille-affiche.webp"));
console.log("public/jeux/plus-ou-moins/gorille-affiche.webp");
