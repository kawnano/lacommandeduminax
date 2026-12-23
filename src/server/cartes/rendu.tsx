/* eslint-disable @next/next/no-img-element -- images du moteur d'image (next/og), pas de la page */
import "server-only";
import type { ReactNode } from "react";
import type { CarteDTO, CouleurCarte, HerosCarte, LigneCarte, MarqueCarte, OeuvreCarte, PaquetDTO, TicketDTO } from "@/lib/types";
import { nomDe, sousTitreDe } from "@/lib/cartes/commun";
import { reponsePng } from "@/server/dessin";
import { texteSur } from "@/server/palmares/texte";
import { images, policesCartes, TETES, type Images } from "./images";

/**
 * Les images des récaps en cartes (maquette validée le 18/12, `docs/design/recap/v3/`) : une carte en 1080 × 1350 (4:5),
 * et le ticket en 1080 de large, aussi long qu'il faut. Mêmes couleurs, mêmes polices et même mise en page que les cartes de l'écran.
 */
export const LARGEUR = 1080;
export const HAUTEUR = 1350;

type Teintes = { f: string; e: string; d: string; t: string };
const TEINTES: Record<CouleurCarte, Teintes> = {
  jaune: { f: "#f1d68c", e: "#1d1708", d: "#594817", t: "#8d7430" },
  creme: { f: "#fcf3d8", e: "#1d1708", d: "#594817", t: "#8d7430" },
  ocre: { f: "#e2c36c", e: "#1d1708", d: "#4a3a10", t: "#8d7430" },
  nuit: { f: "#1d1708", e: "#f1d68c", d: "#cdb877", t: "#8d7430" },
};

/** `part` de la couleur `a` posée sur `b` (le color-mix de la maquette). */
function melange(a: string, b: string, part: number): string {
  const v = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [v(a), v(b)];
  return `#${x.map((c, i) => Math.round(c * part + y[i] * (1 - part)).toString(16).padStart(2, "0")).join("")}`;
}

const TITRE = "Bungee";
const POLICE = "Geologica";

function romain(n: number): string {
  const s: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let r = "";
  for (const [v, l] of s) while (n >= v) [r, n] = [r + l, n - v];
  return r;
}

function teinte(titre: string): number {
  let h = 0;
  for (const c of titre) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h) % 360;
}

