"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { preload } from "react-dom";
import type { CandidatDTO, PalmaresDTO } from "@/lib/types";
import { detailCandidat, imageCandidat, nomCandidat, texteReponse } from "@/components/libelles";
import { Cloche } from "@/components/awards/Cloche";
import { Icone } from "@/components/ui/Icone";
import { formatMoyenne, pluriel } from "@/components/palmares/resultats";
import "@/styles/ceremonie.css";
import { imageSite } from "@/lib/images";
import { Affiche } from "./Affiche";
import { Confettis } from "./Confettis";
import { jouer } from "./son";
import {
  construireDiapos,
  construirePas,
  etapesDe,
  nomPlace,
  type Diapo,
  type Etape,
  type Marche,
} from "./diapos";

/** Une seconde par chiffre du compte à rebours. */
const CHIFFRE_MS = 900;

const REQUETE_REDUITS = "(prefers-reduced-motion: reduce)";

function mouvementsReduits() {
  return typeof window !== "undefined" && window.matchMedia(REQUETE_REDUITS).matches;
}

function suivreReduits(rappel: () => void) {
  const m = window.matchMedia(REQUETE_REDUITS);
  m.addEventListener("change", rappel);
  return () => m.removeEventListener("change", rappel);
}

/** Vrai si la personne a demandé moins de mouvements. */
function useMouvementsReduits() {
  return useSyncExternalStore(suivreReduits, mouvementsReduits, () => false);
}

/**
 * Diaporama 16:9 de la cérémonie, à partager en plein écran sur Discord.
 * Flèches, espace ou clic pour avancer ; F pour le plein écran ; S pour le son.
 * `depart` : le pas où reprendre, gardé dans l'adresse si la page est rechargée pendant le live.
 */
