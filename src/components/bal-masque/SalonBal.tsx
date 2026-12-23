"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BoutonAide } from "@/components/jeux/aide";
import { Nom } from "@/components/jeux/marque";
import { Coupure, useEntrerSeul } from "@/components/jeux/connexion";
import { SurAccueil } from "@/components/jeux/salon";
import { BoutonReglages } from "@/components/site/Reglages";
import { Icone } from "@/components/ui/Icone";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";
import { LONGUEUR_PSEUDO } from "@/lib/balance";
import { estDuBal, IDS, type IdBal } from "@/lib/bal-masque/regles";
import { TAILLES, TEMPS, type JoueurBalVue, type VueBal } from "@/lib/bal-masque/salon";
import { SURNOMS } from "@/lib/bande";
import { Chargement, CommentJouer, Grille, MOTS_INTRUS, NOMS_THEMES, Segments, Tete, useScene } from "./commun";
import { Fin, Partie } from "./Partie";
import { envoyerBal, useSalonBal, type Agir } from "./useSalonBal";

/** Le pseudo et la figurine d'un visiteur, communs à tous les salons. */
const MEMOIRE = "balance:visiteur";

/**
 * Une partie du Bal masqué à distance, par un salon (src/server/salons/bal-masque/) : on rejoint, chacun prend une figurine, l'hôte
 * lance, l'ordinateur complète. Arrivé en pleine partie, on regarde et on joue la suivante.
 */
export function SalonBal({ code, compte, present, ferme: dejaFerme }: { code: string; compte: { nom: string; figurine: string } | null; present: boolean; ferme: boolean }) {
  const router = useRouter();
  const [rejoint, setRejoint] = useState(present);
  const [absent, setAbsent] = useState(dejaFerme);
  const [erreur, setErreur] = useState<string | null>(null);
  const [invite, setInvite] = useState<IdBal>("chat");
  const { recu, ferme: disparu, coupe, agir } = useSalonBal(rejoint && !absent ? code : null);
  const ferme = absent || disparu;
  const scene = useScene();
  const { racine, moteur, etat } = scene;
  const vue = recu?.vue ?? null;
  const phase = vue?.phase ?? "attente";
  const enPartie = phase !== "attente" && phase !== "fin";
  const visiteur = !rejoint && !compte && !ferme;

  // Avec un compte : on rejoint tout de suite.
  useEntrerSeul(!rejoint && !!compte && !ferme, () => envoyerBal(code, { type: "rejoindre" }), { entre: () => setRejoint(true), ferme: () => setAbsent(true), erreur: setErreur });

  // La salle suit le salon ; avant d'entrer, elle montre la figurine choisie.
  useEffect(() => {
    const m = moteur.current;
    if (etat !== "pret" || !m) return;
    if (vue) m.suivre(vue);
    else if (visiteur) m.vitrine(invite);
    else m.accueil();
  }, [etat, vue, visiteur, invite, moteur]);

  const faire: Agir = async (g) => {
    const r = await agir(g);
    setErreur(r.ok || r.erreur === "MAUVAISE_PHASE" || r.erreur === "INTROUVABLE" ? null : r.message);
    return r;
  };
  async function quitter() {
    if (rejoint && !ferme) await agir({ type: "quitter" });
    router.push("/jeux/bal-masque");
  }

  const moi = vue?.joueurs.find((j) => j.id === vue.moi) ?? null;
  return (
    <div className="bm-jeu" ref={racine} data-ecran={enPartie ? "partie" : phase === "fin" ? "fin" : "salon"}>
      {scene.decor}

      {recu && enPartie && <Partie recu={recu} agir={agir} scene={scene} quitter={quitter} />}

      {!enPartie && (
        <div className="bm-coin">
          <button type="button" className="bm-rond" aria-label="Quitter le salon" onClick={quitter}>
            <Icone nom="gauche" />
          </button>
          <span>
            <BoutonAide className="bm-rond" classeFeuille="bm-feuille">
              <CommentJouer />
            </BoutonAide>
            <BoutonReglages className="bm-rond" />
          </span>
        </div>
      )}

      {ferme ? (
        <section className="bm-ecran bm-centre" aria-label="Salon fermé">
          <div className="bm-carton-menu">
            <h2>{vue ? "La partie est finie" : "Ce code n'existe plus"}</h2>
            <Link href="/jeux/bal-masque" className="bm-bouton bm-rouge">
              Nouveau salon
            </Link>
            <Link href="/jeux" className="bm-bouton">
              Tous les jeux
            </Link>
          </div>
        </section>
      ) : visiteur ? (
        <Rejoindre code={code} perso={invite} choisir={setInvite} surRejoint={() => setRejoint(true)} surFerme={() => setAbsent(true)} />
      ) : (
        vue && moi && !enPartie && <Salon key={vue.partie?.numero ?? 0} vue={vue} moi={moi} agir={faire} />
      )}

      {erreur && (
        <p className="bm-erreur bm-erreur-flottante" role="alert" onClick={() => setErreur(null)}>
          {erreur}
        </p>
      )}
      <Coupure oui={coupe && !ferme} />
      <Chargement etat={etat} />
    </div>
  );
}

