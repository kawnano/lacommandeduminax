"use client";

/* eslint-disable @next/next/no-img-element -- petites images fixes servies par notre serveur */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { jouerEffet } from "@/components/son/effets";
import { imageSite } from "@/lib/images";
import { RANGEMENTS, ranger, type IdJeu, type MesJeuxDTO, type Rangement } from "@/lib/jeux-ranges";
import type { PartieEnCours } from "@/lib/presence";
import { mettreEnFavori } from "@/server/jeux-ranges/actions";
import { CarteJeu } from "./CarteJeu";
import { PartiesGrille } from "./PartiesGrille";
import type { CarteJeu as Carte } from "./cartes";
import { garderFavoris, oublierFavoris, useFavorisAppareil } from "./favoris";

const image = (nom: string) => imageSite(`/menu/rangements/${nom}.webp`);
const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * La page Jeux : une ligne d'objets, et une seule grille dont on ne garde que les jeux du rangement touché (le PO, 24/12). Retoucher un
 * rangement remontre tout. Une étoile sur chaque affiche la met en favori : dans le compte, ou sur l'appareil sans compte.
 */
export function Rangements({ cartes, mesJeux, membre }: { cartes: Carte[]; mesJeux: MesJeuxDTO | null; membre?: { parties: PartieEnCours[]; figurine: string } }) {
  const [lus, setLus] = useState<MesJeuxDTO>(mesJeux ?? { favoris: [], recents: [] });
  const surAppareil = useFavorisAppareil();
  const favoris: readonly IdJeu[] = membre ? lus.favoris : surAppareil;
  const [choix, setChoix] = useState<Rangement>("tous");
  // Favoris montre ceux du moment où on l'ouvre : une étoile retirée laisse l'affiche à sa place, rien ne glisse sous le doigt.
  const [favorisMontres, setFavorisMontres] = useState<readonly IdJeu[]>([]);
  const montres = ranger(cartes, choix, favorisMontres, lus.recents);

  const grille = useRef<HTMLUListElement>(null);
  const avant = useRef<Map<string, DOMRect>>(null);
  const places = () => [...(grille.current?.querySelectorAll<HTMLElement>(":scope > [data-place]") ?? [])];

  // Les affiches gardées glissent à leur nouvelle place, les autres apparaissent.
  useLayoutEffect(() => {
    const anciennes = avant.current;
    avant.current = null;
    if (!anciennes || calme()) return;
    const reglage = { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" };
    places().forEach((li, i) => {
      const a = anciennes.get(li.dataset.place!);
      const b = li.getBoundingClientRect();
      if (!a) li.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], { ...reglage, delay: Math.min(i, 8) * 18, fill: "backwards" });
      else if (a.x !== b.x || a.y !== b.y) li.animate([{ translate: `${a.x - b.x}px ${a.y - b.y}px` }, { translate: "0 0" }], reglage);
    });
  }, [choix]);

  // De retour d'un jeu, la page est celle qu'on a quittée : on relit ce qui a été joué depuis.
  const arrivee = useRef(true);
  useEffect(() => {
    if (arrivee.current) {
      arrivee.current = false;
      return;
    }
    let vivant = true;
    fetch("/api/jeux-ranges", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<MesJeuxDTO | null>) : null))
      .then((d) => vivant && d && setLus(d))
      .catch(() => {
        /* réseau coupé : on garde ce qu'on a */
      });
    return () => {
      vivant = false;
    };
  }, []);

  // Des étoiles mises avant de se connecter entrent dans le compte.
  const aReprendre = membre && surAppareil.length ? surAppareil.join() : "";
  useEffect(() => {
    if (!aReprendre) return;
    const jeux = aReprendre.split(",") as IdJeu[];
    void mettreEnFavori(jeux, true)
      .then((r) => {
        if (!r.ok) return;
        oublierFavoris();
        setLus((l) => ({ ...l, favoris: [...new Set([...l.favoris, ...jeux])] }));
      })
      .catch(() => {
        /* on réessaiera à la prochaine visite */
      });
  }, [aReprendre]);

  function choisir(id: Rangement, bouton: HTMLElement) {
    const suite = id === choix ? "tous" : id;
    avant.current = new Map(places().map((li) => [li.dataset.place!, li.getBoundingClientRect()]));
    // Très grands écrans, où la page est centrée : la hauteur de la grille entière est gardée (grands-ecrans.css).
    if (choix === "tous") grille.current!.style.setProperty("--haut-grille", `${grille.current!.offsetHeight}px`);
    if (suite === "tous") grille.current!.style.removeProperty("--haut-grille");
    if (suite === "favoris") setFavorisMontres(favoris);
    setChoix(suite);
    // Au téléphone, la ligne défile : le rangement choisi vient au milieu.
    const ligne = bouton.parentElement!;
    const cible = (suite === "tous" ? ligne.firstElementChild : bouton) as HTMLElement;
    ligne.scrollTo({ left: cible.offsetLeft - ligne.offsetLeft - (ligne.clientWidth - cible.offsetWidth) / 2, behavior: calme() ? "auto" : "smooth" });
  }

  function etoiler(jeu: IdJeu) {
    const favori = !favoris.includes(jeu);
    const poser = (oui: boolean) => (l: readonly IdJeu[]) => (oui ? [...l.filter((x) => x !== jeu), jeu] : l.filter((x) => x !== jeu));
    if (favori) jouerEffet("valider");
    if (!membre) return garderFavoris(poser(favori)(favoris));
    const changer = (oui: boolean) => setLus((l) => ({ ...l, favoris: poser(oui)(l.favoris) }));
    changer(favori);
    // Pas gardée (réseau coupé) : l'étoile revient comme avant.
    mettreEnFavori([jeu], favori).then(
      (r) => !r.ok && changer(!favori),
      () => changer(!favori),
    );
  }

  return (
    <>
      <div className="rangements" role="group" aria-label="Ranger les jeux">
        {RANGEMENTS.map((r) => (
          <button key={r.id} type="button" className="rangement" aria-pressed={r.id === choix} onClick={(e) => choisir(r.id, e.currentTarget)}>
            <img className="jouet" src={image(r.id)} alt="" width={160} height={160} decoding="async" draggable={false} />
            <span>{r.nom}</span>
          </button>
        ))}
      </div>
      <ul className="grille-jeux" ref={grille} style={{ "--colonnes": Math.min(7, Math.ceil(cartes.length / 2)) } as CSSProperties}>
        {membre && <PartiesGrille parties={membre.parties} moi={membre.figurine} jeux={montres.map((c) => c.id)} />}
        {montres.map((c, i) => {
          const favori = favoris.includes(c.id);
          return (
            <li key={c.id} data-place={c.id} className="place-jeu">
              <CarteJeu carte={c} taille="grande" tot={i < 4} vedette={i === 0} membre={!!membre} quand={choix === "recents" ? lus.recents.find((r) => r.jeu === c.id)?.quand : undefined} />
              <button type="button" className="cj-etoile" aria-pressed={favori} aria-label={`${c.nom} en favori`} onClick={() => etoiler(c.id)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3.200l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 17l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8Z" />
                </svg>
                <img src={image("favoris")} alt="" width={160} height={160} decoding="async" draggable={false} />
              </button>
            </li>
          );
        })}
        {!montres.length && (
          <li className="place-vide">
            <img className="jouet" src={image(choix)} alt="" width={160} height={160} draggable={false} />
            {choix === "favoris" ? "Touche l'étoile d'un jeu" : "Rien de joué encore"}
          </li>
        )}
      </ul>
    </>
  );
}
