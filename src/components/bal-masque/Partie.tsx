"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FeuilleAide } from "@/components/jeux/aide";
import { teinte, Tete as TeteMarquee } from "@/components/jeux/marque";
import { BoutonReglages } from "@/components/site/Reglages";
import { Icone } from "@/components/ui/Icone";
import { ENCORE, MAX_TOURS, TOURS, type Carte, type Genre, type IdBal, type MotIntrus, type Voix } from "@/lib/bal-masque/regles";
import { DUREES, type InviteVue, type PartieBalVue, type VueBal } from "@/lib/bal-masque/salon";
import { CommentJouer, Tete, useTactile, type Scene } from "./commun";
import { nomCourt, nomDansPhrase, nomDe } from "./noms";
import { jouerSon } from "./sons";
import type { Agir, Recu } from "./useSalonBal";

/** La partie, seul ou à distance : la même. Tout vient du serveur ; ici on lit son carton, on écrit son indice, on vote. */
export function Partie({ recu, agir, scene, quitter }: { recu: Recu; agir: Agir; scene: Scene; quitter: () => void }) {
  const { vue, ecart } = recu;
  const p = vue.partie!;
  const { phase } = vue;
  const moi = p.gens.find((g) => g.id === p.moi) ?? null;
  const vote = phase === "vote" && !!moi;
  const cle = `${p.numero}-${p.tour}`;
  const [designe, setDesigne] = useState<{ cle: string; id: IdBal } | null>(null);
  const choisi = vote && designe?.cle === cle ? designe.id : null;
  const comptes = useComptes(vue, p);
  const tombe = scene.tombe === p.numero;

  const designer = (id: IdBal) => {
    if (!vote || id === p.moi) return;
    setDesigne({ cle, id });
    jouerSon("choix");
  };
  const { toucherRef, moteur } = scene;
  useEffect(() => {
    toucherRef.current = designer;
    return () => {
      toucherRef.current = null;
    };
  });
  // Le projecteur reste sur celui qu'on désigne, même quand quelqu'un parle pendant le vote.
  const parole = !!p.remarque;
  useEffect(() => {
    if (vote) moteur.current?.designer(choisi);
  }, [vote, choisi, parole, moteur]);

  return (
    <>
      <div className="bm-hud">
        {moi && phase !== "carton" && <MonMot key={p.numero} p={p} />}
        <Annonce vue={vue} p={p} tombe={tombe} />
        <div className="bm-feuillet" data-bas="">
          <div className="bm-etapes">
            <b>Indices</b>
            <Etapes p={p} vote={["vote", "votes", "masque", "sauve"].includes(phase)} />
            {p.finLe !== null && <Minuteur key={p.finLe} fin={p.finLe - ecart} />}
          </div>
          <Carnet p={p} phase={phase} choisi={choisi} comptes={comptes} tombe={tombe} designer={vote ? designer : null} />
          <div className="bm-action">
            <Action key={cle} vue={vue} p={p} moi={moi} choisi={choisi} comptes={comptes} agir={agir} />
          </div>
        </div>
      </div>
      {phase === "carton" && moi && !moi.pret && <Carton key={p.numero} p={p} sans={vue.reglages.sans} agir={agir} />}
      <MenuPartie quitter={quitter} />
    </>
  );
}

/** Une petite tête : celle d'un joueur sur sa couleur, avec ses trois lettres ; celle de l'ordinateur sans rien. */
function Figure({ p, id }: { p: PartieBalVue; id: IdBal }) {
  const joueurs = p.gens.flatMap((g) => (g.couleur === null ? [] : [{ id: g.id, nom: g.nom ?? "", figurine: g.id, couleur: g.couleur }]));
  if (joueurs.some((j) => j.id === id)) return <TeteMarquee joueurs={joueurs} id={id} moi={p.moi ?? undefined} />;
  return <Tete id={id} nom={id === p.moi ? "Toi" : nomDe(p, id)} toi={id === p.moi} />;
}

const DITS: Record<Genre, { ton: string; un: string }> = {
  mot: { ton: "Ton mot", un: "un mot" },
  personnage: { ton: "Ton personnage", un: "un personnage" },
  film: { ton: "Ton film", un: "un film" },
  serie: { ton: "Ta série", un: "une série" },
  artiste: { ton: "Ton artiste", un: "un artiste" },
  morceau: { ton: "Ton morceau", un: "un morceau" },
};

