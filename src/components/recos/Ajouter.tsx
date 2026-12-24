"use client";

import { useEffect, useRef, useState } from "react";
import { envoyerFichier } from "@/components/envoiFichier";
import { Icone } from "@/components/ui/Icone";
import { imageSite } from "@/lib/images";
import { LONGUEUR_NOM, LONGUEUR_OU, LONGUEUR_PHRASE, LONGUEUR_PRECISION, NOM_SERVICE, VERBES, estCarte, lireLien, serviceDe, type ApercuPlaylist, type GenreReco, type RechercheRecosDTO, type TrouvailleReco, type Verbe } from "@/lib/recos";
import type { Id, Resultat } from "@/lib/types";
import { useRecos } from "./contexte";
import { Fleche } from "./Reactions";
import { HautFeuille, ImageOeuvre, NOM_GENRE, Objet, Tete, Vitrine } from "./morceaux";

const QUESTION: Record<Verbe, [string, string]> = {
  regarde: ["Tu regardes quoi ?", "Un film, une série"],
  ecoute: ["Tu écoutes quoi ?", "Un album, un artiste"],
  lit: ["Tu lis quoi ?", "Un livre"],
  joue: ["Tu joues à quoi ?", "Un jeu"],
};

/** Demande à notre serveur ; `null` si la recherche a été remplacée par une autre. */
async function demander<T>(adresse: string, signal: AbortSignal): Promise<Resultat<T> | null> {
  try {
    return (await (await fetch(adresse, { signal })).json()) as Resultat<T>;
  } catch {
    return signal.aborted ? null : { ok: false, erreur: "INVALIDE", message: "Pas de réseau. Réessaie." };
  }
}

/** Chercher une œuvre à conseiller, ou ce qu'on fait en ce moment (`verbe`). */
export function Chercher({ verbe }: { verbe: Verbe | null }) {
  const { moi, moments, ouvrir, changerMoment } = useRecos();
  const [q, setQ] = useState("");
  const [trouve, setTrouve] = useState<{ q: string; resultats: TrouvailleReco[]; erreur: string | null } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const texte = q.trim();
  const cherche = texte.length >= 2;

  useEffect(() => champ.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (!cherche) return;
    const arret = new AbortController();
    const t = setTimeout(async () => {
      const r = await demander<RechercheRecosDTO>(`/api/recos/recherche?q=${encodeURIComponent(texte)}${verbe ? `&verbe=${verbe}` : ""}`, arret.signal);
      if (r) setTrouve({ q: texte, resultats: r.ok ? r.donnees.resultats : [], erreur: r.ok ? null : r.message });
    }, 250);
    return () => {
      clearTimeout(t);
      arret.abort();
    };
  }, [texte, cherche, verbe]);

  const miens = moments[moi] ?? {};
  const enCours: TrouvailleReco[] = verbe || texte ? [] : VERBES.flatMap((v) => miens[v] ?? []);
  const liste = cherche ? (trouve?.resultats ?? []) : enCours;
  const attend = cherche && trouve?.q !== texte;

  async function choisir(t: TrouvailleReco) {
    if (!verbe) return ouvrir({ quoi: "composer", trouvaille: t });
    const e = await changerMoment(verbe, t.cle);
    if (e) setErreur(e);
    else ouvrir({ quoi: "moment", de: moi });
  }

  return (
    <div className="r-corps">
      <HautFeuille titre={verbe ? QUESTION[verbe][0] : "Ajouter une reco"} />
      <label className="saisie">
        <Icone nom="recherche" />
        <input
          ref={champ}
          type="search"
          value={q}
          onChange={(e) => {
            // Un lien de playlist collé ici : on passe tout de suite à la playlist.
            if (!verbe && serviceDe(lireLien(e.target.value))) return ouvrir({ quoi: "playlist", lien: e.target.value.trim() });
            setQ(e.target.value);
          }}
          placeholder={verbe ? QUESTION[verbe][1] : "Un film, un album, un jeu, un livre"}
          aria-label="Chercher"
          autoComplete="off"
          enterKeyHint="search"
        />
      </label>
      {!verbe && (
        <div className="portes">
          <button type="button" onClick={() => ouvrir({ quoi: "main", genre: "resto", nom: "" })}>
            <Objet nom="burger" />
            Un resto
          </button>
          <button type="button" onClick={() => ouvrir({ quoi: "main", genre: "bonplan", nom: "" })}>
            <Objet nom="bonplan" />
            Un bon plan
          </button>
          <button type="button" onClick={() => ouvrir({ quoi: "playlist", lien: "" })}>
            <Objet nom="cassette" />
            Une playlist
          </button>
        </div>
      )}
      <div className="r-resultats" aria-busy={attend}>
        {enCours.length > 0 && <p className="sous">Toi, en ce moment</p>}
        {liste.map((t) => (
          <button key={t.cle} type="button" onClick={() => void choisir(t)}>
            <ImageOeuvre genre={t.genre} image={t.image} className={t.genre === "musique" ? "r-carre" : ""} />
            <span>
              <b>{t.titre}</b>
              <small>{[NOM_GENRE[t.genre], t.precision].filter(Boolean).join(" · ")}</small>
            </span>
            <Icone nom="droite" />
          </button>
        ))}
        {attend && !liste.length && <p className="sous">Je cherche…</p>}
        {!attend && cherche && trouve?.erreur && <p className="sous">{trouve.erreur}</p>}
        {!attend && cherche && !trouve?.erreur && !liste.length && verbe && <p className="sous">Rien trouvé.</p>}
        {cherche && !verbe && (
          <button type="button" onClick={() => ouvrir({ quoi: "main", genre: "film", nom: texte.slice(0, LONGUEUR_NOM) })}>
            <span className="tete grande">
              <Icone nom="plus" />
            </span>
            <span>
              <b>Ajouter « {texte} »</b>
              <small>Avec ta photo</small>
            </span>
          </button>
        )}
      </div>
      {erreur && (
        <p className="sous" role="alert">
          {erreur}
        </p>
      )}
    </div>
  );
}

