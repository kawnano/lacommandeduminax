"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres et affiches relayées par notre serveur */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as EvenementPointeur } from "react";
import {
  CHOIX_INDICE,
  CHOIX_POSE,
  CHOIX_TOURS,
  LONGUEUR_BOUT,
  LONGUEUR_INDICE,
  MAX_JOUEURS,
  MIN_JOUEURS,
  texteSecondes,
  type Geste,
  type Indice,
  type JoueurVue,
  type Reglages,
  type VueSalon,
} from "@/lib/balance";
import { Nom, Sigle, Tete, teinte } from "@/components/jeux/marque";
import { sigles } from "@/lib/joueurs";
import { FIGURINES, imageBande, portraitFigurine, portraitNet } from "@/lib/figurines";
import { BoutonAide, FeuilleAide } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { Bilan, BoutonQuitter, CadreSalon, CodeSalon, EcranQui, LancerOuAttendre, LigneReglages, Places, Rejouer, SurAccueil, flechesChoix } from "@/components/jeux/salon";
import { SalonFerme } from "@/components/jeux/SalonFerme";
import { TYPES_CHERCHABLES } from "@/lib/tierlist";
import type { Resultat } from "@/lib/types";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { BoutonReglages } from "@/components/site/Reglages";
import { Cadran, type TeteCadran } from "./Cadran";
import { useSonsSalon, useTicFinal } from "./sons";
import { useAmbiance } from "@/components/son/useAmbiance";
import { useMouvementsReduits } from "@/components/ui/useMouvementsReduits";
import { DemoBalance } from "./DemoBalance";
import { Poste } from "./Poste";
import { deroule } from "./poste/horloge";
import { creerLien, type Lien } from "./poste/lien";

type Compte = { nom: string; figurine: string } | null;
type Reponse = Resultat<{ moi?: string }>;

