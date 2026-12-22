"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres, petites images fixes */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { jouerEffet } from "@/components/son/effets";
import { usePresence } from "@/components/site/presence";
import { portraitFigurine } from "@/lib/figurines";
import type { JeuSalon, PartieEnCours } from "@/lib/presence";
import type { IdJeu } from "./cartes";
import { IconeJoueurs } from "./IconeJoueurs";
import { Scene } from "./Scene";
import { nomsPartie, occupants, type Fiche } from "./parties";

const NOMS: Record<JeuSalon, string> = { balance: "La balance", file: "La file", etage: "Dernier étage", nain: "Le nain et les 5 questions", lucarne: "La lucarne", poids: "Le poids lourd", bal: "Le bal masqué" };
/** Le temps que ta tête tombe à sa place, avant d'ouvrir le salon. */
const CHUTE_MS = 1000;
/** Au plus tant de têtes dans le décor, plus la place vide ; au-delà, la dernière devient « +3 ». */
const MAX_TETES = 5;

/** Une place dans le décor : le centre (en % de la largeur, puis en cqi depuis le haut) et la largeur de la tête (en cqi). */
type Place = [x: number, y: number, l: number];

/** Les places de Dernier étage, du fond de la cabine au premier rang ; la dernière est la libre. */
const CABINE: Record<number, Place[]> = {
  2: [[34, 58, 34], [67, 59, 32]],
  3: [[50, 41, 28], [33, 66, 30], [67, 67, 28]],
  4: [[35, 42, 27], [65, 41, 27], [35, 67, 29], [66, 68, 27]],
  5: [[35, 42, 26], [65, 41, 26], [27, 67, 25], [51, 68, 25], [75, 68, 24]],
  6: [[27, 43, 24], [50, 40, 24], [73, 43, 24], [27, 67, 25], [51, 68, 25], [75, 68, 24]],
};

/** Les places sur le ring du Poids lourd et dans la salle du Bal masqué, du fond au bord ; la dernière est la libre. */
const RING: Record<number, Place[]> = {
  2: [[31, 53, 36], [70, 56, 36]],
  3: [[50, 43, 29], [25, 58, 31], [75, 59, 31]],
  4: [[34, 43, 27], [67, 43, 27], [25, 62, 28], [75, 63, 28]],
  5: [[34, 42, 25], [66, 42, 25], [20, 61, 26], [50, 63, 26], [80, 62, 26]],
  6: [[26, 43, 23], [50, 40, 23], [74, 43, 23], [20, 62, 24], [50, 63, 24], [80, 62, 24]],
};

/** Les places dans le train de La file, du premier wagon au dernier ; la dernière est la libre. */
const TRAIN: Record<number, Place[]> = {
  2: [[37, 60, 32], [66, 46, 29]],
  3: [[36, 61, 30], [64, 48, 26], [72, 28, 22]],
  4: [[36, 62, 29], [64, 49, 25], [72, 31, 21], [49, 25, 19]],
  5: [[28, 63, 25], [48, 58, 24], [67, 46, 22], [73, 28, 20], [50, 26, 18]],
  6: [[27, 63, 25], [47, 58, 24], [60, 47, 20], [77, 41, 20], [70, 26, 18], [49, 26, 18]],
};

/** Où s'assoient les têtes d'une partie ; `n` : les têtes, plus la place vide (la dernière). */
function places(jeu: JeuSalon, n: number): Place[] {
  switch (jeu) {
    case "etage":
      return CABINE[n];
    case "balance":
      // Assis sur le cadran, de gauche à droite ; la place vide au bout.
      return Array.from({ length: n }, (_, i) => {
        const angle = ((166 - (152 * i) / (n - 1)) * Math.PI) / 180;
        return [50 + 37 * Math.cos(angle), 71 - 38 * Math.sin(angle), n > 5 ? 21 : 23];
      });
    case "file":
      return TRAIN[n];
    case "nain":
      return [[23, 55, 34], [78, 56, 33]];
    case "lucarne":
      return [[24, 64, 42], [77, 66, 42]];
    case "poids":
    case "bal":
      return RING[n];
  }
}

