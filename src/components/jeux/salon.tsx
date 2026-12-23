"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
/**
 * Le parcours commun des jeux en salon (docs/design/accueil-jeux/README.md, « Le même parcours partout ») :
 * Accueil → Qui es-tu ? (sans compte seulement) → Salon → Partie → Fin. Les mêmes écrans, aux mêmes places, dans tous
 * les jeux ; chacun garde ses couleurs (classe du jeu sur la racine). Sur ordinateur, la démo du jeu reste à droite.
 */
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { FeuilleAide } from "@/components/jeux/aide";
import { Nom, teinte } from "@/components/jeux/marque";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";
import { LONGUEUR_PSEUDO } from "@/lib/balance";
import { SURNOMS } from "@/lib/bande";
import { FIGURINE_BASE, FIGURINES, portraitNet, SPECIALES } from "@/lib/figurines";

/** Le pseudo et la figurine d'un visiteur sans compte, gardés sur l'appareil pour tous les jeux. */
const MEMOIRE = "balance:visiteur";

export type JoueurSalon = { id: string; nom: string; figurine: string; couleur?: number; hote?: boolean; enLigne?: boolean };
export type Reponse = { ok: true } | { ok: false; erreur?: string; message: string };

/** Le cadre de chaque écran du salon : le haut (nom du jeu, quitter), le milieu, le bas. La démo à droite sur ordinateur. */
export function CadreSalon({ jeu, coin, demo, bas, className, children, etiquette }: { jeu: string; coin: ReactNode; demo?: ReactNode; bas?: ReactNode; className?: string; children: ReactNode; etiquette?: string }) {
  return (
    <div className={`j-salon${demo ? " j-salon-avec-demo" : ""}${className ? ` ${className}` : ""}`}>
      <section className="j-salon-col" aria-label={etiquette}>
        <div className="j-salon-haut">
          <span className="j-salon-jeu">{jeu}</span>
          {coin}
        </div>
        <div className="j-salon-milieu">{children}</div>
        {bas && <div className="j-salon-bas">{bas}</div>}
      </section>
      {demo && (
        <div className="j-salon-demo">
          <span className="j-salon-etiquette">Comment jouer</span>
          {demo}
        </div>
      )}
    </div>
  );
}

/**
 * Quitter le salon, dans le coin de chaque écran. Pendant une partie (`enPartie`), une question d'abord : un appui à côté
 * ne doit pas faire perdre. Dans le salon et à la fin, on sort tout de suite.
 */
export function BoutonQuitter({ libelle, question, texte, enPartie, quitter, classeFeuille }: { libelle: string; question: string; /** Ce qu'on perd en partant. */ texte: string; enPartie?: boolean; quitter: () => Promise<void>; classeFeuille?: string }) {
  const [demande, setDemande] = useState(false);
  const [part, setPart] = useState(false);
  const partir = async () => {
    setPart(true);
    await quitter();
  };
  return (
    <>
      <button type="button" className="bl-rond" aria-label={libelle} aria-haspopup={enPartie ? "dialog" : undefined} onClick={() => (enPartie ? setDemande(true) : void partir())}>
        <Icone nom="sortie" />
      </button>
      <FeuilleAide ouverte={demande} surFermer={() => setDemande(false)} titre={question} className={classeFeuille}>
        <p>{texte}</p>
        <button type="button" className="bouton" aria-busy={part} onClick={() => void partir()}>
          Quitter
        </button>
        <button type="button" className="bouton second" onClick={() => setDemande(false)}>
          Rester
        </button>
      </FeuilleAide>
    </>
  );
}

/** Dans un groupe de choix uniques, les flèches passent au choix voisin. À poser sur la racine d'un écran : les feuilles comprises. */
export function flechesChoix(e: KeyboardEvent) {
  const sens = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  const choix = (e.target as Element).closest?.("[role=radio]");
  const groupe = choix?.closest("[role=radiogroup]");
  if (!sens || !groupe) return;
  const tous = [...groupe.querySelectorAll<HTMLButtonElement>("[role=radio]:not(:disabled)")];
  const suivant = tous[(tous.indexOf(choix as HTMLButtonElement) + sens + tous.length) % tous.length];
  if (!suivant) return;
  e.preventDefault();
  suivant.focus();
  suivant.click();
}

