/** Un voleur automatique : il joue la démo de l'accueil et sert au simulateur. `soin` : de 0 (fonceur) à 1 (très prudent). */
import { cache, chemin, ecartAngle, hasard, OEUVRES, reglagesNuit, voit, type Partie } from "./regles";
import type { IdOeuvre, Point } from "./plans";

export function creerRobot(soin: number, veut = 3, graine = 1) {
  // Personne ne réagit deux fois au même instant : sa propre graine rend chaque partie un peu différente.
  const de = { graine };
  let delai = 14 - soin * 6;
  let trajet: Point[] = [];
  let recalcul = 0;
  let reaction = 0;
  let marche = false;
  return (p: Partie): Point => {
    const v = p.voleur;
    const reg = reglagesNuit(p.nuit);
    const danger = (q: Point, marge: number) =>
      p.gardiens.some((g) => {
        const d = Math.hypot(g.x - q.x, g.z - q.z);
        if (d < 1.5) return true;
        if (d > reg.portee + marge) return false;
        return Math.abs(ecartAngle(Math.atan2(q.x - g.x, q.z - g.z), g.dir + g.lampe)) < reg.demi + marge * 0.35 && !cache(p.plan, g, q);
      });
    const reste = OEUVRES.filter((o) => !p.prises[o].prise);
    const assez = OEUVRES.length - reste.length >= veut || (p.t > p.duree * 0.72 && reste.length < 3);
    const loin = (o: IdOeuvre) => Math.hypot(p.plan.oeuvres[o].x - v.x, p.plan.oeuvres[o].z - v.z);
    const but = assez || !reste.length ? p.plan.corde : p.plan.oeuvres[reste.sort((a, b) => loin(a) - loin(b))[0]];
    if (--recalcul < 0) {
      recalcul = 18;
      trajet = chemin(p.plan, v, but, (q) => (danger(q, 1.2) ? 9 : 0));
    }
    while (trajet.length > 1 && Math.hypot(trajet[0].x - v.x, trajet[0].z - v.z) < 0.35) trajet.shift();
    const suivant = trajet[0] ?? but;
    const d = Math.hypot(suivant.x - v.x, suivant.z - v.z) || 1;
    const fonce = { x: (suivant.x - v.x) / d, z: (suivant.z - v.z) / d };
    if (p.poursuivi) return fonce;
    const eclaire = p.gardiens.some((g) => voit(p, g, v, 0.02 + soin * 0.25));
    const devant = { x: v.x + fonce.x * 0.7, z: v.z + fonce.z * 0.7 };
    const alerte = eclaire || (soin > 0.3 && danger(devant, soin * 0.9)) || (soin > 0.5 && p.gardiens.some((g) => g.mode === "volteface" && g.t < 2.8 && Math.hypot(g.x - v.x, g.z - v.z) < reg.portee));
    // Il met un petit moment à réagir, comme une personne.
    reaction = alerte === marche ? reaction + 1 : 0;
    if (reaction > delai) {
      marche = !alerte;
      delai = (14 - soin * 6) * (0.5 + hasard(de));
      reaction = 0;
    }
    return marche ? fonce : { x: 0, z: 0 };
  };
}
