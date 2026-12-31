import { imageSite } from "@/lib/images";
import type { Dessin } from "@/lib/plus-ou-moins";

/**
 * Les images des cartes qui n'en ont pas d'autre, dessinées ici : maillots, drapeaux, monuments, paysages, astres, voitures, enseignes, et les films, séries et disques
 * qui remplacent les vraies affiches tant que la réserve n'est pas remplie. Cadre commun : 160 x 110, le sujet au centre.
 */
/** Sur une carte plus haute que le dessin, sa première et sa dernière ligne s'étirent : le ciel monte, le sol descend, et rien n'est coupé. */
const bord = (d: string, y: number, ligne: number) => `<svg x="0" y="${y}" width="160" height="160" viewBox="0 ${ligne} 160 .4" preserveAspectRatio="none">${d}</svg>`;
const svg = (d: string) => `<svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bord(d, -159.8, 0.1)}${bord(d, 109.8, 109.5)}${d}</svg>`;
const R = (x: number, y: number, w: number, h: number, f: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}"/>`;
const C = (x: number, y: number, r: number, f: string, plus = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${plus}/>`;
const P = (d: string, f: string, plus = "") => `<path d="${d}" fill="${f}" ${plus}/>`;
const T = (d: string, c: string, e = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/>`;
const etoile = (x: number, y: number, r: number, f: string, tour = 0) =>
  `<polygon fill="${f}" points="${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2 + tour, q = i % 2 ? r * 0.382 : r; return `${(x + q * Math.cos(a)).toFixed(1)},${(y + q * Math.sin(a)).toFixed(1)}`; }).join(" ")}"/>`;

/* ---------- Pays : un drapeau qui flotte sur son mât ---------- */
const L = 100, H = 66; // le drapeau, avant de le poser
const vert3 = (a: string, b: string, c: string) => R(0, 0, L / 3, H, a) + R(L / 3, 0, L / 3 + 0.5, H, b) + R((2 * L) / 3, 0, L / 3, H, c);
const hor = (...c: string[]) => c.map((f, i) => R(0, (i * H) / c.length, L, H / c.length + 0.4, f)).join("");
const croix = (fond: string, a: string, b?: string) => R(0, 0, L, H, fond) + R(28, 0, 16, H, a) + R(0, 25, L, 16, a) + (b ? R(32, 0, 8, H, b) + R(0, 29, L, 8, b) : "");
const croissant = (x: number, y: number, r: number, c: string, fond: string, dec: number) => C(x, y, r, c) + C(x + dec, y, r * 0.8, fond);
const DRAPEAUX: Record<string, string> = {
  inde: hor("#ff9933", "#fff", "#138808") + `<circle cx="50" cy="33" r="8.5" fill="none" stroke="#1a2a80" stroke-width="1.6"/>` + Array.from({ length: 12 }, (_, i) => T(`M50 33L${50 + 8 * Math.cos((i * Math.PI) / 6)} ${33 + 8 * Math.sin((i * Math.PI) / 6)}`, "#1a2a80", 0.7)).join(""),
  chine: R(0, 0, L, H, "#de2910") + etoile(18, 17, 11, "#ffde00") + etoile(35, 7, 3.6, "#ffde00", 0.4) + etoile(41, 14, 3.6, "#ffde00", 0.8) + etoile(41, 23, 3.6, "#ffde00") + etoile(35, 30, 3.6, "#ffde00", 0.4),
  usa: Array.from({ length: 13 }, (_, i) => R(0, (i * H) / 13, L, H / 13 + 0.3, i % 2 ? "#fff" : "#b22234")).join("") + R(0, 0, 42, (H * 7) / 13, "#3c3b6e") + Array.from({ length: 20 }, (_, i) => etoile(6 + (i % 5) * 7.6, 5.5 + Math.floor(i / 5) * 8.2, 2.5, "#fff")).join(""),
  indonesie: hor("#e70011", "#fff"),
  nigeria: vert3("#008753", "#fff", "#008753"),
  bresil: R(0, 0, L, H, "#009739") + P("M50 6L92 33L50 60L8 33Z", "#fedd00") + C(50, 33, 14.5, "#012169") + T("M36.5 30Q51 26 63.5 38", "#fff", 2.6),
  russie: hor("#fff", "#0039a6", "#d52b1e"),
  egypte: hor("#ce1126", "#fff", "#1a1a1a") + P("M50 26l6 3-1 9-5 3-5-3-1-9z", "#c09300"),
  japon: R(0, 0, L, H, "#fff") + C(50, 33, 19, "#bc002d"),
  vietnam: R(0, 0, L, H, "#da251d") + etoile(50, 35, 21, "#ffde00"),
  turquie: R(0, 0, L, H, "#e30a17") + croissant(37, 33, 17, "#fff", "#e30a17", 4.5) + etoile(61, 33, 8.5, "#fff", -0.3),
  allemagne: hor("#1a1a1a", "#dd0000", "#ffce00"),
  france: vert3("#0b2a8a", "#fff", "#e1000f"),
  italie: vert3("#008c45", "#f4f5f0", "#cd212a"),
  espagne: R(0, 0, L, H, "#aa151b") + R(0, H / 4, L, H / 2, "#f1bf00") + R(26, 25, 12, 15, "#aa151b", 3),
  algerie: R(0, 0, L / 2, H, "#006233") + R(L / 2, 0, L / 2, H, "#fff") + P("M57 17.5A17 17 0 1 0 57 48.5A14 14 0 1 1 57 17.5Z", "#d21034") + etoile(58, 33, 8, "#d21034", -0.3),
  maroc: R(0, 0, L, H, "#c1272d") + `<path d="M50 14L61.2 48.4L31.9 27.1H68.1L38.8 48.4Z" fill="none" stroke="#006233" stroke-width="3.4" stroke-linejoin="round"/>`,
  pologne: hor("#fff", "#dc143c"),
  coteivoire: vert3("#f77f00", "#fff", "#009e60"),
  cameroun: vert3("#007a5e", "#ce1126", "#fcd116") + etoile(50, 34, 11, "#fcd116"),
  senegal: vert3("#00853f", "#fdef42", "#e31b23") + etoile(50, 34, 11, "#00853f"),
  paysbas: hor("#ae1c28", "#fff", "#21468b"),
  tunisie: R(0, 0, L, H, "#e70013") + C(50, 33, 19, "#fff") + croissant(48, 33, 13, "#e70013", "#fff", 4.5) + etoile(54, 33, 7, "#e70013", -0.3),
  belgique: vert3("#1a1a1a", "#fdda24", "#ef3340"),
  suede: croix("#006aa7", "#fecc00"),
  portugal: R(0, 0, 40, H, "#046a38") + R(40, 0, 60, H, "#da291c") + C(40, 33, 12.5, "#ffe900") + R(33, 26, 14, 15, "#da291c", 4) + R(36.5, 29, 7, 9, "#fff", 2),
  suisse: R(0, 0, L, H, "#da291c") + R(43, 13, 14, 40, "#fff") + R(30, 26, 40, 14, "#fff"),
  islande: croix("#02529c", "#fff", "#dc1e35"),
};
/** Les autres pays : une image par drapeau (flag-icons, licence MIT), à la même place que les drapeaux dessinés. */
const image = (code: string) => `<image href="${imageSite(`/jeux/plus-ou-moins/drapeaux/${code}.webp`)}" width="${L}" height="${H}" preserveAspectRatio="none"/>`;
const drapeau = (id: string) => svg(`<rect width="160" height="110" fill="#8fc9ee"/>${C(132, 18, 30, "#a9d8f5")}${P("M-5 110Q30 84 78 98T165 92V112H-5Z", "#6fb1dc")}<rect x="24" y="12" width="4.5" height="100" rx="2" fill="#f7fafb"/><circle cx="26.2" cy="11" r="4.4" fill="#f2b92c"/><g transform="translate(29 17)"><clipPath id="d-${id}"><path d="M0 0Q25 -6 50 0T100 0V66Q75 72 50 66T0 66Z"/></clipPath><g clip-path="url(#d-${id})"><g transform="translate(0 -4) scale(1 1.12)">${DRAPEAUX[id] ?? image(id)}</g><path d="M22 -8h18v84H22zM72 -8h16v84H72z" fill="#000" opacity=".09"/></g></g>`);

/* ---------- Mercato : le maillot du club d'arrivée ---------- */
const CORPS = "M58 20Q80 34 102 20L128 33L119 56L107 51V98H53V51L41 56L32 33Z";
const raies = (a: string, b: string, n = 5) => Array.from({ length: n }, (_, i) => R(53 + (i * 54) / n, 14, 54 / n + 0.3, 88, i % 2 ? b : a)).join("");
const MAILLOTS: Record<string, readonly string[]> = {
  paris: ["#14264d", R(72, 14, 16, 88, "#d8273a") + R(70, 14, 2, 88, "#fff") + R(88, 14, 2, 88, "#fff"), "#14264d"],
  liverpool: ["#c8202f", "", "#c8202f"],
  atletico: ["#d32a34", raies("#d32a34", "#fff", 7), "#d32a34"],
  chelsea: ["#1f49b6", "", "#1f49b6"],
  barcelone: ["#1c3f94", raies("#1c3f94", "#a3163f", 5), "#a3163f"],
  manutd: ["#cf1f2b", "", "#cf1f2b", "#161616"],
  madrid: ["#fbfbf8", "", "#fbfbf8", "#c9a227"],
  mancity: ["#7fc0ea", "", "#7fc0ea", "#fff"],
  arsenal: ["#d8202a", "", "#f6f4ee"],
  tottenham: ["#f7f7f4", "", "#f7f7f4", "#16244a"],
  newcastle: ["#f4f4f1", raies("#17181c", "#f4f4f1", 7), "#17181c"],
  astonvilla: ["#6d1330", "", "#9cc9ea", "#f3c433"],
  juventus: ["#f4f4f1", raies("#17181c", "#f4f4f1", 7), "#f4f4f1", "#17181c"],
  milan: ["#c5202c", raies("#c5202c", "#17181c", 7), "#c5202c"],
  inter: ["#1a4fa8", raies("#1a4fa8", "#17181c", 7), "#1a4fa8"],
  naples: ["#3f9fdc", "", "#3f9fdc"],
  bayern: ["#d3172e", "", "#d3172e"],
  hilal: ["#1f55b5", "", "#1f55b5"],
  monaco: ["#e2202c", P("M20 10H132V24L28 104H20Z", "#fbfbf8"), "#e2202c"],
  galatasaray: ["#f0a51e", R(80, 10, 60, 94, "#a3142a"), "#a3142a"],
  ittihad: ["#f2c81e", raies("#17181c", "#f2c81e", 7), "#f2c81e", "#17181c"],
};
/** Les maillots clairs ont une encre sombre ; les rayés, un contour. */
const CLAIRS = new Set(["madrid", "tottenham"]);
/** La police du flocage n'a que les accents d'ici : « Szczęsny » perd le sien plutôt que de changer de police en plein mot. */
const lettres = (t: string) => t.replace(/[^\u0000-\u00ff]/g, (c) => ({ Ł: "L", ł: "l", Đ: "D", đ: "d", İ: "I", ı: "i" })[c] ?? c.normalize("NFD")[0]);
/** Le numéro, ou le nom floqué quand on ne montre pas de numéro : il rétrécit pour tenir entre les manches. */
const flocage = (t: string) => (/^\d+$/.test(t) ? 'y="80" font-size="30"' : `y="66" font-size="${Math.min(15, 72 / t.length).toFixed(1)}"`);
type Tenue = { cle: string; fond: string; motif?: string; manches: string; bord: string; encre: string; contour?: string };
const habit = ({ cle, fond, motif = "", manches, bord: ourlet, encre, contour }: Tenue, texte: string, terrain: readonly [string, string]) => {
  const id = `m-${cle}-${texte.replace(/\W/g, "")}`;
  return svg(`${R(0, 0, 160, 110, terrain[0])}${[0, 64, 128].map((x) => R(x, 0, 32, 110, terrain[1])).join("")}<circle cx="80" cy="55" r="46" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/>${T("M80 -4V114", "rgb(255 255 255/.5)", 2.5)}<path d="${CORPS}" fill="#0d3a20" opacity=".28" transform="translate(4 5)"/><clipPath id="${id}"><path d="${CORPS}"/></clipPath><g clip-path="url(#${id})">${R(28, 10, 104, 94, fond)}${motif}${P("M28 10H53V60H28zM107 10H132V60H107z", manches)}${P("M107 51V98H98Q104 74 98 30L128 33L119 56Z", "#000", 'opacity=".12"')}${T("M30 34L41 58M130 34L119 58", ourlet, 5)}</g>${T("M58 20Q80 36 102 20", ourlet, 5)}<text x="80" ${flocage(texte)} text-anchor="middle" font-family="Bungee,sans-serif" fill="${encre}" ${contour ? `stroke="${contour}" stroke-width="${/^\d/.test(texte) ? 5 : 3}" paint-order="stroke"` : ""}>${lettres(texte)}</text>`);
};
const maillot = (club: string, num: string) => {
  const [fond, motif, manches, col] = MAILLOTS[club];
  return habit({ cle: club, fond, motif, manches, bord: col ?? "#fff", encre: CLAIRS.has(club) ? "#26305a" : "#fff", contour: motif ? (club === "atletico" ? "#1c2f7a" : "#14264d") : undefined }, num, ["#3c9d5d", "#46aa68"]);
};

/* ---------- Footballeurs : le maillot de leur sélection, à leur nom ---------- */
/** Fond, seconde couleur (col, manches et flocage), et le motif s'il y en a un. */
const SELECTIONS: Record<string, readonly string[]> = {
  "Afrique du Sud": ["#ffb81c", "#0a7a4b"],
  "Albanie": ["#d8202a", "#17181c"],
  "Algérie": ["#fff", "#0a7a4b"],
  "Allemagne": ["#fff", "#17181c"],
  "Angleterre": ["#fff", "#14264d"],
  "Arabie saoudite": ["#0a7a4b", "#fff"],
  "Argentine": ["#8cc8ee", "#17181c", "rayes"],
  "Australie": ["#ffcd00", "#0a5a3c"],
  "Autriche": ["#d8202a", "#fff"],
  "Belgique": ["#c8202f", "#f7c600"],
  "Bosnie-Herzégovine": ["#0a3a93", "#fcd116"],
  "Brésil": ["#ffd400", "#0a7a3b"],
  "Bulgarie": ["#fff", "#0a7a4b"],
  "Cameroun": ["#0a7a4b", "#fcd116"],
  "Canada": ["#d8202a", "#fff"],
  "Cap-Vert": ["#0a3a93", "#fff"],
  "Chili": ["#d52b1e", "#fff"],
  "Colombie": ["#fcd116", "#0a3893"],
  "Corée du Sud": ["#d8202a", "#fff"],
  "Costa Rica": ["#d52b1e", "#fff"],
  "Croatie": ["#fff", "#d8202a", "damier"],
  "Côte d'Ivoire": ["#f58220", "#fff"],
  "Danemark": ["#c8102e", "#fff"],
  "Espagne": ["#c8102e", "#f7c600"],
  "Finlande": ["#fff", "#0a3a93"],
  "France": ["#1f3a93", "#fff"],
  "Gabon": ["#fcd116", "#0a5ab4"],
  "Ghana": ["#fff", "#17181c"],
  "Grèce": ["#fff", "#0a5ab4"],
  "Géorgie": ["#fff", "#d8202a"],
  "Hongrie": ["#c8202f", "#0a7a3b"],
  "Iran": ["#fff", "#d8202a"],
  "Irlande": ["#0a8a4b", "#fff"],
  "Irlande du Nord": ["#0a8a4b", "#fff"],
  "Islande": ["#0a4da2", "#fff"],
  "Italie": ["#1c6fd1", "#fff"],
  "Japon": ["#1a2f8f", "#fff"],
  "Liberia": ["#d8202a", "#fff"],
  "Macédoine du Nord": ["#d8202a", "#fcd116"],
  "Mali": ["#fcd116", "#0a7a4b"],
  "Maroc": ["#c1272d", "#0a7a3b"],
  "Mexique": ["#0a7a4b", "#fff"],
  "Monténégro": ["#c8202f", "#d9b26a"],
  "Nigéria": ["#0a8a4b", "#fff"],
  "Norvège": ["#c8202f", "#fff"],
  "Paraguay": ["#fff", "#d8202a", "rayes"],
  "Pays de Galles": ["#d8202a", "#fff"],
  "Pays-Bas": ["#f36c21", "#fff"],
  "Pologne": ["#fff", "#d8202a"],
  "Portugal": ["#b5121b", "#0a7a3b"],
  "Pérou": ["#fff", "#d8202a"],
  "Roumanie": ["#fcd116", "#0a3893"],
  "Russie": ["#c8202f", "#fff"],
  "Serbie": ["#c8202f", "#fff"],
  "Slovaquie": ["#1f5fbf", "#fff"],
  "Slovénie": ["#fff", "#0a7ab4"],
  "Suisse": ["#d8202a", "#fff"],
  "Suède": ["#ffd100", "#0a4da2"],
  "Sénégal": ["#fff", "#0a7a3b"],
  "Tchécoslovaquie": ["#d8202a", "#fff"],
  "Tchéquie": ["#d8202a", "#fff"],
  "Togo": ["#fcd116", "#0a7a4b"],
  "Trinité-et-Tobago": ["#d8202a", "#17181c"],
  "Tunisie": ["#fff", "#d8202a"],
  "Turquie": ["#d8202a", "#fff"],
  "URSS": ["#c8202f", "#fff"],
  "Ukraine": ["#ffd500", "#0a5ab4"],
  "Uruguay": ["#6cb4e4", "#17181c"],
  "Yougoslavie": ["#1f4fae", "#fff"],
  "Écosse": ["#0a2a5b", "#fff"],
  "Égypte": ["#c8202f", "#fff"],
  "Équateur": ["#ffd100", "#0a3893"],
  "États-Unis": ["#fff", "#14264d"],
};
/** Sur un fond clair, le nom prend la seconde couleur ; sur un fond sombre, la plus claire des deux. */
const clarte = (c: string) => { const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join("") : c.slice(1); const [r, v, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return (r * 3 + v * 6 + b) / 2550; };
const damier = (a: string, b: string) => Array.from({ length: 24 }, (_, i) => R(50 + (i % 4) * 15, 14 + Math.floor(i / 4) * 15, 15.3, 15.3, (i + Math.floor(i / 4)) % 2 ? b : a)).join("");
const selection = (pays: string, nom: string) => {
  const [fond, autre, motif] = SELECTIONS[pays] ?? ["#1f5fbf", "#fff"];
  const clair = clarte(fond) > 0.6;
  const encre = motif ? "#fff" : clair ? (clarte(autre) > 0.6 ? "#17181c" : autre) : clarte(autre) > 0.6 ? autre : "#fff";
  return habit({ cle: `s${Object.keys(SELECTIONS).indexOf(pays)}`, fond, motif: motif === "rayes" ? raies(fond, pays === "Argentine" ? "#fff" : autre, 7) : motif && damier(fond, autre), manches: fond, bord: autre, encre, contour: motif && "#14264d" }, nom, ["#2f8f7f", "#38998a"]);
};

/* ---------- Monuments : posés sur le même horizon, jamais à la même échelle ---------- */
const m1 = "#fff3df", m2 = "#ffd9a0", m3 = "#7a2f1d";
const MONUMENTS: Record<string, string> = {
  eiffel: P("M80 6L83 34L88 60L100 100H89Q80 78 71 100H60L72 60L77 34Z", m1) + R(70, 57, 20, 4.5, m3) + R(75, 33, 10, 3.5, m3) + R(79, 0, 2, 9, m1) + T("M66 84L93 70M94 84L67 70M74 54L85 42M86 54L75 42", m2, 1.6),
  burj: P("M78.5 0H81.5L83 26H87V44H91V62H96V80H102V100H58V88H63V70H68V52H72V34H76Z", m1) + P("M81.5 0L83 26H87V44H91V62H96V80H102V100H82Z", m2) + T("M66 90V78M73 90V60M80 90V20", m3, 1.2),
  liberte: R(62, 74, 36, 26, m3) + R(56, 92, 48, 8, m2) + P("M70 74L72 46Q80 38 88 46L91 74Z", "#8fd6bd") + P("M86 46L97 20L101 22L93 52Z", "#8fd6bd") + C(80, 35, 7, "#8fd6bd") + P("M72 31L66 22L75 26L76 17L80 25L85 17L85 26L93 23L88 31Z", "#8fd6bd") + P("M96 20Q92 10 99 3Q106 11 103 21Z", "#ffcf3f") + R(70, 52, 8, 13, "#6cbfa3", 1) + T("M80 50L78 73M86 54L85 73", "#6cbfa3", 1.8),
  empire: P("M79 0H81V14H84V24H90V38H95V62H102V100H58V62H65V38H70V24H76V14H79Z", m1) + P("M81 0V14H84V24H90V38H95V62H102V100H81Z", m2) + T("M68 94V66M74 94V42M86 94V42M92 94V66", m3, 1.5),
  bigben: R(68, 40, 24, 60, m1) + R(80, 40, 12, 60, m2) + R(65, 28, 30, 26, m1) + C(80, 41, 9.5, m3) + C(80, 41, 7.5, "#fff") + T("M80 41V36M80 41L84 43", m3, 1.6) + P("M65 28L74 14H86L95 28Z", m3) + P("M76 14L80 1L84 14Z", m3) + T("M74 60V96M86 60V96", m3, 1.4),
  pise: `<g transform="rotate(6 80 100)">${R(67, 24, 26, 76, m1, 2)}${R(82, 24, 11, 76, m2, 2)}${R(70, 13, 20, 12, m1, 2)}${[25, 37, 49, 61, 73, 85].map((y) => R(65, y, 30, 2.6, m3) + [70, 76, 82, 88].map((x) => R(x, y + 4.5, 2.6, 6, m3, 1.2)).join("")).join("")}</g>`,
  kheops: P("M80 22L142 100H18Z", m2) + P("M80 22L142 100H70Z", "#e79b52") + T("M64 42L78 42M52 57L76 57M41 72L73 72M29 87L71 87", "#e2a866", 1.6),
  arc: P("M44 28H116V100H96V72Q96 54 80 54T64 72V100H44Z", m1) + R(40, 22, 80, 8, m2) + R(42, 44, 76, 3, m3) + P("M96 72V100H116V28H104V60Z", m2) + R(49, 74, 10, 16, m3, 1) + R(101, 74, 10, 16, m3, 1) + R(50, 32, 60, 7, m2),
  montparnasse: R(64, 10, 32, 90, "#6a2a22") + R(82, 10, 14, 90, "#4f1d18") + Array.from({ length: 14 }, (_, i) => R(66, 14 + i * 6, 28, 2, "#ffcf7a")).join("") + R(48, 90, 64, 10, m1),
  sagrada: [[50, 34], [62, 22], [98, 22], [110, 34]].map(([x, y]) => P(`M${x - 6} 100Q${x - 6} ${y + 22} ${x} ${y}Q${x + 6} ${y + 22} ${x + 6} 100Z`, m2) + C(x, y, 2.4, "#ff5d47")).join("") + P("M70 100Q70 30 80 10Q90 30 90 100Z", m1) + T("M80 0V13M75.5 5H84.5", m1, 2.6) + P("M44 100V80L62 68L80 84L98 68L116 80V100Z", m1) + P("M73 100V88Q80 78 87 88V100Z", m3) + T("M50 60V70M62 50V62M98 50V62M110 60V70M80 34V60", m3, 1.8),
  hassan: R(66, 26, 28, 74, m1) + R(82, 26, 12, 74, m2) + R(72, 11, 16, 15, m1) + P("M72 11Q80 2 88 11Z", "#2f9a77") + T("M80 5V-1", "#f2b92c", 2) + P("M66 26h4v-4h4v4h4v-4h4v4h4v-4h4v4h4v5H66z", "#2f9a77") + R(70, 40, 20, 26, "#2f9a77", 2) + P("M74 62V52Q80 44 86 52V62Z", m1) + R(70, 74, 20, 4, "#2f9a77") + P("M20 100V82H66V100Z", m2) + P("M26 100V91Q30 86 34 91V100ZM40 100V91Q44 86 48 91V100ZM54 100V91Q58 86 62 91V100Z", m3),
  christ: P("M34 100Q58 76 80 76T126 100Z", "#4f8a4a") + R(72, 70, 16, 12, m2) + P("M73 70L74 34H86L87 70Z", m1) + P("M38 32Q60 28 74 30H86Q100 28 122 32V37Q100 42 88 42H72Q60 42 38 37Z", m1) + C(80, 23, 6.5, m1) + T("M80 44V68M84 46L83 68", m2, 1.8),
  taj: P("M60 58Q56 38 80 22Q104 38 100 58Z", m1) + T("M80 22V13", "#f2b92c", 2.4) + R(52, 58, 56, 34, m1) + P("M70 92V74Q80 60 90 74V92Z", m3) + P("M56 90V80Q60 74 64 80V90ZM96 90V80Q100 74 104 80V90Z", m2) + R(36, 92, 88, 8, m2) + [32, 124].map((x) => R(x - 3, 40, 6, 60, m1) + C(x, 38, 4.6, m1)).join(""),
  skytree: P("M78.8 0H81.2L82.5 26H86V32H83L84 46H88V54H84.5L93 100H67L75.5 54H72V46H76L77 32H74V26H77.5Z", m1) + T("M71 92L88 78M89 92L72 78M74 72L85 62M86 72L75 62", m2, 1.7),
  cntower: P("M79 0H81L82 30H84L88 100H72L76 30H78Z", m1) + P("M66 34Q80 26 94 34L90 42H70Z", m2) + R(64, 34, 32, 3.4, m3) + R(76, 16, 8, 5, m2, 2),
  atomium: (() => { const p = [[80, 12], [52, 30], [108, 30], [80, 46], [52, 64], [108, 64], [80, 82]]; const l = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [4, 6], [5, 6], [0, 3], [3, 4], [3, 5]]; return l.map(([a, b]) => T(`M${p[a]}L${p[b]}`, m2, 3)).join("") + T("M80 82V100M56 66L46 100M104 66L114 100", m3, 2.4) + p.map(([x, y]) => C(x, y, 9, m1) + C(x - 3, y - 3, 2.6, "#fff")).join(""); })(),
  roue: T("M80 50L58 100M80 50L102 100", m2, 5) + C(80, 48, 40, "none", `stroke="${m1}" stroke-width="4"`) + Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, x = 80 + 40 * Math.cos(a), y = 48 + 40 * Math.sin(a); return T(`M80 48L${x.toFixed(1)} ${y.toFixed(1)}`, m1, 1.2) + C(+x.toFixed(1), +y.toFixed(1), 4, m3); }).join("") + C(80, 48, 5, m3),
  arche: P("M52 100Q54 6 80 6T108 100H99Q98 16 80 16T61 100Z", m1) + P("M80 6Q106 6 108 100H99Q98 16 80 16Z", m2),
};
const monument = (id: string) => svg(`<rect width="160" height="110" fill="#f08a4b"/>${C(118, 46, 26, "#ffb469")}${P("M-5 74Q26 62 62 72T165 66V112H-5Z", "#e0703a")}${R(-5, 99, 170, 14, "#a8452a")}${MONUMENTS[id]}`);

