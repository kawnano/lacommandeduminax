"use client";

/* eslint-disable @next/next/no-img-element -- portraits déjà à la bonne taille */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { Gestes, Touche, type Commande } from "@/components/jeux/aide";
import { Sigle, teinte, type JoueurMarque } from "@/components/jeux/marque";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES as FICHES_JEUX } from "@/components/jeux/fiches";
import { actionAppuyee, ecrireTouche, useTouches, type TableTouches } from "@/components/jeux/touches";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { portraitNet } from "@/lib/figurines";
import { FICHES, IDS, OBJETS, vitesseMax, type IdLutteur, type Melee, type TypeObjet } from "@/lib/poids-lourd/regles";
import { demarrerMoteur, type Annonce, type Bouton, type Conseil, type Moteur, type Sens, type Tableau } from "./moteur";
import { COULEURS } from "./scene";

/** Le portrait d'une figurine, à étaler sur un `<img>` : net sur les écrans fins, sans bonnet de Noël comme sur le ring (le PO, 23/12). */
export const net = (id: IdLutteur) => ({ ...portraitNet(id, 128), "data-sans-habit": "" });

/** `couleur` : en salon, celle du joueur ; l'ordinateur n'en a pas. */
export function Tete({ id, nom, couleur }: { id: IdLutteur; nom?: string; couleur?: number | null }) {
  const marque = typeof couleur === "number";
  return <img className={`pl-tete${marque ? " mq-portrait" : ""}`} {...net(id)} alt={nom ?? FICHES[id].nom} width={128} height={128} draggable={false} style={marque ? teinte(couleur) : undefined} />;
}

/** Les joueurs d'un combat à distance, dans l'ordre du ring ; null : l'ordinateur. */
export type Marques = (JoueurMarque | null)[];
/** Les trois lettres d'une place du ring ; rien pour l'ordinateur ou contre lui. */
function Lettres({ marques, k, moi }: { marques?: Marques; k: number; moi: number | null }) {
  const j = marques?.[k];
  if (!marques || !j) return null;
  return <Sigle joueurs={marques.filter((x) => x !== null)} id={j.id} moi={moi === null ? undefined : marques[moi]?.id} />;
}

const suivreToucher = (rappel: () => void) => {
  const m = matchMedia("(pointer: coarse)");
  m.addEventListener("change", rappel);
  return () => m.removeEventListener("change", rappel);
};
/** Vrai au téléphone et à la tablette : le manche et les boutons apparaissent. */
export const useTactile = () => useSyncExternalStore(suivreToucher, () => matchMedia("(pointer: coarse)").matches, () => false);

type Place = { k: number; id: IdLutteur };
type Sortie = { n: number; f: Place; par: Place | null };

