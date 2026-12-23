"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres */
import { Nom, teinte } from "@/components/jeux/marque";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  CHOIX_ECRIRE,
  CHOIX_MANCHES,
  CHOIX_PATIENCE,
  CHOIX_PLAGE,
  CHOIX_RANGER,
  LONGUEUR_BOUT_FILE,
  LONGUEUR_QUESTION,
  MAX_JOUEURS,
  MIN_JOUEURS,
  NOMS_PAQUETS,
  PAQUETS,
  type ChangementReglages,
  type GesteFile,
  type VueFile,
} from "@/lib/file";
import { portraitNet } from "@/lib/figurines";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { Boulon, Coche, Quitter, envoyerFile, type Agir } from "./commun";
import { PartieFile } from "./PartieFile";
import { useSonsFile } from "./sons";
import { useAmbiance } from "@/components/son/useAmbiance";
import { Bilan, CadreSalon, CodeSalon, EcranQui, LancerOuAttendre, LigneReglages, Places, Rejouer, SurAccueil, flechesChoix } from "@/components/jeux/salon";
import { SalonFerme } from "@/components/jeux/SalonFerme";
import { DemoFile } from "./DemoFile";
import { GrandHuit } from "./GrandHuit";
import { useMouvementsReduits } from "@/components/ui/useMouvementsReduits";

type Compte = { nom: string; figurine: string } | null;

/**
 * Un salon de La file (docs/design/la-file/README.md). Même principe que La balance : on rejoint, puis tout arrive
 * par le flux du serveur (SSE). Plein écran, jamais de défilement pour jouer ; le haut et le bas aux mêmes places partout.
 */