/* ---------- Films : une petite affiche par film, une seule image forte ---------- */
const FILMS: Record<string, readonly string[]> = {
  titanic: ["#143a5c", C(128, 20, 9, "#f4edc9") + P("M92 74L108 34L118 48L128 26L150 74Z", "#dff1f8") + P("M118 48L128 26L150 74H122Z", "#a9cfe0") + P("M10 60H84L76 78H20Z", "#1a1a22") + P("M20 60V52H72V60Z", "#f7f2e6") + [28, 42, 56].map((x) => R(x, 36, 7, 17, "#e98a2e") + R(x, 36, 7, 5, "#1a1a22")).join("") + R(-5, 74, 170, 40, "#0c2740") + T("M6 86H40M64 94H110M120 84H150", "#2f6488", 2.5)],
  anneaux: ["#2a1712", C(80, 55, 34, "none", 'stroke="#f3b73c" stroke-width="12"') + T("M54 38Q80 14 106 38", "#ffe7a1", 3) + T("M58 78l5-4 4 6 6-3 3 5 6-3 5 3 4-6 6 3 4-5", "#ff6a2b", 2)],
  parrain: ["#151213", C(80, 44, 20, "#b3121d") + T("M70 38Q80 28 90 38Q94 50 80 54Q68 50 74 42Q80 38 84 44", "#e8505a", 3) + T("M80 64Q78 84 84 106", "#4f7a45", 4) + P("M82 84Q98 72 106 80Q98 92 82 84Z", "#4f7a45")],
  interstellar: ["#0b0d18", [[20, 20], [40, 80], [130, 22], [142, 84], [104, 96], [60, 12], [14, 54]].map(([x, y]) => C(x, y, 1.4, "#fff")).join("") + C(80, 55, 29, "none", 'stroke="#f6a94a" stroke-width="6"') + `<ellipse cx="80" cy="57" rx="62" ry="8" fill="#ffd79a"/>` + P("M54 55A26 26 0 0 1 106 55Z", "#0b0d18") + `<ellipse cx="80" cy="59" rx="50" ry="4" fill="#fff1d6"/>`],
  gladiator: ["#d9a441", C(80, 60, 46, "#edc26b") + P("M56 46Q56 22 80 22T104 46V70L94 88H88V62H84V88H76V62H72V88H66L56 70Z", "#6c4a2a") + P("M76 26Q74 6 92 6Q104 10 106 28Q94 18 84 26Z", "#b3221c") + T("M58 50H102", "#caa05a", 3)],
  inception: ["#23353f", P("M80 14L84 40Q112 46 112 54T84 72L80 98L76 72Q48 62 48 54T76 40Z", "#c8d3d6") + P("M80 14L84 40Q112 46 112 54T84 72L80 98Z", "#8fa1a7") + `<ellipse cx="80" cy="100" rx="34" ry="4" fill="#14222a"/>`],
  forrest: ["#79b8dd", P("M36 88Q44 34 112 18Q118 64 62 82Z", "#fff") + T("M34 96Q60 66 104 26", "#9fb7c4", 2.6) + T("M62 70L58 52M74 58L72 40M88 46L88 28M66 74L88 70M80 60L104 52", "#cfdde5", 2)],
  matrix: ["#06130c", Array.from({ length: 16 }, (_, i) => R(4 + i * 10, (i * 37) % 60, 4, 30 + ((i * 23) % 40), i % 3 ? "#0f5a30" : "#1c9a50", 2)).join("") + `<g transform="rotate(-24 56 56)">${R(34, 45, 44, 22, "#d2232f", 11)}${R(56, 45, 22, 22, "#f0545d", 11)}</g><g transform="rotate(24 106 56)">${R(84, 45, 44, 22, "#2459cf", 11)}${R(106, 45, 22, 22, "#5a8cf2", 11)}</g>`],
  jurassic: ["#e6b12c", P("M80 12Q114 44 112 72Q108 100 80 100T48 72Q46 44 80 12Z", "#fff6df") + P("M80 12Q114 44 112 72Q108 100 80 100Q98 80 80 12Z", "#ecd9ab") + T("M58 58L68 66L76 56L86 68L94 58L103 64", "#6e4a16", 3.4)],
  dents: ["#5fc0d6", P("M58 70Q66 32 98 24Q88 48 102 70Z", "#2b4450") + P("M98 24Q88 48 102 70H92Q82 46 98 24Z", "#1c313b") + R(-5, 68, 170, 46, "#1d7f9d") + T("M10 78Q20 72 30 78T50 78M100 80Q110 74 120 80T140 80M56 94Q66 88 76 94T96 94", "#8fdcea", 3)],
  retour: ["#2b2452", C(80, 54, 36, "#f7efdc") + C(80, 54, 36, "none", 'stroke="#c78e2a" stroke-width="5"') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = (i * Math.PI) / 6; return T(`M${80 + 27 * Math.sin(a)} ${54 - 27 * Math.cos(a)}L${80 + 31 * Math.sin(a)} ${54 - 31 * Math.cos(a)}`, "#2b2452", 2.4); }).join("") + T("M80 54L63 42M80 54L89 30", "#2b2452", 4) + P("M128 4L112 34H122L114 60L138 26H126L136 4Z", "#ffe04a")],
  shrek: ["#5d8f3a", R(-5, 86, 170, 30, "#3f6a2b") + P("M80 22Q86 34 106 46Q122 60 112 80Q100 94 80 94T48 80Q38 60 54 46Q74 34 80 22Z", "#ead9a2") + T("M80 26Q60 50 66 92M80 26Q100 50 94 92M80 26V93", "#c0a760", 2.4) + T("M80 24Q76 12 66 6M80 24Q84 12 96 8", "#8dbb4e", 4)],
  lion: ["#e8742c", C(92, 50, 36, "#ffd257") + P("M-5 112V84Q30 70 44 58L84 44L90 50L70 66Q66 88 84 112Z", "#5a2417") + P("M70 44q2-10 9-9 6 1 5 8l-3 5h-10z", "#5a2417")],
  toystory: ["#7cc3ee", [[34, 34], [112, 24], [86, 68], [30, 88], [138, 84]].map(([x, y]) => C(x, y, 11, "#fff") + C(x - 11, y + 4, 8, "#fff") + C(x + 12, y + 4, 9, "#fff") + R(x - 13, y + 3, 28, 9, "#fff", 4)).join("")],
  avengers: ["#2b1b4d", C(80, 55, 46, "#3b2768") + ([["#ff4b4b", 0], ["#ffb12c", 1], ["#ffe95a", 2], ["#42d37c", 3], ["#3f9bff", 4], ["#b061ff", 5]] as [string, number][]).map(([c, i]) => { const a = (i * Math.PI) / 3 - Math.PI / 2, x = 80 + 32 * Math.cos(a), y = 55 + 32 * Math.sin(a); return P(`M${x} ${y - 11}L${x + 8} ${y - 3}L${x + 5} ${y + 10}H${x - 5}L${x - 8} ${y - 3}Z`, c) + P(`M${x} ${y - 11}L${x + 8} ${y - 3}H${x - 8}Z`, "#fff", 'opacity=".35"'); }).join("")],
  avatar: ["#0f3552", C(118, 34, 40, "#2d86a8") + C(104, 26, 40, "#0f3552", 'opacity=".35"') + [[46, 40, 1], [98, 66, 0.7], [22, 74, 0.55]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${P("M-30 0Q0 -14 30 0L14 18L2 34L-12 16Z", "#6a5a7d")}${P("M-30 0Q0 -14 30 0Q0 10 -30 0Z", "#4fd3a0")}${T("M-10 6V26M16 5V18", "#8ff0c8", 2.4)}</g>`).join("")],
  spiderman: ["#c3202b", Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 + 0.2; return T(`M80 55L${80 + 110 * Math.cos(a)} ${55 + 110 * Math.sin(a)}`, "#fff", 2.2); }).join("") + [16, 32, 50, 70].map((r) => P(Array.from({ length: 9 }, (_, i) => { const a = (i * Math.PI) / 4 + 0.2, b = a - Math.PI / 8; return i ? `Q${80 + r * 0.8 * Math.cos(b)} ${55 + r * 0.8 * Math.sin(b)} ${80 + r * Math.cos(a)} ${55 + r * Math.sin(a)}` : `M${80 + r * Math.cos(a)} ${55 + r * Math.sin(a)}`; }).join(""), "none", 'stroke="#fff" stroke-width="2.2"')).join("")],
  topgun: ["#f08b3e", C(80, 66, 34, "#ffd470") + R(-5, 84, 170, 30, "#7a2f3a") + P("M80 12L86 40L124 62V70L88 64L90 80L100 88V93L80 89L60 93V88L70 80L72 64L36 70V62L74 40Z", "#2a2130")],
  barbie: ["#ff5fa8", P("M24 74Q50 70 66 48Q82 24 112 20Q126 22 122 36Q104 40 96 60Q88 82 60 86H28Z", "#ff9fcb") + P("M24 74Q50 70 66 48L74 54Q60 80 28 86Z", "#fff") + P("M112 34L122 36L118 90H112Z", "#e02f86") + P("M112 20Q126 22 122 36L104 44Q108 30 112 20Z", "#e02f86")],
  mario: ["#6fb7ff", R(-5, 92, 170, 20, "#c96f35") + R(92, 52, 44, 42, "#37a845") + R(86, 40, 56, 16, "#48c45a", 2) + R(94, 42, 6, 12, "#a5ecae") + R(100, 58, 5, 34, "#7fdc8c") + [24, 50].map((x) => `<ellipse cx="${x}" cy="44" rx="9" ry="13" fill="#ffd23c"/><rect x="${x - 2}" y="36" width="4" height="16" fill="#d9921a"/>`).join("")],
  neige: ["#8fd0f2", [0, 60, 120].map((a) => `<g transform="rotate(${a} 80 55)">${T("M80 10V100M80 26L68 16M80 26L92 16M80 84L68 94M80 84L92 94M80 40L72 33M80 40L88 33M80 70L72 77M80 70L88 77", "#fff", 4.5)}</g>`).join("")],
  skyfall: ["#d8d4c8", C(80, 55, 48, "#fff") + C(80, 55, 48, "none", 'stroke="#17181c" stroke-width="5"') + C(80, 55, 30, "none", 'stroke="#17181c" stroke-width="2.5"') + T("M80 0V38M80 72V112M0 55H62M98 55H160", "#17181c", 2.5) + C(80, 55, 5, "#c3202b")],
  joker: ["#3f7d5a", C(80, 50, 44, "#f4f0e6") + P("M50 58Q80 92 110 58Q104 84 80 86T50 58Z", "#c3202b") + P("M58 26L64 46H52ZM102 26L108 46H96Z", "#2f6fb0") + C(58, 42, 4, "#17181c") + C(102, 42, 4, "#17181c") + C(80, 54, 6, "#c3202b")],
  chevalier: ["#161a26", P("M80 112L30 -5H130Z", "#3a4256") + C(80, 38, 30, "#f3e9b4") + P("M50 34Q58 36 62 42Q68 36 74 38L76 30L80 34L84 30L86 38Q92 36 98 42Q102 36 110 34Q108 52 92 50Q84 52 80 60Q76 52 68 50Q52 52 50 34Z", "#161a26")],
  oppenheimer: ["#1c1512", C(80, 40, 30, "#ff9b34") + C(58, 46, 18, "#f2742a") + C(102, 46, 18, "#f2742a") + C(80, 36, 18, "#ffe08a") + P("M70 60H90L96 96Q80 90 64 96Z", "#f2742a") + `<ellipse cx="80" cy="98" rx="56" ry="10" fill="#c9501e"/>`],
  potter: ["#5a1c22", T("M42 60H34M118 60H126M72 58Q80 50 88 58", "#17181c", 5) + C(56, 62, 16, "#f4e2b8", 'stroke="#17181c" stroke-width="5"') + C(104, 62, 16, "#f4e2b8", 'stroke="#17181c" stroke-width="5"') + P("M84 6L68 30H78L72 46L94 22H83L90 6Z", "#f3b73c")],
  nemo: ["#1f86b8", P("M112 55L138 36Q132 55 138 74Z", "#f2742a") + `<ellipse cx="76" cy="55" rx="42" ry="26" fill="#f7862e"/>` + P("M60 31Q52 55 60 79H72Q64 55 72 31Z", "#fff") + P("M92 35Q86 55 92 75H100Q96 55 100 35Z", "#fff") + C(46, 48, 6, "#fff") + C(45, 48, 3, "#17181c") + [[22, 26], [30, 14], [14, 44]].map(([x, y]) => C(x, y, 4, "none", 'stroke="#aee3f7" stroke-width="2"')).join("")],
  bohemian: ["#2a1a4a", P("M80 -5L20 112H140Z", "#f3b73c", 'opacity=".35"') + `<g transform="rotate(28 80 55)">${R(73, 44, 14, 60, "#17181c", 5)}${C(80, 34, 19, "#cfd6de")}${T("M62 30H98M62 38H98M74 16V52M86 16V52", "#8d98a5", 1.8)}${R(66, 48, 28, 6, "#8d98a5", 3)}</g>`],
  cars: ["#f3c04a", P("M58 112L74 40H86L102 112Z", "#3a3d45") + T("M80 50V56M80 66V76M80 88V104", "#fff", 3.5) + P("M-5 44L30 22L54 40H165V48H-5Z", "#d8702f") + P("M96 42L124 16L165 42Z", "#c25a24") + R(24, 72, 4, 30, "#6e4a16") + P("M10 58H42V74H10Z", "#c3202b")],
  troiscents: ["#8f1a16", C(80, 55, 40, "#c98a2e") + C(80, 55, 40, "none", 'stroke="#6b4312" stroke-width="5"') + T("M58 76L80 30L102 76", "#4a1410", 8)],
  oceans: ["#0f5a3c", `<g transform="rotate(-14 60 55)">${R(38, 24, 42, 60, "#fff", 5)}${P("M59 40Q71 52 71 60Q69 68 61 64L64 72H54L57 64Q49 68 47 60Q47 52 59 40Z", "#17181c")}</g><g transform="rotate(12 100 58)">${R(80, 28, 42, 60, "#fff", 5)}${P("M101 74Q84 58 88 49Q95 42 101 51Q107 42 114 49Q118 58 101 74Z", "#c3202b")}</g>`],
  django: ["#c94f2a", C(80, 60, 34, "#f0a04a") + P("M22 66Q50 54 56 56Q58 22 72 28L80 32L88 28Q102 22 104 56Q110 54 138 66Q110 80 80 80T22 66Z", "#2a1712") + P("M56 52Q80 62 104 52V58Q80 68 56 58Z", "#c3202b")],
  dune: ["#e59a52", C(116, 26, 13, "#fbe3b8") + C(134, 40, 6, "#fbe3b8") + P("M-5 66Q40 34 84 58T165 52V112H-5Z", "#c9702f") + P("M-5 84Q30 66 66 80Q104 96 165 74V112H-5Z", "#93441d")],
  chihiro: ["#1d2b4f", [[40, 40, 1], [84, 30, 1.25], [126, 48, 0.9]].map(([x, y, k]) => T(`M${x} -5V${y - 14 * k}`, "#0f1830", 2) + `<ellipse cx="${x}" cy="${y}" rx="${15 * k}" ry="${17 * k}" fill="#e8432e"/><ellipse cx="${x}" cy="${y}" rx="${7 * k}" ry="${17 * k}" fill="#ff7a4a"/>` + R(x - 7 * k, y - 18 * k, 14 * k, 4, "#17181c", 1) + R(x - 7 * k, y + 14 * k, 14 * k, 4, "#17181c", 1)).join("") + R(-5, 88, 170, 24, "#0f1830") + T("M8 98H42M70 100H104M120 96H150", "#e8432e", 2.5)],
  loup: ["#2f7d4a", [[36, 30, -16], [118, 26, 14], [40, 84, 10], [122, 82, -12]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">${R(x - 26, y - 13, 52, 26, "#9fd6a8", 3)}${C(x, y, 8, "#2f7d4a")}</g>`).join("") + P("M72 6H88L84 22H76Z", "#c3202b") + P("M76 22H84L96 86L80 104L64 86Z", "#e2303c")],
  pulp: ["#f3c433", P("M56 34H104L96 100H64Z", "#fff") + P("M58 52H102L99 78H61Z", "#f7a7bd") + P("M52 34Q56 12 80 12T108 34Z", "#ffe3ec") + C(80, 11, 6, "#c3202b") + T("M92 30L104 -4", "#c3202b", 5)],
  fight: ["#3a2a2e", `<g transform="rotate(-8 80 55)">${R(36, 30, 88, 50, "#f59ab8", 18)}${R(46, 38, 68, 34, "none", 12).replace('fill="none"', 'fill="none" stroke="#d96a90" stroke-width="3"')}</g>` + [[126, 22, 9], [140, 38, 5], [26, 88, 8], [42, 98, 4]].map(([x, y, r]) => C(x, y, r, "none", 'stroke="#f9d3df" stroke-width="2"')).join("")],
  ballon: ["#58b8d8", R(-5, 80, 170, 34, "#f0d79a") + C(80, 54, 34, "#f7f3e8") + T("M50 40Q80 50 110 40M48 64Q80 54 112 64M80 20V88", "#c9c2ae", 2.6) + P("M62 40Q80 30 98 42Q102 60 90 72Q72 76 64 64Z", "#b3221c", 'opacity=".85"') + C(73, 52, 3, "#f7f3e8") + C(89, 52, 3, "#f7f3e8") + T("M74 63Q81 67 88 62", "#f7f3e8", 2.4)],
};
const film = (id: string) => svg(`<rect width="160" height="110" fill="${FILMS[id][0]}"/>${FILMS[id][1]}`);

