/* eslint-disable @next/next/no-img-element -- images déjà à la bonne taille */
/**
 * Le grand écran : le plateau 3D (plateau.ts), ce qui s'écrit sur l'écran géant, les noms, L'IA et sa bulle. Il ne décide de rien :
 * il montre la vue du serveur. Sans carte graphique (le navigateur d'une télé), le même contenu s'affiche sur un plateau dessiné à plat.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { creerFinesse } from "@/components/jeux/finesse";
import { forcee } from "@/components/jeux/plein-jour/possible";
import { sigles } from "@/lib/joueurs";
import type { ImageMelee } from "@/lib/poids-lourd/melee";
import { butinA, EPREUVES, SURPRISES, type IdEpreuve, type ImageControle, type ImageJet, type JoueurVue, type VueBalance, type VueCoffre, type VueEcran, type VuePoids, type VueQui, type VueQuiz } from "./commun";
import { Affiche, calmeVoulu, couleurDe, fichier, Minuteur, ordinal, signe, Tete } from "./communs";
import { creerPlateau, type Plateau } from "./plateau";
import { Ring, type Images } from "./Ring";
import { jouer } from "./sons";
import { photoAPlat } from "./souvenir";

export type FluxEcran = { vue: VueEcran; images: (f: (texte: string) => void) => () => void };
/** Dans les captures, le temps avance à la main : window.gsPas(dt). */
const aLaMain = () => new URLSearchParams(location.search).has("pas");

/** Le battement de l'écran : une seule boucle pour tout ce qui se dessine. */
function creerBoucle() {
  const pas = new Set<(dt: number) => void>();
  let avant = 0;
  let image = 0;
  const tout = (dt: number) => pas.forEach((f) => f(dt));
  const boucle = (t: number) => {
    image = requestAnimationFrame(boucle);
    const dt = Math.min(1, (t - (avant || t)) / 1000);
    avant = t;
    tout(dt);
  };
  return {
    demarrer() {
      if (aLaMain()) (window as unknown as { gsPas: typeof tout }).gsPas = tout;
      else image = requestAnimationFrame(boucle);
      return () => cancelAnimationFrame(image);
    },
    ajouter: (f: (dt: number) => void) => {
      pas.add(f);
      return () => void pas.delete(f);
    },
  };
}

