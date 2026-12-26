import "server-only";
import { adresseSite } from "@/components/partage/qr";
import { adresseTierlist, decoder } from "@/lib/tierlist";
import { ErreurAcces } from "../acces";
import type { CompteConnecte } from "../session";
import { imageTierlist } from "./image";
import { lire } from "./service";

/**
 * Envoyer sa tierlist dans le salon Discord du groupe (le PO, 22/12). Le salon est branché par un webhook, dont l'adresse est un
 * secret du serveur (DISCORD_TIERLIST, posé par le PO avec minax-secret) : jamais envoyée au navigateur, jamais écrite dans les journaux.
 * https://docs.discord.com/developers/resources/webhook
 */
const ADRESSE = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+$/;

function webhook(): string | null {
  const a = process.env.DISCORD_TIERLIST?.trim();
  return a && ADRESSE.test(a) ? a : null;
}

/** Le bouton ne se montre que si un salon est branché. */
export const salonBranche = () => webhook() !== null;

/** Un texte écrit par quelqu'un, sans mise en forme ni lien. */
const brut = (t: string) => t.replace(/[\\`*_~|<>#[\]()@:-]/g, "\\$&");

/** Envoie l'image de ce classement (`code` : voir `coder`), signée du compte, avec le lien qui s'ouvre dessus. */
export async function envoyerSurDiscord(id: string, code: string, moi: CompteConnecte): Promise<void> {
  const adresse = webhook();
  if (!adresse) throw new ErreurAcces("INTERDIT", "Aucun salon Discord n'est branché.");
  const t = await lire(id, true);
  const places = decoder(t.cartes, code, t.lignes.length);
  if (!Object.keys(places).length) throw new ErreurAcces("INVALIDE", "Classe d'abord au moins une carte.");
  const image = await (await imageTierlist(t, places, moi.nomAffiche)).arrayBuffer();

  const envoi = new FormData();
  envoi.set(
    "payload_json",
    JSON.stringify({
      username: "La Commande du Minax",
      content: `**${brut(moi.nomAffiche)}** a fait « ${brut(t.titre)} »\n[Voir sur le site](<${adresseSite()}${adresseTierlist(t.id, moi.id, code)}>)`,
      // Un titre ou un pseudo ne peut appeler personne.
      allowed_mentions: { parse: [] },
    }),
  );
  envoi.set("files[0]", new Blob([image], { type: "image/png" }), "tierlist.png");

  let statut = 0;
  try {
    const r = await fetch(`${adresse}?wait=true`, { method: "POST", body: envoi, redirect: "error", signal: AbortSignal.timeout(15_000) });
    statut = r.status;
    await r.body?.cancel();
    if (r.ok) return;
  } catch {
    // L'erreur peut contenir l'adresse : on ne la garde pas.
  }
  console.error(`Discord : envoi refusé (${statut || "injoignable"}).`);
  if (statut === 429) throw new ErreurAcces("TROP_DE_TENTATIVES", "Discord est débordé. Réessaie dans une minute.");
  throw new ErreurAcces("INVALIDE", statut === 401 || statut === 404 ? "Le salon Discord n'est plus branché." : "Discord ne répond pas. Réessaie dans un moment.");
}
