/** L'IA : où elle flotte, la tête qu'elle fait, ce qu'elle dit et son coup de marteau. */
import type { NomExpression } from "@/lib/expressions";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { borne, calme, doux } from "../commun/kit";
import type { Acteur } from "../commun/plateau";
import { dureeVoix, parler } from "../commun/son";

export function creerIA() {
  let place: P3 = [0, 0, 0];
  let but: P3 = [0, 0, 0];
  let lacet = 0;
  let versLacet = 0;
  let regard = 0;
  let tete: NomExpression = "sourire";
  let repos: NomExpression = "sourire";
  let parle = 0;
  let garde = 0;
  let coup = 9;
  let sursaut = 9;
  let penche = 0;
  let versPenche = 0;
  return {
    /** Elle vole jusque-là ; `sec` : elle y est déjà. */
    aller(p: P3, tourne = 0, { sec = false, incline = 0 } = {}) {
      but = p;
      versLacet = tourne;
      versPenche = incline;
      if (sec) [place, lacet, penche] = [[...p], tourne, incline];
    },
    /** Elle parle : rend la durée de la réplique, en secondes. */
    dire(texte: string, avec: NomExpression, ensuite: NomExpression = avec) {
      tete = avec;
      repos = ensuite;
      parle = dureeVoix("fee", texte);
      garde = parle + 0.6;
      parler("fee", texte);
      return parle;
    },
    faire(t: NomExpression, duree = 1.2, ensuite = t) {
      tete = t;
      repos = ensuite;
      garde = duree;
    },
    taire: () => void (parle = 0),
    marteau: () => void (coup = 0),
    sursauter: () => void (sursaut = 0),
    place: () => place,
    pas(dt: number, vise: { x: number; z: number } | null) {
      place = place.map((x, i) => doux(x, but[i], dt, 3.2)) as P3;
      lacet = doux(lacet, versLacet, dt, 4);
      penche = doux(penche, versPenche, dt, 3);
      parle = Math.max(0, parle - dt);
      garde -= dt;
      if (garde <= 0) tete = repos;
      coup += dt;
      sursaut += dt;
      const angle = vise ? Math.atan2(vise.x - place[0], vise.z - place[2]) - lacet : 0;
      regard = doux(regard, borne(Math.atan2(Math.sin(angle), Math.cos(angle)), -0.7, 0.7) * (vise ? 0.8 : 0), dt, 5);
    },
    acteur(t: number, taille = 1): Acteur {
      const vol = calme ? 0 : 1;
      const [dx, dy] = [but[0] - place[0], but[1] - place[1]];
      // Le coup de marteau : elle recule, puis tombe en avant.
      const m = coup < 0.18 ? -coup / 0.18 : coup < 0.3 ? -1 + ((coup - 0.18) / 0.12) * 2.2 : coup < 0.9 ? 1.2 * (1 - (coup - 0.3) / 0.6) : 0;
      const s = sursaut < 0.45 ? Math.sin((sursaut / 0.45) * Math.PI) : 0;
      return {
        qui: "fee",
        x: place[0],
        y: place[1] + Math.sin(t * 1.9) * 0.07 * vol + s * 0.35,
        z: place[2],
        lacet: lacet + Math.sin(t * 0.7) * 0.06 * vol,
        roulis: borne(-dx * 0.18, -0.35, 0.35) + Math.sin(t * 1.3) * 0.03 * vol + s * 0.12,
        tangage: penche + m * 0.42 + borne(dy * 0.05, -0.2, 0.2),
        regard,
        jA: 0.25 + Math.sin(t * 2.1) * 0.14 * vol,
        jB: -0.05 + Math.sin(t * 2.1 + 1.4) * 0.14 * vol,
        ecrase: parle > 0 ? Math.sin(t * 15) * 0.012 : 0,
        humeur: tete,
        parle: parle > 0,
        taille,
      };
    },
  };
}
export type IA = ReturnType<typeof creerIA>;
