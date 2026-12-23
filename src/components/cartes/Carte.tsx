import type { CSSProperties } from "react";
import type { CarteDTO, HerosCarte, LigneCarte, MarqueCarte, PaquetDTO } from "@/lib/types";
import { FIGURINES, imageBande, portraitFigurine } from "@/lib/figurines";
import { detailCandidat, nomCandidat } from "@/components/libelles";
import { Couverture, estGagnant } from "./Couverture";
import { IconeCarte, Verrou } from "./icones";
import { NomJungles } from "./NomJungles";
import "@/styles/cartes.css";
import { imageSite } from "@/lib/images";

/** Ce qu'une carte prend de son paquet : l'édition (en haut) et qui la signe (en pied). */
export type EditionCarte = Pick<PaquetDTO, "nomEdition" | "annee" | "numero" | "membre">;

const SECRET = "Secret";
const TETES_TOUS = FIGURINES.slice(0, 3);

function Badge({ marque }: { marque: MarqueCarte | null | undefined }) {
  if (!marque) return null;
  return <span className={`kc-badge${marque.or ? " kc-or" : ""}`}>{marque.texte}</span>;
}

function Ligne({ ligne, cacher }: { ligne: LigneCarte; cacher: boolean }) {
  const masque = cacher && ligne.secret;
  const nom = masque ? SECRET : (ligne.texte ?? (ligne.oeuvre ? nomCandidat(ligne.oeuvre.candidat) : ""));
  return (
    <li data-secret={ligne.secret ? "" : undefined}>
      {ligne.oeuvre && !masque ? (
        <Couverture oeuvre={ligne.oeuvre} mini />
      ) : (
        <span className="kc-sans">
          <IconeCarte nom={ligne.secret ? "verrou" : "texte"} />
        </span>
      )}
      <div>
        <div className="kc-llib">
          {ligne.libelle}
          {ligne.secret && (
            <>
              {" "}
              <Verrou />
              <span className="cache">, réponse secrète</span>
            </>
          )}
        </div>
        <div className="kc-lnom">{nom}</div>
      </div>
      {!masque && <Badge marque={ligne.marque ?? ligne.oeuvre?.marque} />}
    </li>
  );
}

function Heros({ heros }: { heros: HerosCarte }) {
  switch (heros.type) {
    case "chiffre":
      return (
        <div>
          <div className="kc-lib">{heros.libelle}</div>
          <div className="kc-chiffre">
            {heros.chiffre}
            <small>{heros.sur}</small>
          </div>
          {heros.sous && <div className="kc-hsous">{heros.sous}</div>}
        </div>
      );
    case "tete":
      return (
        <div className="kc-teteh">
          {/* eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite */}
          <img src={portraitFigurine(heros.membre.figurine, 256)} alt="" width={256} height={256} />
          <div>
            <div className="kc-lib">{heros.libelle}</div>
            <p className="kc-hnom">{heros.titre}</p>
            {heros.sous && <div className="kc-hsous">{heros.sous}</div>}
          </div>
        </div>
      );
    case "eventail": {
      const vus = heros.oeuvres.slice(0, 5);
      const n = vus.length;
      const pas = n > 1 ? Math.min(62, (n - 1) * 18) / (n - 1) : 0;
      const decale = n > 1 && n < 4 ? (62 - (n - 1) * 18) / 2 : 0;
      const noms = heros.oeuvres.slice(0, 2).map((o) => nomCandidat(o.candidat));
      return (
        <div>
          <div className="kc-eventail" aria-hidden="true">
            {vus.map((o, k) => {
              const milieu = (n - 1) / 2;
              const style: CSSProperties = { left: `${n === 1 ? 40 : 4 + k * pas + decale}%`, transform: `rotate(${(k - milieu) * 6}deg)`, zIndex: 10 - Math.abs(k - milieu) };
              return <Couverture key={o.candidat.cle} oeuvre={o} style={style} />;
            })}
          </div>
          <div className="kc-evtxt">
            <div>
              <div className="kc-lib">{heros.libelle}</div>
              <p className="kc-hnom">{noms.join(", ")}</p>
            </div>
            <span className="kc-compte">
              {heros.oeuvres.length}
              <span className="cache"> propositions</span>
            </span>
          </div>
        </div>
      );
    }
    case "oeuvre": {
      const o = heros.oeuvre;
      const sousTitre = detailCandidat(o.candidat);
      return (
        <div className={`kc-heros kc-f-${o.forme}`}>
          <Couverture oeuvre={o} />
          <div>
            <div className="kc-lib">{heros.libelle}</div>
            <p className="kc-hnom">{nomCandidat(o.candidat)}</p>
            {heros.sous ? <div className="kc-hsous">{heros.sous}</div> : sousTitre && <div className="kc-hsous">{sousTitre}</div>}
            {estGagnant(o.marque) ? <span className="cache">, {o.marque!.texte}</span> : <Badge marque={o.marque} />}
          </div>
        </div>
      );
    }
  }
}