async function envoyer(code: string, geste: Geste): Promise<Reponse> {
  try {
    const r = await fetch(`/api/salons/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geste) });
    return (await r.json()) as Reponse;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Réseau coupé. Réessaie." };
  }
}

/**
 * Un salon de La balance (docs/briefs/la-balance.md). Rejoindre, puis tout arrive par le flux du serveur (SSE) :
 * l'écran ne fait qu'afficher la vue reçue et envoyer les gestes. Plein écran, jamais de défilement pour jouer.
 */
export function Salon({ code, compte, present, noms }: { code: string; compte: Compte; present: boolean; noms: Record<string, string> }) {
  const [rejoint, setRejoint] = useState(present);
  const [vue, setVue] = useState<VueSalon | null>(null);
  const [ferme, setFerme] = useState(false);
  /** Plus une place : on le dit, au lieu d'attendre pour rien. */
  const [complet, setComplet] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const decalage = useRef(0);
  const calme = useMouvementsReduits();
  /** Le poste de police en 3D, tant que l'appareil suit ; sinon la même partie à plat. */
  const [relief, setRelief] = useState(true);
  const [lien] = useState(creerLien);
  useSonsSalon(vue, relief);
  useAmbiance("balance");

  // Un membre connecté rejoint tout seul, avec son nom et sa figurine.
  useEffect(() => {
    if (rejoint || !compte || ferme) return;
    void envoyer(code, { type: "rejoindre" }).then((r) => (r.ok ? setRejoint(true) : r.erreur === "INTROUVABLE" ? setFerme(true) : r.erreur === "INTERDIT" ? setComplet(true) : setErreur(r.message)));
  }, [code, compte, rejoint, ferme]);

  useEffect(() => {
    if (!rejoint) return;
    const flux = new EventSource(`/api/salons/${code}/flux`);
    flux.onmessage = (e) => {
      const v = JSON.parse(e.data) as VueSalon;
      decalage.current = v.maintenant - Date.now();
      setVue(v);
    };
    flux.onerror = () => {
      if (flux.readyState === EventSource.CLOSED) setFerme(true);
    };
    return () => flux.close();
  }, [code, rejoint]);

  const agir = useCallback(
    async (g: Geste) => {
      const r = await envoyer(code, g);
      if (!r.ok) {
        if (r.erreur === "INTROUVABLE") setFerme(true);
        else if (g.type !== "bouger") setErreur(r.message);
      } else setErreur(null);
      return r;
    },
    [code],
  );

  let ecran: React.ReactNode;
  if (ferme || complet) ecran = <SalonFerme raison={!ferme ? "complet" : vue ? "fini" : "inconnu"} code={code} nouveau="/jouer" texte="Nouveau salon" />;
  else if (!rejoint) ecran = compte ? <Attendre /> : <Rejoindre code={code} onRejoint={() => setRejoint(true)} onFerme={() => setFerme(true)} onComplet={() => setComplet(true)} />;
  else if (!vue) ecran = <Attendre />;
  else if (vue.phase === "attente") ecran = <Lobby vue={vue} agir={agir} />;
  else if (vue.phase === "fin") ecran = <Fin vue={vue} agir={agir} relief={relief} />;
  else ecran = <Partie vue={vue} agir={agir} noms={noms} decalage={decalage} lien={relief ? lien : null} calme={calme} />;
  const auPoste = relief && rejoint && !ferme && vue !== null && vue.phase !== "attente";

  return (
    <div className="bl-plein bp" data-relief={auPoste ? "" : undefined} onKeyDown={flechesChoix}>
      {auPoste && <Poste vue={vue} noms={noms} lien={lien} calme={calme} surPanne={() => setRelief(false)} />}
      {ecran}
      {erreur && (
        <div className="bl-erreur" role="alert">
          <MessageErreur texte={erreur} />
          <button type="button" className="rond" onClick={() => setErreur(null)} aria-label="Fermer">
            <Icone nom="croix" />
          </button>
        </div>
      )}
    </div>
  );
}

function Attendre() {
  return (
    <div className="bl-centre" aria-busy="true">
      <span className="bl-points-attente" />
    </div>
  );
}

function Quitter({ agir, enPartie }: { agir?: (g: Geste) => Promise<Reponse>; enPartie?: boolean }) {
  const router = useRouter();
  // Comment jouer et les réglages (son, apparence) restent à portée, à côté de la sortie ; en partie, les têtes prennent la place de l'aide.
  return (
    <span className="bl-coin">
      {!enPartie && (
        <BoutonAide className="bl-rond" classeFeuille="bp">
          <FicheJeu fiche={FICHES.balance} />
        </BoutonAide>
      )}
      <BoutonReglages className="bl-rond" />
      <BoutonQuitter
        libelle="Quitter le salon"
        question="Quitter la partie ?"
        texte="Tu perds tes points."
        enPartie={enPartie}
        classeFeuille="bp"
        quitter={async () => {
          if (agir) await agir({ type: "quitter" });
          router.push("/jeux");
        }}
      />
    </span>
  );
}

// --- Qui es-tu ? (sans compte) ---------------------------------------------------------------

function Rejoindre({ code, onRejoint, onFerme, onComplet }: { code: string; onRejoint: () => void; onFerme: () => void; onComplet: () => void }) {
  return (
    <EcranQui
      jeu="La balance"
      coin={<Quitter />}
      demo={<DemoBalance />}
      entrer={async (pseudo, figurine) => {
        const r = await envoyer(code, { type: "rejoindre", pseudo, figurine });
        if (r.ok) {
          onRejoint();
          return { ok: true };
        }
        if (r.erreur === "INTROUVABLE") onFerme();
        if (r.erreur === "INTERDIT") onComplet();
        return { ok: false, message: r.message };
      }}
    />
  );
}

// --- Le salon avant la partie -----------------------------------------------------------------

const SECONDES = (n: number) => (n ? `${n} s` : "Sans");

function Choix<T extends string | number | boolean>({
  nom,
  options,
  valeur,
  libelle,
  actif,
  onChoisir,
}: {
  nom: string;
  options: readonly T[];
  valeur: T;
  libelle: (v: T) => string;
  actif: boolean;
  onChoisir: (v: T) => void;
}) {
  return (
    <div className="bl-reglage">
      <span>{nom}</span>
      <div className="bl-segments" role="radiogroup" aria-label={nom}>
        {options.map((o) => (
          <button key={String(o)} type="button" role="radio" aria-checked={o === valeur} disabled={!actif && o !== valeur} onClick={() => actif && onChoisir(o)}>
            {libelle(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Lobby({ vue, agir }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse> }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const hote = !!moi?.hote;
  const r = vue.reglages;
  const enLigne = vue.joueurs.filter((j) => j.enLigne).length;
  const [feuille, setFeuille] = useState<"reglages" | "cartes" | null>(null);

  return (
    <CadreSalon
      jeu="La balance"
      etiquette="Salon"
      className="bl-salon"
      coin={<Quitter agir={agir} />}
      demo={<DemoBalance />}
      bas={<LancerOuAttendre hote={hote} nomHote={vue.joueurs.find((j) => j.hote)?.nom} pret={enLigne >= MIN_JOUEURS} onLancer={() => agir({ type: "lancer" })} />}
    >
      <CodeSalon code={vue.code} jeu="La balance" />
      <Places joueurs={vue.joueurs} max={MAX_JOUEURS} moi={vue.moi} />
      <LigneReglages onOuvrir={() => setFeuille("reglages")}>
        <span>
          {r.tours} {r.tours > 1 ? "tours" : "tour"} · Poser {SECONDES(r.tempsPose)}
        </span>
      </LigneReglages>
      <FeuilleAide ouverte={feuille === "reglages"} surFermer={() => setFeuille((f) => (f === "reglages" ? null : f))} titre="Réglages" className="bp bl-feuille-reglages">
        <ReglagesBalance vue={vue} agir={agir} hote={hote} onCartes={() => setFeuille("cartes")} />
      </FeuilleAide>
      {feuille === "cartes" && <CartesPerso vue={vue} agir={agir} onFermer={() => setFeuille("reglages")} />}
    </CadreSalon>
  );
}

/** Les réglages, dans la feuille : seul l'hôte les change, tout le monde les voit. */
function ReglagesBalance({ vue, agir, hote, onCartes }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; hote: boolean; onCartes: () => void }) {
  const r = vue.reglages;
  const regler = (p: Partial<Reglages>) => void agir({ type: "regler", reglages: p });
  return (
    <div className="bl-reglages">
      <Choix nom="Tours" options={CHOIX_TOURS} valeur={r.tours} libelle={(v) => `${v}`} actif={hote} onChoisir={(v) => regler({ tours: v })} />
      <Choix nom="Indice" options={CHOIX_INDICE} valeur={r.tempsIndice} libelle={SECONDES} actif={hote} onChoisir={(v) => regler({ tempsIndice: v })} />
      <Choix nom="Poser" options={CHOIX_POSE} valeur={r.tempsPose} libelle={SECONDES} actif={hote} onChoisir={(v) => regler({ tempsPose: v })} />
      <Choix
        nom="Têtes"
        options={["cachees", "visibles"] as const}
        valeur={r.tetes}
        libelle={(v) => (v === "cachees" ? "Cachées" : "Visibles")}
        actif={hote}
        onChoisir={(v) => regler({ tetes: v })}
      />
      <div className="bl-reglage">
        <span>Cartes</span>
        <div className="bl-paquets">
          <button type="button" aria-pressed={r.classiques} disabled={!hote} onClick={() => regler({ classiques: !r.classiques })}>
            Classiques <small>{vue.paquets.classiques}</small>
          </button>
          <button type="button" aria-pressed={r.nosCartes} disabled={!hote} onClick={() => regler({ nosCartes: !r.nosCartes })}>
            Nos cartes <small>{vue.paquets.nosCartes}</small>
          </button>
          <button type="button" className="bl-ajouter" onClick={onCartes} aria-label="Cartes perso">
            <Icone nom="plus" />
            {vue.ajoutees.length > 0 && <small>{vue.ajoutees.length}</small>}
          </button>
        </div>
      </div>
      <SurAccueil code={vue.code} hote={hote} className="bl-reglage" />
    </div>
  );
}

function CartesPerso({ vue, agir, onFermer }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; onFermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [gauche, setGauche] = useState("");
  const [droite, setDroite] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="feuille bp bl-feuille" onClose={onFermer} aria-labelledby="bl-cartes-titre">
      <header>
        <h2 id="bl-cartes-titre">Cartes perso</h2>
        <button type="button" className="bl-rond" onClick={() => ref.current?.close()} aria-label="Fermer">
          <Icone nom="croix" />
        </button>
      </header>
      <form
        className="bl-nouvelle"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await agir({ type: "carte", gauche: gauche.trim(), droite: droite.trim() });
          if (r.ok) {
            setGauche("");
            setDroite("");
          }
        }}
      >
        <input className="saisie" value={gauche} onChange={(e) => setGauche(e.target.value)} maxLength={LONGUEUR_BOUT} placeholder="Un bout" aria-label="Bout gauche" required />
        <input className="saisie" value={droite} onChange={(e) => setDroite(e.target.value)} maxLength={LONGUEUR_BOUT} placeholder="L'autre bout" aria-label="Bout droit" required />
        <button type="submit" className="bouton" disabled={!gauche.trim() || !droite.trim()}>
          Ajouter
        </button>
      </form>
      <ul className="bl-ajoutees">
        {vue.ajoutees.map((c) => (
          <li key={c.id}>
            <span>
              <b>{c.gauche}</b>
              <i aria-hidden="true" />
              <b>{c.droite}</b>
            </span>
            <small>{c.par}</small>
            {c.peutRetirer && (
              <button type="button" className="bl-rond" aria-label={`Retirer ${c.gauche} / ${c.droite}`} onClick={() => void agir({ type: "retirerCarte", id: c.id })}>
                <Icone nom="poubelle" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </dialog>
  );
}

// --- La partie --------------------------------------------------------------------------------

function useMaintenant(actif: boolean, decalage: React.RefObject<number>) {
  const [t, setT] = useState(() => Date.now() + decalage.current);
  useEffect(() => {
    if (!actif) return;
    const i = setInterval(() => setT(Date.now() + decalage.current), 250);
    return () => clearInterval(i);
  }, [actif, decalage]);
  return t;
}

function Minuteur({ finLe, duree, decalage }: { finLe: number | null; duree: number; decalage: React.RefObject<number> }) {
  const maintenant = useMaintenant(finLe !== null, decalage);
  const reste = finLe === null ? 0 : Math.max(0, (finLe - maintenant) / 1000);
  useTicFinal(finLe === null || !duree ? null : Math.ceil(reste));
  if (finLe === null || !duree) return null;
  const part = Math.min(100, (reste / duree) * 100);
  return (
    <div className="bl-minuteur" role="timer" aria-label={`${Math.ceil(reste)} secondes`} data-presse={reste <= 5 ? "" : undefined} style={{ "--part": `${part}%` } as React.CSSProperties}>
      <span>{texteSecondes(reste)}</span>
    </div>
  );
}

/** `scores` : cachés jusqu'à la fin de la révélation, on montre ceux d'avant la manche. */
function Joueurs({ vue, agir, scores }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; scores: boolean }) {
  const m = vue.manche!;
  const score = (j: JoueurVue) => (scores ? j.score : j.score - (j.points ?? 0));
  return (
    <div className="bl-haut bl-bande">
      <span className="bl-manche">
        {m.numero}/{m.total}
      </span>
      <ol aria-label="Scores">
        {vue.joueurs.map((j) => (
          <li
            key={j.id}
            data-balance={j.id === m.balanceId ? "" : undefined}
            data-moi={j.id === vue.moi ? "" : undefined}
            data-pose={j.pose ? "" : undefined}
            data-hors={j.enLigne ? undefined : ""}
            aria-label={`${j.nom} : ${score(j)}`}
          >
            <img className="mq-portrait" {...portraitNet(j.figurine, 128)} alt="" style={teinte(j.couleur)} />
            <Sigle joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
            <b>{score(j)}</b>
            {j.pose && (
              <i className="bl-pose" aria-hidden="true">
                <Icone nom="coche" />
              </i>
            )}
          </li>
        ))}
      </ol>
      <Quitter agir={agir} enPartie />
    </div>
  );
}

function Bulle({ vue, indice, balance, noms }: { vue: VueSalon; indice: Indice | null; balance: JoueurVue | undefined; noms: Record<string, string> }) {
  return (
    <div className="bl-bulle-ligne">
      {balance && <Tete className="bl-balance" joueurs={vue.joueurs} id={balance.id} moi={vue.moi} />}
      <div className="bl-bulle" data-vide={indice ? undefined : ""}>
        {!indice && <span className="bl-points-attente" aria-label="La balance réfléchit" />}
        {indice?.genre === "mot" && <span>{indice.texte}</span>}
        {indice?.genre === "membre" && (
          <span className="bl-indice-membre">
            <img {...portraitNet(indice.figurine, 128)} alt="" />
            {noms[indice.figurine] ?? indice.figurine}
          </span>
        )}
        {indice?.genre === "oeuvre" && (
          <span className="bl-indice-oeuvre">
            {indice.image && <img src={indice.image} alt="" />}
            {indice.titre}
          </span>
        )}
      </div>
    </div>
  );
}

function Bouts({ vue }: { vue: VueSalon }) {
  const c = vue.manche!.carte;
  return (
    <div className="bl-bouts">
      <p>{c.gauche}</p>
      <p>{c.droite}</p>
    </div>
  );
}

type Historique = { numero: number; gauche: string; droite: string; indice: Indice | null; balance: string; gagnant: string | null };

/**
 * Vrai quand le résultat de la manche peut s'afficher : à plat, tout de suite ; au poste, quand l'aiguille s'est arrêtée. L'attente est
 * comptée ici, pas dans la scène : si elle s'arrête en route, la partie continue.
 */
function useDevoile(vue: VueSalon, suspense: boolean): boolean {
  const m = vue.manche!;
  const revele = vue.phase === "revele";
  // Arrivé en pleine révélation (page rechargée) : pas de suspense, elle est déjà passée.
  const [vus, setVus] = useState(() => (revele ? m.numero : 0));
  const tetes = vue.joueurs.filter((j) => m.devins.includes(j.id) && j.position !== null).length;
  const attente = deroule(tetes, m.passee).fini;
  useEffect(() => {
    if (!revele || !suspense || vus === m.numero) return;
    const t = setTimeout(() => setVus(m.numero), attente * 1000);
    return () => clearTimeout(t);
  }, [revele, suspense, vus, m.numero, attente]);
  return !suspense || !revele || vus === m.numero;
}

/** `lien` : la partie se joue au poste, en 3D ; null : à plat. */
function Partie({ vue, agir, noms, decalage, lien, calme }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; noms: Record<string, string>; decalage: React.RefObject<number>; lien: Lien | null; calme: boolean }) {
  const m = vue.manche!;
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const hote = !!moi?.hote;
  const balance = vue.joueurs.find((j) => j.id === m.balanceId);
  const jeSuisBalance = m.balanceId === vue.moi;
  const jeDevine = m.devins.includes(vue.moi);
  const devoile = useDevoile(vue, !!lien && !calme);
  const [historique, setHistorique] = useState<Historique[]>([]);

  // Les manches passées, pour la colonne de gauche sur ordinateur (ajoutées pendant le rendu, une fois par manche révélée).
  if (vue.phase === "revele" && devoile && !historique.some((x) => x.numero === m.numero)) {
    const meilleur = vue.joueurs.filter((j) => m.devins.includes(j.id) && (j.points ?? 0) > 0).sort((a, b) => (b.points ?? 0) - (a.points ?? 0))[0];
    setHistorique((h) =>
      [{ numero: m.numero, gauche: m.carte.gauche, droite: m.carte.droite, indice: m.indice, balance: m.balanceId, gagnant: meilleur?.id ?? null }, ...h].slice(0, 4),
    );
  }

  const duree = vue.phase === "indice" ? vue.reglages.tempsIndice : vue.reglages.tempsPose;

  return (
    <div className="bl-ecran bl-partie" data-phase={vue.phase}>
      <Joueurs vue={vue} agir={agir} scores={devoile} />
      <aside className="bl-manches" aria-label="Manches jouées">
        {historique.map((h) => (
          <div key={h.numero}>
            <p>
              {h.gauche} · {h.droite}
            </p>
            <span>
              <Tete joueurs={vue.joueurs} id={h.balance} moi={vue.moi} />
              <b>{h.indice?.genre === "mot" ? h.indice.texte : h.indice?.genre === "membre" ? (noms[h.indice.figurine] ?? h.indice.figurine) : (h.indice?.titre ?? "")}</b>
            </span>
            {h.gagnant && <Tete className="bl-gagnant" joueurs={vue.joueurs} id={h.gagnant} moi={vue.moi} />}
          </div>
        ))}
      </aside>
      {!lien && balance && FIGURINES.includes(balance.figurine) && <img className="bl-grande-balance" src={imageBande(`/bande/animateur/${balance.figurine}-l.webp`)} alt="" aria-hidden="true" />}
      {vue.phase === "indice" && jeSuisBalance ? (
        <DonnerIndice vue={vue} agir={agir} noms={noms} decalage={decalage} duree={duree} relief={!!lien} />
      ) : vue.phase === "poser" && jeDevine ? (
        <Poser vue={vue} agir={agir} noms={noms} decalage={decalage} duree={duree} hote={hote} lien={lien} />
      ) : (
        <Regarder vue={vue} agir={agir} noms={noms} decalage={decalage} duree={duree} hote={hote} relief={!!lien} devoile={devoile} />
      )}
    </div>
  );
}

function tetesDe(vue: VueSalon, sauf?: string): TeteCadran[] {
  const courts = sigles(vue.joueurs);
  return vue.joueurs.flatMap((j) =>
    j.position === null || j.id === sauf
      ? []
      : [{ id: j.id, figurine: j.figurine, nom: j.nom, couleur: j.couleur, sigle: j.id === vue.moi ? "TOI" : (courts.get(j.id) ?? ""), position: j.position, points: j.points, moi: j.id === vue.moi }],
  );
}

/** La place du cadran, qui se dessine derrière, dans la scène : ce qu'il montre est dit aux lecteurs d'écran. */
const AuPoste = ({ libelle }: { libelle: string }) => <div className="bp-libre" role="img" aria-label={libelle} />;

/** La balance donne son indice : elle seule voit la cible. */
function DonnerIndice({ vue, agir, noms, decalage, duree, relief }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; noms: Record<string, string>; decalage: React.RefObject<number>; duree: number; relief: boolean }) {
  const m = vue.manche!;
  const [genre, setGenre] = useState<Indice["genre"]>("mot");
  const [mot, setMot] = useState("");
  const [membre, setMembre] = useState<string | null>(null);
  const [oeuvre, setOeuvre] = useState<{ titre: string; image: string | null } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const indice: Indice | null =
    genre === "mot" ? (mot.trim() ? { genre, texte: mot.trim() } : null) : genre === "membre" ? (membre ? { genre, figurine: membre } : null) : oeuvre ? { genre, ...oeuvre } : null;
  return (
    <>
      <div className="bl-milieu">
        <span className="bl-secret">
          <Icone nom="cadenas" />
          Toi seul
        </span>
        {relief ? (
          <AuPoste libelle={`La cible est à ${Math.round(m.cible ?? 0)} sur 100`} />
        ) : (
          <div className="bl-zone">
            <Cadran cible={m.cible} tetes={[]} aiguille={null} libelle={`La cible est à ${Math.round(m.cible ?? 0)} sur 100`} />
          </div>
        )}
        <Bouts vue={vue} />
      </div>
      <form
        className="bl-indice"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!indice) return;
          setEnvoi(true);
          await agir({ type: "indice", indice });
          setEnvoi(false);
        }}
      >
        <div className="bl-segments bl-genres" role="radiogroup" aria-label="Sorte d'indice">
          {(
            [
              ["mot", "Un mot"],
              ["membre", "Un membre"],
              ["oeuvre", "Une œuvre"],
            ] as const
          ).map(([g, t]) => (
            <button key={g} type="button" role="radio" aria-checked={genre === g} onClick={() => setGenre(g)}>
              {t}
            </button>
          ))}
        </div>
        <div className="bl-saisie-indice">
          {genre === "mot" && (
            <input className="saisie" value={mot} onChange={(e) => setMot(e.target.value)} maxLength={LONGUEUR_INDICE} placeholder="Ton indice" aria-label="Ton indice" autoFocus />
          )}
          {genre === "membre" && (
            <div className="bl-membres" role="radiogroup" aria-label="Un membre">
              {FIGURINES.map((f) => (
                <button key={f} type="button" role="radio" aria-checked={membre === f} aria-label={noms[f] ?? f} onClick={() => setMembre(f)}>
                  <img {...portraitNet(f, 128)} alt="" />
                </button>
              ))}
            </div>
          )}
          {genre === "oeuvre" && <ChercherOeuvre choisie={oeuvre} onChoisir={setOeuvre} />}
        </div>
        <div className="bl-bas">
          <Minuteur finLe={m.finLe} duree={duree} decalage={decalage} />
          <button type="submit" className="bouton large" disabled={!indice} aria-busy={envoi}>
            Balancer
          </button>
        </div>
      </form>
    </>
  );
}

const NOMS_TYPES: Record<(typeof TYPES_CHERCHABLES)[number], string> = { film: "Film", album: "Son", anime: "Anime", jeu: "Jeu", livre: "Livre" };

export function ChercherOeuvre({ choisie, onChoisir, depart = "film" }: { /** La sorte d'œuvre proposée d'abord. */ depart?: (typeof TYPES_CHERCHABLES)[number]; choisie: { titre: string; image: string | null } | null; onChoisir: (o: { titre: string; image: string | null }) => void }) {
  const [type, setType] = useState<(typeof TYPES_CHERCHABLES)[number]>(depart);
  const [q, setQ] = useState("");
  const [resultats, setResultats] = useState<{ cle: string; titre: string; image: string | null }[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const arret = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/tierlist/recherche?type=${type}&q=${encodeURIComponent(q.trim())}`, { signal: arret.signal });
        const d = (await r.json()) as { resultats: { cle: string; titre: string; image: string | null }[] };
        setResultats(d.resultats.slice(0, 4));
      } catch {
        /* recherche annulée */
      }
    }, 300);
    return () => {
      clearTimeout(t);
      arret.abort();
    };
  }, [q, type]);
  return (
    <div className="bl-oeuvre">
      <div className="bl-recherche">
        <select value={type} onChange={(e) => setType(e.target.value as typeof type)} aria-label="Sorte d'œuvre">
          {TYPES_CHERCHABLES.map((t) => (
            <option key={t} value={t}>
              {NOMS_TYPES[t]}
            </option>
          ))}
        </select>
        <input className="saisie" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher" aria-label="Chercher une œuvre" />
      </div>
      <div className="bl-resultats" role="radiogroup" aria-label="Œuvres">
        {(q.trim().length < 2 ? [] : resultats).map((r) => (
          <button key={r.cle} type="button" role="radio" aria-checked={choisie?.titre === r.titre} onClick={() => onChoisir({ titre: r.titre, image: r.image })} title={r.titre}>
            {r.image ? <img src={r.image} alt="" /> : <span>{r.titre}</span>}
            <small>{r.titre}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Les autres posent leur tête. Les têtes des autres restent cachées tant que tout le monde n'a pas posé (réglage par défaut). */
function Poser({ vue, agir, noms, decalage, duree, hote, lien }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; noms: Record<string, string>; decalage: React.RefObject<number>; duree: number; hote: boolean; lien: Lien | null }) {
  const m = vue.manche!;
  const moi = vue.joueurs.find((j) => j.id === vue.moi)!;
  const [pos, setPos] = useState(moi.position ?? 50);
  const pose = moi.pose;
  const [tourne, setTourne] = useState(false);
  const envoye = useRef({ v: -1, t: 0 });
  const attente = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Une nouvelle manche repart du milieu.
  const numero = useRef(m.numero);
  useEffect(() => {
    if (numero.current !== m.numero) {
      numero.current = m.numero;
      setPos(50);
    }
  }, [m.numero]);

  const bouger = (v: number) => {
    if (pose) return;
    setPos(v);
    setTourne(true);
    const maintenant = Date.now();
    const envoyer = () => {
      envoye.current = { v, t: Date.now() };
      void agir({ type: "bouger", position: v });
    };
    if (attente.current) clearTimeout(attente.current);
    if (maintenant - envoye.current.t > 120) envoyer();
    else attente.current = setTimeout(envoyer, 120);
  };

  // Au poste, la scène lit ma place à chaque image, et dit quelle valeur montre le doigt.
  useEffect(() => {
    lien?.placer(pos);
    return () => lien?.placer(null);
  }, [lien, pos]);
  const viser = (e: EvenementPointeur) => {
    const v = lien?.valeur(e.clientX, e.clientY) ?? null;
    if (v !== null) bouger(v);
  };

  const tetes = useMemo(() => [...tetesDe(vue, vue.moi), { id: moi.id, figurine: moi.figurine, nom: moi.nom, couleur: moi.couleur, sigle: "TOI", position: pos, moi: true, pose }], [vue, moi, pos, pose]);
  // Ceux qui sont partis ne font attendre personne.
  const restants = vue.joueurs.filter((j) => m.devins.includes(j.id) && j.enLigne && !j.pose).length;
  const attendus = restants > (pose ? 0 : 1);

  return (
    <>
      <div className="bl-milieu">
        <Bulle vue={vue} indice={m.indice} balance={vue.joueurs.find((j) => j.id === m.balanceId)} noms={noms} />
        {lien ? (
          <div
            className="bp-libre"
            data-glisse={pose ? undefined : ""}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              viser(e);
            }}
            onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && viser(e)}
          />
        ) : (
          <div className="bl-zone">
            <Cadran cible={null} tetes={tetes} aiguille={pos} onBouger={pose ? undefined : bouger} libelle="Le cadran : fais glisser ta tête" />
          </div>
        )}
        {lien && m.numero === 1 && !tourne && !pose && <span className="bp-geste">Tourne l&apos;aiguille</span>}
        <Bouts vue={vue} />
        <label className="bl-glissiere">
          <span className="cache">Ta tête sur le cadran</span>
          <input type="range" min={0} max={100} step={0.5} value={pos} disabled={pose} onChange={(e) => bouger(Number(e.target.value))} />
        </label>
      </div>
      <div className="bl-bas">
        <Minuteur finLe={m.finLe} duree={duree} decalage={decalage} />
        <button
          type="button"
          className={pose ? "bouton second large" : "bouton large"}
          aria-pressed={pose}
          onClick={() => {
            if (attente.current) clearTimeout(attente.current);
            void agir({ type: "poser", position: pos, pose: !pose });
          }}
        >
          {pose ? (restants ? `Posé · encore ${restants}` : "Posé") : "Je pose"}
        </button>
        {hote && attendus && <Passer agir={agir} />}
      </div>
    </>
  );
}