/** Le moteur, démarré une fois avec sa toile, et ce qu'il raconte pendant le combat. */
export function useScene(surFin: (m: Melee) => void) {
  const racine = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const moteur = useRef<Moteur | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "echec">("chargement");
  /** Une page retrouvée a besoin d'une toile 3D neuve (../jeux/toile-rendue.ts). */
  const [neuve, setNeuve] = useState(0);
  const [vignettes, setVignettes] = useState<Record<TypeObjet, string> | null>(null);
  const [tableau, setTableau] = useState<Tableau | null>(null);
  const [annonce, setAnnonce] = useState<(Annonce & { n: number }) | null>(null);
  const [sorties, setSorties] = useState<Sortie[]>([]);
  const [legende, setLegende] = useState<{ texte: string; n: number } | null>(null);
  const finRef = useRef(surFin);
  useEffect(() => {
    finRef.current = surFin;
  });

  useEffect(() => {
    if (toileRendue(toile.current!)) return setNeuve((x) => x + 1);
    let n = 0;
    let effacer: ReturnType<typeof setTimeout>;
    const minuteurs = new Set<ReturnType<typeof setTimeout>>();
    const m = demarrerMoteur({
      toile: toile.current!,
      racine: racine.current!,
      surPret: (v) => {
        setVignettes(v);
        setEtat("pret");
      },
      surEchec: () => setEtat("echec"),
      surTableau: setTableau,
      surAnnonce: (a) => {
        setAnnonce({ ...a, n: ++n });
        clearTimeout(effacer);
        effacer = setTimeout(() => setAnnonce(null), a.duree * 1000);
      },
      surSortie: (f, par) => {
        const s = { n: ++n, f: { k: f.k, id: f.id }, par: par && { k: par.k, id: par.id } };
        setSorties((l) => [s, ...l].slice(0, 3));
        const t = setTimeout(() => {
          minuteurs.delete(t);
          setSorties((l) => l.filter((x) => x !== s));
        }, 2600);
        minuteurs.add(t);
      },
      surFin: (x) => finRef.current(x),
      surLegende: (texte) => setLegende({ texte, n: ++n }),
    });
    if (!m) {
      setEtat("echec");
      return;
    }
    moteur.current = m;
    return () => {
      clearTimeout(effacer);
      minuteurs.forEach(clearTimeout);
      m.arreter();
      moteur.current = null;
      // Next garde la page quittée, cachée : si on y revient, la scène se recharge.
      setEtat("chargement");
    };
  }, [neuve]);

  /** Un combat commence : rien ne reste du précédent. */
  const vider = () => {
    setTableau(null);
    setSorties([]);
  };
  return { racine, moteur, etat, vignettes, tableau, annonce, sorties, legende, vider, toile: <canvas key={neuve} ref={toile} className="pl-toile" aria-hidden="true" /> };
}

const SENS: readonly string[] = ["gauche", "droite", "haut", "bas"];
/** Le clavier pendant le combat, avec les touches choisies dans les réglages. `pause` : Échap ou la touche de pause. */
export function useClavier(actif: boolean, moteur: RefObject<Moteur | null>, pause?: () => void) {
  const pauseRef = useRef(pause);
  useEffect(() => {
    pauseRef.current = pause;
  });
  useEffect(() => {
    if (!actif) return;
    // Ce que fait chaque touche tenue, noté à l'appui : au lâcher, on relâche bien la même chose.
    const tenues = new Map<string, string>();
    const faire = (action: string, oui: boolean) => (SENS.includes(action) ? moteur.current?.tourner(action as Sens, oui) : moteur.current?.appuyer(action as Bouton, oui));
    const bas = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const action = actionAppuyee("poids", e);
      if (e.key === "Escape" || action === "pause") {
        if (pauseRef.current) {
          e.preventDefault();
          pauseRef.current();
        }
        return;
      }
      if (!action) return;
      e.preventDefault();
      if (e.repeat) return;
      tenues.set(e.code, action);
      faire(action, true);
    };
    const haut = (e: KeyboardEvent) => {
      const action = tenues.get(e.code);
      if (!action) return;
      e.preventDefault();
      tenues.delete(e.code);
      if (![...tenues.values()].includes(action)) faire(action, false);
    };
    const tout = () => {
      tenues.clear();
      moteur.current?.relacher();
    };
    addEventListener("keydown", bas);
    addEventListener("keyup", haut);
    addEventListener("blur", tout);
    return () => {
      removeEventListener("keydown", bas);
      removeEventListener("keyup", haut);
      removeEventListener("blur", tout);
      tout();
    };
  }, [actif, moteur]);
}

/* ---------- Pendant le combat ---------- */

const Bord = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="8" y="8" width="8" height="8" rx="1" />
    <path d="M3 3l3 3M21 3l-3 3M3 21l3-3M21 21l-3-3" />
  </svg>
);
const Fleche = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12h14M13 6l6 6-6 6" />
  </svg>
);

/**
 * Tout ce qui se lit pendant le combat : les portraits et leurs kilos, quand le bord tombe, qui sort qui, les annonces.
 * `marques` : à distance, le pseudo et la couleur de chaque joueur, posés au-dessus de sa figurine et sous son portrait.
 */
