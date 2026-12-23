"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CarteDTO, PaquetDTO } from "@/lib/types";
import { portraitFigurine } from "@/lib/figurines";
import { teinteDe } from "@/components/jungles/couverture";
import { nomCandidat } from "@/components/libelles";
import { imageSite } from "@/lib/images";
import { Carte, DosCarte } from "./Carte";
import { Couverture } from "./Couverture";
import { DetailCarte } from "./Detail";
import { IconeCarte } from "./icones";
import { NomJungles } from "./NomJungles";

/**
 * Un récap en paquet de cartes (maquette validée par le PO le 18/12, `docs/design/recap/v3/`).
 * Téléphone : la carte au centre (on glisse), la main en dessous, Détails (tiroir posé sur la carte), Télécharger, Partager.
 * Ordinateur : la main en grille à gauche, la carte au centre avec ses flèches (et celles du clavier), le détail à droite.
 * Tout est retourné d'office ; seule une carte `nouvelle` arrive face cachée, une fois (retenu sur l'appareil).
 *
 * Les images viennent de notre serveur (`docs/architecture/recap-cartes.md`) : `exportBase` remplace au besoin
 * `/api/editions/<id>/cartes` ; `?tous=1` pour le paquet de tout le monde, `?secrets=1` si on a choisi de montrer ses secrets.
 */