function Passer({ agir }: { agir: (g: Geste) => Promise<Reponse> }) {
  return (
    <button type="button" className="bl-passer" onClick={() => void agir({ type: "passer" })}>
      Ne plus attendre
    </button>
  );
}

/** Ce que voient ceux qui ne jouent pas ce moment : la balance pendant qu'on pose, tout le monde pendant l'indice, et la révélation. */
function Regarder({ vue, agir, noms, decalage, duree, hote, relief, devoile }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; noms: Record<string, string>; decalage: React.RefObject<number>; duree: number; hote: boolean; relief: boolean; devoile: boolean }) {
  const m = vue.manche!;
  const balance = vue.joueurs.find((j) => j.id === m.balanceId);
  const revele = vue.phase === "revele";
  const tetes = tetesDe(vue);
  const derniere = m.numero >= m.total;
  const ptsBalance = balance?.points ?? null;
  const mille = revele ? vue.joueurs.filter((j) => m.devins.includes(j.id) && j.points === 4) : [];
  const [suite, setSuite] = useState(false);
  const libelle = revele && devoile && m.cible !== null ? `La cible était à ${Math.round(m.cible)} sur 100` : "Le cadran";
  return (
    <>
      <div className="bl-milieu">
        <Bulle vue={vue} indice={m.indice} balance={balance} noms={noms} />
        {relief ? (
          <AuPoste libelle={libelle} />
        ) : (
          <div className="bl-zone">
            <Cadran cible={m.cible} tetes={tetes} aiguille={revele ? m.cible : null} libelle={libelle} />
          </div>
        )}
        <Bouts vue={vue} />
        {relief && revele && devoile && (
          <div role="status">
            <p className="bp-annonce">{m.passee ? "Temps écoulé" : mille.length ? "Dans le mille" : vue.joueurs.some((j) => j.points) ? "" : "Tous à côté"}</p>
            <ul className="cache">
              {vue.joueurs.map((j) => j.points !== null && <li key={j.id}>{`${j.nom} : +${j.points}`}</li>)}
            </ul>
          </div>
        )}
        {revele && !relief && (
          <div className="bl-resultat">
            {m.passee ? (
              <span className="bl-tampon">Temps écoulé</span>
            ) : mille.length ? (
              <span className="bl-mille">
                {/* À plus de deux, la place manque : leurs têtes sont déjà au bord du cadran. */}
                {(mille.length > 2 ? [] : mille).map((j) => (
                  <Tete key={j.id} joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
                ))}
                <span className="bl-tampon">Dans le mille</span>
              </span>
            ) : (
              <span />
            )}
            {!m.passee && balance && ptsBalance !== null && (
              <span className="bl-gain-balance">
                <Tete joueurs={vue.joueurs} id={balance.id} moi={vue.moi} />
                La balance <b>+{ptsBalance}</b>
              </span>
            )}
          </div>
        )}
      </div>
      <div className="bl-bas">
        {!revele && <Minuteur finLe={m.finLe} duree={duree} decalage={decalage} />}
        {revele && !devoile ? null : revele ? (
          hote ? (
            <button
              type="button"
              className="bouton large"
              aria-busy={suite}
              onClick={async () => {
                setSuite(true);
                await agir({ type: "suivante" });
                setSuite(false);
              }}
            >
              {derniere ? "Le podium" : "Manche suivante"}
            </button>
          ) : (
            <p className="bl-statut">
              <span className="bl-points-attente" />
              En attente de {vue.joueurs.find((j) => j.hote)?.nom}
            </p>
          )
        ) : (
          <p className="bl-statut">
            {vue.phase === "indice" ? (
              <>
                {balance && (
                  <>
                    <img className="mq-portrait" {...portraitNet(balance.figurine, 128)} alt="" style={teinte(balance.couleur)} />
                    <Nom couleur={balance.couleur}>{balance.nom}</Nom>
                  </>
                )}{" "}
                cherche
              </>
            ) : (
              <>
                {m.devins.filter((d) => vue.joueurs.find((j) => j.id === d)?.pose).length}/{m.devins.length} posés
              </>
            )}
          </p>
        )}
        {hote && !revele && <Passer agir={agir} />}
      </div>
    </>
  );
}

