"use client";

/* eslint-disable @next/next/no-img-element -- portraits déjà à la bonne taille */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BoutonReglages } from "@/components/site/Reglages";
import { attenuer } from "@/components/son/moteur";
import { Icone } from "@/components/ui/Icone";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";
import { LONGUEUR_PSEUDO } from "@/lib/balance";
import { creerManette, creerSuivi, type GesteLucarne, type JoueurLucarneVue, type MessageLucarne, type VueSalonLucarne } from "@/lib/lucarne/duel";
import { estDebloque, type Compteurs } from "@/lib/lucarne/objectifs";
import { estIdFigurine, IDS_DE_BASE, PAR_ID, type IdFigurine } from "@/lib/lucarne/regles";
import { teinteJoueur } from "@/lib/joueurs";
import type { Resultat } from "@/lib/types";
import { BoutonAide } from "@/components/jeux/aide";
import { Nom, teinte } from "@/components/jeux/marque";
import { SurAccueil } from "@/components/jeux/salon";
import { Chargement, CommentJouer, Commandes, Fiche, Grille, Hud, net, teteJoueur, useClavier, useScene, useTactile } from "./commun";
import { progresActuel, useCompteurs } from "./progres";
import { jouerSon } from "./sons";

type Compte = { nom: string; figurine: string } | null;
type Reponse = Resultat<{ moi?: string }>;
const MEMOIRE = "balance:visiteur";

