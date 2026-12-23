/** Les compositions toutes faites : se placer, cadrer, et les photos qui se prennent seules après une partie, sur un podium ou aux Jungles. */
import type { NomExpression } from "@/lib/expressions";
import { FORMATS, type Acteur, type Cadre, type Format, type NomDecor, type NomLumiere, type NomTirage, type Scene } from "./scene";
import type { NomPose } from "./poses";
import type { Decor } from "./modeles";
import { COMPAGNONS, type Tenue } from "./bazar";

type T = Decor["t"];
export const hasard = (graine: number) => { let a = (graine * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Les façons de se placer. */
export const PLACEMENTS = { ligne: "En ligne", serres: "Serrés", v: "En V", rangs: "En rangs", cercle: "En désordre", podium: "Podium" } as const;
export type Placement = keyof typeof PLACEMENTS;
export function placer(tous: Acteur[], comment: Placement, t: T, graine = 1, parRang = 5): Acteur[] {
  // les compagnons se glissent devant, une fois les figurines en place
  const amis = tous.filter((a) => COMPAGNONS[a.id]), acteurs = amis.length === tous.length ? tous : tous.filter((a) => !COMPAGNONS[a.id]);
  if (acteurs !== tous && amis.length) {
    const la = placer(acteurs, comment, t, graine, parRang), bord = Math.max(...la.map((a) => Math.abs(a.x))), devant = borne(Math.max(...la.map((a) => (a.y ? -9 : a.z))) + 0.95, t.zone.z[0], t.zone.z[1] + 0.35);
    const places = amis.map((_, i) => (la.length % 2 ? 0.62 : 0) + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.2);
    return [...la, ...amis.map((a, i) => ({ ...a, y: 0, x: comment === "podium" ? (i % 2 ? -1 : 1) * (0.9 + i * 0.5) : borne(places[i], -bord - 0.5, bord + 0.5), z: devant, lacet: -places[i] * 6 }))];
  }
  const n = acteurs.length, zone = t.zone, zc = borne(0.2, zone.z[0], zone.z[1]), large = zone.x[1] - zone.x[0], r = hasard(graine);
  const pas = Math.min(1.3, (large + 0.5) / Math.max(1, n - 1));
  return acteurs.map((a, i) => {
    const m = i - (n - 1) / 2, b: Acteur = { ...a, y: 0, lacet: 0 };
    if (comment === "podium" && t.places?.length && i < 3) { const p = t.places.find((q) => q.nom === String(i + 1)) ?? t.places[i]; return { ...b, x: p.x, y: p.y - zone.y, z: p.z, lacet: 0 }; }
    if (comment === "podium") { const k = i - 3, reste = n - 3; return { ...b, x: (k - (reste - 1) / 2) * 1.35 * (reste > 1 ? 1 : 0) + (reste === 1 ? 0.0 : 0), z: zone.z[1] - 0.1, lacet: 180 + (k - (reste - 1) / 2) * 12 }; }
    if (comment === "serres") return { ...b, x: m * Math.min(1.02, pas), z: zc - Math.abs(m) * 0.06 + (i % 2) * 0.05, lacet: -m * 7 };
    if (comment === "v") { const k = Math.ceil(i / 2) * (i % 2 ? -1 : 1); return { ...b, x: k * Math.min(1.12, pas * 1.05), z: borne(zone.z[1] - 0.35 - Math.abs(k) * 0.62, zone.z[0], 9), lacet: -k * 9 }; }
    if (comment === "rangs") {
      // chaque rang derrière monte d'une caisse, et le plus fourni est derrière
      const rangs = Math.max(2, Math.ceil(n / parRang)), base = Math.floor(n / rangs), plus = n - base * rangs, combien = (q: number) => base + (q >= rangs - plus ? 1 : 0);
      let q = 0, k = i;
      while (k >= combien(q)) k -= combien(q++);
      k -= (combien(q) - 1) / 2;
      return { ...b, x: k * 1.12, z: borne(zc + 0.65 - q * 1.05, zone.z[0] - (q > 1 ? 0.8 : 0.2), zone.z[1]), y: q * 0.62, lacet: -k * 6 };
    }
    if (comment === "cercle") return { ...b, x: m * pas * 0.92 + (r() - 0.5) * 0.3, z: borne(zc + (i % 2 ? 0.55 : -0.5) + (r() - 0.5) * 0.3, zone.z[0], zone.z[1]), lacet: -m * 8 + (r() - 0.5) * 36 };
    return { ...b, x: m * pas, z: zc - Math.abs(m) * 0.04, lacet: -m * 5 };
  });
}

/** Au premier rang, sinon on ne les voit plus. */
const PETITS = ["nain", "fee", "coureur"];
/** Comment se mettre quand on ne demande rien : sur une ligne tant que le cadre est assez large, sinon en rangs. */
export function naturellement(acteurs: Acteur[], format: Format, t: T): Acteur[] {
  const n = acteurs.filter((a) => !COMPAGNONS[a.id]).length, parRang = format === "paysage" ? 5 : format === "histoire" ? 3 : 4;
  return n > (parRang === 5 ? 5 : 3) ? placer([...acteurs].sort((a, b) => +PETITS.includes(b.id) - +PETITS.includes(a.id)), "rangs", t, 1, parRang) : placer(acteurs, "ligne", t);
}
/** Une place libre pour un nouveau, sans déranger personne : un compagnon devant, une figurine là où il y a du vide. */
export function accueillir(la: Acteur[], a: Acteur, t: T): Acteur {
  const ami = !!COMPAGNONS[a.id], z = t.zone, milieu = la.length ? la.reduce((q, b) => q + b.x, 0) / la.length : 0, front = la.length ? Math.max(...la.map((b) => b.z)) : 0.2;
  let mieux = { x: milieu, z: borne(0.2, ...z.z) }, note = -1e9;
  if (la.length) for (let x = z.x[0]; x <= z.x[1] + 0.01; x += 0.2) for (const zz of ami ? [borne(front + 0.75, z.z[0], z.z[1] + 0.35), borne(front, ...z.z)] : [z.z[0], (z.z[0] + z.z[1]) / 2, z.z[1]]) {
    const libre = Math.min(...la.map((b) => Math.hypot((b.x - x) * 1.25, b.z - zz))), n = Math.min(libre, ami ? 0.8 : 1.15) * 3 + (ami ? Math.min(0.56, ...la.filter((b) => b.z > front - 0.4).map((b) => Math.abs(b.x - x))) * 4 : 0) - Math.abs(x - milieu) * 0.5;
    if (n > note) { note = n; mieux = { x, z: zz }; }
  }
  return { ...a, ...mieux, y: 0, lacet: -(mieux.x - milieu) * 6 };
}

export const PLANS = { large: "Vue large", pied: "En pied", buste: "Buste", gros: "Gros plan", dessus: "D'en haut", dessous: "D'en bas" } as const;
export type Plan = keyof typeof PLANS;
/** Un cadrage qui tient ces figurines. `haut` : la taille de chacune, chapeau compris. */
export function cadrer(s: Scene, acteurs: Acteur[], plan: Plan, t: T, haut: (a: Acteur) => number = () => 2.4): Cadre {
  const f = FORMATS[s.format].l / FORMATS[s.format].h, v = t.vue, focale = (v.focale / 18) * Math.min(1, Math.max(0.62, f / 0.75));
  const qui = acteurs.length ? acteurs : [{ x: v.cible[0], y: 0, z: v.cible[2], taille: 1 } as Acteur];
  const x0 = Math.min(...qui.map((a) => a.x)), x1 = Math.max(...qui.map((a) => a.x)), z = Math.max(...qui.map((a) => a.z)), bas = Math.min(...qui.map((a) => a.y)) + t.zone.y, sommet = Math.max(...qui.map((a) => a.y + (haut(a) + (a.pose === "saut" ? 0.45 : 0)) * a.taille)) + t.zone.y;
  const serre = { large: 1.75, pied: 1.24, buste: 1, gros: 1, dessus: 1.2, dessous: 1.2 }[plan];
  let H = (sommet - bas) * serre, cy = (sommet + bas) / 2, L = x1 - x0 + 1.5;
  if (plan === "buste") { H = Math.max(1.75, (sommet - bas) * 0.72); cy = sommet - H * 0.45; }
  if (plan === "gros") { H = 1.42; cy = sommet - 0.72; L = x1 - x0 + 1.25; }
  if (plan === "large") { cy += 0.25; L += 1.6; }
  const hauteur = plan === "dessus" ? Math.min(20, t.limites.hauteur[1]) : plan === "dessous" ? Math.max(-2, t.limites.hauteur[0]) : borne(4, t.limites.hauteur[0], t.limites.hauteur[1]);
  const distance = borne(Math.max((H / 2) * focale, ((L / 2) * focale) / f) + 0.45, t.limites.distance[0] * 0.8, t.limites.distance[1]);
  return { azimut: 0, hauteur, distance, cible: [(x0 + x1) / 2, plan === "dessous" ? cy + 0.12 : cy, z], focale: v.focale, incline: 0, flou: plan === "gros" ? 0.55 : plan === "buste" ? 0.42 : 0.24 };
}

let suivante = 1;
export const nouvelleCle = () => suivante++;
export const acteur = (id: string, plus: Partial<Acteur> = {}): Acteur => ({ cle: nouvelleCle(), id, x: 0, y: 0, z: 0, lacet: 0, taille: 1, pose: "naturelle", visage: "sourire", regarde: true, ...plus });
export const scene = (plus: Partial<Scene> = {}): Scene => ({
  decor: "studio", fond: "#f2b632", format: "portrait", cadre: { azimut: 0, hauteur: 4, distance: 8, cible: [0, 1.35, 0], focale: 50, incline: 0, flou: 0.24 }, lumiere: "decor", force: 1, tirage: "naturel", bord: "aucun", legende: "", pancarte: "On reste jusqu'à la fin", acteurs: [], ...plus,
});

type Role = { pose: readonly NomPose[]; visage: readonly NomExpression[] };
const GAGNE: Role = { pose: ["victoire", "poing", "saut", "numeroUn", "muscles", "dab"], visage: ["victoire", "rire", "fourire", "fier", "waouh"] };
const PRESQUE: Role = { pose: ["pouce", "paix", "hanches", "biceps", "danse"], visage: ["sourire", "content", "clin", "malicieux"] };
const MILIEU: Role = { pose: ["croises", "hausse", "contraposto", "pensif", "selfie"], visage: ["sceptique", "blase", "boude", "suspicieux", "gene"] };
const PERDU: Role = { pose: ["facepalm", "abattu", "peur", "hausse"], visage: ["larmes", "decu", "colere", "triste", "ko", "degoute"] };

/** Une partie finie : le jeu, et les joueurs du premier au dernier. */
export type Partie = { jeu: string; decor: NomDecor; phrase: string; ordre: string[]; objet?: string; lumiere?: NomLumiere; tirage?: NomTirage; format?: Format; duel?: boolean; ensemble?: boolean; /** Ce que chacun porte. */ tenues?: Record<string, Tenue>; quand: string };
/** Des résultats inventés, pour la démonstration. */
export const PARTIES: Partie[] = [
  { jeu: "La lucarne", decor: "stade", phrase: "5 à 2, la lucarne à la dernière seconde", ordre: ["coureur", "ours"], objet: "ballon", duel: true, quand: "il y a 2 min" },
  { jeu: "Le poids lourd", decor: "ring", phrase: "Le dernier debout", ordre: ["gorille", "gobelin", "parrain", "chat", "durag"], quand: "il y a 20 min", format: "paysage" },
  { jeu: "Le bal masqué", decor: "bal", format: "carre", phrase: "Personne ne l'avait vue venir", ordre: ["fee", "parrain", "gobelin", "gorille"], tenues: { fee: { cou: "collier-fleurs" }, parrain: { yeux: "monocle" }, gobelin: { crane: "haut-de-forme", cou: "noeud-papillon" } }, quand: "tout à l'heure" },
  { jeu: "Dernier étage", decor: "ascenseur", phrase: "15 étages sur 15, tous ensemble", ordre: ["fee", "randonneur", "nain", "durag"], ensemble: true, quand: "hier" },
  { jeu: "Le nain et les 5 questions", decor: "mine", phrase: "5 sur 5, sans trembler", ordre: ["parrain", "chat"], duel: true, objet: "casque", quand: "hier" },
  { jeu: "La balance", decor: "poste", phrase: "C'était lui depuis le début", ordre: ["ours", "nain", "coureur", "durag"], quand: "lundi", lumiere: "dessous" },
  { jeu: "Le contrat", decor: "bureau", phrase: "Dix contrats, aucun témoin", ordre: ["parrain", "gobelin", "durag"], tenues: { gobelin: { yeux: "monocle" } }, objet: "chatRoux", quand: "vendredi" },
  { jeu: "La file", decor: "manege", phrase: "Tous montés avant la fermeture", ordre: ["chat", "coureur", "ours", "fee", "nain"], ensemble: true, quand: "samedi", format: "paysage" },
  { jeu: "Les neuf vies", decor: "rue", phrase: "412 mètres sur une seule vie", ordre: ["chat"], quand: "dimanche" },
];

const tirer = <X,>(r: () => number, liste: readonly X[]) => liste[Math.floor(r() * liste.length)];
/** La photo de groupe d'une partie : le gagnant devant, les autres derrière, chacun avec la tête de son rang. */
export function finDePartie(p: Partie, t: T, prise = 1, haut?: (a: Acteur) => number): Scene {
  const r = hasard(prise * 7919 + p.jeu.length * 31), n = p.ordre.length, poses = new Set<string>(), visages = new Set<string>();
  const unique = <X extends string>(liste: readonly X[], deja: Set<string>) => { let x = tirer(r, liste); for (let i = 0; i < 6 && deja.has(x); i++) x = tirer(r, liste); deja.add(x); return x; };
  let acteurs = p.ordre.map((id, i) => {
    const role = p.ensemble ? (i === 0 ? GAGNE : r() < 0.5 ? GAGNE : PRESQUE) : i === 0 ? GAGNE : i === n - 1 ? PERDU : i === 1 && n > 3 ? PRESQUE : MILIEU;
    return acteur(id, { pose: unique(role.pose, poses), visage: unique(role.visage, visages), regarde: i === 0 || r() < 0.7, objet: i === 0 ? p.objet : undefined, tenue: p.tenues?.[id] });
  });
  if (acteurs[0].objet && ["muscles", "dab", "saut"].includes(acteurs[0].pose)) acteurs[0].pose = "hanches";
  if (p.ensemble && prise % 2) { acteurs = placer(acteurs, "serres", t).map((a) => ({ ...a, pose: "epaule" as const })); }
  else acteurs = placer(acteurs, "v", t);
  if (p.duel) { const s = prise % 2 ? 1 : -1; acteurs = acteurs.map((a, i) => ({ ...a, x: i ? 0.95 * s : -0.55 * s, z: borne(i ? -0.75 : 0.55, t.zone.z[0], t.zone.z[1]), lacet: i ? -14 * s : 8 * s })); }
  const s = scene({ decor: p.decor, format: p.format ?? "portrait", acteurs, lumiere: p.lumiere ?? (r() < 0.65 ? "decor" : "studio"), tirage: p.tirage ?? "naturel", bord: "legende", legende: p.phrase });
  s.cadre = cadrer(s, acteurs, "pied", t, haut);
  s.cadre.azimut = borne((r() - 0.5) * 26, ...t.limites.azimut); s.cadre.flou = 0.34;
  return s;
}
/** Le podium de The Jungles. */
export function podium(ordre: string[], titre: string, t: T, prise = 1, haut?: (a: Acteur) => number): Scene {
  const r = hasard(prise * 104729), visage = [tirer(r, ["victoire", "emu", "rire", "emerveille"] as const), tirer(r, ["sourire", "fier", "clin"] as const), tirer(r, ["content", "malicieux", "gene"] as const)], pose = [tirer(r, ["hanches", "hanches"] as const), tirer(r, ["pouce", "salut", "paix"] as const), tirer(r, ["hausse", "croises", "danse"] as const)];
  const acteurs = placer(ordre.slice(0, 3).map((id, i) => acteur(id, { pose: pose[i], visage: visage[i], objet: i ? undefined : "cloche" })), "podium", t);
  const s = scene({ decor: "theatre", format: "portrait", acteurs, bord: "legende", legende: titre });
  s.cadre = cadrer(s, acteurs, "pied", t, haut); s.cadre.flou = 0.2; s.cadre.azimut = borne((r() - 0.5) * 22, ...t.limites.azimut);
  return s;
}
/** Un prix de The Jungles : le gagnant sous le projecteur, les autres nommés qui applaudissent ou qui boudent. */
export type Prix = { titre: string; gagnant: string; nommes: string[] };
export const PRIX: Prix[] = [
  { titre: "Le fou rire de l'année", gagnant: "durag", nommes: ["nain", "ours", "chat"] },
  { titre: "La plus belle entrée", gagnant: "gobelin", nommes: ["parrain", "fee"] },
  { titre: "Le retard de l'année", gagnant: "randonneur", nommes: ["coureur", "gorille", "durag"] },
];
export function remise(p: Prix, t: T, prise = 1, haut?: (a: Acteur) => number): Scene {
  const r = hasard(prise * 15485863 + p.titre.length), z = t.zone.z;
  const g = acteur(p.gagnant, { x: 0, z: z[1] - 0.45, pose: "coeur", visage: tirer(r, ["emu", "victoire", "larmes", "rire"] as const), objet: "cloche" });
  const autres = p.nommes.map((id, i) => { const cote = i % 2 ? 1 : -1, k = Math.floor(i / 2) + 1; return acteur(id, { x: cote * (0.12 + k * 0.82), z: z[1] - 1.35 - (k - 1) * 0.3, lacet: -cote * 14, regarde: false, tourne: -cote * 18, pose: tirer(r, ["pouce", "deuxPouces", "croises", "hausse", "facepalm"] as const), visage: tirer(r, ["content", "boude", "sourire", "suspicieux", "blase"] as const) }); });
  const s = scene({ decor: "theatre", lumiere: "projecteur", force: 1.5, acteurs: [g, ...autres], bord: "legende", legende: p.titre });
  s.cadre = cadrer(s, s.acteurs, "pied", t, haut); s.cadre.flou = 0.5; s.cadre.azimut = borne((r() - 0.5) * 20, ...t.limites.azimut); s.cadre.cible[2] = g.z; s.cadre.distance *= 0.92;
  return s;
}
/** Une pose de la cabine : serrés, et n'importe quoi. */
export function cabine(ids: string[], fond: string, t: T, k: number, graine: number, tirage: NomTirage, haut?: (a: Acteur) => number): Scene {
  const r = hasard(graine * 31 + k * 977);
  const poses: NomPose[][] = [["hanches", "contraposto", "croises", "pouce"], ["paix", "selfie", "bisou", "salut", "oreilles"], ["victoire", "dab", "muscles", "danse", "saut"], ["peur", "facepalm", "hausse", "epaule", "toi"]];
  const visages: NomExpression[][] = [["neutre", "sourire", "blase", "defi"], ["clin", "bisou", "langue", "malicieux"], ["fourire", "victoire", "emerveille", "crie"], ["choque", "amoureux", "ko", "surpris", "fourire"]];
  const vus = new Set<string>(), autre = <X extends string>(l: readonly X[]) => { let x = tirer(r, l); for (let i = 0; i < 8 && vus.has(x); i++) x = tirer(r, l); vus.add(x); return x; };
  let acteurs = ids.map((id) => acteur(id, { pose: autre(poses[k % 4]), visage: autre(visages[k % 4]) }));
  acteurs = placer(acteurs, "serres", t).map((a, i) => ({ ...a, z: a.z + (r() - 0.5) * 0.35, x: a.x + (r() - 0.5) * 0.12, penche: (r() - 0.5) * 16, lacet: a.lacet + (r() - 0.5) * 24, y: i % 2 ? 0 : 0 }));
  const s = scene({ decor: "studio", fond, format: "paysage", lumiere: "flash", tirage, acteurs });
  const c = cadrer({ ...s, format: "carre" }, acteurs, "buste", t, haut);
  s.cadre = { ...c, distance: c.distance * 0.9, cible: [c.cible[0], c.cible[1] + 0.05, c.cible[2]], hauteur: 1 + r() * 3, azimut: (r() - 0.5) * 8, flou: 0.12 };
  return s;
}