/** Un pseudo long s'écrit plus petit (1 à 3) pour tenir dans le pied ; au-delà de 22 signes, il est coupé. */
function longueurNom(nom: string): number | undefined {
  const n = [...nom].length;
  return n <= 11 ? undefined : n <= 15 ? 1 : n <= 19 ? 2 : 3;
}

function Pied({ edition }: { edition: EditionCarte }) {
  const m = edition.membre;
  return (
    <div className="kc-pied" data-pied="">
      {m ? (
        // eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite
        <img src={portraitFigurine(m.figurine, 128)} alt="" width={128} height={128} />
      ) : (
        <span className="kc-tetes">
          {TETES_TOUS.map((t) => (
            // eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite
            <img key={t} src={imageBande(`/bande/tetes/${t}.webp`)} alt="" width={64} height={64} />
          ))}
        </span>
      )}
      <b className="kc-qui" data-long={longueurNom(m ? m.nomAffiche : "Tout le monde")}>
        {m ? m.nomAffiche : "Tout le monde"}
      </b>
      <span className="kc-signe">La Commande du Minax</span>
    </div>
  );
}

function Haut({ edition }: { edition: EditionCarte }) {
  return (
    <div className="kc-haut">
      <NomJungles nom={edition.nomEdition} annee={edition.annee} numero={edition.numero} forme="carte" data />
    </div>
  );
}

/**
 * Une carte du récap, au format 4:5 (maquette validée par le PO le 18/12) : en haut The Jungles (une seule fois),
 * le grand titre, le héros, trois lignes au plus, et en pied la figurine et le pseudo.
 * Elle se dimensionne seule, d'après sa largeur : posez-la dans un conteneur de la largeur voulue.
 * `cacherSecrets` : les réponses secrètes deviennent « Secret » (pour une image partagée, si on n'a pas choisi de les montrer).
 * `cachee` : la carte est face cachée dans le paquet (repère pour les tests).
 */
export function Carte({ carte, edition, cacherSecrets = false, cachee = false }: { carte: CarteDTO; edition: EditionCarte; cacherSecrets?: boolean; cachee?: boolean }) {
  const data = { "data-carte": carte.id, "data-cachee": cachee ? "" : undefined };

  if (carte.fermee) {
    return (
      <article className="kc-carte kc-nuit kc-fermee" {...data} data-fermee="">
        <div className="kc-in">
          <Haut edition={edition} />
          {/* eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite */}
          <img className="kc-cloche" src={imageSite("/awards/cloche-480.webp")} alt="" width={480} height={480} />
          <h3 className="kc-titre">{carte.titre}</h3>
          <p>Les gagnants et tes points communs avec les autres arrivent après la cérémonie.</p>
        </div>
      </article>
    );
  }

  const r = carte.resume;
  return (
    <article className={`kc-carte kc-${carte.couleur}`} {...data}>
      <div className="kc-in">
        <Haut edition={edition} />
        <div className="kc-corps">
          <h3 className="kc-titre">{carte.titre}</h3>
          {r ? (
            <>
              <div className="kc-gligne">
                {r.note && (
                  <div className="kc-chiffre">
                    {r.note}
                    <small>{r.sur}</small>
                  </div>
                )}
                {r.mot && (
                  <div className="kc-gmot" data-secret={r.mot.secret ? "" : undefined}>
                    <span className="kc-lib">
                      {r.mot.libelle}
                      {r.mot.secret && (
                        <>
                          {" "}
                          <Verrou />
                          <span className="cache">, réponse secrète</span>
                        </>
                      )}
                    </span>
                    {cacherSecrets && r.mot.secret ? SECRET : r.mot.texte}
                  </div>
                )}
              </div>
              <ul className="kc-tuiles">
                {r.tuiles.map((t) => (
                  <li key={t.nom}>
                    <Couverture oeuvre={t.oeuvre} carre />
                    <div className="kc-lib">{t.nom}</div>
                  </li>
                ))}
              </ul>
              <ul className="kc-stats">
                {r.chiffres.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              {carte.heros && <Heros heros={carte.heros} />}
              {carte.mots && (
                <div>
                  <div className="kc-lib">{carte.mots.libelle}</div>
                  <ul className="kc-mots">
                    {carte.mots.mots.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
              {carte.lignes.length > 0 && (
                <ul className="kc-lignes">
                  {carte.lignes.slice(0, 3).map((l, k) => (
                    <Ligne key={k} ligne={l} cacher={cacherSecrets} />
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <Pied edition={edition} />
      </div>
    </article>
  );
}

/** Le dos d'une carte pas encore retournée (« Toi et les autres », la première fois). */
export function DosCarte({ edition }: { edition: EditionCarte }) {
  return (
    <div className="kc-carte kc-dos">
      <div className="kc-in">
        {/* eslint-disable-next-line @next/next/no-img-element -- image du site, déjà réduite */}
        <img className="kc-cloche" src={imageSite("/awards/cloche-480.webp")} alt="" width={480} height={480} />
        <NomJungles nom={edition.nomEdition} annee={edition.annee} numero={edition.numero} forme="dos" />
        <div className="kc-nv-dos">Nouvelle carte</div>
        <div className="kc-aide">Touche pour la retourner</div>
      </div>
    </div>
  );
}
