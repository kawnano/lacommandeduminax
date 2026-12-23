/** Le ring du Poids lourd vu par tout le monde : la scène du jeu, sans la changer, avec une caméra qui regarde tout le ring. */
import { useEffect, useRef } from "react";
import { adresseVisage } from "@/components/figurines/visage-jeu";
import { creerFinesse } from "@/components/jeux/finesse";
import { creerScene } from "@/components/poids-lourd/scene";
import { creerSuivi, type ImageMelee } from "@/lib/poids-lourd/melee";
import type { IdLutteur } from "@/lib/poids-lourd/regles";
import type { JoueurVue, VuePoids } from "./commun";
import { calmeVoulu } from "./communs";
import { jouer } from "./sons";

const DEMI_VUE = [5.5, 4.35, 3.5, 3.2];
export type Images = { ecouter: (f: (i: ImageMelee) => void) => () => void };

export function Ring({ jeu, joueurs, images, surPas }: { jeu: VuePoids; joueurs: JoueurVue[]; images: Images; surPas: (f: (dt: number) => void) => () => void }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const noms = useRef<HTMLDivElement>(null);
  const couleurs = useRef<string[]>([]);
  const cle = jeu.ring.map((p) => p.perso).join();
  useEffect(() => {
    couleurs.current = jeu.ring.map((p) => joueurs.find((j) => j.id === p.id)?.couleur ?? "#ffffff");
  });
  useEffect(() => {
    const c = toile.current!;
    const sc = creerScene(c);
    if (!sc) return;
    const arret = new AbortController();
    const ids = cle.split(",") as IdLutteur[];
    const suivi = creerSuivi(ids);
    const calme = calmeVoulu();
    const finesse = creerFinesse();
    sc.nouveau();
    void document.fonts?.ready.then(() => sc.peindre());
    let pret = false;
    void Promise.allSettled([...new Set(ids)].map((id) => sc.charger(id, [adresseVisage(id)], arret.signal))).then(() => (pret = true));
    const oter = images.ecouter((i) => suivi.recevoir(i));
    let finT = 0;
    let confettis = 0;
    const arreter = surPas((dt) => {
      const vu = suivi.melee();
      if (!vu || !pret || sc.perdue()) return;
      const { m, intro } = vu;
      for (const e of suivi.evenements()) {
        sc.evenement(e, null);
        if (e.type === "dehors") jouer("chute");
        if (e.type === "prise" || e.type === "jet") jouer("prise");
      }
      sc.S.calme = calme;
      sc.S.net = sc.logiciel ? 1 : finesse.valeur();
      finT = m.fini ? finT + dt : 0;
      const g = m.vainqueur;
      if (g && !calme && finT > 0.4 && (confettis -= dt) < 0) {
        confettis = 0.09;
        sc.confettis(g.x, g.z, 4);
      }
      const tombes = m.anneaux ? (m.tuiles[(m.anneaux - 1) * 9].tombe ? m.anneaux : m.anneaux - 1) : 0;
      const pente = 0.72;
      sc.rendre(m, {
        dt: Math.min(dt, 0.1),
        dtReel: dt,
        joueur: null,
        couleurs: couleurs.current,
        fin: finT > 0.5,
        seul: null,
        joie: m.fini ? 1 : intro > 0 ? 0.8 : 0.25,
        vise: null,
        camera:
          g && finT > 0.2
            ? { x: g.x, y: 0.7, z: g.z, lacet: calme ? 0 : Math.sin(sc.S.t * 0.3) * 0.3, pente: 0.24, dist: 7.6, vite: 2.6 }
            : intro > 1.1
              ? { x: 0, y: 0.8, z: 0, lacet: (intro - 2.5) * -0.35 - 0.25, pente: 0.24, dist: 13, net: intro > 2.45 }
              : { x: 0, y: 0, z: 0, lacet: 0, pente, dist: sc.distance(DEMI_VUE[tombes], pente, 0.1, 0.02), haut: 0.1, bas: 0.02, vite: 3 },
      });
      const l = noms.current?.children;
      if (l)
        m.lutteurs.forEach((f, k) => {
          const n = l[k] as HTMLElement | undefined;
          if (!n) return;
          const p = sc.dessus(f);
          const sorti = f.etat === "dehors";
          n.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`;
          n.style.opacity = f.etat === "chute" || (g && f !== g) ? "0" : sorti ? ".55" : "1";
        });
    });
    return () => {
      arreter();
      oter();
      arret.abort();
      c.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [cle, images, surPas]);
  return (
    <div className="gs-ring">
      <canvas ref={toile} aria-hidden="true" key={cle} />
      <div ref={noms}>
        {jeu.ring.map((p) => {
          const j = joueurs.find((x) => x.id === p.id);
          return (
            <span key={p.id} className="gs-nom" style={{ "--mq": j?.couleur } as React.CSSProperties}>
              {j?.nom}
            </span>
          );
        })}
      </div>
    </div>
  );
}
