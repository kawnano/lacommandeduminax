/** Les enseignes au néon qui servent de balises : des dessins faits pour être racontés. Deux par deux, presque pareils. */
export type Trait = [couleur: string, chemin: string];
const J = "#ffd54a";
const R = "#ff5a8a";
const B = "#5ce1ff";
const V = "#7dff9a";
const O = "#ff9a3d";
const L = "#c7a6ff";
const CANARD = "M16 64C17 82 40 87 57 85C78 82 88 68 85 52C75 60 63 60 57 53C63 45 61 27 45 27C33 27 28 36 30 45C24 45 16 46 11 51C17 56 26 55 31 53C25 56 15 57 16 64Z";
const POISSON = "M10 52C24 28 58 28 73 52C58 76 24 76 10 52ZM73 52L91 35C87 46 87 58 91 69Z";
const THEIERE = "M28 46H66C77 58 73 80 63 86H33C22 80 18 58 28 46ZM71 58C81 58 80 44 91 41M23 54C7 51 8 77 25 75M35 46C37 37 57 37 59 46M47 38V32";
const CACTUS = "M41 88V32A9 9 0 0 1 59 32V88M59 62H69A7 7 0 0 0 76 55V42M28 88H72";
const FANTOME = "M23 86V44A27 27 0 0 1 77 44V86L68 76L59 86L50 76L41 86L32 76Z";
const LIMACE = "M88 82H24C10 80 10 64 17 52M16 50L10 36M20 50L27 37";
const yeux = (...p: [number, number][]) => p.map(([x, y]) => `M${x} ${y}h.01`).join("");
export const BALISES = [
  { id: "canard-chapeau", traits: [[J, CANARD], [J, yeux([43, 38])], [R, "M27 26H62M34 26L36 9H54L55 26"]] },
  { id: "canard-bottes", traits: [[J, CANARD], [J, yeux([43, 38])], [B, "M42 86V95H32M62 85V95H52"]] },
  { id: "poisson-lunettes", traits: [[B, POISSON], [R, "M17 48a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M36 48a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M31 47H36"]] },
  { id: "poisson-moustache", traits: [[B, POISSON], [B, yeux([29, 44])], [O, "M12 60C18 68 25 66 29 59C33 66 40 68 47 60"]] },
  { id: "theiere-fumee", traits: [[O, THEIERE], [L, "M41 25C48 19 35 15 41 8M55 25C62 19 49 15 55 8"]] },
  { id: "theiere-visage", traits: [[O, THEIERE], [V, yeux([39, 60], [56, 60])], [V, "M38 71C44 77 51 77 57 71"]] },
  { id: "escargot-rond", traits: [[V, LIMACE], [R, "M29 54a27 27 0 1 0 54 0a27 27 0 1 0 -54 0M55 56a4 4 0 0 1 8 0a9 9 0 0 1 -18 0a12 12 0 0 1 24 -2"]] },
  { id: "escargot-maison", traits: [[V, LIMACE], [O, "M32 80V48H76V80M27 50L54 26L81 50M48 80V64H60V80"]] },
  { id: "cactus-bras", traits: [[V, CACTUS], [V, "M41 72H31A7 7 0 0 1 24 65V50"]] },
  { id: "cactus-fleur", traits: [[V, CACTUS], [R, "M50 8a5.5 5.5 0 1 1 8 6a5.5 5.5 0 1 1 -3 9a5.5 5.5 0 1 1 -10 0a5.5 5.5 0 1 1 -3 -9a5.5 5.5 0 1 1 8 -6Z"], [J, "M50 17h.01"]] },
  { id: "fantome-noeud", traits: [[L, FANTOME], [L, yeux([41, 42], [59, 42])], [R, "M50 60L36 52V68ZM50 60L64 52V68Z"]] },
  { id: "fantome-langue", traits: [[L, FANTOME], [L, yeux([41, 42], [59, 42])], [R, "M40 54H60M50 54V64A5 5 0 0 0 60 64V54"]] },
] as const satisfies readonly { id: string; traits: Trait[] }[];
export type IdBalise = (typeof BALISES)[number]["id"];
export const traitsDe = (id: IdBalise): readonly Trait[] => BALISES.find((b) => b.id === id)!.traits;

/** L'enseigne sur une toile : les tubes, leur halo, leur cœur clair. */
export function allumer(g: CanvasRenderingContext2D, id: IdBalise, cote: number) {
  g.fillStyle = "#070a24";
  g.fillRect(0, 0, cote, cote);
  g.save();
  const e = (cote * 0.84) / 100;
  g.translate(cote * 0.08, cote * 0.08);
  g.scale(e, e);
  g.lineCap = g.lineJoin = "round";
  for (const [couleur, d] of traitsDe(id)) {
    const c = new Path2D(d);
    g.strokeStyle = couleur;
    for (const [l, a] of [
      [17, 0.07],
      [11, 0.14],
      [6.5, 1],
    ]) {
      g.lineWidth = l;
      g.globalAlpha = a;
      g.stroke(c);
    }
    g.strokeStyle = "#fffdf5";
    g.globalAlpha = 0.85;
    g.lineWidth = 2.2;
    g.stroke(c);
  }
  g.restore();
}
/** La même, en trait, pour le carnet. */
export function enSvg(id: IdBalise) {
  return `<svg viewBox="4 2 92 96" aria-hidden="true" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${traitsDe(id)
    .map(([c, d]) => `<path d="${d}" stroke="${c}"/>`)
    .join("")}</svg>`;
}
