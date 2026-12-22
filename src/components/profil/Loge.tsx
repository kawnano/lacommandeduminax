"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import type { Apparence } from "@/lib/atelier";
import { surnomDe } from "@/lib/bande";
import { compagnonOffert, essayer, TENUE_VIDE, type Objet, type Rayon, type Tenue as TenuePortee } from "@/lib/bazar";
import { FIGURINE_BASE, figurineDeLaBande, lirePerso } from "@/lib/figurines";
import { chemin, type Cadeau, type CommandeDTO, type ExploitDTO, type ProgressionDTO } from "@/lib/progression";
import type { StatistiquesDTO } from "@/lib/statistiques";
import type { MoiDTO } from "@/lib/types";
import { FigurinePerso } from "@/components/atelier/FigurinePerso";
import { Retour, type Message } from "@/components/comptes/Retour";
import { avancement, Jauge } from "@/components/progression/Niveau";
import { poserCommande, useCommande } from "@/components/progression/magasin";
import { Ami } from "@/components/progression/Scene";
import { Ballon } from "@/components/progression/Vignette";
import { jouerEffet } from "@/components/son/effets";
import { Champ } from "@/components/ui/Champ";
import { Icone } from "@/components/ui/Icone";
import { choisirFigurine, modifierProfil } from "@/server/actions/comptes";
import { porterObjet } from "@/server/progression/actions";
import { Exploits, GrandChiffre, montrer, tailleChiffre, type Sujet } from "./Exploits";
import { Figurine3d } from "./Figurine3d";
import { Tenue, type Place } from "./Tenue";

const VUES = { tenue: "Ma tenue", niveaux: "Mes niveaux", exploits: "Mes exploits", souvenirs: "Mes souvenirs" };
type Vue = keyof typeof VUES;

const Fumees = () => (
  <svg viewBox="0 0 150 63" aria-hidden="true">
    <path d="M2 8Q40-3 75 9Q111-3 148 8V20L142 23Q137 61 108 59Q85 59 80 31Q75 21 70 31Q64 59 42 59Q12 60 8 23L2 19Z" fill="#151923" stroke="#080d15" strokeWidth="2" />
    <path fill="#354355" d="M15 15Q38 8 62 16Q62 49 40 51Q20 51 15 15M88 16Q112 8 135 15Q130 51 110 51Q88 49 88 16" />
    <path stroke="#8191a3" strokeWidth="4" strokeLinecap="round" d="M27 21L40 17M99 22L112 17" />
  </svg>
);
const Planchette = () => (
  <i className="loge-planchette" aria-hidden="true">
    <i />
    <i />
    <i />
  </i>
);

const nomCadeau = (c: Cadeau) => c.titre ?? `${c.minax} Minax`;
/** Le cadeau d'un niveau, dans son rond : des Minax, ou l'enseigne d'un titre. */
const RondCadeau = ({ cadeau }: { cadeau: Cadeau }) => (
  <span className="loge-etape" data-titre={cadeau.titre !== null || undefined} aria-hidden="true">
    {cadeau.titre ? <b>Titre</b> : <span className="piece">M</span>}
  </span>
);

/**
 * Le profil, une loge (maquette validée par le PO, docs/design/navigation/progression.md) : la figurine en grand, le nom, le niveau, et trois
 * portes. Une porte ouvre un seul sujet, à la même place, sans quitter la figurine : à droite sur ordinateur, sous le pouce au téléphone.
 */