// --- La fin -----------------------------------------------------------------------------------

function Fin({ vue, agir, relief }: { vue: VueSalon; agir: (g: Geste) => Promise<Reponse>; relief: boolean }) {
  const classes = [...vue.joueurs].sort((a, b) => b.score - a.score);
  // À égalité, le même rang et la même marche.
  const rangDe = (j: JoueurVue) => 1 + classes.filter((x) => x.score > j.score).length;
  const podium = [classes[1], classes[0], classes[2]].filter(Boolean) as JoueurVue[];
  const reste = classes.slice(3);
  const hote = !!vue.joueurs.find((j) => j.id === vue.moi)?.hote;
  return (
    <CadreSalon
      jeu="La balance"
      etiquette="Fin de partie"
      className="bl-fin-salon"
      coin={<Quitter agir={agir} />}
      bas={
        <Rejouer
          hote={hote}
          nomHote={vue.joueurs.find((j) => j.hote)?.nom}
          onRejouer={async () => {
            const r = await agir({ type: "rejouer" });
            if (r.ok) await agir({ type: "lancer" });
          }}
          onSalon={() => void agir({ type: "rejouer" })}
        />
      }
    >
      <Bilan tampon="Podium" />
      {relief ? (
        <>
          <div className="bp-libre" />
          <ol className="bp-scores" aria-label="Podium">
            {classes.map((j) => (
              <li key={j.id} data-moi={j.id === vue.moi ? "" : undefined}>
                <img className="mq-portrait" {...portraitNet(j.figurine, 128)} alt="" style={teinte(j.couleur)} />
                <Nom couleur={j.couleur}>{j.nom}</Nom>
                <b>{j.score}</b>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <ol className="bl-podium" aria-label="Podium">
            {podium.map((j) => {
              const rang = rangDe(j);
              return (
                <li key={j.id} data-rang={rang}>
                  {rang === 1 && FIGURINES.includes(j.figurine) ? (
                    <img className="bl-podium-corps" src={imageBande(`/bande/animateur/${j.figurine}-l.webp`)} alt="" />
                  ) : (
                    <img className="mq-portrait" src={portraitFigurine(j.figurine, 256)} alt="" style={teinte(j.couleur)} />
                  )}
                  <Nom couleur={j.couleur}>{j.nom}</Nom>
                  <b>{j.score}</b>
                  <i>{rang}</i>
                </li>
              );
            })}
          </ol>
          {reste.length > 0 && (
            <ol className="bl-suite" start={4}>
              {reste.map((j) => (
                <li key={j.id}>
                  <img className="mq-portrait" {...portraitNet(j.figurine, 128)} alt="" style={teinte(j.couleur)} />
                  <Nom couleur={j.couleur}>{j.nom}</Nom>
                  <b>{j.score}</b>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </CadreSalon>
  );
}
