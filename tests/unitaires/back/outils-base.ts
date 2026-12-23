/** Outils communs aux tests qui utilisent une vraie base PostgreSQL. */
export const avecBase = Boolean(process.env.DATABASE_URL);
if (!avecBase && process.env.CI) throw new Error("DATABASE_URL est obligatoire en vérification automatique.");

/** Combien de requêtes `travail` envoie à la base (hors transactions). À n'utiliser que base déjà ouverte. */
export async function compterRequetes(travail: () => Promise<unknown>): Promise<number> {
  const g = globalThis as { [cle: symbol]: { client: { unsafe: (...a: never[]) => unknown } } | undefined };
  const client = g[Symbol.for("minax.db")]!.client;
  const vrai = client.unsafe;
  let n = 0;
  client.unsafe = (...a) => {
    n += 1;
    return vrai.apply(client, a);
  };
  try {
    await travail();
  } finally {
    client.unsafe = vrai;
  }
  return n;
}
