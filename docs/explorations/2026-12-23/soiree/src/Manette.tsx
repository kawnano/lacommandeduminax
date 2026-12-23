/* eslint-disable @next/next/no-img-element -- images déjà à la bonne taille */
/**
 * Le téléphone, la manette de chacun. À chaque instant, une seule chose à faire, en gros : le reste se regarde sur le grand écran.
 * Ce que je suis seul à savoir (la cible, mon choix au coffre) ne s'affiche qu'ici.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { creerManette } from "@/lib/poids-lourd/melee";
import { surnomDe } from "@/lib/bande";
import { IDS as FIGURINES } from "@/lib/poids-lourd/regles";
import { DUREES, EPREUVES, EQUIPES, IDS_EPREUVES, POSES, SURPRISES, type Geste, type PriveManette, type Projectile, type VueBalance, type VueCoffre, type VueManette, type VueQui, type VueQuiz, de, nomCourt } from "./commun";
import { Affiche, couleurDe, fichier, Minuteur, ordinal, signe, Tete } from "./communs";
import { Magot } from "./magot/Manette";
import { Butin, part, surCadran, Zones } from "./Ecran";

type Envoyer = (g: Geste) => void;
type Prive<K extends PriveManette["id"]> = Extract<PriveManette, { id: K }>;
const vibrer = (ms: number | number[]) => void navigator.vibrate?.(ms);

/** Entrer dans la soirée : une figurine, un pseudo, un bouton. */
export function Rejoindre({ code, depart, surRejoint, erreur }: { code: string; depart?: { nom: string; figurine: string }; surRejoint: (nom: string, figurine: string) => void; erreur?: string | null }) {
  const [figurine, setFigurine] = useState(depart?.figurine ?? "gobelin");
  const [nom, setNom] = useState(depart?.nom ?? "");
  return (
    <form
      className="gs-tel gs-rejoindre"
      onSubmit={(e) => {
        e.preventDefault();
        surRejoint(nom, figurine);
      }}
    >
      <p className="gs-code-tel">{code}</p>
      <img className="gs-moi" src={fichier(`/bande/entiere/${figurine}.webp`)} alt={surnomDe(figurine)} width={300} height={400} />
      <div className="gs-figurines" role="radiogroup" aria-label="Ta figurine">
        {FIGURINES.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={f === figurine} aria-label={surnomDe(f)} onClick={() => setFigurine(f)}>
            <img src={fichier(`/bande/portraits/${f}-128.webp`)} alt="" width={128} height={128} />
          </button>
        ))}
      </div>
      <label>
        <span className="cache">Ton pseudo</span>
        <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={14} placeholder={nomCourt(figurine)} autoComplete="nickname" enterKeyHint="go" />
      </label>
      {erreur && <p className="gs-erreur" role="alert">{erreur}</p>}
      <button type="submit" className="gs-b gs-b-action">Rejoindre</button>
    </form>
  );
}

