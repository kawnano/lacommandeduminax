"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { CarteDTO, ClassementDTO, Places, ReactionTierlist } from "@/lib/tierlist";
import { monterToile, type Toile } from "@/components/jeux/plein-jour/toile";
import { useRelance } from "@/components/jeux/plein-jour/useRelance";
import { jouerEffet } from "@/components/son/effets";
import { sonnerLigne } from "../sons";
import type { Parole } from "../Presentateur";
import type { Cadre } from "./decor";
import type { Etat, PlaceCarte, SalleTierlist } from "./scene";

/** Ce que l'écran montre en ce moment. */
export type Vue = {
  etape: "voir" | "depart" | "classer" | "fini" | "bande";
  lignes: string[];
  cartes: CarteDTO[];
  /** Les places affichées : les miennes, celles d'un ami ou la moyenne. */
  places: Places;
  enMain: string | null;
  pastilles?: Places;
  amis: ClassementDTO[];
  vue: string;
  finies: number;
  /** La réaction qu'un ami vient de recevoir : sa tête sur le cadre la prend bien, ou mal. */
  reaction: { n: number; figurine: string | null; valeur: ReactionTierlist } | null;
  parole: Parole | null;
};

/** Au-delà, on montre l'ardoise en volume sans attendre les têtes qui manquent. */
const ATTENTE_MS = 6000;

/**
 * L'ardoise en volume derrière l'écran de la Tierlist : la scène lit la place de chaque élément de la page et dessine le sien au même
 * endroit. La page reste la même, avec ses vrais boutons ; elle s'efface (`data-troisd`) quand la scène est prête, et revient si
 * l'appareil n'a pas de carte graphique ou peine trop. Rend vrai quand la scène se voit.
 */
export function useSalle(ref: RefObject<HTMLElement | null>, vue: Vue): boolean {
  const [troisD, setTroisD] = useState(false);
  const toile = useRef<Toile<SalleTierlist> | null>(null);
  const avant = useRef<Vue | null>(null);

  const montrer = useEffectEvent((arc: string | null) => {
    const hote = ref.current;
    if (hote && toile.current) toile.current.scene.suivre(mesurer(hote, vue), arc);
  });
  const charger = useEffectEvent(() => toile.current!.scene.charger([...vue.cartes.map((c) => c.figurine), ...vue.amis.map((a) => a.personne.figurine)]));

  // La carte graphique reprise par le téléphone : la salle se remonte ; sinon la page à plat, déjà là, continue.
  const [neuve, relancer] = useRelance(() => {});
  const enPanne = useEffectEvent(relancer);

  useEffect(() => {
    const hote = ref.current;
    if (!hote) return;
    let monte = true;
    let copie: { id: string; x: number; y: number; r: number } | null = null;
    const theme = new MutationObserver(() => montrer(null));
    void import("./scene").then(async ({ creerSalle }) => {
      if (!monte) return;
      const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const t = monterToile<SalleTierlist>(hote, {
        jeu: "tierlist",
        classe: "tl-toile",
        creer: (c, forcer) => creerSalle(c, { forcer, calme, sons: { pose: () => jouerEffet("pose"), ligne: sonnerLigne } }),
        pas(dt) {
          // Une carte suit le doigt : sa copie dans la page dit où.
          const e = hote.querySelector<HTMLElement>(".tl-copie");
          if (e) {
            const q = e.getBoundingClientRect();
            copie = { id: e.dataset.copie!, x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 };
            t?.scene.tenir(copie);
            t?.scene.survoler(Number(hote.querySelector<HTMLElement>(".tl-rang[data-survol]")?.dataset.n ?? -1));
          } else if (copie) {
            copie = null;
            t?.scene.survoler(-1);
            montrer(null);
          }
          t?.scene.avancer(Math.min(dt, 0.1));
        },
        surTaille: () => montrer(null),
        surPanne: (perdue) => {
          toile.current = null;
          setTroisD(false);
          enPanne(perdue);
        },
      });
      if (!t) return;
      toile.current = t;
      montrer(null);
      theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
      await Promise.race([charger(), new Promise((ok) => setTimeout(ok, ATTENTE_MS))]);
      if (monte && toile.current === t) setTroisD(true);
    });
    const pointer = (e: PointerEvent) => {
      const t = toile.current;
      if (!t || e.pointerType !== "mouse") return;
      t.scene.regarder((e.clientX / innerWidth) * 2 - 1);
      const rang = (e.target as Element).closest?.<HTMLElement>(".tl-rang.actif");
      if (!hote.querySelector(".tl-copie")) t.scene.survoler(rang ? Number(rang.dataset.n) : -1);
    };
    const defiler = () => montrer(null);
    hote.addEventListener("pointermove", pointer);
    hote.addEventListener("scroll", defiler, { capture: true, passive: true });
    return () => {
      monte = false;
      theme.disconnect();
      hote.removeEventListener("pointermove", pointer);
      hote.removeEventListener("scroll", defiler, { capture: true });
      toile.current?.arreter();
      toile.current = null;
    };
  }, [ref, neuve]);

  useLayoutEffect(() => {
    ref.current?.toggleAttribute("data-troisd", troisD);
  }, [ref, troisD]);

  // À chaque changement de l'écran : ce qui a bougé part en vol, réagit, s'efface.
  useLayoutEffect(() => {
    const a = avant.current;
    avant.current = vue;
    const s = toile.current?.scene;
    if (!s) return;
    if (a && a.cartes !== vue.cartes) void s.charger(vue.cartes.map((c) => c.figurine));
    let arc: string | null = null;
    const monJeu = (e: Vue["etape"]) => e === "classer" || e === "fini";
    if (a && monJeu(a.etape) && monJeu(vue.etape)) {
      const bougees = vue.cartes.filter((c) => a.places[c.id] !== vue.places[c.id]);
      if (bougees.length === 1) {
        const { id } = bougees[0];
        const rang = vue.places[id];
        arc = id;
        if (rang !== undefined) s.reagir(id, rang, vue.lignes.length);
        else s.effacer(id);
      } else if (!bougees.length && a.enMain !== vue.enMain) arc = [a.enMain, vue.enMain].find((id) => id && vue.places[id] !== undefined) ?? null;
    }
    montrer(arc);
    if (a && a.finies !== vue.finies) s.feter();
    if (a && a.vue !== vue.vue) s.humeur(vue.amis.find((x) => x.personne.id === vue.vue)?.personne.figurine ?? null, "clin", 2.2);
    if (vue.reaction && a?.reaction?.n !== vue.reaction.n) s.humeur(vue.reaction.figurine, vue.reaction.valeur === "aime" ? "content" : "colere", 2.8);
    if (vue.parole && a?.parole !== vue.parole) s.parler(Math.min(1.4, vue.parole.texte.length * 0.05));
  }); // à chaque affichage, exprès : tout affichage peut déplacer un élément

  return troisD;
}

