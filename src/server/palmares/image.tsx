import "server-only";
import type { CandidatDTO, PalmaresDTO } from "@/lib/types";
import { reponsePng } from "../dessin";
import { texteSur } from "./texte";

/**
 * Image du palmarès à télécharger : 1080 × 1920 (format vertical d'un téléphone), PNG, générée par notre serveur.
 * Couleurs des awards (le comptoir en jaune, `src/styles/awards.css`). Tailles et police sont regroupées ici.
 * Police : Geist, embarquée dans Next.js (aucun téléchargement).
 */
export const LARGEUR = 1080;
export const HAUTEUR = 1920;

const STYLE = {
  fond: "#f1d68c",
  surface: "#fcf3d8",
  texte: "#1d1708",
  discret: "#594817",
  accent: "#c8281c",
  bordure: "#8d7430",
};

export type Ligne = { categorie: string; gagnants: string; points: number | null };

function libelle(c: CandidatDTO): string {
  return c.genre === "membre" ? c.membre.nomAffiche : c.oeuvre.sousTitre ? `${c.oeuvre.titre} – ${c.oeuvre.sousTitre}` : c.oeuvre.titre;
}

/** Une ligne par catégorie : le ou les gagnants (ex æquo), avec leurs points quand on les connaît. */
export function lignesPalmares(p: PalmaresDTO): Ligne[] {
  return p.resultats.flatMap((r): Ligne[] => {
    if (r.question.type !== "categorie") return [];
    const premiers = (r.classement ?? []).filter((l) => l.rang === 1);
    if (premiers.length) {
      return [{ categorie: r.question.titre, gagnants: premiers.map((l) => libelle(l.candidat)).join(" / "), points: premiers[0].points }];
    }
    const archive = r.totaux?.[0];
    return archive ? [{ categorie: r.question.titre, gagnants: archive.libelle, points: null }] : [];
  });
}

export function imagePalmares(p: PalmaresDTO, entetes: Record<string, string> = {}): Promise<Response> {
  const lignes = lignesPalmares(p).slice(0, 18);
  const place = HAUTEUR - 360 - 120;
  const hauteurLigne = Math.min(118, Math.floor(place / Math.max(lignes.length, 1)));
  const grand = Math.round(hauteurLigne * 0.36);
  const petit = Math.round(hauteurLigne * 0.22);

  return reponsePng(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: STYLE.fond, color: STYLE.texte, padding: "96px 80px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", height: 264 }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 30, letterSpacing: 6, textTransform: "uppercase", color: STYLE.discret }}>
            <div style={{ width: 22, height: 22, borderRadius: 11, background: STYLE.accent, marginRight: 18 }} />
            Les gagnants
          </div>
          <div style={{ fontSize: 96, lineHeight: 1.05, marginTop: 12 }}>{texteSur(`${p.edition.nom} ${p.edition.annee}`, 28)}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, borderTop: `3px solid ${STYLE.texte}` }}>
          {lignes.length === 0 && <div style={{ fontSize: 40, color: STYLE.discret, marginTop: 48 }}>Pas encore de résultats.</div>}
          {lignes.map((l, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", height: hauteurLigne, borderBottom: `2px solid ${STYLE.bordure}` }}>
              <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, overflow: "hidden" }}>
                <div style={{ fontSize: petit, color: STYLE.discret }}>{texteSur(l.categorie, 52)}</div>
                <div style={{ fontSize: grand, marginTop: 4 }}>{texteSur(l.gagnants, 40)}</div>
              </div>
              {l.points !== null && (
                <div style={{ display: "flex", fontSize: petit, color: STYLE.discret, marginLeft: 24 }}>{`${l.points} pts`}</div>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: STYLE.discret, marginTop: 32 }}>
          <div>La Commande du Minax</div>
          <div>{p.edition.numero === 1 ? "1re édition" : `${p.edition.numero}e édition`}</div>
        </div>
      </div>
    ),
    { width: LARGEUR, height: HAUTEUR, headers: entetes },
  );
}