/* ---------- Séries : un objet, sur un fond uni ---------- */
const SERIES: Record<string, readonly string[]> = {
  breaking: ["#2f5d3a", P("M70 14H90V42L116 88Q118 98 108 98H52Q42 98 44 88L70 42Z", "#dff1e4") + P("M60 60H100L116 88Q118 98 108 98H52Q42 98 44 88Z", "#5cc7ea") + R(66, 10, 28, 7, "#fff", 3) + C(74, 80, 5, "#c5f0ff") + C(90, 88, 4, "#c5f0ff")],
  trone: ["#5b6b78", P("M76 6H84V64H76Z", "#e6edf0") + P("M80 6H84V64H80Z", "#aebbc2") + R(58, 62, 44, 7, "#c78e2a", 3) + R(76, 69, 8, 22, "#4a2f1c") + C(80, 95, 6, "#c78e2a") + P("M-5 112Q80 84 165 112Z", "#dfe8ea")],
  friends: ["#7a5ea8", R(44, 14, 72, 84, "#f3c433", 8) + R(56, 26, 48, 60, "#7a5ea8", 4) + C(80, 56, 4, "#17181c") + C(80, 56, 11, "none", 'stroke="#17181c" stroke-width="3"') + T("M60 98V108M100 98V108", "#f3c433", 5)],
  office: ["#c9d3d6", R(-5, 88, 170, 24, "#a9825a") + R(52, 40, 46, 50, "#fff", 6) + T("M98 52Q116 52 114 66T98 78", "#fff", 7) + R(52, 58, 46, 14, "#2f5d8a") + T("M64 30Q60 22 66 14M80 30Q76 22 82 14", "#8d98a5", 3)],
  lost: ["#1f6f8c", C(118, 28, 14, "#ffe08a") + P("M20 84Q80 40 140 84Z", "#2f7d4a") + T("M76 70Q84 46 78 28", "#5a3a20", 6) + T("M78 28Q60 18 50 32M78 28Q94 14 108 26M78 28Q70 10 58 12M78 28Q90 34 96 46", "#48c45a", 5) + R(-5, 82, 170, 32, "#144a5e")],
  prison: ["#8b9aa0", C(80, 55, 30, "#f0a04a") + [14, 42, 70, 98, 126, 154].map((x) => R(x - 5, -5, 10, 120, "#2a3338", 3) + R(x - 3, -5, 2.5, 120, "#56666a")).join("") + R(-5, 24, 170, 9, "#2a3338") + R(-5, 80, 170, 9, "#2a3338")],
  dexter: ["#f4f0ea", P("M80 10Q108 52 106 70Q102 96 80 96T54 70Q52 52 80 10Z", "#c3202b") + P("M66 60Q62 80 76 86", "none", 'stroke="#f0707a" stroke-width="5" stroke-linecap="round"') + [[28, 30, 6], [20, 74, 4], [134, 40, 5], [126, 88, 8]].map(([x, y, r]) => C(x, y, r, "#c3202b")).join("")],
  peaky: ["#3b3a3d", P("M30 58Q34 26 80 24T130 58Q132 66 122 66H40Q28 66 30 58Z", "#7d7568") + T("M80 24V60M56 28Q50 42 50 62M104 28Q110 42 110 62", "#5f584d", 2.5) + P("M24 66Q80 54 136 66Q124 84 80 82T24 66Z", "#5f584d") + T("M40 74Q80 66 120 74", "#dfe8ea", 2.5) + C(80, 24, 4, "#5f584d")],
  stranger: ["#1a1420", T("M-5 24Q40 54 80 34T165 30", "#2f5d3a", 3) + ([[18, 42, "#ff4b4b"], [46, 52, "#ffd23c"], [76, 46, "#3f9bff"], [106, 38, "#42d37c"], [138, 40, "#ff8a3c"]] as [number, number, string][]).map(([x, y, c]) => C(x, y + 6, 15, c, 'opacity=".22"') + `<ellipse cx="${x}" cy="${y + 6}" rx="6" ry="9" fill="${c}"/>` + R(x - 3, y - 6, 6, 5, "#2f5d3a")).join("") + T("M30 92L60 84L74 98L104 86L132 96", "#c3202b", 3)],
  casa: ["#c3202b", R(22, 30, 116, 58, "#8f1a16", 4) + R(18, 24, 116, 58, "#f2c9a0", 4) + R(24, 30, 104, 46, "none").replace('fill="none"', 'fill="none" stroke="#c9702f" stroke-width="2.5"') + T("M88 42Q74 36 68 48T72 66Q80 72 88 64M60 50H80M60 57H78", "#a3481c", 4)],
  squid: ["#12a08a", C(34, 55, 17, "none", 'stroke="#fff" stroke-width="6"') + P("M80 36L99 71H61Z", "none", 'stroke="#fff" stroke-width="6" stroke-linejoin="round"') + R(110, 38, 34, 34, "none").replace('fill="none"', 'fill="none" stroke="#f0418a" stroke-width="6"')],
  miroir: ["#20242a", R(50, 6, 60, 98, "#0a0b0d", 8) + R(55, 14, 50, 80, "#39424c", 3) + T("M84 14L76 40L96 52L70 66L86 94M76 40L55 34M96 52L105 44M70 66L55 74", "#e6edf0", 2)],
  marcheurs: ["#7c8a5a", P("M50 112V70L42 44Q42 36 49 40L58 60L56 22Q58 14 65 20L68 54L74 14Q80 8 84 16L82 56L94 24Q101 20 102 28L94 62L108 54Q116 54 112 62L96 84V112Z", "#a9b88a") + P("M60 78L74 86M72 96L90 90", "none", 'stroke="#5d6b40" stroke-width="3"') + R(-5, 100, 170, 14, "#4a3a2a")],
  parapluie: ["#5a7fa8", T("M20 10L14 26M52 4L46 20M128 8L122 24M148 30L142 46M30 70L24 86M136 78L130 94", "#a9c6e2", 3) + P("M28 60Q32 18 80 16T132 60Q122 50 110 60Q98 50 80 60Q62 50 50 60Q38 50 28 60Z", "#f6c72f") + P("M50 60Q56 24 80 16Q64 34 62 54ZM110 60Q104 24 80 16Q96 34 98 54Z", "#d9a41a") + T("M80 58V90Q80 100 90 98", "#5a3a20", 4)],
  bang: ["#2b5fa8", [0, 60, 120].map((a) => `<ellipse cx="80" cy="55" rx="46" ry="16" fill="none" stroke="#fff" stroke-width="3.5" transform="rotate(${a} 80 55)"/>`).join("") + C(80, 55, 9, "#e2303c") + C(126, 55, 5, "#ffd23c") + C(57, 15, 5, "#ffd23c") + C(57, 95, 5, "#ffd23c")],
  kaamelott: ["#7fa8c9", P("M30 112Q36 70 80 68T130 112Z", "#8a8f94") + P("M30 112Q36 70 80 68V112Z", "#a5abb0") + P("M76 30H84V74H76Z", "#f1f5f7") + R(60, 25, 40, 6, "#e0a92e", 3) + R(77, 6, 6, 20, "#5a2417") + C(80, 6, 5, "#e0a92e") + T("M52 14L44 6M108 14L116 6M46 32H34M114 32H126", "#fff", 3)],
  malcolm: ["#f6d23c", C(80, 55, 34, "#fff") + C(80, 55, 34, "none", 'stroke="#d9601a" stroke-width="6"') + P("M66 44A12 12 0 1 1 86 54Q80 58 80 64", "none", 'stroke="#d9601a" stroke-width="7" stroke-linecap="round"') + C(80, 77, 4.5, "#d9601a")],
  sherlock: ["#3f4d5a", P("M40 62Q44 30 80 28T120 62Z", "#a88a5c") + P("M24 72Q40 56 64 62L58 72ZM136 72Q120 56 96 62L102 72Z", "#7d6440") + T("M80 28V60M60 34V60M100 34V60M46 48H114", "#7d6440", 2.4) + C(80, 27, 4, "#7d6440") + T("M108 84H86Q76 84 76 92Q76 102 66 102H56Q48 102 48 92V84H66V92", "#5a2f1a", 5)],
  chernobyl: ["#5f6a5a", C(80, 55, 42, "#f3c433") + [0, 120, 240].map((a) => `<path d="M80 55L62 24A36 36 0 0 1 98 24Z" fill="#17181c" transform="rotate(${a} 80 55)"/>`).join("") + C(80, 55, 11, "#f3c433") + C(80, 55, 6.5, "#17181c")],
  house: ["#dce9ee", T("M58 34Q58 16 74 16T90 34V104", "#6e3f1f", 8) + R(108, 58, 22, 40, "#f08a3c", 4) + R(106, 50, 26, 10, "#fff", 3) + R(108, 70, 22, 14, "#fff") + `<g transform="rotate(-30 40 82)">${R(26, 77, 28, 11, "#fff", 5.5)}${R(40, 77, 14, 11, "#e2303c", 5.5)}</g>`],
  vikings: ["#3f6f8c", P("M76 12H84V74H76Z", "#5a3a20") + P("M44 18H116Q124 38 116 56H44Q36 38 44 18Z", "#f4ead2") + [54, 78, 102].map((x) => R(x - 6, 18, 12, 38, "#c3202b")).join("") + P("M14 58Q22 60 28 74H132Q138 60 146 58Q146 92 112 94H48Q14 92 14 58Z", "#6e4426") + [44, 62, 80, 98, 116].map((x) => C(x, 78, 7, "#e0a92e")).join("") + R(-5, 92, 170, 20, "#1f4a63")],
  suits: ["#2a3547", P("M42 112L58 10H102L118 112Z", "#fff") + P("M34 112V16L60 8L80 60V112Z", "#1a2230") + P("M126 112V16L100 8L80 60V112Z", "#141b27") + P("M74 14H86L83 24H77Z", "#8f1a16") + P("M77 24H83L88 56L80 66L72 56Z", "#c3202b")],
  arcane: ["#241a3a", P("M80 8L104 40L92 98H68L56 40Z", "#4fd3f2") + P("M80 8L104 40H56Z", "#b6f3ff") + P("M80 40L92 98H68Z", "#2a9fd0") + [[28, 30], [132, 26], [24, 84], [138, 80]].map(([x, y]) => P(`M${x} ${y - 8}L${x + 6} ${y}L${x} ${y + 8}L${x - 6} ${y}Z`, "#f0418a")).join("")],
  chrono: ["#0b0b0c", `<g fill="none" stroke="#ffb02c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M42 30H72V54H42V80H72"/><path d="M88 30V54H118M118 30V80"/></g>`],
  xfiles: ["#16241f", P("M58 34L20 112H140L102 34Z", "#b9f2c4", 'opacity=".35"') + `<ellipse cx="80" cy="32" rx="46" ry="12" fill="#8d98a5"/>` + P("M58 26Q62 8 80 8T102 26Q80 34 58 26Z", "#cfe9d6") + [50, 70, 90, 110].map((x) => C(x, 36, 3, "#ffe95a")).join("")],
  boule: ["#7cc3ee", C(80, 55, 42, "#f08a1e") + C(68, 40, 16, "#ffc069", 'opacity=".7"') + etoile(66, 48, 9, "#c3202b") + etoile(94, 46, 9, "#c3202b") + etoile(68, 74, 9, "#c3202b") + etoile(94, 72, 9, "#c3202b")],
  cahier: ["#7a1a20", `<g transform="rotate(-7 80 55)">${R(48, 10, 66, 90, "#e9e2d2", 3)}${R(44, 8, 66, 90, "#121214", 3)}${T("M56 28H98M62 38H92", "#e9e2d2", 3)}</g>` + P("M112 70Q132 58 146 66Q138 82 120 82Z", "#c3202b")],
};
const serie = (id: string) => svg(`<rect width="160" height="110" fill="${SERIES[id][0]}"/>${SERIES[id][1]}`);