export function Paquet({ paquet, retour, exportBase }: { paquet: PaquetDTO; retour: string; exportBase?: string }) {
  const { cartes } = paquet;
  const n = cartes.length;
  const perso = paquet.source === "recap";
  const cle = `kc-vues:${paquet.editionId}:${paquet.source}`;

  const [i, setI] = useState(0);
  const [vues, setVues] = useState<ReadonlySet<string>>(() => new Set(cartes.filter((c) => !c.nouvelle).map((c) => c.id)));
  const [tiroir, setTiroir] = useState(false);
  const [secrets, setSecrets] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState("");

  const rail = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const feuille = useRef<HTMLDialogElement>(null);
  const boutonDetail = useRef<HTMLButtonElement>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);

  const carte = cartes[i];
  const cachee = (c: CarteDTO) => !c.fermee && !vues.has(c.id);
  const courante = cachee(carte);

  // Les cartes nouvelles déjà retournées sur cet appareil.
  useEffect(() => {
    try {
      const deja = JSON.parse(localStorage.getItem(cle) ?? "[]") as string[];
      if (deja.length) setVues((v) => new Set([...v, ...deja]));
    } catch {}
  }, [cle]);

  const retourner = (c: CarteDTO) => {
    setVues((v) => new Set([...v, c.id]));
    try {
      const deja = new Set(JSON.parse(localStorage.getItem(cle) ?? "[]") as string[]);
      deja.add(c.id);
      localStorage.setItem(cle, JSON.stringify([...deja]));
    } catch {}
  };

  const dire = (m: string) => {
    setMessage(m);
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => setMessage(""), 3400);
  };

  const aller = useCallback(
    (k: number) => {
      const r = rail.current;
      const cible = Math.max(0, Math.min(n - 1, k));
      const place = r?.children[cible] as HTMLElement | undefined;
      if (!r || !place) return;
      const doux = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      r.scrollTo({ left: place.offsetLeft - (r.clientWidth - place.offsetWidth) / 2, behavior: doux ? "smooth" : "auto" });
      setTiroir(false);
      setI(cible);
    },
    [n],
  );

  // Glisser : la carte la plus proche du milieu devient la carte en cours.
  useEffect(() => {
    const r = rail.current;
    if (!r) return;
    let attente: ReturnType<typeof setTimeout>;
    const surDefilement = () => {
      clearTimeout(attente);
      attente = setTimeout(() => {
        const milieu = r.scrollLeft + r.clientWidth / 2;
        let meilleure = 0;
        let ecart = Infinity;
        Array.from(r.children as HTMLCollectionOf<HTMLElement>).forEach((p, k) => {
          const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - milieu);
          if (d < ecart) [ecart, meilleure] = [d, k];
        });
        setI((avant) => {
          if (avant !== meilleure) setTiroir(false);
          return meilleure;
        });
      }, 60);
    };
    r.addEventListener("scroll", surDefilement, { passive: true });
    return () => {
      clearTimeout(attente);
      r.removeEventListener("scroll", surDefilement);
    };
  }, []);

  // Les flèches du clavier changent de carte ; Échap ferme le détail.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (feuille.current?.open || e.altKey || e.ctrlKey || e.metaKey) return;
      const cible = e.target as HTMLElement | null;
      if (cible?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (e.key === "ArrowRight") aller(i + 1);
      else if (e.key === "ArrowLeft") aller(i - 1);
      else if (e.key === "Escape" && tiroir) {
        setTiroir(false);
        boutonDetail.current?.focus();
      }
    };
    addEventListener("keydown", touche);
    return () => removeEventListener("keydown", touche);
  }, [aller, i, tiroir]);

  // La petite carte en cours reste visible dans la main.
  useEffect(() => {
    const m = main.current;
    const mini = m?.children[i] as HTMLElement | undefined;
    if (!m || !mini || m.scrollWidth <= m.clientWidth) return;
    m.scrollTo({ left: mini.offsetLeft - m.clientWidth / 2 + mini.offsetWidth / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [i]);

  const base = exportBase ?? `/api/editions/${encodeURIComponent(paquet.editionId)}/cartes`;
  const adresse = (chemin: string) => {
    const q = new URLSearchParams();
    if (!perso) q.set("tous", "1");
    if (perso && secrets) q.set("secrets", "1");
    const s = q.toString();
    return `${base}/${chemin}${s ? `?${s}` : ""}`;
  };
  const fichier = (c: CarteDTO) => `${c.id}-${paquet.annee}.png`;

  const imageDe = async (c: CarteDTO) => {
    const rep = await fetch(adresse(`${encodeURIComponent(c.id)}/image`));
    if (!rep.ok) throw new Error(String(rep.status));
    return new File([await rep.blob()], fichier(c), { type: "image/png" });
  };
  const enregistrer = (f: File) => {
    const url = URL.createObjectURL(f);
    const a = Object.assign(document.createElement("a"), { href: url, download: f.name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const telecharger = async (c: CarteDTO) => {
    setOccupe(true);
    try {
      enregistrer(await imageDe(c));
      dire(`L'image de « ${c.nom} » est enregistrée.`);
    } catch {
      dire("L'image n'a pas pu être préparée. Réessaie dans un instant.");
    } finally {
      setOccupe(false);
    }
  };

  const partager = async (c: CarteDTO) => {
    setOccupe(true);
    try {
      const f = await imageDe(c);
      if (navigator.canShare?.({ files: [f] })) {
        try {
          await navigator.share({ files: [f], title: c.nom });
        } catch (e) {
          if ((e as Error).name !== "AbortError") enregistrer(f);
        }
      } else {
        enregistrer(f);
        dire(`L'image de « ${c.nom} » est enregistrée.`);
      }
    } catch {
      dire("L'image n'a pas pu être préparée. Réessaie dans un instant.");
    } finally {
      setOccupe(false);
    }
  };

  const toucherCarte = (k: number) => {
    if (k !== i) return aller(k);
    if (cachee(cartes[k])) retourner(cartes[k]);
    else setTiroir(true);
  };

  const boutonDuDetail = () => {
    if (courante) return retourner(carte);
    setTiroir((t) => !t);
  };

  const titreDetail = (c: CarteDTO) => (c.resume ? "Le ticket : tout le détail" : `${c.nom} : tout le détail`);
  const edition = { nomEdition: paquet.nomEdition, annee: paquet.annee, numero: paquet.numero, membre: paquet.membre };
  const bloque = courante || carte.fermee || occupe;
  const lisibles = cartes.filter((c) => !c.fermee).length;

  return (
    <div role="main" className="kc-racine">
      <section className="kc-paquet">
        <header className="kc-entete">
          <Link href={retour} className="rond" aria-label="Retour">
            <IconeCarte nom="gauche" />
          </Link>
          <div>
            <h1 className="cache">
              {perso ? `Mon récap ${paquet.nomEdition} ${paquet.annee}` : `${paquet.nomEdition} ${paquet.annee}, tout le monde`}
            </h1>
            <NomJungles nom={paquet.nomEdition} annee={paquet.annee} numero={paquet.numero} forme="petit" />
            <div className="kc-s">{paquet.sousTitre}</div>
          </div>
          <button type="button" className="bouton second kc-btn kc-icone" aria-label="Tout exporter" onClick={() => feuille.current?.showModal()}>
            <IconeCarte nom="tout" />
            <span className="kc-mot">Tout exporter</span>
          </button>
        </header>

        <div className="kc-scene">
          <button type="button" className="rond kc-fleche kc-g" aria-label="Carte précédente" disabled={i === 0} onClick={() => aller(i - 1)}>
            <IconeCarte nom="gauche" />
          </button>
          <div className="kc-rail" ref={rail} role="region" aria-roledescription="carrousel" aria-label="Paquet de cartes">
            {cartes.map((c, k) => {
              const cach = cachee(c);
              return (
                <div key={c.id} className={`kc-place${cach ? " kc-cachee" : ""}`} role="group" aria-roledescription="carte" aria-label={`${c.nom}, ${k + 1} sur ${n}`}>
                  <div className="kc-flip">
                    <div className="kc-face" aria-hidden={cach || undefined}>
                      <Carte carte={c} edition={edition} cachee={cach} />
                    </div>
                    {c.nouvelle && (
                      <div className="kc-face kc-verso" aria-hidden={!cach || undefined}>
                        <DosCarte edition={edition} />
                      </div>
                    )}
                  </div>
                  <button type="button" className="kc-zone" tabIndex={-1} aria-hidden="true" onClick={() => toucherCarte(k)} />
                  {k === i && !c.fermee && !cach && (
                    <div className={`kc-tiroir${tiroir ? " kc-ouvert" : ""}`} role="dialog" aria-label={titreDetail(c)} aria-hidden={!tiroir}>
                      <header>
                        <h2>{titreDetail(c)}</h2>
                        <button
                          type="button"
                          className="rond"
                          aria-label="Fermer"
                          onClick={() => {
                            setTiroir(false);
                            boutonDetail.current?.focus();
                          }}
                        >
                          <IconeCarte nom="fermer" />
                        </button>
                      </header>
                      <div className="kc-defile">{tiroir && <DetailCarte carte={c} ticket={paquet.ticket} />}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button type="button" className="rond kc-fleche kc-d" aria-label="Carte suivante" disabled={i === n - 1} onClick={() => aller(i + 1)}>
            <IconeCarte nom="droite" />
          </button>
          <div className="kc-etat" role="status">
            {courante ? "Nouvelle carte : touche-la pour la retourner" : ""}
          </div>
        </div>

        <nav className="kc-main" ref={main} aria-label="Les cartes">
          {cartes.map((c, k) => (
            <button key={c.id} type="button" className={`kc-pc${cachee(c) ? " kc-cachee" : ""}`} aria-current={k === i ? "true" : undefined} onClick={() => aller(k)}>
              <span className={`kc-mc kc-${c.fermee ? "nuit" : c.couleur}`} aria-hidden="true">
                <Miniature carte={c} />
              </span>
              <span className="kc-mn">{c.nom}</span>
              {cachee(c) && <span className="kc-nv" aria-label="Nouvelle" role="img" />}
            </button>
          ))}
        </nav>

        <div className="kc-actions">
          {!carte.fermee && (
            <button type="button" ref={boutonDetail} className={`bouton second kc-btn${courante ? "" : " kc-detail-btn"}`} aria-expanded={courante ? undefined : tiroir} onClick={boutonDuDetail}>
              <IconeCarte nom={courante ? "droite" : "detail"} />
              {courante ? "Retourner" : carte.resume ? "Le ticket" : "Détails"}
            </button>
          )}
          <button type="button" className="bouton second kc-btn kc-icone" aria-label="Télécharger" disabled={bloque} onClick={() => telecharger(carte)}>
            <IconeCarte nom="telecharger" />
            <span className="kc-mot">Télécharger</span>
          </button>
          <button type="button" className="bouton kc-btn" disabled={bloque} aria-busy={occupe || undefined} onClick={() => partager(carte)}>
            <IconeCarte nom="partager" />
            Partager
          </button>
        </div>

        <aside className="kc-panneau" aria-label="Le détail">
          {courante ? (
            <>
              <h2>Carte cachée</h2>
              <p className="kc-vide">Retourne-la pour voir ce qu&apos;elle cache.</p>
            </>
          ) : (
            <>
              <h2>{titreDetail(carte)}</h2>
              <DetailCarte carte={carte} ticket={paquet.ticket} />
            </>
          )}
        </aside>
      </section>

      <dialog
        ref={feuille}
        className="kc-feuille"
        aria-labelledby="kc-f-titre"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="kc-fh">
          <h2 id="kc-f-titre">Exporter</h2>
          <button type="button" className="rond" aria-label="Fermer" onClick={() => feuille.current?.close()}>
            <IconeCarte nom="fermer" />
          </button>
        </div>
        <div className="kc-choix">
          <a href={adresse("toutes")} download={`cartes-${paquet.annee}.zip`} onClick={() => feuille.current?.close()}>
            <span className="kc-ic">
              <IconeCarte nom="tout" />
            </span>
            <div>
              <b>Toutes les cartes</b>
              <span>{lisibles} images d&apos;un coup</span>
            </div>
            <IconeCarte nom="droite" className="kc-fl" />
          </a>
          <a href={adresse("ticket/image")} download={`ticket-${paquet.annee}.png`} onClick={() => feuille.current?.close()}>
            <span className="kc-ic">
              <IconeCarte nom="ticket" />
            </span>
            <div>
              <b>Le ticket entier</b>
              <span>Toutes les réponses, une image longue</span>
            </div>
            <IconeCarte nom="droite" className="kc-fl" />
          </a>
          <a href={adresse("pdf")} download={`recap-${paquet.annee}.pdf`} onClick={() => feuille.current?.close()}>
            <span className="kc-ic">
              <IconeCarte nom="pdf" />
            </span>
            <div>
              <b>Tout en PDF</b>
              <span>Les cartes et le ticket, à garder ou imprimer</span>
            </div>
            <IconeCarte nom="droite" className="kc-fl" />
          </a>
        </div>
        {perso && (
          <label className="kc-bascule">
            <div>
              Montrer mes réponses secrètes
              <span>Ton mot et tes prédictions. Cachés sur les images si c&apos;est éteint.</span>
            </div>
            <input type="checkbox" role="switch" checked={secrets} onChange={(e) => setSecrets(e.target.checked)} />
          </label>
        )}
        {!carte.fermee && !courante && (
          <div className="kc-pied-f">
            <button
              type="button"
              className="bouton second large kc-btn"
              onClick={() => {
                feuille.current?.close();
                partager(carte);
              }}
            >
              <IconeCarte nom="partager" />
              Partager seulement « {carte.nom} »
            </button>
          </div>
        )}
      </dialog>

      <div className={`kc-toast${message ? " kc-vu" : ""}`} role="status" aria-live="polite">
        {message}
      </div>
    </div>
  );
}

/** Une carte en petit, dans la main : sa couleur et sa chose phare. */
function Miniature({ carte }: { carte: CarteDTO }) {
  if (carte.fermee) {
    // eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite
    return <img className="kc-m-img" src={imageSite("/awards/cloche-480.webp")} alt="" width={480} height={480} />;
  }
  if (carte.resume) {
    return (
      <span className="kc-six">
        {carte.resume.tuiles.slice(0, 6).map((t) => (
          <i key={t.nom} style={teinteDe(nomCandidat(t.oeuvre.candidat))} />
        ))}
      </span>
    );
  }
  const h = carte.heros;
  if (!h) return null;
  if (h.type === "chiffre") return <b>{h.chiffre}</b>;
  // eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite
  if (h.type === "tete") return <img className="kc-m-img" src={portraitFigurine(h.membre.figurine, 128)} alt="" width={128} height={128} />;
  const o = h.type === "eventail" ? h.oeuvres[0] : h.oeuvre;
  return o ? <Couverture oeuvre={o} mini /> : null;
}
