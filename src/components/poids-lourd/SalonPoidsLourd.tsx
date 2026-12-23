"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BoutonAide } from "@/components/jeux/aide";
import { Nom } from "@/components/jeux/marque";
import { SurAccueil } from "@/components/jeux/salon";
import { Coupure, useEntrerSeul, useFlux } from "@/components/jeux/connexion";
import { envoiSur } from "@/components/jeux/flux";
import { BoutonReglages } from "@/components/site/Reglages";
import { attenuer } from "@/components/son/moteur";
import { Icone } from "@/components/ui/Icone";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";
import { LONGUEUR_PSEUDO } from "@/lib/balance";
import { creerManette, creerSuivi, libre, TAILLES, type EntreeEnvoyee, type GestePoids, type JoueurPoidsVue, type MessagePoids, type PlaceRing, type Suivi, type Taille, type VueSalonPoids } from "@/lib/poids-lourd/melee";
import { estLutteur, FICHES, type IdLutteur } from "@/lib/poids-lourd/regles";
import { teinteJoueur } from "@/lib/joueurs";
import type { Resultat } from "@/lib/types";
import { Chargement, Commandes, CommentJouer, ConseilJeu, Fiche, Grille, Hud, Nombres, Ordre, type Marques, Public, Tete, useClavier, useScene, useTactile } from "./commun";
import { jouerSon } from "./sons";

/** Les joueurs d'une liste de places, dans le même ordre ; null : l'ordinateur. */
const marquer = (places: PlaceRing[]): Marques => places.map((p) => (p.joueur && p.couleur !== null ? { id: p.joueur, nom: p.nom ?? "", figurine: p.perso, couleur: p.couleur } : null));

type Reponse = Resultat<{ moi?: string }>;
/** Le pseudo et la figurine d'un visiteur, communs à tous les salons. */
const MEMOIRE = "balance:visiteur";

