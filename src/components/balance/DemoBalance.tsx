"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
import { CadreDemo } from "@/components/jeux/accueil";
import { DemoScene } from "@/components/jeux/plein-jour/DemoScene";
import { ZONES } from "@/lib/balance";
import { portraitFigurine } from "@/lib/figurines";
import type { LegendePoste } from "./poste/demo";

const LEGENDES: Record<LegendePoste, string> = {
  voir: "La balance voit la cible",
  indice: "Un indice, rien de plus",
  placer: "Chacun se place",
  reveler: "Plus c'est près, plus ça rapporte",
};

const charger = () => import("./poste/demo").then((m) => m.creerDemoPoste);

/** La démo de La balance : une manche se joue toute seule au poste, derrière tout l'écran. Sans 3D, la même manche à plat. */
export function DemoBalance() {
  return <DemoScene prefixe="bp" charger={charger} legendes={LEGENDES} aPlat={<DemoAPlat />} />;
}

/*
 * Une manche en trois temps (10 s), sur le dessin du vrai cadran (viewBox 400 × 250) :
 * la balance voit la cible et balance un indice, chacun glisse sa tête, la cible apparaît et les points tombent.
 */
const CX = 200;
const CY = 228;
const R = 162;
const CIBLE = 82;
const point = (r: number, v: number) => {
  const a = Math.PI - (v / 100) * Math.PI;
  return [Math.round((CX + r * Math.cos(a)) * 10) / 10, Math.round((CY - r * Math.sin(a)) * 10) / 10] as const;
};
function part(a: number, b: number) {
  const r = R - 8;
  const [x1, y1] = point(r, Math.max(0, a));
  const [x2, y2] = point(r, Math.min(100, b));
  return `M${CX} ${CY}L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`;
}
const TRAITS = Array.from({ length: 21 }, (_, i) => {
  const [x1, y1] = point(R - 9, i * 5);
  const [x2, y2] = point(R - (i % 5 === 0 ? 30 : 20), i * 5);
  return `M${x1} ${y1}L${x2} ${y2}`;
}).join("");
const TEMPS = ["La balance voit la cible", "Un indice, rien de plus", "Chacun place sa tête"];
/** Les deux devins : la figurine, la classe de son trajet, les points gagnés. */
const TETES = [
  { f: "nain", cl: "nain", pts: 4, moi: true },
  { f: "gobelin", cl: "gob", pts: 2 },
];

function DemoAPlat() {
  return (
    <CadreDemo largeur={354} hauteur={432} duree={10000} className="bl-d">
      <div className="bl-d-bulle-ligne">
        <img src={portraitFigurine("parrain", 128)} alt="" />
        <span className="bl-d-bulle">
          <span className="bl-d-an bl-d-reflechit" />
          <span className="bl-d-an bl-d-mot">Un café</span>
        </span>
      </div>
      <div className="bl-d-temps">
        {TEMPS.map((t, i) => (
          <div key={t} className={`bl-d-an bl-d-k${i + 1}`}>
            <span>{i + 1}</span>
            {t}
          </div>
        ))}
      </div>
      <div className="bl-d-cadran">
        <svg viewBox="0 0 400 250">
          <path className="bl-pied" d={`M${CX - 40} ${CY + 2}L${CX + 40} ${CY + 2}L${CX + 56} 250L${CX - 56} 250Z`} />
          <path className="bl-face" d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}Z`} />
          <g className="bl-d-an bl-d-zones">
            <path d={part(CIBLE - ZONES[2], CIBLE + ZONES[2])} data-z="2" />
            <path d={part(CIBLE - ZONES[3], CIBLE + ZONES[3])} data-z="3" />
            <path d={part(CIBLE - ZONES[4], CIBLE + ZONES[4])} data-z="4" />
          </g>
          <path className="bl-traits" d={TRAITS} />
          <line className="bl-d-an bl-d-aiguille" x1={CX} y1={CY} x2={CX - (R - 36)} y2={CY} />
          <circle className="bl-pivot" cx={CX} cy={CY} r={10} />
        </svg>
        <span className="bl-d-an bl-d-secret">Elle seule la voit</span>
        {TETES.map((t) => (
          <span key={t.f} className={`bl-d-an bl-d-bras bl-d-bras-${t.cl}`}>
            <span className={`bl-d-an bl-d-tete bl-d-tete-${t.cl}`} data-moi={t.moi ? "" : undefined}>
              <img src={portraitFigurine(t.f, 128)} alt="" />
              <b className="bl-d-an bl-d-pts" data-n={t.pts}>
                +{t.pts}
              </b>
            </span>
          </span>
        ))}
      </div>
      <div className="bl-d-bouts">
        <span>Froid</span>
        <span>Brûlant</span>
      </div>
      <span className="bl-d-an bl-d-mille">Dans le mille</span>
    </CadreDemo>
  );
}
