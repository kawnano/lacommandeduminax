/** La démo de Dernier étage : la question s'affiche, chacun lève sa lettre, la majorité répond, ils sautent de joie et la cabine monte. */
import { margesAutour, monterToile } from "@/components/jeux/plein-jour/toile";
import type { NomExpression } from "@/lib/expressions";
import { etageDe, FIGURINES, PAS, QUESTIONS, type Temps } from "../questions";
import { toileCabine, type Passager } from "./scene";

const ENTRE_DEUX_S = 0.25;
const LEVER_S = 0.32;
/** Ils sautent d'abord, puis la cabine part. */
const DEPART_S = 0.45;
const MONTEE_S = 1.45;
const JOIE: NomExpression[] = ["victoire", "rire", "content", "victoire", "rire"];

export type LegendeEtage = "question" | "vote" | "majorite" | "monte";
const LEGENDES: LegendeEtage[] = ["question", "vote", "majorite", "monte"];

const borner = (x: number) => Math.max(0, Math.min(1, x));
const doux = (x: number) => x * x * (3 - 2 * x);
/** Dépasse un peu, puis se pose. */
const ressort = (x: number) => (x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);

/** `libre` : la place que l'interface laisse à la cabine dans `hote`. `surMoment` : la question et le temps à afficher sur la carte. */
export function creerDemoEtage(
  hote: HTMLElement,
  { libre, calme, surLegende, surMoment, surPanne }: { libre: Element; calme: boolean; surLegende: (l: LegendeEtage | null) => void; surMoment: (n: number, temps: Temps) => void; surPanne: (perdue?: boolean) => void },
): { arreter: () => void } | null {
  let n = 0;
  let t = 0;
  let temps: Temps | null = null;

  const m = monterToile(hote, { ...toileCabine, immobile: calme, pas, surTaille: cadrer, surPanne: (perdue) => (regard.disconnect(), surPanne(perdue)) });
  // La carte de la question peut changer de hauteur sans que l'écran change : on suit aussi la place qui reste.
  const regard = new ResizeObserver(cadrer);
  if (!m) return null;
  regard.observe(libre);
  const { scene } = m;
  const { S } = scene;
  FIGURINES.forEach(scene.charger);
  S.passagers = FIGURINES.map((figurine): Passager => ({ figurine, humeur: "neutre", lettre: 0, levee: 0, juste: false, saut: 0, ecrase: 0, lacet: 0 }));

  function cadrer() {
    const { width, height } = libre.getBoundingClientRect();
    // De front dès que la place est large ; sur un téléphone debout, sur deux rangs pour rester grands.
    const large = width > height * (width > 600 ? 1.05 : 1.3);
    m?.scene.cadrer(margesAutour(hote, libre, 2), large ? "large" : "haut");
  }
  function passer(suivant: Temps) {
    if (suivant === temps) return;
    temps = suivant;
    surLegende(LEGENDES[temps]);
    surMoment(n, temps);
  }

  function jouer() {
    const q = QUESTIONS[n % QUESTIONS.length];
    const s = t - PAS[3] / 1000;
    const monte = doux(borner((s - DEPART_S) / MONTEE_S));
    S.etage = etageDe(n) + (temps === 3 ? monte : 0);
    // Au départ, la cabine les tasse ; à l'arrivée, elle les soulève.
    const elan = temps === 3 ? Math.sin(borner((s - DEPART_S) / MONTEE_S) * Math.PI * 2) * -0.05 : 0;
    S.passagers.forEach((p, i) => {
      const daccord = q.votes[i] === q.juste;
      const vote = borner((t - PAS[1] / 1000 - i * ENTRE_DEUX_S) / LEVER_S);
      const baisse = daccord ? borner((t - PAS[4] / 1000 + 0.3) / 0.3) : borner((t - PAS[2] / 1000 - 0.15) / 0.3);
      p.lettre = q.votes[i];
      p.levee = ressort(vote) * (1 - doux(baisse));
      p.juste = temps === 3 && daccord;
      const appui = temps === 2 && daccord ? Math.abs(Math.sin((t - PAS[2] / 1000) * 5)) * 0.12 : 0;
      const bond = temps === 3 ? Math.abs(Math.sin(s * 6.4 + i * 0.7)) * borner(s / 0.15) * borner((PAS[4] / 1000 - t) / 0.25) : 0;
      p.saut = bond * 0.5 + appui;
      p.ecrase = temps === 3 ? (bond - 0.35) * 0.1 * borner(s / 0.15) + elan : Math.sin(t * 2.2 + i * 1.7) * 0.012;
      p.lacet = -(i - 2) * 0.07 + Math.sin(t * 0.9 + i * 2) * 0.07 + (temps === 3 ? Math.sin(s * 5 + i) * 0.15 : 0);
      if (temps === 3) p.humeur = JOIE[i];
      else if (temps === 2) p.humeur = daccord ? "sourire" : "gene";
      else p.humeur = vote > 0 ? (daccord ? "fier" : "sourire") : "pensif";
    });
  }

  function pas(brut: number) {
    const dt = Math.min(brut, 0.1);
    S.t += dt;
    if (calme) {
      // Mouvements réduits : la bonne réponse est tombée, les lettres levées, tout le monde content.
      if (temps !== null) return;
      passer(3);
      const q = QUESTIONS[0];
      S.etage = etageDe(0) + 1;
      S.passagers.forEach((p, i) => Object.assign(p, { lettre: q.votes[i], levee: 1, juste: q.votes[i] === q.juste, humeur: JOIE[i], lacet: -(i - 2) * 0.07 }));
      return;
    }
    t += dt;
    if (t * 1000 >= PAS[4]) {
      n++;
      t = 0;
    }
    passer((PAS.findLastIndex((debut) => t * 1000 >= debut) || 0) as Temps);
    jouer();
  }
  return {
    arreter() {
      regard.disconnect();
      m.arreter();
    },
  };
}
