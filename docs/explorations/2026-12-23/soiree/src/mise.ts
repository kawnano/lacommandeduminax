/**
 * La mise en scène, sans dessin : où se tient chacun, à quelle hauteur monte sa colonne, quelle tête il fait. Les deux plateaux s'en servent
 * (plateau.ts en 3D, plat.ts en images), donc une télé sans carte graphique raconte la même soirée.
 */
import type { NomExpression } from "@/lib/expressions";
import type { JoueurVue, VueEcran } from "./commun";
import { COLONNE } from "./modeles";

export type Mise = { h: number; humeur: NomExpression; danse: number; allume: boolean; bond: number };

/** Ce que quelqu'un vient de gagner dans l'épreuve en cours. */
export function gainDe(v: VueEcran, id: string): number {
  const j = v.jeu;
  if (j?.id === "coffre") return j.sortis.find(([x]) => x === id)?.[1] ?? 0;
  return j && "gains" in j && j.gains ? (j.gains[id] ?? 0) : 0;
}

/** `bond` : la hauteur du saut qui accompagne l'arrivée dans cette étape (0 : aucun). */
export function mise(v: VueEcran, x: JoueurVue, avant: VueEcran | null): Mise {
  const n = v.joueurs.length;
  const maxi = Math.max(160, ...v.joueurs.map((q) => q.points ?? 0));
  const m: Mise = { h: COLONNE.bas, humeur: "sourire", danse: 0, allume: false, bond: 0 };
  const gain = x.gain ?? 0;
  switch (v.phase) {
    case "salon":
      m.humeur = "content";
      break;
    case "tirage":
      m.humeur = v.tirage?.par === x.id ? "malicieux" : "surpris";
      m.allume = !!v.tirage?.votes[x.id];
      break;
    case "regle":
      m.humeur = x.pret ? "defi" : "pensif";
      m.allume = x.pret;
      break;
    case "bilan":
      if (x.points === null) m.humeur = "inquiet";
      else {
        m.h = COLONNE.bas + (COLONNE.haut - COLONNE.bas) * (x.points / maxi);
        m.humeur = x.place === 1 ? "victoire" : x.place === n ? "boude" : gain >= 50 ? "content" : gain < 15 ? "decu" : "sourire";
      }
      m.danse = x.place === 1 ? 1 : 0;
      m.bond = gain >= 50 ? 0.55 : 0;
      break;
    case "surprise": {
      const s = v.surprise!;
      const [de, vers] = [s.de === x.id, s.vers === x.id];
      if (s.id !== "rideau" && x.points !== null) m.h = 0.87 + 0.12 * (x.points / maxi);
      m.humeur = (
        {
          impots: de ? "rage" : vers ? "victoire" : "rire",
          choix: de ? "malicieux" : "peur",
          alliance: de || vers ? "gene" : "sceptique",
          rideau: "choque",
          prime: de ? "inquiet" : "malicieux",
          echange: de || vers ? (gain > 0 ? "victoire" : "rage") : "rire",
        } as const
      )[s.id];
      m.bond = vers || (s.id === "echange" && de) ? 0.9 : 0;
      break;
    }
    case "ceremonie": {
      const c = v.ceremonie!;
      const rang = c.podium.indexOf(x.id);
      m.humeur = "content";
      if (rang <= 2 && rang >= { trophee: 9, troisieme: 2, deuxieme: 1, premier: 0 }[c.pas]) {
        m.h = [4, 2.9, 2][rang];
        m.humeur = (["victoire", "fier", "content"] as const)[rang];
        m.danse = rang ? 0 : 1;
      } else if (c.pas === "premier") m.danse = 0.6;
      if (c.trophee?.joueur === x.id) {
        m.h = 1.2;
        m.humeur = ({ vol: "malicieux", pris: "gene", sol: "ko", cible: "choque", tomate: "degoute", fleur: "amoureux", menteur: "malicieux", planche: "boude" } as Record<string, NomExpression>)[c.trophee.id] ?? "fier";
        m.bond = 0.55;
      }
      break;
    }
    case "photo":
      // Deux rangs, et le gagnant devant, sur la plus haute colonne.
      m.humeur = x.pose ?? "content";
      m.h = x.place === 1 && n > 2 ? 1.5 : devant(v, x.id) ? COLONNE.bas : 1.22;
      m.allume = !!x.pose;
      break;
    case "souvenir":
      m.humeur = x.pose ?? "content";
      m.danse = 0.3;
      break;
    case "jeu":
      enJeu(v, x, avant, m);
  }
  if (!x.enLigne) Object.assign(m, { humeur: "dort", danse: 0 });
  return m;
}
function enJeu(v: VueEcran, x: JoueurVue, avant: VueEcran | null, m: Mise) {
  const j = v.jeu;
  if (!j) return;
  const gain = gainDe(v, x.id);
  if ("ont" in j) m.allume = j.ont.includes(x.id);
  if (j.id === "quiz") {
    if (j.etape === "question") m.humeur = m.allume ? "fier" : "pensif";
    else {
      m.humeur = gain ? "victoire" : j.reponses?.[x.id] === undefined ? "dort" : "decu";
      m.allume = gain > 0;
      m.bond = gain ? 0.5 + gain / 40 : 0;
    }
  } else if (j.id === "balance") {
    const donne = j.donneur === x.id;
    m.humeur = donne ? "malicieux" : m.allume ? "sourire" : "concentre";
    if (donne) m.h = 1.1;
    if (j.etape === "revele") {
      m.humeur = gain >= 45 ? "victoire" : gain >= 22 ? "content" : donne ? "boude" : "decu";
      m.bond = gain >= 36 ? 0.55 : 0;
    }
  } else if (j.id === "qui") {
    const elu = j.elus.includes(x.id);
    m.humeur = j.etape === "vote" ? (m.allume ? "siffle" : "suspicieux") : elu ? "choque" : gain ? "rire" : "blase";
    if (j.etape === "revele") {
      m.h = COLONNE.bas + (j.voix?.[x.id]?.length ?? 0) * 0.24;
      m.allume = elu;
    }
  } else if (j.id === "coffre") {
    // Dedans : la colonne au sol, de plus en plus inquiet (voir `peurDuCoffre`). Sorti : une marche plus haut, avec son butin.
    m.humeur = j.etape === "attente" ? "malicieux" : "concentre";
    if (m.allume) {
      m.h = 1.05;
      m.humeur = j.issue === "alarme" ? "rire" : "fier";
      m.bond = avant?.jeu?.id === "coffre" && avant.jeu.ont.includes(x.id) ? 0 : 0.7;
    }
    if (j.coinces.includes(x.id)) {
      m.humeur = "ko";
      m.bond = avant?.jeu?.id === "coffre" && avant.jeu.issue ? 0 : 0.35;
    }
  }
}
/** Après `s` secondes dans le coffre. */
export const peurDuCoffre = (s: number): NomExpression => (s > 8 ? "crie" : s > 5 ? "peur" : s > 2.5 ? "inquiet" : "concentre");

