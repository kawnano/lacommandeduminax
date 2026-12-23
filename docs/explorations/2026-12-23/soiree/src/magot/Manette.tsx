/** Le magot sur le téléphone : ce que je fais en secret, ce que je promets, puis qui je désigne. Le reste se passe sur la télé. */
import { useEffect, useState } from "react";
import type { Geste, PriveManette, VueMagot, VueManette } from "../commun";
import { ordinal, signe, Tete } from "../communs";
import { Dessin } from "./Ecran";
import { AMENDE, type Acte } from "./regles";

type Prive = Extract<PriveManette, { id: "magot" }>;
const vibrer = (ms: number | number[]) => void navigator.vibrate?.(ms);

export function Magot({ j, p, vue, envoyer }: { j: VueMagot; p: Prive; vue: VueManette; envoyer: (g: Geste) => void }) {
  const moi = vue.moi;
  const jeParle = j.etape === "parole" && j.paroles?.[j.orateur]?.id === moi;
  useEffect(() => {
    if (jeParle) vibrer([20, 40, 20]);
  }, [jeParle]);
  const pris = j.etape === "lumiere" && !!j.resultat?.pris.includes(moi);
  useEffect(() => {
    if (pris) vibrer([120, 60, 200]);
  }, [pris]);
  switch (j.etape) {
    case "choix":
      return p.fait ? <Attente p={p} silence={j.particularite === "silence"} /> : <Choix j={j} envoyer={envoyer} />;
    case "parole": {
      const mien = j.paroles?.find((x) => x.id === moi);
      return (
        <div className="gs-magot-tel" data-parle={jeParle || undefined}>
          <h1>{jeParle ? (p.dit !== null && p.dit !== p.fait ? "Tu mens en direct" : "Tout le monde te regarde") : "Regarde les visages"}</h1>
          <p className="gs-aide">{jeParle ? (mien?.texte ?? "") : j.particularite === "silence" ? "Un voleur a du mal à le cacher" : "Un menteur a du mal à le cacher"}</p>
        </div>
      );
    }
    case "doute":
      return <Doute j={j} p={p} vue={vue} envoyer={envoyer} />;
    case "nuit":
      return <div className="gs-magot-tel" data-nuit=""><h1>{p.fait === "voler" ? "Tu avances vers le coffre" : "Quelqu'un marche"}</h1></div>;
    case "lumiere":
    case "rappel":
      return <Verdict j={j} p={p} vue={vue} />;
    default: {
      const l = Object.entries(j.bourses).sort((a, b) => b[1] - a[1]);
      const place = j.fin?.capitaine === moi ? 1 : j.fin?.planche === moi ? l.length : Math.min(l.length - 1, Math.max(2, 1 + l.findIndex(([id]) => id === moi)));
      return (
        <div className="gs-magot-tel">
          <strong className="gs-verdict">{j.bourses[moi]}</strong>
          <h1>{j.fin?.planche === moi ? "À l'eau" : j.fin?.capitaine === moi ? "Capitaine" : `${ordinal(place)} sur ${l.length}`}</h1>
        </div>
      );
    }
  }
}

