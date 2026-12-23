/** Le téléphone d'un joueur, relié au serveur local. */
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Geste, VueManette } from "./commun";
import { ouvrirFlux } from "./lien";
import { Manette, Rejoindre } from "./Manette";
import { carteSouvenir } from "./souvenir";

const GS = (window as unknown as { GS: { code: string; moi: boolean } }).GS;
const garde = {
  lire: () => {
    try {
      return JSON.parse(localStorage.getItem("soiree") ?? "null") as { nom: string; figurine: string } | null;
    } catch {
      return null;
    }
  },
  ecrire: (x: { nom: string; figurine: string }) => {
    try {
      localStorage.setItem("soiree", JSON.stringify(x));
    } catch {
      /* navigation privée */
    }
  },
};

function Telephone() {
  const [code, setCode] = useState(GS.code);
  const [assis, setAssis] = useState(GS.moi);
  const [vue, setVue] = useState<VueManette | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [relie, setRelie] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  // Les gestes partent l'un après l'autre : « lâcher » n'arrive jamais avant « tenir ».
  const file = useRef<Geste[]>([]);
  const parti = useRef(false);
  const lien = useRef<ReturnType<typeof ouvrirFlux> | null>(null);
  useEffect(() => {
    if (!assis) return;
    const l = (lien.current = ouvrirFlux("/flux/moi", { vue: (d) => setVue(JSON.parse(d) as VueManette), photo: (d) => setPhoto(JSON.parse(d) as string | null) }, setRelie));
    return l.fermer;
  }, [assis]);
  const envoyer = useCallback((g: Geste) => {
    const f = file.current;
    // Un manche bouge sans cesse : la dernière position remplace celle qui attend encore.
    if (g.type === "entree" && f.at(-1)?.type === "entree") f[f.length - 1] = g;
    else f.push(g);
    if (parti.current) return;
    parti.current = true;
    void (async () => {
      while (f.length) {
        const suivant = f.shift()!;
        for (let essai = 0; essai < 3; essai++) {
          try {
            const r = await fetch("/geste", { method: "POST", body: JSON.stringify(suivant), signal: AbortSignal.timeout(2_000) });
            if (r.status === 401) setAssis(false);
            break;
          } catch {
            // Un geste sans réponse : le flux est sans doute mort lui aussi, on n'attend pas de s'en apercevoir.
            if (!essai) lien.current?.ouvrir();
            if (suivant.type === "entree") break;
            await new Promise((ok) => setTimeout(ok, 250 * (essai + 1)));
          }
        }
      }
      parti.current = false;
    })();
  }, []);
  async function rejoindre(nom: string, figurine: string) {
    setErreur(null);
    try {
      const r = await fetch("/rejoindre", { method: "POST", body: JSON.stringify({ code, nom, figurine }) });
      if (!r.ok) {
        if (r.status === 404) setCode("");
        return setErreur(((await r.json()) as { erreur?: string }).erreur ?? "Impossible de rejoindre.");
      }
      garde.ecrire({ nom, figurine });
      setAssis(true);
    } catch {
      setErreur("Le serveur ne répond pas.");
    }
  }
  async function enregistrer() {
    if (!vue) return;
    const image = await carteSouvenir(vue, photo);
    Object.assign(document.createElement("a"), { href: image, download: "la-grande-soiree.png" }).click();
  }
  if (assis) return vue && <Manette vue={vue} envoyer={envoyer} photo={photo} coupe={!relie} surEnregistrer={() => void enregistrer()} />;
  if (code.length !== 4) return <Code erreur={erreur} surCode={(c) => { setErreur(null); setCode(c); }} />;
  return <Rejoindre code={code} depart={garde.lire() ?? undefined} erreur={erreur} surRejoint={(n, f) => void rejoindre(n, f)} />;
}
function Code({ surCode, erreur }: { surCode: (c: string) => void; erreur: string | null }) {
  const [c, setC] = useState("");
  return (
    <form className="gs-tel gs-rejoindre" onSubmit={(e) => { e.preventDefault(); if (c.length === 4) surCode(c); }}>
      <h1>Le code affiché sur l&apos;écran</h1>
      <label>
        <span className="cache">Code de la soirée</span>
        <input className="gs-saisie-code" value={c} onChange={(e) => setC(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))} autoCapitalize="characters" autoComplete="off" spellCheck={false} autoFocus />
      </label>
      {erreur && <p className="gs-erreur" role="alert">{erreur}</p>}
      <button type="submit" className="gs-b gs-b-action" disabled={c.length !== 4}>Entrer</button>
    </form>
  );
}
createRoot(document.getElementById("racine")!).render(<Telephone />);
