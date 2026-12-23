"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres et affiches relayées par notre serveur */
import { useEffect, useEffectEvent, useState } from "react";
import { LONGUEUR_REPONSE, NOMS_PAQUETS, repere, type JoueurFileVue, type ReponseFile, type VueFile } from "@/lib/file";
import { FIGURINES, portraitNet } from "@/lib/figurines";
import { Tete } from "@/components/jeux/marque";
import { ChercherOeuvre } from "@/components/balance/Salon";
import { Affiche, Bas, Boulon, Coche, Haut, Membre, Micro, Minuteur, Mot, Oeil, Quitter, Reponse, useMaintenant, type Agir, type Decalage } from "./commun";
import { deroule, retournes } from "./grandhuit/horloge";
import { useSonsAppel } from "./sons";

type Props = { vue: VueFile; agir: Agir; noms: Record<string, string>; decalage: Decalage };

/** L'appel : les tickets se retournent un par un, les nuls sont marqués, le train descend (en 3D), puis le résultat. */
type MomentAppel = "appel" | "nuls" | "descente" | "verdict";

function useAppel(vue: VueFile, decalage: Decalage, descend: boolean): { appeles: number; moment: MomentAppel } {
  const m = vue.manche!;
  const appelLe = m.appelLe;
  const maintenant = useMaintenant(appelLe !== null, decalage, 100);
  if (appelLe === null) return { appeles: 0, moment: "appel" };
  const t = (maintenant - appelLe) / 1000;
  const d = deroule(m.file.length, m.nuls?.length ?? 0, descend);
  const moment = t >= d.verdict ? "verdict" : d.depart !== null && t >= d.depart ? "descente" : t >= d.fini ? "nuls" : "appel";
  return { appeles: retournes(t, m.file.length), moment };
}

const texteNuls = (n: number) => (n ? (n > 1 ? `${n} nuls` : "1 nul") : "Tour parfait");

/**
 * La partie : en haut la manche, les boulons et mon ticket ; la carte ; le milieu selon le moment (écrire sa réponse, se ranger,
 * l'appel) ; en bas le minuteur et une seule action. `relief` : le milieu est laissé libre, le train du grand huit s'y voit ;
 * sinon la file s'y dessine à plat. Dans les deux cas, le 1 est en bas et le plus grand en haut.
 */
export function PartieFile({ vue, agir, noms, decalage, relief, descend, vu, voir }: Props & { relief: boolean; descend: boolean; vu: boolean; voir: () => void }) {
  const m = vue.manche!;
  const { appeles, moment } = useAppel(vue, decalage, descend);
  const appel = vue.phase === "appel";
  const marques = appel && moment !== "appel";
  const verdict = appel && moment === "verdict";
  useSonsAppel(appeles, marques);
  const nuls = m.nuls?.length ?? 0;
  // Les boulons ne tombent qu'une fois les nuls marqués : avant, le compte dirait le résultat.
  const boulons = appel && !marques ? Math.min(vue.reglages.patience, vue.patience + nuls) : vue.patience;

  return (
    <div className="bl-ecran lf-partie" data-phase={vue.phase} data-moment={appel ? moment : undefined}>
      <HautPartie vue={vue} agir={agir} vu={vu} voir={voir} boulons={boulons} />
      <div className="lf-carte">
        <p>{NOMS_PAQUETS[m.carte.paquet]}</p>
        <h1>{m.carte.question}</h1>
        {verdict && !relief && (
          <span className="lf-tampon" data-nul={nuls ? "" : undefined}>
            {texteNuls(nuls)}
          </span>
        )}
      </div>
      <aside className="lf-manches" aria-label="Manches jouées">
        <ol>
          {vue.historique
            .filter((h) => !(appel && !verdict && h.numero === m.numero))
            .map((h) => (
              <li key={h.numero} data-nul={h.nuls ? "" : undefined}>
                <p>{h.question}</p>
                <b>{h.nuls ? texteNuls(h.nuls) : "Parfait"}</b>
              </li>
            ))}
        </ol>
      </aside>
      {relief && <div className="lf-libre" />}
      {relief && verdict && (
        <p className="lf-annonce" data-quai={descend ? undefined : ""} role="status">
          {texteNuls(nuls)}
        </p>
      )}
      {vue.phase === "ecrire" ? (
        <Ecrire key={m.numero} vue={vue} agir={agir} noms={noms} decalage={decalage} vu={vu} voir={voir} />
      ) : (
        <File vue={vue} agir={agir} noms={noms} decalage={decalage} relief={relief} appeles={appeles} marques={marques} verdict={verdict} />
      )}
    </div>
  );
}