export function Manette({ vue, envoyer, photo, surEnregistrer, coupe }: { vue: VueManette; envoyer: Envoyer; photo: string | null; surEnregistrer?: () => void; coupe?: boolean }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const [regie, setRegie] = useState(false);
  // Le téléphone vibre quand c'est à moi.
  const signal = `${vue.phase}${vue.numero}${vue.jeu && "n" in vue.jeu ? vue.jeu.n : ""}${vue.prive?.id === "balance" && vue.prive.donneur}`;
  const avant = useRef(signal);
  useEffect(() => {
    if (avant.current === signal) return;
    avant.current = signal;
    if (vue.phase === "regle" || vue.phase === "jeu" || vue.phase === "photo") vibrer(30);
  }, [signal, vue.phase]);
  if (!moi) return null;
  const j = vue.jeu;
  return (
    <div className="gs-tel" style={couleurDe(moi)} data-phase={vue.phase} data-jeu={j?.id}>
      <header>
        <Tete j={moi} nom={false} />
        <p>
          <b>{moi.nom}</b>
          {vue.phase !== "salon" && moi.points !== null && <span>{moi.points} points</span>}
          {moi.equipe !== null && <span>{EQUIPES[moi.equipe].nom}</span>}
        </p>
        {vue.phase !== "salon" && moi.place > 0 && vue.numero > 0 && <strong>{ordinal(moi.place)}</strong>}
        {moi.hote && vue.phase !== "salon" && vue.phase !== "souvenir" && (
          <button type="button" className="gs-regie" aria-label="Régie" aria-expanded={regie} onClick={() => setRegie((x) => !x)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M12 5v14M19 5v14" /><circle cx="5" cy="9" r="2.6" /><circle cx="12" cy="15" r="2.6" /><circle cx="19" cy="8" r="2.6" /></svg>
          </button>
        )}
      </header>
      <main key={`${vue.phase}${vue.numero}${j && "n" in j ? j.n : ""}`}>
        <Ecrans vue={vue} envoyer={envoyer} photo={photo} surEnregistrer={surEnregistrer} />
      </main>
      {regie && moi.hote && <Regie vue={vue} envoyer={envoyer} fermer={() => setRegie(false)} />}
      {vue.pause && !regie && (
        <div className="gs-voile">
          <h2>{vue.pause === "ecran" ? "Le grand écran a décroché" : "Pause"}</h2>
          {vue.pause === "hote" && moi.hote && <button type="button" className="gs-b gs-b-action" onClick={() => envoyer({ type: "pause", oui: false })}>Reprendre</button>}
        </div>
      )}
      <Recu recu={vue.recu} />
      {coupe && (
        <div className="gs-voile">
          <h2>Connexion perdue</h2>
          <p>Ta place est gardée</p>
        </div>
      )}
    </div>
  );
}

function Ecrans({ vue, envoyer, photo, surEnregistrer }: { vue: VueManette; envoyer: Envoyer; photo: string | null; surEnregistrer?: () => void }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi)!;
  const { jeu: j, prive: p } = vue;
  const minuteur = <Minuteur reste={vue.reste} duree={vue.duree} arrete={!!vue.pause} cle={`${vue.phase}${vue.numero}${j && "n" in j ? j.n : ""}`} />;
  switch (vue.phase) {
    case "salon":
      return <Salon vue={vue} envoyer={envoyer} />;
    case "tirage": {
      const t = vue.tirage!;
      if ((vue.reglages.choix === "vote" && !t.par) || t.par === vue.moi)
        return (
          <>
            <h1>{t.par ? "Choisis pour tous" : "Vote"}</h1>
            <div className="gs-votes-tel">
              {t.propositions.map((e) => (
                <button key={e} type="button" aria-pressed={t.votes[vue.moi] === e || t.choisie === e} disabled={!!t.choisie} onClick={() => envoyer({ type: "proposer", epreuve: e })}>
                  <Affiche id={e} />
                  <b>{EPREUVES[e].nom}</b>
                </button>
              ))}
            </div>
            {minuteur}
          </>
        );
      return (
        <>
          <h1>{t.par ? `${vue.joueurs.find((x) => x.id === t.par)?.nom} choisit` : "Vise quelqu'un"}</h1>
          <Lancer vue={vue} envoyer={envoyer} />
        </>
      );
    }
    case "regle": {
      const e = EPREUVES[vue.epreuve!];
      if (moi.pret)
        return (
          <>
            <h1>Prêt</h1>
            <p className="gs-aide">On attend les autres</p>
            <Lancer vue={vue} envoyer={envoyer} />
          </>
        );
      return (
        <>
          <h1>{e.nom}</h1>
          <Geste id={vue.epreuve!} />
          <p className="gs-aide">{e.manette}</p>
          <button type="button" className="gs-b gs-b-action gs-b-grand" onClick={() => envoyer({ type: "pret" })}>Prêt</button>
        </>
      );
    }
    case "jeu":
      if (!p || !j) return <Regarde texte="Tu joues la prochaine" />;
      if (p.id === "quiz" && j.id === "quiz") return <>{<Quiz j={j} p={p} moi={vue.moi} envoyer={envoyer} />}{minuteur}</>;
      if (p.id === "balance" && j.id === "balance") return <><Balance j={j} p={p} vue={vue} envoyer={envoyer} />{minuteur}</>;
      if (p.id === "poids") return p.etat === "dehors" ? <Public p={p} vue={vue} envoyer={envoyer} /> : <Lutte p={p} envoyer={envoyer} />;
      if (p.id === "controle") return <Course p={p} envoyer={envoyer} />;
      if (p.id === "qui" && j.id === "qui") return <><Qui j={j} p={p} vue={vue} envoyer={envoyer} />{minuteur}</>;
      if (p.id === "coffre" && j.id === "coffre") return <><Coffre j={j} p={p} envoyer={envoyer} /></>;
      if (p.id === "magot" && j.id === "magot") return <><Magot j={j} p={p} vue={vue} envoyer={envoyer} />{(j.etape === "choix" || j.etape === "doute") && <Minuteur reste={vue.reste} duree={vue.duree} arrete={!!vue.pause} cle={`magot${j.n}${j.etape}`} />}</>;
      return null;
    case "bilan":
      return (
        <div className="gs-bilan">
          {moi.points === null ? <h1>Mystère</h1> : (
            <>
              <strong key={moi.gain}>{signe(moi.gain ?? 0)}</strong>
              <h1>{ordinal(moi.place)} sur {vue.joueurs.length}</h1>
            </>
          )}
          <Lancer vue={vue} envoyer={envoyer} />
        </div>
      );
    case "surprise": {
      const s = vue.surprise!;
      const moiDedans = s.de === vue.moi || s.vers === vue.moi;
      return (
        <div className="gs-bilan" data-touche={moiDedans || undefined}>
          <h1>{SURPRISES[s.id].nom}</h1>
          {s.id === "impots" && moiDedans && <strong>{signe(s.vers === vue.moi ? s.montant : -s.montant)}</strong>}
          <p>{s.id === "alliance" && moiDedans ? `Tu gagnes avec ${vue.joueurs.find((x) => x.id === (s.de === vue.moi ? s.vers : s.de))?.nom}` : s.id === "choix" && moiDedans ? "À toi de choisir la suite" : s.id === "prime" && s.de === vue.moi ? "Tout le monde veut te battre" : s.id === "echange" && moiDedans ? `Tu prends les points ${de(vue.joueurs.find((x) => x.id === (s.de === vue.moi ? s.vers : s.de))?.nom ?? "")}` : SURPRISES[s.id].texte}</p>
          <Lancer vue={vue} envoyer={envoyer} />
        </div>
      );
    }
    case "ceremonie":
      return (
        <>
          <h1>{vue.ceremonie?.pas === "premier" && vue.ceremonie.podium[0] === vue.moi ? "Tu as gagné" : "Applaudis"}</h1>
          <button type="button" className="gs-b gs-bravo" onClick={() => { vibrer(12); envoyer({ type: "applaudir" }); envoyer({ type: "sauter" }); }}>
            <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 38 10 27a4 4 0 0 1 6-5l9 9M25 31 14 18a4 4 0 0 1 6-5l12 13M32 26 23 16a4 4 0 0 1 6-5l15 16c2 2 3 0 3-3v-5c0-5 7-5 7 0v16c0 13-9 20-19 20-7 0-11-3-15-9" /><path d="M41 8l2-5M49 11l4-4M33 6 32 1" /></svg>
          </button>
        </>
      );
    case "photo":
      if (vue.photo?.prise) return <Regarde texte="C'est dans la boîte" />;
      return (
        <>
          <h1>Prends la pose</h1>
          <div className="gs-poses">
            {POSES.map((x) => (
              <button key={x.id} type="button" aria-pressed={moi.pose === x.id} aria-label={x.nom} onClick={() => { vibrer(12); envoyer({ type: "poser", pose: x.id }); }}>
                <img src={fichier(`/soiree/tetes/${moi.figurine}-${x.id}.webp`)} alt="" width={200} height={200} />
              </button>
            ))}
          </div>
          {minuteur}
        </>
      );
    case "souvenir":
      return <SouvenirTel vue={vue} photo={photo} envoyer={envoyer} surEnregistrer={surEnregistrer} />;
  }
}

