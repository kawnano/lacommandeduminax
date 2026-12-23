/* eslint-disable @next/next/no-img-element -- têtes des figurines, petites images fixes */
/**
 * La fiche d'un jeu (le PO, 21/12 : « simple et visuelle, pas verbeuse, pour que tout le monde comprenne, en plus de la vidéo ») :
 * le but en une image et une ligne, puis 3 ou 4 étapes, chacune une vignette dessinée et quelques mots, et à combien on joue.
 * Elle s'ouvre dans « Comment jouer » (le « ? » et le bouton de l'accueil du jeu). Les vignettes se composent avec les petits
 * dessins de ce fichier ; les fiches des jeux sont dans fiches.tsx. Les couleurs viennent du jeu (--fond, --surface, --texte, --action).
 */
import type { ReactNode } from "react";
import { portraitNet } from "@/lib/figurines";
import { DessinGeste, type Doigt } from "./aide";

export type Fiche = {
  /** À combien et comment on joue : « 2 à 12, à distance ». */
  joueurs: string;
  seul: boolean;
  but: { image: ReactNode; texte: string };
  /** 3 ou 4 étapes : quelques mots chacune, l'image dit le reste. */
  etapes: { image: ReactNode; texte: string }[];
};

/** Un « : » ou un « ? » ne commence jamais une ligne : l'espace qui le précède ne se coupe pas. */
const insecable = (texte: string) => texte.replace(/ (?=[:;!?])/g, "\u00a0");

/** La fiche : le but en grand, les étapes en vignettes numérotées, à combien on joue. */
export function FicheJeu({ fiche }: { fiche: Fiche }) {
  return (
    <div className="jf">
      <div className="jf-but">
        <span className="jf-vis jf-vis-grand" aria-hidden="true">
          {fiche.but.image}
        </span>
        <p>
          <small>Le but</small>
          <b>{insecable(fiche.but.texte)}</b>
        </p>
      </div>
      <ol className="jf-etapes" style={{ ["--n" as string]: fiche.etapes.length }}>
        {fiche.etapes.map((e, i) => (
          <li key={e.texte}>
            <span className="jf-vis" aria-hidden="true">
              {e.image}
              <i className="jf-num">{i + 1}</i>
            </span>
            <b>{insecable(e.texte)}</b>
          </li>
        ))}
      </ol>
      <p className="jf-joueurs">
        <Joueurs seul={fiche.seul} />
        {fiche.joueurs}
      </p>
    </div>
  );
}

function Joueurs({ seul }: { seul: boolean }) {
  return seul ? (
    <svg className="jf-ic" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21c1-4 4-6 7.5-6s6.5 2 7.5 6" />
    </svg>
  ) : (
    <svg className="jf-ic" viewBox="0 0 28 24" aria-hidden="true">
      <circle cx="9" cy="8" r="3.6" />
      <circle cx="19.5" cy="8.5" r="3.2" />
      <path d="M2 21c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6M17 15.6c3.6-.4 7.2 1.4 8.4 5.4" />
    </svg>
  );
}

/* ---------- Les petits dessins des vignettes ---------- */

/** Une tête de figurine. */
export function Tete({ f, taille = "m" }: { f: string; taille?: "s" | "m" | "l" }) {
  return <img className="jf-tete" data-taille={taille} {...portraitNet(f, 128)} alt="" width={128} height={128} loading="lazy" decoding="async" draggable={false} />;
}

/** Des éléments côte à côte (ou l'un sur l'autre avec `colonne`). */
export function Ligne({ children, colonne = false, serre = false }: { children: ReactNode; colonne?: boolean; serre?: boolean }) {
  return (
    <span className="jf-ligne" data-colonne={colonne || undefined} data-serre={serre || undefined}>
      {children}
    </span>
  );
}

/** Un mot ou un chiffre en lettres d'enseigne. */
export function Gros({ children, petit = false, action = false }: { children: ReactNode; petit?: boolean; action?: boolean }) {
  return (
    <b className="jf-gros" data-petit={petit || undefined} data-action={action || undefined}>
      {children}
    </b>
  );
}

/** Une bulle de paroles. */
export function Bulle({ children }: { children: ReactNode }) {
  return <span className="jf-bulle">{children}</span>;
}

/** Un tampon penché (« Nul », « Eu »). */
export function Tampon({ children }: { children: ReactNode }) {
  return <span className="jf-tampon">{children}</span>;
}