/** Qui es-tu ? Sans compte : un pseudo et une figurine, puis on entre. Avec un compte, cet écran n'existe pas. */
export function EcranQui({ jeu, coin, demo, entrer }: { jeu: string; coin: ReactNode; demo?: ReactNode; entrer: (pseudo: string, figurine: string) => Promise<Reponse> }) {
  const [pseudo, setPseudo] = useState("");
  const champ = useSaisieRattrapee<HTMLInputElement>(pseudo, setPseudo);
  const [figurine, setFigurine] = useState<string>(FIGURINE_BASE);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  useEffect(() => {
    try {
      const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "null") as { pseudo?: string; figurine?: string } | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (localStorage n'existe pas sur le serveur)
      if (m?.pseudo && !champ.current?.value) setPseudo(m.pseudo);
      if (m?.figurine) setFigurine(m.figurine);
    } catch {
      /* rien de gardé */
    }
  }, [champ]);
  const id = "j-qui";
  return (
    <form
      className="j-qui-form"
      aria-labelledby={id}
      onSubmit={async (e) => {
        e.preventDefault();
        setEnCours(true);
        const r = await entrer(pseudo.trim(), figurine);
        setEnCours(false);
        if (r.ok) localStorage.setItem(MEMOIRE, JSON.stringify({ pseudo: pseudo.trim(), figurine }));
        else setErreur(r.message);
      }}
    >
      <CadreSalon
        jeu={jeu}
        coin={coin}
        demo={demo}
        bas={
          <button type="submit" className="bouton large" disabled={!pseudo.trim()} aria-busy={enCours}>
            Entrer dans le salon
          </button>
        }
      >
        <div className="j-qui">
          <h1 id={id} className="j-salon-titre">
            Qui es-tu ?
          </h1>
          <label className="j-qui-pseudo">
            <span className="cache">Ton pseudo</span>
            <input ref={champ} className="saisie" value={pseudo} onChange={(e) => setPseudo(e.target.value)} maxLength={LONGUEUR_PSEUDO} placeholder="Ton pseudo" autoComplete="nickname" required />
          </label>
          <div className="j-figurines" role="radiogroup" aria-label="Ta figurine">
            {[...FIGURINES, ...SPECIALES, FIGURINE_BASE].map((f) => (
              <button key={f} type="button" role="radio" aria-checked={figurine === f} aria-label={f === FIGURINE_BASE ? "Neutre" : (SURNOMS[f] ?? f)} onClick={() => setFigurine(f)}>
                <img {...portraitNet(f, 128)} alt="" />
              </button>
            ))}
          </div>
          <p className="j-note">Avec un compte, cette étape saute.</p>
          <MessageErreur texte={erreur} />
        </div>
      </CadreSalon>
    </form>
  );
}

