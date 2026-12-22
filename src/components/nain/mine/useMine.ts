"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { monterToile, type Toile } from "@/components/jeux/plein-jour/toile";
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
const cadre = (e: Element): Cadre => {
  const { left, top, width, height } = e.getBoundingClientRect();
  return { left, top, width, height };
};
const milieu = (hote: HTMLElement, qui: Qui) => {
  const r = hote.querySelector(`[data-qui=${qui}]`)?.getBoundingClientRect();
  return r ? r.left + r.width / 2 : hote.clientWidth * (qui === "toi" ? 0.2 : 0.8);
};
const reponses = (hote: HTMLElement) => [...hote.querySelectorAll<HTMLElement>(".nn-reponse")];

function mesurer(hote: HTMLElement, galerie: Element): Plan {
  const meche = hote.querySelector(".nn-meche");
  return { galerie: cadre(galerie), places: { toi: milieu(hote, "toi"), adv: milieu(hote, "adv") }, meche: meche && cadre(meche), dalles: reponses(hote).map(cadre) };
}

/**
 * La mine derrière le duel : la scène lit la place de la galerie, de la mèche et des réponses sur la page, et creuse la roche autour. La
 * page garde ses vrais boutons ; elle retire son dessin à plat (`data-troisd`) quand la scène est prête, et le remet si l'appareil n'a
 * pas de carte graphique ou peine trop. `parole` : ce que dit le Nain.
 */
export function useMine(ref: RefObject<HTMLElement | null>, vue: VueNain | null, decalage: Decalage) {
  const [troisD, setTroisD] = useState(false);
  const toile = useRef<Toile<SceneMine> | null>(null);
  const avant = useRef<{ vue: VueNain; choisi: number; parole: string } | null>(null);

  /** La scène rattrape l'écran : où l'on est, ce qui vient de se passer. */
  const montrer = useEffectEvent(() => {
    const hote = ref.current;
    const s = toile.current?.scene;
    const galerie = hote?.querySelector(".nn-galerie");
    if (!hote || !s || !vue || !galerie) return;
    const moi = vue.joueurs.find((j) => j.id === vue.moi);
    const autre = vue.joueurs.find((j) => j.id !== vue.moi);
    const plan = mesurer(hote, galerie);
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
        s.humeur("nain", t?.juste ? "rire" : d?.juste ? "malicieux" : "fourire");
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

  const pret = vue !== null;
  useEffect(() => {
    const hote = ref.current;
    if (!hote || !pret) return;
    let monte = true;
    const observateur = new MutationObserver(() => montrer());
    void import("./scene").then(async ({ creerMine }) => {
      if (!monte) return;
      const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const t = monterToile<SceneMine>(hote, {
        jeu: "nain",
        classe: "nn-toile",
        creer: (c, forcer) => creerMine(c, { forcer, calme }),
        pas(dt) {
          bruler();
          toile.current?.scene.avancer(Math.min(dt, 0.1));
        },
        surTaille: () => montrer(),
        surPanne: () => {
          toile.current = null;
          setTroisD(false);
        },
      });
      if (!t) return;
      toile.current = t;
      montrer();
      observateur.observe(hote, { subtree: true, childList: true, attributeFilter: ["data-etat"] });
      await Promise.race([t.scene.pret(presents()), new Promise((ok) => setTimeout(ok, ATTENTE_MS))]);
      if (monte && toile.current === t) setTroisD(true);
    });
    const pointer = (e: PointerEvent) => {
      if (e.pointerType === "mouse") toile.current?.scene.regarder((e.clientX / innerWidth) * 2 - 1);
    };
    hote.addEventListener("pointermove", pointer);
    return () => {
      monte = false;
      observateur.disconnect();
      hote.removeEventListener("pointermove", pointer);
      toile.current?.arreter();
      toile.current = null;
      avant.current = null;
      setTroisD(false);
    };
  }, [ref, pret]);

  useLayoutEffect(() => {
    ref.current?.toggleAttribute("data-troisd", troisD);
  }, [ref, troisD]);
  useLayoutEffect(() => montrer(), [vue, troisD]);
}