export function Hud({ moi, scene, marques }: { moi: number | null; scene: Pick<ReturnType<typeof useScene>, "tableau" | "annonce" | "sorties">; marques?: Marques }) {
  const { tableau: t, annonce, sorties } = scene;
  return (
    <div className="pl-hud">
      {marques?.map(
        (j, k) =>
          j && (
            <span key={k} className="pl-pseudo mq-nom" data-pseudo={k} data-toi={k === moi || undefined} style={teinte(j.couleur)}>
              {k === moi ? "Toi" : j.nom}
            </span>
          ),
      )}
      <ul className="pl-rang" aria-label="Sur le ring">
        {t?.rang.map((f) => (
          <li key={f.k} data-id={f.id} data-toi={f.k === moi || undefined} data-lourd={f.k === t.lourd || undefined} data-sorti={f.dehors || undefined} style={{ ["--c" as string]: marques ? "transparent" : COULEURS[f.id] }}>
            <Tete id={f.id} nom={`${f.k === moi ? "Toi" : (marques?.[f.k]?.nom ?? FICHES[f.id].nom)}${f.dehors ? ", sorti" : ""}`} couleur={marques?.[f.k]?.couleur} />
            <Lettres marques={marques} k={f.k} moi={moi} />
            <span className="pl-poids" key={f.kg}>{f.kg}</span>
          </li>
        ))}
      </ul>
      {t && (t.alerte || t.secondes !== null) && (
        <p className="pl-retrecit" data-vite={t.alerte || undefined}>
          <Bord />
          {t.alerte ? "Le bord tombe" : `${t.secondes} s`}
        </p>
      )}
      <ul className="pl-fil" aria-hidden="true">
        {sorties.map((s) => (
          <li key={s.n}>
            {s.par && (
              <>
                <Tete id={s.par.id} couleur={marques?.[s.par.k]?.couleur} />
                <Lettres marques={marques} k={s.par.k} moi={moi} />
                <Fleche />
              </>
            )}
            <span className="pl-sorti">
              <Tete id={s.f.id} couleur={marques?.[s.f.k]?.couleur} />
            </span>
            <Lettres marques={marques} k={s.f.k} moi={moi} />
            {!s.par && "Dehors"}
          </li>
        ))}
      </ul>
      <div aria-live="polite">
        {annonce && (
          <p key={annonce.n} className="pl-annonce">
            <b>{annonce.titre}</b>
            {annonce.detail && <span>{annonce.detail}</span>}
          </p>
        )}
      </div>
    </div>
  );
}

const CONSEILS: Record<Conseil, { doigt: string; clavier: string; touches: string[] }> = {
  bouger: { doigt: "Glisse à gauche pour bouger", clavier: "Bouge", touches: ["gauche", "haut", "bas", "droite"] },
  charger: { doigt: "Maintiens Charger, puis lâche", clavier: "Maintiens, puis lâche", touches: ["frappe"] },
  saisir: { doigt: "Tout près : Saisir", clavier: "Tout près : saisis", touches: ["saisir"] },
  jeter: { doigt: "Vise le bord, puis Jeter", clavier: "Vise le bord, jette", touches: ["saisir"] },
  debattre: { doigt: "Débats-toi, tape vite", clavier: "Débats-toi, tape vite", touches: ["frappe"] },
};
/** Le geste utile, au moment où il sert. */
export function ConseilJeu({ conseil, tactile }: { conseil: Conseil | null; tactile: boolean }) {
  const touches = useTouches("poids");
  if (!conseil) return null;
  const c = CONSEILS[conseil];
  return (
    <p className="pl-conseil" data-urgent={conseil === "debattre" || undefined} role="status">
      {!tactile && c.touches.map((t) => <Touche key={t}>{ecrireTouche(touches[t][0])}</Touche>)}
      {tactile ? c.doigt : c.clavier}
    </p>
  );
}

const DessinSaisir = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3.5" y="3" width="17" height="5" rx="2.5" />
    <path d="M6 8l2.5 6M18 8l-2.5 6" />
    <circle cx="12" cy="15.5" r="3.4" />
    <path d="M7 22c1-2 3-3 5-3s4 1 5 3" />
  </svg>
);
const DessinCharger = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 7h6M2 12h6M3 17h6M12 5l8 7-8 7" />
  </svg>
);

