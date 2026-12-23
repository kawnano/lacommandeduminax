/**
 * La maquette : une télé et un téléphone sur la même page, et la soirée entière qui tourne dedans (le même moteur que le serveur).
 * Les autres joueurs sont fictifs. Rien ne sort de la page.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { deverrouiller } from "@/components/son/moteur";
import { EPREUVES, IDS_EPREUVES, SURPRISES, type Geste, type IdEpreuve, type IdSurprise, type ImageControle, type VueEcran, type VueManette, nomCourt } from "./commun";
import { Ecran } from "./Ecran";
import { Manette, Rejoindre } from "./Manette";
import { creerSoiree } from "./moteur";
import { creerPilote } from "./pilote";
import { carteSouvenir } from "./souvenir";
import { couper } from "./sons";
import { memoireVide, type Memoire } from "./textes";

const A_LA_MAIN = new URLSearchParams(location.search).has("pas");
const horloge = () => (A_LA_MAIN ? Date.now() : performance.now());

/** Ce que la soirée d'avant a montré : gardé dans le navigateur, pour qu'une page rouverte ne recommence pas pareil. */
const CLE = "gs-memoire";
function lireMemoire(): Memoire {
  try {
    return { ...memoireVide(), ...(JSON.parse(localStorage.getItem(CLE) ?? "{}") as Partial<Memoire>) };
  } catch {
    return memoireVide();
  }
}

/** Une soirée dans la page : ce que ferait le serveur. */
function ouvrir(nombre: number) {
  const ecouteurs = new Set<(t: string) => void>();
  let surEcran: (v: VueEcran) => void = () => {};
  let surTel: (v: VueManette) => void = () => {};
  const soiree = creerSoiree({
    code: "MINX",
    memoire: lireMemoire(),
    envoyerEcran: (m) => (typeof m === "string" ? ecouteurs.forEach((f) => f(m)) : surEcran(m as VueEcran)),
    envoyer: (_, m) => surTel(m as VueManette),
  });
  soiree.ecran(true, horloge());
  soiree.robots(nombre);
  return {
    soiree,
    images: (f: (t: string) => void) => {
      ecouteurs.add(f);
      return () => void ecouteurs.delete(f);
    },
    brancher(e: typeof surEcran, t: typeof surTel) {
      surEcran = e;
      surTel = t;
    },
  };
}

