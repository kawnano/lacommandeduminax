/** La démo de La balance : une manche se joue toute seule au poste, avec cinq figurines, et on recommence avec une autre carte. */
import { margesAutour, monterToile } from "@/components/jeux/plein-jour/toile";
import { points } from "@/lib/balance";
import { FIGURINES } from "@/lib/figurines";
import { deroule } from "./horloge";
import { conduireRevelation, type TeteRevelee } from "./revelation";
import { toilePoste } from "./scene";

/** Une carte, l'indice, la cible, et où se placent les quatre autres. */
const CARTES = [
  { gauche: "Froid", droite: "Brûlant", indice: "Première gorgée de thé", cible: 88, places: [90, 79, 97, 62] },
  { gauche: "Petit", droite: "Gigantesque", indice: "Un studio à Paris", cible: 15, places: [8, 17, 30, 3] },
  { gauche: "Excuse valable", droite: "Excuse bidon", indice: "Panne de réveil", cible: 62, places: [55, 74, 63, 40] },
];
const INDICE_S = 2.6;
const PLACE_S = 4.5;
const ENTRE_DEUX_S = 0.35;
const REVELE_S = PLACE_S + 4 * ENTRE_DEUX_S + 0.7;
const PAUSE_S = 2.6;

export type LegendePoste = "voir" | "indice" | "placer" | "reveler";

/** `libre` : la place que l'interface laisse au poste dans `hote`. */
export function creerDemoPoste(hote: HTMLElement, { libre, calme, surLegende, surPanne }: { libre: Element; calme: boolean; surLegende: (l: LegendePoste | null) => void; surPanne: (perdue?: boolean) => void }): { arreter: () => void } | null {
  const duree = REVELE_S + deroule(4, false).fini + PAUSE_S;
  let tour = -1;
  let t = duree;
  let posees = 0;
  let tetes: TeteRevelee[] = [];
  let conduire: ((t: number) => boolean) | null = null;
  let legende: LegendePoste | null = null;

  const m = monterToile(hote, { ...toilePoste(calme), immobile: calme, pas, surTaille: () => scene().viser({ ...scene().cadre(), marges: margesAutour(hote, libre, 4) }, true), surPanne });
  if (!m) return null;
  function scene() {
    return m!.scene;
  }
  const { S } = m.scene;

  const dire = (l: LegendePoste) => {
    if (l !== legende) surLegende((legende = l));
  };
  function commencer() {
    tour++;
    t = 0;
    posees = 0;
    conduire = null;
    const carte = CARTES[tour % CARTES.length];
    const qui = (i: number) => FIGURINES[(tour * 5 + i * 2) % FIGURINES.length];
    tetes = carte.places.map((position, i) => ({ id: String(i), figurine: qui(i + 1), position, points: points(position, carte.cible) }));
    scene().vider();
    S.balance = qui(0);
    scene().charger(S.balance);
    scene().ecrireBouts(carte.gauche, carte.droite);
    scene().ecrireZones(carte.cible);
    scene().ecrireIndice({ texte: carte.indice });
    S.zones = 1;
    S.aiguille = carte.cible;
    dire("voir");
  }
  function pas(brut: number) {
    const dt = Math.min(brut, 0.1);
    t += dt;
    if (calme) {
      // Mouvements réduits : la manche est posée, l'indice levé et la cible montrée, sans rien dérouler.
      if (tour < 0) {
        commencer();
        S.indice = 1;
        for (const q of tetes) scene().poser(q);
      }
      scene().avancer(dt);
      return;
    }
    if (t >= duree) commencer();
    if (t >= INDICE_S && !S.indice) {
      Object.assign(S, { indice: 1, zones: 0, aiguille: 50 });
      dire("indice");
    }
    if (t >= PLACE_S) dire(t >= REVELE_S ? "reveler" : "placer");
    while (posees < tetes.length && t >= PLACE_S + posees * ENTRE_DEUX_S) {
      scene().poser(tetes[posees]);
      S.aiguille = tetes[posees].position;
      posees++;
    }
    if (t >= REVELE_S) {
      conduire ??= conduireRevelation(scene(), { tetes, cible: CARTES[tour % CARTES.length].cible, passee: false });
      conduire(t - REVELE_S);
    }
    for (let reste = dt; reste > 0; reste -= 1 / 30) scene().avancer(Math.min(1 / 30, reste));
  }
  return { arreter: m.arreter };
}