function Choix({ j, envoyer }: { j: VueMagot; envoyer: (g: Geste) => void }) {
  const [fait, setFait] = useState<Acte | null>(null);
  const silence = j.particularite === "silence";
  const choisir = (a: Acte) => {
    vibrer(20);
    if (fait) envoyer({ type: "magot", fait, dit: a });
    else if (silence) envoyer({ type: "magot", fait: a, dit: a });
    else setFait(a);
  };
  return (
    <div className="gs-choix-magot" data-pas={fait ? "dit" : "fait"} key={fait ? "dit" : "fait"}>
      <h1>{fait ? "Que promets-tu ?" : "Que fais-tu ?"}</h1>
      <p className="gs-aide">{fait ? "Tout le monde va l'entendre" : `En secret. ${j.or} pièces.`}</p>
      {(["partager", "voler"] as const).map((a) => (
        <button key={a} type="button" data-a={a} onClick={() => choisir(a)}>
          {!fait && <Dessin quoi={a} />}
          <b>{fait ? (a === "partager" ? "« Je partage »" : "« Je vole »") : a === "partager" ? "Partager" : "Voler"}</b>
          {!fait && <span>{a === "partager" ? "L'or est divisé" : "Seul voleur, tu prends tout"}</span>}
          {fait && fait !== a && <span>Un mensonge</span>}
        </button>
      ))}
    </div>
  );
}
const Attente = ({ p, silence }: { p: Prive; silence: boolean }) => (
  <div className="gs-magot-tel">
    <Dessin quoi={p.fait!} />
    <h1>{!silence && p.dit !== p.fait ? "Garde ton sérieux" : p.fait === "voler" ? "Reste naturel" : "C'est noté"}</h1>
    <p className="gs-aide">{!silence && p.dit !== p.fait ? "Ta figurine, elle, risque de craquer" : "Regarde la télé"}</p>
  </div>
);
function Doute({ j, p, vue, envoyer }: { j: VueMagot; p: Prive; vue: VueManette; envoyer: (g: Geste) => void }) {
  const dit = (id: string) => j.paroles?.find((x) => x.id === id)?.dit;
  const designer = (qui: string | null) => {
    vibrer(20);
    envoyer({ type: "designer", qui });
  };
  return (
    <>
      <h1>Qui vole ?</h1>
      <div className="gs-tetes gs-suspects">
        {vue.joueurs.filter((x) => x.id !== vue.moi).map((x) => {
          const d = dit(x.id);
          return (
            <button key={x.id} type="button" disabled={!!p.accuse} aria-pressed={p.accuse?.qui === x.id} onClick={() => designer(x.id)}>
              <Tete j={x}>{d && <em data-dit={d}><Dessin quoi={d} /></em>}</Tete>
            </button>
          );
        })}
      </div>
      <button type="button" className="gs-b" disabled={!!p.accuse} aria-pressed={p.accuse?.qui === null} onClick={() => designer(null)}>Personne</button>
      <p className="gs-aide">{p.accuse ? "La nuit tombe" : `Bon doigt, ${AMENDE} pièces pour toi. Mauvais, tu les perds.`}</p>
    </>
  );
}
function Verdict({ j, p, vue }: { j: VueMagot; p: Prive; vue: VueManette }) {
  const q = j.resultat!;
  const g = j.gains?.[vue.moi] ?? 0;
  const nom = (id: string | null | undefined) => vue.joueurs.find((x) => x.id === id)?.nom;
  const contreMoi = q.trompes.find(([, a]) => a === vue.moi)?.[0];
  const trompe = q.trompes.find(([a]) => a === vue.moi)?.[1];
  const libre = q.voleurs.find((v) => !q.pris.includes(v));
  const texte = q.pris.includes(vue.moi) ? "On t'a vu venir" : p.fait === "voler" ? (q.issue === "vol" ? "Tout est à toi" : "Vous étiez plusieurs") : trompe ? `${nom(trompe)} ne volait pas` : p.accuse?.qui ? `Bien vu pour ${nom(p.accuse.qui)}` : contreMoi ? `${nom(contreMoi)} s'est trompé sur toi` : q.issue === "vol" ? `${nom(libre)} a tout pris` : q.issue === "soude" ? "Tout le monde a partagé" : "Ta part";
  return (
    <div className="gs-bilan" data-coince={q.pris.includes(vue.moi) || undefined}>
      <strong data-rate={g <= 0 || undefined}>{g ? signe(g) : "Rien"}</strong>
      <p>{texte}</p>
      <span className="gs-bourse">{j.bourses[vue.moi]} {j.bourses[vue.moi] > 1 ? "pièces" : "pièce"} en poche</span>
    </div>
  );
}
