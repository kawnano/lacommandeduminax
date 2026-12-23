/**
 * Le décor de la Tierlist : l'ardoise dans son cadre de bois, ses plaques de couleur, sa tablette. Sur un grand écran, la salle autour :
 * parquet, plinthe, pendule, pupitre sous la carte en cours, et la fenêtre d'où vient la lumière quand il y a la place.
 * Tout part des places mesurées sur la page, en pixels (docs/design/univers/README.md).
 */
import { placer, type Image, type ImageDeFace, type MoteurDeFace, type ObjetDeFace, type Volume } from "@/components/jeux/de-face/moteur";
import { Maille } from "@/components/jeux/ville3d/briques";

export type Cadre = { left: number; top: number; width: number; height: number };
/** Les places de l'écran. `salle`, quand elle se voit : le haut du sol, le dessus du pupitre, et s'il est `libre` (pas de carte dessus). */
export type Plan = { l: number; h: number; ardoise: Cadre; bord: number; rangs: Cadre[]; plaques: { cadre: Cadre; texte: string }[]; salle: { sol: number; pupitre: Cadre; libre: boolean } | null; sombre: boolean };
export type Plaque = { volume: Volume; image: Image; x: number; y: number; l: number; h: number; choc: number };
export type Viser = (px: number, py: number, z?: number) => [number, number, number];

/** Les couleurs des lignes (src/styles/tierlist.css), plus franches : la lumière de la scène pâlit les couleurs claires. */
export const LIGNES = ["#fab93a", "#f0897a", "#83cf8b", "#74b0ee", "#98a5a3", "#c9a2ea"];
export const ENCRE = "#26302f";
const ARDOISE = "#243034";
const BOIS = "#6d573e";
const BOIS_SOMBRE = "#4c3c2a";
const POLICE = "Geologica, ui-sans-serif, system-ui, sans-serif";

export const canevas = (l: number, h = l) => {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(l));
  c.height = Math.max(2, Math.round(h));
  return c;
};

/** Un hasard toujours le même : le bois et la craie ne changent pas d'une fois sur l'autre. */
function hasard(graine: number) {
  let s = graine;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Le début d'une syllabe française : une consonne (ou « ch », « tr », « gn »…) suivie d'une voyelle. */
const SYLLABE = /^(?:[bcdfgkptv][hlr]|gn|qu|[bcdfghjklmnpqrstvwxz])[aeiouyàâäéèêëîïôöùûüœ]/i;
const INSEPARABLE = /^(?:[bcdfgkptv][hlr]|gn|qu)$/i;
/** Le plus long début de ce mot qui tient (avec son tiret), coupé entre deux syllabes si possible ; null si rien ne tient. */
function couper(mot: string, tient: (x: string) => boolean): [string, string] | null {
  let secours: [string, string] | null = null;
  for (let i = mot.length - 2; i >= 2; i--) {
    if (!tient(`${mot.slice(0, i)}-`)) continue;
    secours ??= [`${mot.slice(0, i)}-`, mot.slice(i)];
    if (SYLLABE.test(mot.slice(i)) && !INSEPARABLE.test(mot.slice(i - 1, i + 1))) return [`${mot.slice(0, i)}-`, mot.slice(i)];
  }
  return secours;
}

/**
 * Écrit un texte au milieu d'un carré, sur autant de lignes qu'il faut, aussi gros que possible. Jamais plus petit que `min` : les mots
 * trop longs sont alors coupés, et ce qui ne tient pas finit en « … ».
 */
export function ecrireAuMilieu(g: CanvasRenderingContext2D, texte: string, l: number, h: number, { max, min = 10, marge = 0.1 }: { max: number; min?: number; marge?: number }) {
  let bord = marge;
  const mots = texte.split(/\s+/);
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let t = Math.max(max, min); ; t = Math.max(min, t - 2)) {
    g.font = `600 ${t}px ${POLICE}`;
    // À la plus petite taille, le texte prend toute la carte et se resserre un peu.
    const serre = min > 40 && t <= min;
    if (serre) bord = 0.02;
    g.letterSpacing = serre ? `${-0.045 * t}px` : "0px";
    const large = l * (1 - bord * 2);
    const tient = (x: string) => g.measureText(x).width <= large;
    let lignes: string[] = [];
    const reste = [...mots];
    while (reste.length) {
      let m = reste.shift()!;
      if (t <= min && !tient(m)) {
        const c = couper(m, tient);
        if (c) {
          m = c[0];
          reste.unshift(c[1]);
        }
      }
      const avant = lignes.at(-1);
      if (avant !== undefined && tient(`${avant} ${m}`)) lignes[lignes.length - 1] = `${avant} ${m}`;
      else lignes.push(m);
    }
    const place = Math.max(1, Math.floor((h * (1 - bord * 2)) / (t * 1.08)));
    if (t > min && (lignes.length > place || !lignes.every(tient))) continue;
    if (lignes.length > place) {
      lignes = lignes.slice(0, place);
      let fin = lignes[place - 1].replace(/-$/, "");
      while (fin.length > 1 && !tient(`${fin}…`)) fin = fin.slice(0, -1).trimEnd();
      lignes[place - 1] = `${fin}…`;
    }
    lignes.forEach((x, i) => g.fillText(x, l / 2, h / 2 + t * 0.06 + (i - (lignes.length - 1) / 2) * t * 1.08));
    return;
  }
}

