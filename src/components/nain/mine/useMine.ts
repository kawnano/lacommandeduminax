"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { monterToile, type Toile } from "@/components/jeux/plein-jour/toile";
import { useRelance } from "@/components/jeux/plein-jour/useRelance";
import { teinteJoueur } from "@/lib/joueurs";
import { vainqueur, type JoueurNainVue, type VueNain } from "@/lib/nain";
import type { Decalage } from "../commun";
import type { Cadre, Plan } from "./galerie";
import type { EtatDalle, Mineur, Qui, SceneMine } from "./scene";

/** Au-delà, on montre la mine sans attendre les figurines qui manquent. */
const ATTENTE_MS = 6000;
/** Les dernières secondes, les joueurs s'inquiètent. */
const FIN_PROCHE_MS = 4000;

/** Le salon, les cinq questions, la fin : une galerie chacun. */
const galerieDe = (v: VueNain) => (v.phase === "attente" ? 0 : v.phase === "fin" ? 6 : (v.question?.numero ?? 1));
const mineur = (j?: JoueurNainVue): Mineur | null => (j ? { figurine: j.figurine, couleur: teinteJoueur(j.couleur) } : null);
/** La place d'un élément, depuis le coin de la toile. */
const cadre = (e: Element, coin: DOMRect): Cadre => {
  const { left, top, width, height } = e.getBoundingClientRect();
  return { left: left - coin.left, top: top - coin.top, width, height };
};
const milieu = (hote: HTMLElement, qui: Qui, coin: DOMRect) => {
  const r = hote.querySelector(`[data-qui=${qui}]`)?.getBoundingClientRect();
  return r ? r.left - coin.left + r.width / 2 : coin.width * (qui === "toi" ? 0.2 : 0.8);
};
const reponses = (hote: HTMLElement) => [...hote.querySelectorAll<HTMLElement>(".nn-reponse")];

function mesurer(hote: HTMLElement, galerie: Element, coin: DOMRect, mur?: boolean): Plan {
  const meche = hote.querySelector(".nn-meche");
  return {
    galerie: cadre(galerie, coin),
    places: { toi: milieu(hote, "toi", coin), adv: milieu(hote, "adv", coin) },
    meche: meche?.clientWidth ? cadre(meche, coin) : null,
    dalles: reponses(hote).map((b) => cadre(b, coin)),
    mur,
  };
}

/** La démo de l'accueil : la mine se peint dans `fond`, plus grand que la page du duel (`data-mur` : le titre est à gauche, sur la roche) ; `figee` : une fois la réponse tombée, plus rien ne bouge. */
type Demo = { fond: RefObject<HTMLElement | null>; figee: boolean; surPanne: () => void };
/** Le temps de poser l'image figée : la dalle éclatée, les visages. */
const POSE_S = 1;

/**
 * La mine derrière le duel : la scène lit la place de la galerie, de la mèche et des réponses sur la page, et creuse la roche autour. La
 * page garde ses vrais boutons ; elle retire son dessin à plat (`data-troisd`) quand la scène est prête, et le remet si l'appareil n'a
 * pas de carte graphique ou peine trop. `parole` : ce que dit le Nain. Rend vrai quand la mine est là.
 */