async function envoyer(code: string, geste: GesteLucarne, garder = false): Promise<Reponse> {
  try {
    const r = await fetch(`/api/lucarne/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geste), keepalive: garder });
    return (await r.json()) as Reponse;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Réseau coupé. Réessaie." };
  }
}

/**
 * Un duel de La lucarne, par un salon (src/server/salons/lucarne/) : on rejoint, chacun choisit sa figurine, l'hôte lance.
 * Le serveur fait tourner le match et envoie ses images par le flux ; l'écran n'envoie que ses touches.
 */
export function DuelLucarne({ code, compte, present, ferme: dejaFerme, compteursCompte }: { code: string; compte: Compte; present: boolean; ferme: boolean; compteursCompte: Compteurs | null }) {
  const router = useRouter();
  const [compteurs] = useCompteurs(compteursCompte);
  const tactile = useTactile();
  const [rejoint, setRejoint] = useState(present);
  const [vue, setVue] = useState<VueSalonLucarne | null>(null);
  const [ferme, setFerme] = useState(dejaFerme);
  const [erreur, setErreur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const suivi = useRef<ReturnType<typeof creerSuivi> | null>(null);
  const finVue = useRef<string>("");

  const { racine, moteur, etat, tableau, toiles } = useScene(tactile, () => {});
  const enMatch = vue?.phase === "match" && !!vue.duel;
  const cote = vue?.duel ? (vue.duel.indexOf(vue.moi) as 0 | 1 | -1) : -1;
  useClavier(enMatch && cote >= 0, moteur);

  useEffect(() => {
    attenuer("lucarne", vue?.phase === "fin");
    return () => attenuer("lucarne", false);
  }, [vue?.phase]);

  // Avec un compte : on rejoint tout de suite.
  useEffect(() => {
    if (rejoint || !compte || ferme) return;
    void envoyer(code, { type: "rejoindre" }).then((r) => (r.ok ? setRejoint(true) : r.erreur === "INTROUVABLE" ? setFerme(true) : setErreur(r.message)));
  }, [code, compte, rejoint, ferme]);

  // Le flux : la vue du salon, et les images du match.
  useEffect(() => {
    if (!rejoint) return;
    const flux = new EventSource(`/api/lucarne/${code}/flux`);
    flux.onmessage = (e) => {
      const m = JSON.parse(e.data) as MessageLucarne;
      if (m.k === "m") suivi.current?.recevoir(m);
      else setVue(m);
    };
    flux.onerror = () => {
      if (flux.readyState === EventSource.CLOSED) setFerme(true);
    };
    return () => flux.close();
  }, [code, rejoint]);

  // Le match commence : l'écran suit le serveur. Hors du match : les figurines jouent seules derrière.
  const cleMatch = vue?.phase === "match" && vue.duel ? `${vue.numero}|${vue.duel.join("|")}` : null;
  useEffect(() => {
    const m = moteur.current;
    if (etat !== "pret" || !m || !vue) return;
    if (vue.phase === "match" && vue.duel && cote >= 0) {
      const perso = (id: string) => vue.joueurs.find((j) => j.id === id)?.perso ?? "nain";
      const marque = (id: string) => {
        const j = vue.joueurs.find((x) => x.id === id);
        return { nom: id === vue.moi ? "Toi" : (j?.nom ?? ""), couleur: teinteJoueur(j?.couleur ?? 0) };
      };
      const s = creerSuivi(perso(vue.duel[0]), perso(vue.duel[1]));
      suivi.current = s;
      const manette = creerManette((e) => void envoyer(code, { type: "entree", ...e }));
      m.suivre({ match: (t) => s.match(t), evenements: () => s.evenements() }, cote as 0 | 1, manette, [marque(vue.duel[0]), marque(vue.duel[1])]);
    } else if (vue.phase === "attente" || (vue.phase === "fin" && !suivi.current)) {
      suivi.current = null;
      m.menu();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on ne relance que quand un match commence ou que le salon revient à l'attente
  }, [etat, cleMatch, vue?.phase === "attente"]);

  // Chaque écran a ses panneaux : la scène se recadre au-dessus.
  const panneauVu = `${rejoint}${ferme}${vue?.phase}`;
  useEffect(() => {
    moteur.current?.mesurer();
  }, [panneauVu, moteur]);

  // La fin du match : gagné ou perdu, une fois.
  useEffect(() => {
    if (vue?.phase !== "fin" || !vue.score || !vue.duel || cote < 0) return;
    const cle = `${vue.duel.join()}${vue.score.join()}${vue.joueurs.map((j) => j.victoires).join()}`;
    if (finVue.current === cle) return;
    finVue.current = cle;
    const k = cote === 1 ? 1 : 0;
    const mien = vue.score[k];
    const sien = vue.score[1 - k];
    const parti = vue.abandon && vue.abandon !== vue.moi;
    jouerSon(mien > sien || parti ? "gagne" : mien < sien ? "perdu" : "clic");
  }, [vue, cote]);

  const agir = useCallback(
    async (g: GesteLucarne) => {
      const r = await envoyer(code, g);
      if (!r.ok) {
        if (r.erreur === "INTROUVABLE") setFerme(true);
        else if (r.erreur !== "MAUVAISE_PHASE") setErreur(r.message);
      } else setErreur(null);
      return r;
    },
    [code],
  );

  async function quitter() {
    if (rejoint) await agir({ type: "quitter" });
    router.push("/jeux/lucarne");
  }

  const partager = async () => {
    const url = `${location.origin}/jouer/${code}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ url, title: "La lucarne" });
      else {
        await navigator.clipboard.writeText(url);
        setCopie(true);
        setTimeout(() => setCopie(false), 2000);
      }
    } catch {
      /* partage annulé */
    }
  };

  const moi = vue?.joueurs.find((j) => j.id === vue.moi) ?? null;
  const autre = vue?.joueurs.find((j) => j.id !== vue.moi) ?? null;
  const gauche = vue?.duel ? vue.joueurs.find((j) => j.id === vue.duel![0]) : null;
  const droite = vue?.duel ? vue.joueurs.find((j) => j.id === vue.duel![1]) : null;

  const nomVu = (j: JoueurLucarneVue) => (j.id === vue?.moi ? "Toi" : j.nom);

  let panneau: React.ReactNode = null;
  if (ferme) panneau = <Ferme entre={vue !== null} />;
  else if (!rejoint) panneau = compte ? null : <Rejoindre code={code} compteurs={compteurs} onRejoint={() => setRejoint(true)} onFerme={() => setFerme(true)} />;
  else if (vue && moi && (vue.phase === "attente" || vue.phase === "fin"))
    panneau = <Salon vue={vue} moi={moi} autre={autre} agir={agir} partager={partager} copie={copie} cote={cote} compteurs={compteurs} />;

  return (
    <div className="lu-jeu" ref={racine} data-ecran={enMatch ? "match" : "duel"} data-tactile={tactile}>
      {toiles}

      {enMatch && gauche && droite && (
        <>
          <Hud tableau={tableau} gauche={{ perso: gauche.perso, nom: nomVu(gauche), couleur: gauche.couleur }} droite={{ perso: droite.perso, nom: nomVu(droite), couleur: droite.couleur }}>
            <div className="lu-hud-boutons">
              {/* En duel, le match continue pendant qu'on règle : il se joue à deux. */}
              <BoutonReglages className="lu-rond" clavier="lucarne" />
              <button type="button" className="lu-rond" onClick={quitter} aria-label="Quitter le duel">
                <Icone nom="sortie" />
              </button>
            </div>
          </Hud>
          {tactile && <Commandes moteur={moteur} perso={moi?.perso ?? "nain"} jauge={tableau?.jauges[cote === 1 ? 1 : 0] ?? 0} />}
          {autre && !autre.enLigne && <p className="lu-bandeau">{autre.nom} n&apos;est plus là</p>}
        </>
      )}

      {!enMatch && (
        <div className="lu-coin lu-coin-duel">
          <button type="button" className="lu-rond" aria-label="Quitter le duel" onClick={quitter}>
            <Icone nom="gauche" />
          </button>
          <span className="lu-coin-d">
            <BoutonAide className="lu-rond" classeFeuille="lu-feuille">
              <CommentJouer />
            </BoutonAide>
            <BoutonReglages className="lu-rond" clavier="lucarne" />
          </span>
        </div>
      )}

      {panneau}

      {erreur && (
        <p className="lu-erreur lu-erreur-flottante" role="alert" onClick={() => setErreur(null)}>
          {erreur}
        </p>
      )}

      <Chargement etat={etat} />
    </div>
  );
}