export function Diaporama({ palmares, retour, depart = 0 }: { palmares: PalmaresDTO; retour: string; depart?: number }) {
  const [indexDemande, setIndex] = useState(depart);
  const [son, setSon] = useState(true);
  /** 3, 2, 1 pendant le compte à rebours du gagnant ; 0 sinon. */
  const [decompte, setDecompte] = useState(0);
  /** La dernière gerbe de confettis, et la diapo où elle est tirée : elle s'arrête quand on change de diapo. */
  const [tir, setTir] = useState({ n: 0, diapo: -1 });
  /** La vidéo YouTube en cours de lecture, et la diapo où elle a été lancée (changer de diapo la coupe). */
  const [lecture, setLecture] = useState<{ id: string; diapo: number } | null>(null);
  const avance = useRef(depart === 0);
  const racine = useRef<HTMLDivElement>(null);

  const diapos = useMemo(() => construireDiapos(palmares), [palmares]);
  const pas = useMemo(() => construirePas(diapos), [diapos]);
  const index = Math.min(indexDemande, pas.length - 1);
  const courant = pas[index];
  const diapo = diapos[courant.diapo];
  const etape = etapesDe(diapo)[courant.etape];
  const diapoCourante = useRef(courant.diapo);
  useEffect(() => {
    diapoCourante.current = courant.diapo;
  }, [courant.diapo]);

  // Le pas courant va dans l'adresse : un rechargement reprend au même endroit.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (index) url.searchParams.set("pas", String(index));
    else url.searchParams.delete("pas");
    window.history.replaceState(window.history.state, "", url);
  }, [index]);

  const sonne = useCallback((s: Parameters<typeof jouer>[0]) => son && jouer(s), [son]);

  // Les confettis partent quand la cloche a commencé à se lever.
  const feter = useCallback(() => {
    sonne("gagnant");
    const ici = diapoCourante.current;
    setTimeout(() => setTir((t) => ({ n: t.n + 1, diapo: ici })), 380);
  }, [sonne]);

  /** Les places découvertes à un pas donné, compte à rebours compris. */
  const ouvertesA = useCallback(
    (i: number, compte: number) => {
      const e = etapesDe(diapos[pas[i].diapo])[pas[i].etape];
      return e.vue === "podium" ? e.ouvertes.filter((r) => r !== 1 || compte === 0) : [];
    },
    [diapos, pas],
  );

  const aller = useCallback(
    (i: number) => {
      // Pendant le compte à rebours, avancer découvre le gagnant tout de suite.
      if (decompte > 0 && i > index) {
        setDecompte(0);
        feter();
        return;
      }
      const cible = Math.max(0, Math.min(pas.length - 1, i));
      if (cible === index) return;
      avance.current = cible > index;
      // Arriver en avançant sur l'étape du gagnant lance le compte à rebours.
      const p = pas[cible];
      const e = etapesDe(diapos[p.diapo])[p.etape];
      const compte = avance.current && e.vue === "podium" && e.decompte && !mouvementsReduits() ? 3 : 0;
      setDecompte(compte);
      setIndex(cible);
      if (!avance.current) return;
      // Une cloche se lève : la sonnette ; le gagnant et la fin : les confettis.
      const memeDiapo = pas[index].diapo === p.diapo;
      const avant = memeDiapo ? ouvertesA(index, decompte) : [];
      const apres = ouvertesA(cible, compte);
      if (apres.includes(1) && !avant.includes(1)) feter();
      else if (apres.length > avant.length) sonne("place");
      else if (!memeDiapo && diapos[p.diapo].type === "fin") setTir((t) => ({ n: t.n + 1, diapo: p.diapo }));
    },
    [decompte, index, pas, diapos, feter, ouvertesA, sonne],
  );

  useEffect(() => {
    if (decompte <= 0) return;
    sonne("tic");
    const t = setTimeout(() => {
      setDecompte(decompte - 1);
      if (decompte === 1) feter();
    }, CHIFFRE_MS);
    return () => clearTimeout(t);
  }, [decompte, sonne, feter]);

  const ouvertes = etape.vue === "podium" ? etape.ouvertes.filter((r) => r !== 1 || decompte === 0) : [];
  const video = ouvertes.includes(1) && diapo.type === "categorie" ? videoGagnante(diapo.marches) : null;
  const enLecture = lecture?.diapo === courant.diapo ? lecture.id : null;

  // Les affiches de la diapo suivante se chargent avant d'être découvertes.
  useEffect(() => {
    const suivante = diapos[courant.diapo + 1];
    for (const url of urlsImages(suivante)) preload(url, { as: "image" });
  }, [diapos, courant.diapo]);

  const pleinEcran = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void racine.current?.requestFullscreen?.();
  }, []);

  const basculerSon = useCallback(() => setSon((s) => !s), []);

  useEffect(() => {
    function touche(e: KeyboardEvent) {
      // Pendant une vidéo, Échap la ferme et rien d'autre ne fait changer de diapo.
      if (enLecture) {
        if (e.key === "Escape") setLecture(null);
        return;
      }
      if (e.target instanceof HTMLElement && e.target.closest("button, a") && (e.key === " " || e.key === "Enter")) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) {
        e.preventDefault();
        aller(index + 1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) {
        e.preventDefault();
        aller(index - 1);
      } else if (e.key === "Home") aller(0);
      else if (e.key === "End") aller(pas.length - 1);
      else if (e.key === "f" || e.key === "F") pleinEcran();
      else if (e.key === "s" || e.key === "S") basculerSon();
    }
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [aller, index, pas.length, pleinEcran, basculerSon, enLecture]);

  // Pas de son de bouton pendant le spectacle : seulement la sonnette et le compte à rebours.
  return (
    <div ref={racine} className="ceremonie fixed inset-0 flex flex-col items-center justify-center" data-son="aucun">
      <div
        className="c-scene relative"
        onClick={(e) => {
          if (enLecture || (e.target as HTMLElement).closest("button, video")) return;
          const r = e.currentTarget.getBoundingClientRect();
          aller(e.clientX - r.left < r.width / 3 ? index - 1 : index + 1);
        }}
      >
        <div key={courant.diapo} className="diapo absolute inset-0">
          <Contenu diapo={diapo} etape={etape} ouvertes={ouvertes} decompte={decompte} />
        </div>
        {video && !enLecture && (
          <button type="button" className="c-lecture" onClick={() => setLecture({ id: video, diapo: courant.diapo })}>
            <Icone nom="lecture" className="h-[1.6cqw] w-[1.6cqw]" />
            Voir la vidéo
          </button>
        )}
        {enLecture && <LecteurYoutube id={enLecture} onFermer={() => setLecture(null)} />}
        {tir.diapo === courant.diapo && <Confettis key={tir.n} tir={tir.n} x={0.5} y={0.5} />}
        <p className="cache" aria-live="polite">
          {annonce(diapo, etape, ouvertes)}
        </p>
      </div>
      <div className="commandes flex w-full items-center justify-between gap-2 px-3 py-2 text-sm">
        <Link href={retour} className="commande">
          Quitter
        </Link>
        <span className="whitespace-nowrap tabular-nums" aria-label={`Diapo ${courant.diapo + 1} sur ${diapos.length}`}>
          {courant.diapo + 1} / {diapos.length}
        </span>
        <span className="flex gap-1.5">
          <button type="button" className="commande" onClick={basculerSon} aria-pressed={son}>
            {son ? "Son" : "Muet"}
          </button>
          <button type="button" className="commande carre" onClick={() => aller(index - 1)} disabled={index === 0} aria-label="Précédente">
            <Icone nom="gauche" className="h-4 w-4" />
          </button>
          <button type="button" className="commande carre" onClick={() => aller(index + 1)} disabled={index === pas.length - 1} aria-label="Suivante">
            <Icone nom="droite" className="h-4 w-4" />
          </button>
          <button type="button" className="commande hidden sm:block" onClick={pleinEcran}>
            Plein écran
          </button>
        </span>
      </div>
    </div>
  );
}