/**
 * La place de chacun. L'ordre d'arrivée d'abord ; à partir du podium, les trois premiers au milieu, sans que les deux finalistes trahissent le premier.
 * `ordre` : celui de l'étape d'avant, que la photo garde.
 */
export function ranger(v: VueEcran, ordre: string[]): { ordre: string[]; de: Map<string, { x: number; z: number }> } {
  const l = ordrer(v, ordre);
  const n = l.length;
  const photo = v.phase === "photo";
  const pas = photo ? Math.min(1.36, 11 / n) : Math.min(1.66, 12.4 / Math.max(1, n));
  const gagnant = v.joueurs.find((j) => j.place === 1)?.id;
  const de = new Map(
    l.map((id, i) => {
      const x = (i - (n - 1) / 2) * pas;
      const z = photo && n > 2 && id === gagnant ? 1 : pas < 1.42 || photo ? (i % 2 ? -0.85 : 0.75) : 0.25 + Math.abs(i - (n - 1) / 2) * 0.1;
      return [id, { x, z }];
    }),
  );
  rangs.set(v, de);
  return { ordre: l, de };
}
const rangs = new WeakMap<VueEcran, Map<string, { x: number; z: number }>>();
/** Au premier rang de la photo ? Le rang alterne dans l'ordre de la scène. */
function devant(v: VueEcran, id: string): boolean {
  const de = rangs.get(v);
  return (de?.get(id)?.z ?? 0.75) > 0;
}
function ordrer(v: VueEcran, ordre: string[]): string[] {
  const arrivee = v.joueurs.map((j) => j.id);
  const c = v.ceremonie;
  if (!c || arrivee.length < 3 || (v.phase !== "ceremonie" && v.phase !== "photo")) return arrivee;
  if (v.phase === "ceremonie" && c.pas === "trophee") return arrivee;
  if (v.phase === "photo" && ordre.length === arrivee.length && ordre.every((id) => arrivee.includes(id)) && ordre.join() !== arrivee.join()) return ordre;
  const [un, deux, trois] = c.podium;
  const finale = c.pas === "troisieme" ? [un, deux].sort() : [deux, un];
  const autres = arrivee.filter((id) => id !== un && id !== deux && id !== trois);
  return [...autres.filter((_, i) => i % 2), ...finale, trois, ...autres.filter((_, i) => i % 2 === 0)].filter((id) => arrivee.includes(id));
}