/** Une carte et ses deux bouts (La file, La balance). */
export function Carte({ titre, gauche, droite }: { titre?: string; gauche: string; droite: string }) {
  return (
    <span className="jf-carte">
      {titre && <b>{titre}</b>}
      <span>
        <i>{gauche}</i>
        <i>{droite}</i>
      </span>
    </span>
  );
}

/** Un ticket numéroté. */
export function Ticket({ n }: { n: string }) {
  return (
    <span className="jf-ticket">
      <small>N°</small>
      <b>{n}</b>
    </span>
  );
}

/** Le cadran de La balance : la zone de la cible, l'aiguille. */
export function Cadran({ zone = true, aiguille = 30 }: { zone?: boolean; aiguille?: number }) {
  const a = ((aiguille - 90) * Math.PI) / 180;
  return (
    <svg className="jf-cadran" viewBox="0 0 120 70">
      <path className="jf-cadran-face" d="M6 64a54 54 0 0 1 108 0z" />
      {zone && <path className="jf-cadran-zone" d="M60 64 L86 17 A54 54 0 0 1 103 32 Z" />}
      <path className="jf-cadran-aiguille" d={`M60 64 L${(60 + Math.cos(a) * 44).toFixed(1)} ${(64 + Math.sin(a) * 44).toFixed(1)}`} />
      <circle className="jf-cadran-pivot" cx="60" cy="64" r="5" />
    </svg>
  );
}

/** Quatre réponses, une juste. */
export function Choix({ bon = 1 }: { bon?: number }) {
  return (
    <span className="jf-choix">
      {["A", "B", "C", "D"].map((l, i) => (
        <i key={l} data-bon={i === bon || undefined}>
          {l}
        </i>
      ))}
    </span>
  );
}

/** Un chrono et ses secondes. */
export function Chrono({ s }: { s: number }) {
  return (
    <span className="jf-chrono">
      <svg viewBox="0 0 40 40">
        <circle cx="20" cy="22" r="15" />
        <path d="M20 22V13M16 4h8" />
      </svg>
      <b>{s}</b>
    </span>
  );
}

/** Une flèche qui monte, descend ou avance. */
export function Fleche({ sens }: { sens: "haut" | "bas" | "droite" }) {
  const d = { haut: "M20 32V8M11 17l9-9 9 9", bas: "M20 8v24M11 23l9 9 9-9", droite: "M6 20h28M25 11l9 9-9 9" }[sens];
  return (
    <svg className="jf-fleche" viewBox="0 0 40 40">
      <path d={d} />
    </svg>
  );
}

/** Le geste au doigt, comme dans les commandes. */
export function Geste({ doigt }: { doigt: Doigt }) {
  return <DessinGeste doigt={doigt} />;
}

/** Les étages d'une tour, de plus en plus hauts ; les `faits` premiers allumés. */
export function Etages({ n = 15, faits = 6 }: { n?: number; faits?: number }) {
  return (
    <span className="jf-etages">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} data-ok={i < faits || undefined} style={{ height: `${28 + (i * 72) / (n - 1)}%` }} />
      ))}
    </span>
  );
}

/** Une mini tierlist : des rangs et des têtes. */
export function Rangs({ lignes }: { lignes: [string, string[]][] }) {
  return (
    <span className="jf-rangs">
      {lignes.map(([r, fs]) => (
        <span key={r}>
          <b>{r}</b>
          {fs.map((f) => (
            <Tete key={f} f={f} taille="s" />
          ))}
        </span>
      ))}
    </span>
  );
}

/** Un ballon, avec la cage derrière s'il le faut. */
export function Ballon({ cage = false }: { cage?: boolean }) {
  return (
    <span className="jf-ballon" data-cage={cage || undefined}>
      <svg viewBox="0 0 64 64">
        <circle className="jf-ballon-cuir" cx="32" cy="32" r="28" />
        <path className="jf-ballon-pan" d="M32 21l10.5 7.6-4 12.4h-13l-4-12.4z" />
        <path className="jf-ballon-pan" d="M32 4.5V12M8 23l6 4.5M56 23l-6 4.5M17 54l4-7M47 54l-4-7" />
      </svg>
    </span>
  );
}