export function Loge({
  moi,
  perso,
  noms,
  tampon,
  commande,
  exploits,
  statistiques,
  souvenirs,
}: {
  moi: MoiDTO;
  /** La figurine faite dans l'atelier, s'il y en a une (portée ou non). */
  perso: { id: string; apparence: Apparence } | null;
  /** Rôle de chaque figurine → surnom affiché. */
  noms: Record<string, string>;
  /** Le contrat sur moi a été rempli il y a moins de 7 jours. */
  tampon: boolean;
  commande: CommandeDTO | null;
  exploits: ExploitDTO[];
  /** Parties, victoires, records et temps ; null quand la base ne répond pas. */
  statistiques: StatistiquesDTO | null;
  souvenirs: ReactNode;
}) {
  const c = useCommande(commande);
  const [vue, setVue] = useState<Vue | null>(null);
  const [place, setPlace] = useState<Place>("figurine");
  const [sujet, setSujet] = useState<Sujet>("medailles");
  const [jeu, setJeu] = useState<string | null>(null);
  const [essai, setEssai] = useState<Objet | null>(null);
  const [saut, setSaut] = useState(0);
  const [enCours, demarrer] = useTransition();
  // Ce que l'on choisit se voit tout de suite, sans revenir un instant en arrière pendant l'enregistrement.
  const [figurine, prendreFigurine] = useOptimistic(moi.figurine);
  const [tenue, porterTenue] = useOptimistic<TenuePortee>(c?.tenue ?? TENUE_VIDE);
  const [erreur, setErreur] = useState<Message>(null);
  const [msgNom, setMsgNom] = useState<Message>(null);
  const feuilleNom = useRef<HTMLDialogElement>(null);
  const retour = useRef<HTMLButtonElement>(null);
  const portes = useRef<HTMLDivElement>(null);
  const venuDe = useRef<Vue | null>(null);

  const surnom = (f: string) => (lirePerso(f) ? "La mienne" : f === FIGURINE_BASE ? "Figurine neutre" : (noms[f] ?? surnomDe(f)));

  function ouvrir(v: Vue | null) {
    venuDe.current = vue;
    setPlace("figurine");
    setSujet("medailles");
    setJeu(null);
    setEssai(null);
    setErreur(null);
    setVue(v);
  }
  // Au clavier, on ne se perd pas : sur « Retour » en entrant, sur la porte d'où l'on vient en sortant.
  useEffect(() => {
    if (vue) retour.current?.focus({ preventScroll: true });
    else if (venuDe.current) portes.current?.querySelector<HTMLElement>(`[data-vue=${venuDe.current}]`)?.focus({ preventScroll: true });
  }, [vue]);

  /** Un autre chiffre sous la figurine : elle saute dessus. */
  function regarder(s: Sujet, j: string | null = null) {
    setSujet(s);
    setJeu(j);
    if (s !== "medailles") setSaut((n) => n + 1);
  }
  function prendre(f: string) {
    setErreur(null);
    demarrer(async () => {
      prendreFigurine(f);
      // Le compagnon offert suit sa figurine.
      if (tenue.compagnon === compagnonOffert(figurine)) porterTenue({ ...tenue, compagnon: compagnonOffert(f) });
      const r = await choisirFigurine(f).catch(() => null);
      if (r?.ok) setSaut((n) => n + 1);
      else setErreur({ texte: r?.message ?? "Pas de réseau. Réessaie.", ok: false });
    });
  }
  function porter(rayon: Rayon, id: string | null) {
    setErreur(null);
    setEssai(null);
    demarrer(async () => {
      porterTenue({ ...tenue, [rayon]: id ?? (rayon === "compagnon" ? compagnonOffert(figurine) : null) });
      const r = await porterObjet(rayon, id).catch(() => null);
      if (r?.ok) {
        poserCommande(r.donnees);
        jouerEffet("valider");
      } else setErreur({ texte: r?.message ?? "Pas de réseau. Réessaie.", ok: false });
    });
  }
  function enregistrerNom(f: FormData) {
    demarrer(async () => {
      const r = await modifierProfil({ nomAffiche: String(f.get("nomAffiche") ?? "") });
      setMsgNom(r.ok ? null : { texte: r.message, ok: false });
      if (r.ok) feuilleNom.current?.close();
    });
  }

  const vus = essayer(tenue, essai);
  // La taille du nom suit son mot le plus long ; un nom à rallonge rétrécit aussi, pour tenir en trois lignes.
  const plusLong = Math.max(...moi.nomAffiche.split(/\s+/).map((m) => m.length), Math.ceil(moi.nomAffiche.length / 2.2));
  const p = c?.progression;
  const montre = vue === "exploits" ? montrer(statistiques, sujet, jeu) : null;

  return (
    <section className="loge" data-ouverte={vue ?? undefined} data-chiffre={montre ? "" : undefined} aria-label="Mon profil">
      <div className="loge-estrade">
        <div className="scene" style={montre ? ({ "--n": tailleChiffre(montre.chiffre).toFixed(2) } as CSSProperties) : undefined}>
          <i className="scene-socle" aria-hidden="true" />
          {montre && <GrandChiffre montre={montre} />}
          {vus.aura && <i key={vus.aura} className="aura" data-aura={vus.aura} aria-hidden="true" />}
          {perso && figurine === perso.id ? <FigurinePerso id={perso.id} apparence={perso.apparence} saut={saut} /> : <Figurine3d id={figurineDeLaBande(figurine)} saut={saut} precharger={vue === "tenue" && place === "figurine"} />}
          <Ami figurine={figurine} id={vus.compagnon} />
          {tampon && (
            <span className="loge-tampon" role="img" aria-label="Tamponné : tu t'es fait avoir par un contrat">
              Eu
            </span>
          )}
        </div>
      </div>

      {vue === null ? (
        <div className="loge-identite">
          <div className="loge-nom">
            <h1 style={{ "--mot": plusLong } as CSSProperties}>
              <span className="cache">Mon profil : </span>
              {moi.nomAffiche}
            </h1>
            <button type="button" className="rond" aria-label="Modifier mon nom" onClick={() => feuilleNom.current?.showModal()}>
              <Icone nom="crayon" />
            </button>
          </div>
          {p && <p>{p.titre}</p>}
          <div ref={portes}>
            {p && <Palier p={p} ouvrir={() => ouvrir("niveaux")} />}
            <div className="loge-portes">
              <button type="button" data-vue="tenue" onClick={() => ouvrir("tenue")}>
                <Fumees />
                <b>Ma tenue</b>
              </button>
              <button type="button" data-vue="exploits" onClick={() => ouvrir("exploits")}>
                <Ballon or />
                <b>Exploits</b>
              </button>
              <button type="button" data-vue="souvenirs" onClick={() => ouvrir("souvenirs")}>
                <Planchette />
                <b>Souvenirs</b>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="loge-tiroir" role="region" aria-label={VUES[vue]}>
          <header>
            <button ref={retour} type="button" className="rond" aria-label="Retour au profil" onClick={() => ouvrir(null)}>
              <Icone nom="gauche" />
            </button>
            <h1>{VUES[vue]}</h1>
            {montre && <span>{montre.note}</span>}
            {vue === "tenue" && <span aria-live="polite">{essai?.nom ?? (place === "figurine" ? surnom(figurine) : "")}</span>}
          </header>
          {vue === "tenue" && (
            <Tenue
              figurine={figurine}
              perso={perso?.id ?? null}
              surnom={surnom}
              tenue={tenue}
              possedes={c?.possedes ?? []}
              place={place}
              enCours={enCours}
              changerPlace={(x) => (setPlace(x), setEssai(null))}
              prendre={prendre}
              porter={porter}
              essayer={setEssai}
            />
          )}
          {vue === "niveaux" && p && <Niveaux p={p} />}
          {vue === "exploits" && <Exploits liste={exploits} figurine={figurine} sujet={sujet} montre={montre} avecChiffres={statistiques !== null} changer={(s) => (s !== sujet || jeu) && regarder(s)} choisir={(j) => regarder(sujet, j)} />}
          {vue === "souvenirs" && souvenirs}
          {erreur && <Retour message={erreur} />}
        </div>
      )}

      <dialog ref={feuilleNom} className="feuille" aria-label="Mon nom">
        <header>
          <h2 className="section">Mon nom</h2>
          <button type="button" className="rond" aria-label="Fermer" onClick={() => feuilleNom.current?.close()}>
            <Icone nom="croix" />
          </button>
        </header>
        <form action={enregistrerNom} className="pile">
          <Champ id="nomAffiche" name="nomAffiche" etiquette="Le nom que voient les autres" defaultValue={moi.nomAffiche} maxLength={40} required />
          <button type="submit" className="bouton large" disabled={enCours} aria-busy={enCours}>
            Enregistrer
          </button>
          <Retour message={msgNom} />
        </form>
      </dialog>
    </section>
  );
}