/* ---------- Musique : un disque, aux couleurs de l'artiste. ---------- */
const vinyle = (fond: string, rond: string, sigle: string) => svg(`<rect width="160" height="110" fill="${fond}"/>${C(80, 55, 49, "#15161a")}${[43, 37, 31].map((r) => C(80, 55, r, "none", 'stroke="#33363d" stroke-width="1.6"')).join("")}${P("M80 55L112 17A49 49 0 0 1 126 38Z", "#fff", 'opacity=".12"')}${P("M80 55L48 93A49 49 0 0 1 34 72Z", "#fff", 'opacity=".12"')}${C(80, 55, 25, rond)}<text x="80" y="56" text-anchor="middle" dominant-baseline="central" font-family="Bungee" font-size="${sigle.length > 2 ? 14 : 19}" fill="#10282a">${sigle}</text>`);

/* ---------- Gratte-ciel : la même taille pour tous, la hauteur est la question ---------- */
const ciel = "#33507e", vitre = "#ffd98a";
const fenetres = (x: number, y: number, l: number, h: number) => Array.from({ length: l * h }, (_, i) => R(x + (i % l) * 7, y + Math.floor(i / l) * 8, 4, 4.6, (i * 7) % 5 ? vitre : "#5a4a63")).join("");
const TOURS = [
  R(62, 14, 36, 90, m1) + R(82, 14, 16, 90, m2) + R(77, 2, 3, 14, m1) + fenetres(66, 22, 4, 9),
  P("M60 104V34L80 8L100 34V104Z", m1) + P("M80 8L100 34V104H80Z", m2) + fenetres(66, 40, 4, 7),
  R(56, 62, 48, 42, m1) + R(63, 36, 34, 30, m1) + R(70, 14, 20, 26, m1) + P("M80 14H90V36H97V62H104V104H80Z", m2) + R(78.6, 0, 2.8, 16, m1) + fenetres(66, 70, 4, 4) + fenetres(73, 20, 2, 6),
  P("M62 104Q56 50 74 10H92Q104 56 98 104Z", m1) + P("M84 10H92Q104 56 98 104H84Z", m2) + [28, 42, 56, 70, 84].map((y) => T(`M63 ${y + 6}Q80 ${y - 3} 98 ${y + 6}`, m3, 2)).join(""),
  R(52, 26, 24, 78, m1) + R(66, 26, 10, 78, m2) + R(84, 10, 24, 94, m1) + R(98, 10, 10, 94, m2) + R(74, 50, 12, 6, m3) + fenetres(56, 34, 2, 8) + fenetres(88, 18, 2, 10),
];
const tour = (n: string) => svg(`${R(0, 0, 160, 110, ciel)}${C(126, 24, 11, "#f4e6bd")}${P("M-5 78H12V60H28V84H40V70H52V112H-5ZM165 66H148V82H132V58H116V88H104V112H165Z", "#25406b")}${R(-5, 103, 170, 10, "#1a2f52")}${TOURS[+n]}`);

