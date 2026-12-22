"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres, petites images fixes */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { jouerEffet } from "@/components/son/effets";
import { usePresence } from "@/components/site/presence";
import { imageBande, portraitFigurine } from "@/lib/figurines";
import type { JeuSalon, PartieEnCours } from "@/lib/presence";
import type { IdJeu } from "./cartes";
import { IconeJoueurs } from "./IconeJoueurs";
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
      return Array.from({ length: n }, (_, i) => (n < 4 ? [50 + (i - (n - 1) / 2) * 30, 53, 27] : [14 + (72 * i) / (n - 1), 53, Math.min(26, 104 / n)]));
    case "nain":
      return [[23, 61, 36], [78, 62, 35]];
    case "lucarne":
      return [[24, 64, 42], [77, 66, 42]];
    case "poids":
    case "bal":
      return RING[n];
  }
}

const TICKETS = ["07", "12", "03", "15", "09"];

function Decor({ partie, moi }: { partie: PartieEnCours; moi: string }) {
  const { jeu, joueurs } = partie;
  const enPlus = joueurs.length > MAX_TETES ? joueurs.length - MAX_TETES + 1 : 0;
  const tetes = enPlus ? joueurs.slice(0, MAX_TETES - 1) : joueurs.slice(0, partie.places === 2 ? 1 : MAX_TETES);
  const n = tetes.length + (enPlus ? 1 : 0) + 1;
  const ou = places(jeu, n);
  const style = ([x, y, l]: Place, i: number): CSSProperties => ({ left: `${x.toFixed(1)}%`, top: `${y.toFixed(1)}cqi`, width: `${l.toFixed(1)}cqi`, zIndex: 1 + i });
  const libre = ou[n - 1];
  return (
    <>
      {jeu === "etage" && <span className="cp-cabine" />}
      {jeu === "balance" && (
        <>
          <span className="cj-comptoir" />
          <svg className="cj-cadran" viewBox="0 0 120 80">
            <path className="cj-cadran-pied" d="M44 66h32l10 12H34z" />
            <path className="cj-cadran-face" d="M6 66a54 54 0 0 1 108 0z" />
            <path className="cj-cadran-traits" d="M18 52l6 3M30 30l5 5M60 18v7M90 30l-5 5M102 52l-6 3" />
          </svg>
          <svg className="cj-cadran cj-aiguille-balance" viewBox="0 0 120 80">
            <path className="cj-cadran-aiguille" d="M60 64 L60 26" />
            <circle className="cj-cadran-pivot" cx="60" cy="64" r="6" />
          </svg>
        </>
      )}
      {jeu === "file" && (
        <>
          <span className="cp-guichet">{partie.ou}</span>
          {ou.map(([x], i) => (
            <span key={i} className="cp-ticket" data-libre={i === n - 1 || undefined} style={{ left: `${x}%`, width: `${Math.min(20, 80 / n)}cqi` }}>
              {i < n - 1 && n < 6 && TICKETS[i]}
            </span>
          ))}
        </>
      )}
      {jeu === "nain" && (
        <>
          <span className="cj-lampes">
            {TICKETS.map((t) => (
              <i key={t} />
            ))}
          </span>
          <img className="cj-nain" src={imageBande("/bande/entiere/nain.webp")} alt="" width={480} height={640} draggable={false} />
        </>
      )}
      {jeu === "lucarne" && (
        <>
          <span className="cj-but" />
          <svg className="cj-ballon" viewBox="0 0 64 64">
            <circle className="cj-ballon-cuir" cx="32" cy="32" r="28" />
            <path className="cj-ballon-pan" d="M32 21l10.5 7.6-4 12.4h-13l-4-12.4z" />
            <path className="cj-ballon-pan" d="M32 4.5V12M8 23l6 4.5M56 23l-6 4.5M17 54l4-7M47 54l-4-7" />
          </svg>
        </>
      )}
      {jeu === "poids" && (
        <>
          <span className="cj-ring" />
          <span className="cj-cordes">
            <i />
            <i />
            <i />
          </span>
        </>
      )}
      {jeu === "bal" && <img className="cj-salle" src="/jeux/bal-masque/salle.webp" alt="" width={480} height={640} decoding="async" draggable={false} />}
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
        <Decor partie={partie} moi={moi} />
      </span>
      <span className="cj-haut" aria-hidden="true">
        <span className="cj-joueurs">
          <IconeJoueurs seul={false} />
          {rejoint ? n + 1 : n}/{partie.places}
        </span>
        <span className="cj-direct">{partie.jeu === "file" ? "En direct" : partie.ou}</span>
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