export function Ecran({ flux, adresse, qr, surPhoto, photo, surSon }: { flux: FluxEcran; adresse: string; qr?: string | null; surPhoto: (image: string) => void; photo: string | null; surSon?: RefObject<HTMLElement | null> }) {
  const { vue, images } = flux;
  const racine = useRef<HTMLDivElement>(null);
  const hote = useRef<HTMLDivElement>(null);
  const dalle = useRef<HTMLDivElement>(null);
  const noms = useRef<HTMLDivElement>(null);
  const bulle = useRef<HTMLDivElement>(null);
  const plateau = useRef<Plateau | null>(null);
  const [plat, setPlat] = useState(false);
  const [boucle] = useState(creerBoucle);
  const auRing = vue.phase === "jeu" && vue.jeu?.id === "poids";
  const auRingRef = useRef(false);
  useEffect(() => void (auRingRef.current = auRing), [auRing]);
  const vueRef = useRef(vue);

  // Le plateau 3D
  useEffect(() => {
    const boite = hote.current!;
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    const calme = calmeVoulu();
    let p: Plateau | null = null;
    try {
      p = creerPlateau(c, { forcer: forcee("soiree"), calme });
    } catch {
      p = null; // La carte graphique a refusé un dessin : le plateau à plat prend la suite.
    }
    const fin = boucle.demarrer();
    if (!p) {
      const t = setTimeout(() => setPlat(true), 0);
      return () => {
        clearTimeout(t);
        fin();
      };
    }
    boite.append(c);
    plateau.current = p;
    const scene = p;
    const finesse = creerFinesse();
    let [l, h] = [1, 1];
    const remettre = () => scene.taille(l, h, forcee("soiree") ? (window.devicePixelRatio ?? 1) : finesse.valeur());
    const observer = new ResizeObserver(() => {
      l = Math.max(1, boite.clientWidth);
      h = Math.max(1, boite.clientHeight);
      remettre();
    });
    observer.observe(boite);
    scene.montrer(vueRef.current);
    let ecrit = "";
    const oter = boucle.ajouter((dt) => {
      if (auRingRef.current) return;
      if (scene.perdue()) return setPlat(true);
      scene.avancer(dt);
      scene.dessiner();
      if (!forcee("soiree")) {
        if (finesse.mesurer(dt * 1000)) remettre();
        else if (finesse.traine(110)) return setPlat(true);
      }
      // Ce qui est écrit suit la scène, sans repasser par React.
      const r = scene.rectangle();
      const cle = [r.x, r.y, r.l, r.h].map((x) => x.toFixed(1)).join();
      if (dalle.current && cle !== ecrit) {
        ecrit = cle;
        Object.assign(dalle.current.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.l}px`, height: `${r.h}px` });
      }
      if (racine.current) racine.current.toggleAttribute("data-bouge", !scene.posee());
      for (const e of scene.etiquettes()) {
        const n = noms.current?.querySelector<HTMLElement>(`[data-id="${e.id}"]`);
        if (!n) continue;
        n.style.transform = `translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px)`;
        n.style.setProperty("--haut", `${(e.haut - e.y).toFixed(1)}px`);
      }
      const b = scene.bouche();
      bulle.current?.style.setProperty("--bx", `${b.x.toFixed(0)}px`);
      bulle.current?.style.setProperty("--by", `${b.y.toFixed(0)}px`);
    });
    const oterImages = images((texte) => {
      if (texte.startsWith('{"k":"c"')) scene.recevoir(JSON.parse(texte) as ImageControle);
      if (texte.startsWith('{"k":"j"')) scene.jeter(JSON.parse(texte) as ImageJet);
    });
    return () => {
      fin();
      oter();
      oterImages();
      observer.disconnect();
      scene.detruire();
      plateau.current = null;
      c.remove();
    };
  }, [boucle, images]);

  useLayoutEffect(() => {
    vueRef.current = vue;
    plateau.current?.montrer(vue);
  }, [vue]);

  // La photo : prise par le grand écran au moment du flash.
  const prise = !!vue.photo?.prise;
  const surPhotoRef = useRef(surPhoto);
  useEffect(() => void (surPhotoRef.current = surPhoto), [surPhoto]);
  useEffect(() => {
    if (!prise) return;
    jouer("declic");
    const p = plateau.current;
    const boite = hote.current;
    if (p && boite) surPhotoRef.current(p.photographier(1280, 720, () => p.taille(boite.clientWidth, boite.clientHeight, window.devicePixelRatio || 1)));
    else void photoAPlat(vueRef.current).then((i) => surPhotoRef.current(i));
  }, [prise]);

  useSons(vue);
  // Une tomate fait un bruit mou, le plus bas de tous ; pas plus de quatre par seconde.
  useEffect(() => {
    let dernier = 0;
    return images((texte) => {
      if (!texte.startsWith('{"k":"j"') || performance.now() - dernier < 250) return;
      dernier = performance.now();
      setTimeout(() => jouer(texte.includes("tomate") ? "plouf" : "fleur"), 560);
    });
  }, [images]);
  const ecouterRing = useCallback<Images["ecouter"]>((f) => images((texte) => texte.startsWith('{"k":"m"') && f(JSON.parse(texte) as ImageMelee)), [images]);
  const [imagesRing] = useState<Images>(() => ({ ecouter: (f) => ecouterRing(f) }));
  const surQuai = vue.phase === "jeu" && vue.jeu?.id === "controle";
  const dalleVide = vue.phase === "bilan" || surQuai || vue.phase === "photo" || vue.phase === "ceremonie" || vue.phase === "souvenir";
  void surSon;

  return (
    <div className="gs-tele" ref={racine} data-plat={plat || undefined} data-phase={vue.phase} data-jeu={vue.jeu?.id}>
      <div className="gs-scene">
        <div className="gs-toile" ref={hote} hidden={auRing && !plat} />
        {plat && <PlateauPlat vue={vue} images={images} />}
        {auRing && <Ring jeu={vue.jeu as VuePoids} joueurs={vue.joueurs} images={imagesRing} surPas={boucle.ajouter} />}
        {!auRing && (
          <>
            <div className="gs-dalle" ref={dalle} data-vide={dalleVide || undefined}>
              {!dalleVide && <Dalle vue={vue} adresse={adresse} qr={qr} plat={plat} />}
            </div>
            <Noms vue={vue} refNoms={noms} />
          </>
        )}
        {surQuai && <HautCourse vue={vue} />}
        {auRing && <Sorties vue={vue} />}
        {vue.phase === "bilan" && <TitreBilan vue={vue} />}
        {vue.phase === "ceremonie" && <Ceremonie vue={vue} />}
        {vue.phase === "photo" && <Photo vue={vue} photo={photo} />}
        {vue.phase === "souvenir" && <Souvenir vue={vue} photo={photo} />}
        {vue.phase !== "souvenir" && !auRing && !surQuai && vue.parole && (
          <div className="gs-bulle" ref={bulle} key={vue.parole.n} role="status">
            <p>{vue.parole.texte}</p>
          </div>
        )}
        {(auRing || surQuai) && vue.parole && (
          <p className="gs-commentaire" key={vue.parole.n} role="status">
            <img src={fichier("/bande/portraits/fee-256.webp")} alt="" width={128} height={128} />
            {vue.parole.texte}
          </p>
        )}
        <Reperes vue={vue} />
        <Passage cle={`${auRing ? "ring" : surQuai ? "quai" : "plateau"}`} />
        {vue.pause && <Pause vue={vue} />}
      </div>
    </div>
  );
}

/** Un rideau jaune passe d'un décor à l'autre. */
function Passage({ cle }: { cle: string }) {
  const premier = useRef(cle);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (premier.current === cle) return;
    premier.current = cle;
    const t = setTimeout(() => setN((x) => x + 1), 0);
    return () => clearTimeout(t);
  }, [cle]);
  return n ? <div className="gs-passage" key={n} aria-hidden="true"><i /><i /><i /></div> : null;
}

function useSons(vue: VueEcran) {
  const avant = useRef<VueEcran | null>(null);
  useEffect(() => {
    const a = avant.current;
    avant.current = vue;
    if (!a) return;
    if (vue.phase === "salon" && vue.joueurs.length > a.joueurs.length) jouer("arrive");
    if (vue.phase !== a.phase) {
      if (vue.phase === "bilan") jouer("monte");
      if (vue.phase === "surprise") jouer("surprise");
      if (vue.phase === "regle") jouer("tele");
    }
    if (vue.tirage?.choisie && !a.tirage?.choisie && vue.reglages.choix === "vote") jouer("choisie");
    if (vue.phase === "regle" && vue.joueurs.filter((j) => j.pret).length > a.joueurs.filter((j) => j.pret).length) jouer("pret");
    if (vue.ceremonie && vue.ceremonie.pas !== a.ceremonie?.pas) jouer(vue.ceremonie.pas === "premier" ? "fanfare" : "roulement");
    const [j, k] = [vue.jeu, a.jeu];
    if (j && "gains" in j && j.gains && !(k && "gains" in k && k.gains)) jouer(j.id === "coffre" ? (j.issue === "alarme" ? "alarme" : "or") : Object.values(j.gains).some((x) => x > 0) ? "bon" : "rate");
  }, [vue]);
}

// --- Les noms, au pied des colonnes --------------------------------------------------------------
function Noms({ vue, refNoms }: { vue: VueEcran; refNoms: RefObject<HTMLDivElement | null> }) {
  const j = vue.jeu;
  // Au coffre, chacun affiche son butin dès qu'il est dehors.
  const gains = j?.id === "coffre" ? Object.fromEntries(j.sortis) : j && "gains" in j ? j.gains : null;
  const courts = sigles(vue.joueurs);
  return (
    <div className="gs-noms" ref={refNoms} data-court={vue.joueurs.length > 8 || undefined} style={{ "--large": Math.min(1.62, 12.2 / vue.joueurs.length) / 18 } as CSSProperties} hidden={vue.phase === "souvenir" || (vue.phase === "photo" && !!vue.photo?.prise)}>
      {vue.joueurs.map((x) => {
        const g = vue.phase === "bilan" ? x.gain : gains ? (gains[x.id] ?? 0) : null;
        return (
          <div key={x.id} data-id={x.id} className="gs-place">
            <span className="gs-nom" style={couleurDe(x)} data-absent={!x.enLigne || undefined} data-long={x.nom.length > 8 || undefined} data-equipe={x.equipe ?? undefined}>
              <span>{x.nom}</span>
              <abbr>{courts.get(x.id)}</abbr>
            </span>
            {g !== null && g !== 0 && (
              <b className="gs-gain" key={`${vue.phase}${vue.numero}${j && "n" in j ? j.n : ""}`} data-perte={g < 0 || undefined}>
                {signe(g)}
              </b>
            )}
          </div>
        );
      })}
    </div>
  );
}

// --- Les coins : le code, l'avancée ---------------------------------------------------------------
function Reperes({ vue }: { vue: VueEcran }) {
  const enCours = vue.phase === "tirage" || vue.phase === "regle" || vue.phase === "jeu";
  const faites = vue.phase === "souvenir" || vue.phase === "photo" || vue.phase === "ceremonie" ? vue.total : vue.numero - (vue.phase === "regle" || vue.phase === "jeu" ? 1 : 0);
  if (vue.phase === "salon" || vue.phase === "souvenir") return null;
  return (
    <>
      <p className="gs-code">
        <span className="cache">Code de la soirée </span>
        {vue.code}
      </p>
      <ol className="gs-avancee" aria-label={`Épreuve ${Math.max(1, vue.numero)} sur ${vue.total}`}>
        {Array.from({ length: vue.total }, (_, i) => (
          <li key={i} data-etat={i < faites ? "faite" : i === faites && enCours ? "ici" : undefined} data-finale={i === vue.total - 1 || undefined} />
        ))}
      </ol>
      {vue.equipes && vue.phase !== "ceremonie" && vue.phase !== "photo" && (
        <div className="gs-equipes">
          {vue.equipes.map((e) => (
            <span key={e.nom} style={{ "--mq": e.couleur } as CSSProperties}>
              {e.nom.replace(/^Équipe (.)/, (_, l: string) => l.toUpperCase())} <b>{e.points ?? "?"}</b>
            </span>
          ))}
        </div>
      )}
    </>
  );
}
function Pause({ vue }: { vue: VueEcran }) {
  return (
    <div className="gs-pause">
      <h2>{vue.pause === "ecran" ? "Écran perdu" : "Pause"}</h2>
      <p>{vue.pause === "ecran" ? "La soirée reprend dès son retour" : "L'hôte reprend quand il veut"}</p>
    </div>
  );
}

// --- L'écran géant -------------------------------------------------------------------------------
function Dalle({ vue, adresse, qr, plat }: { vue: VueEcran; adresse: string; qr?: string | null; plat: boolean }) {
  const j = vue.jeu;
  const minuteur = <Minuteur reste={vue.reste} duree={vue.duree} arrete={!!vue.pause} cle={`${vue.phase}${vue.numero}${j && "n" in j ? j.n : ""}`} />;
  if (vue.phase === "salon") return <DalleSalon vue={vue} adresse={adresse} qr={qr} />;
  if (vue.phase === "tirage" && vue.tirage) return <><DalleTirage vue={vue} />{!vue.tirage.choisie && minuteur}</>;
  if (vue.phase === "regle" && vue.epreuve) return <DalleRegle vue={vue} id={vue.epreuve} />;
  if (vue.phase === "surprise" && vue.surprise) return <DalleSurprise vue={vue} />;
  if (j?.id === "quiz") return <><DalleQuiz j={j} joueurs={vue.joueurs} />{minuteur}</>;
  if (j?.id === "balance") return <><DalleBalance j={j} joueurs={vue.joueurs} />{minuteur}</>;
  if (j?.id === "qui") return <><DalleQui j={j} joueurs={vue.joueurs} />{minuteur}</>;
  if (j?.id === "coffre") return <><DalleCoffre j={j} joueurs={vue.joueurs} />{plat && <Affiche id="coffre" />}{minuteur}</>;
  return null;
}
function DalleSalon({ vue, adresse, qr }: { vue: VueEcran; adresse: string; qr?: string | null }) {
  return (
    <div className="gs-d gs-d-salon" data-qr={!!qr || undefined}>
      <h1>La grande soirée</h1>
      <div>
        {qr && <img className="gs-qr" src={qr} alt="" />}
        <p>
          <span>{adresse}</span>
          <strong>
            {[...vue.code].map((l, i) => (
              <i key={i}>{l}</i>
            ))}
          </strong>
          <span className="gs-reglages">
            {vue.reglages.nombre} épreuves{vue.reglages.equipes ? ", par équipes" : ""}
          </span>
        </p>
      </div>
    </div>
  );
}
function DalleTirage({ vue }: { vue: VueEcran }) {
  const t = vue.tirage!;
  const nom = (id: string | null) => vue.joueurs.find((j) => j.id === id)?.nom;
  const vote = vue.reglages.choix === "vote" || !!t.par;
  // Au hasard : les affiches défilent et s'arrêtent sur la bonne.
  const roue = [...t.propositions, ...t.propositions, ...t.propositions, ...t.propositions].slice(0, 13).concat(t.choisie ?? t.propositions[0]);
  const finale = vue.finale;
  return (
    <div className="gs-d gs-d-tirage" data-choisie={t.choisie ?? undefined}>
      <h2>{t.par ? `${nom(t.par)} choisit` : finale ? "La finale" : `Épreuve ${vue.numero + 1}`}</h2>
      {vote ? (
        <ul>
          {t.propositions.map((e) => (
            <li key={e} data-choisie={t.choisie === e || undefined} data-perdue={(t.choisie && t.choisie !== e) || undefined}>
              <Affiche id={e} />
              <b>{EPREUVES[e].nom}</b>
              <span>
                {vue.joueurs.filter((j) => t.votes[j.id] === e).map((j) => (
                  <Tete key={j.id} j={j} nom={false} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Roue liste={roue} cle={vue.numero} />
      )}
    </div>
  );
}
function Roue({ liste, cle }: { liste: IdEpreuve[]; cle: number }) {
  useEffect(() => {
    // Un petit bruit par affiche qui passe, de plus en plus espacé.
    const l = [0.1, 0.2, 0.3, 0.42, 0.56, 0.72, 0.92, 1.16, 1.46, 1.84, 2.34, 2.9].map((s) => setTimeout(() => jouer("roue"), s * 1000));
    l.push(setTimeout(() => jouer("choisie"), 3150));
    return () => l.forEach(clearTimeout);
  }, [cle]);
  return (
    <div className="gs-roue" key={cle}>
      <div style={{ "--n": liste.length - 1 } as CSSProperties}>
        {liste.map((e, i) => (
          <figure key={i} data-derniere={i === liste.length - 1 || undefined}>
            <Affiche id={e} />
          </figure>
        ))}
      </div>
    </div>
  );
}
function DalleRegle({ vue, id }: { vue: VueEcran; id: IdEpreuve }) {
  const e = EPREUVES[id];
  const attend = vue.joueurs.filter((j) => j.enLigne && !j.pret);
  return (
    <div className="gs-d gs-d-regle" style={{ "--lum": e.lumiere } as CSSProperties}>
      <Affiche id={id} />
      <div>
        {vue.finale && <p className="gs-double">Finale, points doublés</p>}
        <h2>{e.nom}</h2>
        <p>{e.regle}</p>
        <p className="gs-attend">{attend.length ? (attend.length > 3 ? `${vue.joueurs.length - attend.length} prêts sur ${vue.joueurs.length}` : `On attend ${attend.map((j) => j.nom).join(", ")}`) : "C'est parti"}</p>
      </div>
    </div>
  );
}
const LETTRES = ["A", "B", "C", "D"];
function DalleQuiz({ j, joueurs }: { j: VueQuiz; joueurs: JoueurVue[] }) {
  return (
    <div className="gs-d gs-d-quiz" key={j.n} data-etape={j.etape}>
      <h2 data-long={j.question.length > 70 || undefined}>{j.question}</h2>
      <ul>
        {j.choix.map((c, i) => (
          <li key={i} data-c={i} data-bonne={j.bonne === i || undefined} data-fausse={(j.bonne !== null && j.bonne !== i) || undefined}>
            <i>{LETTRES[i]}</i>
            <span>{c}</span>
            {j.reponses && (
              <em>
                {joueurs.filter((x) => j.reponses![x.id] === i).map((x) => (
                  <Tete key={x.id} j={x} nom={false} />
                ))}
              </em>
            )}
          </li>
        ))}
      </ul>
      <p className="gs-compte">{j.n} / {j.total}</p>
    </div>
  );
}
/** Le cadran, de 0 à 100 sur un demi-cercle. */
export const surCadran = (p: number, r: number): [number, number] => {
  const a = Math.PI * (1 - p / 100);
  return [Math.cos(a) * r, -Math.sin(a) * r];
};
export const part = (de: number, a: number, r: number) => {
  const [x0, y0] = surCadran(Math.max(0, de), r);
  const [x1, y1] = surCadran(Math.min(100, a), r);
  return `M0 0L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z`;
};
export const Zones = ({ cible, r }: { cible: number; r: number }) => (
  <g className="gs-zones">
    <path d={part(cible - 12, cible + 12, r)} fill="#ffd75a" />
    <path d={part(cible - 7.5, cible + 7.5, r)} fill="#ff9a1f" />
    <path d={part(cible - 3, cible + 3, r)} fill="#1f9d55" />
  </g>
);
/** Des têtes trop proches s'écartent un peu, pour qu'on les voie toutes. */
function ecarter(l: { id: string; p: number }[], pas: number) {
  const t = [...l].sort((a, b) => a.p - b.p).map((x) => ({ ...x, v: x.p }));
  for (let k = 0; k < 30; k++)
    for (let i = 1; i < t.length; i++) {
      const d = pas - (t[i].v - t[i - 1].v);
      if (d > 0) {
        t[i].v += d / 2;
        t[i - 1].v -= d / 2;
      }
    }
  return t;
}
function DalleBalance({ j, joueurs }: { j: VueBalance; joueurs: JoueurVue[] }) {
  const donneur = joueurs.find((x) => x.id === j.donneur);
  const tetes = j.positions ? ecarter(Object.entries(j.positions).map(([id, p]) => ({ id, p })), 6.4) : [];
  return (
    <div className="gs-d gs-d-balance" data-etape={j.etape} key={j.n}>
      <p className="gs-indice" data-attend={!j.indice || undefined}>
        {donneur && <Tete j={donneur} />}
        <strong>{j.indice ?? (j.etape === "revele" ? "Pas d'indice" : "Il cherche ses mots")}</strong>
      </p>
      <div className="gs-cadran">
        <svg viewBox="-104 -104 208 112" aria-hidden="true">
          <path d={part(0, 100, 100)} fill="#fdf6e3" />
          {j.cible !== null && <Zones cible={j.cible} r={98} />}
          {Array.from({ length: 21 }, (_, i) => {
            const [a, b] = surCadran(i * 5, 98);
            const [c, d] = surCadran(i * 5, i % 5 ? 91 : 86);
            return <path key={i} d={`M${a} ${b}L${c} ${d}`} stroke="#1c2f50" strokeWidth={i % 5 ? 1.4 : 2.4} strokeLinecap="round" />;
          })}
          {tetes.map((x) => {
            const [a, b] = surCadran(x.p, 72);
            const [c, d] = surCadran(x.p, 98);
            return <path key={x.id} d={`M${a} ${b}L${c} ${d}`} stroke={joueurs.find((q) => q.id === x.id)?.couleur} strokeWidth="2.6" strokeLinecap="round" />;
          })}
          <circle r="9" fill="#e2342b" />
        </svg>
        {tetes.map((x) => {
          const q = joueurs.find((y) => y.id === x.id);
          const [a, b] = surCadran(x.v, 66);
          return q && <span key={x.id} className="gs-sur-cadran" style={{ left: `${((a + 104) / 208) * 100}%`, top: `${((b + 104) / 112) * 100}%` }}><Tete j={q} nom={false} /></span>;
        })}
      </div>
      <p className="gs-bout">{j.gauche}</p>
      <p className="gs-bout">{j.droite}</p>
    </div>
  );
}
function DalleQui({ j, joueurs }: { j: VueQui; joueurs: JoueurVue[] }) {
  const ordre = j.voix ? Object.entries(j.voix).sort((a, b) => b[1].length - a[1].length).slice(0, 4) : [];
  const de = (id: string) => joueurs.find((x) => x.id === id);
  return (
    <div className="gs-d gs-d-qui" data-etape={j.etape} key={j.n}>
      <h2>{j.question}</h2>
      {j.voix ? (
        <ul data-seul={ordre.length === 1 || undefined}>
          {ordre.map(([id, l]) => {
            const x = de(id);
            return (
              x && (
                <li key={id} data-elu={j.elus.includes(id) || undefined}>
                  <Tete j={x} />
                  <span>
                    {l.map((v) => {
                      const y = de(v);
                      return y && <Tete key={v} j={y} nom={false} />;
                    })}
                  </span>
                </li>
              )
            );
          })}
        </ul>
      ) : (
        <p className="gs-votes"><b>{j.ont.length}</b> {j.ont.length > 1 ? "votes" : "vote"} sur {joueurs.length}</p>
      )}
      <p className="gs-compte">{j.n} / {j.total}</p>
    </div>
  );
}
function DalleCoffre({ j, joueurs }: { j: VueCoffre; joueurs: JoueurVue[] }) {
  const de = (id: string) => joueurs.find((x) => x.id === id);
  const dedans = joueurs.length - j.sortis.length;
  return (
    <div className="gs-d gs-d-coffre" data-etape={j.etape} data-issue={j.issue ?? undefined} key={j.n}>
      <div>{j.etape === "monte" && <Butin depuis={j.depuis} cle={j.n} />}</div>
      <div>
        {j.etape === "monte" && (
          <p>
            <b key={dedans}>{dedans}</b>
            {dedans > 1 ? "encore dedans" : "seul dedans"}
          </p>
        )}
      </div>
      {j.etape === "attente" && <p className="gs-issue"><strong>{["Premier butin", "Deuxième butin", "Dernier butin"][j.n - 1]}</strong></p>}
      {j.issue && (
        <p className="gs-issue">
          <strong>{j.issue === "vide" ? "Tout le monde est sorti" : j.coinces.length ? `Coincé${j.coinces.length > 1 ? "s" : ""}` : "L'alarme"}</strong>
          {j.coinces.length > 0 && (
            <span>
              {j.coinces.slice(0, 7).map((id) => {
                const x = de(id);
                return x && <Tete key={id} j={x} nom={false} />;
              })}
            </span>
          )}
        </p>
      )}
      <p className="gs-compte">{j.n} / {j.total}</p>
    </div>
  );
}
/** Le montant qui monte, calculé ici : le serveur ne dit que depuis quand. */
export function Butin({ depuis, cle, muet }: { depuis: number; cle: number; muet?: boolean }) {
  const texte = useRef<HTMLElement>(null);
  const depart = useRef(depuis);
  useEffect(() => {
    const debut = performance.now() - depart.current;
    let avant = -1;
    const lire = () => {
      const n = butinA(aLaMain() ? depart.current : performance.now() - debut);
      if (n === avant || !texte.current) return;
      avant = n;
      texte.current.textContent = `+${n}`;
      texte.current.style.setProperty("--k", String(Math.min(1, n / 30)));
      if (!muet && n % 2 === 0) jouer("butin", n / 2);
    };
    lire();
    const i = setInterval(lire, 60);
    return () => clearInterval(i);
  }, [cle, muet]);
  useEffect(() => void (depart.current = depuis), [depuis]);
  return <strong className="gs-butin" ref={texte} />;
}
function DalleSurprise({ vue }: { vue: VueEcran }) {
  const s = vue.surprise!;
  const de = vue.joueurs.find((j) => j.id === s.de);
  const a = vue.joueurs.find((j) => j.id === s.vers);
  return (
    <div className="gs-d gs-d-surprise" data-s={s.id}>
      <h2>{SURPRISES[s.id].nom}</h2>
      <p>{SURPRISES[s.id].texte}</p>
      {(de || a) && (
        <div>
          {de && <Tete j={de} />}
          {a && (s.id === "echange" ? <svg viewBox="0 0 80 48" aria-label="échange avec"><path d="M8 15h56M52 4l13 11-13 11M72 35H16M28 24 15 35l13 11" /></svg> : <b>{s.montant ? s.montant : s.id === "alliance" ? "et" : ""}<i /></b>)}
          {a && <Tete j={a} />}
        </div>
      )}
    </div>
  );
}

// --- Hors de l'écran géant -----------------------------------------------------------------------
function HautCourse({ vue }: { vue: VueEcran }) {
  const j = vue.jeu?.id === "controle" ? vue.jeu : null;
  return (
    <div className="gs-haut">
      {j?.arrives.length ? (
        <ol>
          {j.arrives.slice(0, 5).map((id) => {
            const x = vue.joueurs.find((q) => q.id === id);
            return x && <li key={id}><Tete j={x} nom={false} /></li>;
          })}
        </ol>
      ) : null}
      <Minuteur reste={vue.reste} duree={vue.duree} arrete={!!vue.pause} cle={`course${vue.numero}`} />
    </div>
  );
}
function Sorties({ vue }: { vue: VueEcran }) {
  const j = vue.jeu?.id === "poids" ? vue.jeu : null;
  if (!j) return null;
  return (
    <ul className="gs-sorties" aria-label="Encore sur le ring">
      {j.ring.map((p) => {
        const x = vue.joueurs.find((q) => q.id === p.id);
        return x && <li key={p.id} data-sorti={j.sortis.includes(p.id) || undefined}><Tete j={x} nom={false} /></li>;
      })}
    </ul>
  );
}
function TitreBilan({ vue }: { vue: VueEcran }) {
  const cache = vue.joueurs.every((j) => j.points === null);
  return (
    <h2 className="gs-titre">
      {cache ? "Scores cachés" : vue.numero === vue.total ? "Dernier score" : vue.total - vue.numero === 1 ? "Reste la finale" : `Encore ${vue.total - vue.numero} épreuves`}
    </h2>
  );
}
function Ceremonie({ vue }: { vue: VueEcran }) {
  const c = vue.ceremonie!;
  const de = (id: string | undefined) => vue.joueurs.find((j) => j.id === id);
  if (c.pas === "trophee" && c.trophee)
    return (
      <div className="gs-trophee" key={c.trophee.id}>
        <h2>{c.trophee.nom}</h2>
        <p className="gs-nom" style={couleurDe(de(c.trophee.joueur))}>{de(c.trophee.joueur)?.nom}</p>
        <p>{c.trophee.detail}</p>
      </div>
    );
  const rang = { troisieme: 2, deuxieme: 1, premier: 0, trophee: 0 }[c.pas];
  const j = de(c.podium[rang]);
  return (
    <div className="gs-podium" data-premier={rang === 0 || undefined} key={c.pas}>
      <p>{rang ? `${ordinal(rang + 1)} place` : "Gagne la soirée"}</p>
      <h2 style={couleurDe(j)}>{j?.nom}</h2>
      {rang === 0 && vue.equipes && <p>{[...vue.equipes].sort((a, b) => (b.points ?? 0) - (a.points ?? 0))[0].nom.replace("É", "L'é")} gagne aussi</p>}
    </div>
  );
}
function Photo({ vue, photo }: { vue: VueEcran; photo: string | null }) {
  const [s, setS] = useState(12);
  const { reste } = vue;
  useEffect(() => {
    if (reste === null || vue.pause) return;
    const fin = performance.now() + reste;
    const lire = () => setS(Math.ceil((fin - performance.now()) / 1000));
    const t = setTimeout(lire, 0);
    const i = setInterval(lire, 150);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, [reste, vue.pause]);
  if (vue.photo?.prise)
    return (
      <>
        <div className="gs-flash" />
        {photo && <img className="gs-tirage" src={photo} alt="La photo de groupe" />}
      </>
    );
  return (
    <div className="gs-pose">
      <h2>{s <= 3 && s > 0 ? <b key={s}>{s}</b> : "Prends la pose"}</h2>
    </div>
  );
}
function Souvenir({ vue, photo }: { vue: VueEcran; photo: string | null }) {
  const ordre = [...vue.joueurs].sort((a, b) => a.place - b.place);
  return (
    <div className="gs-souvenir">
      <figure>
        {photo && <img src={photo} alt="La photo de groupe" />}
        <figcaption>La grande soirée</figcaption>
      </figure>
      <ol data-deux={ordre.length > 8 || undefined}>
        {ordre.map((j) => (
          <li key={j.id} style={couleurDe(j)}>
            <i>{j.place}</i>
            <Tete j={j} nom={false} />
            <b>{j.nom}</b>
            <span>{j.points}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// --- Le plateau à plat ---------------------------------------------------------------------------
/** Sans WebGL 2 : les colonnes et les figurines en images, au même endroit. */
function PlateauPlat({ vue, images }: { vue: VueEcran; images: FluxEcran["images"] }) {
  if (vue.phase === "jeu" && vue.jeu?.id === "controle") return <CourseAPlat vue={vue} images={images} />;
  const maxi = Math.max(160, ...vue.joueurs.map((j) => j.points ?? 0));
  const c = vue.ceremonie;
  const haut = vue.phase === "bilan" || vue.phase === "surprise" || vue.phase === "ceremonie";
  const j = vue.jeu;
  const gains = j?.id === "coffre" ? Object.fromEntries(j.sortis) : vue.phase === "bilan" ? Object.fromEntries(vue.joueurs.map((x) => [x.id, x.gain ?? 0])) : j && "gains" in j ? j.gains : null;
  return (
    <div className="gs-aplat">
      <img className="gs-ia" src={fichier("/bande/entiere/fee.webp")} alt="" />
      {vue.joueurs.map((x) => (
        <div key={x.id} data-absent={!x.enLigne || undefined} data-gagne={(c?.pas === "premier" && c.podium[0] === x.id) || undefined} style={{ ...couleurDe(x), "--h": haut && x.points !== null ? (x.points / maxi) * (vue.phase === "surprise" ? 0.3 : 1) : 0 } as CSSProperties}>
          {gains && !!gains[x.id] && <b key={`${vue.numero}${j && "n" in j ? j.n : ""}`}>{signe(gains[x.id])}</b>}
          <img src={fichier(`/bande/entiere/${x.figurine}.webp`)} alt="" />
          <i>{haut ? (x.points ?? "?") : ""}</i>
          <span>{x.nom}</span>
        </div>
      ))}
    </div>
  );
}
const ORDRES = ["Avance", "Attention", "Stop"];
function CourseAPlat({ vue, images }: { vue: VueEcran; images: FluxEcran["images"] }) {
  const piste = useRef<HTMLDivElement>(null);
  const [etat, setEtat] = useState(0);
  useEffect(
    () =>
      images((texte) => {
        if (!texte.startsWith('{"k":"c"')) return;
        const i = JSON.parse(texte) as ImageControle;
        setEtat(i.c);
        i.l.forEach(([p, e], k) => {
          const l = piste.current?.children[k] as HTMLElement | undefined;
          l?.style.setProperty("--p", String(p));
          l?.toggleAttribute("data-pris", e === 2);
        });
      }),
    [images],
  );
  return (
    <div className="gs-course" data-c={etat}>
      <h2>{ORDRES[etat]}</h2>
      <div ref={piste}>
        {vue.joueurs.map((x) => (
          <p key={x.id} style={couleurDe(x)}>
            <span className="gs-nom" style={couleurDe(x)}>{x.nom}</span>
            <i />
            <img src={fichier(`/bande/entiere/${x.figurine}.webp`)} alt="" />
          </p>
        ))}
      </div>
      <img src={fichier("/bande/portraits/controleur-512.webp")} alt="" />
    </div>
  );
}