/** Lire la place de chaque chose sur la page, en pixels depuis le coin de l'écran de jeu. */
function mesurer(hote: HTMLElement, vue: Vue): Etat {
  const o = hote.getBoundingClientRect();
  const cadre = (e: Element): Cadre => {
    const r = e.getBoundingClientRect();
    return { left: r.left - o.left, top: r.top - o.top, width: r.width, height: r.height };
  };
  const ardoise = hote.querySelector(".tl-ardoise")!;
  const style = getComputedStyle(hote);
  const places = new Map<string, PlaceCarte>();
  const poser = (nom: "attend" | "carte" | "main", mode: PlaceCarte["mode"]) => {
    for (const e of hote.querySelectorAll<HTMLElement>(`[data-${nom}]`)) {
      const c = cadre(e);
      const id = e.dataset[nom]!;
      if (!c.width) continue;
      const place: PlaceCarte = { x: c.left + c.width / 2, y: c.top + c.height / 2, r: Math.min(c.width, c.height) / 2, mode };
      if (mode === "rang") {
        place.rang = vue.places[id];
        const n = vue.pastilles?.[id];
        if (n !== undefined) Object.assign(place, { coin: vue.lignes[n].slice(0, 1), teinteCoin: n });
      }
      places.set(id, place);
    }
  };
  poser("attend", "attend");
  poser("carte", "rang");
  poser("main", "main");
  const strip = hote.querySelector(".tl-personnes");
  const bande = strip && cadre(strip);
  const spectateurs = [...hote.querySelectorAll<HTMLElement>("[data-personne]")].flatMap((e) => {
    const c = cadre(e.firstElementChild!);
    const x = c.left + c.width / 2;
    if (!bande || x < bande.left || x > bande.left + bande.width) return [];
    const id = e.dataset.personne!;
    return [{ id, figurine: vue.amis.find((a) => a.personne.id === id)?.personne.figurine ?? null, x, y: c.top + c.height / 2, r: c.width / 2, choisi: vue.vue === id }];
  });
  const prof = hote.querySelector(".tl-presentateur");
  const p = prof && cadre(prof);
  const enSalle = style.getPropertyValue("--salle").trim() === "1";
  const pupitre = hote.querySelector(".tl-pupitre");
  const sol = o.height - parseFloat(style.paddingBottom) * 0.62;
  return {
    plan: {
      l: o.width,
      h: o.height,
      ardoise: cadre(ardoise),
      bord: parseFloat(getComputedStyle(ardoise).getPropertyValue("--cadre")),
      rangs: [...ardoise.querySelectorAll(".tl-rang")].map(cadre),
      plaques: [...ardoise.querySelectorAll(".tl-lettre")].map((e) => ({ cadre: cadre(e), texte: e.textContent ?? "" })),
      salle: enSalle && pupitre ? { sol, pupitre: cadre(pupitre), libre: vue.etape !== "classer" } : null,
      sombre: document.documentElement.dataset.theme === "sombre",
    },
    cartes: vue.cartes,
    places,
    spectateurs,
    maitre: p ? { x: p.left + p.width / 2, pied: p.top + p.height, h: p.height } : null,
    rangs: vue.etape !== "depart",
  };
}