/** Les commandes au doigt : le manche se pose sous le pouce gauche, deux boutons à droite, plusieurs doigts à la fois. */
export function Commandes({ moteur, tableau }: { moteur: RefObject<Moteur | null>; tableau: Tableau | null }) {
  const zone = useRef<HTMLDivElement>(null);
  const manche = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const z = zone.current!;
    const m = manche.current!;
    const pouce = m.firstElementChild as HTMLElement;
    const arret = new AbortController();
    const { signal } = arret;
    const RAYON = 46;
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
      let dx = e.clientX - doigt.x;
      let dy = e.clientY - doigt.y;
      const l = Math.hypot(dx, dy);
      if (l > RAYON) {
        dx *= RAYON / l;
        dy *= RAYON / l;
      }
      pouce.style.transform = `translate(${dx}px,${dy}px)`;
      moteur.current?.diriger(dx / RAYON, dy / RAYON);
    };
    z.addEventListener(
      "pointerdown",
      (e) => {
        const b = (e.target as Element).closest<HTMLElement>("[data-b]");
        if (b) {
          e.preventDefault();
          appuis.set(e.pointerId, b);
          b.dataset.appui = "";
          moteur.current?.appuyer(b.dataset.b as Bouton, true);
          return saisir(e.pointerId);
        }
        const r = z.getBoundingClientRect();
        if (doigt || e.clientX - r.left > r.width * 0.62) return;
        doigt = { id: e.pointerId, x: e.clientX, y: e.clientY };
        m.style.left = `${e.clientX - r.left}px`;
        m.style.top = `${e.clientY - r.top}px`;
        saisir(e.pointerId);
        bouger(e);
      },
      { signal },
    );
    z.addEventListener("pointermove", (e) => e.pointerId === doigt?.id && bouger(e), { signal });
    const lever = (e: PointerEvent) => {
      const b = appuis.get(e.pointerId);
      if (b) {
        appuis.delete(e.pointerId);
        delete b.dataset.appui;
        moteur.current?.appuyer(b.dataset.b as Bouton, false);
      }
      if (e.pointerId !== doigt?.id) return;
      doigt = null;
      moteur.current?.diriger(0, 0);
      pouce.style.transform = m.style.left = m.style.top = "";
    };
    z.addEventListener("pointerup", lever, { signal });
    z.addEventListener("pointercancel", lever, { signal });
    z.addEventListener("contextmenu", (e) => e.preventDefault(), { signal });
    const relache = moteur.current;
    return () => {
      arret.abort();
      relache?.relacher();
    };
  }, [moteur]);
  const porte = tableau?.moi === "porte";
  return (
    <div className="pl-manette" ref={zone}>
      <div className="pl-manche" ref={manche} aria-hidden="true">
        <i />
      </div>
      <button type="button" className="pl-touche" data-b="saisir" data-jeter={porte || undefined} data-son="aucun" tabIndex={-1}>
        <DessinSaisir />
        <span>{porte ? "Jeter" : tableau?.moi === "leve" ? "Vite" : "Saisir"}</span>
      </button>
      <button type="button" className="pl-touche" data-b="frappe" data-son="aucun" tabIndex={-1}>
        <DessinCharger />
        <span>Charger</span>
      </button>
    </div>
  );
}

const NOMS_OBJETS: Record<TypeObjet, string> = { chaise: "Chaise", banane: "Banane", poulet: "Poulet" };
/** Sorti du ring : dans le public, on choisit un objet et on touche le ring. `passer` : contre l'ordinateur seulement. */
export function Public({ moteur, vignettes, tactile, passer }: { moteur: RefObject<Moteur | null>; vignettes: Record<TypeObjet, string> | null; tactile: boolean; passer?: () => void }) {
  const [objet, setObjet] = useState<TypeObjet>("banane");
  useEffect(() => moteur.current?.choisirObjet(objet), [moteur, objet]);
  return (
    <div className="pl-public">
      <p>{tactile ? "Touche le ring pour lancer" : "Clique sur le ring pour lancer"}</p>
      <div className="pl-recharge" aria-hidden="true">
        <i />
      </div>
      <div className="pl-lancers" role="radiogroup" aria-label="Quoi lancer">
        {OBJETS.map((t) => (
          <button key={t} type="button" role="radio" aria-checked={t === objet} className="pl-bouton" onClick={() => setObjet(t)}>
            {vignettes && <img src={vignettes[t]} alt="" width={58} height={58} draggable={false} />}
            {NOMS_OBJETS[t]}
          </button>
        ))}
      </div>
      {passer && (
        <button type="button" className="pl-bouton" onClick={passer}>
          Passer la fin
        </button>
      )}
    </div>
  );
}