function Ferme({ entre }: { entre: boolean }) {
  return (
    <section className="lu-ecran lu-centre" aria-label="Duel terminé">
      <div className="lu-carte lu-boite">
        <h2>{entre ? "Le duel est fini" : "Ce code n'existe plus"}</h2>
        <Link href="/jeux/lucarne" className="lu-bouton lu-principal">
          Nouveau duel
        </Link>
        <Link href="/jeux" className="lu-bouton">
          Tous les jeux
        </Link>
      </div>
    </section>
  );
}

/** Sans compte : un pseudo et une figurine (la même sert au match). */
function Rejoindre({ code, compteurs, onRejoint, onFerme }: { code: string; compteurs: Compteurs; onRejoint: () => void; onFerme: () => void }) {
  const [pseudo, setPseudo] = useState("");
  const champ = useSaisieRattrapee<HTMLInputElement>(pseudo, setPseudo);
  const [perso, setPerso] = useState<IdFigurine>("nain");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  useEffect(() => {
    try {
      const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "null") as { pseudo?: string; figurine?: string } | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (localStorage n'existe pas sur le serveur)
      if (m?.pseudo && !champ.current?.value) setPseudo(m.pseudo);
      setPerso(estIdFigurine(m?.figurine) && estDebloque(m.figurine, progresActuel().compteurs) ? m.figurine : IDS_DE_BASE[Math.floor(Math.random() * IDS_DE_BASE.length)]);
    } catch {
      /* rien de gardé */
    }
  }, [champ]);
  return (
    <form
      className="lu-ecran lu-voile lu-panneau"
      aria-label="Rejoindre le duel"
      onSubmit={async (e) => {
        e.preventDefault();
        setEnCours(true);
        const r = await envoyer(code, { type: "rejoindre", pseudo: pseudo.trim(), figurine: perso, perso });
        setEnCours(false);
        if (r.ok) {
          try {
            localStorage.setItem(MEMOIRE, JSON.stringify({ pseudo: pseudo.trim(), figurine: perso }));
          } catch {
            /* navigation privée */
          }
          onRejoint();
        } else if (r.erreur === "INTROUVABLE") onFerme();
        else setErreur(r.message);
      }}
    >
      <h2 className="lu-titre-duel">Duel {code}</h2>
      <div className="lu-bas lu-deux">
        <div className="lu-colonne">
          <label className="lu-carte lu-champ">
            <span className="cache">Ton pseudo</span>
            <input ref={champ} className="lu-saisie lu-saisie-texte" value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={LONGUEUR_PSEUDO} placeholder="Ton pseudo" autoComplete="nickname" required />
          </label>
          <Fiche id={perso} compteurs={compteurs} />
        </div>
        <div className="lu-colonne">
          <Grille choisie={perso} choisir={setPerso} compteurs={compteurs} verrous={false} />
          {erreur && (
            <p className="lu-erreur" role="alert">
              {erreur}
            </p>
          )}
          <button type="submit" className="lu-bouton lu-principal" disabled={!pseudo.trim() || enCours} aria-busy={enCours}>
            Rejoindre
          </button>
        </div>
      </div>
    </form>
  );
}

