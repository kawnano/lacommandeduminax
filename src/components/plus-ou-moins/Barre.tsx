/* eslint-disable @next/next/no-img-element -- figurines calculées à l'avance, déjà à la bonne taille */
import { useEffect, useRef, useState } from "react";
import { type Poids } from "@/lib/plus-ou-moins";
import { imageGorille } from "./gorille";
import type { Vue } from "./meneur";

/**
 * Le Gorille et sa barre. Les disques s'ajoutent des deux côtés, la barre plie sous le poids, et tombe quand il lâche.
 * Tout est mesuré en part de la hauteur du Gorille : la même barre au téléphone et sur ordinateur.
 */

/** Couleur, hauteur et épaisseur d'un disque. */
const DISQUES: Record<Poids, readonly [string, number, number]> = {
  10: ["#f4f3ee", 0.2, 0.03],
  20: ["#3da35d", 0.25, 0.037],
  30: ["#f2b92c", 0.3, 0.043],
  40: ["#2f6fd0", 0.35, 0.05],
};
/** Où sont ses poings sur l'image : la hauteur, et le bord extérieur depuis le milieu. */
const POING = { y: 0.172, bord: 0.335 };
const POSES = ["tient", "force", "lache"] as const;

export function Barre({ pose, presse, disques, kilos }: Pick<Vue, "pose" | "presse" | "disques" | "kilos">) {
  const porteur = useRef<HTMLDivElement>(null);
  // Les autres poses ne se chargent qu'après la première : ensemble, elles la retardaient d'une seconde sur un téléphone lent.
  const [pretes, setPretes] = useState<readonly string[]>([]);
  const prete = (p: string) => setPretes((l) => (l.includes(p) ? l : [...l, p]));
  const montree = pretes.includes(pose) ? pose : "tient";
  const [taille, setTaille] = useState<{ h: number; l: number } | null>(null);
  useEffect(() => {
    const el = porteur.current;
    const scene = el?.parentElement;
    if (!el || !scene) return;
    const o = new ResizeObserver(() => setTaille({ h: el.clientHeight, l: scene.clientWidth }));
    o.observe(scene);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={porteur} className="pm-porteur" data-pose={pose} data-presse={presse || undefined}>
      {/* Il encaisse chaque disque ; pair ou impair, pour que le même mouvement reparte. */}
      <div className="pm-souffle" data-charge={disques.length > 0 && pose !== "lache" ? disques.length % 2 : undefined}>
        {POSES.filter((p) => p === "tient" || pretes.length > 0).map((p) => (
          <img
            key={p}
            // Arrivée avant que la page ne réponde, une image ne dit plus qu'elle est chargée.
            ref={(el) => {
              if (el?.complete && !pretes.includes(p)) prete(p);
            }}
            onLoad={() => prete(p)}
            data-vue={p === montree || undefined}
            {...imageGorille(p)}
            alt={p === montree ? "Le Gorille et sa barre" : ""}
            fetchPriority={p === "tient" ? "high" : "low"}
            width={714}
            height={840}
            draggable={false}
          />
        ))}
      </div>
      {taille && taille.h > 0 && <Tige {...taille} auSol={pose === "lache"} disques={disques} kilos={kilos} />}
    </div>
  );
}

function Tige({ h, l: largeur, auSol, disques, kilos }: { h: number; l: number; auSol: boolean; disques: Poids[]; kilos: number }) {
  // Jamais plus courte que l'écart entre les poings : sur un écran 4K, le Gorille dépasse les 960 px.
  const l = Math.min(largeur - 6, h * 2.5, Math.max(960, h * 1.3));
  const m = l / 2;
  const d0 = h * POING.bord;
  // Beaucoup de disques : ils se serrent pour tenir sur la barre.
  const place = m - d0 - 14;
  const serre = Math.min(1, place / Math.max(1, disques.reduce((s, k) => s + DISQUES[k][2] * h + 1.5, 0)));
  const rayon = (disques.length ? Math.max(...disques.map((k) => DISQUES[k][1])) : 0.06) * h;
  const y = auSol ? h * 0.955 - rayon / 2 : h * POING.y;
  const pli = auSol ? 0 : Math.min(h * 0.075, kilos * h * 0.00016);
  const courbe = (x: number) => pli * Math.pow(Math.max(0, (Math.abs(x) - d0) / (m - d0)), 1.6);
  const pente = (x: number) => ((Math.atan2(courbe(x + Math.sign(x)) - courbe(x), 1) * 180) / Math.PI) * Math.sign(x);
  const e = Math.max(4, h * 0.02);
  const points = Array.from({ length: 41 }, (_, i) => {
    const x = -m + (i * l) / 40;
    return `${x.toFixed(1)},${courbe(x).toFixed(1)}`;
  }).join(" ");
  const largeurs = disques.map((k) => DISQUES[k][2] * h * serre);
  const departs = largeurs.map((_, i) => d0 + e + largeurs.slice(0, i).reduce((s, w) => s + w + 1.5 * serre, 0));

  return (
    <svg className="pm-tige" data-sol={auSol || undefined} width={l} height={h * 0.4} viewBox={`${-m} ${-h * 0.2} ${l} ${h * 0.4}`} style={{ top: y, ["--chute" as string]: `${h * POING.y - y}px` }} aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        <polyline points={points} stroke="#56666a" strokeWidth={e} />
        <polyline points={points} stroke="#dfe8ea" strokeWidth={e * 0.45} transform={`translate(0 ${-e * 0.16})`} />
      </g>
      {([-1, 1] as const).map((cote) => (
        <g key={cote}>
          <rect x={cote > 0 ? d0 : -d0 - e * 0.9} y={-e * 1.3} width={e * 0.9} height={e * 2.6} rx="2" fill="#7b8b8f" />
          {disques.map((k, i) => {
            const [couleur, part] = DISQUES[k];
            const w = largeurs[i];
            const hh = part * h;
            const r = Math.min(w * 0.42, 6);
            const cx = cote * (departs[i] + w / 2);
            return (
              <g key={i} transform={`translate(${cx.toFixed(1)} ${courbe(cx).toFixed(1)}) rotate(${pente(cx).toFixed(2)})`}>
                {/* Seul le dernier posé glisse sur la barre : les autres sont déjà là. */}
                <g className="pm-disque" data-cote={cote}>
                  <rect x={-w / 2} y={-hh / 2} width={w} height={hh} rx={r} fill={couleur} />
                  <rect x={-w / 2} y={hh * 0.12} width={w} height={hh * 0.38} rx={r} fill="#0b2023" opacity=".2" />
                  <rect x={-w * 0.28} y={-hh * 0.44} width={Math.max(1, w * 0.2)} height={hh * 0.5} rx="1" fill="#fff" opacity=".45" />
                  <rect x={w / 2 - 1} y={-hh / 2 + r} width="1" height={Math.max(0, hh - 2 * r)} fill="#0b2023" opacity=".35" />
                </g>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