function HautPartie({ vue, agir, vu, voir, boulons }: { vue: VueFile; agir: Agir; vu: boolean; voir: () => void; boulons: number }) {
  const m = vue.manche!;
  return (
    <div className="bl-haut lf-haut">
      <span className="lf-haut-gauche">
        <Quitter agir={agir} enPartie />
        <span className="lf-manche">
          {m.numero}/{m.total}
        </span>
      </span>
      <span className="lf-patience" role="img" aria-label={`Boulons ${boulons} sur ${vue.reglages.patience}`}>
        {Array.from({ length: vue.reglages.patience }, (_, i) => (
          <Boulon key={i} tombe={i >= boulons} />
        ))}
      </span>
      {m.ticket !== null ? (
        <button type="button" className="lf-ticket-petit" onClick={voir} aria-label={vu ? `Mon ticket : ${m.ticket}, cacher` : "Voir mon ticket"}>
          {vu ? <span className="lf-pop">{m.ticket}</span> : <Oeil />}
        </button>
      ) : (
        <span className="lf-ticket-petit" data-vide="" aria-hidden="true" />
      )}
    </div>
  );
}

// --- Écrire sa réponse ------------------------------------------------------------------------

type Genre = ReponseFile["genre"];
/** La sorte d'œuvre que la carte demande, pour que la recherche s'ouvre dessus. */
const sorteOeuvre = (question: string) => (/jeu/i.test(question) ? "jeu" : /anime/i.test(question) ? "anime" : /album|musique|chanson/i.test(question) ? "album" : /livre|manga/i.test(question) ? "livre" : "film");

function Ecrire({ vue, agir, noms, decalage, vu, voir }: Props & { vu: boolean; voir: () => void }) {
  const m = vue.manche!;
  const r = vue.reglages;
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const joue = m.ticket !== null;
  const valide = !!moi?.valide;
  const [genre, setGenre] = useState<Genre>(m.carte.oeuvre ? "oeuvre" : "mot");
  const [mot, setMot] = useState("");
  const [membre, setMembre] = useState<string | null>(null);
  const [oeuvre, setOeuvre] = useState<{ titre: string; image: string | null } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const reponse: ReponseFile | null =
    genre === "mot" ? (mot.trim() ? { genre, texte: mot.trim() } : null) : genre === "membre" ? (membre ? { genre, figurine: membre } : null) : oeuvre ? { genre, ...oeuvre } : null;
  const pret = r.oral || !!reponse;
  const joueurs = vue.joueurs.filter((j) => j.joue);

  const valider = async () => {
    if (!joue || (!valide && !pret)) return;
    setEnvoi(true);
    await agir({ type: "repondre", reponse: r.oral ? null : reponse, valide: !valide });
    setEnvoi(false);
  };

  return (
    <>
      <form
        className="lf-ecrire"
        onSubmit={(e) => {
          e.preventDefault();
          void valider();
        }}
      >
        <div className="lf-echelle" aria-hidden={!vu}>
          <b className="lf-borne">{r.plage}</b>
          <p>{m.carte.haut}</p>
          <div className="lf-rail">{vu && m.ticket !== null && <i className="lf-pop" style={{ bottom: `${repere(m.ticket, r.plage)}%` }} />}</div>
          <p>{m.carte.bas}</p>
          <b className="lf-borne">1</b>
        </div>
        <div className="lf-saisie">
          {joue ? (
            <button type="button" className="lf-ticket" onClick={voir} aria-label={vu ? `Mon ticket : ${m.ticket}, cacher` : "Voir mon ticket"}>
              {vu ? <span className="lf-pop">{m.ticket}</span> : <Oeil />}
            </button>
          ) : (
            <p className="lf-prochaine">Prochaine manche</p>
          )}
          {joue && !r.oral && (
            <>
              <div className="bl-segments lf-genres" role="radiogroup" aria-label="Sorte de réponse">
                {(
                  [
                    ["mot", "Mot", Mot],
                    ["membre", "Membre", Membre],
                    ["oeuvre", "Œuvre", Affiche],
                  ] as const
                ).map(([g, t, Dessin]) => (
                  <button key={g} type="button" role="radio" aria-checked={genre === g} disabled={valide} onClick={() => setGenre(g)}>
                    <Dessin />
                    {t}
                  </button>
                ))}
              </div>
              {genre === "mot" && (
                <label className="lf-mot">
                  <span className="cache">Ta réponse</span>
                  <input className="saisie" value={mot} onChange={(e) => setMot(e.target.value)} disabled={valide} maxLength={LONGUEUR_REPONSE} placeholder="Ta réponse" autoComplete="off" />
                </label>
              )}
              {genre === "membre" && (
                <div className="lf-membres" role="radiogroup" aria-label="Un membre">
                  {FIGURINES.map((f) => (
                    <button key={f} type="button" role="radio" aria-checked={membre === f} aria-label={noms[f] ?? f} disabled={valide} onClick={() => setMembre(f)}>
                      <img {...portraitNet(f, 128)} alt="" />
                    </button>
                  ))}
                </div>
              )}
              {genre === "oeuvre" &&
                (valide && oeuvre ? (
                  <div className="lf-oeuvre-choisie">
                    <Reponse reponse={{ genre: "oeuvre", ...oeuvre }} noms={noms} />
                  </div>
                ) : (
                  <div className="lf-oeuvre">
                    <ChercherOeuvre depart={sorteOeuvre(m.carte.question)} choisie={oeuvre} onChoisir={setOeuvre} />
                  </div>
                ))}
            </>
          )}
          {joue && r.oral && (
            <div className="lf-oral" role="img" aria-label="À l'oral">
              <Micro />
            </div>
          )}
          <ul className="lf-statuts" aria-label="Réponses validées">
            {joueurs.map((j) => (
              <Statut key={j.id} j={j} vue={vue} reponse={j.id === vue.moi ? undefined : m.reponses[j.id]} noms={noms} />
            ))}
          </ul>
        </div>
      </form>
      <div className="bl-bas">
        <Minuteur finLe={m.finLe} duree={r.tempsEcrire} decalage={decalage} />
        {joue ? (
          <button type="button" className={valide ? "bouton second large" : "bouton large"} aria-pressed={valide} disabled={!valide && !pret} aria-busy={envoi} onClick={() => void valider()}>
            {valide ? "Validé" : r.oral ? "Prêt" : "Valider"}
          </button>
        ) : (
          <p className="bl-statut">
            {joueurs.filter((j) => j.valide).length}/{joueurs.length}
          </p>
        )}
        <Passer vue={vue} agir={agir} />
      </div>
    </>
  );
}