function Decor({ partie, moi, taille }: { partie: PartieEnCours; moi: string; taille: "petite" | "grande" }) {
  const { jeu, joueurs } = partie;
  const enPlus = joueurs.length > MAX_TETES ? joueurs.length - MAX_TETES + 1 : 0;
  const tetes = enPlus ? joueurs.slice(0, MAX_TETES - 1) : joueurs.slice(0, partie.places === 2 ? 1 : MAX_TETES);
  const n = tetes.length + (enPlus ? 1 : 0) + 1;
  const ou = places(jeu, n);
  const style = ([x, y, l]: Place, i: number): CSSProperties => ({ left: `${x.toFixed(1)}%`, top: `${y.toFixed(1)}cqi`, width: `${l.toFixed(1)}cqi`, zIndex: 1 + i });
  const libre = ou[n - 1];
  return (
    <>
      <Scene jeu={jeu} taille={taille} vide />
      {tetes.map((j, i) => (
        <img key={i} className="cp-tete" src={portraitFigurine(j.figurine, 128)} alt="" width={128} height={128} style={style(ou[i], i)} draggable={false} />
      ))}
      {enPlus > 0 && (
        <span className="cp-plus" style={style(ou[n - 2], n - 2)}>
          +{enPlus}
        </span>
      )}
      <span className="cp-libre" style={style([libre[0], libre[1], libre[2] * 0.82], n)}>
        +
      </span>
      <img className="cp-tete cp-moi" src={portraitFigurine(moi, 128)} alt="" width={128} height={128} style={style(libre, n + 1)} draggable={false} />
    </>
  );
}

/**
 * L'affiche d'une partie qu'on peut rejoindre : le décor du jeu, ceux qui y sont, et une place vide. On touche : ta tête y tombe, puis le
 * salon s'ouvre. Si la partie se remplit ou se ferme pendant qu'on la regarde, elle le dit et ne se touche plus.
 */
export function CartePartie({ partie, moi, taille }: { partie: Fiche; moi: string; taille: "petite" | "grande" }) {
  const router = useRouter();
  const [rejoint, setRejoint] = useState(false);
  const chute = useRef<ReturnType<typeof setTimeout>>(undefined);
  // La page quittée est gardée par Next : au retour, la place est de nouveau vide.
  useEffect(
    () => () => {
      clearTimeout(chute.current);
      setRejoint(false);
    },
    [],
  );
  const nom = NOMS[partie.jeu];
  const noms = nomsPartie(partie);
  const n = partie.joueurs.length;
  const adresse = `/jouer/${partie.code}`;
  const commun = { className: "carte-jeu carte-partie", "data-jeu": partie.jeu, "data-partie": partie.code, "data-taille": taille };
  const contenu = (
    <>
      <span className="cj-decor" aria-hidden="true">
        <Decor partie={partie} moi={moi} taille={taille} />
      </span>
      <span className="cj-haut" aria-hidden="true">
        <span className="cj-joueurs">
          <IconeJoueurs seul={false} />
          {rejoint ? n + 1 : n}/{partie.places}
        </span>
        <span className="cj-direct">{partie.ou}</span>
      </span>
      <span className="cj-bas">
        <b className="carte-jeu-nom">{nom}</b>
        <span className="cp-noms">{noms}</span>
        <span className="cp-entrer">{partie.fin ?? (rejoint ? "Tu y es" : "Rejoindre")}</span>
      </span>
    </>
  );
  if (partie.fin)
    return (
      <div {...commun} data-fin="">
        {contenu}
      </div>
    );
  return (
    <Link
      {...commun}
      href={adresse}
      prefetch={false}
      data-rejoint={rejoint || undefined}
      aria-label={`Rejoindre ${nom}, ${partie.ou}, ${n} sur ${partie.places}, ${partie.places === 2 ? noms.replace("Contre", "contre") : `avec ${noms}`}`}
      onClick={(e) => {
        // Un nouvel onglet, ou sans mouvement : le lien fait son travail.
        if (e.metaKey || e.ctrlKey || e.shiftKey || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        e.preventDefault();
        if (rejoint) return;
        setRejoint(true);
        jouerEffet("valider");
        router.prefetch(adresse);
        chute.current = setTimeout(() => router.push(adresse), CHUTE_MS);
      }}
    >
      {contenu}
    </Link>
  );
}

/** Sur l'affiche normale d'un jeu : les têtes de ceux qu'on ne peut pas rejoindre (« En duel », « Complet », « Y joue »), à la place de l'accroche. */
export function Occupants({ jeu, children }: { jeu: IdJeu; children: React.ReactNode }) {
  const presence = usePresence();
  const o = presence && occupants(jeu, presence);
  if (!o) return children;
  return (
    <span className="cp-la">
      <span aria-hidden="true">
        {o.figurines.map((f, i) => (
          <img key={i} src={portraitFigurine(f, 128)} alt="" width={128} height={128} draggable={false} />
        ))}
      </span>
      <span className="cache">{o.noms.join(", ")} : </span>
      {o.mot}
    </span>
  );
}
