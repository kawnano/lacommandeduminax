/* Les images des cartes, dessinées ici (aucune image extérieure). Cadre commun : 160 x 110, le sujet au centre. */
const svg = (d) => `<svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d}</svg>`;
const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}"/>`;
const C = (x, y, r, f, plus = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${plus}/>`;
const P = (d, f, plus = "") => `<path d="${d}" fill="${f}" ${plus}/>`;
const T = (d, c, e = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/>`;
const etoile = (x, y, r, f, tour = 0) =>
  `<polygon fill="${f}" points="${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2 + tour, q = i % 2 ? r * 0.382 : r; return `${(x + q * Math.cos(a)).toFixed(1)},${(y + q * Math.sin(a)).toFixed(1)}`; }).join(" ")}"/>`;

/* ---------- Pays : un drapeau qui flotte sur son mât ---------- */
const L = 100, H = 66; // le drapeau, avant de le poser
const vert3 = (a, b, c) => R(0, 0, L / 3, H, a) + R(L / 3, 0, L / 3 + 0.5, H, b) + R((2 * L) / 3, 0, L / 3, H, c);
const hor = (...c) => c.map((f, i) => R(0, (i * H) / c.length, L, H / c.length + 0.4, f)).join("");
const croix = (fond, a, b) => R(0, 0, L, H, fond) + R(28, 0, 16, H, a) + R(0, 25, L, 16, a) + (b ? R(32, 0, 8, H, b) + R(0, 29, L, 8, b) : "");
const croissant = (x, y, r, c, fond, dec) => C(x, y, r, c) + C(x + dec, y, r * 0.8, fond);
const DRAPEAUX = {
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
const drapeau = (id) => svg(`<rect width="160" height="110" fill="#8fc9ee"/>${C(132, 18, 30, "#a9d8f5")}${P("M-5 110Q30 84 78 98T165 92V112H-5Z", "#6fb1dc")}<rect x="24" y="12" width="4.5" height="100" rx="2" fill="#f7fafb"/><circle cx="26.2" cy="11" r="4.4" fill="#f2b92c"/><g transform="translate(29 17)"><clipPath id="d-${id}"><path d="M0 0Q25 -6 50 0T100 0V66Q75 72 50 66T0 66Z"/></clipPath><g clip-path="url(#d-${id})"><g transform="translate(0 -4) scale(1 1.12)">${DRAPEAUX[id]}</g><path d="M22 -8h18v84H22zM72 -8h16v84H72z" fill="#000" opacity=".09"/></g></g>`);

/* ---------- Mercato : le maillot du club d'arrivée ---------- */
const CORPS = "M58 20Q80 34 102 20L128 33L119 56L107 51V98H53V51L41 56L32 33Z";
const raies = (a, b, n = 5) => Array.from({ length: n }, (_, i) => R(53 + (i * 54) / n, 14, 54 / n + 0.3, 88, i % 2 ? b : a)).join("");
const MAILLOTS = {
  paris: ["#14264d", R(72, 14, 16, 88, "#d8273a") + R(70, 14, 2, 88, "#fff") + R(88, 14, 2, 88, "#fff"), "#14264d"],
  liverpool: ["#c8202f", "", "#c8202f"],
  atletico: ["#d32a34", raies("#d32a34", "#fff", 7), "#d32a34"],
  chelsea: ["#1f49b6", "", "#1f49b6"],
  barcelone: ["#1c3f94", raies("#1c3f94", "#a3163f", 5), "#a3163f"],
  manutd: ["#cf1f2b", "", "#cf1f2b", "#161616"],
  madrid: ["#fbfbf8", "", "#fbfbf8", "#c9a227"],
  mancity: ["#7fc0ea", "", "#7fc0ea", "#fff"],
};
const maillot = (club, num) => { const [f, motif, m, col] = MAILLOTS[club]; const clair = club === "madrid"; const id = `m-${club}-${num}`; return svg(`<rect width="160" height="110" fill="#3c9d5d"/>${R(0, 0, 32, 110, "#46aa68")}${R(64, 0, 32, 110, "#46aa68")}${R(128, 0, 32, 110, "#46aa68")}<circle cx="80" cy="55" r="46" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/>${T("M80 -4V114", "rgb(255 255 255/.5)", 2.5)}<path d="${CORPS}" fill="#0d3a20" opacity=".28" transform="translate(4 5)"/><clipPath id="${id}"><path d="${CORPS}"/></clipPath><g clip-path="url(#${id})">${R(28, 10, 104, 94, f)}${motif}${P("M28 10H53V60H28zM107 10H132V60H107z", m)}${P("M107 51V98H98Q104 74 98 30L128 33L119 56Z", "#000", 'opacity=".12"')}${T("M30 34L41 58M130 34L119 58", col ?? "#fff", 5)}</g>${T("M58 20Q80 36 102 20", col ?? "#fff", 5)}<text x="80" y="80" text-anchor="middle" font-family="Bungee,sans-serif" font-size="30" fill="${clair ? "#26305a" : "#fff"}" stroke="${motif ? (club === "atletico" ? "#1c2f7a" : "#14264d") : "none"}" stroke-width="${motif ? 5 : 0}" paint-order="stroke">${num}</text>`); };

/* ---------- Monuments : posés sur le même horizon, jamais à la même échelle ---------- */
const m1 = "#fff3df", m2 = "#ffd9a0", m3 = "#7a2f1d";
const MONUMENTS = {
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
};
const monument = (id) => svg(`<rect width="160" height="110" fill="#f08a4b"/>${C(118, 46, 26, "#ffb469")}${P("M-5 74Q26 62 62 72T165 66V112H-5Z", "#e0703a")}${R(-5, 99, 170, 14, "#a8452a")}${MONUMENTS[id]}`);

/* ---------- Films : une petite affiche par film, une seule image forte ---------- */
const FILMS = {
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
};
const film = (id) => svg(`<rect width="160" height="110" fill="${FILMS[id][0]}"/>${FILMS[id][1]}`);

const membre = (id) => `<span class="membre"><img src="img/tete-${id}.webp" alt="" draggable="false"></span>`;