/** Ma phrase, dans la bulle de ma figurine, et la flèche pour envoyer. */
function MaPhrase({ phrase, changer, envoie, erreur, focus = false }: { phrase: string; changer: (t: string) => void; envoie: boolean; erreur: string | null; focus?: boolean }) {
  const { moi } = useRecos();
  const champ = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (focus) champ.current?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <>
      <div className="parole">
        <Tete de={moi} />
        <textarea ref={champ} className="r-dit" rows={2} maxLength={LONGUEUR_PHRASE} placeholder="Dis pourquoi…" aria-label="Ta phrase" value={phrase} onChange={(e) => changer(e.target.value)} />
        <button className="rond envoi" aria-label="Envoyer" disabled={envoie} aria-busy={envoie}>
          <Fleche />
        </button>
      </div>
      {erreur && (
        <p className="sous" role="alert">
          {erreur}
        </p>
      )}
    </>
  );
}

/** L'œuvre choisie, puis sa phrase. */
export function Composer({ trouvaille: t }: { trouvaille: TrouvailleReco }) {
  const { ajouter, ouvrir } = useRecos();
  const [phrase, setPhrase] = useState("");
  const [envoie, setEnvoie] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setEnvoie(true);
        setErreur(await ajouter({ genre: "oeuvre", cle: t.cle, phrase }));
        setEnvoie(false);
      }}
    >
      <button type="button" className="rond fermer flotte" aria-label="Fermer" onClick={() => ouvrir(null)}>
        <Icone nom="croix" />
      </button>
      <Vitrine genre={t.genre} image={t.image} />
      <div className="r-corps">
        <div className="quoi">
          <b>{t.titre}</b>
          {t.precision && <small>{t.precision}</small>}
        </div>
        <MaPhrase phrase={phrase} changer={setPhrase} envoie={envoie} erreur={erreur} focus />
      </div>
    </form>
  );
}

type GenreMain = Exclude<GenreReco, "playlist">;
const A_LA_MAIN: Partial<Record<GenreReco, [string, string]>> = { resto: ["Un resto", "Quel resto ?"], bonplan: ["Un bon plan", "C'est quoi ?"] };
/** Une œuvre que la recherche ne connaît pas : on dit où la ranger. */
const RAYONS: [GenreMain, string][] = [
  ["film", "/recos/film.webp"],
  ["serie", "/recos/tele.webp"],
  ["musique", "/recos/disque.webp"],
  ["livre", "/recos/livre.webp"],
  ["jeu", "/menu/manette.webp"],
];