/* ---------- Les menus ---------- */

/** La figurine choisie : son nom, son poids, et ce que ça change. */
export function Fiche({ id }: { id: IdLutteur }) {
  const f = FICHES[id];
  const jauge = (v: number) => <i style={{ ["--v" as string]: `${Math.round(v * 100)}%` }} />;
  return (
    <div className="pl-fiche">
      <b>{f.nom}</b>
      <b className="pl-kg">{f.kg} kg</b>
      <div className="pl-jauges">
        <span>Puissance</span>
        {jauge(f.kg / 128)}
        <span>Vitesse</span>
        {jauge((vitesseMax({ kg: f.kg }) - 2.2) / 1.6)}
      </div>
    </div>
  );
}

/** Les neuf figurines. */
export function Grille({ choisie, choisir }: { choisie: IdLutteur | null; choisir: (id: IdLutteur) => void }) {
  return (
    <div className="pl-grille" role="radiogroup" aria-label="Figurine">
      {IDS.map((id) => (
        <button key={id} type="button" role="radio" aria-checked={id === choisie} aria-label={FICHES[id].nom} onClick={() => choisir(id)}>
          <Tete id={id} nom="" />
        </button>
      ))}
    </div>
  );
}

/** Un choix parmi quelques nombres. */
export function Nombres({ titre, valeurs, choisi, choisir }: { titre: string; valeurs: readonly number[]; choisi: number; choisir: (n: number) => void }) {
  return (
    <div className="pl-nombre">
      <span>{titre}</span>
      <div className="pl-seg" role="radiogroup" aria-label={titre}>
        {valeurs.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === choisi} onClick={() => choisir(n)}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

/** L'ordre d'arrivée, du gagnant au premier sorti. */
export function Ordre({ lignes, marques, moi = null }: { lignes: { id: IdLutteur; nom?: string | null; toi: boolean }[]; marques?: Marques; moi?: number | null }) {
  return (
    <ol className="pl-ordre">
      {lignes.map((l, i) => (
        <li key={i} data-toi={l.toi || undefined}>
          <Tete id={l.id} nom={l.nom ?? FICHES[l.id].nom} couleur={marques?.[i]?.couleur} />
          <Lettres marques={marques} k={i} moi={moi} />
          {i + 1}
        </li>
      ))}
    </ol>
  );
}

const commandes = (t: TableTouches): Commande[] => [
  { action: "Bouger", doigt: "glisser", touches: ["gauche", "haut", "bas", "droite"].map((a) => ecrireTouche(t[a][0])) },
  { action: "Charger", doigt: "toucher", touches: [ecrireTouche(t.frappe[0])], detail: "maintiens, puis lâche" },
  { action: "Saisir, jeter", doigt: "toucher", touches: [ecrireTouche(t.saisir[0])], detail: "tout près" },
  { action: "Pause", touches: [ecrireTouche(t.pause[0])] },
];
/** Le contenu de « Comment jouer ». */
export function CommentJouer({ jouer }: { jouer?: ReactNode }) {
  const touches = useTouches("poids");
  return (
    <>
      <FicheJeu fiche={FICHES_JEUX.poids} />
      <Gestes clavierSeulement commandes={commandes(touches)} />
      {jouer}
    </>
  );
}

/** L'écran de chargement, et ce qu'on dit si la 3D ne marche pas. */
export function Chargement({ etat }: { etat: "chargement" | "pret" | "echec" }) {
  if (etat === "pret") return null;
  return (
    <div className="pl-chargement" aria-busy={etat === "chargement"}>
      <span>Le poids lourd</span>
      {etat === "echec" ? <p>Ce navigateur ne sait pas afficher la 3D.</p> : <i />}
    </div>
  );
}