/** L'affiche, la photo ou la pochette d'une carte, par notre serveur. Sans image (catalogue muet), le texte suffit. */
function Affiche({ carte }: { carte: Carte }) {
  const [etat, setEtat] = useState<"attend" | "la" | "rate">("attend");
  if (etat === "rate") return null;
  return (
    <span className="bm-affiche" data-attend={etat === "attend" || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- déjà réduite par notre serveur */}
      <img src={`/api/bal-masque/carton/${carte.id}`} alt="" onLoad={() => setEtat("la")} onError={() => setEtat("rate")} />
    </span>
  );
}

/** Ce qu'il y a d'écrit sur mon carton : l'image, le nom, d'où il vient, et une phrase pour qui ne connaît pas. */
function Recto({ p, vu = true, note }: { p: PartieBalVue; vu?: boolean; note?: string }) {
  return (
    <>
      {p.carte && <Affiche carte={p.carte} />}
      <small>{p.mot ? DITS[p.genre].ton : "Tu es l'intrus"}</small>
      <b style={lettres(p.mot ?? "Rien")}>{vu ? (p.mot ?? "Rien") : ""}</b>
      {p.carte && vu && (
        <>
          <i>{p.carte.sous}</i>
          <span>{p.carte.texte}</span>
        </>
      )}
      {note && <span className={p.carte ? "bm-note" : undefined}>{note}</span>}
    </>
  );
}
/** La longueur du plus long mot, pour que le nom tienne dans la largeur. */
const lettres = (t: string) => ({ "--lettres": Math.max(8, ...t.split(/[ -]/).map((x) => x.length)) }) as CSSProperties;

/** Mon carton reste sous les yeux. Un mot : un appui le cache aux voisins. Illustré : un appui le rouvre, et on peut l'y cacher. */
function MonMot({ p }: { p: PartieBalVue }) {
  const [cache, setCache] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const { mot, carte } = p;
  const { ton } = DITS[p.genre];
  if (carte)
    return (
      <>
        <button
          type="button"
          className="bm-mot"
          data-image=""
          data-cache={cache || undefined}
          aria-label={cache ? "Montrer ton carton" : `${ton} : ${mot}. Relire ton carton`}
          onClick={() => {
            setCache(false);
            setOuvert(true);
          }}
        >
          <Affiche carte={carte} />
          <span>
            <small>{ton}</small>
            <b>{mot}</b>
          </span>
        </button>
        {ouvert && (
          <div className="bm-carton" role="dialog" aria-label="Ton carton" onClick={(e) => e.target === e.currentTarget && setOuvert(false)}>
            <div className="bm-carte" data-image="">
              <span className="bm-face bm-recto" data-pose="">
                <Recto p={p} />
              </span>
            </div>
            <div className="bm-duo">
              <button type="button" className="bm-bouton bm-rouge" autoFocus onClick={() => setOuvert(false)}>
                OK
              </button>
              <button
                type="button"
                className="bm-bouton"
                onClick={() => {
                  setCache(true);
                  setOuvert(false);
                }}
              >
                Cacher
              </button>
            </div>
          </div>
        )}
      </>
    );
  return (
    <button type="button" className="bm-mot" data-cache={cache || undefined} aria-label={cache ? "Montrer ton carton" : `Ton carton : ${mot ?? "rien"}. Le cacher`} onClick={() => setCache(!cache)}>
      <small>{mot ? ton : "Ton carton"}</small>
      <b>{mot ?? "Rien"}</b>
    </button>
  );
}

/** Les deux derniers tours et le vote : la ligne garde sa largeur quand on ajoute des tours. */
function Etapes({ p, vote }: { p: PartieBalVue; vote: boolean }) {
  const t = Math.max(TOURS, p.tour);
  return (
    <>
      {[t - 1, t].map((n) => (
        <span key={n} aria-current={(!vote && n === p.tour) || undefined}>
          Tour {n}
        </span>
      ))}
      <span aria-current={vote || undefined}>Vote</span>
    </>
  );
}

function Minuteur({ fin }: { fin: number }) {
  const [reste, setReste] = useState<number | null>(null);
  useEffect(() => {
    const lire = () => setReste(Math.max(0, Math.ceil((fin - Date.now()) / 1000)));
    lire();
    const t = setInterval(lire, 250);
    return () => clearInterval(t);
  }, [fin]);
  return (
    <span className="bm-minuteur" data-vite={(reste !== null && reste <= 10) || undefined} role="timer" aria-label="Temps restant">
      {reste ?? ""}
    </span>
  );
}