/** Ajouter soi-même, sur un seul écran : une photo, un nom, une adresse ou un lien (reconnu tout seul), et sa phrase. */
export function ALaMain({ genre, nom: depart }: { genre: GenreReco; nom: string }) {
  const { ajouter, ouvrir } = useRecos();
  const [rayon, setRayon] = useState<GenreMain>(genre === "playlist" ? "film" : genre);
  const [nom, setNom] = useState(depart);
  const [ou, setOu] = useState("");
  const [precision, setPrecision] = useState("");
  const [phrase, setPhrase] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [envoie, setEnvoie] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  /** La photo part dès qu'elle est choisie : elle est déjà là quand on envoie. */
  const envoi = useRef<Promise<Resultat<{ id: Id }>> | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const [titre, question] = A_LA_MAIN[genre] ?? ["Ajouter", "Le titre"];
  const lien = lireLien(ou);
  const libre = !A_LA_MAIN[genre];

  useEffect(() => champ.current?.focus({ preventScroll: true }), []);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  return (
    <form
      className="r-corps"
      onSubmit={async (e) => {
        e.preventDefault();
        setEnvoie(true);
        const p = await envoi.current;
        if (p && !p.ok) {
          setErreur(p.message);
          envoi.current = null;
          setPhoto(null);
        } else setErreur(await ajouter({ genre: rayon, nom, precision: precision || undefined, ou: ou || undefined, photoId: p?.donnees.id, phrase }));
        setEnvoie(false);
      }}
    >
      <HautFeuille titre={titre} retour={() => ouvrir({ quoi: "chercher", verbe: null })} />
      {libre && (
        <div className="rayons" role="group" aria-label="Où la ranger">
          {RAYONS.map(([g, image]) => (
            <button key={g} type="button" aria-pressed={rayon === g} onClick={() => setRayon(g)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- petite image fixe servie par notre serveur */}
              <img src={imageSite(image)} alt="" />
              {NOM_GENRE[g]}
            </button>
          ))}
        </div>
      )}
      <div className="ajout">
        <label className="prise">
          <input
            type="file"
            accept="image/*"
            aria-label="Ajouter une photo"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setPhoto(URL.createObjectURL(f));
              envoi.current = envoyerFichier(f);
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- la photo de l'appareil, avant l'envoi */}
          {photo && <img src={photo} alt="" />}
          <Icone nom="photo" />
          Photo
        </label>
        <div className="champs">
          <div className="saisie">
            <input ref={champ} value={nom} onChange={(e) => setNom(e.target.value)} aria-label={question} placeholder={question} maxLength={LONGUEUR_NOM} required autoComplete="off" />
          </div>
          {libre ? (
            <div className="saisie">
              <input value={precision} onChange={(e) => setPrecision(e.target.value)} aria-label="Une précision" placeholder="Une précision" maxLength={LONGUEUR_PRECISION} autoComplete="off" />
            </div>
          ) : (
            <label className="saisie trouver">
              <Objet nom={lien && !estCarte(lien) ? "lien" : "lieu"} />
              <input value={ou} onChange={(e) => setOu(e.target.value)} aria-label="Une adresse ou un lien" placeholder="Adresse ou lien" maxLength={LONGUEUR_OU} autoComplete="off" autoCapitalize="off" spellCheck={false} />
            </label>
          )}
        </div>
      </div>
      <MaPhrase phrase={phrase} changer={setPhrase} envoie={envoie} erreur={erreur} />
    </form>
  );
}

/** Partager une playlist : son lien suffit. YouTube Music donne son nom et sa pochette ; ailleurs, on écrit son nom. */
export function Playlist({ lien: depart }: { lien: string }) {
  const { ajouter, ouvrir } = useRecos();
  const [colle, setColle] = useState(depart);
  const [nom, setNom] = useState("");
  const [phrase, setPhrase] = useState("");
  const [vu, setVu] = useState<{ lien: string; r: Resultat<ApercuPlaylist> } | null>(null);
  const [envoie, setEnvoie] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const lien = lireLien(colle);
  const service = serviceDe(lien);

  useEffect(() => champ.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (!lien || !service) return;
    const arret = new AbortController();
    void demander<ApercuPlaylist>(`/api/recos/playlist?lien=${encodeURIComponent(lien)}`, arret.signal).then((r) => r && setVu({ lien, r }));
    return () => arret.abort();
  }, [lien, service]);

  const apercu = vu?.lien === lien && vu.r.ok ? vu.r.donnees : null;
  const refus = vu?.lien === lien && !vu.r.ok ? vu.r.message : null;
  const aNommer = Boolean(apercu && !apercu.titre);
  const mauvais = colle.trim() && !service ? "Colle un lien de playlist Spotify, YouTube Music ou Apple Music." : null;

  return (
    <form
      className="r-corps"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!lien || !service) return setErreur(mauvais);
        setEnvoie(true);
        setErreur(await ajouter({ genre: "playlist", lien, nom: nom || undefined, phrase }));
        setEnvoie(false);
      }}
    >
      <HautFeuille titre="Une playlist" retour={() => ouvrir({ quoi: "chercher", verbe: null })} />
      <label className="saisie trouver">
        <Objet nom="lien" />
        <input
          ref={champ}
          inputMode="url"
          required
          value={colle}
          onChange={(e) => {
            setColle(e.target.value);
            setErreur(null);
          }}
          aria-label="Le lien de ta playlist"
          placeholder="Colle le lien de ta playlist"
          maxLength={LONGUEUR_OU}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </label>
      <div className="reconnue" aria-live="polite">
        {service && (
          <>
            <ImageOeuvre genre="playlist" image={apercu?.image ?? null} />
            <span>
              {!aNommer && <b>{apercu?.titre ?? "Ta playlist"}</b>}
              {aNommer && (
                <span className="saisie">
                  <input value={nom} onChange={(e) => setNom(e.target.value)} aria-label="Le nom de ta playlist" placeholder="Son nom" maxLength={LONGUEUR_NOM} required autoComplete="off" />
                </span>
              )}
              <small>{[NOM_SERVICE[service], apercu?.nbTitres && `${apercu.nbTitres} titres`].filter(Boolean).join(" · ")}</small>
            </span>
          </>
        )}
      </div>
      <MaPhrase phrase={phrase} changer={setPhrase} envoie={envoie} erreur={erreur ?? refus} />
    </form>
  );
}
