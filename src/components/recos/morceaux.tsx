"use client";

import { portraitNet } from "@/lib/figurines";
import { imageSite } from "@/lib/images";
import { lienCarte, lienEcouter, lienRegarder, lienSteam, nomSite, estCarte, NOM_SERVICE, SERVICES, THEME_DE, type GenreReco, type RecoDTO, type Service, type Stremio } from "@/lib/recos";
import type { Id } from "@/lib/types";
import { Icone } from "@/components/ui/Icone";
import { BoutonAnnonce } from "./Annonce";
import { useRecos, type Ouverte } from "./contexte";
import { choisirStremio, siRienNeSOuvre } from "./stremio";

/** Un objet en 3D de Recos. */
export function Objet({ nom, className }: { nom: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- petite image fixe servie par notre serveur
  return <img src={imageSite(nom === "manette" ? "/menu/manette.webp" : `/recos/${nom}.webp`)} alt="" className={className} decoding="async" draggable={false} />;
}

export function Tete({ de, className = "tete" }: { de: Id; className?: string }) {
  const { personne, nom } = useRecos();
  const p = personne(de);
  if (!p) return null;
  // eslint-disable-next-line @next/next/no-img-element -- portrait fixe servi par notre serveur ; le bonnet de saison peut arriver avant React
  return <img {...portraitNet(p.figurine, 128)} alt={nom(de)} title={nom(de)} className={className} decoding="async" draggable={false} suppressHydrationWarning />;
}

export const NOM_GENRE: Record<GenreReco, string> = { film: "Film", serie: "Série", anime: "Animé", musique: "Musique", playlist: "Playlist", livre: "Livre", jeu: "Jeu", resto: "Resto", bonplan: "Bon plan" };

/** Sans affiche ni photo, l'objet de son genre tient la place. */
const DESSIN: Record<GenreReco, string> = { film: "film", serie: "tele", anime: "tele", musique: "disque", playlist: "cassette", livre: "livre", jeu: "plus", resto: "burger", bonplan: "bonplan" };
export function imageDe(genre: GenreReco, image: string | null): { src: string; dessin: boolean } {
  if (image) return { src: image, dessin: false };
  return { src: imageSite(genre === "jeu" ? "/menu/manette.webp" : `/recos/${DESSIN[genre]}.webp`), dessin: true };
}

/** L'œuvre : l'affiche, la pochette ou la photo, telle quelle. */
export function ImageOeuvre({ genre, image, className = "", pressee = false }: { genre: GenreReco; image: string | null; className?: string; pressee?: boolean }) {
  const { src, dessin } = imageDe(genre, image);
  // eslint-disable-next-line @next/next/no-img-element -- image déjà réduite, servie par notre serveur
  return <img src={src} alt="" className={`${className}${dessin ? " dessin" : ""}`.trim() || undefined} loading={pressee ? "eager" : "lazy"} fetchPriority={pressee ? "high" : undefined} decoding="async" draggable={false} />;
}

const FORME: Partial<Record<GenreReco, string>> = { musique: "disque", playlist: "disque", livre: "livre", jeu: "boite", resto: "photo", bonplan: "photo" };
export const formeDe = (g: GenreReco) => FORME[g] ?? "poster";

/** L'œuvre en objet : le livre a ses pages, le disque sort de sa pochette. */
export function ObjetOeuvre({ genre, image }: { genre: GenreReco; image: string | null }) {
  const forme = formeDe(genre);
  return (
    <span className={`objet ${forme}`}>
      {forme === "disque" && <i className="vinyle" />}
      <ImageOeuvre genre={genre} image={image} className="face" />
    </span>
  );
}

/** L'œuvre posée devant ses propres couleurs. */
export function Vitrine({ genre, image }: { genre: GenreReco; image: string | null }) {
  const { src, dessin } = imageDe(genre, image);
  return (
    <div className="vitrine">
      {/* eslint-disable-next-line @next/next/no-img-element -- la même image, floue, pour le fond */}
      {!dessin && <img src={src} alt="" className="vitrine-fond" aria-hidden="true" />}
      <ObjetOeuvre genre={genre} image={image} />
    </div>
  );
}

export const precisionDe = (r: Pick<RecoDTO, "genre" | "precision">) => (r.genre === "resto" && r.precision ? r.precision : [NOM_GENRE[r.genre], r.precision].filter(Boolean).join(", "));

function Dehors({ href, objet, titre, sous, onClick }: { href: string; objet: string; titre: string; sous?: string; onClick?: () => void }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>
      <Objet nom={objet} />
      <span>
        {titre}
        {sous && <small>{sous}</small>}
      </span>
    </a>
  );
}