type Telechargements = { save: (f: { filename: string; data: string | Blob }) => Promise<unknown> };
async function enregistrer(v: VueManette, photo: string | null) {
  const image = await carteSouvenir(v, photo);
  const blob = await (await fetch(image)).blob();
  const claude = (window as unknown as { claude?: { use?: (n: string) => Telechargements | Promise<Telechargements> } }).claude;
  if (claude?.use) {
    try {
      const d = await claude.use("downloads");
      await d.save({ filename: "la-grande-soiree.png", data: blob });
      return;
    } catch {
      /* pas de téléchargement ici : on passe par le navigateur */
    }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "la-grande-soiree.png" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function Demo() {
  const [session] = useState(() => ouvrir(7));
  const { soiree } = session;
  const [ecran, setEcran] = useState<VueEcran>(() => soiree.vueEcran());
  const [tel, setTel] = useState<VueManette | null>(null);
  const [moi, setMoi] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [auto, setAuto] = useState(false);
  const [coupe, setCoupe] = useState(false);
  const [son, setSon] = useState(true);
  const [ouvert, setOuvert] = useState(false);
  const tele = useRef<HTMLDivElement>(null);

  useEffect(() => {
    session.brancher(setEcran, setTel);
    const battre = () => soiree.battre(horloge());
    if (A_LA_MAIN) {
      Object.assign(window, { gsSoiree: soiree, gsBattre: battre, gsImages: session.images });
      return;
    }
    const i = setInterval(battre, 16);
    return () => clearInterval(i);
  }, [session, soiree]);

  useEffect(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify(soiree.memoire));
    } catch {
      /* navigation privée */
    }
  }, [soiree, ecran.phase]);

  const envoyer = useCallback(
    (g: Geste) => {
      if (!moi) return;
      try {
        soiree.geste(moi, g);
      } catch {
        /* le moteur refuse : l'écran ne change pas */
      }
    },
    [moi, soiree],
  );
  // « Joue pour moi »
  const pilote = useMemo(() => creerPilote((g) => envoyer(g)), [envoyer]);
  useEffect(() => {
    if (!auto || !tel || coupe) return pilote.arreter();
    pilote.voir(tel);
  }, [auto, tel, pilote, coupe]);
  useEffect(() => {
    if (!auto) return;
    return session.images((t) => t.startsWith('{"k":"c"') && pilote.regarder(JSON.parse(t) as ImageControle));
  }, [auto, session, pilote]);

  function rejoindre(nom: string, figurine: string) {
    deverrouiller();
    // Ma figurine était prise par un joueur fictif : il en prend une autre.
    const double = [...soiree._joueurs.values()].find((j) => j.robot && j.figurine === figurine);
    if (double) soiree.retirer(double.id);
    const id = soiree.rejoindre("moi", nom.trim() || nomCourt(figurine), figurine);
    soiree.connecter(id, true, horloge());
    if (double) soiree.robots(1);
    setMoi(id);
  }
  function couperTel() {
    if (!moi) return;
    soiree.connecter(moi, coupe, horloge());
    setCoupe(!coupe);
  }
  const fictifs = ecran.joueurs.filter((j) => j.robot);
  function changerNombre(d: number) {
    if (d > 0) soiree.robots(1);
    else if (fictifs.length > 1) soiree.retirer(fictifs.at(-1)!.id);
  }
  function aller(quoi: IdEpreuve | IdSurprise | "ceremonie" | "photo") {
    soiree.sauterA(quoi);
    setOuvert(false);
  }
  return (
    <div className="demo" onPointerDown={deverrouiller}>
      <div className="demo-tele" ref={tele}>
        <Ecran flux={{ vue: ecran, images: session.images }} adresse="Prends ton téléphone, entre le code" surPhoto={setPhoto} photo={photo} />
      </div>
      <p className="demo-parole" key={ecran.parole?.n}>{ecran.parole?.texte}</p>
      <div className="demo-tel">
        {moi && tel ? <Manette vue={tel} envoyer={envoyer} photo={photo} coupe={coupe} surEnregistrer={() => void enregistrer(tel, photo)} /> : <Rejoindre code={ecran.code} surRejoint={rejoindre} />}
      </div>
      <button type="button" className="demo-ouvrir" aria-expanded={ouvert} onClick={() => setOuvert((x) => !x)}>Démo</button>
      <div className="demo-barre" data-ouvert={ouvert || undefined}>
        <button type="button" className="demo-plein" onClick={() => void tele.current?.requestFullscreen?.().catch(() => {})}>La télé en plein écran</button>
        {ecran.phase === "salon" && (
          <p className="demo-nombre">
            <button type="button" aria-label="Un joueur fictif de moins" disabled={fictifs.length < 2} onClick={() => changerNombre(-1)}>−</button>
            <span><b>{fictifs.length}</b> joueurs fictifs</span>
            <button type="button" aria-label="Un joueur fictif de plus" disabled={ecran.joueurs.length >= 9 && fictifs.length >= 9} onClick={() => changerNombre(1)}>+</button>
          </p>
        )}
        {moi && (
          <>
            <button type="button" aria-pressed={auto} onClick={() => { setAuto((x) => !x); setOuvert(false); }}>Joue pour moi</button>
            <button type="button" aria-pressed={coupe} onClick={couperTel}>{coupe ? "Rallumer mon téléphone" : "Couper mon téléphone"}</button>
            {ecran.phase !== "salon" && ecran.phase !== "souvenir" && <button type="button" onClick={() => envoyer({ type: "passer" })}>Passer</button>}
            <label>
              <span>Aller à</span>
              <select value="" onChange={(e) => aller(e.target.value as IdEpreuve)}>
                <option value="" disabled>Choisir</option>
                {IDS_EPREUVES.map((e) => <option key={e} value={e}>{EPREUVES[e].nom}</option>)}
                {(Object.keys(SURPRISES) as IdSurprise[]).map((s) => <option key={s} value={s}>{SURPRISES[s].nom}</option>)}
                <option value="ceremonie">La cérémonie</option>
                <option value="photo">La photo</option>
              </select>
            </label>
          </>
        )}
        <button type="button" aria-pressed={son} onClick={() => { couper(son); setSon(!son); }}>Son</button>
      </div>
    </div>
  );
}

createRoot(document.getElementById("racine")!).render(<Demo />);