const Regarde = ({ texte }: { texte: string }) => (
  <div className="gs-regarde">
    <svg viewBox="0 0 96 72" aria-hidden="true"><rect x="6" y="6" width="84" height="50" rx="8" /><path d="M34 66h28" /><i /></svg>
    <h1>{texte}</h1>
  </div>
);
const Sauter = ({ envoyer }: { envoyer: Envoyer }) => (
  <button type="button" className="gs-b gs-b-saut" onPointerDown={() => { vibrer(15); envoyer({ type: "sauter" }); }} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && envoyer({ type: "sauter" })}>
    Saute
  </button>
);

/** Ce que font les pouces, en dessin : un petit téléphone par épreuve. */
function Geste({ id }: { id: string }) {
  return (
    <svg className="gs-geste" data-g={id} viewBox="0 0 160 100" aria-hidden="true">
      <rect x="4" y="4" width="152" height="92" rx="16" className="corps" />
      {id === "controle" && <><rect x="26" y="26" width="108" height="48" rx="14" className="cle" /><circle cx="80" cy="52" r="15" className="doigt" /></>}
      {id === "quiz" && [0, 1, 2, 3].map((i) => <rect key={i} x={20 + (i % 2) * 62} y={18 + Math.floor(i / 2) * 34} width="58" height={30} rx="8" className={`c${i}`} />)}
      {id === "quiz" && <circle cx="111" cy="33" r="11" className="doigt" />}
      {id === "coffre" && <><rect x="22" y="18" width="116" height="64" rx="14" className="c0" /><circle cx="80" cy="54" r="14" className="doigt" /></>}
      {id === "poids" && <><circle cx="44" cy="54" r="22" className="cle" /><circle cx="44" cy="54" r="10" className="doigt" /><circle cx="122" cy="62" r="15" className="c0" /><circle cx="94" cy="72" r="11" className="c1" /></>}
      {id === "magot" && <><rect x="20" y="20" width="56" height="60" rx="12" className="c2" /><rect x="84" y="20" width="56" height="60" rx="12" className="c0" /><circle cx="112" cy="56" r="13" className="doigt" /></>}
      {id === "qui" && [0, 1, 2].map((i) => <circle key={i} cx={38 + i * 42} cy="50" r="17" className={`c${i}`} />)}
      {id === "qui" && <circle cx="80" cy="60" r="11" className="doigt" />}
      {id === "balance" && <><path d="M30 80A50 50 0 0 1 130 80Z" className="cadran" /><path d="M80 80 104 44" className="aig" /><circle cx="104" cy="44" r="10" className="doigt" /></>}
    </svg>
  );
}