async function envoyer(code: string, geste: GestePoids): Promise<Reponse> {
  try {
    const r = await fetch(`/api/poids-lourd/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geste) });
    return (await r.json()) as Reponse;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Réseau coupé. Réessaie." };
  }
}

/**
 * Un combat à distance du Poids lourd, par un salon (src/server/salons/poids-lourd/) : on rejoint, chacun prend une figurine,
 * l'hôte lance, l'ordinateur prend les places vides. Le serveur fait tourner le ring et envoie ses images ; l'écran n'envoie
 * que ses commandes. Arrivé en plein combat, on regarde et on joue le suivant.
 */
export function SalonPoidsLourd({ code, compte, present, ferme: dejaFerme }: { code: string; compte: { nom: string; figurine: string } | null; present: boolean; ferme: boolean }) {
  const router = useRouter();
  const tactile = useTactile();
  const [rejoint, setRejoint] = useState(present);
  const [vue, setVue] = useState<VueSalonPoids | null>(null);
  const [ferme, setFerme] = useState(dejaFerme);
  const [erreur, setErreur] = useState<string | null>(null);
  const suivi = useRef<Suivi | null>(null);

  const scene = useScene(() => {});
  const { racine, moteur, etat, tableau, vider } = scene;
  const enCombat = vue?.phase === "combat" && !!vue.ring;
  const maPlace = vue?.ring?.findIndex((p) => p.joueur === vue.moi) ?? -1;
  const monNumero = maPlace >= 0 ? maPlace : null;
  const joue = enCombat && monNumero !== null;
  useClavier(joue, moteur);

  useEffect(() => {
    attenuer("poids-lourd", vue?.phase === "fin");
    return () => attenuer("poids-lourd", false);
  }, [vue?.phase]);

  // Avec un compte : on rejoint tout de suite.
  useEntrerSeul(!rejoint && !!compte && !ferme, () => envoyer(code, { type: "rejoindre" }), { entre: () => setRejoint(true), ferme: () => setFerme(true), erreur: setErreur });

  // Le flux : la vue du salon, et les images du combat. Le suivi est prêt dès que la vue dit qui est sur le ring.
  const numeroSuivi = useRef(-1);
  const coupe = useFlux(
    rejoint ? `/api/poids-lourd/${code}/flux` : null,
    (d) => {
      const m = JSON.parse(d) as MessagePoids;
      if (m.k === "m") return suivi.current?.recevoir(m);
      if (m.phase === "combat" && m.ring && m.numero !== numeroSuivi.current) {
        numeroSuivi.current = m.numero;
        suivi.current = creerSuivi(m.ring.map((p) => p.perso));
      }
      setVue(m);
    },
    () => setFerme(true),
  );
  useEffect(
    () => () => {
      suivi.current = null;
      numeroSuivi.current = -1;
      setVue(null);
    },
    [code, rejoint],
  );

  // La scène suit le salon : le combat du serveur, le gagnant, ou un combat qui se joue seul en attendant.
  const phase = vue?.phase ?? "attente";
  const numero = vue?.numero ?? 0;
  const aGagne = !!vue?.resultat && vue.resultat[0].joueur === vue.moi;
  const aJoue = !!vue?.resultat?.some((l) => l.joueur === vue.moi);
  useEffect(() => {
    const m = moteur.current;
    if (etat !== "pret" || !m) return;
    if (phase === "combat" && suivi.current) {
      const s = suivi.current;
      vider();
      m.suivre(
        s,
        monNumero,
        {
          entree: creerManette(envoiSur((e: EntreeEnvoyee) => envoyer(code, { type: "entree", ...e }))),
          objet: (objet, x, z) => void envoyer(code, { type: "objet", objet, x, z }),
        },
        (vue?.ring ?? []).map((p) => (p.couleur === null ? null : teinteJoueur(p.couleur))),
      );
    } else if (phase === "fin") {
      m.fete();
      if (aJoue) jouerSon(aGagne ? "gagne" : "perdu");
    } else m.menu();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on ne relance que quand le salon change d'étape
  }, [etat, phase, numero]);

  const agir = useCallback(
    async (g: GestePoids) => {
      const r = await envoyer(code, g);
      if (r.ok) setErreur(null);
      else if (r.erreur === "INTROUVABLE") setFerme(true);
      else if (r.erreur !== "MAUVAISE_PHASE") setErreur(r.message);
    },
    [code],
  );
  async function quitter() {
    if (rejoint && !ferme) await agir({ type: "quitter" });
    router.push("/jeux/poids-lourd");
  }

  const moi = vue?.joueurs.find((j) => j.id === vue.moi) ?? null;

  return (
    <div className="pl-jeu" ref={racine} data-ecran={enCombat ? "combat" : phase === "fin" ? "fin" : "salon"} data-tactile={tactile}>
      {scene.toile}

      {enCombat && (
        <>
          <Hud moi={monNumero} scene={scene} marques={marquer(vue?.ring ?? [])} />
          {tactile && joue && !tableau?.public && tableau?.moi !== "dehors" && <Commandes moteur={moteur} tableau={tableau} />}
          {joue && <ConseilJeu conseil={tableau?.conseil ?? null} tactile={tactile} />}
          {tableau?.public && <Public moteur={moteur} vignettes={scene.vignettes} tactile={tactile} />}
          {!joue && <p className="pl-attente pl-regarde">Tu joues le prochain combat</p>}
        </>
      )}

      {/* À distance, le combat continue pendant qu'on règle : il se joue à plusieurs. */}
      <div className={`pl-coin${enCombat ? " pl-coin-combat" : ""}`}>
        {!enCombat && (
          <button type="button" className="pl-rond" aria-label="Quitter le salon" onClick={quitter}>
            <Icone nom="gauche" />
          </button>
        )}
        <span>
          {!enCombat && (
            <BoutonAide className="pl-rond" classeFeuille="pl-feuille">
              <CommentJouer />
            </BoutonAide>
          )}
          <BoutonReglages className="pl-rond" clavier="poids" />
          {enCombat && (
            <button type="button" className="pl-rond" aria-label="Quitter le salon" onClick={quitter}>
              <Icone nom="sortie" />
            </button>
          )}
        </span>
      </div>

      {ferme ? (
        <section className="pl-ecran pl-centre" aria-label="Salon fermé">
          <div className="pl-carte">
            <h2>{vue ? "La partie est finie" : "Ce code n'existe plus"}</h2>
            <Link href="/jeux/poids-lourd" className="pl-bouton pl-action">
              Nouveau salon
            </Link>
            <Link href="/jeux" className="pl-bouton">
              Tous les jeux
            </Link>
          </div>
        </section>
      ) : !rejoint ? (
        !compte && <Rejoindre code={code} surRejoint={() => setRejoint(true)} surFerme={() => setFerme(true)} />
      ) : (
        vue && moi && !enCombat && <Salon key={numero} vue={vue} moi={moi} agir={agir} />
      )}

      {erreur && (
        <p className="pl-erreur pl-erreur-flottante" role="alert" onClick={() => setErreur(null)}>
          {erreur}
        </p>
      )}
      <Coupure oui={coupe} />
      <Chargement etat={etat} />
    </div>
  );
}

/** Sans compte : un pseudo et une figurine. */
function Rejoindre({ code, surRejoint, surFerme }: { code: string; surRejoint: () => void; surFerme: () => void }) {
  const [pseudo, setPseudo] = useState("");
  const champ = useSaisieRattrapee<HTMLInputElement>(pseudo, setPseudo);
  const [perso, setPerso] = useState<IdLutteur>("gorille");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  useEffect(() => {
    try {
      const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "null") as { pseudo?: string; figurine?: string } | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (localStorage n'existe pas sur le serveur)
      if (m?.pseudo && !champ.current?.value) setPseudo(m.pseudo);
      setPerso(estLutteur(m?.figurine) ? m.figurine : libre([]));
    } catch {
      /* rien de gardé */
    }
  }, [champ]);
  return (
    <form
      className="pl-ecran pl-panneau"
      aria-label="Rejoindre le salon"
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
          surRejoint();
        } else if (r.erreur === "INTROUVABLE") surFerme();
        else setErreur(r.message);
      }}
    >
      <h2>Salon {code}</h2>
      <div className="pl-bas">
        <Fiche id={perso} />
        <Grille choisie={perso} choisir={setPerso} />
        <label>
          <span className="cache">Ton pseudo</span>
          <input ref={champ} className="pl-saisie" data-texte="" value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={LONGUEUR_PSEUDO} placeholder="Ton pseudo" autoComplete="nickname" required />
        </label>
        {erreur && (
          <p className="pl-erreur" role="alert">
            {erreur}
          </p>
        )}
        <button type="submit" className="pl-bouton pl-action" disabled={!pseudo.trim() || enCours} aria-busy={enCours}>
          Rejoindre
        </button>
      </div>
    </form>
  );
}

function Place({ j, toi }: { j: JoueurPoidsVue; toi: boolean }) {
  return (
    <li data-toi={toi || undefined} data-hors={!j.enLigne || undefined}>
      <Tete id={j.perso} couleur={j.couleur} />
      <Nom couleur={j.couleur}>{toi ? "Toi" : j.nom}</Nom>
      {j.ceintures > 0 && <small>{j.ceintures === 1 ? "1 ceinture" : `${j.ceintures} ceintures`}</small>}
    </li>
  );
}

/** Avant le combat et entre deux : qui est là, sa figurine, combien sur le ring, lancer (l'hôte) ou attendre. */
function Salon({ vue, moi, agir }: { vue: VueSalonPoids; moi: JoueurPoidsVue; agir: (g: GestePoids) => Promise<void> }) {
  const [change, setChange] = useState(false);
  /** À la fin : le classement et la revanche d'abord ; qui est là et les réglages, derrière « Le salon ». */
  const [salon, setSalon] = useState(false);
  const [copie, setCopie] = useState(false);
  const joue = vue.phase === "fin";
  const r = joue && !salon ? vue.resultat : null;
  const enLigne = vue.joueurs.filter((j) => j.enLigne).length;
  const hote = vue.joueurs.find((j) => j.hote);
  const surLeRing = Math.max(vue.taille, vue.joueurs.length);
  const vides = surLeRing - vue.joueurs.length;
  const gagnant = r?.[0];
  const titre = !gagnant ? `Salon ${vue.code}` : gagnant.joueur === vue.moi ? "Tu gagnes" : `${gagnant.nom ?? FICHES[gagnant.perso].nom} gagne`;

  const inviter = async () => {
    const url = `${location.origin}/jouer/${vue.code}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ url, title: "Le poids lourd" });
      else {
        await navigator.clipboard.writeText(url);
        setCopie(true);
        setTimeout(() => setCopie(false), 2000);
      }
    } catch {
      /* partage annulé */
    }
  };

  const lancer = moi.hote ? (
    <button type="button" className="pl-bouton pl-action" disabled={enLigne < 2} onClick={() => void agir({ type: "lancer" })}>
      {enLigne < 2 ? "En attente d'un ami" : joue ? "Revanche" : "Lancer le combat"}
    </button>
  ) : (
    <p className="pl-attente">{hote ? `En attente de ${hote.nom}` : "En attente du combat"}</p>
  );

  return (
    <section className={`pl-ecran pl-panneau${r ? " pl-fin" : ""}`} aria-label="Le salon">
      <h2>{titre}</h2>
      <div className="pl-bas">
        {change ? (
          <>
            <Fiche id={moi.perso} />
            <Grille choisie={moi.perso} choisir={(perso) => void agir({ type: "perso", perso })} />
            <button type="button" className="pl-bouton pl-action" onClick={() => setChange(false)}>
              OK
            </button>
          </>
        ) : r ? (
          <>
            <Ordre lignes={r.map((l) => ({ id: l.perso, nom: l.nom, toi: l.joueur === vue.moi }))} marques={marquer(r)} moi={r.findIndex((l) => l.joueur === vue.moi)} />
            <div className="pl-duo">
              {lancer}
              <button type="button" className="pl-bouton" onClick={() => setSalon(true)}>
                Le salon
              </button>
            </div>
          </>
        ) : (
          <>
            <ul className="pl-places" aria-label="Dans le salon">
              {vue.joueurs.map((j) => (
                <Place key={j.id} j={j} toi={j.id === vue.moi} />
              ))}
              {vides > 0 && (
                <li className="pl-vides">
                  <i>+{vides}</i>
                  <b>Ordinateur</b>
                </li>
              )}
            </ul>
            <div className="pl-paire">
              <button type="button" className="pl-bouton" onClick={inviter}>
                {copie ? "Lien copié" : "Inviter"}
              </button>
              <button type="button" className="pl-bouton" onClick={() => setChange(true)}>
                Ma figurine
              </button>
            </div>
            {moi.hote && (
              <>
                <Nombres titre="Sur le ring" valeurs={TAILLES} choisi={vue.taille} choisir={(n) => void agir({ type: "taille", taille: n as Taille })} />
                <SurAccueil code={vue.code} hote={moi.hote} className="pl-nombre pl-sur-accueil" />
              </>
            )}
            {lancer}
          </>
        )}
      </div>
    </section>
  );
}