function eponge(m: Maille) {
  m.peindre("#f0b64a", { brille: 0.05 }).boite(0, 0, 0, 0.36, 0.13, 0.2, 0.07, "");
  m.peindre("#4c9a6a", { brille: 0.05 }).boite(0, -0.1, 0, 0.35, 0.05, 0.19, 0.04, "");
}

export type Decor = {
  objets: ObjetDeFace[];
  images: ImageDeFace[];
  plaques: Plaque[];
  /** Les couleurs des lignes : elles n'apparaissent qu'avec les plaques. */
  lignes: ImageDeFace;
  aiguilles: { x: number; y: number; z: number; e: number } | null;
  /** Le haut du cadre, et la place de l'éponge. */
  haut: number;
  eponge: { volume: Volume; place: [number, number, number]; e: number };
  liberer: () => void;
};

export function construireDecor(moteur: MoteurDeFace, plan: Plan, U: number, viser: Viser): Decor {
  const { ardoise: A, bord, rangs, salle, sombre } = plan;
  const tel = plan.l < 760;
  const jetables: { liberer: () => void }[] = [];
  const objets: ObjetDeFace[] = [];
  const images: ImageDeFace[] = [];
  const volume = (f: (m: Maille) => void) => {
    const m = new Maille();
    f(m);
    const v = moteur.mailler(m);
    jetables.push(v);
    return v;
  };
  /** Une image à plat sur un cadre de la page ; `dessin` travaille en pixels de la page. */
  const plat = (c: Cadre, z: number, echelle: number, dessin: (g: CanvasRenderingContext2D) => void, o: Partial<ImageDeFace> = {}): ImageDeFace => {
    const toile = canevas(c.width * echelle, c.height * echelle);
    const g = toile.getContext("2d")!;
    g.scale(echelle, echelle);
    g.translate(-c.left, -c.top);
    dessin(g);
    const image = moteur.image(toile);
    jetables.push(image);
    const [x0, y0] = viser(c.left, c.top + c.height, z);
    const [x1, y1] = viser(c.left + c.width, c.top, z);
    return { image, M: placer((x0 + x1) / 2, (y0 + y1) / 2, z), l: x1 - x0, h: y1 - y0, ...o };
  };
  let aiguilles: Decor["aiguilles"] = null;
  const nuit: [number, number, number] = sombre ? [0.42, 0.42, 0.44] : [0.6, 0.6, 0.6];

  // --- Le mur, et le jour d'une fenêtre dessus ---
  const [dx, haut] = viser(plan.l, 0);
  objets.push({ maille: volume((m) => m.peindre("#ffffff", { brille: 0 }).boite(0, 0, -0.5, dx * 1.6 + 1, haut * 1.6 + 2, 0.1, 0, "")), teinte: sombre ? [0.012, 0.018, 0.022] : [0.53, 0.575, 0.605] });
  const fenetre = salle && A.left > 900 ? { l: 340, h: Math.min(520, salle.sol * 0.62) } : null;
  if (!sombre)
    images.push(
      plat(
        { left: 0, top: 0, width: plan.l, height: plan.h },
        -0.385,
        Math.min(1, 700 / Math.max(plan.l, plan.h)),
        (g) => {
          const u = tel ? 74 : 120;
          g.filter = `blur(${tel ? 5 : 8}px)`;
          g.fillStyle = "#fffaf0";
          g.setTransform(g.getTransform().multiply(new DOMMatrix([1, 0.16, -0.42, 1, tel ? plan.l * 0.5 : fenetre ? 620 : plan.l * 0.1, tel ? -26 : 60])));
          for (let i = 0; i < 3; i++) for (let j = 0; j < (tel ? 3 : 4); j++) g.fillRect(i * u * 1.12, j * u * 1.12, u, u);
        },
        { force: 0.75 },
      ),
    );

  // --- L'ardoise, son cadre coupé d'onglet, sa tablette ---
  const [x0, y0] = viser(A.left, A.top + A.height);
  const [x1, y1] = viser(A.left + A.width, A.top);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const hl = (x1 - x0) / 2;
  const hh = (y1 - y0) / 2;
  const e = bord / U;
  const pi = Math.PI;
  const cadre = volume((m) => {
    m.peindre(ARDOISE, { brille: 0.05 }).boite(cx, cy, -0.12, hl - e * 0.5, hh - e * 0.5, 0.12, 0, "");
    const piece = (long: number, x: number, y: number, rz: number) =>
      m.poser(x, y, 0, { rz }, () => {
        const face = m.n;
        const z = [0.22, 0.3, 0.3, 0.2];
        const v = [0, 0.22, 0.72, 1];
        m.peindre(BOIS, { brille: 0.3 });
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.som(s * (long - v[i] * e), -v[i] * e, z[i], 0, i === 0 ? 0.6 : i === 3 ? -0.5 : 0, 1);
        for (let i = 0; i < 3; i++) m.quad(face + i * 2 + 2, face + i * 2 + 3, face + i * 2 + 1, face + i * 2);
        const tranche = m.n;
        m.peindre(BOIS, { brille: 0.2 });
        for (const [s, z2] of [
          [-1, 0.22],
          [1, 0.22],
          [1, -0.3],
          [-1, -0.3],
        ])
          m.som(s * long, 0, z2, 0, 1, 0);
        m.quad(tranche, tranche + 1, tranche + 2, tranche + 3);
        const dedans = m.n;
        m.peindre(BOIS_SOMBRE, { brille: 0.1 });
        for (const [s, z2] of [
          [-1, 0.2],
          [1, 0.2],
          [1, 0],
          [-1, 0],
        ])
          m.som(s * (long - e), -e, z2, 0, -1, 0.3);
        m.quad(dedans, dedans + 3, dedans + 2, dedans + 1);
      });
    piece(hl, cx, y1, 0);
    piece(hl, cx, y0, pi);
    piece(hh, x0, cy, pi / 2);
    piece(hh, x1, cy, -pi / 2);
    m.peindre(BOIS, { brille: 0.3 }).boite(cx, y0 + e * 0.2, 0.42, hl * 0.94, 0.06, 0.24, 0.04, "");
  });
  objets.push({ maille: cadre, teinte: nuit, sansOmbre: true });
  const tablette = y0 + e * 0.2 + 0.12;
  const craies = volume((m) => {
    ["#f5d67a", "#f2b9a6", "#b8d1ea"].forEach((c, i) => {
      const x = x0 + hl * 0.2 + i * 0.5;
      m.peindre(c, { brille: 0.05 }).tube(
        [
          [x, tablette, 0.4 + (i % 2) * 0.12],
          [x + 0.36, tablette, 0.5 - (i % 2) * 0.1],
        ],
        0.06,
        8,
      );
    });
  });
  objets.push({ maille: craies, teinte: sombre ? nuit : undefined, sansOmbre: true });

  // L'ombre de l'ardoise sur le mur.
  {
    const marge = 60;
    const c = canevas(A.width / 2 + marge * 2, A.height / 2 + marge * 2);
    const g = c.getContext("2d")!;
    g.filter = "blur(13px)";
    g.fillStyle = sombre ? "rgba(0,0,0,.6)" : "rgba(20,30,36,.42)";
    g.beginPath();
    g.roundRect(marge, marge, A.width / 2, A.height / 2, 8);
    g.fill();
    const image = moteur.image(c);
    jetables.push(image);
    images.push({ image, M: placer(cx + 0.16, cy - 0.34, -0.38), l: hl * 2 * (c.width / (A.width / 2)), h: hh * 2 * (c.height / (A.height / 2)) });
  }

  if (salle) images.push(...construireSalle());

  const fin = Math.min(2.5, 2048 / Math.max(A.width, A.height));
  const h = hasard(4);
  // Des traces d'éponge, puis les lignes, chacune teintée de sa couleur à gauche.
  images.push(
    plat(A, 0.008, Math.min(1, fin), (g) => {
      for (let i = 0; i < 12; i++) {
        const r = 70 + h() * 150;
        g.save();
        g.translate(A.left + h() * A.width, A.top + h() * A.height);
        g.rotate(h() * pi);
        g.scale(1, 0.3);
        const d = g.createRadialGradient(0, 0, 0, 0, 0, r);
        d.addColorStop(0, `rgba(235,240,232,${0.04 + h() * 0.04})`);
        d.addColorStop(1, "rgba(235,240,232,0)");
        g.fillStyle = d;
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.fill();
        g.restore();
      }
    }),
  );
  const lignes = plat(
    A,
    0.012,
    Math.min(fin, 1.5),
    (g) =>
      rangs.forEach((r, i) => {
        const d = g.createLinearGradient(r.left, 0, r.left + r.width, 0);
        d.addColorStop(0, `${LIGNES[i]}66`);
        d.addColorStop(0.75, `${LIGNES[i]}0f`);
        g.fillStyle = d;
        g.fillRect(r.left, r.top + 2, r.width, r.height - 4);
        if (!i) return;
        g.lineCap = "round";
        g.strokeStyle = "rgba(243,241,231,.34)";
        g.lineWidth = 2;
        g.setLineDash([8, 9]);
        g.beginPath();
        g.moveTo(r.left + 4, r.top);
        g.lineTo(r.left + r.width - 4, r.top);
        g.stroke();
      }),
    { grain: 0.3 },
  );
  // Le fil du bois sur les quatre pièces du cadre, et leurs coupes d'onglet.
  images.push(
    plat(A, 0.303, Math.min(fin, 2), (g) => {
      const { left: X, top: Y, width: L, height: H } = A;
      g.lineCap = "round";
      for (const [x, y, long, a] of [
        [X, Y, L, 0],
        [X + L, Y + H, L, pi],
        [X, Y + H, H, -pi / 2],
        [X + L, Y, H, pi / 2],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(long, 0);
        g.lineTo(long - bord, bord);
        g.lineTo(bord, bord);
        g.clip();
        for (let i = 0; i < long / 9; i++) {
          const u = h() * long;
          const v = bord * (0.2 + h() * 0.55);
          const w = 20 + h() * 70;
          g.strokeStyle = h() < 0.6 ? `rgba(40,24,10,${0.12 + h() * 0.2})` : `rgba(255,226,180,${0.08 + h() * 0.12})`;
          g.lineWidth = 0.5 + h();
          g.beginPath();
          g.moveTo(u, v);
          g.quadraticCurveTo(u + w / 2, v + (h() - 0.5) * 2.4, u + w, v);
          g.stroke();
        }
        g.strokeStyle = "rgba(30,18,8,.5)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(bord * 0.2, bord * 0.2);
        g.lineTo(bord * 0.76, bord * 0.76);
        g.stroke();
        g.restore();
      }
    }),
  );

  // --- Les plaques des lignes, aux couleurs du site, texte foncé ---
  const plaques = plan.plaques.map(({ cadre: c, texte }, i): Plaque => {
    const l = (c.width - (tel ? 10 : 18)) / U;
    const hp = Math.min(c.height - (tel ? 12 : 16), c.width * 1.25) / U;
    const [x, y] = viser(c.left + c.width / 2, c.top + c.height / 2, 0.1);
    const v = volume((m) => m.peindre(LIGNES[i], { brille: 0.35 }).boite(0, 0, 0, l / 2, hp / 2, 0.07, Math.min(0.16, l * 0.2), ""));
    const t = canevas(192, (192 * hp) / l);
    const g = t.getContext("2d")!;
    g.fillStyle = ENCRE;
    ecrireAuMilieu(g, texte, t.width, t.height, { max: texte.length > 2 ? 52 : 150, marge: 0.04 });
    const image = moteur.image(t);
    jetables.push(image);
    return { volume: v, image, x, y, l, h: hp, choc: 0 };
  });

  /** Un grand écran a la place de montrer la salle : le sol, la plinthe, la pendule, le pupitre, la fenêtre. */
  function construireSalle(): ImageDeFace[] {
    const poses: ImageDeFace[] = [];
    const [, ySol] = viser(0, salle!.sol, -0.4);
    const large = dx * 1.5 + 2;
    const planches = 26;
    objets.push({
      maille: volume((m) => {
        const alea = hasard(11);
        const p = (large * 2) / planches;
        for (let i = 0; i < planches; i++) {
          m.peindre(["#a9825a", "#a07a53", "#b28b62", "#987350"][Math.floor(alea() * 4)], { brille: 0.18 }).boite(-large + (i + 0.5) * p, ySol - 0.1, 4, p / 2 - 0.012, 0.1, 4.5, 0, "y-z-");
        }
        // La plinthe, puis le lambris bas.
        m.peindre("#e8ecee", { brille: 0.15 }).boite(0, ySol + 0.24, -0.33, large, 0.24, 0.07, 0.03, "");
      }),
      teinte: sombre ? [0.2, 0.2, 0.22] : [0.72, 0.7, 0.68],
    });
    {
      const P = salle!.pupitre;
      const z = 1.1;
      const [px0, py1] = viser(P.left, P.top, z);
      const [px1] = viser(P.left + P.width, P.top, z);
      const c = (px0 + px1) / 2;
      const l = (px1 - px0) / 2;
      objets.push({
        maille: volume((m) => {
          m.peindre("#a97f52", { brille: 0.3 }).boite(c, py1 - 0.1, z, l, 0.1, 0.62, 0.05, "");
          m.peindre("#8f6a43", { brille: 0.2 }).boite(c, py1 - 0.42, z - 0.05, l * 0.9, 0.24, 0.5, 0.05, "");
          for (const s of [-1, 1]) {
            m.peindre("#46545b", { brille: 0.6 }).tube(
              [
                [c + s * l * 0.84, py1 - 0.6, z + 0.4],
                [c + s * l * 0.9, ySol + 0.02, z + 0.5],
              ],
              0.055,
              8,
            );
            m.tube(
              [
                [c + s * l * 0.84, py1 - 0.6, z - 0.4],
                [c + s * l * 0.9, ySol + 0.02, z - 0.5],
              ],
              0.055,
              8,
            );
          }
          m.tube(
            [
              [c - l * 0.87, (py1 + ySol) / 2 - 0.3, z],
              [c + l * 0.87, (py1 + ySol) / 2 - 0.3, z],
            ],
            0.045,
            8,
          );
          if (!salle!.libre) return;
          // Personne au tableau : deux livres et une pomme.
          m.peindre("#c9473b", { brille: 0.3 }).boite(c - l * 0.45, py1 + 0.1, z, l * 0.3, 0.1, 0.36, 0.03, "");
          m.peindre("#fbfaf4", { brille: 0 }).boite(c - l * 0.45 + 0.03, py1 + 0.1, z + 0.01, l * 0.3 - 0.01, 0.07, 0.36, 0, "");
          m.poser(c - l * 0.43, py1 + 0.29, z, { ry: 0.25 }, () => m.peindre("#3f7fae", { brille: 0.3 }).boite(0, 0, 0, l * 0.26, 0.09, 0.32, 0.03, ""));
          m.peindre("#d8352a", { brille: 0.7 }).boule(c + l * 0.42, py1 + 0.24, z, 0.27, 0.24, 0.27, 18);
          m.peindre("#5b4024", { brille: 0.1 }).tube(
            [
              [c + l * 0.42, py1 + 0.44, z],
              [c + l * 0.44, py1 + 0.6, z],
            ],
            0.025,
            6,
          );
          m.peindre("#5fa64a", { brille: 0.3 }).boule(c + l * 0.42 + 0.13, py1 + 0.56, z, 0.12, 0.03, 0.07, 10);
        }),
        teinte: sombre ? [0.35, 0.35, 0.36] : [0.8, 0.8, 0.78],
      });
    }
    // La pendule, au-dessus du Contrôleur.
    const droite = plan.l - (A.left + A.width);
    if (droite > 200) {
      const r = Math.min(droite * 0.2, 74);
      const [x, y, z] = viser(A.left + A.width + droite / 2, Math.max(A.top + r + 26, 120), -0.3);
      const e2 = r / U;
      objets.push({
        maille: volume((m) => {
          m.poser(x, y, z, { rx: pi / 2 }, () => {
            m.peindre(BOIS, { brille: 0.4 }).tour(0, 0, 0, [[0, 0], [e2, 0], [e2, 0.16], [e2 * 0.88, 0.2], [e2 * 0.86, 0.1]], 40);
            m.peindre("#fbfaf4", { brille: 0.2 }).tour(0, 0, 0, [[e2 * 0.87, 0.1], [0, 0.1]], 40);
          });
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * pi * 2;
            const g = i % 3 ? 0.03 : 0.07;
            m.poser(x + Math.sin(a) * e2 * 0.72, y + Math.cos(a) * e2 * 0.72, z + 0.11, { rz: -a }, () => m.peindre(ENCRE, { brille: 0 }).boite(0, 0, 0, e2 * 0.025, e2 * g, 0.008, 0, ""));
          }
        }),
        teinte: sombre ? [0.35, 0.35, 0.36] : [0.72, 0.72, 0.72],
      });
      aiguilles = { x, y, z: z + 0.13, e: e2 };
    }
    // La fenêtre d'où vient la lumière.
    if (fenetre) {
      const { l, h: hf } = fenetre;
      const left = Math.max(60, A.left * 0.12);
      const top = Math.max(96, (salle!.sol - hf) * 0.38);
      const ciel = { left, top, width: l, height: hf };
      poses.push(
        plat(
          ciel,
          -0.37,
          1,
          (g) => {
            const d = g.createLinearGradient(0, top, 0, top + hf);
            d.addColorStop(0, sombre ? "#0b1524" : "#8cc4ec");
            d.addColorStop(1, sombre ? "#22344a" : "#dff0f8");
            g.fillStyle = d;
            g.fillRect(left, top, l, hf);
            if (sombre) {
              g.fillStyle = "#e9eef5";
              const alea = hasard(9);
              for (let i = 0; i < 40; i++) g.fillRect(left + alea() * l, top + alea() * hf * 0.8, 2, 2);
              return;
            }
            g.fillStyle = "rgba(255,255,255,.85)";
            for (const [x, y, r] of [[0.28, 0.3, 34], [0.4, 0.27, 46], [0.53, 0.31, 32], [0.68, 0.6, 26], [0.78, 0.58, 34], [0.88, 0.61, 24]]) {
              g.beginPath();
              g.arc(left + x * l, top + y * hf, r, 0, 7);
              g.fill();
            }
          },
          { fidele: 1 },
        ),
      );
      const [a0, b0] = viser(left, top + hf, -0.3);
      const [a1, b1] = viser(left + l, top, -0.3);
      const mx = (a0 + a1) / 2;
      const my = (b0 + b1) / 2;
      const lx = (a1 - a0) / 2;
      const ly = (b1 - b0) / 2;
      objets.push({
        maille: volume((m) => {
          m.peindre("#f4f6f6", { brille: 0.3 });
          for (const s of [-1, 1]) {
            m.boite(mx + s * lx, my, -0.28, 0.14, ly + 0.14, 0.12, 0.04, "");
            m.boite(mx, my + s * ly, -0.28, lx + 0.14, 0.14, 0.12, 0.04, "");
          }
          m.boite(mx, my, -0.3, 0.08, ly, 0.08, 0.03, "");
          m.boite(mx, my + ly * 0.12, -0.3, lx, 0.08, 0.08, 0.03, "");
          m.boite(mx, my - ly - 0.2, -0.12, lx + 0.34, 0.07, 0.3, 0.03, "");
        }),
        teinte: sombre ? [0.3, 0.3, 0.32] : [0.75, 0.76, 0.77],
      });
    }
    return poses;
  }

  const vEponge = volume(eponge);
  return {
    objets,
    images,
    plaques,
    lignes,
    aiguilles,
    haut: y1,
    eponge: { volume: vEponge, place: [x1 - hl * 0.28, tablette + 0.07, 0.46], e: tel ? 0.8 : 1 },
    liberer: () => {
      for (const j of jetables) j.liberer();
    },
  };
}