export function SalonFile({ code, compte, present, noms }: { code: string; compte: Compte; present: boolean; noms: Record<string, string> }) {
  const [rejoint, setRejoint] = useState(present);
  const [vue, setVue] = useState<VueFile | null>(null);
  const [ferme, setFerme] = useState(false);
  /** Plus une place : on le dit, au lieu d'attendre pour rien. */
  const [complet, setComplet] = useState(false);
  useAmbiance("file");
  const [erreur, setErreur] = useState<string | null>(null);
  const decalage = useRef(0);
  const calme = useMouvementsReduits();
  // La partie se joue dans le grand huit ; si l'appareil ne sait pas faire, elle continue à plat.
  const [relief, setRelief] = useState(true);
  const [photo, setPhoto] = useState<string | null>(null);
  // Mon ticket reste caché à chaque nouvelle manche.
  const [vuPour, setVuPour] = useState<number | null>(null);
  const numero = vue?.manche?.numero ?? null;
  const vu = numero !== null && vuPour === numero;
  useSonsFile(vue);

  useEffect(() => {
    if (rejoint || !compte || ferme) return;
    void envoyerFile(code, { type: "rejoindre" }).then((r) => (r.ok ? setRejoint(true) : r.erreur === "INTROUVABLE" ? setFerme(true) : r.erreur === "INTERDIT" ? setComplet(true) : setErreur(r.message)));
  }, [code, compte, rejoint, ferme]);

  useEffect(() => {
    if (!rejoint) return;
    const flux = new EventSource(`/api/file/${code}/flux`);
    flux.onmessage = (e) => {
      const v = JSON.parse(e.data) as VueFile;
      decalage.current = v.maintenant - Date.now();
      setVue(v);
    };
    flux.onerror = () => {
      if (flux.readyState === EventSource.CLOSED) setFerme(true);
    };
    return () => flux.close();
  }, [code, rejoint]);

  const agir = useCallback(
    async (g: GesteFile) => {
      const r = await envoyerFile(code, g);
      if (!r.ok) {
        if (r.erreur === "INTROUVABLE") setFerme(true);
        else if (g.type !== "bouger") setErreur(r.message);
      } else setErreur(null);
      return r;
    },
    [code],
  );

  let ecran: React.ReactNode;
  if (ferme || complet) ecran = <SalonFerme raison={!ferme ? "complet" : vue ? "fini" : "inconnu"} code={code} nouveau="/jouer/file" texte="Nouveau salon" />;
  else if (!rejoint) ecran = compte ? <Attendre /> : <Rejoindre code={code} onRejoint={() => setRejoint(true)} onFerme={() => setFerme(true)} onComplet={() => setComplet(true)} />;
  else if (!vue) ecran = <Attendre />;
  else if (vue.phase === "attente") ecran = <Lobby vue={vue} agir={agir} />;
  else if (vue.phase === "fin") ecran = <Fin vue={vue} agir={agir} photo={photo} />;
  else ecran = <PartieFile vue={vue} agir={agir} noms={noms} decalage={decalage} relief={relief} descend={relief && !calme} vu={vu} voir={() => setVuPour(vu ? null : numero)} />;

  const dansLeParc = relief && rejoint && !ferme && vue !== null && vue.phase !== "attente";
  return (
    <div className="bl-plein lf" data-relief={dansLeParc ? "" : undefined} onKeyDown={flechesChoix}>
      {dansLeParc && <GrandHuit vue={vue} noms={noms} vu={vu} agir={agir} decalage={decalage} calme={calme} surPanne={() => setRelief(false)} surPhoto={setPhoto} />}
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

// --- Qui es-tu ? (sans compte) ---------------------------------------------------------------

function Rejoindre({ code, onRejoint, onFerme, onComplet }: { code: string; onRejoint: () => void; onFerme: () => void; onComplet: () => void }) {
  return (
    <EcranQui
      jeu="La file"
      coin={<Quitter />}
      demo={<DemoFile />}
      entrer={async (pseudo, figurine) => {
        const r = await envoyerFile(code, { type: "rejoindre", pseudo, figurine });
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

const secondes = (n: number) => (n ? String(n) : "Sans");

function Segments<T extends string | number | boolean>({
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
    <div className="lf-reglage">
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

function Lobby({ vue, agir }: { vue: VueFile; agir: Agir }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const hote = !!moi?.hote;
  const r = vue.reglages;
  const enLigne = vue.joueurs.filter((j) => j.enLigne).length;
  const [feuille, setFeuille] = useState<"reglages" | "carte" | null>(null);

  return (
    <CadreSalon
      jeu="La file"
      etiquette="Salon"
      className="lf-salon"
      coin={<Quitter agir={agir} />}
      demo={<DemoFile />}
      bas={<LancerOuAttendre hote={hote} nomHote={vue.joueurs.find((j) => j.hote)?.nom} pret={enLigne >= MIN_JOUEURS} onLancer={() => agir({ type: "lancer" })} />}
    >
      <CodeSalon code={vue.code} jeu="La file" />
      <Places joueurs={vue.joueurs} max={MAX_JOUEURS} moi={vue.moi} />
      <LigneReglages onOuvrir={() => setFeuille("reglages")}>
        <span>
          {r.manches} manches · 1 à {r.plage}
        </span>
        <span className="lf-resume-patience" role="img" aria-label={r.patience > 1 ? `${r.patience} boulons` : "1 boulon"}>
          {Array.from({ length: r.patience }, (_, i) => (
            <Boulon key={i} />
          ))}
        </span>
      </LigneReglages>
      {feuille === "reglages" && <Reglages vue={vue} agir={agir} hote={hote} onCarte={() => setFeuille("carte")} onFermer={() => setFeuille(null)} />}
      {feuille === "carte" && <NouvelleCarte vue={vue} agir={agir} onFermer={() => setFeuille("reglages")} />}
    </CadreSalon>
  );
}

/** Une feuille plein écran : le clavier y entre et y reste, Échap la ferme, et on revient là où on était. */
function useFeuille(fermer: () => void) {
  const ref = useRef<HTMLElement | null>(null);
  const touche = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      fermer();
    } else if (e.key === "Tab") {
      const tous = [...(ref.current?.querySelectorAll<HTMLElement>("button:not(:disabled),input") ?? [])];
      const bout = e.shiftKey ? tous[0] : tous.at(-1);
      if (document.activeElement !== bout && ref.current?.contains(document.activeElement)) return;
      e.preventDefault();
      (e.shiftKey ? tous.at(-1) : tous[0])?.focus();
    }
  });
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const ecouter = (e: KeyboardEvent) => touche(e);
    addEventListener("keydown", ecouter);
    return () => {
      removeEventListener("keydown", ecouter);
      avant?.focus();
    };
  }, []);
  return (e: HTMLElement | null) => {
    ref.current = e;
  };
}

/** Les réglages, par-dessus le salon : seul l'hôte les change, tout le monde les voit. */
function Reglages({ vue, agir, hote, onCarte, onFermer }: { vue: VueFile; agir: Agir; hote: boolean; onCarte: () => void; onFermer: () => void }) {
  const r = vue.reglages;
  const regler = (p: ChangementReglages) => void agir({ type: "regler", reglages: p });
  const feuille = useFeuille(onFermer);
  return (
    <div ref={feuille} className="lf-feuille" role="dialog" aria-modal="true" aria-labelledby="lf-reglages-titre">
      <div className="bl-haut">
        <button type="button" className="bl-rond" onClick={onFermer} aria-label="Retour au salon">
          <Icone nom="gauche" />
        </button>
        <h2 id="lf-reglages-titre" className="bl-sur">
          Réglages
        </h2>
        <span className="lf-vide" />
      </div>
      <div className="lf-reglages">
        <div className="lf-reglage">
          <span>Cartes</span>
          <div className="lf-paquets">
            {PAQUETS.map((p) => (
              <button key={p} type="button" aria-pressed={r.paquets[p]} disabled={!hote} onClick={() => regler({ paquets: { [p]: !r.paquets[p] } })}>
                {NOMS_PAQUETS[p]}
              </button>
            ))}
            <button type="button" aria-pressed={r.perso} disabled={!hote} onClick={() => regler({ perso: !r.perso })}>
              {NOMS_PAQUETS.perso} · {vue.perso.length}
            </button>
            <button type="button" className="lf-ajouter" onClick={onCarte} aria-label="Écrire une carte">
              <Icone nom="plus" />
            </button>
          </div>
        </div>
        <div className="lf-grille-reglages">
          <Segments nom="Manches" options={CHOIX_MANCHES} valeur={r.manches} libelle={String} actif={hote} onChoisir={(v) => regler({ manches: v })} />
          <Segments nom="Boulons" options={CHOIX_PATIENCE} valeur={r.patience} libelle={String} actif={hote} onChoisir={(v) => regler({ patience: v })} />
          <Segments nom="Écrire · secondes" options={CHOIX_ECRIRE} valeur={r.tempsEcrire} libelle={secondes} actif={hote} onChoisir={(v) => regler({ tempsEcrire: v })} />
          <Segments nom="Ranger · secondes" options={CHOIX_RANGER} valeur={r.tempsRanger} libelle={secondes} actif={hote} onChoisir={(v) => regler({ tempsRanger: v })} />
          <Segments nom="Tickets" options={CHOIX_PLAGE} valeur={r.plage} libelle={(v) => `1 à ${v}`} actif={hote} onChoisir={(v) => regler({ plage: v })} />
        </div>
        <Segments
          nom="Réponses"
          options={[false, true] as const}
          valeur={r.oral}
          libelle={(v) => (v ? "À l'oral" : "Écrites")}
          actif={hote}
          onChoisir={(v) => regler({ oral: v })}
        />
        {!r.oral && (
          <button type="button" className="lf-interrupteur" role="switch" aria-checked={r.cachees} disabled={!hote} onClick={() => regler({ cachees: !r.cachees })}>
            <i aria-hidden="true" />
            Cachées jusqu&apos;à ce que tous valident
          </button>
        )}
        <SurAccueil code={vue.code} hote={hote} className="lf-reglage" />
      </div>
      <div className="bl-bas">
        <button type="button" className="bouton second large" onClick={onFermer}>
          OK
        </button>
      </div>
    </div>
  );
}

/** Écrire une carte pour ce salon : une question, ce que veut dire le 1, ce que veut dire le plus grand. */
function NouvelleCarte({ vue, agir, onFermer }: { vue: VueFile; agir: Agir; onFermer: () => void }) {
  const [question, setQuestion] = useState("");
  const [bas, setBas] = useState("");
  const [haut, setHaut] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const vide = !question.trim() || !bas.trim() || !haut.trim();
  const feuille = useFeuille(onFermer);
  return (
    <form
      ref={feuille}
      className="lf-feuille"
      aria-labelledby="lf-carte-titre"
      onSubmit={async (e) => {
        e.preventDefault();
        if (vide) return;
        setEnvoi(true);
        const r = await agir({ type: "carte", question: question.trim(), bas: bas.trim(), haut: haut.trim() });
        setEnvoi(false);
        if (r.ok) {
          setQuestion("");
          setBas("");
          setHaut("");
        }
      }}
    >
      <div className="bl-haut">
        <button type="button" className="bl-rond" onClick={onFermer} aria-label="Retour aux réglages">
          <Icone nom="gauche" />
        </button>
        <h2 id="lf-carte-titre" className="bl-sur">
          Nouvelle carte
        </h2>
        <span className="lf-vide" />
      </div>
      <div className="lf-carte lf-carte-edition">
        <label className="lf-champ-q">
          <span className="cache">La question</span>
          <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={LONGUEUR_QUESTION} placeholder="Le pire endroit pour dormir" required />
        </label>
        <label className="lf-champ-bout">
          <b aria-hidden="true">1</b>
          <span className="cache">Le ticket 1</span>
          <input value={bas} onChange={(e) => setBas(e.target.value)} maxLength={LONGUEUR_BOUT_FILE} placeholder="Hôtel 5 étoiles" required />
        </label>
        <label className="lf-champ-bout">
          <b aria-hidden="true">{vue.reglages.plage}</b>
          <span className="cache">Le ticket {vue.reglages.plage}</span>
          <input value={haut} onChange={(e) => setHaut(e.target.value)} maxLength={LONGUEUR_BOUT_FILE} placeholder="Sur l'autoroute" required />
        </label>
      </div>
      <ul className="lf-perso" aria-label="Cartes perso">
        {vue.perso.map((c) => (
          <li key={c.id}>
            <span>
              <b>{c.question}</b>
              <small>
                {c.bas} · {c.haut} · {c.par}
              </small>
            </span>
            {c.peutRetirer && (
              <button type="button" className="bl-rond" aria-label={`Retirer ${c.question}`} onClick={() => void agir({ type: "retirerCarte", id: c.id })}>
                <Icone nom="poubelle" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="bl-bas">
        <button type="submit" className="bouton large" disabled={vide} aria-busy={envoi}>
          Ajouter à la pile
        </button>
      </div>
    </form>
  );
}

// --- La fin -----------------------------------------------------------------------------------

function Fin({ vue, agir, photo }: { vue: VueFile; agir: Agir; photo: string | null }) {
  const f = vue.fin;
  const hote = !!vue.joueurs.find((j) => j.id === vue.moi)?.hote;
  const ferme = f?.issue === "ferme";
  return (
    <CadreSalon
      jeu="La file"
      etiquette="Fin de partie"
      className="lf-fin-salon"
      coin={<Quitter agir={agir} />}
      bas={<Rejouer hote={hote} nomHote={vue.joueurs.find((j) => j.hote)?.nom} onRejouer={() => void agir({ type: "lancer" })} onSalon={() => void agir({ type: "salon" })} />}
    >
      {photo && (
        <figure className="lf-photo">
          <img src={photo} alt="Le train dans la descente" />
          <figcaption>Souvenir du grand huit</figcaption>
        </figure>
      )}
      <Bilan
        tampon={ferme ? "Manège fermé" : "Terminus"}
        ferme={ferme}
        stats={[
          { valeur: f?.parfaits ?? 0, nom: (f?.parfaits ?? 0) > 1 ? "tours parfaits" : "tour parfait" },
          { valeur: f?.nuls ?? 0, nom: (f?.nuls ?? 0) > 1 ? "nuls" : "nul", rouge: true },
          { valeur: `${f?.manches ?? 0}/${vue.reglages.manches}`, nom: "manches" },
        ]}
      />
      {f && f.pires.length > 0 && (
        <div className="lf-pire">
          <span className="lf-pire-tetes">
            {f.pires.slice(0, 3).map((p) => (
              <img key={p.nom} className="mq-portrait" {...portraitNet(p.figurine, 128)} alt="" style={teinte(p.couleur)} />
            ))}
          </span>
          <span>
            <small>Le Nul du soir</small>
            <b>
              {f.pires.map((p) => (
                <Nom key={p.nom} couleur={p.couleur}>
                  {p.nom}
                </Nom>
              ))}
              {f.fois} fois
            </b>
          </span>
        </div>
      )}
      <ol className="lf-pastilles" aria-label="Manches">
        {vue.historique.map((h) => (
          <li key={h.numero} data-nul={h.nuls ? "" : undefined} aria-label={`Manche ${h.numero} : ${h.nuls ? `${h.nuls} nul${h.nuls > 1 ? "s" : ""}` : "parfaite"}`}>
            {h.nuls ? h.nuls : <Coche />}
          </li>
        ))}
      </ol>
    </CadreSalon>
  );
}
