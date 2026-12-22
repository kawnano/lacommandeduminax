"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres, petites images fixes servies par notre serveur */
import { useRef, type PointerEvent as EvenementPointeur } from "react";
import { ZONES } from "@/lib/balance";
import { teinte } from "@/components/jeux/marque";
import { portraitFigurine } from "@/lib/figurines";
import { ecarter, TIGE_MAX } from "./poste/cadran";

/**
 * Le cadran de la balance, à aiguille, en demi-cercle, de 0 (bout gauche) à 100 (bout droit).
 * Les têtes se posent autour ; la sienne se fait glisser du doigt (ou au clavier avec la glissière sous le cadran).
 * Le dessin est en SVG (viewBox 400 × 250) ; les têtes sont posées par-dessus en pourcentages, pour suivre sa taille.
 */
const L = 400;
const H = 250;
const CX = 200;
const CY = 228;
const R = 162;
const R_TETES = 188;

const point = (r: number, v: number) => {
  const a = Math.PI - (v / 100) * Math.PI;
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)] as const;
};
const f = (n: number) => Math.round(n * 10) / 10;

function part(a: number, b: number): string {
  const r = R - 8;
  const [x1, y1] = point(r, Math.max(0, a));
  const [x2, y2] = point(r, Math.min(100, b));
  return `M${CX} ${CY}L${f(x1)} ${f(y1)}A${r} ${r} 0 0 1 ${f(x2)} ${f(y2)}Z`;
}

const TRAITS = (() => {
  let d = "";
  for (let i = 0; i <= 20; i++) {
    const long = i % 5 === 0;
    const [x1, y1] = point(R - 9, i * 5);
    const [x2, y2] = point(R - (long ? 30 : 20), i * 5);
    d += `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
  }
  return d;
})();

export type TeteCadran = { id: string; figurine: string; nom: string; couleur: number; sigle: string; position: number; points?: number | null; moi?: boolean; pose?: boolean };

export function Cadran({
  cible,
  tetes,
  aiguille,
  onBouger,
  libelle,
}: {
  /** La cible, quand on la voit (zones colorées). */
  cible: number | null;
  tetes: TeteCadran[];
  /** Où pointe l'aiguille (sa position, ou la cible à la révélation). */
  aiguille: number | null;
  /** Fourni quand on peut faire glisser sa tête. */
  onBouger?: (v: number) => void;
  libelle: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const glisse = useRef(false);

  const valeurDepuis = (e: EvenementPointeur) => {
    const boite = ref.current?.getBoundingClientRect();
    if (!boite) return null;
    const x = ((e.clientX - boite.left) / boite.width) * L - CX;
    const y = CY - ((e.clientY - boite.top) / boite.height) * H;
    const angle = Math.atan2(Math.max(y, 0), x);
    return Math.min(100, Math.max(0, Math.round((1 - angle / Math.PI) * 1000) / 10));
  };
  const bouger = (e: EvenementPointeur) => {
    if (!onBouger) return;
    const v = valeurDepuis(e);
    if (v !== null) onBouger(v);
  };

  const [ax, ay] = aiguille === null ? [CX, CY] : point(R - 36, aiguille);
  const zones = cible === null ? null : [part(cible - ZONES[2], cible + ZONES[2]), part(cible - ZONES[3], cible + ZONES[3]), part(cible - ZONES[4], cible + ZONES[4])];
  const etiquettes =
    cible === null
      ? []
      : ([
          [cible - (ZONES[2] + ZONES[3]) / 2, "2"],
          [cible - (ZONES[3] + ZONES[4]) / 2, "3"],
          [cible, "4"],
          [cible + (ZONES[3] + ZONES[4]) / 2, "3"],
          [cible + (ZONES[2] + ZONES[3]) / 2, "2"],
        ] as const).filter(([v]) => v >= 1 && v <= 99);

  // Les têtes qui se couvriraient s'écartent ; un trait de leur couleur garde leur vraie place.
  const places = ecarter(tetes.map((t) => t.position));

  return (
    <div
      ref={ref}
      className="bl-cadran"
      data-glisse={onBouger ? "" : undefined}
      onPointerDown={(e) => {
        if (!onBouger) return;
        glisse.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        bouger(e);
      }}
      onPointerMove={(e) => glisse.current && bouger(e)}
      onPointerUp={() => (glisse.current = false)}
      onPointerCancel={() => (glisse.current = false)}
    >
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={libelle}>
        <path className="bl-pied" d={`M${CX - 40} ${CY + 2}L${CX + 40} ${CY + 2}L${CX + 56} ${H}L${CX - 56} ${H}Z`} />
        <path className="bl-face" d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}Z`} />
        {zones && (
          <g className="bl-zones">
            <path d={zones[0]} data-z="2" />
            <path d={zones[1]} data-z="3" />
            <path d={zones[2]} data-z="4" />
            {etiquettes.map(([v, n], i) => {
              const [x, y] = point(R * 0.7, v);
              return (
                <text key={i} x={f(x)} y={f(y + 6)} textAnchor="middle">
                  {n}
                </text>
              );
            })}
          </g>
        )}
        <path className="bl-traits" d={TRAITS} />
        {aiguille !== null && <line className="bl-aiguille" x1={CX} y1={CY} x2={f(ax)} y2={f(ay)} />}
        {tetes.map((t, i) => {
          if (Math.abs(places[i] - t.position) >= TIGE_MAX) return null;
          const [x1, y1] = point(R - 8, t.position);
          const [x2, y2] = point(R + 14, places[i]);
          return <line key={t.id} className="mq-trait" style={teinte(t.couleur)} x1={f(x1)} y1={f(y1)} x2={f(x2)} y2={f(y2)} />;
        })}
        <circle className="bl-pivot" cx={CX} cy={CY} r={10} />
      </svg>
      {tetes.map((t, i) => {
        const [x, y] = point(R_TETES, places[i]);
        return (
          <span
            key={t.id}
            className="bl-tete-cadran"
            data-moi={t.moi ? "" : undefined}
            data-pose={t.pose ? "" : undefined}
            data-mille={t.points === 4 ? "" : undefined}
            style={{ left: `${(x / L) * 100}%`, top: `${(y / H) * 100}%` }}
          >
            <img className="mq-portrait" src={portraitFigurine(t.figurine, 128)} alt={t.nom} draggable={false} style={teinte(t.couleur)} />
            <small>
              <i style={teinte(t.couleur)}>{t.sigle}</i>
              {t.points !== undefined && t.points !== null && <b data-n={t.points}>{t.points ? `+${t.points}` : "0"}</b>}
            </small>
          </span>
        );
      })}
    </div>
  );
}
