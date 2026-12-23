/**
 * La démo du contrat (9 s, en boucle) : le parrain glisse le contrat vers nous, on le lit ; la cible arrive et dit la phrase sans se
 * douter de rien ; le tampon tombe et le parrain sourit. Tout l'instant se calcule d'après l'heure : rien ne dérive, même sur un appareil lent.
 */
import { margesAutour, monterToile } from "@/components/jeux/plein-jour/toile";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { BUREAU } from "./modeles";
import { creerScene, X_CIBLE, type Instant } from "./scene";

export type LegendeContrat = "cible" | "douce" | "rempli";

const DUREE = 9;
/** Quand le papier glisse et se lève ; quand on va voir la cible, qu'elle parle et qu'on revient ; quand le tampon tombe ; la fin. */
const GLISSE = 0.25;
const LEVE = 1.05;
const PART = 4.1;
const PARLE = 5.25;
const REVIENT = 6.15;
/** Pendant qu'on regarde la cible, le papier passe de côté, prêt pour le tampon. */
const CHANGE = 5.5;
const TAMPON = 7.15;
const FINIT = 8.6;
/** Le bon moment pour une image fixe (mouvements réduits) : le contrat rempli, le parrain content. */
const FIXE = 8.3;

const borne = (x: number) => Math.max(0, Math.min(1, x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** De 0 à 1 entre `debut` et `debut + duree`, en douceur aux deux bouts. */
const doux = (t: number, debut: number, duree: number) => {
  const k = borne((t - debut) / duree);
  return k * k * (3 - 2 * k);
};
/** Une petite bosse qui dépasse avant de se poser. */
const rebond = (t: number, debut: number, duree: number) => {
  const k = borne((t - debut) / duree) - 1;
  return k * k * (2.7 * k + 1.7) + 1;
};
const entre = (a: P3, b: P3, k: number): P3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/** Tout le parrain et le papier sous son nez ; avec le bonnet, un peu plus haut. */
const surLui = (bonnet: boolean): Instant["vue"] => ({ cible: [0, bonnet ? 2.8 : 2.4, 0], lacet: 0, pente: 0.17, demiL: 2.75, demiH: bonnet ? 4.25 : 3.85, fov: 0.46 });
const SUR_LA_CIBLE: Instant["vue"] = { cible: [X_CIBLE, 3.65, 0], lacet: 0, pente: 0.06, demiL: 2.75, demiH: 4.05, fov: 0.46 };

/** Le papier dans la veste du parrain, sur le bureau, puis devant nous. */
const VESTE: P3 = [0, BUREAU.y + 0.05, 0.4];
const POSE: P3 = [0, BUREAU.y + 0.05, 2.95];
const LU: P3 = [0, 1.95, 5];
/** Pour le tampon, il est tenu plus bas et de côté : le sourire du parrain se voit. */
const SIGNE: P3 = [1.2, 1.8, 5];

/** `grand` : agrandi quand la place manque en hauteur, pour qu'on le lise encore. */
function papier(t: number, grand: number): Instant["papier"] {
  // Il attend là où il est pendant qu'on regarde la cible ; à la fin, le parrain le reprend dans sa veste, et ça recommence.
  const retour = t >= CHANGE;
  const leve = retour ? 1 - doux(t, FINIT, 0.2) : doux(t, LEVE, 0.6);
  const sorti = retour ? 1 - doux(t, FINIT + 0.12, 0.26) : doux(t, GLISSE, 0.65);
  const choc = t > TAMPON ? Math.exp(-(t - TAMPON) * 9) * Math.sin((t - TAMPON) * 26) : 0;
  const [x, y, z] = entre(entre(VESTE, POSE, sorti), retour ? SIGNE : LU, leve);
  // Au tampon, il grandit moins : il cacherait le sourire.
  const taille = 1 + (grand - 1) * leve * (retour ? 0.3 : 1);
  // Il passe par-dessus le bord du bureau.
  return {
    p: [x, y + Math.sin(leve * Math.PI) * 0.5 + (taille - 1) * 1.3 - Math.abs(choc) * 0.06, z - Math.abs(choc) * 0.12],
    couche: 1 - leve,
    roulis: (retour ? -0.05 : 0.03) * leve + choc * 0.03,
    e: (retour ? 0.8 : 1) * taille,
  };
}

function instant(t: number, heure: number, SUR_LUI: Instant["vue"], grand: number): Instant {
  const la = doux(t, PART, 0.65) - doux(t, REVIENT, 0.65);
  const marche = borne((t - PART - 0.1) / (PARLE - PART - 0.25));
  const pousse = doux(t, GLISSE - 0.15, 0.4) - doux(t, LEVE, 0.6);
  const frappe = doux(t, TAMPON - 0.25, 0.25) - doux(t, TAMPON + 0.15, 0.5);
  return {
    vue: {
      cible: entre(SUR_LUI.cible, SUR_LA_CIBLE.cible, la),
      lacet: 0,
      pente: mix(SUR_LUI.pente, SUR_LA_CIBLE.pente, la),
      demiL: mix(SUR_LUI.demiL, SUR_LA_CIBLE.demiL, la),
      demiH: mix(SUR_LUI.demiH, SUR_LA_CIBLE.demiH, la),
      fov: SUR_LUI.fov,
    },
    parrain: { tangage: pousse * 0.13 + frappe * 0.06, regard: 0, ecrase: 0, humeur: t > TAMPON + 0.1 ? "content" : "malicieux" },
    papier: papier(t, grand),
    tampon: t > TAMPON - 0.3 && t < TAMPON + 0.5 ? 3 * (1 - doux(t, TAMPON - 0.3, 0.3) + doux(t, TAMPON + 0.12, 0.38)) : null,
    rempli: t >= TAMPON,
    cible: la > 0 ? { x: X_CIBLE + 4.5 * (1 - marche), lacet: -1 * (1 - doux(t, PARLE - 0.35, 0.35)) - 0.12, pas: marche * Math.PI * 4, humeur: t < PARLE ? "sourire" : "content", parle: t > PARLE && t < PARLE + 0.8 } : null,
    bulle: t < REVIENT + 0.65 ? rebond(t, PARLE, 0.3) : 0,
    t: heure,
  };
}

const legendeA = (t: number): LegendeContrat | null => (t < PART ? "cible" : t < REVIENT + 0.35 ? "douce" : t >= TAMPON && t < FINIT + 0.2 ? "rempli" : null);

type Options = { habit: "" | "-noel"; libre: Element; calme: boolean; surLegende: (l: LegendeContrat | null) => void; surPanne: (perdue?: boolean) => void };

/** `libre` : la place que l'interface laisse à la scène dans `hote`. */
export function creerDemoContrat(hote: HTMLElement, { habit, libre, calme, surLegende, surPanne }: Options): { arreter: () => void } | null {
  const lui = surLui(habit !== "");
  let heure = 0;
  let grand = 1;
  let legende: LegendeContrat | null = null;
  const m = monterToile(hote, {
    jeu: "contrat",
    immobile: calme,
    classe: "ctd-toile",
    creer: (toile, forcer) => creerScene(toile, { forcer, calme, habit }),
    pas,
    surTaille,
    surPanne,
  });
  if (!m) return null;
  function scene() {
    return m!.scene;
  }
  function surTaille() {
    const marges = margesAutour(hote, libre, 4);
    scene().caler(marges);
    grand = Math.max(1, Math.min(1.3, 330 / Math.max(1, hote.clientHeight - marges[0] - marges[2])));
  }
  function pas(dt: number) {
    heure += dt;
    const t = calme ? FIXE : heure % DUREE;
    scene().montrer(instant(t, heure, lui, grand));
    const l = legendeA(t);
    if (l !== legende) surLegende((legende = l));
  }
  return { arreter: m.arreter };
}
