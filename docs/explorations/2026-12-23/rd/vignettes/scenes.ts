/** Les vignettes des idées : une scène de jouets chacune, sur un fond de studio. Les figurines font 2 unités de haut. */
import type { Acteur } from "../commun/plateau";
import type { Ambiance, Vue } from "@/components/jeux/plein-jour/moteur";
import { nuance, type Couleur, type Maille, type P3 } from "@/components/jeux/ville3d/briques";
import type { NomExpression } from "@/lib/expressions";

type Dessin = (g: CanvasRenderingContext2D, l: number, h: number) => void;
export type Outils = {
  m: Maille;
  /** Un panneau écrit, de `l` sur `h` unités ; le dessin est en unités de scène. */
  pan: (l: number, h: number, ou: P3, dessin: Dessin, o?: { rx?: number; ry?: number; rz?: number; lueur?: number; k?: number }) => void;
  image: (chemin: string) => HTMLImageElement;
};
/** `pierre` : les figurines y sont des statues, sans couleur. */
type Montee = { acteurs: Acteur[]; vue?: Partial<Vue>; ambiance?: Ambiance; pierre?: boolean };

export const JOUR: Ambiance = { soleil: [-0.5, 0.8, 0.62], cSoleil: [1.5, 1.36, 1.14], ciel: [0.4, 0.42, 0.5], sol: [0.34, 0.3, 0.28], brume: [0.5, 0.5, 0.5], densite: 0, haut: [0.3, 0.3, 0.3], bas: [0.3, 0.3, 0.3], montee: 1 };
const NUIT: Ambiance = { ...JOUR, soleil: [0.5, 0.75, 0.5], cSoleil: [0.75, 0.9, 1.5], ciel: [0.3, 0.32, 0.55], sol: [0.24, 0.2, 0.3] };
const SOIR: Ambiance = { ...JOUR, soleil: [-0.75, 0.42, 0.5], cSoleil: [1.8, 1.15, 0.7], ciel: [0.4, 0.33, 0.46], sol: [0.36, 0.25, 0.24] };
const TAU = Math.PI * 2;

/** Le fond de studio : le sol remonte en un seul pan de couleur. */
function studio(m: Maille, c: Couleur, sol: Couleur = nuance(c, 0.94), plat = 9) {
  m.peindre(c, { brille: 0.08 }).nappe(
    (u, v) => {
      const s = v * (plat + 14);
      const r = 3;
      const a = Math.min(Math.PI / 2, Math.max(0, (s - plat) / r));
      const reste = Math.max(0, s - plat - (Math.PI / 2) * r);
      return [(u - 0.5) * 34, r - r * Math.cos(a) + reste, 7 - Math.min(s, plat) - r * Math.sin(a)];
    },
    2, 40, (_u, v) => (v * (plat + 14) < plat ? sol : c),
  );
}
const f = (qui: string, x: number, z: number, humeur: NomExpression, plus: Partial<Acteur> = {}): Acteur => ({ qui, x, y: 0, z, humeur, ...plus });
const ecrit = (texte: string, police: string, taille: number, couleur: string, interligne = 1.12): Dessin => (g, l, h) => {
  g.font = `${police.startsWith("6") ? "600 " : ""}${taille}px "${police.replace(/^6/, "")}"`;
  g.fillStyle = couleur;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const lignes = texte.split("|");
  lignes.forEach((t, i) => g.fillText(t, l / 2, h / 2 + (i - (lignes.length - 1) / 2) * taille * interligne + taille * 0.04, l * 0.94));
};
const fond = (couleur: string, suite: Dessin): Dessin => (g, l, h) => {
  g.fillStyle = couleur;
  g.fillRect(0, 0, l, h);
  suite(g, l, h);
};
/** Une bulle qu'on dit. */
const bulle = (texte: string, taille = 0.2): Dessin => (g, l, h) => {
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.roundRect(0.02, 0.02, l - 0.04, h - 0.22, 0.2);
  g.fill();
  g.beginPath();
  g.moveTo(l * 0.42, h - 0.24);
  g.lineTo(l * 0.5, h - 0.01);
  g.lineTo(l * 0.6, h - 0.24);
  g.fill();
  ecrit(texte, "6Geologica", taille, "#1c1830")(g, l, h - 0.2);
};
const socle = (m: Maille, x: number, z: number, c: Couleur, h = 0.5, r = 0.78) => m.peindre(c, { brille: 0.25 }).tour(x, 0, z, [[r + 0.12, 0], [r + 0.12, 0.12], [r, 0.18], [r, h - 0.1], [r + 0.08, h - 0.06], [r + 0.08, h], [0, h]], 32);
const note = (m: Maille, x: number, y: number, z: number, c: Couleur, e = 1) =>
  m.poser(x, y, z, { rz: -0.15, e }, () => void m.peindre(c, { brille: 0.8 }).boule(0, 0, 0, 0.17, 0.13, 0.1, 18).tube([[0.14, 0.03, 0], [0.14, 0.7, 0]], 0.03, 8).tube([[0.14, 0.7, 0], [0.3, 0.56, 0], [0.34, 0.4, 0]], (u) => 0.05 * (1 - u * 0.6), 8));
const tombe = (o: Outils, x: number, z: number, texte: string, rz = 0, e = 1) => {
  const { m } = o;
  m.poser(x, 0, z, { rz, e }, () => {
    m.peindre("#8d93ab", { brille: 0.15 });
    m.poser(0, 0.72, 0, { rx: Math.PI / 2 }, () => void m.tour(0, -0.14, 0, [[0, 0], [0.52, 0], [0.56, 0.05], [0.56, 0.23], [0.52, 0.28], [0, 0.28]], 40));
    m.boite(0, 0.36, 0, 0.56, 0.4, 0.14, 0.04, "");
    m.peindre("#5d6278", { brille: 0.1 }).boite(0, 0.06, 0.1, 0.72, 0.08, 0.32, 0.04, "");
  });
  o.pan(0.98 * e, 0.8 * e, [x - Math.sin(rz) * 0.62 * e, 0.68 * e, z + 0.15 * e], ecrit(texte, "Bowlby One", 0.155 * e, "#343951"), { rz, lueur: 0 });
};

