/**
 * La Tour de contrôle iPhone (deploy/tour/) : le garde et la page tournent pour de vrai, avec un faux serveur
 * (minax-deployer et minax-tableau remplacés). Un « faux iPhone » signe comme une clé d'accès.
 * Le plus important ici : tout ce qui doit être refusé l'est, et rien ne se lance.
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { createHash, generateKeyPairSync, randomBytes, sign, type KeyObject } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const TOUR = join(process.cwd(), "deploy/tour");
const PORT = 3902;
const ORIGINE = `http://localhost:${PORT}`;
const [V1, V2, V3] = ["1", "2", "3"].map((c) => c.repeat(40));
const racine = mkdtempSync(join(tmpdir(), "tour-"));
const etat = join(racine, "etat");
const env = {
  ...process.env,
  MINAX_RACINE: racine,
  MINAX_TOUR_PRISE: join(racine, "garde.sock"),
  MINAX_TOUR_RP: "localhost",
  MINAX_TOUR_ORIGINE: ORIGINE,
  MINAX_TOUR_PORT: String(PORT),
  MINAX_TABLEAU: join(racine, "tableau"),
  MINAX_TOUR_LANCEUR: join(TOUR, "minax-tour-lancer"),
  MINAX_DEPLOYER: join(racine, "deployer"),
  MINAX_TOUR_SITE: "http://127.0.0.1:3903/",
  MINAX_SITE_PRODUCTION: "http://127.0.0.1:3903/",
  MINAX_SITE_PREPROD: "http://127.0.0.1:3903/",
};
const services: ChildProcess[] = [];
let site: Server;

const b64 = (b: Buffer) => b.toString("base64url");
const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest();
const garde = (...a: string[]) => execFileSync("python3", ["-I", join(TOUR, "garde.py"), ...a], { env, encoding: "utf8", stdio: "pipe" });
const nouveauCode = () => garde("relier").trim().replace("CODE ", "");

type Reponse = { code: number; d: Record<string, unknown> & { defi?: string; cle?: string; erreur?: string; lancement?: { fini: boolean; code: number; version: string } }; cookie: string | null };
async function api(c: string, corps: object = {}, cookie?: string | null, entetes: Record<string, string> = {}): Promise<Reponse> {
  const r = await fetch(`${ORIGINE}/api/${c}`, {
    method: "POST",
    headers: { Origin: ORIGINE, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...entetes },
    body: JSON.stringify(corps),
  });
  const pose = r.headers.get("set-cookie");
  return { code: r.status, d: (await r.json()) as Reponse["d"], cookie: pose ? pose.split(";")[0] : null };
}

/** Un faux iPhone : une clé P-256, et des réponses au format des clés d'accès. */
class Iphone {
  id = randomBytes(20);
  privee: KeyObject;
  publique: Buffer;
  cookie: string | null = null;
  constructor() {
    const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
    this.privee = privateKey;
    this.publique = publicKey.export({ type: "spki", format: "der" });
  }
  client = (type: string, defi: string, origin = ORIGINE) => Buffer.from(JSON.stringify({ type, challenge: defi, origin, crossOrigin: false }));
  donnees = (drapeaux: number, rp = "localhost", suite = Buffer.alloc(0)) => Buffer.concat([sha256(rp), Buffer.from([drapeaux, 0, 0, 0, 0]), suite]);
  creer(defi: string, drapeaux = 0x45) {
    const suite = Buffer.concat([Buffer.alloc(16), Buffer.from([0, this.id.length]), this.id, Buffer.from([0xa0])]);
    return { cle: b64(this.id), client: b64(this.client("webauthn.create", defi)), donnees: b64(this.donnees(drapeaux, "localhost", suite)), publique: b64(this.publique) };
  }
  signer(defi: string, o: { origin?: string; rp?: string; drapeaux?: number; type?: string } = {}) {
    const client = this.client(o.type ?? "webauthn.get", defi, o.origin);
    const donnees = this.donnees(o.drapeaux ?? 0x05, o.rp);
    return { cle: b64(this.id), client: b64(client), donnees: b64(donnees), signature: b64(sign("sha256", Buffer.concat([donnees, sha256(client)]), this.privee)) };
  }
  async relier(code = nouveauCode()) {
    const { d } = await api("defi-relier", { code });
    const r = await api("relier", { ...this.creer(d.defi ?? "x"), code, appareil: "iPhone" });
    this.cookie = r.cookie;
    return r;
  }
  async lancer(version: string, o: Parameters<Iphone["signer"]>[1] = {}) {
    const { d } = await api("defi-lancer", { version }, this.cookie);
    return api("lancer", { ...this.signer(d.defi ?? "x", o), version }, this.cookie);
  }
  async fin() {
    for (let i = 0; i < 100; i++) {
      const l = (await api("suivi", {}, this.cookie)).d.lancement;
      if (l?.fini) return l;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error("la mise en ligne ne finit pas");
  }
}
const lancements = () => (existsSync(join(racine, "appels")) ? readFileSync(join(racine, "appels"), "utf8").trim().split("\n") : []);

beforeAll(async () => {
  mkdirSync(etat);
  writeFileSync(join(racine, ".env"), "DOMAINE=exemple.test\n");
  writeFileSync(env.MINAX_TABLEAU, `#!/bin/bash\necho '{"iphones":[{"id":"secret"}],"versions":{"production":null}}'\n`);
  writeFileSync(
    env.MINAX_DEPLOYER,
    `#!/bin/bash\necho "$1 $SSH_ORIGINAL_COMMAND" >> "${racine}/appels"\nsleep "$(cat "${racine}/duree")"\nv="\${SSH_ORIGINAL_COMMAND#promouvoir }"\n[ -f "${racine}/echec" ] && { echo "ERREUR : la nouvelle version ne répond pas"; exit 1; }\necho "$v 2026-12-29T00:00:00Z" > "${etat}/production.version"\necho "2026-12-29T00:00:00Z production $v ok" >> "${etat}/historique.log"\n`,
  );
  chmodSync(env.MINAX_TABLEAU, 0o755);
  chmodSync(env.MINAX_DEPLOYER, 0o755);
  site = createServer((_, r) => r.end("ok")).listen(3903, "127.0.0.1");
  for (const [f, ...a] of [["garde.py", "servir"], ["page.py"]]) services.push(spawn("python3", ["-I", join(TOUR, f), ...a], { env, stdio: "inherit" }));
  for (let i = 0; i < 100; i++) {
    try {
      if ((await api("defi-entrer")).code === 200) return;
    } catch {
      /* pas encore prêt */
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("la Tour ne démarre pas");
});
afterAll(() => {
  services.forEach((s) => s.kill());
  site.close();
  rmSync(racine, { recursive: true, force: true });
});
beforeEach(() => {
  for (const f of ["appels", "echec", "etat/tour/registre.json", "etat/tour/lancement.json"]) rmSync(join(racine, f), { force: true });
  writeFileSync(join(racine, "duree"), "0");
  for (const v of [V1, V2, V3]) mkdirSync(join(racine, "versions", v), { recursive: true });
  writeFileSync(join(etat, "preprod.version"), `${V3} 2026-12-28T00:00:00Z\n`);
  writeFileSync(join(etat, "production.version"), `${V2} 2026-12-28T00:00:00Z\n`);
  writeFileSync(join(etat, "historique.log"), [`preprod ${V1}`, `production ${V1}`, `preprod ${V2}`, `production ${V2}`, `preprod ${V3}`].map((x) => `2026-12-28T00:00:00Z ${x} ok\n`).join(""));
});

describe("Tour iPhone : ce qui marche", () => {
  it("relie, montre, lance la version de préproduction, puis revient à celle d'avant", async () => {
    const i = new Iphone();
    expect((await i.relier()).code).toBe(200);
    const t = await api("tableau", {}, i.cookie);
    expect(t.d.possibles).toEqual({ avancer: V3, revenir: V1 });
    expect(JSON.stringify(t.d)).not.toContain("secret");
    expect((await i.lancer(V3)).code).toBe(200);
    expect(await i.fin()).toMatchObject({ code: 0, version: V3 });
    expect((await i.lancer(V2)).code).toBe(200);
    expect(await i.fin()).toMatchObject({ code: 0, version: V2 });
    expect(lancements()).toEqual([`production promouvoir ${V3}`, `production promouvoir ${V2}`]);
  });
  it("rouvre une session avec Face ID", async () => {
    const i = new Iphone();
    await i.relier();
    const { d } = await api("defi-entrer");
    const r = await api("entrer", i.signer(d.defi!));
    expect(r.code).toBe(200);
    expect((await api("tableau", {}, r.cookie)).code).toBe(200);
  });
  it("dit quand la mise en ligne échoue", async () => {
    writeFileSync(join(racine, "echec"), "");
    const i = new Iphone();
    await i.relier();
    await i.lancer(V3);
    expect((await i.fin()).code).toBe(1);
  });
});

describe("Tour iPhone : ce qui est refusé", () => {
  it("rien sans session", async () => {
    for (const c of ["tableau", "suivi", "defi-lancer", "lancer", "retirer"]) expect((await api(c, { version: V3 })).code).toBe(401);
    expect((await api("tableau", {}, "__Host-tour=" + "a".repeat(43))).code).toBe(401);
  });
  it("un code faux, périmé ou déjà utilisé", async () => {
    expect((await new Iphone().relier("a".repeat(32))).code).toBe(403);
    const code = nouveauCode();
    expect((await new Iphone().relier(code)).code).toBe(200);
    expect((await new Iphone().relier(code)).code).toBe(403);
    const tard = nouveauCode();
    const f = join(etat, "tour/registre.json");
    const r = JSON.parse(readFileSync(f, "utf8"));
    r.code.expire = 1;
    writeFileSync(f, JSON.stringify(r));
    expect((await new Iphone().relier(tard)).code).toBe(403);
  });
  it("relier sans Face ID", async () => {
    const i = new Iphone();
    const code = nouveauCode();
    const { d } = await api("defi-relier", { code });
    expect((await api("relier", { ...i.creer(d.defi!, 0x41), code })).code).toBe(403);
  });
  it("une signature d'un autre iPhone, d'un autre site, sans Face ID ou du mauvais genre", async () => {
    const i = new Iphone();
    await i.relier();
    const voleur = new Iphone();
    voleur.id = i.id;
    voleur.cookie = i.cookie;
    expect((await voleur.lancer(V3)).code).toBe(403);
    expect((await i.lancer(V3, { origin: "https://exemple.test" })).code).toBe(403);
    expect((await i.lancer(V3, { rp: "exemple.test" })).code).toBe(403);
    expect((await i.lancer(V3, { drapeaux: 0x01 })).code).toBe(403);
    expect((await i.lancer(V3, { type: "webauthn.create" })).code).toBe(403);
    expect(lancements()).toEqual([]);
  });
  it("un défi rejoué, celui de l'entrée, ou celui d'une autre version", async () => {
    const i = new Iphone();
    await i.relier();
    const entree = (await api("defi-entrer")).d.defi!;
    expect((await api("lancer", { ...i.signer(entree), version: V3 }, i.cookie)).code).toBe(403);
    const autre = (await api("defi-lancer", { version: V1 }, i.cookie)).d.defi!;
    expect((await api("lancer", { ...i.signer(autre), version: V3 }, i.cookie)).code).toBe(403);
    expect(lancements()).toEqual([]);
    const defi = (await api("defi-lancer", { version: V3 }, i.cookie)).d.defi!;
    const signe = { ...i.signer(defi), version: V3 };
    expect((await api("lancer", signe, i.cookie)).code).toBe(200);
    await i.fin();
    expect((await api("lancer", signe, i.cookie)).code).toBe(403);
    expect(lancements()).toHaveLength(1);
  });
  it("une version inconnue, jamais passée en préproduction, ou effacée du serveur", async () => {
    const i = new Iphone();
    await i.relier();
    for (const v of ["4".repeat(40), V2, "x; rm", ""]) expect((await api("defi-lancer", { version: v }, i.cookie)).code).toBe(409);
    writeFileSync(join(etat, "historique.log"), `2026-12-28T00:00:00Z preprod ${V3} echec-sante\n`);
    expect((await api("defi-lancer", { version: V3 }, i.cookie)).code).toBe(409);
  });
  it("une version signée, mais qui n'est plus lançable au moment de partir", async () => {
    const i = new Iphone();
    await i.relier();
    const defi = (await api("defi-lancer", { version: V3 }, i.cookie)).d.defi!;
    writeFileSync(join(etat, "preprod.version"), `${V1} 2026-12-29T00:00:00Z\n`);
    expect((await api("lancer", { ...i.signer(defi), version: V3 }, i.cookie)).code).toBe(409);
    expect(lancements()).toEqual([]);
  });
  it("deux lancements en même temps", async () => {
    writeFileSync(join(racine, "duree"), "1");
    const i = new Iphone();
    await i.relier();
    expect((await i.lancer(V3)).code).toBe(200);
    expect((await i.lancer(V3)).code).toBe(409);
    await i.fin();
    expect(lancements()).toHaveLength(1);
  });
  it("un iPhone retiré : ni session, ni entrée, ni lancement", async () => {
    const i = new Iphone();
    await i.relier();
    const defi = (await api("defi-lancer", { version: V3 }, i.cookie)).d.defi!;
    garde("retirer", b64(i.id));
    expect((await api("lancer", { ...i.signer(defi), version: V3 }, i.cookie)).code).toBe(401);
    expect((await api("entrer", i.signer((await api("defi-entrer")).d.defi!))).code).toBe(403);
    expect(lancements()).toEqual([]);
  });
  it("une demande venue d'un autre site, trop grosse ou inconnue", async () => {
    expect((await api("defi-entrer", {}, null, { Origin: "https://exemple.test" })).code).toBe(403);
    expect((await api("defi-entrer", {}, null, { "Content-Type": "text/plain" })).code).toBe(403);
    expect((await api("defi-entrer", { x: "a".repeat(20000) })).code).toBe(400);
    expect((await api("servir")).code).toBe(400);
    expect((await fetch(`${ORIGINE}/../garde.py`)).status).toBe(404);
    expect((await fetch(`${ORIGINE}/page.py`)).status).toBe(404);
  });
});