/** L'identifiant de la vidéo YouTube qui a gagné la catégorie (première place), s'il y en a une. */
function videoGagnante(marches: Marche[]): string | null {
  for (const l of marches.find((m) => m.rang === 1)?.lignes ?? []) {
    const m = /^youtube:video:([A-Za-z0-9_-]{11})$/.exec(l.candidat.cle);
    if (m) return m[1];
  }
  return null;
}

/**
 * Le lecteur YouTube, chargé seulement au clic sur « Voir la vidéo » (choix du PO, 17/12) :
 * c'est le seul moment où le navigateur contacte YouTube. Version sans cookie, lecteur non modifié.
 */
function LecteurYoutube({ id, onFermer }: { id: string; onFermer: () => void }) {
  return (
    <div className="c-video" role="dialog" aria-label="Vidéo YouTube">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title="Vidéo YouTube"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      <button type="button" className="commande" onClick={onFermer}>
        Fermer
      </button>
    </div>
  );
}

function aUneImage(c: CandidatDTO): boolean {
  return Boolean(imageCandidat(c));
}

function urlsImages(d: Diapo | undefined): string[] {
  if (!d) return [];
  const candidats: CandidatDTO[] =
    d.type === "categorie" ? d.nommes : d.type === "totaux" ? d.lignes.flatMap((l) => (l.candidat ? [l.candidat] : [])) : [];
  return candidats.flatMap((c) => {
    const img = imageCandidat(c);
    return img ? [img.url] : [];
  });
}

/** Ce qu'entend un lecteur d'écran : seulement ce qui est découvert. */
function annonce(d: Diapo, e: Etape, ouvertes: number[]): string {
  if (d.type !== "categorie") return "titre" in d ? d.titre : "";
  if (e.vue === "nommes") return `${d.titre} : ${pluriel(d.nommes.length, "nommé")}.`;
  const decouvertes = d.marches
    .filter((m) => ouvertes.includes(m.rang))
    .sort((a, b) => b.rang - a.rang)
    .map((m) => `${nomPlace(m.rang, m.lignes.length > 1)} : ${m.lignes.map((l) => nomCandidat(l.candidat)).join(", ")}, ${pluriel(m.lignes[0].points, "point")}.`);
  return [d.titre, ...decouvertes].join(" ");
}

/** Le mur des nommés : une rangée jusqu'à six, sinon deux ; les affiches rapetissent avec le nombre. */
function murNommes(n: number): CSSProperties {
  const colonnes = n <= 6 ? n : Math.ceil(n / 2);
  const hauteur = n <= 4 ? 21 : n <= 6 ? 17 : n <= 8 ? 14.5 : 12;
  return { "--colonnes": colonnes, "--h": `${hauteur}cqw` } as CSSProperties;
}