/* ---------- Animaux, plats, jeux : une silhouette de game-icons.net (CC BY 3.0) sur son décor ---------- */
const AMBIANCES: Record<string, readonly [string, string]> = {
  soir: ["#d9683c", C(118, 34, 24, "#f2935a") + P("M-5 84Q40 70 84 82T165 78V112H-5Z", "#a8452a")],
  savane: ["#d08a2e", C(122, 28, 20, "#eeb75a") + P("M-5 86Q36 74 82 84T165 78V112H-5Z", "#96591f")],
  mer: ["#2277a8", P("M-5 30Q15 22 35 30T75 30T115 30T165 28V112H-5Z", "#1c6590") + P("M-5 78Q15 70 35 78T75 78T115 78T165 76V112H-5Z", "#154f74")],
  miel: ["#c98412", C(80, 55, 47, "#dd9d2f")],
  menthe: ["#23806a", C(80, 55, 47, "#2f977e")],
  cerise: ["#b32638", C(80, 55, 47, "#c93d4d")],
  prune: ["#633a86", C(80, 55, 47, "#774b9c")],
  nuit: ["#28365e", C(80, 55, 47, "#35467a")],
};
const icone = (nom: string, ambiance: string) => { const [fond, decor] = AMBIANCES[ambiance]; return svg(`${R(0, 0, 160, 110, fond)}${decor}<image href="${imageSite(`/jeux/plus-ou-moins/icones/${nom}.svg`)}" x="40" y="15" width="80" height="80"/>`); };