// --- Le salon : je suis dans la soirée ; l'hôte règle et lance ------------------------------------
function Salon({ vue, envoyer }: { vue: VueManette; envoyer: Envoyer }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi)!;
  const r = vue.reglages;
  const regler = (x: Partial<typeof r>) => envoyer({ type: "regler", reglages: x });
  const basculer = (e: (typeof IDS_EPREUVES)[number]) => regler({ epreuves: r.epreuves.includes(e) ? r.epreuves.filter((x) => x !== e) : [...r.epreuves, e] });
  const [ouvert, setOuvert] = useState(false);
  return (
    <div className="gs-salon">
      {moi.hote ? <Sauter envoyer={envoyer} /> : <Lancer vue={vue} envoyer={envoyer} />}
      {moi.hote ? (
        <>
          <div className="gs-choix" role="radiogroup" aria-label="Nombre d'épreuves">
            {DUREES.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={r.nombre === n} onClick={() => regler({ nombre: n })}>
                <b>{n}</b> épreuves
              </button>
            ))}
          </div>
          <div className="gs-choix" role="radiogroup" aria-label="Choix des épreuves">
            <button type="button" role="radio" aria-checked={r.choix === "hasard"} onClick={() => regler({ choix: "hasard" })}>Au hasard</button>
            <button type="button" role="radio" aria-checked={r.choix === "vote"} onClick={() => regler({ choix: "vote" })}>On vote</button>
          </div>
          <div className="gs-choix gs-choix-libre">
            <button type="button" aria-pressed={r.surprises} onClick={() => regler({ surprises: !r.surprises })}>Surprises</button>
            <button type="button" aria-pressed={r.equipes} onClick={() => regler({ equipes: !r.equipes })}>Équipes</button>
            <button type="button" aria-expanded={ouvert} onClick={() => setOuvert((x) => !x)}>{r.epreuves.length === IDS_EPREUVES.length ? "Toutes" : r.epreuves.length} les épreuves</button>
          </div>
          {ouvert && (
            <div className="gs-liste-epreuves">
              {IDS_EPREUVES.map((e) => (
                <button key={e} type="button" aria-pressed={r.epreuves.includes(e)} aria-label={EPREUVES[e].nom} onClick={() => basculer(e)}>
                  <Affiche id={e} />
                </button>
              ))}
            </div>
          )}
          <button type="button" className="gs-b gs-b-action gs-b-grand" disabled={vue.joueurs.length < 2} onClick={() => envoyer({ type: "lancer" })}>Lancer la soirée</button>
        </>
      ) : (
        <p className="gs-aide">{vue.joueurs.find((j) => j.hote)?.nom} lance la soirée</p>
      )}
    </div>
  );
}
function Regie({ vue, envoyer, fermer }: { vue: VueManette; envoyer: Envoyer; fermer: () => void }) {
  return (
    <div className="gs-voile gs-voile-regie" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <h2>Régie</h2>
      <button type="button" className="gs-b" onClick={() => envoyer({ type: "pause", oui: !vue.pause })}>{vue.pause ? "Reprendre" : "Pause"}</button>
      <button type="button" className="gs-b" onClick={() => { envoyer({ type: "passer" }); fermer(); }}>Passer</button>
      <ul>
        {vue.joueurs.filter((j) => j.id !== vue.moi).map((j) => (
          <li key={j.id}>
            <Tete j={j} />
            <button type="button" aria-label={`Retirer ${j.nom}`} onClick={() => envoyer({ type: "retirer", id: j.id })}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="gs-b gs-b-action" onClick={fermer}>Fermer</button>
    </div>
  );
}

// --- Les épreuves --------------------------------------------------------------------------------
const LETTRES = ["A", "B", "C", "D"];
function Quiz({ j, p, moi, envoyer }: { j: VueQuiz; p: Prive<"quiz">; moi: string; envoyer: Envoyer }) {
  const g = j.gains?.[moi] ?? 0;
  return (
    <div className="gs-quiz" data-etape={j.etape} data-repondu={p.mien !== null || undefined}>
      {j.etape === "revele" && <strong className="gs-verdict" data-rate={!g || undefined}>{g ? signe(g) : p.mien === null ? "Trop tard" : "Raté"}</strong>}
      {j.choix.map((c, i) => (
        <button key={i} type="button" data-c={i} aria-pressed={p.mien === i} data-bonne={j.bonne === i || undefined} disabled={p.mien !== null || j.etape === "revele"} onClick={() => { vibrer(20); envoyer({ type: "reponse", choix: i }); }}>
          <i>{LETTRES[i]}</i>
          <span>{c}</span>
        </button>
      ))}
    </div>
  );
}

function Balance({ j, p, vue, envoyer }: { j: VueBalance; p: Prive<"balance">; vue: VueManette; envoyer: Envoyer }) {
  const [position, setPosition] = useState(p.mien ?? 50);
  const [texte, setTexte] = useState("");
  const zone = useRef<SVGSVGElement>(null);
  const donneur = vue.joueurs.find((x) => x.id === j.donneur);
  const pose = !p.donneur && j.etape === "poser" && !p.valide;
  const suivre = (e: React.PointerEvent) => {
    if (!pose || (e.type === "pointermove" && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    const r = zone.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 216 - 108;
    const y = ((e.clientY - r.top) / r.height) * 122 - 108;
    const a = Math.atan2(Math.max(0.01, -y), x);
    setPosition(Math.round((1 - a / Math.PI) * 1000) / 10);
  };
  const [ax, ay] = surCadran(position, 88);
  const g = j.gains?.[vue.moi];
  const zones = p.cible;
  return (
    <div className="gs-balance">
      <h1>{p.donneur ? (j.etape === "indice" ? "Donne un indice" : (j.indice ?? "Trop tard")) : j.etape === "indice" ? `${donneur?.nom} cherche` : (j.indice ?? "Pas d'indice")}</h1>
      <svg ref={zone} viewBox="-108 -108 216 122" onPointerDown={suivre} onPointerMove={suivre} data-pose={pose || undefined} role={pose ? "slider" : undefined} aria-label={pose ? "Ton aiguille" : undefined} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(position)} tabIndex={pose ? 0 : undefined}
        onKeyDown={(e) => { const d = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (d && pose) setPosition((x) => Math.max(0, Math.min(100, x + d))); }}>
        <path d={part(0, 100, 104)} fill="#1c2f50" />
        <path d={part(0, 100, 99)} fill="#fdf6e3" />
        {zones !== null && <Zones cible={zones} r={97} />}
        {Array.from({ length: 11 }, (_, i) => {
          const [a, b] = surCadran(i * 10, 97);
          const [c, d] = surCadran(i * 10, i % 5 ? 90 : 84);
          return <path key={i} d={`M${a} ${b}L${c} ${d}`} stroke="#1c2f50" strokeWidth="2.4" strokeLinecap="round" />;
        })}
        {!p.donneur && (j.etape !== "indice") && <path d={`M0 0L${ax} ${ay}`} stroke="var(--mq)" strokeWidth="7" strokeLinecap="round" />}
        {!p.donneur && j.etape !== "indice" && pose && <circle cx={surCadran(position, 74)[0]} cy={surCadran(position, 74)[1]} r="13" fill="var(--mq)" stroke="#1c2f50" strokeWidth="3" />}
        <circle r="12" fill="#1c2f50" />
      </svg>
      <div className="gs-bouts"><b>{j.gauche}</b><b>{j.droite}</b></div>
      {g !== undefined ? <strong className="gs-verdict" data-rate={!g || undefined}>{g ? signe(g) : "Raté"}</strong> : p.donneur && j.etape === "indice" ? (
        <form onSubmit={(e) => { e.preventDefault(); if (texte.trim()) envoyer({ type: "indice", texte }); }}>
          <label><span className="cache">Ton indice</span><input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={40} placeholder="Un mot, une image" enterKeyHint="send" /></label>
          <button type="submit" className="gs-b gs-b-action" disabled={!texte.trim()}>Envoyer</button>
        </form>
      ) : pose ? (
        <button type="button" className="gs-b gs-b-action gs-b-grand" onClick={() => { vibrer(20); envoyer({ type: "aiguille", position, valide: true }); }}>Valider</button>
      ) : (
        <p className="gs-aide">{p.donneur ? "Ne dis rien" : j.etape === "indice" ? "Attends son indice" : "Posée"}</p>
      )}
    </div>
  );
}

function Lutte({ p, envoyer }: { p: Prive<"poids">; envoyer: Envoyer }) {
  const zone = useRef<HTMLDivElement>(null);
  const manche = useRef<HTMLDivElement>(null);
  const envoi = useRef(envoyer);
  useEffect(() => void (envoi.current = envoyer), [envoyer]);
  useEffect(() => {
    const z = zone.current!;
    const m = manche.current!;
    const pouce = m.firstElementChild as HTMLElement;
    const arret = new AbortController();
    const manette = creerManette((e) => envoi.current({ type: "entree", ...e }));
    const etat = { x: 0, z: 0, frappe: false, saisir: false };
    const partir = () => manette({ ...etat });
    // La direction part au plus vingt fois par seconde : un dernier envoi rattrape celui qui a été retenu.
    const rattrape = setInterval(partir, 60);
    const R = 52;
    let doigt: { id: number; x: number; y: number } | null = null;
    const appuis = new Map<number, HTMLElement>();
    const saisir = (id: number) => {
      try {
        z.setPointerCapture(id);
      } catch {
        /* doigt déjà levé */
      }
    };
    const bouger = (e: PointerEvent) => {
      if (!doigt) return;
      let [x, y] = [e.clientX - doigt.x, e.clientY - doigt.y];
      const l = Math.hypot(x, y);
      if (l > R) [x, y] = [(x * R) / l, (y * R) / l];
      pouce.style.transform = `translate(${x}px,${y}px)`;
      Object.assign(etat, { x: x / R, z: y / R });
      partir();
    };
    const o = { signal: arret.signal };
    z.addEventListener("pointerdown", (e) => {
      const b = (e.target as Element).closest<HTMLElement>("[data-b]");
      e.preventDefault();
      if (b) {
        appuis.set(e.pointerId, b);
        b.dataset.appui = "";
        etat[b.dataset.b as "frappe" | "saisir"] = true;
        vibrer(12);
        partir();
        return saisir(e.pointerId);
      }
      if (doigt) return;
      const r = z.getBoundingClientRect();
      doigt = { id: e.pointerId, x: e.clientX, y: e.clientY };
      m.style.left = `${e.clientX - r.left}px`;
      m.style.top = `${e.clientY - r.top}px`;
      saisir(e.pointerId);
      bouger(e);
    }, o);
    z.addEventListener("pointermove", (e) => e.pointerId === doigt?.id && bouger(e), o);
    const lever = (e: PointerEvent) => {
      const b = appuis.get(e.pointerId);
      if (b) {
        appuis.delete(e.pointerId);
        delete b.dataset.appui;
        etat[b.dataset.b as "frappe" | "saisir"] = false;
        partir();
      }
      if (e.pointerId !== doigt?.id) return;
      doigt = null;
      Object.assign(etat, { x: 0, z: 0 });
      pouce.style.transform = m.style.left = m.style.top = "";
      partir();
    };
    z.addEventListener("pointerup", lever, o);
    z.addEventListener("pointercancel", lever, o);
    z.addEventListener("contextmenu", (e) => e.preventDefault(), o);
    // Le clavier, pour essayer sur un ordinateur : flèches, espace pour charger, M pour saisir.
    const touches = new Set<string>();
    const clavier = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!["arrowleft", "arrowright", "arrowup", "arrowdown", " ", "m"].includes(k) || (e.target as Element).closest?.("input")) return;
      e.preventDefault();
      if (e.type === "keydown") touches.add(k);
      else touches.delete(k);
      Object.assign(etat, { x: Number(touches.has("arrowright")) - Number(touches.has("arrowleft")), z: Number(touches.has("arrowdown")) - Number(touches.has("arrowup")), frappe: touches.has(" "), saisir: touches.has("m") });
      partir();
    };
    window.addEventListener("keydown", clavier, o);
    window.addEventListener("keyup", clavier, o);
    return () => {
      arret.abort();
      clearInterval(rattrape);
      manette({ x: 0, z: 0, frappe: false, saisir: false });
    };
  }, []);
  return (
    <div className="gs-lutte" ref={zone} data-etat={p.etat}>
      {p.etat === "leve" && <p className="gs-alerte">Débats-toi</p>}
      <div className="gs-manche" ref={manche} aria-hidden="true"><i /></div>
      <button type="button" className="gs-touche" data-b="saisir" tabIndex={-1}>{p.etat === "porte" ? "Jeter" : "Saisir"}</button>
      <button type="button" className="gs-touche" data-b="frappe" tabIndex={-1}>Charger</button>
    </div>
  );
}
function Public({ p, vue, envoyer }: { p: Prive<"poids">; vue: VueManette; envoyer: Envoyer }) {
  const [attend, setAttend] = useState(false);
  useEffect(() => {
    const debut = setTimeout(() => setAttend(p.recharge > 0), 0);
    const t = setTimeout(() => setAttend(false), p.recharge);
    return () => {
      clearTimeout(debut);
      clearTimeout(t);
    };
  }, [p.recharge]);
  return (
    <>
      <h1>Sorti. Venge-toi</h1>
      <div className="gs-tetes" data-attend={attend || undefined}>
        {p.cibles.map((id) => {
          const j = vue.joueurs.find((x) => x.id === id);
          return j && (
            <button key={id} type="button" disabled={attend} onClick={() => { vibrer(20); envoyer({ type: "lancerSur", id }); }}>
              <Tete j={j} />
            </button>
          );
        })}
      </div>
      <p className="gs-aide">Touche quelqu&apos;un pour lui lancer quelque chose</p>
      <div className="gs-recharge" key={p.recharge > 0 ? "attend" : "pret"} data-attend={attend || undefined}><i /></div>
    </>
  );
}

function Course({ p, envoyer }: { p: Prive<"controle">; envoyer: Envoyer }) {
  const n = useRef(0);
  const [tenu, setTenu] = useState(false);
  const envoi = useRef(envoyer);
  useEffect(() => void (envoi.current = envoyer), [envoyer]);
  const dire = (oui: boolean) => {
    setTenu(oui);
    envoi.current({ type: "avancer", tenu: oui, n: ++n.current });
  };
  // Pris : le doigt doit se relever.
  const pris = p.etat === "pris";
  useEffect(() => {
    if (pris) vibrer([60, 40, 60]);
  }, [pris]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key !== " " || e.repeat) return;
      e.preventDefault();
      dire(e.type === "keydown");
    };
    addEventListener("keydown", f);
    addEventListener("keyup", f);
    return () => {
      removeEventListener("keydown", f);
      removeEventListener("keyup", f);
    };
  }, []);
  if (p.etat === "arrive") return <Sifflet attente={p.siffle} envoyer={envoyer} />;
  return (
    <button
      type="button"
      className="gs-avancer"
      data-etat={p.etat}
      data-tenu={tenu || undefined}
      style={{ "--p": p.avance } as CSSProperties}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); vibrer(10); dire(true); }}
      onPointerUp={() => dire(false)}
      onPointerCancel={() => dire(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <i />
      <b>{pris ? "Vu" : p.etat === "attend" ? "Prépare-toi" : tenu ? "Lâche à temps" : "Tiens pour avancer"}</b>
    </button>
  );
}