export function useMine(ref: RefObject<HTMLElement | null>, vue: VueNain | null, decalage: Decalage, demo?: Demo): boolean {
  const [troisD, setTroisD] = useState(false);
  const toile = useRef<Toile<SceneMine> | null>(null);
  const avant = useRef<{ vue: VueNain; choisi: number; parole: string } | null>(null);

  /** Où la toile est posée. */
  const lieu = () => demo?.fond.current ?? ref.current;

  /** La scène rattrape l'écran : où l'on est, ce qui vient de se passer. */
  const montrer = useEffectEvent(() => {
    const hote = ref.current;
    const s = toile.current?.scene;
    const galerie = hote?.querySelector(".nn-galerie");
    if (!hote || !s || !vue || !galerie) return;
    const moi = vue.joueurs.find((j) => j.id === vue.moi);
    const autre = vue.joueurs.find((j) => j.id !== vue.moi);
    const plan = mesurer(hote, galerie, lieu()!.getBoundingClientRect(), demo?.fond.current?.hasAttribute("data-mur"));
    hote.style.setProperty("--tete-joueur", `${Math.round(s.teteDans(plan.galerie.height))}px`);
    const revele = vue.phase === "revele";
    const etats = reponses(hote).map((b) => (b.dataset.etat ?? null) as EtatDalle);
    const choisi = etats.indexOf("choisi");
    const a = avant.current;
    const q = vue.question;
    const vientDeTomber = revele && a?.vue.phase === "question";

    if (revele) s.filer();
    s.suivre({ galerie: galerieDe(vue), plan, joueurs: { toi: mineur(moi), adv: mineur(autre) }, dalles: etats.map((e) => (e === "eteint" && !revele ? null : e)) });

    if (choisi >= 0 && a?.choisi !== choisi) {
      s.piocher("toi");
      s.humeur("toi", "defi");
    }
    if (autre?.repondu && vue.phase === "question" && a && !a.vue.joueurs.find((j) => j.id === autre.id)?.repondu) {
      s.piocher("adv");
      s.humeur("adv", "malicieux");
    }
    if (vientDeTomber && q && q.juste !== null) {
      const juste = q.juste;
      const resultat = (j?: JoueurNainVue) => j?.resultats[q.numero - 1];
      s.eclater(juste, () => {
        for (const [qui, j] of [
          ["toi", moi],
          ["adv", autre],
        ] as const) {
          const r = resultat(j);
          if (r?.juste) {
            s.verser(qui, juste, Math.round(r.points / 160));
            s.feter(qui);
            s.humeur(qui, "victoire");
          } else if (r) {
            s.plomber(qui);
            s.humeur(qui, qui === "toi" ? "decu" : "boude", 2.5);
          }
        }
        const [t, d] = [resultat(moi), resultat(autre)];
        s.humeur("nain", t?.juste ? "rire" : d?.juste ? "clin" : "fourire");
        if (t?.juste && (!d?.juste || (t.ms ?? 0) <= (d.ms ?? 0))) s.feter("nain");
      });
    }
    if (vue.phase === "fin" && a?.vue.phase !== "fin") {
      const gagnant = autre ? vainqueur(vue.joueurs) : vue.moi;
      for (const [qui, j] of [
        ["toi", moi],
        ["adv", autre],
      ] as const) {
        if (!j) continue;
        const gagne = gagnant === null || gagnant === j.id;
        s.humeur(qui, gagne ? "victoire" : "triste", 1e6);
        if (gagne) s.feter(qui, 2.6);
      }
      s.feter("nain");
    } else if (a?.vue.phase === "fin" && vue.phase !== "fin") for (const qui of ["toi", "adv"] as const) s.humeur(qui, "neutre");
    const parole = hote.querySelector(".nn-bulle")?.textContent ?? "";
    if (parole && a?.parole !== parole) s.parler(Math.min(1.5, parole.length * 0.045));
    avant.current = { vue, choisi, parole };
  });

  /** La mèche suit l'horloge du serveur. */
  const bruler = useEffectEvent(() => {
    const s = toile.current?.scene;
    const q = vue?.question;
    if (!s || !q || vue.phase !== "question") return;
    const t = Date.now() + decalage.current;
    const reste = q.finLe - t;
    s.bruler(Math.min(1, Math.max(0, reste / (q.finLe - q.debutLe))), t >= q.debutLe);
    if (t >= q.debutLe && reste < FIN_PROCHE_MS && reste > FIN_PROCHE_MS - 500) for (const j of vue.joueurs) if (!j.repondu) s.humeur(j.id === vue.moi ? "toi" : "adv", "inquiet", 3);
  });
  const presents = useEffectEvent(() => vue!.joueurs.map((j) => j.figurine));
  const fond = useEffectEvent(lieu);
  const [neuve, relancer] = useRelance(() => demo?.surPanne());
  const enPanne = useEffectEvent(relancer);
  const enDemo = useEffectEvent(() => demo !== undefined);
  const figee = useEffectEvent(() => demo?.figee);
  const pose = useRef(0);
  /** Le temps passe dans la mine ; dans une démo figée, il s'arrête une fois la réponse posée. */
  const avancer = useEffectEvent((dt: number) => {
    if (demo?.figee && pose.current > POSE_S) return;
    if (avant.current?.vue.phase === "revele") pose.current += dt;
    bruler();
    toile.current?.scene.avancer(dt);
  });

  const pret = vue !== null;
  useEffect(() => {
    const hote = ref.current;
    if (!hote || !pret) return;
    let monte = true;
    const observateur = new MutationObserver(() => montrer());
    // La place de la démo change avec le reste de l'accueil (des amis arrivent en ligne) : la roche se retaille.
    const places = new ResizeObserver(() => montrer());
    const monter = async ({ creerMine }: typeof import("./scene")) => {
      if (!monte) return;
      const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const t = monterToile<SceneMine>(fond()!, {
        jeu: "nain",
        classe: "nn-toile",
        immobile: figee(),
        creer: (c, forcer) => creerMine(c, { forcer, calme }),
        pas: (dt) => avancer(dt),
        surTaille: () => montrer(),
        surPanne: (perdue) => {
          toile.current = null;
          setTroisD(false);
          enPanne(perdue);
        },
      });
      if (!t) return enPanne();
      toile.current = t;
      montrer();
      observateur.observe(hote, { subtree: true, childList: true, attributeFilter: ["data-etat"] });
      const galerie = hote.querySelector(".nn-galerie");
      if (enDemo() && galerie) places.observe(galerie);
      await Promise.race([t.scene.pret(presents()), new Promise((ok) => setTimeout(ok, ATTENTE_MS))]);
      if (monte && toile.current === t) setTroisD(true);
    };
    import("./scene").then(monter).catch(() => monte && enPanne());
    const pointer = (e: PointerEvent) => {
      if (e.pointerType === "mouse") toile.current?.scene.regarder((e.clientX / innerWidth) * 2 - 1);
    };
    hote.addEventListener("pointermove", pointer);
    return () => {
      monte = false;
      observateur.disconnect();
      places.disconnect();
      hote.removeEventListener("pointermove", pointer);
      toile.current?.arreter();
      toile.current = null;
      avant.current = null;
      pose.current = 0;
      setTroisD(false);
    };
  }, [ref, pret, neuve]);

  useLayoutEffect(() => {
    ref.current?.toggleAttribute("data-troisd", troisD);
  }, [ref, troisD]);
  useLayoutEffect(() => montrer(), [vue, troisD]);
  return troisD;
}