function Statut({ j, vue, reponse, noms }: { j: JoueurFileVue; vue: VueFile; reponse: ReponseFile | null | undefined; noms: Record<string, string> }) {
  return (
    <li data-ok={j.valide ? "" : undefined} data-hors={j.enLigne ? undefined : ""} aria-label={`${j.nom}${j.valide ? " : validé" : ""}`}>
      <Tete joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
      {j.valide && (
        <i className="lf-pop">
          <Coche />
        </i>
      )}
      {reponse && (
        <small>
          <Reponse reponse={reponse} noms={noms} />
        </small>
      )}
    </li>
  );
}

function Passer({ vue, agir }: { vue: VueFile; agir: Agir }) {
  const hote = !!vue.joueurs.find((j) => j.id === vue.moi)?.hote;
  if (!hote || (vue.phase !== "ecrire" && vue.phase !== "ranger")) return null;
  // Seulement tant qu'on attend quelqu'un d'autre.
  if (!vue.joueurs.some((j) => j.id !== vue.moi && j.joue && j.enLigne && !(vue.phase === "ecrire" ? j.valide : j.pret))) return null;
  return (
    <button type="button" className="bl-passer" onClick={() => void agir({ type: "passer", phase: vue.phase })}>
      Ne plus attendre
    </button>
  );
}

// --- La file : se ranger, puis l'appel --------------------------------------------------------