/* ---------- Montagnes, volcans, fleuves, mers, lacs, îles : un paysage tiré au sort par carte, toujours le même pour elle ---------- */
/** Une suite de nombres entre 0 et 1, toujours la même pour un même paysage. */
const suite = (n: number) => { let a = n * 7919 + 17; return (de: number, a_: number) => { a = (a * 16807) % 2147483647; return de + (a / 2147483647) * (a_ - de); }; };
/** Ciel, astre, lointains, terre claire, terre sombre, eau, reflets. */
const LUMIERES = [
  ["#8fcdf0", "#fff3c4", "#a9d3e0", "#6fb36a", "#4b8f55", "#2f8fc4", "#8fd3ee"],
  ["#f4a261", "#ffe3a3", "#e08a5a", "#b4643c", "#8a4530", "#3f7d95", "#ffc98a"],
  ["#6d5aa8", "#f7d9e8", "#8672bd", "#4c4088", "#372e6b", "#5f7fd6", "#d3dcff"],
  ["#7fd0c0", "#fdf6dc", "#9fdccd", "#3f9a78", "#2c7560", "#22808a", "#8fe0dc"],
  ["#263a69", "#f4f0dc", "#34497d", "#1f4a5a", "#163644", "#1c5580", "#6ea6cc"],
  ["#f2b8b0", "#fff6e0", "#dc9ea6", "#8f7ba6", "#6c5b86", "#5f86b8", "#cfe0f2"],
] as const;
type Hasard = ReturnType<typeof suite>;
/** Une ligne de crêtes, d'un bord à l'autre. */
const cretes = (h: Hasard, y: number, haut: number, f: string) => { let d = `M-5 112V${y}`; for (let x = 8; x < 165; x += h(12, 24)) d += `L${x.toFixed(1)} ${(y - h(0, haut)).toFixed(1)}`; return P(`${d}L165 ${y}V112Z`, f); };
const collines = (h: Hasard, y: number, f: string) => P(`M-5 112V${y}Q${h(15, 45).toFixed(0)} ${(y - h(8, 16)).toFixed(0)} ${h(68, 92).toFixed(0)} ${y}T165 ${(y - h(-4, 8)).toFixed(0)}V112Z`, f);
const sapin = (x: number, y: number, k: number, f: string) => P(`M${x} ${y - 20 * k}L${x + 7 * k} ${y - 6 * k}H${x + 3.5 * k}L${x + 9 * k} ${y + 3 * k}H${x - 9 * k}L${x - 3.5 * k} ${y - 6 * k}H${x - 7 * k}Z`, f);
const palmier = (x: number, y: number, k: number, f: string) => T(`M${x} ${y}Q${x + 5 * k} ${y - 16 * k} ${x + 2 * k} ${y - 30 * k}`, "#7a4a2a", 3.4 * k) + [[-16, 4], [-13, -7], [14, -8], [17, 3], [2, -13]].map(([a, b]) => T(`M${x + 2 * k} ${y - 30 * k}Q${x + (a * 0.6 + 2) * k} ${y + (b - 38) * k} ${x + (a + 2) * k} ${y + (b - 25) * k}`, f, 3.6 * k)).join("");
const nuage = (x: number, y: number, k: number, plus = 'opacity=".75"') => `<g ${plus}>${C(x, y, 7 * k, "#fff")}${C(x + 9 * k, y - 3 * k, 9 * k, "#fff")}${C(x + 19 * k, y, 6.5 * k, "#fff")}${R(x - 5 * k, y, 29 * k, 7 * k, "#fff", 3.5 * k)}</g>`;
const vagues = (h: Hasard, de: number, f: string) => Array.from({ length: 7 }, (_, i) => { const x = h(-4, 130), y = de + 5 + i * ((104 - de) / 7), l = 7 + i * 1.5; return T(`M${x.toFixed(0)} ${y.toFixed(1)}q${l / 2} -3 ${l} 0t${l} 0`, f, 1.6 + i * 0.15); }).join("");
const PAYSAGES: Record<string, (h: Hasard, l: (typeof LUMIERES)[number]) => string> = {
  montagne: (h, [, , loin, clair, sombre]) => {
    const x = h(62, 98), y = h(12, 26), g = x - h(48, 66), d = x + h(48, 66), n = h(18, 30), pente = (c: number, t: number) => x + (c - x) * t;
    const neige = (a: number) => `${pente(g, a).toFixed(1)} ${(y + 82 * a).toFixed(1)}`, a = n / 82;
    return cretes(h, 78, 34, loin) + P(`M${x} ${y}L${pente(d, 0.45) + h(2, 8)} ${y + 34}L${d} ${y + 82}H${g}L${pente(g, 0.5) - h(2, 8)} ${y + 38}Z`, "#8b93a7") + P(`M${x} ${y}L${pente(d, 0.45) + 5} ${y + 34}L${d} ${y + 82}H${x + h(4, 14)}L${x - h(2, 8)} ${y + 50}L${x + h(3, 8)} ${y + 28}Z`, "#646c85")
      + P(`M${x} ${y}L${pente(d, a).toFixed(1)} ${y + n}L${x + 7} ${y + n - 7}L${x + 1} ${y + n + 6}L${x - 7} ${y + n - 6}L${neige(a)}Z`, "#fff") + collines(h, 90, clair) + sapin(h(8, 26), 98, h(0.8, 1.2), sombre) + sapin(h(32, 48), 103, h(0.7, 1), sombre) + sapin(h(118, 134), 101, h(0.8, 1.1), sombre) + sapin(h(138, 152), 106, h(0.8, 1.2), sombre);
  },
  volcan: (h, [, , loin, clair]) => {
    const x = h(66, 94), y = h(32, 44), r = h(9, 14), g = x - h(56, 72), d = x + h(56, 72);
    return cretes(h, 86, 18, loin) + [[0, 0, 9], [h(4, 9), -12, 12], [h(-6, 4), -27, 14], [h(6, 14), -38, 12]].map(([a, b, k]) => C(x + a, y - 6 + b, k, "#efe6df", 'opacity=".82"')).join("")
      + P(`M${x - r} ${y}Q${x - r - 14} ${y + 42} ${g} 104H${d}Q${x + r + 14} ${y + 42} ${x + r} ${y}Z`, "#6b4a4a") + P(`M${x + 2} ${y}H${x + r}Q${x + r + 14} ${y + 42} ${d} 104H${x + 12}Q${x + 16} ${y + 34} ${x + 2} ${y}Z`, "#4d3338")
      + `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="3.6" fill="#ffb03a"/>` + T(`M${x - 3} ${y + 1}Q${x - 9} ${y + 16} ${x - 4} ${y + 26}T${x - h(8, 14)} ${y + 48}`, "#ff6a2b", 4.5) + T(`M${x + 4} ${y + 1}Q${x + 6} ${y + 12} ${x + h(9, 14)} ${y + 24}`, "#ff8f3a", 3) + collines(h, 98, clair);
  },
  fleuve: (h, [, , loin, clair, sombre, eau, reflet]) => {
    const x = h(66, 94), s = h(0, 1) < 0.5 ? 1 : -1, b = x + s * h(14, 28);
    return cretes(h, 50, 26, loin) + collines(h, 54, clair) + P(`M${x - 2} 49H${x + 2}Q${x + 34 * s} 58 ${x + 10 * s} 68T${b + 32} 112H${b - 32}Q${x - 24 * s - 12} 84 ${x + 4 * s - 5} 70T${x - 2} 49Z`, eau)
      + T(`M${x + 6 * s} 64q5 -2 9 0M${b - 6} 88q6 -3 12 0M${b - 16} 100q8 -3 16 0`, reflet, 2) + [[h(6, 30), 76, 0.8], [h(8, 22), 96, 1.2], [h(130, 150), 74, 0.8], [h(140, 152), 95, 1.2]].map(([a, c, k]) => sapin(a, c, k, sombre)).join("");
  },
  mer: (h, [, , , , sombre, eau, reflet]) => {
    const x = h(40, 116), quoi = Math.floor(h(0, 4)), y = h(48, 58);
    const objet = [
      () => P(`M${x - 17} ${y + 9}H${x + 17}L${x + 11} ${y + 18}H${x - 11}Z`, "#8a4530") + P(`M${x + 1} ${y - 26}V${y + 6}H${x + 16}Z`, "#fff") + P(`M${x - 2} ${y - 20}V${y + 6}H${x - 13}Z`, "#ffd9c4"),
      () => P(`M${x - 22} ${y + 14}L${x - 12} ${y - 14}L${x - 3} ${y - 4}L${x + 6} ${y - 22}L${x + 22} ${y + 14}Z`, "#f4fbff") + P(`M${x + 6} ${y - 22}L${x + 22} ${y + 14}H${x + 4}Z`, "#bfe0ee"),
      () => P(`M${x} ${y + 16}Q${x - 4} ${y} ${x - 20} ${y - 8}Q${x - 6} ${y - 14} ${x} ${y - 3}Q${x + 6} ${y - 14} ${x + 20} ${y - 8}Q${x + 4} ${y} ${x + 5} ${y + 16}Z`, "#28405c") + T(`M${x - 12} ${y + 17}q6 -4 12 0t14 0`, "#fff", 2.6),
      () => P(`M${x - 26} ${y + 15}Q${x - 10} ${y - 2} ${x + 8} ${y + 2}T${x + 28} ${y + 15}Z`, sombre) + P(`M${x - 6} ${y + 2}L${x - 4} ${y - 26}H${x + 4}L${x + 6} ${y + 2}Z`, "#fff") + R(x - 5, y - 16, 10, 6, "#d0402f") + R(x - 4, y - 33, 8, 7, "#ffd166", 1.5),
    ][quoi]();
    return R(-5, y, 170, 112 - y, eau) + objet + vagues(h, y + 14, reflet);
  },
  lac: (h, [, , loin, clair, sombre, eau, reflet]) => cretes(h, 56, 40, loin) + collines(h, 60, clair) + `<ellipse cx="${h(72, 88).toFixed(0)}" cy="84" rx="${h(60, 74).toFixed(0)}" ry="${h(17, 22).toFixed(0)}" fill="${eau}"/>` + T(`M${h(40, 60).toFixed(0)} 80h20M${h(80, 96).toFixed(0)} 88h22M${h(56, 76).toFixed(0)} 96h16`, reflet, 2.2) + [h(6, 16), h(20, 30), h(126, 136), h(142, 152)].map((x, i) => sapin(x, i % 3 ? 70 : 78, i % 3 ? 0.9 : 1.25, sombre)).join(""),
  ile: (h, [, , , clair, sombre, eau, reflet]) => {
    const x = h(70, 90), l = h(42, 58), quoi = Math.floor(h(0, 3));
    return R(-5, 58, 170, 54, eau) + `<ellipse cx="${x}" cy="80" rx="${l + 8}" ry="9" fill="${reflet}" opacity=".6"/><ellipse cx="${x}" cy="78" rx="${l}" ry="8" fill="#f3dba0"/>`
      + P(`M${x - l + 9} 77Q${x - l / 2} ${h(50, 62)} ${x - 4} ${h(42, 56)}T${x + l - 9} 77Z`, clair) + (quoi === 0 ? palmier(x - 16, 70, 1.05, sombre) + palmier(x + 18, 73, 0.85, sombre) : quoi === 1 ? P(`M${x - 24} 72L${x - 6} ${h(20, 30)}L${x + 4} 40L${x + 12} ${h(30, 36)}L${x + 28} 72Z`, sombre) + palmier(x + l - 20, 77, 0.6, sombre) : R(x - 6, 44, 10, 14, "#fff") + P(`M${x - 9} 45L${x - 1} 36L${x + 7} 45Z`, "#d0402f") + R(x + 8, 49, 12, 13, "#fff") + P(`M${x + 5} 50L${x + 14} 42L${x + 23} 50Z`, "#d0402f") + palmier(x - 24, 72, 0.8, sombre))
      + vagues(h, 86, reflet);
  },
};
const paysage = (lieu: string, n: string) => {
  const h = suite(+n), l = LUMIERES[+n % LUMIERES.length];
  const [x, y] = [h(18, 142), h(16, 28)];
  return svg(`${R(0, 0, 160, 110, l[0])}${C(x, y, h(9, 14), l[1])}${lieu === "volcan" ? "" : nuage(h(0, 110), h(18, 34), h(0.6, 0.95))}${PAYSAGES[lieu](h, l)}`);
};

