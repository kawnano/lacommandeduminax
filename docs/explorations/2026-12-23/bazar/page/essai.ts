// Le banc d'essai (outils/essayage.mjs, vignettes.mjs) : dessine une image à la demande, sans boucle.
import { creerCabine, poserFigurine, type Dessin, type Modele } from "../moteur/scene";
import { repos } from "../moteur/gestes";
import { place } from "../moteur/morphologies";
import { poserPieces, type Fiche } from "../moteur/mouvement";
import { mul, suite, echelle, translation, tourY } from "@/components/jeux/matrices";

const toile = document.createElement("canvas"), cabine = creerCabine(toile)!, modeles = new Map<string, Promise<Modele>>();
const octets = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer;
const image = () => toile.toDataURL("image/png");
Object.assign(window, {
  porter: async ({ qui, corps, objets, l, h, cadre, vise, tour, geste, t = 0 }: { qui: string; corps: string; objets: { fiche: Fiche; brut: string }[]; l: number; h: number; cadre: number; vise: number; tour: number; geste?: object; t?: number }) => {
    const sans = { crane: objets.some((o) => o.fiche.repere === "crane"), yeux: objets.some((o) => o.fiche.repere === "yeux") }, cle = qui + sans.crane + sans.yeux;
    if (!modeles.has(cle)) modeles.set(cle, cabine.figurine(qui, octets(corps), sans));
    const m = await modeles.get(cle)!, p = poserFigurine(qui, { ...repos(), ...geste }, 0), liste: Dessin[] = [{ m, monde: p.monde, os: p.os, humeur: { nom: "neutre", t: 1000 } }];
    for (const { fiche, brut } of objets) {
      if (!modeles.has(fiche.id)) modeles.set(fiche.id, cabine.objet(octets(brut)));
      const o = await modeles.get(fiche.id)!, sur = fiche.repere === "crane" || fiche.repere === "yeux" ? mul(p.tete, place(qui, fiche.repere)) : place(qui, fiche.repere);
      liste.push({ m: o, monde: mul(p.monde, sur), os: poserPieces(fiche, "repos", t) });
    }
    cabine.tailler(l, h);
    cabine.viser(l, h, cadre, vise, 0.08);
    cabine.dessiner(liste, [], tour);
    return image();
  },
  seul: async ({ fiche, brut, c, tour = 0.4, haut = 0.16, anim = "repos", t = 0, marge = 1.12 }: { fiche: Fiche; brut: string; c: number; tour?: number; haut?: number; anim?: string; t?: number; marge?: number }) => {
    const m = await cabine.objet(octets(brut)), [lo, hi] = m.boite, large = Math.max(hi[0] - lo[0], (hi[2] - lo[2]) * 0.75), cote = Math.max(hi[1] - lo[1] + 0.12, large) * marge;
    cabine.tailler(c, c);
    cabine.viser(c, c, cote, (hi[1] + lo[1]) / 2, haut);
    cabine.dessiner([{ m, monde: suite(tourY(0), translation(-(hi[0] + lo[0]) / 2, 0, -(hi[2] + lo[2]) / 2), echelle(1, 1, 1)), os: poserPieces(fiche, anim, t) }], [], tour);
    return image();
  },
});