function File({ vue, agir, noms, decalage, relief, appeles, marques, verdict }: Props & { relief: boolean; appeles: number; marques: boolean; verdict: boolean }) {
  const m = vue.manche!;
  const r = vue.reglages;
  const appel = vue.phase === "appel";
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const joue = m.ticket !== null;
  const hote = !!moi?.hote;
  const [suite, setSuite] = useState(false);
  const derniere = vue.patience <= 0 || m.numero >= m.total;
  const nuls = new Set(marques ? (m.nuls ?? []) : []);
  const prets = vue.joueurs.filter((j) => j.joue && j.pret).length;
  const derniereAppelee = appeles > 0 ? m.tickets?.[m.file[appeles - 1]] : null;
  const place = m.file.indexOf(vue.moi);
  const dernierePlace = m.file.length - 1;
  const seRange = !appel && joue;

  // Au clavier : les flèches bougent mon wagon, Entrée dit que je suis bien placé.
  const touche = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest("input,textarea,dialog,[role=radiogroup]")) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const sens = e.key === "ArrowUp" ? 1 : -1;
      if (place + sens >= 0 && place + sens <= dernierePlace) void agir({ type: "bouger", sens });
    } else if (e.key === "Enter" && !e.repeat && !(e.target as Element).closest("button,a")) void agir({ type: "pret", pret: !moi?.pret });
  });
  useEffect(() => {
    if (!seRange) return;
    const ecouter = (e: KeyboardEvent) => touche(e);
    addEventListener("keydown", ecouter);
    return () => removeEventListener("keydown", ecouter);
  }, [seRange]);

  const fleches = (
    <span className="lf-fleches">
      <button type="button" aria-label={`Monter, vers ${r.plage}`} disabled={place === dernierePlace} onClick={() => void agir({ type: "bouger", sens: 1 })}>
        <Haut />
      </button>
      <button type="button" aria-label="Descendre, vers 1" disabled={place === 0} onClick={() => void agir({ type: "bouger", sens: -1 })}>
        <Bas />
      </button>
    </span>
  );

  return (
    <>
      <ol
        className="lf-file"
        style={{ "--n": m.file.length } as React.CSSProperties}
        data-serre={m.file.length > 6 ? "" : undefined}
        aria-label={`La file, de ${r.plage} en haut à 1 en bas`}
      >
        <li className="lf-borne-ligne" aria-hidden="true">
          <b className="lf-borne">{r.plage}</b>
          <p>{m.carte.haut}</p>
        </li>
        {m.file
          .map((id, i) => ({ id, i }))
          .reverse()
          .map(({ id, i }) => {
            const j = vue.joueurs.find((x) => x.id === id);
            if (!j) return null;
            const estMoi = id === vue.moi;
            const ticket = m.tickets?.[id];
            const retourne = appel && i < appeles;
            return (
              <li key={id} className="lf-rang" data-moi={estMoi ? "" : undefined} data-nul={nuls.has(id) ? "" : undefined} data-hors={j.enLigne ? undefined : ""}>
                <span className="lf-tete">
                  <Tete joueurs={vue.joueurs} id={id} moi={vue.moi} />
                </span>
                <div className="lf-rep">
                  {r.oral ? <span className="lf-rep-texte">{j.nom}</span> : <Reponse reponse={m.reponses[id]} noms={noms} />}
                  {nuls.has(id) && <span className="lf-nul">Nul</span>}
                </div>
                {appel ? (
                  <span className="lf-ticket-rang" data-retourne={retourne ? "" : undefined}>
                    {retourne ? ticket : "?"}
                  </span>
                ) : estMoi && !relief ? (
                  fleches
                ) : (
                  <span className="lf-pret" data-pret={j.pret ? "" : undefined} role={j.pret ? "img" : undefined} aria-label={j.pret ? "Bien placé" : undefined}>
                    {j.pret && <Coche />}
                  </span>
                )}
              </li>
            );
          })}
        <li className="lf-borne-ligne" aria-hidden="true">
          <b className="lf-borne">1</b>
          <p>{m.carte.bas}</p>
        </li>
      </ol>
      <div className="bl-bas">
        {!appel && <Minuteur finLe={m.finLe} duree={r.tempsRanger} decalage={decalage} />}
        {seRange && relief && fleches}
        {appel ? (
          verdict ? (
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
                {derniere ? "Voir la fin" : "Manche suivante"}
              </button>
            ) : (
              <p className="bl-statut">
                <span className="bl-points-attente" />
                En attente de {vue.joueurs.find((j) => j.hote)?.nom}
              </p>
            )
          ) : (
            <p className="bl-statut lf-appel" aria-live="polite">
              {derniereAppelee ? `Numéro ${derniereAppelee}` : "Au suivant"}
            </p>
          )
        ) : joue ? (
          <button type="button" className={moi?.pret ? "bouton second large" : "bouton large"} aria-pressed={!!moi?.pret} onClick={() => void agir({ type: "pret", pret: !moi?.pret })}>
            {moi?.pret ? "Je rebouge" : "Bien placé"}
          </button>
        ) : (
          <p className="bl-statut">
            {prets}/{m.file.length}
          </p>
        )}
        <Passer vue={vue} agir={agir} />
      </div>
    </>
  );
}