export const SCENES: Record<string, (o: Outils) => Montee> = {
  resolutions({ m, pan }) {
    studio(m, "#7fb4d8", "#e9eef4");
    const noms = ["Je dors avant 2 h", "Je réponds aux messages", "Je fais du sport"];
    [-1.75, 0, 1.75].forEach((x, i) => {
      socle(m, x, 0, "#d9d4c8", 0.62, 0.7);
      pan(1.2, 0.3, [x, 0.33, 0.74], fond("#b98a34", ecrit(noms[i], "6Geologica", 0.1, "#2c1d08")), { lueur: 0.1 });
    });
    // Celle du milieu a craqué
    m.peindre("#8f8b84", { brille: 0.1 });
    for (const [x, y, z, e] of [[-0.5, 0.1, 1.1, 0.13], [-0.2, 0.08, 1.3, 0.1], [0.35, 0.12, 1.15, 0.15], [0.62, 0.07, 1.4, 0.08], [0.1, 0.06, 1.5, 0.07], [0.85, 0.09, 1.0, 0.1]]) m.poser(x, y, z, { ry: x * 9, rz: x * 4, rx: z }, () => void m.boite(0, 0, 0, e, e * 0.7, e * 0.85, 0.02, ""));
    m.peindre("#2b2927", { brille: 0 }).tube([[0.28, 2.62, 0.56], [0.16, 2.44, 0.68], [0.26, 2.28, 0.73], [0.08, 2.1, 0.76], [0.16, 1.92, 0.74]], (u) => 0.028 * (1 - u * 0.6), 6).tube([[0.26, 2.28, 0.73], [0.42, 2.2, 0.66], [0.5, 2.05, 0.6]], 0.016, 6);
    return { pierre: true, acteurs: [f("ours", -1.75, 0, "fier", { y: 0.62 }), f("randonneur", 0, 0, "gene", { y: 0.62 }), f("gorille", 1.75, 0, "fier", { y: 0.62 })], vue: { cible: [0, 1.45, 0], demiL: 2.95 } };
  },
  dictionnaire({ m, pan }) {
    studio(m, "#2f6b5b", "#3f7f6d");
    m.poser(0, 0.1, 0.2, { rx: 0.62 }, () => {
      m.peindre("#8c2323", { brille: 0.4 }).boite(0, 0, 0, 2.35, 0.08, 1.45, 0.05, "");
      m.peindre("#fdf3dc", { brille: 0.05 });
      for (const d of [-1, 1]) m.nappe((u, v) => [d * u * 2.2, 0.12 + 0.3 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * (1 - u * 0.45), (v - 0.5) * 2.7], 24, 2);
    });
    const page = (titre: string, corps: string): Dessin => (g, l, h) => {
      g.textBaseline = "top";
      g.fillStyle = "#a3281a";
      g.font = '0.27px "Bowlby One"';
      g.fillText(titre, 0.06, 0.05, l - 0.1);
      g.fillStyle = "#2c2430";
      g.font = '600 0.135px "Geologica"';
      corps.split("|").forEach((t, i) => g.fillText(t, 0.06, 0.45 + i * 0.19, l - 0.1));
      void h;
    };
    pan(1.85, 1.75, [-1.08, 0.66, 0.5], page("Minaxer", "verbe. Dire « j'arrive »|depuis son lit.|« Il minaxe depuis 20 h. »|Voté par 7 contre 2."), { rx: -0.94, lueur: 0.3 });
    pan(1.85, 1.75, [1.12, 0.66, 0.5], page("Mercatite", "nom féminin. Fièvre de l'été.|Le malade achète un joueur|toutes les dix minutes.|Refusé trois fois, puis admis."), { rx: -0.94, lueur: 0.3 });
    return { acteurs: [f("nain", -1.3, -1.45, "fier", { y: 0.55 }), f("parrain", 0, -1.6, "suspicieux", { y: 0.55 }), f("coureur", 1.3, -1.45, "crie", { y: 0.55 })], vue: { cible: [0, 1.3, -0.2], pente: 0.3, demiL: 2.7 } };
  },
  colis({ m }) {
    studio(m, "#f2b640", "#f7c65e");
    m.poser(0.35, 1.05, -0.1, { rz: 0.16, ry: -0.35 }, () => {
      m.peindre("#c98f55", { brille: 0.1 }).boite(0, 0, 0, 1.05, 0.95, 0.95, 0.05, "");
      m.peindre("#d8402f", { brille: 0.7 }).boite(0, 0, 0, 0.16, 0.97, 0.97, 0.01, "").boite(0, 0, 0, 1.07, 0.16, 0.97, 0.01, "");
      for (const d of [-1, 1]) m.poser(0, 0.97, 0, { rz: d * 0.95 }, () => void m.tour(0, 0, 0, [[0.05, 0], [0.13, 0.12], [0.22, 0.32], [0.23, 0.45], [0.16, 0.56], [0, 0.6]], 22));
    });
    // Il y a quelque chose dedans, et ça bouge
    m.peindre("#7a3b12", { brille: 0 });
    for (const [x, y, r] of [[-1.05, 2.1, 0.5], [1.85, 2.0, -0.5], [1.95, 0.75, -1.9], [-0.95, 0.45, 1.9]]) for (const k of [0, 1]) m.poser(x, y, 0.5, { rz: r }, () => void m.tube([[-0.18, k * 0.16, 0], [0, 0.1 + k * 0.16, 0], [0.18, k * 0.16, 0]], 0.028, 6));
    return { acteurs: [f("gobelin", -1.45, 0.45, "suspicieux", { lacet: 0.75, roulis: -0.12 }), f("fee", 2.0, 0.65, "peur", { lacet: -0.6 })], vue: { cible: [0.1, 1.2, 0] } };
  },
  chorale({ m }) {
    studio(m, "#5a2f7d", "#6c3c93");
    m.peindre("#8c5a2e", { brille: 0.4 }).boite(0, 0.15, -0.35, 3.1, 0.16, 1.0, 0.05, "").boite(0, 0.42, -0.85, 3.1, 0.14, 0.6, 0.05, "");
    // Il manque une voix
    m.peindre("#2a2230", { brille: 0.6 }).tube([[0.75, 0.3, 0.05], [0.75, 1.15, 0.05]], 0.03, 8).tour(0.75, 0.3, 0.05, [[0.26, 0], [0.26, 0.03], [0, 0.05]], 20);
    m.poser(0.75, 1.3, 0.05, { rx: -0.45 }, () => void m.peindre("#fdf3dc", { brille: 0.05 }).boite(0, 0, 0, 0.34, 0.24, 0.02, 0, ""));
    [["#ffd257", -2.2, 2.95], ["#7fe0d0", -1.1, 3.2], ["#ff8fa8", 0.05, 3.0], ["#a8d8ff", 2.1, 3.1]].forEach(([c, x, y], i) => note(m, x as number, y as number, 0.2, c as string, 0.85 + (i % 2) * 0.2));
    return { acteurs: [f("ours", -2.15, -0.1, "crie", { y: 0.31 }), f("gorille", -0.75, -0.1, "waouh", { y: 0.31 }), f("chat", 2.15, -0.1, "baille", { y: 0.31 }), f("parrain", 0.05, -1.0, "crie", { y: 0.56 })], vue: { cible: [0, 1.75, 0], demiL: 3.05 } };
  },
  remplacant(o) {
    const { m } = o;
    studio(m, "#3f7fb8", "#5b98cf");
    // Le vrai dort ; un carton joue à sa place
    m.peindre("#e24a5a", { brille: 0.3 }).tube([[-2.7, 1.15, -0.2], [-2.0, 0.62, -0.2], [-1.3, 0.5, -0.2], [-0.6, 0.66, -0.2], [0, 1.2, -0.2]], (u) => 0.12 + 0.34 * Math.sin(u * Math.PI), 20);
    m.peindre("#7a4c28", { brille: 0.3 }).tube([[-2.75, 0, -0.2], [-2.75, 1.7, -0.2]], 0.08, 10).tube([[0.05, 0, -0.2], [0.05, 1.7, -0.2]], 0.08, 10);
    const chat = o.image("/bande/entiere/chat-2x.webp");
    const [l, h] = [(2.7 * chat.naturalWidth) / chat.naturalHeight, 2.7];
    // Un bord de carton autour de la découpe
    const carton = document.createElement("canvas");
    [carton.width, carton.height] = [chat.naturalWidth, chat.naturalHeight];
    const c = carton.getContext("2d")!;
    c.drawImage(chat, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#e9d3a6";
    c.fillRect(0, 0, carton.width, carton.height);
    o.pan(l, h, [1.6, 1.38, 0.3], (g) => {
      for (let a = 0; a < TAU; a += 0.3) g.drawImage(carton, 0.08 + Math.cos(a) * 0.05, 0.08 + Math.sin(a) * 0.05, l - 0.16, h - 0.16);
      g.drawImage(chat, 0.08, 0.08, l - 0.16, h - 0.16);
    }, { ry: -0.28, lueur: 0.35 });
    m.peindre("#b98852", { brille: 0.05 }).poser(1.62, 0.5, -0.1, { rx: -0.35 }, () => void m.boite(0, 0, 0, 0.12, 0.6, 0.03, 0, ""));
    m.peindre("#26222e", { brille: 0.6 }).poser(1.52, 0.86, 0.66, { rx: 0.5, ry: -0.2 }, () => {
      m.boite(0, 0, 0, 0.36, 0.09, 0.2, 0.08, "");
      m.peindre("#ffd257", { braise: 0.5 }).boule(0.2, 0.1, 0.04, 0.05).boule(0.28, 0.1, -0.04, 0.05);
      m.peindre("#e24a5a").boule(-0.2, 0.12, 0, 0.09);
    });
    return { acteurs: [f("chat", -1.35, -0.2, "dort", { y: 0.72, roulis: 1.25, x: -0.65 })], vue: { cible: [-0.15, 1.2, 0], demiL: 2.95 } };
  },
  vendredi(o) {
    const { m } = o;
    studio(m, "#f08a5d", "#f6a27a");
    // Chacun tient la tête d'un autre
    const masque = (qui: string, x: number, z: number, rz: number) => {
      const im = o.image(`/bande/portraits/${qui}-256.webp`);
      m.peindre("#8a5a30", { brille: 0.3 }).tube([[x + 0.05, 0.35, z], [x, 1.15, z]], 0.035, 8);
      o.pan(1.3, 1.3, [x, 1.5, z + 0.03], (g) => {
        g.beginPath();
        g.arc(0.65, 0.65, 0.63, 0, TAU);
        g.fillStyle = "#fff3cf";
        g.fill();
        g.save();
        g.clip();
        g.drawImage(im, 0.06, 0.06, 1.18, 1.18);
        g.restore();
        g.lineWidth = 0.05;
        g.strokeStyle = "#fff";
        g.stroke();
      }, { rz, lueur: 0.5 });
    };
    masque("gorille", -2.3, 0.55, 0.1);
    masque("nain", 0.88, 0.6, -0.08);
    masque("gobelin", 2.72, 0.5, -0.1);
    return { acteurs: [f("nain", -1.35, 0, "malicieux", { lacet: -0.2 }), f("ours", -0.05, -0.3, "rire"), f("durag", 1.8, 0, "clin", { lacet: 0.15 })], vue: { cible: [0.1, 1.25, 0], demiL: 3.35 } };
  },
  excuses({ m, pan }) {
    studio(m, "#b9c98f", "#d9dfb8");
    m.peindre("#7b4a2a", { brille: 0.35 }).boite(-0.6, 0.55, -0.1, 1.55, 0.55, 0.5, 0.06, "");
    m.peindre("#9a6138", { brille: 0.5 }).boite(-0.6, 1.13, -0.05, 1.7, 0.07, 0.62, 0.04, "");
    m.peindre("#3c2616", { brille: 0.3 }).boite(-0.6, 3.05, -0.9, 1.6, 0.32, 0.08, 0.05, "");
    pan(3, 0.52, [-0.6, 3.05, -0.8], ecrit("Bureau des excuses", "Bowlby One", 0.27, "#ffd257"), { lueur: 0.7 });
    pan(2.05, 0.95, [-0.75, 0.56, 0.42], (g, l, h) => {
      fond("#fffaf0", ecrit("« J'avais plus de batterie »", "6Geologica", 0.145, "#2c2430"))(g, l, h * 0.7);
      g.save();
      g.translate(l * 0.56, h * 0.68);
      g.rotate(-0.12);
      g.strokeStyle = "#c62a1b";
      g.lineWidth = 0.035;
      g.strokeRect(-0.75, -0.17, 1.5, 0.34);
      g.translate(-0.75, -0.17);
      ecrit("DÉJÀ SERVIE", "Bowlby One", 0.2, "#c62a1b")(g, 1.5, 0.34);
      g.restore();
    }, { lueur: 0.3 });
    m.peindre("#c62a1b", { brille: 0.7 }).tour(0.45, 1.2, 0.2, [[0.24, 0], [0.24, 0.1], [0.08, 0.16], [0.06, 0.34], [0.13, 0.42], [0.11, 0.54], [0, 0.57]], 20);
    return { acteurs: [f("parrain", -0.75, -0.75, "blase", { y: 0.62 }), f("ours", 1.75, 0.45, "gene", { lacet: -0.75 }), f("chat", 3.0, 0.1, "siffle", { lacet: -0.6 })], vue: { cible: [0.35, 1.55, 0], demiL: 2.9 } };
  },
  trouves({ m, pan }) {
    studio(m, "#c9a06a", "#dcb98a");
    m.peindre("#6b4326", { brille: 0.3 });
    for (const x of [-2.6, 0.2, 3]) m.boite(x, 1.6, -0.9, 0.06, 1.6, 0.42, 0.02, "");
    for (const y of [0.45, 1.6, 2.75]) m.boite(0.2, y, -0.9, 2.86, 0.055, 0.42, 0.02, "");
    // Une tierlist abandonnée au milieu
    pan(1.55, 0.95, [-1.2, 2.14, -0.62], (g, l, h) => {
      g.fillStyle = "#1f2a33";
      g.fillRect(0, 0, l, h);
      ["#e2503f", "#f3a63a", "#f3d64a", "#8ccf6a"].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(0.05, 0.05 + i * 0.22, 0.24, 0.19);
        for (let k = 0; k < [3, 1, 0, 0][i]; k++) {
          g.fillStyle = ["#d9e3ea", "#a8bfcd", "#7f9bb0"][k];
          g.fillRect(0.33 + k * 0.22, 0.05 + i * 0.22, 0.19, 0.19);
        }
      });
    }, { rz: -0.06, rx: -0.1, lueur: 0.35 });
    m.peindre("#26222e", { brille: 0.6 }).poser(1.2, 1.78, -0.7, { rz: 0.1 }, () => void m.boite(0, 0, 0, 0.42, 0.1, 0.2, 0.09, ""));
    m.peindre("#ffffff", { brille: 0.5 }).boule(2.35, 1.92, -0.8, 0.27, 0.27, 0.27, 22);
    m.peindre("#c8402f", { brille: 0.5 }).tube([[-1.35, 0.6, -0.6], [-0.05, 0.75, -0.6]], (u) => 0.03 + 0.15 * Math.sin(Math.min(1, u * 1.2) * Math.PI) , 14);
    m.peindre("#e9c46a", { brille: 0.6 }).tour(1.05, 0.5, -0.75, [[0.34, 0], [0.36, 0.05], [0.4, 0.36], [0.48, 0.7], [0.44, 0.7], [0, 0.62]], 24);
    for (const [x, y, t] of [[-1.2, 1.5, "tierlist, 9 % finie"], [1.2, 1.5, "partie quittée, 3 à 2"], [1.05, 0.33, "coupe sans vainqueur"]] as const) pan(1.35, 0.25, [x, y, -0.44], fond("#fff6df", ecrit(t, "6Geologica", 0.115, "#5a2a12")), { rz: -0.02, lueur: 0.35 });
    return { acteurs: [f("randonneur", -2.1, 0.7, "attendri", { lacet: 0.6 })], vue: { cible: [0.05, 1.6, 0], demiL: 3.2 } };
  },
  cimetiere(o) {
    studio(o.m, "#232a55", "#2f4a4a");
    o.m.peindre("#fdf3c0", { braise: 1 }).boule(2.3, 3.5, -5, 0.6, 0.6, 0.2, 26);
    tombe(o, -1.95, 0.2, "Le tchat|vidéo|2026 à 2026", 0.07);
    tombe(o, -0.5, -0.5, "Le mode|sérieux|Mort d'ennui", -0.05, 1.12);
    tombe(o, 1.05, -0.9, "Le quiz|de maths|Personne|n'a pleuré", 0.04);
    // Celle-ci n'est pas tout à fait morte
    const { m } = o;
    m.peindre("#4a3524", { brille: 0 }).boule(0.22, 0, 0.95, 0.6, 0.2, 0.35, 18);
    m.peindre("#7fc25a", { brille: 0.5 }).tube([[0.2, 0, 1.0], [0.22, 0.34, 1.05]], 0.1, 12).boule(0.23, 0.47, 1.06, 0.17, 0.17, 0.1, 14);
    for (let i = 0; i < 4; i++) m.tube([[0.11 + i * 0.075, 0.54, 1.06], [0.03 + i * 0.13, 0.79 + (i % 3 ? 0.06 : 0), 1.08]], 0.04, 8);
    m.peindre("#ff7fa0", { brille: 0.5 });
    for (const [x, y] of [[1.65, 0.62], [1.78, 0.76], [1.9, 0.6]]) m.boule(x, y, 1.15, 0.1, 0.1, 0.06, 12);
    return { acteurs: [f("fee", 2.3, 0.7, "larmes", { lacet: -0.45 })], ambiance: NUIT, vue: { cible: [0.1, 1.3, 0], demiL: 2.95 } };
  },
  boite({ m, pan }) {
    studio(m, "#d6dde2", "#e6ebee");
    m.peindre("#f0651f", { brille: 0.55 }).poser(-0.1, 0.52, 0.3, { ry: 0.3 }, () => {
      m.boite(0, 0, 0, 0.95, 0.48, 0.6, 0.1, "");
      m.peindre("#ffffff", { brille: 0.8 }).boite(0, 0, 0, 0.97, 0.07, 0.62, 0.02, "");
      m.peindre("#26222e", { brille: 0.5 }).tube([[-0.5, 0.45, 0], [-0.4, 0.7, 0], [0.4, 0.7, 0], [0.5, 0.45, 0]], 0.06, 10);
    });
    pan(1.7, 0.3, [0.06, 0.78, 0.94], ecrit("Défaite du 22/12", "Bowlby One", 0.17, "#ffffff"), { ry: 0.3, lueur: 0.4 });
    // Le contour du perdant
    m.peindre("#ffffff", { brille: 0 }).tube(Array.from({ length: 41 }, (_, i) => {
      const a = (i / 40) * TAU;
      return [-1.95 + Math.cos(a) * (0.62 + 0.12 * Math.cos(a * 5)), 0.03, 1.25 + Math.sin(a) * (0.42 + 0.07 * Math.sin(a * 4))];
    }), 0.025, 6);
    // Le ruban des enquêteurs
    m.peindre("#ffd12e", { brille: 0.3 }).nappe((u, v) => [(u - 0.5) * 9, 1.05 + v * 0.24 + Math.cos((u - 0.5) * 9) * 0.05, -1.2], 60, 1, (u) => (Math.floor(u * 30) % 2 ? "#ffd12e" : "#26222e"));
    // La loupe
    m.poser(1.02, 1.2, 0.95, { rz: 0.5 }, () => {
      m.peindre("#26222e", { brille: 0.7 }).tube(Array.from({ length: 33 }, (_, i) => [Math.cos((i / 32) * TAU) * 0.36, 0.3 + Math.sin((i / 32) * TAU) * 0.36, 0]), 0.045, 10).tube([[0, -0.08, 0], [0, -0.62, 0]], 0.06, 10);
    });
    return { acteurs: [f("gorille", -1.95, 0.1, "boude", { lacet: 0.35 }), f("fee", 1.75, 0.45, "concentre", { lacet: -0.5 }), f("parrain", 0.75, -0.75, "suspicieux", { lacet: -0.2 })], vue: { cible: [0, 1.2, 0], demiL: 2.85 } };
  },
  remake({ m, pan }) {
    studio(m, "#f29b62", "#2d5f8f");
    m.peindre("#ffd98a", { braise: 0.8 }).boule(1.6, 2.6, -4.4, 0.8, 0.8, 0.1, 30);
    m.peindre("#2f6da6", { brille: 0.7 }).nappe((u, v) => [(u - 0.5) * 16, 0.18 + 0.1 * Math.sin(u * 40 + v * 9), -4 + v * 8], 90, 24, (_u, v) => (Math.floor(v * 12) % 3 ? "#2f6da6" : "#3f82bd"));
    // La proue
    m.peindre("#23262e", { brille: 0.4 }).nappe((u, v) => [-3.6 + v * 4.3 * (1 - 0.12 * (1 - u)), 0.1 + u * 1.15, -0.2 + (1 - v) * 1.0], 4, 20);
    m.nappe((u, v) => [-3.6 + v * 4.3 * (1 - 0.12 * (1 - u)), 0.1 + u * 1.15, -0.2 - (1 - v) * 1.0], 4, 20);
    m.peindre("#c9925a", { brille: 0.3 }).nappe((u, v) => [-3.6 + v * 4.3, 1.24, -0.2 + (u - 0.5) * 2 * (1 - v)], 6, 16);
    m.peindre("#f4f0e6", { brille: 0.6 });
    for (const d of [-1, 1]) m.tube([[-3.4, 1.95, -0.2 + d * 0.9], [0.6, 1.95, -0.2 + d * 0.02]], 0.035, 8).tube([[-1.6, 1.25, -0.2 + d * 0.5], [-1.6, 1.95, -0.2 + d * 0.5]], 0.03, 8);
    pan(3.2, 0.72, [0.95, 0.58, 1.7], (g, l, h) => {
      ecrit("Titanax", "Bowlby One", 0.52, "#fff3dc")(g, l, h);
    }, { lueur: 0.9 });
    return { acteurs: [f("gobelin", -0.35, -0.2, "emerveille", { y: 1.25, lacet: 1.05 }), f("ours", -1.15, -0.3, "attendri", { y: 1.25, lacet: 1.05 })], ambiance: SOIR, vue: { cible: [0, 1.75, 0], demiL: 2.95, pente: 0.05 } };
  },
  generique({ m, pan }) {
    studio(m, "#0d0a14", "#17121f");
    pan(3.7, 3.9, [0.75, 2.05, -1.6], (g, l) => {
      const lignes: [string, string][] = [["Avec dans le rôle du retard", "L'Ours"], ["Cascades", "Le Gorille"], ["Coiffure", "Personne"], ["Musique criée par", "Le Roi du mercato"], ["Aucun match n'a été gagné", "pendant ce mois"]];
      g.textAlign = "center";
      lignes.forEach(([a, b], i) => {
        g.globalAlpha = i === 0 ? 0.55 : i === 4 ? 0.6 : 1;
        g.fillStyle = "#c9b9cf";
        g.font = '600 0.155px "Geologica"';
        g.fillText(a, l / 2, 0.35 + i * 0.78);
        g.fillStyle = "#fff3dc";
        g.font = '0.27px "Bowlby One"';
        g.fillText(b, l / 2, 0.66 + i * 0.78, l);
      });
    }, { lueur: 1 });
    m.peindre("#8c2438", { brille: 0.1 });
    for (const x of [-2.6, -1.35, -0.1, 1.15, 2.4]) m.boite(x, 0.42, 1.1, 0.55, 0.62, 0.14, 0.12, "").boite(x, 0.35, 0.8, 0.5, 0.14, 0.4, 0.08, "");
    return { acteurs: [f("chat", -1.35, 0.55, "emu", { y: 0.42, lacet: 0.5 }), f("nain", -2.55, 0.5, "larmes", { y: 0.42, lacet: 0.6 })], ambiance: { ...NUIT, cSoleil: [1.5, 1.3, 1.6], soleil: [0.3, 0.6, 0.7] }, vue: { cible: [-0.05, 1.75, 0], demiL: 2.8, pente: 0.04 } };
  },
  repondeur({ m, pan }) {
    studio(m, "#e58fa6", "#f0a9bb");
    m.poser(0.75, 0.42, 0.2, { ry: -0.2 }, () => {
      m.peindre("#fbf1da", { brille: 0.5 }).boite(0, 0, 0, 1.5, 0.4, 0.95, 0.16, "");
      m.peindre("#3a2a30", { brille: 0.6 }).poser(-0.7, 0.42, 0, {}, () => void m.boite(0, 0.02, 0, 0.55, 0.08, 0.62, 0.06, ""));
      for (const d of [-1, 1]) m.peindre("#ffffff", { brille: 0.4 }).tour(-0.7, 0.52, d * 0.27, [[0.2, 0], [0.2, 0.03], [0, 0.04]], 20);
      m.peindre("#ff3b2f", { braise: 1 }).boite(0.75, 0.42, -0.1, 0.42, 0.06, 0.3, 0.02, "");
      m.peindre("#c62a1b", { brille: 0.8 });
      for (const x of [0.4, 0.75, 1.1]) m.boite(x, 0.44, 0.55, 0.13, 0.07, 0.13, 0.05, "");
    });
    pan(1.25, 0.72, [1.35, 1.35, -0.15], fond("#2a0f12", ecrit("3", "Bowlby One", 0.62, "#ff5a3c")), { ry: -0.2, lueur: 1 });
    pan(2.5, 1.0, [-1.15, 2.95, 0.6], bulle("Je suis pas là.|Enfin si, mais non.", 0.21), { lueur: 0.85 });
    return { acteurs: [f("chat", -1.55, 0.35, "baille", { lacet: 0.3 })], vue: { cible: [0, 1.6, 0], demiL: 2.75, pente: 0.16 } };
  },
  bouteille({ m, pan }) {
    studio(m, "#8fd3e8", "#f0dca8");
    m.peindre("#3aa6bf", { brille: 0.9 }).nappe((u, v) => [(u - 0.5) * 20, 0.09 + 0.05 * Math.sin(u * 34 + v * 5) * v, -0.6 - v * 6 + 0.35 * Math.sin(u * 13)], 80, 16, (_u, v) => (v < 0.05 ? "#ffffff" : v < 0.12 ? "#a8e6e6" : "#3aa6bf"));
    m.poser(0.45, 0.42, 0.75, { rz: 1.15, ry: -0.3 }, () => {
      m.peindre("#4f9f6a", { brille: 1 }).tour(0, -0.85, 0, [[0, 0], [0.36, 0], [0.4, 0.08], [0.4, 0.95], [0.32, 1.12], [0.14, 1.3], [0.13, 1.62], [0.17, 1.64], [0.17, 1.72], [0.1, 1.72]], 28);
      m.peindre("#b9854d", { brille: 0.1 }).tour(0, 0.82, 0, [[0.11, 0], [0.12, 0.2], [0, 0.21]], 16);
    });
    pan(1.75, 1.0, [1.75, 1.75, 0.5], fond("#fff6df", ecrit("On avait dit|qu'on irait à la mer.|Écrit il y a 211 jours", "6Geologica", 0.145, "#4a3a22", 1.45)), { rz: -0.08, ry: -0.15, lueur: 0.4 });
    return { acteurs: [f("coureur", -1.55, 0.45, "emu", { lacet: 0.55 })], vue: { cible: [0.1, 1.2, 0], pente: 0.2, demiL: 2.7 } };
  },
  pret({ m, pan }) {
    studio(m, "#4c8f7a", "#64a78f");
    m.poser(0.15, 0.6, 0.2, { rz: 0.06 }, () => {
      m.peindre("#26222e", { brille: 0.5 }).tour(0, 0.55, 0, [[0, 0.02], [1.0, 0], [1.08, 0.06], [1.0, 0.12], [0.66, 0.12], [0.62, 0.3], [0.64, 1.15], [0.58, 1.22], [0, 1.22]], 40);
      m.peindre("#c62a1b", { brille: 0.4 }).tour(0, 0.55, 0, [[0.67, 0.14], [0.655, 0.36], [0.63, 0.36]], 40);
      // Il a souffert
      m.peindre("#e9c46a", { brille: 0.2 }).poser(0.3, 1.25, 0.58, { rz: 0.2 }, () => void m.boite(0, 0, 0, 0.16, 0.16, 0.02, 0, ""));
      m.peindre("#ffffff").tube([[0.2, 1.4, 0.62], [0.42, 1.12, 0.62]], 0.015, 4);
    });
    socle(m, 0.15, 0.2, "#e9e2d0", 1.08, 0.8);
    pan(1.05, 1.75, [1.12, 1.0, 1.15], (g, l, h) => {
      fond("#fff6df", () => {})(g, l, h);
      g.fillStyle = "#5a2a12";
      g.font = '600 0.13px "Geologica"';
      ["Le Dealer", "Le Nain", "L'Ours", "Le Chat", "Le Randonneur"].forEach((t, i) => {
        g.fillText(t, 0.1, 0.3 + i * 0.3, l - 0.2);
        if (i < 4) g.fillRect(0.08, 0.255 + i * 0.3, g.measureText(t).width + 0.05, 0.018);
      });
    }, { rz: -0.05, ry: -0.1, lueur: 0.4 });
    return { acteurs: [f("durag", -1.7, 0.25, "choque", { lacet: 0.5 }), f("randonneur", 2.25, 0.05, "siffle", { lacet: 0.2 })], vue: { cible: [0.15, 1.45, 0], demiL: 2.85 } };
  },
  jarrive({ m, pan }) {
    studio(m, "#7cc6ef", "#8fcf77", 16);
    const route = (v: number): P3 => [Math.sin(v * 5.2) * (1.5 - v * 0.7) + 0.3, 0.03 + v * 0.02, 3 - v * 9.5];
    m.peindre("#54596b", { brille: 0.15 }).nappe((u, v) => {
      const p = route(v);
      return [p[0] + (u - 0.5) * (1.15 - v * 0.35), p[1], p[2]];
    }, 2, 60);
    m.peindre("#fff3cf");
    for (let i = 0; i < 14; i++) {
      const [a, b] = [route(i / 14), route(i / 14 + 0.03)];
      m.tube([[a[0], a[1] + 0.02, a[2]], [b[0], b[1] + 0.02, b[2]]], 0.035, 5);
    }
    // La maison, tout au bout
    m.poser(-0.5, 0, -6.4, { e: 1.15 }, () => {
      m.peindre("#fff3dc").boite(0, 0.7, 0, 0.9, 0.7, 0.6, 0.04, "");
      m.peindre("#d8402f").poser(0, 1.4, 0, { ry: Math.PI / 4 }, () => void m.tour(0, 0, 0, [[1.35, 0], [0, 0.85]], 4));
      m.peindre("#ffd257", { braise: 0.9 }).boite(-0.4, 0.75, 0.6, 0.2, 0.2, 0.02, 0, "").boite(0.4, 0.75, 0.62, 0.2, 0.2, 0.02, 0, "");
    });
    m.peindre("#4f9f52", { brille: 0.15 });
    for (const [x, z, e] of [[-2.7, -1.5, 1], [2.6, -2.2, 1.2], [3.3, -0.4, 0.9], [-2.9, -3.8, 1.2], [2.0, -4.6, 1.1]]) m.boule(x, 0.75 * e, z, 0.55 * e, 0.7 * e, 0.55 * e, 14);
    m.peindre("#8a5a30").tube([[1.75, 0, 1.0], [1.75, 1.5, 1.0]], 0.06, 8);
    pan(1.7, 0.72, [1.75, 1.75, 1.08], fond("#fff6df", ecrit("Dit à 20 h 02|Encore 41 minutes", "6Geologica", 0.165, "#1c1830", 1.3)), { rz: -0.03, lueur: 0.4 });
    return { acteurs: [f("ours", -1.35, 1.2, "siffle", { lacet: 0.35, jA: 0.35, jB: -0.35 })], vue: { cible: [0.1, 1.35, 0], pente: 0.26, demiL: 2.75 } };
  },
  loi({ m, pan }) {
    studio(m, "#c0392f", "#d8574a");
    m.peindre("#f3efe4", { brille: 0.3 });
    for (const x of [-2.5, 2.5]) m.tour(x, 0, -1.6, [[0.46, 0], [0.46, 0.15], [0.33, 0.25], [0.3, 3.0], [0.42, 3.15], [0.46, 3.55], [0, 3.55]], 24);
    m.boite(0, 3.75, -1.6, 3.2, 0.2, 0.5, 0.05, "");
    pan(3.1, 1.5, [0, 2.78, -1.2], (g, l, h) => {
      fond("#fff6df", () => {})(g, l, h);
      ecrit("Article 1", "Bowlby One", 0.3, "#a3281a")(g, l, 0.62);
      g.translate(0, 0.55);
      ecrit("La pizza froide est un|petit déjeuner.", "6Geologica", 0.21, "#2c2430")(g, l, 0.85);
    }, { lueur: 0.4 });
    m.peindre("#2f5fa8", { brille: 0.5 }).boite(1.35, 0.5, 0.7, 0.5, 0.5, 0.4, 0.05, "");
    m.peindre("#14284a").boite(1.35, 1.01, 0.7, 0.26, 0.012, 0.05, 0, "");
    m.peindre("#ffffff", { brille: 0.1 }).poser(1.35, 1.2, 0.7, { rz: 0.12 }, () => void m.boite(0, 0, 0, 0.2, 0.22, 0.015, 0, ""));
    pan(0.8, 0.3, [1.35, 0.52, 1.12], ecrit("Votez", "Bowlby One", 0.2, "#ffffff"), { lueur: 0.4 });
    socle(m, -0.55, 0.2, "#e9c46a", 0.22, 0.75);
    return { acteurs: [f("gobelin", -0.55, 0.2, "crie", { y: 0.22 }), f("parrain", -2.05, 0.65, "degoute", { lacet: 0.4 }), f("chat", 2.45, 0.45, "victoire", { lacet: -0.3 })], vue: { cible: [0, 1.9, 0], demiL: 3.0, demiH: 2.2 } };
  },
  puzzle({ m }) {
    studio(m, "#7a6bd1", "#8f82de");
    const C = ["#ffb74d", "#ff8a65", "#f06292", "#ba68c8", "#4fc3f7", "#4db6ac"];
    const [NX, NY, T] = [6, 4, 0.62];
    const piece = (x: number, y: number, z: number, c: Couleur, rz = 0) =>
      m.poser(x, y, z, { rz }, () => {
        m.peindre(c, { brille: 0.55 }).boite(0, 0, 0, T / 2 - 0.012, T / 2 - 0.012, 0.09, 0.04, "");
        m.poser(T / 2 + 0.05, 0, 0, { rx: Math.PI / 2 }, () => void m.tour(0, -0.085, 0, [[0, 0], [0.1, 0], [0.11, 0.02], [0.11, 0.15], [0.1, 0.17], [0, 0.17]], 16));
        m.poser(0, T / 2 + 0.05, 0, { rx: Math.PI / 2 }, () => void m.tour(0, -0.085, 0, [[0, 0], [0.1, 0], [0.11, 0.02], [0.11, 0.15], [0.1, 0.17], [0, 0.17]], 16));
      });
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      if ((i === 3 && j === 2) || (i === 0 && j === 3) || (i === 5 && j === 0)) continue;
      piece((i - (NX - 1) / 2) * T, 1.75 + j * T, -0.9, nuance(C[(i + j) % 6], 0.86 + ((i * 7 + j * 3) % 4) * 0.08));
    }
    // La pièce que quelqu'un garde pour lui
    piece(2.35, 0.95, 0.95, "#ffd54f", 0.5);
    return { acteurs: [f("nain", -1.55, 0.6, "pensif", { lacet: 0.5 }), f("fee", -0.2, 0.75, "sceptique", { lacet: 0.4 }), f("parrain", 1.9, 0.3, "siffle", { lacet: 0.35 })], vue: { cible: [0.1, 1.95, 0], demiL: 3.0 } };
  },
  ascenseur({ m, pan }) {
    m.peindre("#b8bfc9", { brille: 0.75 }).boite(0, 2, -1.3, 2.6, 2.2, 0.1, 0.02, "");
    for (let i = 0; i < 5; i++) m.peindre(i % 2 ? "#c9d0d9" : "#aeb6c2", { brille: 0.8 }).boite(-2.08 + i * 1.04, 1.95, -1.18, 0.5, 1.85, 0.03, 0.02, "");
    for (const x of [-2.6, 2.6]) m.peindre("#9aa3b1", { brille: 0.7 }).boite(x, 2, 0.6, 0.1, 2.2, 2, 0.02, "");
    m.peindre("#7d2f3a", { brille: 0.1 }).boite(0, -0.1, 0.6, 2.8, 0.1, 2.2, 0.02, "");
    m.peindre("#fff3cf", { braise: 1 }).boite(0, 3.9, 0, 1.6, 0.05, 0.8, 0.02, "");
    m.peindre("#d9b46a", { brille: 0.9 }).tube([[-2.3, 1.05, -1.02], [2.3, 1.05, -1.02]], 0.05, 10);
    m.peindre("#3a3f4a", { brille: 0.6 }).boite(2.2, 1.75, -0.95, 0.24, 0.62, 0.06, 0.04, "");
    for (let i = 0; i < 8; i++) m.peindre(i === 5 ? "#ffd257" : "#e9edf2", { braise: i === 5 ? 1 : 0.1 }).boule(2.1 + (i % 2) * 0.2, 1.35 + Math.floor(i / 2) * 0.26, -0.87, 0.07, 0.07, 0.03, 12);
    pan(1.3, 0.5, [0, 3.28, -1.1], fond("#1a0f12", ecrit("17", "Bowlby One", 0.4, "#ff5a3c")), { lueur: 1 });
    note(m, -0.25, 2.5, -0.7, "#ff8fa8", 0.6);
    note(m, 0.4, 2.65, -0.7, "#ffd257", 0.5);
    return { acteurs: [f("gorille", -1.1, 0, "siffle", { lacet: -0.35 }), f("nain", 1.05, 0, "gene", { lacet: 0.4 })], vue: { cible: [0, 1.75, 0], demiL: 2.5, demiH: 1.95, pente: 0.03 }, ambiance: { ...JOUR, soleil: [-0.2, 0.9, 0.7] } };
  },
  poisse({ m }) {
    studio(m, "#f7d774", "#fbe49a");
    m.peindre("#6a7085", { brille: 0.1 });
    for (const [x, y, r] of [[-0.75, 3.05, 0.42], [-0.25, 3.3, 0.55], [0.35, 3.2, 0.5], [0.8, 3.0, 0.36], [0, 2.95, 0.5]]) m.boule(x, y, 0, r, r * 0.8, r * 0.8, 18);
    m.peindre("#4f9fe0", { brille: 0.9 });
    for (let i = 0; i < 26; i++) {
      const [x, y, z] = [((i * 37) % 17) / 17 - 0.5, ((i * 23) % 19) / 19, ((i * 11) % 7) / 7 - 0.35];
      m.poser(x * 1.75, 0.35 + y * 2.3, z * 1.2 + 0.3, { rz: 0.12 }, () => void m.boite(0, 0, 0, 0.018, 0.11, 0.018, 0, ""));
    }
    m.peindre("#7ab8e8", { brille: 1 }).tour(0, 0.01, 0.2, [[1.05, 0], [0.98, 0.025], [0, 0.03]], 36);
    m.peindre("#ffd12e", { braise: 1 }).nappe((u, v) => [0.55 + (v < 0.5 ? -v * 0.5 : -0.25 + 0.2 - (v - 0.5) * 0.6) + (u - 0.5) * 0.16 * (1.2 - v), 2.75 - v * 0.95, 0.55], 1, 12);
    return { acteurs: [f("coureur", 0, 0.1, "triste"), f("durag", -2.0, 0.25, "rire", { lacet: 0.5 }), f("gorille", 2.05, 0.25, "peur", { lacet: -0.35 })], vue: { cible: [0, 1.75, 0], demiL: 2.8 } };
  },
  commentateurs({ m, pan }) {
    studio(m, "#1f3f7a", "#28508f");
    m.peindre("#e8ecf2", { brille: 0.4 }).boite(0, 0.55, 0.55, 2.3, 0.5, 0.45, 0.1, "");
    m.peindre("#d8402f", { brille: 0.6 }).boite(0, 0.55, 0.99, 2.32, 0.16, 0.03, 0.02, "");
    pan(3.6, 0.3, [0, 0.55, 1.05], ecrit("EN DIRECT DE SES RÉGLAGES", "Bowlby One", 0.2, "#ffffff"), { lueur: 0.6 });
    for (const x of [-1.05, 1.05]) m.peindre("#26222e", { brille: 0.7 }).tube([[x + 0.35, 1.05, 0.5], [x + 0.32, 1.3, 0.62], [x + 0.2, 1.42, 0.75]], 0.025, 8).boule(x + 0.17, 1.44, 0.78, 0.09, 0.09, 0.12, 14);
    pan(2.6, 1.5, [0, 3.0, -1.2], (g, l, h) => {
      fond("#eef2f5", () => {})(g, l, h);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = "#fff";
        g.beginPath();
        g.roundRect(0.18, 0.18 + i * 0.4, l - 0.36, 0.32, 0.1);
        g.fill();
        g.fillStyle = ["#8ccf6a", "#c9d2da", "#c9d2da"][i];
        g.beginPath();
        g.roundRect(l - 0.62, 0.25 + i * 0.4, 0.34, 0.18, 0.09);
        g.fill();
        g.fillStyle = "#9aa7b3";
        g.fillRect(0.3, 0.3 + i * 0.4, [0.9, 1.2, 0.7][i], 0.07);
      }
      g.fillStyle = "#1c1830";
      g.beginPath();
      g.moveTo(1.55, 0.72);
      for (const [x, y] of [[1.55, 1.14], [1.65, 1.05], [1.73, 1.22], [1.81, 1.18], [1.73, 1.02], [1.86, 1.0]]) g.lineTo(x, y);
      g.fill();
    }, { lueur: 0.9 });
    m.peindre("#0f1f3f", { brille: 0.4 }).boite(0, 3.0, -1.3, 1.42, 0.86, 0.06, 0.05, "");
    return { acteurs: [f("ours", -1.05, -0.2, "crie", { y: 0.3, lacet: 0.2 }), f("nain", 1.05, -0.2, "choque", { y: 0.3, lacet: -0.25 })], vue: { cible: [0, 1.8, 0], demiL: 2.7 } };
  },
  joute({ m, pan }) {
    studio(m, "#4a9fc4", "#2c7ba0");
    m.peindre("#9a6138", { brille: 0.3 }).boite(0, 0.55, 0, 2.9, 0.09, 0.55, 0.03, "");
    m.peindre("#6b4326");
    for (const x of [-2.2, 2.2]) m.tube([[x, 0, 0], [x, 0.5, 0]], 0.16, 12);
    m.peindre("#2f8fb8", { brille: 1 }).nappe((u, v) => [(u - 0.5) * 16, 0.1 + 0.07 * Math.sin(u * 44 + v * 8), 4 - v * 8], 90, 16, (_u, v) => (Math.floor(v * 14) % 3 ? "#2f8fb8" : "#48a7cc"));
    pan(2.6, 1.15, [-1.35, 3.25, 0.3], bulle("Même ta manette|te débranche.", 0.23), { lueur: 0.85 });
    pan(2.45, 0.8, [1.5, 3.0, 0.2], bulle("… Je répète ?", 0.23), { lueur: 0.85 });
    return { acteurs: [f("chat", -1.15, 0, "defi", { y: 0.64, lacet: 0.75 }), f("coureur", 1.2, 0, "ko", { y: 0.64, lacet: -0.7, roulis: -0.14 })], vue: { cible: [0, 1.95, 0], demiL: 2.75 } };
  },
  poignee({ m }) {
    studio(m, "#ffc24b", "#ffd477");
    const gant = (d: number, c: Couleur) => m.poser(d * 0.34, 1.35, 0.55, { rz: d * -0.12 }, () => {
      m.peindre(c, { brille: 0.4 }).tube([[d * 0.72, -0.25, -0.1], [d * 0.3, -0.05, 0]], 0.17, 14).boule(d * 0.06, 0.02, 0, 0.25, 0.27, 0.19, 20);
      for (let i = 0; i < 4; i++) m.tube([[d * 0.02, 0.18 - i * 0.12, 0.08], [d * -0.3, 0.2 - i * 0.12, 0.14 * (i % 2 ? -1 : 1)]], 0.075, 10).boule(d * -0.3, 0.2 - i * 0.12, 0.14 * (i % 2 ? -1 : 1), 0.075, 0.075, 0.075, 10);
      m.tube([[d * 0.08, 0.2, 0.05], [d * -0.02, 0.45, 0.08]], 0.08, 10).boule(d * -0.02, 0.45, 0.08, 0.08, 0.08, 0.08, 10);
    });
    gant(-1, "#d8402f");
    gant(1, "#2f6db5");
    m.peindre("#ffffff", { braise: 0.7 });
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.12 + (i / 8) * 0.76);
      m.tube([[Math.cos(a) * 0.75, 1.55 + Math.sin(a) * 0.62, 0.4], [Math.cos(a) * 1.05, 1.55 + Math.sin(a) * 0.95, 0.4]], (u) => 0.035 * (1 - u * 0.7), 6);
    }
    return { acteurs: [f("durag", -1.6, 0.1, "clin", { lacet: 0.75 }), f("ours", 1.6, 0.1, "fourire", { lacet: -0.75 })], vue: { cible: [0, 1.35, 0], demiL: 2.7 } };
  },
  tresor({ m, pan }) {
    studio(m, "#5bb6a2", "#ecd49a");
    pan(3.0, 2.15, [-0.55, 1.55, -0.55], (g, l, h) => {
      g.fillStyle = "#e8cf98";
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * TAU;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const k = 1 / Math.max(Math.abs(c), Math.abs(s));
        const r = 0.94 + 0.03 * Math.sin(i * 5.1);
        g.lineTo(l / 2 + (c * k * r * l) / 2, h / 2 + (s * k * r * h) / 2);
      }
      g.fill();
      g.strokeStyle = g.fillStyle = "#5a3517";
      g.lineWidth = 0.04;
      g.lineCap = "round";
      g.setLineDash([0.09, 0.1]);
      g.beginPath();
      g.moveTo(0.45, 1.7);
      g.bezierCurveTo(1.2, 1.9, 0.6, 0.7, 1.4, 0.85);
      g.bezierCurveTo(2.0, 0.95, 1.7, 1.6, 2.4, 1.45);
      g.stroke();
      g.setLineDash([]);
      g.font = '600 0.15px "Geologica"';
      g.textAlign = "center";
      g.fillText("un arbre", 0.75, 0.75);
      g.beginPath();
      g.arc(0.75, 0.42, 0.17, 0, TAU);
      g.moveTo(0.75, 0.42);
      g.lineTo(0.75, 0.62);
      g.stroke();
      g.fillText("moi (ressemblant)", 1.95, 0.38);
      g.beginPath();
      g.arc(1.95, 0.52, 0.06, 0, TAU);
      g.moveTo(1.95, 0.58);
      g.lineTo(1.95, 0.75);
      g.moveTo(1.83, 0.64);
      g.lineTo(2.07, 0.64);
      g.stroke();
      g.strokeStyle = "#c62a1b";
      g.lineWidth = 0.08;
      g.beginPath();
      g.moveTo(2.3, 1.32);
      g.lineTo(2.58, 1.6);
      g.moveTo(2.58, 1.32);
      g.lineTo(2.3, 1.6);
      g.stroke();
    }, { rz: 0.04, lueur: 0.35 });
    m.peindre("#8a5a30").tube([[-1.95, 0, -0.62], [-1.95, 2.75, -0.62]], 0.05, 8).tube([[0.85, 0, -0.62], [0.85, 2.75, -0.62]], 0.05, 8);
    m.peindre("#d9b46a", { brille: 0.05 }).boule(1.35, 0, 1.0, 0.7, 0.3, 0.45, 18);
    m.peindre("#8a5a30").tube([[1.35, 0.2, 1.0], [1.65, 1.35, 0.9]], 0.05, 8);
    m.peindre("#7b4a2a", { brille: 0.4 }).boite(0.35, 0.24, 1.25, 0.42, 0.24, 0.28, 0.05, "");
    m.peindre("#ffd257", { brille: 0.9, braise: 0.3 }).boule(0.35, 0.5, 1.25, 0.34, 0.14, 0.22, 16);
    return { acteurs: [f("gobelin", 2.2, 0.35, "victoire", { lacet: -0.35 })], vue: { cible: [0.15, 1.35, 0], demiL: 2.75 } };
  },
  piece({ m }) {
    studio(m, "#f4a7bd", "#f9c3d2");
    m.peindre("#ffffff", { brille: 0.7 }).tour(0, 0, 0, [[1.55, 0], [1.6, 0.06], [0.5, 0.12], [0, 0.12]], 40);
    let y = 0.12;
    const etage = (r: number, h: number, c: Couleur, haut: Couleur, x = 0) => {
      m.peindre(c, { brille: 0.4 }).tour(x, y, 0, [[r, 0], [r, h - 0.08], [r - 0.08, h], [0, h]], 40);
      m.peindre(haut, { brille: 0.8 }).tour(x, y + h - 0.12, 0, [[r + 0.03, 0.02], [r + 0.05, 0.08], [r - 0.05, 0.16], [0, 0.17]], 40);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        m.tube([[x + Math.cos(a) * (r + 0.02), y + h - 0.06, Math.sin(a) * (r + 0.02)], [x + Math.cos(a) * (r + 0.03), y + h - 0.2 - ((i * 7) % 5) * 0.035, Math.sin(a) * (r + 0.03)]], 0.06, 8);
      }
      y += h;
    };
    etage(1.25, 0.62, "#8a4b2a", "#5a2b16");
    etage(1.0, 0.55, "#fff3dc", "#e24a5a", 0.05);
    etage(0.78, 0.55, "#8fd0a0", "#3f9f6a", -0.06);
    // Quelqu'un a cru que c'était un hamburger
    m.peindre("#d99545", { brille: 0.4 }).boule(0.05, y + 0.06, 0, 0.62, 0.16, 0.62, 24);
    m.peindre("#6abf4b").tour(0.05, y + 0.16, 0, [[0.6, 0], [0.7, 0.03], [0.6, 0.07]], 24);
    m.peindre("#6b3218").tour(0.05, y + 0.2, 0, [[0.6, 0], [0.63, 0.08], [0.58, 0.16], [0, 0.16]], 24);
    m.peindre("#e0a050", { brille: 0.4 }).boule(0.05, y + 0.38, 0, 0.62, 0.34, 0.62, 24);
    m.peindre("#4fc3f7", { brille: 0.5 }).tube([[0.05, y + 0.68, 0], [0.05, y + 1.05, 0]], 0.045, 10);
    m.peindre("#ffd257", { braise: 1 }).boule(0.05, y + 1.16, 0, 0.055, 0.1, 0.055, 12);
    return { acteurs: [f("gorille", -2.15, 0.35, "fier", { lacet: 0.5 }), f("chat", 2.15, 0.35, "degoute", { lacet: -0.5 })], vue: { cible: [0, 1.75, 0], demiL: 2.85, pente: 0.14 } };
  },
};