/** Arrivé : on siffle, et le contrôleur se retourne sur ceux qui courent encore. */
function Sifflet({ attente, envoyer }: { attente: number; envoyer: Envoyer }) {
  return (
    <>
      <h1>Tu es passé</h1>
      <button type="button" className="gs-b gs-siffle" disabled={attente > 0} onPointerDown={() => { vibrer([15, 20, 15]); envoyer({ type: "siffler" }); }} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && envoyer({ type: "siffler" })}>
        <svg viewBox="0 0 96 72" aria-hidden="true"><path d="M8 20h48v14c10 4 16 12 16 20a22 22 0 0 1-44 0c0-6 2-10 5-14H8Z" /><circle cx="50" cy="52" r="8" /><path d="M66 18l10-10M74 28l14-4M56 12l2-10" /></svg>
        Siffle
      </button>
      <div className="gs-recharge" key={attente > 0 ? "attend" : "pret"} data-attend={attente > 0 || undefined} style={{ "--duree": "6s" } as CSSProperties}><i /></div>
      <p className="gs-aide">Il se retourne sur les autres</p>
    </>
  );
}

function Qui({ j, p, vue, envoyer }: { j: VueQui; p: Prive<"qui">; vue: VueManette; envoyer: Envoyer }) {
  const g = j.gains?.[vue.moi];
  return (
    <>
      <h1 className="gs-question">{j.question}</h1>
      {j.etape === "revele" && <strong className="gs-verdict" data-rate={!g || undefined}>{g ? signe(g) : "Personne avec toi"}</strong>}
      <div className="gs-tetes">
        {vue.joueurs.map((x) => (
          <button key={x.id} type="button" aria-pressed={p.mien === x.id} data-elu={j.elus.includes(x.id) || undefined} disabled={p.mien !== null || j.etape === "revele"} onClick={() => { vibrer(20); envoyer({ type: "voter", id: x.id }); }}>
            <Tete j={x} moi={vue.moi} />
          </button>
        ))}
      </div>
    </>
  );
}
function Coffre({ j, p, envoyer }: { j: VueCoffre; p: Prive<"coffre">; envoyer: Envoyer }) {
  useEffect(() => {
    if (p.etat === "coince") vibrer([120, 60, 120, 60, 200]);
  }, [p.etat]);
  if (p.etat === "sorti" || p.etat === "coince")
    return (
      <div className="gs-bilan" data-coince={p.etat === "coince" || undefined}>
        <strong data-rate={p.etat === "coince" || undefined}>{p.etat === "coince" ? "Coincé" : signe(p.mien)}</strong>
        <p>{p.etat === "coince" ? "Tu repars sans rien" : j.issue ? "Dans ta poche" : "Tu es dehors"}</p>
      </div>
    );
  const monte = p.etat === "dedans";
  return (
    <button type="button" className="gs-sortir" data-monte={monte || undefined} disabled={!monte} onPointerDown={() => { vibrer(25); envoyer({ type: "sortir" }); }} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && envoyer({ type: "sortir" })}>
      {monte ? <Butin depuis={j.depuis} cle={j.n} muet /> : <strong className="gs-butin">0</strong>}
      <b>{monte ? "Sors" : "Le coffre s'ouvre"}</b>
    </button>
  );
}

