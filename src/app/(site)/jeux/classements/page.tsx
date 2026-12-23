/* eslint-disable @next/next/no-img-element -- têtes de la bande, petites images fixes */
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { enEuros } from "@/lib/course-du-rat";
import { enMetres } from "@/lib/neuf-vies/classement";
import { court } from "@/lib/tour-gobelin/regles";
import { teteFigurine } from "@/lib/tierlist";
import { Chargement } from "@/components/ui/Chargement";
import { Icone } from "@/components/ui/Icone";
import { classementCourse } from "@/server/course-du-rat/lecture";
import { classementLucarne } from "@/server/lucarne/lecture";
import { classementNeufVies } from "@/server/neuf-vies/lecture";
import { classementPlus } from "@/server/plus-ou-moins/lecture";
import { classementTour } from "@/server/tour-gobelin/lecture";

export const metadata: Metadata = { title: "Classements" };

/** Combien de lignes on montre par jeu ; ma ligne s'ajoute si je suis plus loin. */
const HAUT = 10;

type Ligne = { rang: number; nom: string; figurine: string | null; score: string; toi: boolean };

/**
 * Les classements des jeux qui en ont (le PO, 19/12 : la liste des jeux reste la liste des jeux, les classements à portée de main,
 * depuis la barre du haut de Jeux) : La course du rat (meilleur magot), La lucarne (meilleur tournoi), Plus ou moins (barre la plus lourde) Les neuf vies (plus haute montée) et La tour du Roi gobelin (le plus de couronnes). Sans compte aussi.
 */
export default function PageClassements() {
  return (
    <div className="classements">
      <div className="classements-tete">
        <Link href="/jeux" className="rond" aria-label="Retour aux jeux">
          <Icone nom="gauche" />
        </Link>
        <h1 className="titre-page">Classements</h1>
      </div>
      <Suspense fallback={<Chargement lignes={3} />}>
        <Tableaux />
      </Suspense>
    </div>
  );
}

async function Tableaux() {
  const [course, lucarne, plus, neuf, tour] = await Promise.all([classementCourse(), classementLucarne(), classementPlus(), classementNeufVies(), classementTour()]);
  const lignesCourse = course.ok
    ? { lignes: course.donnees.lignes.map((l) => ({ ...l, score: enEuros(l.magot) })), moi: course.donnees.moi && { ...course.donnees.moi, score: enEuros(course.donnees.moi.magot) } }
    : null;
  const pts = (n: number) => (n === 1 ? "1 point" : `${n.toLocaleString("fr-FR")} points`);
  const lignesLucarne = lucarne.ok
    ? { lignes: lucarne.donnees.lignes.map((l) => ({ ...l, score: pts(l.points) })), moi: lucarne.donnees.moi && { ...lucarne.donnees.moi, score: pts(lucarne.donnees.moi.points) } }
    : null;
  const kg = (n: number) => `${n.toLocaleString("fr-FR")} kg`;
  const lignesPlus = plus.ok
    ? { lignes: plus.donnees.lignes.map((l) => ({ ...l, score: kg(l.kilos) })), moi: plus.donnees.moi && { ...plus.donnees.moi, score: kg(plus.donnees.moi.kilos) } }
    : null;
  const lignesNeuf = neuf.ok
    ? { lignes: neuf.donnees.lignes.map((l) => ({ ...l, score: enMetres(l.hauteur) })), moi: neuf.donnees.moi && { ...neuf.donnees.moi, score: enMetres(neuf.donnees.moi.hauteur) } }
    : null;
  // Les couronnes d'abord ; sans couronne, l'or gagné depuis le début.
  const couronnes = (c: number, vie: number) => (c ? (c === 1 ? "1 couronne" : `${c.toLocaleString("fr-FR")} couronnes`) : `${court(vie)} or`);
  const lignesTour = tour.ok
    ? { lignes: tour.donnees.lignes.map((l) => ({ ...l, score: couronnes(l.couronnes, l.vie) })), moi: tour.donnees.moi && { ...tour.donnees.moi, score: couronnes(tour.donnees.moi.couronnes, tour.donnees.moi.vie) } }
    : null;
  return (
    <div className="classements-grille">
      <Tableau titre="La course du rat" sous="Meilleur magot" jeu="course" href="/jeux/course-du-rat" donnees={lignesCourse} />
      <Tableau titre="La lucarne" sous="Meilleur tournoi" jeu="lucarne" href="/jeux/lucarne" donnees={lignesLucarne} />
      <Tableau titre="Plus ou moins" sous="Barre la plus lourde" jeu="plus" href="/jeux/plus-ou-moins" donnees={lignesPlus} />
      <Tableau titre="Les neuf vies" sous="Plus haute montée" jeu="neuf" href="/jeux/neuf-vies" donnees={lignesNeuf} />
      <Tableau titre="La tour du Roi gobelin" sous="Le plus de couronnes" jeu="tour" href="/jeux/tour-gobelin" donnees={lignesTour} />
    </div>
  );
}

function Tableau({ titre, sous, jeu, href, donnees }: { titre: string; sous: string; jeu: string; href: string; donnees: { lignes: Ligne[]; moi: Ligne | null } | null }) {
  const haut = donnees?.lignes.slice(0, HAUT) ?? [];
  const moiEnPlus = donnees?.moi && !haut.some((l) => l.toi) ? donnees.moi : null;
  return (
    <section className="classement" data-jeu={jeu} aria-labelledby={`classement-${jeu}`}>
      <div className="classement-tete">
        <div>
          <h2 id={`classement-${jeu}`}>{titre}</h2>
          <p>{sous}</p>
        </div>
        <Link href={href} prefetch={false} className="bouton second petit">
          Jouer
        </Link>
      </div>
      {!donnees ? (
        <p className="classement-vide">Classement indisponible pour l&apos;instant.</p>
      ) : haut.length === 0 ? (
        <p className="classement-vide">Personne encore. À toi.</p>
      ) : (
        <ol className="classement-lignes">
          {haut.map((l) => (
            <LigneClassement key={`${l.rang}-${l.nom}`} l={l} />
          ))}
          {moiEnPlus && <LigneClassement l={moiEnPlus} />}
        </ol>
      )}
    </section>
  );
}

function LigneClassement({ l }: { l: Ligne }) {
  return (
    <li data-toi={l.toi || undefined} data-podium={l.rang <= 3 ? l.rang : undefined}>
      <span className="classement-rang">{l.rang}</span>
      {l.figurine ? <img src={teteFigurine(l.figurine)} alt="" width={96} height={96} loading="lazy" /> : <i className="classement-initiale">{l.nom.slice(0, 1).toUpperCase()}</i>}
      <span className="classement-nom">{l.toi ? `${l.nom} (toi)` : l.nom}</span>
      <b className="classement-score">{l.score}</b>
    </li>
  );
}
