import "server-only";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import type { Id, Resultat } from "@/lib/types";
import { type Apparence, empreinte, schemaApparence } from "@/lib/atelier";
import { idPerso, type TaillePortrait } from "@/lib/figurines";
import { compte, figurinePerso } from "../../db/schema";
import { db } from "./db";
import { modeSimulation } from "./mode";
import { echec, ok } from "./resultat";
import * as simulation from "./simulation/moteur";

/**
 * Les figurines de l'atelier (docs/design/atelier/) : l'apparence choisie et son portrait.
 * Le portrait est dessiné par le navigateur (même moteur que l'atelier), puis vérifié ici : une image PNG carrée de 512 px,
 * aux coins transparents (une tête détourée, pas une photo), réduite en WebP 512, 256 et 128 sans aucune donnée cachée.
 */
const COTE = 512;
export const POIDS_MAX = 1.5 * 1024 * 1024;

type Portraits = Record<TaillePortrait, Uint8Array<ArrayBuffer>>;
type Enregistree = { apparence: Apparence; version: string; portraits: Portraits };

/** En simulation (sans base), tout reste en mémoire. */
const CLE = Symbol.for("minax.figurines-perso");
function enMemoire(): Map<Id, Enregistree> {
  const g = globalThis as typeof globalThis & { [CLE]?: Map<Id, Enregistree> };
  return (g[CLE] ??= new Map());
}

const enOctets = (b: Buffer) => new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) as Uint8Array<ArrayBuffer>;

/** Vérifie et réduit le portrait envoyé. `null` s'il n'a pas la forme attendue. */
export async function preparerPortrait(png: Uint8Array): Promise<Portraits | null> {
  if (png.byteLength === 0 || png.byteLength > POIDS_MAX) return null;
  try {
    const image = sharp(png, { failOn: "error", animated: false, limitInputPixels: COTE * COTE });
    const info = await image.metadata();
    if (info.format !== "png" || info.width !== COTE || info.height !== COTE || !info.hasAlpha) return null;
    // Les quatre coins (8 px) doivent être vides : un portrait détouré, jamais une photo.
    const { data } = await sharp(png).ensureAlpha().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
    for (const [x0, y0] of [[0, 0], [COTE - 8, 0], [0, COTE - 8], [COTE - 8, COTE - 8]])
      for (let y = y0; y < y0 + 8; y++) for (let x = x0; x < x0 + 8; x++) if (data[y * COTE + x] > 8) return null;
    const reduire = async (t: TaillePortrait) => enOctets(await sharp(png).resize(t, t).webp({ quality: t === 512 ? 84 : 80, alphaQuality: 90 }).toBuffer());
    return { 512: await reduire(512), 256: await reduire(256), 128: await reduire(128) };
  } catch {
    return null;
  }
}

/** Enregistre la figurine du compte et la lui fait porter. Renvoie son id (`perso.<compte>.<version>`). */
export async function enregistrerFigurinePerso(compteId: Id | null, apparenceBrute: unknown, png: Uint8Array): Promise<Resultat<string>> {
  const a = schemaApparence.safeParse(apparenceBrute);
  if (!a.success) return echec("INVALIDE", "Figurine inconnue.");
  const portraits = await preparerPortrait(png);
  if (!portraits) return echec("FICHIER_REFUSE", "Le portrait n'a pas pu être enregistré.");
  const version = empreinte(a.data);
  if (modeSimulation()) {
    return simulation.porterFigurinePerso((id) => {
      enMemoire().set(id, { apparence: a.data, version, portraits });
      return idPerso(id, version);
    });
  }
  if (!compteId) return echec("NON_CONNECTE", "Connecte-toi pour continuer.");
  const ligne = { apparence: a.data, version, portrait512: portraits[512], portrait256: portraits[256], portrait128: portraits[128], modifieLe: new Date() };
  const id = idPerso(compteId, version);
  await db().transaction(async (tx) => {
    await tx.insert(figurinePerso).values({ compteId, ...ligne }).onConflictDoUpdate({ target: figurinePerso.compteId, set: ligne });
    await tx.update(compte).set({ figurine: id, photoId: null }).where(eq(compte.id, compteId));
  });
  return ok(id);
}

/** L'apparence enregistrée par le compte (pour rouvrir l'atelier), et l'id de sa figurine. */
export async function figurinePersoDuCompte(compteId: Id): Promise<{ apparence: Apparence; id: string } | null> {
  if (modeSimulation()) {
    const e = enMemoire().get(compteId);
    return e ? { apparence: e.apparence, id: idPerso(compteId, e.version) } : null;
  }
  const [l] = await db().select({ apparence: figurinePerso.apparence, version: figurinePerso.version }).from(figurinePerso).where(eq(figurinePerso.compteId, compteId));
  if (!l) return null;
  const a = schemaApparence.safeParse(l.apparence);
  return a.success ? { apparence: a.data, id: idPerso(compteId, l.version) } : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Le portrait d'un compte, à une taille, et la version qu'il montre. */
export async function portraitPerso(compteId: Id, taille: TaillePortrait): Promise<{ octets: Uint8Array; version: string } | null> {
  if (modeSimulation()) {
    const e = enMemoire().get(compteId);
    return e ? { octets: e.portraits[taille], version: e.version } : null;
  }
  if (!UUID.test(compteId)) return null;
  const colonne = taille === 512 ? figurinePerso.portrait512 : taille === 256 ? figurinePerso.portrait256 : figurinePerso.portrait128;
  const [l] = await db().select({ octets: colonne, version: figurinePerso.version }).from(figurinePerso).where(eq(figurinePerso.compteId, compteId));
  return l ?? null;
}