// --- Entre les épreuves : lancer quelque chose à quelqu'un, sur la télé ----------------------------
const Dessin = ({ quoi }: { quoi: Projectile }) =>
  quoi === "tomate" ? (
    <svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="28" rx="18" ry="16" fill="#e02a1c" /><ellipse cx="17" cy="22" rx="5" ry="3.4" fill="#ff7a62" transform="rotate(-28 17 22)" /><path d="M24 15c-3-5-9-5-12-2 4 0 6 2 7 5 2-2 4-2 5-1 1-1 4-1 6 1 0-3 2-5 6-5-3-3-9-3-12 2Zm-1.5 0L22 6h4l-.6 9Z" fill="#3f9a3a" /></svg>
  ) : (
    <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 24c0 8 1 13-1 20" stroke="#3f9a3a" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M24 36c5-6 11-5 13-4-2 5-8 7-13 4Z" fill="#3f9a3a" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={24 + Math.cos((i * Math.PI) / 3) * 8.5} cy={17 + Math.sin((i * Math.PI) / 3) * 8.5} r="6.4" fill={i % 2 ? "#ff9ccb" : "#ff6fae"} />)}<circle cx="24" cy="17" r="5.6" fill="#ffc526" /></svg>
  );
function Lancer({ vue, envoyer }: { vue: VueManette; envoyer: Envoyer }) {
  const [quoi, setQuoi] = useState<Projectile>("tomate");
  const [vols, setVols] = useState<{ n: number; id: string; quoi: Projectile }[]>([]);
  const attend = useRef(false);
  const jeter = (id: string) => {
    if (id === vue.moi) {
      vibrer(15);
      return envoyer({ type: "sauter" });
    }
    if (attend.current) return;
    attend.current = true;
    setTimeout(() => (attend.current = false), 350);
    vibrer(12);
    envoyer({ type: "jeter", quoi, id });
    setVols((l) => [...l.slice(-5), { n: (l.at(-1)?.n ?? 0) + 1, id, quoi }]);
  };
  return (
    <div className="gs-lancer">
      <div role="radiogroup" aria-label="Quoi lancer">
        {(["tomate", "fleur"] as const).map((q) => (
          <button key={q} type="button" role="radio" aria-checked={q === quoi} aria-label={q === "tomate" ? "Une tomate" : "Une fleur"} onClick={() => setQuoi(q)}>
            <Dessin quoi={q} />
          </button>
        ))}
      </div>
      <div className="gs-tetes">
        {[...vue.joueurs.map((j) => j.id), "ia"].map((id) => {
          const j = vue.joueurs.find((x) => x.id === id);
          return (
            <button key={id} type="button" aria-label={id === vue.moi ? "Saute" : `Lancer à ${j?.nom ?? "L'IA"}`} onPointerDown={() => jeter(id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && jeter(id)}>
              {j ? <Tete j={j} /> : <span className="gs-tete" style={{ "--mq": "#c8d4ff" } as CSSProperties}><img src={fichier("/bande/portraits/fee-256.webp")} alt="" width={128} height={128} draggable={false} /><b>L&apos;IA</b></span>}
              {id === vue.moi && <em>Saute</em>}
              {vols.filter((v) => v.id === id).map((v) => <i key={v.n} data-q={v.quoi}><Dessin quoi={v.quoi} /></i>)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
/** Ce que je prends en pleine figure s'écrase aussi sur mon téléphone. */
function Recu({ recu }: { recu: VueManette["recu"] }) {
  const n = recu?.n ?? 0;
  const [premier] = useState(n);
  const neuf = n > premier;
  useEffect(() => {
    if (neuf) vibrer([30, 30, 30]);
  }, [n, neuf]);
  if (!recu || !neuf) return null;
  return (
    <div className="gs-recu" key={n} data-q={recu.quoi} style={{ "--x": `${20 + ((n * 37) % 60)}%`, "--y": `${22 + ((n * 23) % 40)}%`, "--a": `${(n * 71) % 360}deg` } as CSSProperties} aria-hidden="true">
      {recu.quoi === "tomate" ? <svg viewBox="-60 -60 120 120"><path d="M0-34C14-52 30-36 27-22c20-10 34 8 17 20 18 8 8 30-10 25 2 20-20 26-27 11-6 24-30 20-27 0-20 10-34-8-18-22-22-4-20-30 0-28-8-20 14-34 38-18Z" /><circle cx="-46" cy="-34" r="6" /><circle cx="48" cy="38" r="7" /><circle cx="-8" cy="54" r="5" /><circle cx="50" cy="-34" r="4" /></svg> : <Dessin quoi="fleur" />}
    </div>
  );
}

function SouvenirTel({ vue, photo, envoyer, surEnregistrer }: { vue: VueManette; photo: string | null; envoyer: Envoyer; surEnregistrer?: () => void }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi)!;
  return (
    <div className="gs-souvenir-tel">
      {photo && <img src={photo} alt="La photo de groupe" />}
      <h1>{moi.place === 1 ? "Tu as gagné la soirée" : `${ordinal(moi.place)} sur ${vue.joueurs.length}`}</h1>
      {vue.trophee && <p className="gs-mon-trophee"><b>{vue.trophee.nom}</b>{vue.trophee.detail}</p>}
      <ul>
        {vue.bilan.map((b, i) => (
          <li key={i}>
            <span>{EPREUVES[b.epreuve].nom}</span>
            <small>{ordinal(b.place)}</small>
            <b>{signe(b.gain)}</b>
          </li>
        ))}
      </ul>
      {surEnregistrer && <button type="button" className="gs-b" disabled={!photo} onClick={surEnregistrer}>Garder la photo</button>}
      {moi.hote && <button type="button" className="gs-b gs-b-action" onClick={() => envoyer({ type: "rejouer" })}>Rejouer</button>}
    </div>
  );
}