function EnTete({ theme, titre }: { theme?: string; titre: string }) {
  return (
    <header className="entete-diapo">
      {theme && <p className="theme-diapo">{theme}</p>}
      <h1 className="titre-diapo">{titre}</h1>
    </header>
  );
}

/** Un nombre qui monte jusqu'à sa valeur. */
function Compteur({ valeur, decimales = 0 }: { valeur: number; decimales?: number }) {
  const reduits = useMouvementsReduits();
  const [affiche, setAffiche] = useState(0);
  useEffect(() => {
    if (reduits) return;
    let image = 0;
    const debut = performance.now();
    const pas = (t: number) => {
      const p = Math.min(1, (t - debut) / 1100);
      setAffiche(valeur * (1 - (1 - p) ** 3));
      if (p < 1) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(image);
  }, [valeur, reduits]);
  const n = reduits ? valeur : affiche;
  return <>{n.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}</>;
}

/** Les trois cloches : le deuxième à gauche, le premier au centre, le troisième à droite. */
const POSITION: Record<number, number> = { 2: 21, 1: 50, 3: 79 };

function Podium({ marches, ouvertes, decompte }: { marches: Marche[]; ouvertes: number[]; decompte: number }) {
  return (
    <div className="podium">
      {marches.map((m) => {
        const ouverte = ouvertes.includes(m.rang);
        const n = Math.min(m.lignes.length, 3);
        const premiere = m.lignes[0];
        const detail = m.lignes.length === 1 ? detailCandidat(premiere.candidat) : null;
        return (
          <div
            key={m.rang}
            className={`marche rang-${m.rang}${ouverte ? " ouverte" : ""}${decompte > 0 && m.rang === 1 ? " secoue" : ""}`}
            style={{ "--x": `${POSITION[m.rang]}cqw` } as CSSProperties}
          >
            <div className="c-socle">
              {/* eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite */}
              <img src={imageSite("/awards/assiette-960.webp")} alt="" className="assiette" />
              <div className="poses" data-nb={n}>
                {m.lignes.slice(0, 3).map((l) => (
                  <Affiche key={l.candidat.cle} c={l.candidat} />
                ))}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite */}
              <img src={imageSite("/awards/cloche-960.webp")} alt="" className="cloche" />
              {decompte > 0 && m.rang === 1 && (
                <span key={decompte} className="chiffre" aria-hidden="true">
                  {decompte}
                </span>
              )}
            </div>
            <div className="legende">
              <p className="c-place">{ouverte ? nomPlace(m.rang, m.lignes.length > 1) : nomPlace(m.rang, false)}</p>
              {ouverte && (
                <>
                  <p className="nom">{m.lignes.map((l) => nomCandidat(l.candidat)).join(" · ")}</p>
                  <p className="c-points">
                    {detail && <span>{detail} · </span>}
                    <b>
                      <Compteur valeur={premiere.points} />
                    </b>{" "}
                    {premiere.points > 1 ? "points" : "point"}
                  </p>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Contenu({ diapo, etape, ouvertes, decompte }: { diapo: Diapo; etape: Etape; ouvertes: number[]; decompte: number }) {
  switch (diapo.type) {
    case "couverture":
      return (
        <>
          <div className="texte-place">
            <p className="place-diapo">{diapo.sousTitre}</p>
            <h1 className="titre-geant">{diapo.titre}</h1>
          </div>
          <Cloche ferme grande />
        </>
      );
    case "theme":
      return (
        <div className="theme-geant">
          <p className="sur-titre">
            {diapo.numero} / {diapo.total}
          </p>
          <h1 className="titre-geant">{diapo.titre}</h1>
        </div>
      );
    case "categorie":
      return (
        <>
          <EnTete theme={diapo.theme} titre={diapo.titre} />
          {etape.vue === "nommes" ? (
            <ul className="mur-nommes" style={murNommes(diapo.nommes.length)}>
              {diapo.nommes.map((c, i) => (
                <li key={c.cle} style={{ "--i": i } as CSSProperties}>
                  <Affiche c={c} />
                  <b>{nomCandidat(c)}</b>
                  {detailCandidat(c) && <span className="c-detail">{detailCandidat(c)}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <Podium marches={diapo.marches} ouvertes={ouvertes} decompte={decompte} />
          )}
        </>
      );
    case "totaux": {
      const max = Math.max(1, ...diapo.lignes.map((l) => l.nb));
      return (
        <>
          <EnTete theme={diapo.theme} titre={diapo.titre} />
          <ul className="barres">
            {diapo.lignes.map((l, i) => (
              <li key={i} style={{ "--i": i } as CSSProperties}>
                <span className="libelle">
                  {l.candidat && aUneImage(l.candidat) && <Affiche c={l.candidat} className="mini" />}
                  <span className="c-libelle-texte">{l.libelle}</span>
                </span>
                <span className="barre-diapo">
                  <span style={{ width: `${(l.nb / max) * 100}%` }} />
                </span>
                <b className="c-nb">{l.nb}</b>
              </li>
            ))}
          </ul>
          {diapo.reponses > 0 && <p className="pied-diapo">{pluriel(diapo.reponses, "réponse")}</p>}
        </>
      );
    }
    case "moyenne":
      return (
        <>
          <EnTete theme={diapo.theme} titre={diapo.titre} />
          <div className="moyenne-diapo">
            <p>
              <span className="titre-geant">
                <Compteur valeur={diapo.moyenne} decimales={Number.isInteger(diapo.moyenne) ? 0 : 1} />
              </span>
              <span className="sur-dix"> / 10</span>
            </p>
            <span className="c-jauge" aria-hidden="true">
              <span style={{ width: `${diapo.moyenne * 10}%` }} />
            </span>
            <span className="cache">{formatMoyenne(diapo.moyenne)} sur 10</span>
          </div>
          <p className="pied-diapo">{pluriel(diapo.reponses, "réponse")}</p>
        </>
      );
    case "nuage": {
      const max = Math.max(1, ...diapo.mots.map((m) => m.nb));
      return (
        <>
          <EnTete theme={diapo.theme} titre={diapo.titre} />
          <ul className="nuage">
            {diapo.mots.map((m, i) => (
              <li key={i} style={{ "--i": i, "--poids": m.nb / max } as CSSProperties}>
                {m.texte}
                {m.nb > 1 && <span className="cache"> ({m.nb} fois)</span>}
              </li>
            ))}
          </ul>
        </>
      );
    }
    case "reponses":
      return (
        <>
          <EnTete theme={diapo.theme} titre={diapo.titre} />
          <ul className={`grille-reponses${diapo.avecImages ? " avec-images" : ""}`} style={{ "--rangees": Math.ceil(diapo.reponses.length / 3) } as CSSProperties}>
            {diapo.reponses.map((r, i) => (
              <li key={i} className="carte-diapo" style={{ "--i": i } as CSSProperties}>
                {r.valeur.type === "moment" && r.valeur.media?.pret && r.valeur.media.type === "image" && (
                  // eslint-disable-next-line @next/next/no-img-element -- image de notre serveur
                  <img src={r.valeur.media.url} alt="" className="media" />
                )}
                {r.valeur.type === "moment" && r.valeur.media?.pret && r.valeur.media.type === "video" && (
                  <video src={r.valeur.media.url} controls playsInline className="media" />
                )}
                <span className="c-texte">
                  {texteReponse(r.valeur)}
                  {r.nb > 1 && <span className="c-qui"> · {r.nb} fois</span>}
                </span>
                {r.membre && <span className="c-qui">{r.membre.nomAffiche}</span>}
              </li>
            ))}
          </ul>
        </>
      );
    case "liste":
      return (
        <>
          <EnTete titre={diapo.titre} />
          <ol className="liste-diapo">
            {diapo.lignes.slice(0, 8).map((l, i) => (
              <li key={i} style={{ "--i": i } as CSSProperties}>
                {l}
              </li>
            ))}
          </ol>
        </>
      );
    case "fin":
      return (
        <>
          <div className="texte-place">
            <h1 className="titre-geant">{diapo.titre}</h1>
          </div>
          <Cloche grande />
        </>
      );
  }
}
