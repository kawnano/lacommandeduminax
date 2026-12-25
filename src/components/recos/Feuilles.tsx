"use client";

import { useEffect, useMemo, useState } from "react";
import { VERBES, type RecoDTO, type Verbe } from "@/lib/recos";
import type { Id } from "@/lib/types";
import { Icone, type NomIcone } from "@/components/ui/Icone";
import { useRecos } from "./contexte";
import { Parole } from "./EnGrand";
import { ChoixStremio, Dialogue, HautFeuille, ImageOeuvre, Objet, ObjetOeuvre, Services, Tete, Vitrine, formeDe } from "./morceaux";
import { calme } from "./tomate";

const VERBE: Record<Verbe, [string, NomIcone]> = { regarde: ["Regarde", "lecture"], ecoute: ["Écoute", "son"], lit: ["Lit", "liste"], joue: ["Joue à", "manette"] };

/** Ce que quelqu'un regarde, écoute, lit ou joue en ce moment. Chez moi : de quoi le changer, et où j'écoute ma musique. */
export function EnCeMoment({ de }: { de: Id }) {
  const { moi, nom, moments, liste, ouvrir, noterMoment, reagir, changerMoment } = useRecos();
  const [erreur, setErreur] = useState<string | null>(null);
  const chezMoi = de === moi;
  const siens = moments[de] ?? {};
  const verbes = VERBES.filter((v) => siens[v] || chezMoi);
  return (
    <div className="r-corps">
      <HautFeuille titre={chezMoi ? "Toi, en ce moment" : nom(de)} de={de} />
      {verbes.length ? (
        <div className="r-tuiles">
          {verbes.map((v) => {
            const o = siens[v];
            const [texte, icone] = VERBE[v];
            const note = Boolean(o?.recoId && liste.includes(o.recoId));
            return (
              <div key={v} className="r-tuile">
                {o ? (
                  <Vitrine genre={o.genre} image={o.image} />
                ) : (
                  <div className="vitrine vide-v">
                    <Icone nom={icone} />
                  </div>
                )}
                <span>
                  <small>{texte}</small>
                  <b>{o?.titre ?? "Rien"}</b>
                </span>
                {chezMoi ? (
                  <span className="r-deux-gestes">
                    <button type="button" className="geste" onClick={() => ouvrir({ quoi: "chercher", verbe: v })}>
                      <Icone nom={o ? "crayon" : "plus"} />
                      {o ? "Changer" : "Ajouter"}
                    </button>
                    {o && (
                      <button type="button" className="geste" aria-label={`Fini : ${o.titre}`} onClick={async () => setErreur(await changerMoment(v, null))}>
                        <Icone nom="coche" />
                        Fini
                      </button>
                    )}
                  </span>
                ) : (
                  <button type="button" className={`geste signet${note ? " r-ici" : ""}`} aria-pressed={note} onClick={() => (note && o?.recoId ? reagir(o.recoId, null) : void noterMoment(de, v))}>
                    <Objet nom="signet" />
                    Je note
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <Dialogue>Rien en ce moment.</Dialogue>
      )}
      {erreur && (
        <p className="sous" role="alert">
          {erreur}
        </p>
      )}
      {chezMoi && (
        <MesApplis />
      )}
    </div>
  );
}

/** Où l'on écoute, où l'on regarde, et l'accès à son YouTube quand on l'a donné. */
function MesApplis() {
  const { youtube, deconnecter } = useRecos();
  return (
    <div className="reglage-services">
      <p className="sous">J&apos;écoute sur</p>
      <Services />
      <p className="sous">Je regarde dans</p>
      <ChoixStremio />
      {youtube.connecte && (
        <button type="button" className="geste" onClick={deconnecter}>
          <Icone nom="sortie" />
          Déconnecter mon compte YouTube
        </button>
      )}
    </div>
  );
}

/** Mes applis, ouvertes depuis Ma liste : à portée de tous, même sans avoir rien conseillé. */
export function Applis() {
  const { ouvrir } = useRecos();
  return (
    <div className="r-corps">
      <HautFeuille titre="Mes applis" retour={() => ouvrir({ quoi: "liste" })} />
      <MesApplis />
    </div>
  );
}

/** Les recos de ma liste, chargées en entier. `null` tant qu'elles arrivent. */
function useMaListe(): RecoDTO[] | null {
  const { liste, recos, charger, personne } = useRecos();
  const [essaye, setEssaye] = useState(false);
  useEffect(() => {
    void charger(liste).then(() => setEssaye(true));
  }, [liste, charger]);
  return useMemo(() => {
    const l = liste.flatMap((id) => recos[id] ?? []).filter((r) => personne(r.de));
    return l.length === liste.length || essaye ? l : null;
  }, [liste, recos, essaye, personne]);
}

/** Ma liste : les affiches gardées. Une fois vues, on dit ce qu'on en a pensé et elles s'en vont. */
export function MaListe() {
  const { ouvrir, reagir, dire } = useRecos();
  const l = useMaListe();
  return (
    <div className="r-corps">
      <HautFeuille titre="Ma liste" />
      {l && l.length > 1 && (
        <button type="button" className="r-de" onClick={() => ouvrir({ quoi: "tirage" })}>
          <Objet nom="de" />
          <b>Le dé choisit pour toi</b>
        </button>
      )}
      {l && l.length > 0 && (
        <ul className="affiches liste">
          {l.map((r, i) => (
            <li key={r.id} style={{ "--i": ((i * 37) % 7) - 3 } as React.CSSProperties}>
              <button type="button" className={`collee ${formeDe(r.genre)}`} aria-label={`${r.titre}, en grand`} onClick={() => ouvrir({ quoi: "grand", id: r.id, deListe: true })}>
                <ImageOeuvre genre={r.genre} image={r.image} />
                <Tete de={r.de} />
              </button>
              <b>{r.titre}</b>
              <div className="r-vu">
                {(["aime", "nul"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-label={v === "aime" ? `Vu, j'aime ${r.titre}` : `Vu, ${r.titre} est nul`}
                    onClick={() => {
                      reagir(r.id, v);
                      dire(v === "aime" ? "Validé." : "Nul, noté.", r.de);
                    }}
                  >
                    <Objet nom={v === "aime" ? "jaime" : "nul"} />
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {l?.length === 0 && <Dialogue>Rien pour le moment. Touche un marque-page.</Dialogue>}
      <button type="button" className="geste" onClick={() => ouvrir({ quoi: "applis" })}>
        <Icone nom="reglages" />
        Mes applis
      </button>
    </div>
  );
}

/** Le tirage au sort dans ma liste : les affiches défilent, de moins en moins vite. */
export function Tirage() {
  const { ouvrir, dire } = useRecos();
  const l = useMaListe();
  const [partie, setPartie] = useState(0);
  const [tour, setTour] = useState(0);
  const [depart, setDepart] = useState(() => Math.random());
  const n = l?.length ?? 0;
  const fin = 12 + Math.floor(depart * n);
  const fini = tour >= fin;

  useEffect(() => {
    if (!n || fini) return;
    const t = setTimeout(() => setTour(calme() ? fin : tour + 1), calme() ? 0 : 70 + tour * tour * 1.5);
    return () => clearTimeout(t);
  }, [n, tour, fini, fin, partie]);

  if (!l || !n) return <div className="r-corps">{l ? <Dialogue>Rien pour le moment. Touche un marque-page.</Dialogue> : <HautFeuille titre="Tirage au sort" />}</div>;
  const r = l[(Math.floor(depart * 997) + tour) % n];
  if (!fini) {
    return (
      <div className="r-corps">
        <HautFeuille titre="Tirage au sort" />
        <div className="roue r-tourne" aria-hidden="true">
          <ObjetOeuvre key={tour} genre={r.genre} image={r.image} />
        </div>
      </div>
    );
  }
  return (
    <div className="r-corps">
      <HautFeuille titre="Ce sera ça" />
      <div className="gagnante">
        <Vitrine genre={r.genre} image={r.image} />
      </div>
      <div className="quoi">
        <b>{r.titre}</b>
        {r.precision && <small>{r.precision}</small>}
      </div>
      <Parole r={r} />
      <div className="deux">
        <button
          type="button"
          className="geste"
          onClick={() => {
            setDepart(Math.random());
            setTour(0);
            setPartie(partie + 1);
          }}
        >
          <Objet nom="de" />
          Relancer
        </button>
        <button
          type="button"
          className="geste"
          onClick={() => {
            ouvrir(null);
            dire("Bon choix. Tu me diras.", r.de);
          }}
        >
          <Objet nom="jaime" />
          Va pour ça
        </button>
      </div>
    </div>
  );
}

/** Où écouter : choisi une fois, puis « Écouter » y va tout seul. */
export function OuEcouter({ r }: { r: RecoDTO }) {
  return (
    <div className="r-corps">
      <HautFeuille titre="Tu écoutes sur quoi ?" />
      <Services r={r} />
    </div>
  );
}

/** Où regarder : choisi une fois par appareil, puis « Regarder » y va tout seul. */
export function OuRegarder({ r }: { r: RecoDTO }) {
  return (
    <div className="r-corps">
      <HautFeuille titre="Tu regardes où ?" />
      <ChoixStremio r={r} />
    </div>
  );
}

/** Avant d'aller chez Google : ce qu'on va faire, et l'avertissement qu'il montrera. */
export function ConnecterYoutube({ r }: { r: RecoDTO }) {
  return (
    <div className="r-corps">
      <HautFeuille titre="Ton YouTube Music" />
      <div className="reconnue">
        <ImageOeuvre genre="playlist" image={r.image} />
        <span>
          <b>{r.titre}</b>
          <small>Copiée dans ton compte, en privé</small>
        </span>
      </div>
      <p>
        Google te demande ton accord, une seule fois. S&apos;il affiche un avertissement, touche <b>Accéder à lacommandeduminax.com</b>, parfois rangé sous <b>Paramètres avancés</b>.
      </p>
      <a className="bouton" href={`/api/recos/youtube/connexion?reco=${r.id}`}>
        Continuer avec Google
      </a>
      <p className="sous petites-lignes">
        Le site utilise les services de YouTube : <a href="https://www.youtube.com/t/terms">conditions de YouTube</a>, <a href="https://policies.google.com/privacy">confidentialité de Google</a>, <a href="/confidentialite">la nôtre</a>.
      </p>
    </div>
  );
}

export function Retirer({ r }: { r: RecoDTO }) {
  const { ouvrir, retirer } = useRecos();
  const [enCours, setEnCours] = useState(false);
  return (
    <div className="r-corps">
      <HautFeuille titre="Retirer ?" />
      <p>
        <b>{r.titre}</b> disparaît pour tout le monde, avec ses réactions et ses mots.
      </p>
      <div className="deux">
        <button type="button" className="bouton second" onClick={() => ouvrir(null)}>
          Garder
        </button>
        <button
          type="button"
          className="bouton"
          disabled={enCours}
          onClick={async () => {
            setEnCours(true);
            await retirer(r.id);
          }}
        >
          Retirer
        </button>
      </div>
    </div>
  );
}