/** Les votes tombent un par un, au même rythme que dans la salle. */
function useComptes(vue: VueBal, p: PartieBalVue) {
  const cle = `${p.numero}-${p.tour}`;
  const [n, setN] = useState({ cle, vus: 0 });
  const enCours = vue.phase === "votes";
  useEffect(() => {
    if (!enCours) return;
    let vus = 1;
    const voir = () => setN({ cle, vus: vus++ });
    const premier = setTimeout(voir, 0);
    const t = setInterval(voir, DUREES.voix);
    return () => {
      clearTimeout(premier);
      clearInterval(t);
    };
  }, [enCours, cle]);
  return (p.votes ?? []).slice(0, vue.phase === "sauve" ? undefined : n.cle === cle ? n.vus : 0);
}

/** Le carnet de bal : qui a dit quoi, qui a voté, et les voix. Pendant le vote, on y choisit quelqu'un. */
function Carnet({ p, phase, choisi, comptes, tombe, designer }: { p: PartieBalVue; phase: VueBal["phase"]; choisi: IdBal | null; comptes: { de: IdBal; pour: Voix }[]; tombe: boolean; designer: ((id: IdBal) => void) | null }) {
  const liste = useRef<HTMLUListElement>(null);
  const vu = p.parle ?? choisi;
  useEffect(() => {
    if (vu) liste.current?.querySelector(`[data-id=${vu}]`)?.scrollIntoView({ block: "nearest" });
  }, [vu]);
  return (
    <ul className="bm-carnet" ref={liste} data-vote={designer ? "" : undefined}>
      {p.gens.map((g) => {
        const toi = g.id === p.moi;
        const role = phase === "masque" && tombe && p.revele?.id === g.id ? p.revele.role : null;
        const voix = comptes.filter((v) => v.pour === g.id);
        const contenu = (
          <>
            <Tete id={g.id} nom="" couleur={g.couleur} />
            <span className="bm-dits">
              <b className={g.couleur === null ? undefined : "mq-nom"} style={g.couleur === null ? undefined : teinte(g.couleur)}>
                {toi ? "Toi" : nomCourt(p, g.id)}
              </b>
              <span>
                {role && <em data-role={role}>{role === "intrus" ? "Intrus" : "Invité"}</em>} {g.indices.join(", ") || (role ? "" : "\u00a0")}
              </span>
            </span>
            {voix.length > 0 && (
              <span className="bm-voix" data-foule={voix.length > 3 || undefined} aria-label={`${voix.length} voix`}>
                {voix.map((v) => (
                  <Figure key={v.de} p={p} id={v.de} />
                ))}
              </span>
            )}
            {phase === "vote" && g.pret && g.joueur && (
              <span className="bm-pret" role="img" aria-label="a voté">
                <Icone nom="coche" />
              </span>
            )}
          </>
        );
        return (
          <li key={g.id} data-id={g.id} data-toi={toi || undefined} data-parle={p.parle === g.id || undefined}>
            {designer && !toi ? (
              <button type="button" aria-pressed={choisi === g.id} data-son="aucun" onClick={() => designer(g.id)}>
                {contenu}
              </button>
            ) : (
              <div>{contenu}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Le bas du feuillet : ce qu'il y a à faire maintenant, ou ce qu'on attend. */
function Action({ vue, p, moi, choisi, comptes, agir }: { vue: VueBal; p: PartieBalVue; moi: InviteVue | null; choisi: IdBal | null; comptes: { de: IdBal; pour: Voix }[]; agir: Agir }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const { phase } = vue;
  if (phase === "votes" || phase === "sauve") {
    const encore = comptes.filter((v) => v.pour === ENCORE);
    if (!encore.length) return <p>Les votes tombent</p>;
    return (
      <div className="bm-choix">
        <p>Encore un tour</p>
        <span className="bm-voix">
          {encore.map((v) => (
            <Figure key={v.de} p={p} id={v.de} />
          ))}
        </span>
      </div>
    );
  }
  if (!moi) return <p>Tu joues la prochaine partie</p>;
  if (phase === "carton") return <p>{moi.pret && "Les autres lisent leur carton"}</p>;
  if (phase === "indices" && p.parle && !p.dit) return p.parle === moi.id ? <Indice seul={vue.seul} mot={p.mot} agir={agir} /> : <p>{nomDe(p, p.parle)} réfléchit</p>;
  if (phase !== "vote") return null;

  const voter = async (pour: Voix) => {
    setEnvoi(true);
    const r = await agir({ type: "voter", pour });
    setEnvoi(false);
    setErreur(r.ok || r.erreur === "MAUVAISE_PHASE" ? null : r.message);
  };
  const manquent = p.gens.filter((g) => g.joueur && !g.pret).length;
  const deja = p.vote !== null && (!choisi || choisi === p.vote);
  return (
    <>
      <div className="bm-choix">
        <p role={erreur ? "alert" : undefined} data-erreur={erreur ? "" : undefined}>
          {erreur ?? (p.vote && manquent ? (manquent > 1 ? `Encore ${manquent} votes` : "Encore un vote") : "Qui est l'intrus ?")}
        </p>
        {p.tour < MAX_TOURS && (
          <button type="button" className="bm-encore" aria-pressed={p.vote === ENCORE} disabled={envoi} onClick={() => voter(ENCORE)}>
            Encore un tour
          </button>
        )}
      </div>
      <button type="button" className="bm-bouton bm-rouge" disabled={!choisi || deja || envoi} onClick={() => choisi && voter(choisi)}>
        {deja ? "A voté" : choisi ? `Démasquer ${nomDansPhrase(p, choisi)}` : "Choisis quelqu'un"}
      </button>
    </>
  );
}

/** À moi de parler : un seul mot. Le serveur dit pourquoi il refuse, à la place de la question. */
function Indice({ seul, mot, agir }: { seul: boolean; mot: string | null; agir: Agir }) {
  const tactile = useTactile();
  const champ = useRef<HTMLInputElement>(null);
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  useEffect(() => {
    if (!tactile) champ.current?.focus();
  }, [tactile]);
  return (
    <form
      autoComplete="off"
      onSubmit={async (e) => {
        e.preventDefault();
        setEnvoi(true);
        const r = await agir({ type: "dire", mot: texte.trim() || " " });
        setEnvoi(false);
        if (r.ok) return champ.current?.blur();
        if (r.erreur === "MAUVAISE_PHASE") return;
        setErreur(texte.trim() ? r.message : "Écris un mot.");
        champ.current?.focus();
      }}
    >
      <div className="bm-question">
        <label htmlFor="bm-indice" data-erreur={erreur ? "" : undefined} aria-live="polite">
          {erreur ?? (mot ? "Ton indice" : "Fais semblant")}
        </label>
        {seul && (
          <button
            type="button"
            onClick={async () => {
              const r = await agir({ type: "idee" });
              if (r.ok && r.donnees.idee) {
                setTexte(r.donnees.idee);
                setErreur(null);
              }
            }}
          >
            Une idée ?
          </button>
        )}
      </div>
      <input
        ref={champ}
        id="bm-indice"
        className="bm-saisie"
        value={texte}
        maxLength={24}
        enterKeyHint="send"
        autoCapitalize="sentences"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Un seul mot"
        onChange={(e) => {
          setTexte(e.target.value);
          setErreur(null);
        }}
      />
      <button type="submit" className="bm-bouton bm-rouge" disabled={envoi} aria-busy={envoi}>
        Dire
      </button>
    </form>
  );
}

/** Ce qu'on sait de l'intrus en lisant son carton. */
function note(p: PartieBalVue, sans: MotIntrus): string {
  const { un } = DITS[p.genre];
  if (!p.mot) return `Les autres ont ${un}. Écoute et fais semblant.`;
  return sans === "rien" ? "L'intrus n'a rien." : `L'intrus a ${un} proche${sans === "parfois" ? ", ou rien" : ""}. C'est peut-être toi.`;
}
/** Le carton d'invitation : on le retourne pour lire ce qu'on a. */
function Carton({ p, sans, agir }: { p: PartieBalVue; sans: MotIntrus; agir: Agir }) {
  const [vu, setVu] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const ok = useRef<HTMLButtonElement>(null);
  return (
    <div className="bm-carton">
      <button
        type="button"
        className="bm-carte"
        data-image={p.carte ? "" : undefined}
        data-vu={vu || undefined}
        data-son="aucun"
        aria-label={vu ? `Ton carton : ${p.mot ?? "rien, tu es l'intrus"}` : "Retourner ton carton"}
        onClick={() => {
          if (vu) return;
          setVu(true);
          jouerSon("carton");
          setTimeout(() => ok.current?.focus({ preventScroll: true }), 50);
        }}
      >
        <span className="bm-dedans">
          <span className="bm-face bm-dos">
            <Loup />
            <b>Touche ton carton</b>
          </span>
          <span className="bm-face bm-recto">
            <Recto p={p} vu={vu} note={note(p, sans)} />
          </span>
        </span>
      </button>
      <button
        ref={ok}
        type="button"
        className="bm-bouton bm-rouge"
        data-cache={!vu || undefined}
        disabled={!vu || envoi}
        onClick={async () => {
          setEnvoi(true);
          await agir({ type: "pret" });
          setEnvoi(false);
        }}
      >
        C&apos;est retenu
      </button>
    </div>
  );
}
export const Loup = () => (
  <svg viewBox="0 0 100 50" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M50 14C42 7 24 9 4 3c1 20 9 38 27 39 12 0 14-12 19-12s7 12 19 12c18-1 26-19 27-39-20 6-38 4-46 11zM29 18c8 0 13 5 13 8s-5 5-11 5-13-3-13-8c0-3 5-5 11-5zm42 0c6 0 11 2 11 5 0 5-7 8-13 8s-11-2-11-5 5-8 13-8z"
    />
  </svg>
);

function Annonce({ vue, p, tombe }: { vue: VueBal; p: PartieBalVue; tombe: boolean }) {
  let titre = "";
  let texte = "";
  if (vue.phase === "suite") {
    titre = `Tour ${p.tour}`;
    texte = [p.raison === "egal" ? "Égalité." : p.raison === "hesite" ? "Vous hésitez encore." : "", p.raison && p.tour === MAX_TOURS ? "C'est le dernier." : ""].join(" ").trim();
  } else if (vue.phase === "sauve") {
    titre = "Égalité";
    texte = "L'intrus s'en sort";
  } else if (vue.phase === "masque" && tombe && p.revele) {
    titre = p.revele.role === "intrus" ? "L'intrus" : "Un invité";
    texte = p.revele.id === p.moi ? "C'était toi" : nomDe(p, p.revele.id);
  }
  return (
    <div className="bm-annonce" aria-live="assertive">
      {titre && (
        <div key={titre}>
          <b>{titre}</b>
          {texte && <p>{texte}</p>}
        </div>
      )}
    </div>
  );
}

/** Les boutons en haut à droite pendant la partie. Le serveur mène le bal, même seul : il continue pendant qu'on les ouvre, et le menu le dit. */
function MenuPartie({ quitter }: { quitter: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [aide, setAide] = useState(false);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) setOuvert((o) => !o);
    };
    addEventListener("keydown", touche);
    return () => removeEventListener("keydown", touche);
  }, []);
  return (
    <>
      <div className="bm-coin bm-coin-partie">
        <span>
          <button type="button" className="bm-rond" aria-label="Pause" onClick={() => setOuvert(true)}>
            <Icone nom="pause" />
          </button>
          <BoutonReglages className="bm-rond" />
        </span>
      </div>
      {ouvert && (
        <section className="bm-ecran bm-centre" aria-label="Pause">
          <div className="bm-carton-menu">
            <h2>Le bal continue</h2>
            <button type="button" className="bm-bouton bm-rouge" autoFocus onClick={() => setOuvert(false)}>
              Reprendre
            </button>
            <button type="button" className="bm-bouton" aria-haspopup="dialog" onClick={() => setAide(true)}>
              Comment jouer
            </button>
            <div className="bm-duo">
              <button type="button" className="bm-bouton" onClick={quitter}>
                Quitter
              </button>
              <BoutonReglages className="bm-rond" />
            </div>
          </div>
        </section>
      )}
      <FeuilleAide ouverte={aide} surFermer={() => setAide(false)} className="bm-feuille">
        <CommentJouer />
      </FeuilleAide>
    </>
  );
}

/** La fin : qui gagne, les deux cartons, qui était l'intrus. `children` : rejouer, changer. */
export function Fin({ p, children }: { p: PartieBalVue; children: ReactNode }) {
  const f = p.fin!;
  const intrus = p.moi === f.intrus;
  const titre = f.gagne === "invites" ? (intrus ? "Les invités t'ont eu" : "Les invités gagnent") : intrus ? "Personne ne t'a eu" : `${nomDe(p, f.intrus)} vous a bien eus`;
  const avecImages = !!f.carte;
  const bloc = (nom: string, mot: string, carte: Carte | null, gens: InviteVue[]) => (
    <div>
      {avecImages && (carte ? <Affiche carte={carte} /> : <span className="bm-affiche" data-rien="" />)}
      <small>{nom}</small>
      <b style={lettres(mot)}>{mot}</b>
      {avecImages && <i>{carte?.sous}</i>}
      <p>
        {gens.map((g) => (
          <Figure key={g.id} p={p} id={g.id} />
        ))}
      </p>
    </div>
  );
  return (
    <section className="bm-ecran bm-panneau bm-fin" aria-label="Fin de la partie">
      <h2>{titre}</h2>
      <div className="bm-bas" data-bas="">
        <div className="bm-mots">
          {bloc("Invités", f.mot, f.carte, p.gens.filter((g) => g.id !== f.intrus))}
          {bloc("L'intrus", f.motIntrus ?? "Rien", f.carteIntrus, p.gens.filter((g) => g.id === f.intrus))}
        </div>
        {children}
      </div>
    </section>
  );
}