/* ---------- Astres : le même diamètre pour tous ---------- */
const POINTS = [[14, 18], [34, 84], [22, 52], [138, 20], [150, 62], [126, 94], [60, 8], [104, 6], [52, 100]];
const RELIEFS: Record<string, string> = {
  bandes: [34, 48, 60, 74].map((y, i) => R(40, y, 80, i % 2 ? 5 : 8, i % 2 ? "#fff" : "#000", 0).replace("/>", ` opacity="${i % 2 ? 0.2 : 0.12}"/>`)).join(""),
  crateres: [[66, 40, 8], [92, 52, 6], [74, 70, 5], [96, 74, 8], [58, 60, 4], [86, 32, 4]].map(([x, y, r]) => C(x, y, r, "#000", 'opacity=".14"')).join(""),
};
const astre = (couleur: string, genre: string) => {
  const id = `a${couleur.slice(1)}${genre}`;
  const anneau = (d: string) => `<path d="${d}" fill="none" stroke="#f4e3b8" stroke-width="7" transform="rotate(-16 80 55)"/>`;
  return svg(`${R(0, 0, 160, 110, "#121830")}${POINTS.map(([x, y], i) => C(x, y, i % 3 ? 1 : 1.7, "#fff")).join("")}${genre === "halo" ? C(80, 55, 52, couleur, 'opacity=".22"') + C(80, 55, 44, couleur, 'opacity=".4"') : ""}<clipPath id="${id}"><circle cx="80" cy="55" r="35"/></clipPath><g clip-path="url(#${id})">${R(40, 15, 80, 80, couleur)}${RELIEFS[genre === "anneau" ? "bandes" : genre] ?? ""}${genre === "halo" ? "" : P("M80 10H125V100H80Q112 84 112 55T80 10Z", "#000", 'opacity=".28"')}</g>${genre === "anneau" ? anneau("M46 48Q14 55 24 62Q46 74 80 74T136 62Q146 55 114 48") : ""}`);
};