/** Le code du salon, en grand, et « Inviter » : la feuille de partage au téléphone, le lien copié ailleurs. */
export function CodeSalon({ code, jeu, complet }: { code: string; jeu: string; /** Plus de place : on n'invite plus. */ complet?: boolean }) {
  const [copie, setCopie] = useState(false);
  const partager = async () => {
    const url = `${location.origin}/jouer/${code}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ url, title: jeu });
      else {
        await navigator.clipboard.writeText(url);
        setCopie(true);
        setTimeout(() => setCopie(false), 2000);
      }
    } catch {
      /* partage annulé */
    }
  };
  return (
    <div className="j-code-salon">
      <span className="j-salon-etiquette">Salon</span>
      <h1 aria-label={`Code du salon : ${code.split("").join(" ")}`}>{code}</h1>
      {!complet && (
        <button type="button" className="bouton second" onClick={partager}>
          <Icone nom={copie ? "coche" : "plus"} />
          {copie ? "Lien copié" : "Inviter"}
        </button>
      )}
    </div>
  );
}

/** Les joueurs présents, sur leur couleur dès que le jeu en donne une (src/lib/joueurs.ts), et les places libres pour compléter la rangée. */
export function Places({ joueurs, max, moi }: { joueurs: JoueurSalon[]; max: number; moi?: string }) {
  const libres = Math.max(0, Math.min(max, Math.ceil((joueurs.length + 1) / 4) * 4) - joueurs.length);
  return (
    <ul className="j-places" aria-label="Joueurs">
      {joueurs.map((j) => (
        <li key={j.id} data-hors={j.enLigne === false ? "" : undefined} data-hote={j.hote ? "" : undefined} data-moi={j.id === moi ? "" : undefined}>
          {j.couleur === undefined ? (
            <>
              <img {...portraitNet(j.figurine, 128)} alt="" />
              <span>{j.nom}</span>
            </>
          ) : (
            <>
              <img className="mq-portrait" {...portraitNet(j.figurine, 128)} alt="" style={teinte(j.couleur)} />
              <Nom couleur={j.couleur}>{j.nom}</Nom>
            </>
          )}
        </li>
      ))}
      {Array.from({ length: libres }, (_, i) => (
        <li key={`libre-${i}`} data-libre="" aria-hidden="true">
          <i />
          <span>Libre</span>
        </li>
      ))}
    </ul>
  );
}

/** Les réglages résumés en une ligne ; un appui ouvre la feuille des réglages. */
export function LigneReglages({ onOuvrir, children }: { onOuvrir: () => void; children: ReactNode }) {
  return (
    <button type="button" className="j-ligne-reglages" onClick={onOuvrir} aria-label="Réglages de la partie" aria-haspopup="dialog">
      <Icone nom="reglages" />
      <span className="j-ligne-reglages-texte">{children}</span>
      <Icone nom="droite" />
    </button>
  );
}

/**
 * « Sur l'accueil : Visible / Cachée », le même réglage dans tous les jeux (docs/design/parties-en-cours/README.md) : la partie s'affiche
 * dans le carrousel des membres, ou on n'entre qu'avec le code. Seul l'hôte le voit. `className` : la ligne de réglage du jeu.
 */
export function SurAccueil({ code, hote, className }: { code: string; hote: boolean; className: string }) {
  const [visible, setVisible] = useState(true);
  const adresse = `/api/salons/${code}/accueil`;
  useEffect(() => {
    if (!hote) return;
    let vivant = true;
    void fetch(adresse, { cache: "no-store" })
      .then((r) => r.json())
      .then((r: { visible: boolean | null }) => vivant && r.visible !== null && setVisible(r.visible))
      .catch(() => {});
    return () => {
      vivant = false;
    };
  }, [adresse, hote]);
  if (!hote) return null;
  const choisir = async (v: boolean) => {
    setVisible(v);
    const garde = await fetch(adresse, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visible: v }) }).then((r) => r.ok, () => false);
    if (!garde) setVisible(!v);
  };
  return (
    <div className={className}>
      <span>Sur l&apos;accueil</span>
      <div className="bl-segments" role="radiogroup" aria-label="Sur l'accueil">
        {[true, false].map((v) => (
          <button key={String(v)} type="button" role="radio" aria-checked={visible === v} onClick={() => v !== visible && void choisir(v)}>
            {v ? "Visible" : "Cachée"}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Le bas du salon : « Lancer la partie » pour l'hôte, l'attente pour les autres. */
export function LancerOuAttendre({ hote, nomHote, pret, onLancer, attente = "En attente des joueurs", libelle = "Lancer la partie" }: { hote: boolean; nomHote?: string; pret: boolean; onLancer: () => Promise<unknown>; attente?: string; libelle?: string }) {
  const [lance, setLance] = useState(false);
  if (!hote)
    return (
      <p className="j-statut">
        <span className="j-points" />
        {nomHote ? `En attente de ${nomHote}` : "En attente du lancement"}
      </p>
    );
  return (
    <button
      type="button"
      className="bouton large"
      disabled={!pret}
      aria-busy={lance}
      onClick={async () => {
        setLance(true);
        await onLancer();
        setLance(false);
      }}
    >
      {pret ? libelle : attente}
    </button>
  );
}

/** Le haut de l'écran de fin : un tampon, le chiffre qui compte, et quelques chiffres en dessous. */
export function Bilan({ tampon, ferme, chiffre, legende, stats }: { tampon: string; ferme?: boolean; chiffre?: ReactNode; legende?: string; stats?: { valeur: ReactNode; nom: string; rouge?: boolean }[] }) {
  return (
    <div className="j-bilan">
      <p className="j-tampon" data-ferme={ferme ? "" : undefined}>
        {tampon}
      </p>
      {chiffre !== undefined && (
        <p className="j-chiffre">
          {chiffre}
          {legende && <small>{legende}</small>}
        </p>
      )}
      {stats && stats.length > 0 && (
        <dl className="j-stats">
          {stats.map((s) => (
            <div key={s.nom} data-rouge={s.rouge ? "" : undefined}>
              <dd>{s.valeur}</dd>
              <dt>{s.nom}</dt>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** Le bas de la fin : « Rejouer » pour l'hôte (et revenir aux réglages), l'attente pour les autres. */
export function Rejouer({ hote, nomHote, onRejouer, onSalon }: { hote: boolean; nomHote?: string; onRejouer: () => void; onSalon?: () => void }) {
  if (!hote)
    return (
      <p className="j-statut">
        <span className="j-points" />
        {nomHote ? `En attente de ${nomHote}` : "En attente de la suite"}
      </p>
    );
  return (
    <>
      {onSalon && (
        <button type="button" className="bouton second" onClick={onSalon}>
          Changer les réglages
        </button>
      )}
      <button type="button" className="bouton large" onClick={onRejouer}>
        Rejouer
      </button>
    </>
  );
}