/** Quatre disques de fonte, du plus léger au plus lourd. */
export function Halteres() {
  return (
    <svg className="jf-picto" viewBox="0 0 40 40">
      {["#f4f3ee", "#3da35d", "#f2b92c", "#2f6fd0"].map((c, i) => (
        <rect key={c} x={4 + i * 8.5} y={14 - i * 3.5} width="7" height={12 + i * 7} rx="2" style={{ fill: c, stroke: "#10282a", strokeWidth: 1.2 }} />
      ))}
    </svg>
  );
}

/** Les quatre leçons des Neuf vies, dans les couleurs de la ville : les murs, le store, la brume, la sardine. */
export function Toits({ nom }: { nom: "murs" | "elan" | "brume" | "sardine" }) {
  const dessins: Record<typeof nom, ReactNode> = {
    murs: (
      <>
        <path d="M0 0h13v64H0zM51 0h13v64H51z" fill="#cf7f78" />
        <path className="jf-toits-trait" d="M19 50C36 46 44 40 45 33M45 27C40 18 30 13 20 13" strokeDasharray="1 8" />
        <path className="jf-toits-trait" d="m25 7-7 6 7 7" />
      </>
    ),
    elan: (
      <>
        <path d="M2 55h15v5H2zM22 46h15v5H22zM44 35h17v5H44z" fill="#fff1cf" />
        <path d="M9 52C12 38 24 34 29 43" fill="none" stroke="#8fd0ff" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 6" />
        <path d="M30 42C32 20 46 12 52 24" fill="none" stroke="#ffc65e" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 7" />
        <path d="m52 2 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffc65e" />
      </>
    ),
    brume: (
      <>
        <path d="M22 14l5 3a14 14 0 0 1 10 0l5-3c1 4 1 7 .6 9 .5 7-4.6 12-10.6 12S20.9 30 21.4 23c-.4-2-.4-5 .6-9Z" fill="#fff" />
        <circle cx="28" cy="24" r="1.8" fill="#151a48" />
        <circle cx="36" cy="24" r="1.8" fill="#151a48" />
        <path d="M0 40c8-6 14-6 21 0s15 5 22 0 14-5 21 0v24H0z" fill="#c3cbf6" />
      </>
    ),
    sardine: (
      <>
        <path d="M10 32c8 13 24 14 33 6l10 8V18l-10 8c-9-8-25-7-33 6Z" fill="#8fd0ff" />
        <circle cx="20" cy="29.5" r="2.6" fill="#151a48" />
        <path d="M29 24c3 5 3 11 0 16" fill="none" stroke="#5aa4dc" strokeWidth="2.5" strokeLinecap="round" />
      </>
    ),
  };
  return (
    <svg className="jf-toits" viewBox="0 0 64 64">
      {dessins[nom]}
    </svg>
  );
}

/** Un petit pictogramme au trait (contrat, photo, partage, jauge, ring qui rétrécit, masque). */
export function Picto({ nom }: { nom: "contrat" | "photo" | "partage" | "jauge" | "lettre" | "ring" | "masque" }) {
  const traits: Record<typeof nom, ReactNode> = {
    contrat: <path d="M12 6h14l6 6v22H12zM26 6v6h6M16 18h12M16 23h12M16 28h7" />,
    photo: <path d="M7 13h6l3-4h8l3 4h6v18H7zM20 27a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" />,
    partage: <path d="M20 25V7M13 13l7-7 7 7M10 19v13h20V19" />,
    jauge: <path d="M8 26a12 12 0 0 1 24 0M20 26l6-8M8 31h24" />,
    lettre: <path d="M6 11h28v19H6zM6 11l14 11 14-11" />,
    masque: <path d="M20 14c-4-3-11-2-17-4 0 9 4 16 11 16 4 0 4-5 6-5s2 5 6 5c7 0 11-7 11-16-6 2-13 1-17 4ZM10 17c3 0 5 2 5 3-3 1-6 0-7-2M30 17c-3 0-5 2-5 3 3 1 6 0 7-2" />,
    ring: <path d="M14 14h12v12H14zM4 4l6 6M10 5v5H5M36 4l-6 6M30 5v5h5M4 36l6-6M5 30h5v5M36 36l-6-6M35 30h-5v5" />,
  };
  return (
    <svg className="jf-picto" viewBox="0 0 40 40">
      {traits[nom]}
    </svg>
  );
}