function Place({ j, etiquette }: { j: JoueurLucarneVue | null; etiquette: string }) {
  if (!j)
    return (
      <div>
        <span className="lu-place-vide" />
        <b>En attente</b>
        <small>&nbsp;</small>
      </div>
    );
  return (
    <div className={j.enLigne ? undefined : "lu-hors"}>
      <img className="lu-portrait mq-portrait" {...net(j.perso)} alt={PAR_ID[j.perso].nom} style={teinte(j.couleur)} />
      <Nom couleur={j.couleur}>{etiquette}</Nom>
      <small>{j.victoires === 1 ? "1 victoire" : `${j.victoires} victoires`}</small>
    </div>
  );
}

/** Avant le match et entre deux : les deux places, sa figurine, lancer (l'hôte) ou attendre. À la fin, le score en tête. */
function Salon({
  vue,
  moi,
  autre,
  agir,
  partager,
  copie,
  cote,
  compteurs,
}: {
  vue: VueSalonLucarne;
  moi: JoueurLucarneVue;
  autre: JoueurLucarneVue | null;
  agir: (g: GesteLucarne) => Promise<Reponse>;
  partager: () => void;
  copie: boolean;
  cote: number;
  compteurs: Compteurs;
}) {
  const [choix, setChoix] = useState(false);
  const fin = vue.phase === "fin" && vue.score && cote >= 0;
  const mien = fin ? vue.score![cote] : 0;
  const sien = fin ? vue.score![1 - cote] : 0;
  const titre = !fin ? `Duel ${vue.code}` : vue.abandon && vue.abandon !== moi.id ? "Gagné par abandon" : mien > sien ? "Gagné" : mien < sien ? "Perdu" : "Égalité";
  const pret = !!autre?.enLigne;
  return (
    <section className="lu-ecran lu-voile lu-panneau" aria-label="Le salon du duel">
      <div className="lu-tete-duel">
        <h2 className="lu-titre-duel" data-fin={fin ? (mien > sien || (vue.abandon && vue.abandon !== moi.id) ? "gagne" : mien < sien ? "perdu" : "egal") : undefined}>
          {titre}
        </h2>
        {fin && (
          <p className="lu-score-fin">
            {mien} - {sien}
          </p>
        )}
      </div>
      <div className="lu-bas lu-deux">
        {choix ? (
          <>
            <Fiche id={moi.perso} compteurs={compteurs} />
            <div className="lu-colonne">
              <Grille choisie={moi.perso} choisir={(p) => void agir({ type: "perso", perso: p })} compteurs={compteurs} verrous={false} />
              <button type="button" className="lu-bouton lu-discret" onClick={() => setChoix(false)}>
                OK
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="lu-carte lu-salon">
              <div className="lu-places">
                <Place j={moi} etiquette="Toi" />
                <span className="lu-vs">VS</span>
                <Place j={autre} etiquette={autre?.nom ?? ""} />
              </div>
              {!autre && (
                <button type="button" className="lu-bouton lu-discret" onClick={partager}>
                  {copie ? "Lien copié" : "Inviter"}
                </button>
              )}
              {!autre && <SurAccueil code={vue.code} hote={moi.hote} className="lu-reglage" />}
            </div>
            <div className="lu-colonne">
              <button type="button" className="lu-carte lu-moi lu-moi-bouton" onClick={() => setChoix(true)}>
                <img className="lu-portrait" src={teteJoueur(moi.perso)} alt="" />
                <div>
                  <b>{PAR_ID[moi.perso].nom}</b>
                  <span>{PAR_ID[moi.perso].pouvoir}</span>
                </div>
                <span className="lu-changer">Changer</span>
              </button>
              {moi.hote ? (
                <button type="button" className="lu-bouton lu-principal" disabled={!pret} onClick={() => void agir({ type: "lancer" })}>
                  {!autre ? "En attente d'un ami" : !pret ? `En attente de ${autre.nom}` : fin ? "Revanche" : "Lancer le match"}
                </button>
              ) : (
                <p className="lu-attente">{autre ? `En attente de ${autre.nom}` : "En attente d'un ami"}</p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
