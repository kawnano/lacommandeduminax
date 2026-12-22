import { useEffect, useRef, type PointerEvent as PointeurReact } from "react";

/** En dessous (en pixels), c'est un appui ; au-delà, la carte suit le doigt. */
const SEUIL = 8;

/**
 * Faire glisser une carte posée jusqu'à une autre ligne de l'ardoise, au doigt ou à la souris.
 * Au doigt, seulement là où la feuille de style a coupé le défilement (touch-action: none, l'écran de jeu) :
 * ailleurs, le doigt fait défiler la page, et on déplace en touchant la carte puis la ligne.
 */
export function useGlisser(surDepot?: (id: string, ligne: number, depart: DOMRect) => void) {
  const arreter = useRef<(() => void) | null>(null);
  useEffect(() => () => arreter.current?.(), []);

  return function attraper(e: PointeurReact<HTMLElement>, id: string) {
    const carte = e.currentTarget;
    const ardoise = carte.closest<HTMLElement>(".tl-ardoise");
    if (!surDepot || !ardoise || e.button !== 0 || !e.isPrimary) return;
    if (e.pointerType === "touch" && getComputedStyle(carte).touchAction !== "none") return;
    arreter.current?.();

    const { clientX: x0, clientY: y0, pointerId } = e;
    const depart = carte.getBoundingClientRect();
    const ecoute = new AbortController();
    let copie: HTMLElement | null = null;
    let rang: HTMLElement | null = null;

    const viser = (r: HTMLElement | null) => {
      if (r === rang) return;
      rang?.removeAttribute("data-survol");
      r?.setAttribute("data-survol", "");
      rang = r;
    };
    const finir = () => {
      ecoute.abort();
      viser(null);
      copie?.remove();
      carte.removeAttribute("data-glisse");
      arreter.current = null;
    };
    arreter.current = finir;

    const options = { signal: ecoute.signal };
    addEventListener(
      "pointermove",
      (m) => {
        if (m.pointerId !== pointerId) return;
        const dx = m.clientX - x0;
        const dy = m.clientY - y0;
        if (!copie) {
          if (Math.hypot(dx, dy) < SEUIL) return;
          // Une copie suit le doigt ; la carte reste à sa place, estompée, jusqu'au dépôt.
          copie = carte.cloneNode(true) as HTMLElement;
          copie.removeAttribute("data-carte");
          copie.setAttribute("aria-hidden", "true");
          copie.classList.add("tl-copie");
          Object.assign(copie.style, { left: `${depart.left}px`, top: `${depart.top}px`, width: `${depart.width}px`, height: `${depart.height}px` });
          ardoise.append(copie);
          carte.setAttribute("data-glisse", "");
        }
        copie.style.translate = `${dx}px ${dy}px`;
        const dessous = document.elementFromPoint(m.clientX, m.clientY)?.closest<HTMLElement>(".tl-rang");
        viser(dessous && ardoise.contains(dessous) ? dessous : null);
      },
      options,
    );
    addEventListener(
      "pointerup",
      (u) => {
        if (u.pointerId !== pointerId) return;
        const arrivee = copie?.getBoundingClientRect();
        const ligne = rang ? Number(rang.dataset.n) : null;
        finir();
        if (!arrivee) return;
        // L'appui qui suit un glissement ne compte pas : il poserait la carte en cours sur la ligne. Safari l'envoie parfois
        // bien après le lâcher (plus d'une seconde sur un téléphone occupé à poser la carte) : il est attendu jusqu'au prochain
        // appui, sans limite de temps. Seul un clic du doigt ou de la souris est étouffé : Entrée ou Espace au clavier
        // (detail 0) passent toujours.
        const etouffer = (c: MouseEvent) => {
          if (c.detail === 0) return;
          c.preventDefault();
          c.stopPropagation();
          laisser();
        };
        const laisser = () => {
          removeEventListener("click", etouffer, { capture: true });
          removeEventListener("pointerdown", laisser, { capture: true });
        };
        addEventListener("click", etouffer, { capture: true });
        addEventListener("pointerdown", laisser, { capture: true, once: true });
        if (ligne !== null) surDepot(id, ligne, arrivee);
      },
      options,
    );
    addEventListener("pointercancel", (c) => c.pointerId === pointerId && finir(), options);
  };
}