/** Le niveau, ce qu'il manque, et le cadeau au bout de la barre. */
function Palier({ p, ouvrir }: { p: ProgressionDTO; ouvrir: () => void }) {
  const reste = p.palier - p.xp;
  return (
    <button type="button" className="loge-palier" data-vue="niveaux" aria-label={`Niveau ${p.niveau}. Plus que ${reste} XP pour ${nomCadeau(p.cadeau)}. Voir mes niveaux`} title={nomCadeau(p.cadeau)} onClick={ouvrir}>
      <span>
        <b>Niv. {p.niveau}</b>
        <span>Plus que {reste} XP</span>
      </span>
      <Jauge part={avancement(p)} />
      <RondCadeau cadeau={p.cadeau} />
    </button>
  );
}

/** Le chemin part du niveau où l'on est : ce qui est passé n'aide pas à décider. */
function Niveaux({ p }: { p: ProgressionDTO }) {
  return (
    <ol className="loge-chemin" style={{ "--part": `${Math.round(avancement(p) * 100)}%` } as CSSProperties}>
      {chemin(p.niveau).map((c) => (
        <li key={c.niveau} data-etat={c.niveau === p.niveau ? "pris" : c.niveau === p.niveau + 1 ? "ici" : "apres"}>
          <span>
            <RondCadeau cadeau={c} />
            {c.niveau === p.niveau && <Icone nom="coche" />}
          </span>
          <span>
            <small>Niveau {c.niveau}</small>
            <b>{nomCadeau(c)}</b>
            {c.niveau === p.niveau + 1 && <em>Plus que {p.palier - p.xp} XP</em>}
          </span>
        </li>
      ))}
    </ol>
  );
}