/* ---------- Voitures : quatre carrosseries, pour ne rien dire de la puissance exacte ---------- */
const CARROSSERIES: Record<string, readonly [caisse: string, vitres: string, roues: readonly [number, number, number]]> = {
  petite: ["M36 84Q32 84 32 76V66Q34 58 44 55L56 34Q58 30 66 30H92Q98 30 102 36L114 55Q126 57 128 66V78Q128 84 122 84Z", "M52 54L63 37H77V54ZM82 54V37H92Q95 37 97 40L106 54Z", [54, 107, 11]],
  berline: ["M18 84Q14 84 14 76V68Q16 60 30 58L50 56L66 40Q69 37 74 37H100Q106 37 111 41L126 56L140 59Q148 62 148 70V78Q148 84 142 84Z", "M58 56L71 43H84V56ZM89 56V43H100Q104 43 107 46L117 56Z", [44, 118, 12]],
  sport: ["M12 84Q8 82 10 74Q14 66 34 63L58 58L78 44Q82 42 90 42H100Q112 44 126 56L148 60Q152 62 152 72Q152 84 146 84Z", "M68 58L83 48H98Q108 50 116 57L112 59Z", [40, 124, 13]],
  suv: ["M20 82Q16 82 16 74V60Q18 52 30 50L48 47L60 28Q62 25 68 25H126Q132 25 134 30L142 48Q146 52 146 60V76Q146 82 140 82Z", "M55 47L66 31H84V47ZM89 47V31H108V47ZM113 47V31H126L133 47Z", [46, 118, 14]],
};
const voiture = (type: string, couleur: string) => {
  const [caisse, vitres, [g, d, r]] = CARROSSERIES[type];
  const roue = (x: number) => C(x, 84, r, "#17181c") + C(x, 84, r * 0.55, "#cfd6de") + C(x, 84, r * 0.2, "#17181c");
  return svg(`${R(0, 0, 160, 110, "#9fd2e6")}${C(30, 24, 13, "#fff3c4")}${P("M-5 74Q30 56 70 66T165 60V112H-5Z", "#6fb59a")}${R(-5, 82, 170, 30, "#4a4f5c")}${[4, 48, 92, 136].map((x) => R(x, 101, 22, 3, "#f4f0e6")).join("")}<g transform="translate(22.4 24) scale(.72)"><ellipse cx="82" cy="97" rx="70" ry="4" fill="#33374a"/>${P(caisse, couleur)}${P(vitres, "#22304a")}<path d="${caisse}" fill="none" stroke="#1b2233" stroke-opacity=".25" stroke-width="2"/>${roue(g)}${roue(d)}</g>`);
};

/* ---------- Marques : une enseigne à leur nom et à leurs couleurs, jamais leur logo ---------- */
const echappe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Un nom long passe sur deux lignes, coupé à l'espace le plus proche du milieu. */
const enDeux = (nom: string) => {
  const milieu = [...nom.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - nom.length / 2) - Math.abs(b - nom.length / 2))[0];
  return nom.length > 9 && milieu ? [nom.slice(0, milieu), nom.slice(milieu + 1)] : [nom];
};
const enseigne = (nom: string, fond: string, encre: string) => {
  const lignes = enDeux(nom);
  const taille = Math.min(22, 108 / Math.max(...lignes.map((l) => l.length)));
  return svg(`${R(0, 0, 160, 110, "#e8d9bf")}${[0, 40, 80, 120].map((x) => R(x, 0, 20, 110, "#e0cfb1")).join("")}${T("M50 -60V22M110 -60V22", "#5b4a3a", 3)}${R(30, 24, 106, 70, "#000", 9).replace("/>", ' opacity=".16"/>')}${R(27, 20, 106, 70, fond, 9)}<rect x="31" y="24" width="98" height="62" rx="6" fill="none" stroke="${encre}" stroke-width="1.6" opacity=".55"/>${lignes.map((l, i) => `<text x="80" y="${(55 + taille * 0.36 + (i - (lignes.length - 1) / 2) * taille * 1.12).toFixed(1)}" font-size="${taille.toFixed(1)}" text-anchor="middle" font-family="Bungee,sans-serif" fill="${encre}">${echappe(l)}</text>`).join("")}`);
};

const GENRES: Record<Dessin[0], (...reglages: string[]) => string> = {
  maillot: (club, num) => maillot(club, num),
  selection: (pays, nom) => selection(pays, nom),
  drapeau,
  monument,
  tour,
  icone: (nom, ambiance) => icone(nom, ambiance),
  paysage: (lieu, n) => paysage(lieu, n),
  astre: (couleur, genre) => astre(couleur, genre),
  voiture: (type, couleur) => voiture(type, couleur),
  enseigne: (nom, fond, encre) => enseigne(nom, fond, encre),
  film,
  serie,
  vinyle: (fond, rond, sigle) => vinyle(fond, rond, sigle),
};
/** Le dessin d'une carte, en SVG écrit par nous (jamais un texte venu d'ailleurs). */
export const dessiner = ([genre, ...reglages]: Dessin) => GENRES[genre](...reglages);
