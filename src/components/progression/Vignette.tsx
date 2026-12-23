/* eslint-disable @next/next/no-img-element -- têtes et illustrations, petites images fixes servies par notre serveur */
import type { DefiDTO } from "@/lib/progression";
import { Icone } from "@/components/ui/Icone";
import { teteFigurine } from "@/lib/tierlist";
import { imageSite } from "@/lib/images";

/** Le ballon de cuir (dessin de Codex, docs/design/navigation/maquette/). */
export function Ballon({ or = false }: { or?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="45" fill={or ? "#ffd75e" : "#e9ecee"} />
      <path fill={or ? "#d08a1c" : "#a1adbb"} opacity=".55" d="M88 26A45 45 0 1 1 20 84 52 52 0 0 0 88 26Z" />
      <path
        fill={or ? "#a9650a" : "#222932"}
        d="M48 30l18 12-6 20H38l-6-20zM22 15Q37 3 61 7L48 16 33 14zM6 43l9-11 5 17L8 61zM81 25l9 5 5 23-12-5-5-15zM19 82l4-11 16 8 4 15zM64 92l2-13 15-12 7 7z"
      />
      <path fill="none" stroke={or ? "#b87a1a" : "#525863"} strokeWidth="1.5" d="M48 30V16M32 42l-15 3M38 62L27 74M59 60l12 17M66 42l15-8M15 33l9-18M57 8l24 18M86 45l-5 23M39 86l28-1M9 58l14 16" />
    </svg>
  );
}

const Billets = () => (
  <svg viewBox="0 0 60 60" aria-hidden="true">
    <g transform="rotate(-9 30 30)">
      <rect x="9" y="13" width="44" height="25" rx="4" fill="#5b9a6d" />
      <rect x="5" y="20" width="46" height="26" rx="4" fill="#8fcb9b" stroke="#3f7a52" strokeWidth="2" />
      <circle cx="28" cy="33" r="7.500" fill="#d9f0dc" stroke="#3f7a52" strokeWidth="2" />
      <path d="M11 26v14M45 26v14" stroke="#3f7a52" strokeWidth="2" strokeLinecap="round" />
    </g>
  </svg>
);

export const Cadran = () => (
  <svg viewBox="0 0 60 60" aria-hidden="true">
    <path d="M5 43a25 25 0 0 1 50 0z" fill="#3b0c16" stroke="#d6ad57" strokeWidth="3" strokeLinejoin="round" />
    <path d="M13 36l3 1.500M20 26l2.500 2.500M30 22v4M40 26l-2.500 2.500M47 36l-3 1.500" stroke="#f0cf7d" strokeWidth="2" strokeLinecap="round" />
    <path d="M30 42l9-13" stroke="#fff3cf" strokeWidth="3" strokeLinecap="round" />
    <circle cx="30" cy="42" r="3.500" fill="#d6ad57" />
  </svg>
);

/** Le dessin d'un défi sur son carré de couleur : le jeu où il se fait. */
export function Vignette({ defi }: { defi: Pick<DefiDTO, "id" | "jeu"> }) {
  const dessin =
    defi.id === "billets" ? <Billets /> : defi.jeu === "lucarne" ? <Ballon /> : defi.jeu === "etage" ? <Cadran /> : defi.jeu ? <img src={teteFigurine(defi.jeu === "course" ? "coureur" : defi.jeu === "plus" ? "gorille" : defi.jeu === "neuf" ? "chat" : "gobelin")} alt="" width={96} height={96} /> : <img src={imageSite("/menu/manette.webp")} alt="" width={160} height={160} />;
  return (
    <span className="vignette-defi" data-teinte={defi.jeu ?? "tous"} aria-hidden="true">
      {dessin}
    </span>
  );
}

export function Fait() {
  return (
    <span className="defi-fait">
      <Icone nom="coche" />
      <span className="cache">Fait</span>
    </span>
  );
}

/** Une somme en Minax : la pièce, puis ce que l’on écrit à côté. */
export function Minax({ children }: { children: React.ReactNode }) {
  return (
    <span className="minax">
      <span className="piece" aria-hidden="true">
        M
      </span>
      {children}
    </span>
  );
}