/** Un lien vers Stremio. Celui de l'appli reste dans la page : ouvert à côté, il laisserait un onglet vide. */
function VersStremio({ r, ou, onClick, children }: { r: RecoDTO; ou: Stremio; onClick?: () => void; children: React.ReactNode }) {
  const { dire } = useRecos();
  const appli = ou === "appli";
  return (
    <a
      href={lienRegarder(r, ou)}
      {...(appli ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      onClick={() => {
        if (appli) siRienNeSOuvre(() => dire("Stremio ne s'ouvre pas ? Change dans Ma liste, « Mes applis »."));
        onClick?.();
      }}
    >
      {children}
    </a>
  );
}

const OU_STREMIO: [Stremio, "tele" | "lien", string][] = [
  ["appli", "tele", "L'appli Stremio"],
  ["web", "lien", "Le navigateur"],
];

/** L'appli ou le navigateur. Avec `r` : on part regarder tout de suite, et le choix est gardé sur l'appareil. */
export function ChoixStremio({ r }: { r?: RecoDTO }) {
  const { stremio, ouvrir } = useRecos();
  return (
    <div className={r ? "services" : "services regler"}>
      {OU_STREMIO.map(([ou, objet, nom]) =>
        r ? (
          <VersStremio
            key={ou}
            r={r}
            ou={ou}
            onClick={() =>
              setTimeout(() => {
                choisirStremio(ou);
                ouvrir(null);
              }, 60)
            }
          >
            <Objet nom={objet} />
            {nom}
          </VersStremio>
        ) : (
          <button key={ou} type="button" aria-pressed={stremio === ou} onClick={() => choisirStremio(ou)}>
            <Objet nom={objet} />
            {nom}
          </button>
        ),
      )}
    </div>
  );
}

/** Regarder, écouter, copier la playlist, y aller : ce qu'on peut faire de cette reco, tout de suite. */
export function Ou({ r, retour }: { r: RecoDTO; retour?: Ouverte }) {
  const { service, stremio, ouvrir } = useRecos();
  const theme = THEME_DE[r.genre];
  const video = theme === "cinema" || theme === "salon";
  const liens = [
    video &&
      (stremio ? (
        <VersStremio key="regarder" r={r} ou={stremio}>
          <Objet nom="lecture" />
          <span>
            Regarder
            <small>Stremio</small>
          </span>
        </VersStremio>
      ) : (
        <button key="regarder" type="button" onClick={() => ouvrir({ quoi: "regarder", id: r.id })}>
          <Objet nom="lecture" />
          <span>
            Regarder
            <small>Stremio</small>
          </span>
        </button>
      )),
    r.steam && <Dehors key="steam" href={lienSteam(r.steam)} objet="manette" titre="Jouer" sous="Steam" />,
    r.annonce && <BoutonAnnonce key="annonce" r={r} retour={retour} />,
    r.genre === "musique" &&
      (service ? (
        <Dehors key="ecouter" href={lienEcouter(r, service)} objet="lecture" titre="Écouter" sous={NOM_SERVICE[service]} />
      ) : (
        <button key="ecouter" type="button" onClick={() => ouvrir({ quoi: "ecouter", id: r.id })}>
          <Objet nom="lecture" />
          <span>Écouter</span>
        </button>
      )),
    r.genre === "playlist" && r.lien && <Dehors key="ecouter" href={r.lien} objet="lecture" titre="Écouter" sous={r.service ? NOM_SERVICE[r.service] : undefined} />,
    r.importable && <Importer key="importer" r={r} />,
    r.genre !== "playlist" && r.adresse && <Dehors key="lieu" href={lienCarte(r)} objet="lieu" titre={r.adresse} />,
    r.genre !== "playlist" && r.lien && <Dehors key="lien" href={r.lien} objet={estCarte(r.lien) ? "lieu" : "lien"} titre={estCarte(r.lien) ? "La carte" : nomSite(r.lien)} />,
  ].filter(Boolean);
  return liens.length ? <div className="ou">{liens}</div> : null;
}

/** Copier la playlist dans son YouTube Music : un toucher, puis la cassette tourne pendant la copie. */
function Importer({ r }: { r: RecoDTO }) {
  const { imports, importer } = useRecos();
  const i = imports[r.id];
  const lien = i?.lien ?? r.importee;
  if (lien) return <Dehors href={lien} objet="cassette" titre="Importée" sous="YouTube Music" />;
  const encours = i?.etat === "en cours";
  return (
    <button type="button" className={encours ? "encours" : undefined} disabled={encours} onClick={() => importer(r.id)}>
      <Objet nom="cassette" />
      <span>
        {encours ? "Import…" : "Importer"}
        <small>{encours && i.total ? `${i.fait} sur ${i.total}` : "YouTube Music"}</small>
      </span>
    </button>
  );
}

const COULEUR: Record<Service, string> = { spotify: "#1ed760", youtube: "#ff3b30", apple: "#ff5c8a" };

/** Les trois services, en galettes. Avec `r` : on part écouter tout de suite, et le choix est gardé. */
export function Services({ r }: { r?: RecoDTO }) {
  const { service, prendreService, ouvrir } = useRecos();
  return (
    <div className={r ? "services" : "services regler"}>
      {SERVICES.map((s) => {
        const galette = <i className="galette" style={{ "--c": COULEUR[s] } as React.CSSProperties} />;
        return r ? (
          <a
            key={s}
            href={lienEcouter(r, s)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              prendreService(s);
              setTimeout(() => ouvrir(null), 60);
            }}
          >
            {galette}
            {NOM_SERVICE[s]}
          </a>
        ) : (
          <button key={s} type="button" aria-pressed={service === s} onClick={() => prendreService(s)}>
            {galette}
            {NOM_SERVICE[s]}
          </button>
        );
      })}
    </div>
  );
}

/** Le haut d'une feuille : son titre et la croix. */
export function HautFeuille({ titre, de, retour }: { titre: string; de?: Id; retour?: () => void }) {
  const { ouvrir } = useRecos();
  return (
    <div className="haut-feuille">
      {retour && (
        <button type="button" className="rond" aria-label="Retour" onClick={retour}>
          <Icone nom="gauche" />
        </button>
      )}
      {de && <Tete de={de} />}
      <h2>{titre}</h2>
      <button type="button" className="rond fermer" aria-label="Fermer" onClick={() => ouvrir(null)}>
        <Icone nom="croix" />
      </button>
    </div>
  );
}

/** Une figurine dit un mot : la fin du fil, une liste vide. */
export function Dialogue({ children, figurine = "gobelin" }: { children: React.ReactNode; figurine?: string }) {
  return (
    <div className="dialogue">
      <p>
        {/* eslint-disable-next-line @next/next/no-img-element -- portrait fixe servi par notre serveur */}
        <img {...portraitNet(figurine, 128)} alt="" className="tete" />
        <span>{children}</span>
      </p>
    </div>
  );
}