/** Le lockup de l'affiche : THE JUNGLES, le tampon du numéro (rien pour la 1re), la pastille de l'année. */
function Lockup({ annee, numero, encre, fond, taille }: { annee: number; numero: number; encre: string; fond: string; taille: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", position: "relative", fontFamily: TITRE, fontSize: taille, lineHeight: 0.92, color: encre, whiteSpace: "nowrap", marginRight: numero > 1 ? taille * 0.45 : 0 }}>
        THE JUNGLES
        {numero > 1 && (
          <div
            style={{
              position: "absolute",
              top: -taille * 0.3,
              right: -taille * 0.55,
              width: taille * 0.66,
              height: taille * 0.66,
              borderRadius: taille,
              background: encre,
              color: fond,
              border: `${Math.max(2, Math.round(taille * 0.04))}px solid ${fond}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: taille * 0.3,
              transform: "rotate(12deg)",
            }}
          >
            {romain(numero)}
          </div>
        )}
      </div>
      <div style={{ display: "flex", marginLeft: taille * 0.7, padding: `${taille * 0.09}px ${taille * 0.31}px ${taille * 0.03}px`, borderRadius: 99, background: encre, color: fond, fontFamily: TITRE, fontSize: taille * 0.62 * 0.92, transform: "rotate(-3deg)" }}>
        {String(annee)}
      </div>
    </div>
  );
}

function Verrou({ taille, couleur }: { taille: number; couleur: string }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke={couleur} strokeWidth={2.2} strokeLinecap="round">
      <rect x="5" y="11" width="14" height="10" rx="2" fill={couleur} />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function IconeTexte({ taille, couleur }: { taille: number; couleur: string }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke={couleur} strokeWidth={2.2} strokeLinecap="round">
      <path d="M5 7h14M5 12h14M5 17h9" />
    </svg>
  );
}

type Rendu = { im: Images; c: Teintes };

/** Une couverture : l'affiche si le catalogue en a une, sinon le titre en gros au milieu (le PO, 17/12). */
async function Couverture({ r, o, largeur, tampon = true, mini = false }: { r: Rendu; o: OeuvreCarte; largeur: number; tampon?: boolean; mini?: boolean }) {
  const hauteur = o.forme === "portrait" ? Math.round((largeur * 3) / 2) : largeur;
  const rayon = o.forme === "cercle" ? largeur : Math.round(largeur * 0.07);
  const src = await r.im.affiche(o.candidat, largeur, hauteur);
  const titre = texteSur(nomDe(o.candidat), 40);
  const gagne = tampon && o.marque?.or;
  const t = teinte(titre);
  const longueur = titre.length;
  const taille = mini ? largeur * 0.44 : Math.round(largeur * (longueur <= 8 ? 0.17 : longueur <= 22 ? 0.125 : 0.095));
  return (
    <div style={{ display: "flex", position: "relative", width: largeur, height: hauteur, flexShrink: 0 }}>
      {src ? (
        <img alt="" src={src} width={largeur} height={hauteur} style={{ borderRadius: rayon, objectFit: "cover" }} />
      ) : (
        <div
          style={{
            width: largeur,
            height: hauteur,
            borderRadius: rayon,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: mini ? 0 : Math.round(largeur * (o.forme === "cercle" ? 0.16 : 0.08)),
            color: "#fff",
            fontFamily: mini ? TITRE : POLICE,
            fontWeight: mini ? 400 : 600,
            fontSize: taille,
            lineHeight: 1.02,
            overflow: "hidden",
            backgroundImage: `linear-gradient(160deg, hsl(${t} 52% 44%), hsl(${(t + 34) % 360} 58% 20%))`,
          }}
        >
          {mini ? (titre[0] ?? "").toUpperCase() : titre}
        </div>
      )}
      {gagne && (
        <div
          style={{
            position: "absolute",
            top: largeur * 0.05,
            right: largeur * 0.05,
            width: largeur * 0.3,
            height: largeur * 0.3,
            borderRadius: largeur,
            background: "#f1d68c",
            color: "#1d1708",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: TITRE,
            fontSize: largeur * 0.095,
            transform: "rotate(-12deg)",
            boxShadow: "0 2px 6px rgba(0,0,0,0.35)",
          }}
        >
          1er
        </div>
      )}
    </div>
  );
}

function Badge({ r, m, taille }: { r: Rendu; m: MarqueCarte; taille: number }) {
  return (
    <div
      style={{
        display: "flex",
        fontSize: taille,
        fontWeight: 600,
        lineHeight: 1.3,
        padding: `${taille * 0.2}px ${taille * 0.72}px`,
        borderRadius: 99,
        border: `${Math.round(taille * 0.12)}px solid ${r.c.e}`,
        background: m.or ? r.c.e : "transparent",
        color: m.or ? r.c.f : r.c.e,
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      {texteSur(m.texte, 14)}
    </div>
  );
}

const Lib = ({ r, children, taille = 38 }: { r: Rendu; children: ReactNode; taille?: number }) => (
  <div style={{ display: "flex", alignItems: "center", fontSize: taille, color: r.c.d, lineHeight: 1.2 }}>{children}</div>
);

async function Heros({ r, h }: { r: Rendu; h: HerosCarte }) {
  if (h.type === "chiffre")
    return (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Lib r={r}>{texteSur(h.libelle, 40)}</Lib>
        <div style={{ display: "flex", alignItems: "baseline", fontFamily: TITRE, fontSize: 281, lineHeight: 0.8, marginTop: 22 }}>
          {texteSur(h.chiffre, 6)}
          <div style={{ display: "flex", fontSize: 97, marginLeft: 11 }}>{texteSur(h.sur, 6)}</div>
        </div>
        {h.sous && <div style={{ display: "flex", fontSize: 37, color: r.c.d, marginTop: 11 }}>{texteSur(h.sous, 50)}</div>}
      </div>
    );
  if (h.type === "tete") {
    const src = await r.im.portrait(h.membre, 288);
    return (
      <div style={{ display: "flex", alignItems: "center" }}>
        {src ? <img alt="" src={src} width={288} height={288} /> : <div style={{ display: "flex", width: 288, height: 288, borderRadius: 288, background: melange(r.c.e, r.c.f, 0.12) }} />}
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 43, flex: 1 }}>
          <Lib r={r}>{texteSur(h.libelle, 30)}</Lib>
          <div style={{ display: "flex", fontSize: 71, fontWeight: 600, lineHeight: 1.02, letterSpacing: -1.4, marginTop: 11 }}>{texteSur(h.titre, 24)}</div>
          {h.sous && <div style={{ display: "flex", fontSize: 37, color: r.c.d, marginTop: 11 }}>{texteSur(h.sous, 40)}</div>}
        </div>
      </div>
    );
  }
  if (h.type === "eventail") {
    const vus = h.oeuvres.slice(0, 5);
    const n = vus.length;
    const couvertures = await Promise.all(
      vus.map(async (o, k) => {
        const largeur = o.forme === "portrait" ? 189 : 227;
        const gauche = (n === 1 ? 40 : 4 + (k * Math.min(62, (n - 1) * 18)) / (n - 1)) + (n > 1 && n < 4 ? (62 - (n - 1) * 18) / 2 : 0);
        return (
          <div key={k} style={{ display: "flex", position: "absolute", bottom: 0, left: `${gauche}%`, transform: `rotate(${(k - (n - 1) / 2) * 6}deg)` }}>
            {await Couverture({ r, o, largeur, tampon: false })}
          </div>
        );
      }),
    );
    // Le moteur d'image empile dans l'ordre : on pose les bords d'abord, le milieu par-dessus.
    const ordre = couvertures.map((el, k) => ({ el, z: -Math.abs(k - (n - 1) / 2) })).sort((a, b) => a.z - b.z);
    const noms = vus.slice(0, 2).map((o) => nomDe(o.candidat)).join(", ");
    return (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", position: "relative", height: 302, marginTop: 11 }}>{ordre.map((x) => x.el)}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 22 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <Lib r={r}>{texteSur(h.libelle, 40)}</Lib>
            <div style={{ display: "flex", fontSize: 58, fontWeight: 600, lineHeight: 1.05, letterSpacing: -1.2, marginTop: 11, whiteSpace: "nowrap" }}>{texteSur(noms, 26)}</div>
          </div>
          <div style={{ display: "flex", fontFamily: TITRE, fontSize: 76, lineHeight: 1, marginLeft: 32 }}>{String(h.oeuvres.length)}</div>
        </div>
      </div>
    );
  }
  const o = h.oeuvre;
  const grand = o.forme !== "portrait";
  const sous = h.sous ?? sousTitreDe(o.candidat);
  return (
    <div style={{ display: "flex", alignItems: "flex-end" }}>
      {await Couverture({ r, o, largeur: grand ? 360 : 234 })}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", marginLeft: 50, flex: 1 }}>
        <Lib r={r}>{texteSur(h.libelle, 30)}</Lib>
        <div style={{ display: "flex", fontSize: 71, fontWeight: 600, lineHeight: 1.02, letterSpacing: -1.4, marginTop: 11 }}>{texteSur(nomDe(o.candidat), grand ? 30 : 40)}</div>
        {sous && <div style={{ display: "flex", fontSize: 37, color: r.c.d, marginTop: 11 }}>{texteSur(sous, 40)}</div>}
        {o.marque && !o.marque.or && (
          <div style={{ display: "flex", marginTop: 22 }}>
            <Badge r={r} m={o.marque} taille={32} />
          </div>
        )}
      </div>
    </div>
  );
}

async function Ligne({ r, l }: { r: Rendu; l: LigneCarte }) {
  const vignette = l.oeuvre ? (
    <div style={{ display: "flex", width: 104, height: 104, justifyContent: "center", alignItems: "center", flexShrink: 0 }}>
      {await Couverture({ r, o: l.oeuvre, largeur: l.oeuvre.forme === "portrait" ? 69 : 104, tampon: false, mini: true })}
    </div>
  ) : (
    <div style={{ display: "flex", width: 104, height: 104, borderRadius: 17, background: melange(r.c.e, r.c.f, 0.1), alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      {l.secret ? <Verrou taille={50} couleur={r.c.d} /> : <IconeTexte taille={50} couleur={r.c.d} />}
    </div>
  );
  const nom = l.texte ?? (l.oeuvre ? nomDe(l.oeuvre.candidat) : "");
  const marque = l.marque ?? l.oeuvre?.marque ?? null;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {vignette}
      <div style={{ display: "flex", flexDirection: "column", flex: 1, marginLeft: 32, marginRight: marque ? 24 : 0 }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 36, color: r.c.d, whiteSpace: "nowrap" }}>
          {texteSur(l.libelle, 34)}
          {l.secret && (
            <div style={{ display: "flex", marginLeft: 10 }}>
              <Verrou taille={32} couleur={r.c.d} />
            </div>
          )}
        </div>
        <div style={{ display: "flex", fontSize: 42, fontWeight: 600, lineHeight: 1.15, whiteSpace: "nowrap" }}>{texteSur(nom, marque ? 26 : 34)}</div>
      </div>
      {marque && <Badge r={r} m={marque} taille={32} />}
    </div>
  );
}

/** Un pseudo long s'écrit plus petit pour tenir à côté de La Commande du Minax (même règle que la carte à l'écran). */
function tailleNom(nom: string, base: number): number {
  const n = [...nom].length;
  return n <= 11 ? base : n <= 15 ? 33 : n <= 19 ? 28 : 25;
}

async function Pied({ r, p }: { r: Rendu; p: PaquetDTO }) {
  const nom = p.membre?.nomAffiche ?? "Tout le monde";
  let qui: ReactNode;
  if (p.membre) {
    const src = await r.im.portrait(p.membre, 80);
    qui = src ? <img alt="" src={src} width={80} height={80} style={{ borderRadius: 80, background: melange(r.c.e, r.c.f, 0.12) }} /> : <div style={{ display: "flex", width: 80, height: 80, borderRadius: 80, background: melange(r.c.e, r.c.f, 0.12) }} />;
  } else {
    const tetes = (await Promise.all(TETES.slice(0, 4).map((t) => r.im.tete(t, 56)))).filter((x): x is string => x !== null);
    qui = (
      <div style={{ display: "flex" }}>
        {tetes.map((t, i) => (
          <img key={i} alt="" src={t} width={56} height={56} style={{ marginLeft: i ? -16 : 0 }} />
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", alignItems: "center", marginTop: "auto", paddingTop: 28, borderTop: `3px solid ${melange(r.c.t, r.c.f, 0.5)}` }}>
      {qui}
      <div style={{ display: "flex", flex: 1, marginLeft: 22, marginRight: 22, fontSize: tailleNom(nom, p.membre ? 39 : 36), fontWeight: 600, color: r.c.e, whiteSpace: "nowrap" }}>{texteSur(nom, 22)}</div>
      <div style={{ display: "flex", flexShrink: 0, fontFamily: TITRE, fontSize: 29, lineHeight: 1, color: r.c.d, whiteSpace: "nowrap" }}>La Commande du Minax</div>
    </div>
  );
}

const Pastilles = ({ r, textes, taille }: { r: Rendu; textes: string[]; taille: number }) => (
  <div style={{ display: "flex", flexWrap: "wrap" }}>
    {textes.map((t, i) => (
      <div key={i} style={{ display: "flex", fontSize: taille, fontWeight: 600, padding: `${taille * 0.3}px ${taille * 0.77}px`, borderRadius: 99, background: melange(r.c.e, r.c.f, 0.11), marginRight: taille * 0.45, marginBottom: taille * 0.45 }}>
        {texteSur(t, 22)}
      </div>
    ))}
  </div>
);

async function CorpsGlobal({ r, carte }: { r: Rendu; carte: CarteDTO }) {
  const s = carte.resume!;
  const tuiles = await Promise.all(
    s.tuiles.slice(0, 6).map(async (t, i) => (
      <div key={i} style={{ display: "flex", flexDirection: "column", width: 278, marginRight: i % 3 === 2 ? 0 : 33, marginBottom: 22 }}>
        {await TuileCouverture({ r, o: t.oeuvre })}
        <div style={{ display: "flex", fontSize: 31, marginTop: 11, color: r.c.e }}>{texteSur(t.nom, 18)}</div>
      </div>
    )),
  );
  return [
      <div key="note" style={{ display: "flex", alignItems: "flex-end" }}>
        {s.note && (
          <div style={{ display: "flex", alignItems: "baseline", fontFamily: TITRE, fontSize: 162, lineHeight: 0.8, marginRight: 54 }}>
            {texteSur(s.note, 5)}
            <div style={{ display: "flex", fontSize: 65, marginLeft: 8 }}>{texteSur(s.sur, 5)}</div>
          </div>
        )}
        {s.mot && (
          <div style={{ display: "flex", flexDirection: "column", fontSize: 50, fontWeight: 600, lineHeight: 1.15, paddingBottom: 11, flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", fontWeight: 400, fontSize: 38, color: r.c.d }}>
              {texteSur(s.mot.libelle, 24)}
              {s.mot.secret && (
                <div style={{ display: "flex", marginLeft: 10 }}>
                  <Verrou taille={32} couleur={r.c.d} />
                </div>
              )}
            </div>
            {texteSur(s.mot.texte, 24)}
          </div>
        )}
      </div>,
      <div key="tuiles" style={{ display: "flex", flexWrap: "wrap" }}>{tuiles}</div>,
      <Pastilles key="chiffres" r={r} textes={s.chiffres} taille={32} />,
  ];
}

/** Une tuile de la carte de l'année : l'affiche en 3:2, ou le titre au milieu. */
async function TuileCouverture({ r, o }: { r: Rendu; o: OeuvreCarte }) {
  const src = await r.im.affiche(o.candidat, 278, 185);
  const titre = texteSur(nomDe(o.candidat), 30);
  const t = teinte(titre);
  return src ? (
    <img alt="" src={src} width={278} height={185} style={{ borderRadius: 17, objectFit: "cover" }} />
  ) : (
    <div style={{ display: "flex", width: 278, height: 185, borderRadius: 17, alignItems: "center", justifyContent: "center", textAlign: "center", padding: 18, color: "#fff", fontWeight: 600, fontSize: titre.length <= 10 ? 40 : 30, lineHeight: 1.02, backgroundImage: `linear-gradient(160deg, hsl(${t} 52% 44%), hsl(${(t + 34) % 360} 58% 20%))` }}>
      {titre}
    </div>
  );
}

async function vueCarte(p: PaquetDTO, carte: CarteDTO, im: Images) {
  const c = TEINTES[carte.couleur];
  const r: Rendu = { im, c };
  const blocs: ReactNode[] = [<div key="titre" style={{ display: "flex", fontFamily: TITRE, fontSize: 91, lineHeight: 0.95 }}>{texteSur(carte.titre, 24)}</div>];
  if (carte.resume) blocs.push(...(await CorpsGlobal({ r, carte })));
  else {
    if (carte.heros) blocs.push(await Heros({ r, h: carte.heros }));
    if (carte.mots)
      blocs.push(
        <div style={{ display: "flex", flexDirection: "column" }}>
          <Lib r={r}>{texteSur(carte.mots.libelle, 40)}</Lib>
          <div style={{ display: "flex", marginTop: 22 }}>
            <Pastilles r={r} textes={carte.mots.mots.slice(0, 8)} taille={48} />
          </div>
        </div>,
      );
    const lignes = await Promise.all(carte.lignes.slice(0, 3).map((l) => Ligne({ r, l })));
    if (lignes.length)
      blocs.push(
        <div style={{ display: "flex", flexDirection: "column" }}>
          {lignes.map((l, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", marginTop: i ? 19 : 0 }}>
              {l}
            </div>
          ))}
        </div>,
      );
  }
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: c.f, color: c.e, fontFamily: POLICE, padding: 28 }}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, border: `4px solid ${melange(c.t, c.f, 0.55)}`, borderRadius: 32, padding: "50px 58px 39px" }}>
        <div style={{ display: "flex", alignItems: "center", minHeight: 65 }}>
          <Lockup annee={p.annee} numero={p.numero} encre={c.e} fond={c.f} taille={45} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
          {blocs.map((b, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", marginTop: 32 }}>
              {b}
            </div>
          ))}
        </div>
        {await Pied({ r, p })}
      </div>
    </div>
  );
}

// --- Le ticket ---------------------------------------------------------------

const PAPIER = "#fffdf6";
const ENCRE = "#16191b";
const GRIS = "#525c61";
const TIRETS = "#9aa3a7";
const H_LIGNE = 54;

function LigneT({ k, v, sous, marque, secret, gros = false }: { k: string; v: string; sous?: string | null; marque?: MarqueCarte | null; secret?: boolean; gros?: boolean }) {
  // Pas de débordement caché (trop lent à dessiner sur une image longue) : chaque ligne tient dans sa largeur, en caractères.
  const lib = texteSur(k, 26);
  const place = (gros ? 30 : 46) - lib.length - (marque ? 8 : 0) - (secret ? 2 : 0);
  const valeur = texteSur(v, Math.max(12, place));
  const suite = sous ? texteSur(sous, 20) : "";
  return (
    <div style={{ display: "flex", alignItems: "flex-end", height: gros ? 76 : H_LIGNE, fontSize: gros ? 50 : 34, fontFamily: gros ? TITRE : POLICE, whiteSpace: "nowrap" }}>
      <div style={{ display: "flex", color: gros ? ENCRE : GRIS, flexShrink: 0 }}>{lib}</div>
      <div style={{ display: "flex", flex: 1, minWidth: 30, height: 12, borderBottom: "3px dashed #b5bcbf", margin: "0 18px 12px" }} />
      <div style={{ display: "flex", alignItems: "center", fontWeight: gros ? 400 : 600, flexShrink: 0 }}>
        {secret && (
          <div style={{ display: "flex", marginRight: 10 }}>
            <Verrou taille={30} couleur={ENCRE} />
          </div>
        )}
        {valeur}
        {suite && valeur.length + suite.length + 1 <= place && <div style={{ display: "flex", fontWeight: 400, color: GRIS, marginLeft: 12 }}>{suite}</div>}
        {marque && (
          <div style={{ display: "flex", marginLeft: 14, fontSize: 26, fontWeight: 600, padding: "2px 16px", borderRadius: 99, background: marque.or ? "#1d1708" : "transparent", color: marque.or ? "#f1d68c" : ENCRE, border: marque.or ? "none" : `3px solid #78858d` }}>
            {texteSur(marque.texte, 8)}
          </div>
        )}
      </div>
    </div>
  );
}

/** La hauteur du ticket, au pixel près : chaque bloc a sa hauteur fixe. */
export function hauteurTicket(t: TicketDTO): number {
  const tete = 66 + 44 + 30 + 3;
  const infos = 24 + t.infos.length * 48 + 24 + 3;
  const sections = t.sections.reduce((n, s) => n + 40 + 50 + 10 + s.lignes.length * H_LIGNE, 0);
  const totaux = 30 + 3 + 24 + t.totaux.length * H_LIGNE + 76;
  const pied = 50 + 70 + 16 + 2 * 44;
  // Jamais moins haut qu'une carte : un ticket presque vide garde sa forme de ticket.
  return Math.max(HAUTEUR, 80 + tete + infos + sections + totaux + pied + 80);
}

async function vueTicket(t: TicketDTO, im: Images) {
  const tetes = (await Promise.all(TETES.map((x) => im.tete(x, 70)))).filter((x): x is string => x !== null);
  const tirets = `3px dashed ${TIRETS}`;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: PAPIER, color: ENCRE, fontFamily: POLICE, padding: "80px 70px" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", height: 143, borderBottom: tirets }}>
        <div style={{ display: "flex", fontFamily: TITRE, fontSize: 60, height: 66, alignItems: "center" }}>La Commande du Minax</div>
        <div style={{ display: "flex", fontSize: 34, color: GRIS, height: 44, alignItems: "center" }}>{texteSur(t.titre, 40)}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "24px 0", height: 24 + t.infos.length * 48 + 24 + 3, borderBottom: tirets }}>
        {t.infos.map((x, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", height: 48, alignItems: "center", fontSize: 32, color: GRIS }}>
            {texteSur(x.libelle, 20)}
            <div style={{ display: "flex", color: ENCRE, fontWeight: 600 }}>{texteSur(x.valeur, 36)}</div>
          </div>
        ))}
      </div>
      {t.sections.map((s, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 40, height: 50, marginBottom: 10, fontFamily: TITRE, fontSize: 38 }}>
            {texteSur(s.nom, 30)}
            <div style={{ display: "flex", fontFamily: POLICE, fontWeight: 600, fontSize: 30, color: GRIS }}>{String(s.lignes.length)}</div>
          </div>
          {s.lignes.map((l, j) => (
            <LigneT key={j} k={l.libelle} v={l.valeur} sous={l.sous} marque={l.marque} secret={l.secret} />
          ))}
        </div>
      ))}
      <div style={{ display: "flex", flexDirection: "column", marginTop: 30, borderTop: tirets, paddingTop: 24 }}>
        {t.totaux.map((x, i) => (
          <LigneT key={i} k={x.libelle} v={x.valeur} />
        ))}
        <LigneT k={t.grand.libelle} v={t.grand.valeur} gros />
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "auto", paddingTop: 50, color: GRIS, fontSize: 32 }}>
        <div style={{ display: "flex", height: 70, marginBottom: 16 }}>
          {tetes.map((x, i) => (
            <img key={i} alt="" src={x} width={70} height={70} style={{ marginLeft: i ? 6 : 0 }} />
          ))}
        </div>
        <div style={{ display: "flex", height: 44, alignItems: "center" }}>Merci, à l&apos;année prochaine.</div>
        <div style={{ display: "flex", height: 44, alignItems: "center" }}>lacommandeduminax.com</div>
      </div>
    </div>
  );
}

// --- Les réponses ------------------------------------------------------------

export async function imageCarte(p: PaquetDTO, carte: CarteDTO, entetes: Record<string, string> = {}, im: Images = images()): Promise<Response> {
  const vue = await vueCarte(p, carte, im);
  return reponsePng(vue, { width: LARGEUR, height: HAUTEUR, fonts: await policesCartes(), headers: entetes });
}

export async function imageTicket(t: TicketDTO, entetes: Record<string, string> = {}, im: Images = images()): Promise<Response> {
  const vue = await vueTicket(t, im);
  return reponsePng(vue, { width: LARGEUR, height: hauteurTicket(t), fonts: await policesCartes(), headers: entetes });
}
