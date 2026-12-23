/** La démo de La file : une manche se joue toute seule, avec cinq figurines. Un oubli, un éjecté, et on recommence. */
import { margesAutour, monterToile } from "@/components/jeux/plein-jour/toile";
import { FIGURINES } from "@/lib/figurines";
import { conduireAppel } from "./appel";
import { deroule } from "./horloge";
import { toileFile } from "./scene";

/** Une carte et cinq réponses, du plus petit ticket au plus grand. */
const CARTES: { bas: string; haut: string; reponses: [string, number][] }[] = [
  { bas: "Repas de pauvre", haut: "Repas de roi", reponses: [["Pâtes sans rien", 4], ["Jambon-beurre", 26], ["Raclette", 58], ["Côte de bœuf", 80], ["Homard", 97]] },
  { bas: "Même pas peur", haut: "Je quitte le pays", reponses: [["Un chaton", 2], ["L'orage", 30], ["Un clown au réveil", 49], ["Un contrôle fiscal", 78], ["Une maison hantée", 94]] },
  { bas: "Inutile en randonnée", haut: "Vital", reponses: [["Un piano", 1], ["Un parapluie", 38], ["Un sifflet", 61], ["Une carte", 79], ["De l'eau", 100]] },
];
/** Où chacun monte d'abord, puis les échanges : à la fin, les deux derniers restent à l'envers. */
const DEPART = [1, 2, 0, 4, 3];
const ECHANGES: [number, number][] = [
  [2.6, 1],
  [3.6, 0],
];
const APPEL_S = 5;
const PAUSE_S = 1.4;

export type LegendeFile = "repondre" | "ranger" | "retourner" | "ejecter";

/** `libre` : la place que l'interface laisse au train dans `hote`. */
export function creerDemoFile(hote: HTMLElement, { libre, calme, surLegende, surPanne }: { libre: Element; calme: boolean; surLegende: (l: LegendeFile | null) => void; surPanne: (perdue?: boolean) => void }): { arreter: () => void } | null {
  const d = deroule(DEPART.length, 1, true);
  const duree = APPEL_S + d.verdict + PAUSE_S;
  let tour = -1;
  let t = duree;
  let file: string[] = [];
  let echanges = 0;
  let conduire: ReturnType<typeof conduireAppel> | null = null;
  let legende: LegendeFile | null = null;
  let boucle = false;

  const m = monterToile(hote, { ...toileFile(calme), immobile: calme, pas: (dt) => pas(Math.min(dt, 0.1)), surTaille: () => cadrer(true), surPanne });
  if (!m) return null;
  const { scene, taille } = m;

  const dire = (l: LegendeFile | null) => {
    if (l !== legende) surLegende((legende = l));
  };
  function cadrer(sec = false) {
    const marges = margesAutour(hote, libre, 4);
    scene.viser({ ...(boucle ? scene.cadreBoucle(taille().l >= 900) : scene.cadreTrain()), marges }, sec);
  }
  function commencer() {
    tour++;
    t = 0;
    echanges = 0;
    conduire = null;
    boucle = false;
    const carte = CARTES[tour % CARTES.length];
    const qui = DEPART.map((_, i) => FIGURINES[(tour * 5 + i * 2) % FIGURINES.length]);
    const id = (rang: number) => `${tour}-${rang}`;
    file = DEPART.map(id);
    scene.installer(DEPART.map((rang) => ({ id: id(rang), figurine: qui[rang] })));
    scene.ecrireBouts(carte.bas, carte.haut, 100);
    carte.reponses.forEach(([texte, n], rang) => {
      // Les identifiants changent à chaque tour ; les planches et les tickets, eux, resservent.
      scene.ecrireReponse(id(rang), { texte });
      scene.ecrireTicket(id(rang), n);
    });
    Object.assign(scene.S, { mode: "train", signes: 0, signesBut: 1 });
    cadrer(true);
    dire("repondre");
  }
  function pas(dt: number) {
    t += dt;
    if (calme) {
      // Mouvements réduits : le train à quai, sans dérouler la manche.
      if (tour < 0) commencer();
      scene.avancer(dt);
      return;
    }
    if (t >= duree) commencer();
    const echange = ECHANGES[echanges];
    if (echange && t >= echange[0]) {
      echanges++;
      const i = echange[1];
      [file[i], file[i + 1]] = [file[i + 1], file[i]];
      scene.ranger(file);
      dire("ranger");
    }
    if (t >= APPEL_S) {
      conduire ??= conduireAppel(scene, { file, nuls: [file[4]], descend: true });
      const moment = conduire(t - APPEL_S);
      dire(t - APPEL_S < d.fini ? "retourner" : "ejecter");
      if (!boucle && (moment === "boucle" || moment === "verdict")) {
        boucle = true;
        cadrer(true);
      }
    }
    scene.avancer(dt);
  }
  return { arreter: m.arreter };
}
