import { Maille } from "@/components/jeux/ville3d/briques";
import { monter } from "../socle/toile";
import { creerTroupe, FIGURINES } from "../socle/troupe";
import { autour, produit3 } from "../socle/figurines";
let t = 0;
monter(document.querySelector<HTMLElement>(".jeu")!, (m, taille) => {
  const tr = creerTroupe(m, 2);
  FIGURINES.forEach((f) => { tr.charger(f); tr.charger(f, true); });
  const sol = m.mailler(new Maille().peindre("#f6c9d4").boite(0, -0.5, 0, 9, 0.5, 6, 0.3, ""));
  const mer = m.mailler(new Maille().peindre("#5b2f1c", { brille: 1 }).nappe((u, v) => [(u - 0.5) * 60, 0, (v - 0.5) * -60], 80, 80));
  return {
    pas: (dt) => { t += dt; },
    dessiner: () => m.rendre({
      vue: { cible: [0, 0.8, 0], lacet: 0.2, pente: 0.5, demiL: 8, demiH: 4, fov: 0.5, marges: [0, 0, 0, 0] },
      ambiance: { soleil: [-0.5, 0.8, 0.5], cSoleil: [2.2, 2, 1.7], ciel: [0.6, 0.7, 0.9], sol: [0.6, 0.45, 0.4], brume: [0.9, 0.8, 0.75], densite: 0.01, haut: [0.4, 0.6, 0.9], bas: [1, 0.85, 0.8], montee: 1.5 },
      objets: [{ maille: sol }, { maille: mer, M: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1, 0, 1]), onde: [0.06, 1.2, 1] }],
      figurines: [
        ...FIGURINES.flatMap((f, i) => tr.poser(f, { x: (i - 4) * 1.8, z: -2, sansTete: i % 3 === 0, marbre: i % 3 === 1 ? 1 : 0, humeur: { nom: "content", t: t * 1000 } })),
        ...FIGURINES.flatMap((f, i) => tr.tete(f, { x: (i - 4) * 1.8, y: 0.6, z: 2, taille: 0.6, tour: produit3(autour([1, 0, 0], i * 0.5), autour([0, 1, 0], 0.2)), humeur: { nom: "peur", t: t * 1000 } })),
      ],
      panneaux: [], pieces: [], ombre: { centre: [0, 0, 0], rayon: 12 }, t,
      lampes: [{ p: [6, 2, 2], c: [6, 2, 0.5], portee: 6 }],
    }),
  };
});
