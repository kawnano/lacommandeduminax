/** Un code QR fait maison (octets, correction M, versions 1 à 6) : assez pour une adresse courte. Rendu en SVG, prêt pour une balise img. */
const VERSIONS = [
  // [octets de données par bloc, nombre de blocs, octets de correction par bloc]
  [16, 1, 10], [28, 1, 16], [44, 1, 26], [32, 2, 18], [43, 2, 24], [27, 4, 16],
] as const;

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const fois = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** Les octets de correction (Reed-Solomon) d'un bloc. */
function correction(bloc: number[], n: number): number[] {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const suivant = new Array<number>(g.length + 1).fill(0);
    g.forEach((c, k) => {
      suivant[k] ^= c;
      suivant[k + 1] ^= fois(c, EXP[i]);
    });
    g = suivant;
  }
  const r = [...bloc, ...new Array<number>(n).fill(0)];
  for (let i = 0; i < bloc.length; i++) {
    const c = r[i];
    if (c) g.forEach((x, k) => void (r[i + k] ^= fois(x, c)));
  }
  return r.slice(bloc.length);
}

const MASQUES: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** La grille du code : vrai pour un carré noir. */
export function grilleQr(texte: string): boolean[][] {
  const octets = [...new TextEncoder().encode(texte)];
  const v = VERSIONS.findIndex(([d, b]) => d * b >= octets.length + 2);
  if (v < 0) throw new Error("Adresse trop longue pour un code QR");
  const [parBloc, blocs, ec] = VERSIONS[v];
  // Les données : mode octets, longueur, contenu, puis remplissage.
  const bits: number[] = [];
  const mettre = (n: number, l: number) => {
    for (let i = l - 1; i >= 0; i--) bits.push((n >> i) & 1);
  };
  mettre(4, 4);
  mettre(octets.length, 8);
  octets.forEach((o) => mettre(o, 8));
  mettre(0, Math.min(4, parBloc * blocs * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const donnees: number[] = [];
  for (let i = 0; i < bits.length; i += 8) donnees.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let k = 0; donnees.length < parBloc * blocs; k++) donnees.push(k % 2 ? 0x11 : 0xec);
  const parts = Array.from({ length: blocs }, (_, i) => donnees.slice(i * parBloc, (i + 1) * parBloc));
  const corrections = parts.map((p) => correction(p, ec));
  const suite: number[] = [];
  for (let i = 0; i < parBloc; i++) parts.forEach((p) => suite.push(p[i]));
  for (let i = 0; i < ec; i++) corrections.forEach((c) => suite.push(c[i]));

  // Les repères fixes.
  const n = 21 + 4 * v;
  const g = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const pris = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const poser = (x: number, y: number, noir: boolean) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    g[y][x] = noir;
    pris[y][x] = true;
  };
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        poser(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
  for (let i = 8; i < n - 8; i++) {
    poser(i, 6, i % 2 === 0);
    poser(6, i, i % 2 === 0);
  }
  if (v) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) poser(n - 7 + dx, n - 7 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  const format = (masque: number) => {
    let r = masque; // correction M : 00
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
    const f = ((masque << 10) | r) ^ 0x5412;
    const bit = (i: number) => ((f >> i) & 1) === 1;
    for (let i = 0; i < 6; i++) poser(8, i, bit(i));
    poser(8, 7, bit(6));
    poser(8, 8, bit(7));
    poser(7, 8, bit(8));
    for (let i = 9; i < 15; i++) poser(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) poser(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) poser(8, n - 15 + i, bit(i));
    poser(8, n - 8, true);
  };
  format(0);
  // Les données, en zigzag depuis le coin bas droit.
  let k = 0;
  for (let droite = n - 1; droite >= 1; droite -= 2) {
    if (droite === 6) droite = 5;
    for (let i = 0; i < n; i++)
      for (const x of [droite, droite - 1]) {
        const monte = ((droite + 1) & 2) === 0;
        const y = monte ? n - 1 - i : i;
        if (!pris[y][x]) g[y][x] = k < suite.length * 8 ? ((suite[k >> 3] >> (7 - (k & 7))) & 1) === 1 : false;
        if (!pris[y][x]) k++;
      }
  }
  // Le masque le plus lisible : le moins de longues suites et de carrés unis.
  const applique = (m: number) => g.map((l, y) => l.map((b, x) => (pris[y][x] ? b : b !== MASQUES[m](x, y))));
  const note = (q: boolean[][]) => {
    let s = 0;
    const lignes = [...q, ...q.map((_, x) => q.map((l) => l[x]))];
    for (const l of lignes) {
      let suiteN = 1;
      for (let i = 1; i <= n; i++) {
        if (i < n && l[i] === l[i - 1]) suiteN++;
        else {
          if (suiteN >= 5) s += suiteN - 2;
          suiteN = 1;
        }
      }
      const t = l.map(Number).join("");
      s += 40 * (t.split("10111010000").length + t.split("00001011101").length - 2);
    }
    for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (q[y][x] === q[y - 1][x] && q[y][x] === q[y][x - 1] && q[y][x] === q[y - 1][x - 1]) s += 3;
    return s + 10 * Math.floor(Math.abs((q.flat().filter(Boolean).length / (n * n)) * 20 - 10));
  };
  let meilleur = 0;
  let mini = Infinity;
  for (let m = 0; m < 8; m++) {
    format(m);
    const s = note(applique(m));
    if (s < mini) [mini, meilleur] = [s, m];
  }
  format(meilleur);
  return applique(meilleur);
}
/** L'image, avec sa marge blanche. */
export function imageQr(texte: string): string {
  const g = grilleQr(texte);
  const n = g.length + 4;
  const traits = g.flatMap((l, y) => l.map((b, x) => (b ? `M${x + 2} ${y + 2}h1v1h-1z` : ""))).join("");
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${traits}"/></svg>`)}`;
}