/** Sans compte : un pseudo et une figurine. */
function Rejoindre({ code, perso, choisir, surRejoint, surFerme }: { code: string; perso: IdBal; choisir: (id: IdBal) => void; surRejoint: () => void; surFerme: () => void }) {
  const [pseudo, setPseudo] = useState("");
  const champ = useSaisieRattrapee<HTMLInputElement>(pseudo, setPseudo);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  useEffect(() => {
    try {
      const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "null") as { pseudo?: string; figurine?: string } | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (localStorage n'existe pas sur le serveur)
      if (m?.pseudo && !champ.current?.value) setPseudo(m.pseudo);
      choisir(estDuBal(m?.figurine) ? m.figurine : IDS[Math.floor(Math.random() * IDS.length)]);
    } catch {
      /* rien de gardé */
    }
  }, [champ, choisir]);
  return (
    <form
      className="bm-ecran bm-panneau"
      aria-label="Rejoindre le salon"
      onSubmit={async (e) => {
        e.preventDefault();
        setEnCours(true);
        const r = await envoyerBal(code, { type: "rejoindre", pseudo: pseudo.trim(), figurine: perso, perso });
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
      <h2 className="bm-petit">Salon {code}</h2>
      <div className="bm-bas" data-bas="">
        <b className="bm-nom">{SURNOMS[perso]}</b>
        <Grille choisie={perso} choisir={choisir} />
        <label>
          <span className="cache">Ton pseudo</span>
          <input ref={champ} className="bm-saisie" value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={LONGUEUR_PSEUDO} placeholder="Ton pseudo" autoComplete="nickname" required />
        </label>
        {erreur && (
          <p className="bm-erreur" role="alert">
            {erreur}
          </p>
        )}
        <button type="submit" className="bm-bouton bm-rouge" disabled={!pseudo.trim() || enCours} aria-busy={enCours}>
          Rejoindre
        </button>
      </div>
    </form>
  );
}

function Place({ j, toi }: { j: JoueurBalVue; toi: boolean }) {
  return (
    <li data-hors={!j.enLigne || undefined}>
      <Tete id={j.perso} couleur={j.couleur} />
      <Nom couleur={j.couleur}>{toi ? "Toi" : j.nom}</Nom>
      {j.victoires > 0 && <small>{j.victoires === 1 ? "1 victoire" : `${j.victoires} victoires`}</small>}
    </li>
  );
}

/** Avant la partie et entre deux : le résultat, qui est là, sa figurine, les réglages, et lancer (l'hôte) ou attendre. */
function Salon({ vue, moi, agir }: { vue: VueBal; moi: JoueurBalVue; agir: Agir }) {
  const fini = vue.phase === "fin" && !!vue.partie?.fin;
  const [panneau, setPanneau] = useState<"resultat" | "salon" | "figurine" | "reglages">(fini ? "resultat" : "salon");
  const [copie, setCopie] = useState(false);
  const { reglages: r } = vue;
  const enLigne = vue.joueurs.filter((j) => j.enLigne).length;
  const vides = Math.max(0, r.taille - enLigne);
  const hote = vue.joueurs.find((j) => j.hote);
  const lancer = moi.hote ? (
    <button type="button" className="bm-bouton bm-rouge" disabled={enLigne < 2} onClick={() => void agir({ type: "lancer" })}>
      {enLigne < 2 ? "En attente d'un ami" : fini ? "Rejouer" : "Lancer la partie"}
    </button>
  ) : (
    <p className="bm-attente">{hote ? `En attente de ${hote.nom}` : "En attente de la partie"}</p>
  );

  if (panneau === "resultat" && vue.partie?.fin)
    return (
      <Fin p={vue.partie}>
        <div className="bm-duo">
          {lancer}
          <button type="button" className="bm-bouton" onClick={() => setPanneau("salon")}>
            Le salon
          </button>
        </div>
      </Fin>
    );

  const inviter = async () => {
    const url = `${location.origin}/jouer/${vue.code}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ url, title: "Le bal masqué" });
      else {
        await navigator.clipboard.writeText(url);
        setCopie(true);
        setTimeout(() => setCopie(false), 2000);
      }
    } catch {
      /* partage annulé */
    }
  };
  const ok = (
    <button type="button" className="bm-bouton bm-rouge" onClick={() => setPanneau("salon")}>
      OK
    </button>
  );
  return (
    <section className="bm-ecran bm-panneau" aria-label="Le salon">
      <h2 className="bm-petit">{panneau === "figurine" ? "Ta figurine" : panneau === "reglages" ? "La partie" : `Salon ${vue.code}`}</h2>
      <div className={`bm-bas${panneau === "reglages" ? " bm-regler" : ""}`} data-bas="">
        {panneau === "figurine" ? (
          <>
            <b className="bm-nom">{SURNOMS[moi.perso]}</b>
            <Grille choisie={moi.perso} choisir={(perso) => void agir({ type: "perso", perso })} prises={vue.joueurs.filter((j) => j !== moi).map((j) => j.perso)} />
            {ok}
          </>
        ) : panneau === "reglages" ? (
          <>
            <Segments titre="Thème" grille valeurs={NOMS_THEMES} choisi={r.theme} choisir={(theme) => void agir({ type: "regler", reglages: { theme } })} />
            <Segments titre="Joueurs" valeurs={TAILLES.map((n) => [n, String(n)] as const)} choisi={r.taille} choisir={(taille) => void agir({ type: "regler", reglages: { taille } })} />
            <Segments titre="Le carton de l'intrus" large valeurs={MOTS_INTRUS} choisi={r.sans} choisir={(sans) => void agir({ type: "regler", reglages: { sans } })} />
            <Segments titre="Temps pour répondre" large valeurs={TEMPS.map((n) => [n, `${n} s`] as const)} choisi={r.temps} choisir={(temps) => void agir({ type: "regler", reglages: { temps } })} />
            <SurAccueil code={vue.code} hote={moi.hote} className="bm-ligne bm-sur-accueil" />
            {ok}
          </>
        ) : (
          <>
            <ul className="bm-places" aria-label="Dans le salon">
              {vue.joueurs.map((j) => (
                <Place key={j.id} j={j} toi={j.id === vue.moi} />
              ))}
              {vides > 0 && (
                <li className="bm-vides">
                  <i>+{vides}</i>
                  <b>Ordinateur</b>
                </li>
              )}
            </ul>
            <div className="bm-paire" data-trois={moi.hote || undefined}>
              <button type="button" className="bm-bouton" onClick={inviter}>
                {copie ? "Lien copié" : "Inviter"}
              </button>
              <button type="button" className="bm-bouton" onClick={() => setPanneau("figurine")}>
                Figurine
              </button>
              {moi.hote && (
                <button type="button" className="bm-bouton" onClick={() => setPanneau("reglages")}>
                  Réglages
                </button>
              )}
            </div>
            {lancer}
          </>
        )}
      </div>
    </section>
  );
}
