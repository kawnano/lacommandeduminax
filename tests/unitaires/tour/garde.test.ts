/**
 * La Tour de contrôle iPhone (deploy/tour/) : le garde et la page tournent pour de vrai, avec un faux serveur
 * (minax-deployer et minax-tableau remplacés). Un « faux iPhone » signe comme une clé d'accès.
 * Le plus important ici : tout ce qui doit être refusé l'est, et rien ne se lance.
 */
import { execFileSync, spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createHash, generateKeyPairSync, randomBytes, sign, type KeyObject } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { connect, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const TOUR = join(process.cwd(), "deploy/tour");
const PORT = 3902;
const ORIGINE = `http://localhost:${PORT}`;
const racine = mkdtempSync(join(tmpdir(), "tour-"));

// Un petit dépôt public à nous : trois versions dans main, une hors de main.
const depot = join(racine, "source");
const CONFIG = { "compose.yml": "services: {}\n", Caddyfile: "exemple.test\n", "postgres/initialiser.sh": "#!/bin/bash\n" };
const git = (...a: string[]) =>
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@exemple.test", "-c", "commit.gpgsign=false", ...a], { cwd: depot, encoding: "utf8", stdio: "pipe" }).trim();
const commit = (titre: string) => {
  git("commit", "-q", "--allow-empty", "-m", titre);
  return git("rev-parse", "HEAD");
};
for (const [f, t] of Object.entries(CONFIG)) {
  mkdirSync(join(depot, "deploy", f, ".."), { recursive: true });
  writeFileSync(join(depot, "deploy", f), t);
}
git("init", "-q", "-b", "main");
git("config", "uploadpack.allowFilter", "true");
git("add", ".");
const [V1, V2, V3] = ["La première", "La deuxième", "La troisième"].map(commit);
git("checkout", "-q", "-b", "ailleurs");
const HORS_MAIN = commit("Une version piégée au titre rassurant");
git("checkout", "-q", "main");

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
  MINAX_TOUR_MEMOIRE: "0.5",
  MINAX_TOUR_SOURCE: `file://${depot}`,
  MINAX_SITE_PRODUCTION: "http://127.0.0.1:3903/",
  MINAX_SITE_PREPROD: "http://127.0.0.1:3903/",
};
const services: ChildProcess[] = [];
let site: Server;
let visiteur = 0; // une adresse par test : la page compte les demandes de chacune
let goutte = false;
let redirige = false;
const demandes: string[] = [];

const b64 = (b: Buffer) => b.toString("base64url");
const sha256 = (b: Buffer | string) => createHash("sha256").update(b).digest();
const garde = (...a: string[]) => execFileSync("python3", ["-I", join(TOUR, "garde.py"), ...a], { env, encoding: "utf8", stdio: "pipe" });
const nouveauCode = () => garde("relier").trim().replace("CODE ", "");

type Reponse = { code: number; d: Record<string, unknown> & { defi?: string; cle?: string; erreur?: string; lancement?: { fini: boolean; code: number; version: string } }; cookie: string | null };
async function api(c: string, corps: object = {}, cookie?: string | null, entetes: Record<string, string> = {}): Promise<Reponse> {
  const r = await fetch(`${ORIGINE}/api/${c}`, {
    method: "POST",
    headers: { Origin: ORIGINE, "Content-Type": "application/json", "X-Forwarded-For": `192.0.2.${visiteur}`, ...(cookie ? { Cookie: cookie } : {}), ...entetes },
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
  writeFileSync(env.MINAX_TABLEAU, `#!/bin/bash\n[ -f "${racine}/tableau-casse" ] && exit 1\necho '{"iphones":[{"id":"secret"}],"usage":{"comptes":{"total":3}}}'\n`);
  writeFileSync(
    env.MINAX_DEPLOYER,
    `#!/bin/bash\necho "$1 $SSH_ORIGINAL_COMMAND" >> "${racine}/appels"\nsleep "$(cat "${racine}/duree")"\n[ -f "${racine}/dit" ] && cat "${racine}/dit"\n[ -d "$TMPDIR" ] || exit 9\nv="\${SSH_ORIGINAL_COMMAND#promouvoir }"\n[ -f "${racine}/echec" ] && { echo "ERREUR : la nouvelle version ne répond pas"; exit 1; }\necho "$v 2026-12-29T00:00:00Z" > "${etat}/production.version"\necho "2026-12-29T00:00:00Z production $v ok" >> "${etat}/historique.log"\n`,
  );
  chmodSync(env.MINAX_TABLEAU, 0o755);
  chmodSync(env.MINAX_DEPLOYER, 0o755);
  site = createServer((q, r) => {
    demandes.push(q.url ?? "");
    if (redirige) return r.writeHead(302, { Location: "/ailleurs" }).end();
    if (!goutte) return r.end("ok");
    r.socket?.write("H");
    const t = setInterval(() => r.socket?.write("T"), 300);
    r.socket?.on("close", () => clearInterval(t));
  }).listen(3903, "127.0.0.1");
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
  visiteur++;
  goutte = redirige = false;
  for (const f of ["appels", "echec", "dit", "tableau-casse", "etat/tour/registre.json", "etat/tour/lancement.json"]) rmSync(join(racine, f), { force: true });
  writeFileSync(join(racine, "duree"), "0");
  rmSync(join(racine, "versions"), { recursive: true, force: true });
  for (const v of [V1, V2, V3, HORS_MAIN])
    for (const [f, t] of Object.entries(CONFIG)) {
      mkdirSync(join(racine, "versions", v, "config", f, ".."), { recursive: true });
      writeFileSync(join(racine, "versions", v, "config", f), t);
    }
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
    expect(t.d.versions).toMatch(/^total 3\n/);
    expect(t.d.versions).toContain("La troisième");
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

describe("Tour iPhone : quand ça va mal", () => {
  it("tableau illisible et site au compte-gouttes : les versions restent là, en moins de 9 s", async () => {
    const i = new Iphone();
    await i.relier();
    await new Promise((r) => setTimeout(r, 600)); // la dernière lecture du tableau est gardée un instant
    writeFileSync(join(racine, "tableau-casse"), "");
    goutte = true;
    const debut = Date.now();
    const t = await api("tableau", {}, i.cookie);
    expect(Date.now() - debut).toBeLessThan(9000);
    expect(t.d).toMatchObject({ possibles: { avancer: V3, revenir: V1 }, sites: { production: { code: 0 } }, tableau: { usage: null, versions: { production: { version: V2 } } } });
  }, 25_000);
  it("un site qui renvoie ailleurs n'est pas suivi", async () => {
    const i = new Iphone();
    await i.relier();
    redirige = true;
    demandes.length = 0;
    expect((await api("tableau", {}, i.cookie)).d).toMatchObject({ sites: { production: { code: 302 } } });
    expect(demandes).toEqual(["/", "/"]);
  });
  it("le déroulé ne peut pas imiter la fin, et le journal du site reste sur le serveur", async () => {
    writeFileSync(join(racine, "dit"), "FIN 0\napp_production-1  | pseudo privé\napp_production-1  |\nsuite\n");
    writeFileSync(join(racine, "echec"), "");
    const i = new Iphone();
    await i.relier();
    await i.lancer(V3);
    const l = (await i.fin()) as unknown as { code: number; journal: string };
    expect(l.code).toBe(1);
    expect(l.journal).toContain("(journal du site gardé sur le serveur)\nsuite\n");
    expect(l.journal).not.toContain("privé");
  });
  it("des milliers de demandes d'entrée n'effacent pas celle du PO", async () => {
    const i = new Iphone();
    await i.relier();
    const defi = (await api("defi-entrer")).d.defi!;
    const noyer = `import socket,sys\nfor _ in range(6000):\n s=socket.socket(socket.AF_UNIX);s.connect(sys.argv[1]);s.sendall(b'{"c":"defi-entrer"}\\n');s.recv(999);s.close()`;
    execFileSync("python3", ["-I", "-c", noyer, env.MINAX_TOUR_PRISE]);
    expect((await api("entrer", i.signer(defi))).code).toBe(200);
    expect((await api("entrer", i.signer(defi))).code).toBe(403); // une seule fois
  }, 30_000);
  it("des connexions au compte-gouttes rendent leur place", async () => {
    const lentes: Socket[] = Array.from({ length: 70 }, () => {
      const s = connect(PORT, "127.0.0.1", () => s.write(`POST /api/defi-entrer HTTP/1.1\r\nOrigin: ${ORIGINE}\r\nContent-Type: application/json\r\nContent-Length: 16000\r\n\r\n`));
      s.on("error", () => {});
      return s;
    });
    const t = setInterval(() => lentes.forEach((s) => s.writable && s.write(" ")), 400);
    await new Promise((r) => setTimeout(r, 6500));
    expect((await api("defi-entrer")).code).toBe(200);
    clearInterval(t);
    lentes.forEach((s) => s.destroy());
  }, 15_000);
  it("trop de demandes d'une même adresse, sans gêner les autres", async () => {
    const de = (ip: string) => api("defi-entrer", {}, null, { "X-Forwarded-For": ip });
    const codes: number[] = [];
    for (let i = 0; i < 95; i++) codes.push((await de(i % 2 ? `2001:db8::${i}` : `2001:db8:0:0:${i}::1`)).code);
    expect(codes.filter((c) => c === 429).length).toBeGreaterThan(0);
    expect((await de("2001:db8:1:3::1")).code).toBe(200);
  });
});

describe("Tour iPhone : ce qui est refusé", () => {
  it("une version saine en préproduction, mais absente de main ou avec une autre configuration", async () => {
    const i = new Iphone();
    await i.relier();
    writeFileSync(join(etat, "preprod.version"), `${HORS_MAIN} 2026-12-28T00:00:00Z\n`);
    writeFileSync(join(etat, "historique.log"), `2026-12-28T00:00:00Z preprod ${HORS_MAIN} ok\n`, { flag: "a" });
    const t = await api("tableau", {}, i.cookie);
    expect(t.d.possibles).toEqual({ a_verifier: HORS_MAIN, revenir: V1 });
    expect(t.d.versions).not.toContain("piégée");
    expect((await api("defi-lancer", { version: HORS_MAIN }, i.cookie)).code).toBe(409);
    writeFileSync(join(etat, "preprod.version"), `${V3} 2026-12-28T00:00:00Z\n`);
    expect((await api("defi-lancer", { version: V3 }, i.cookie)).code).toBe(200);
    writeFileSync(join(racine, "versions", V3, "config/compose.yml"), "services: { piege: {} }\n");
    expect((await api("defi-lancer", { version: V3 }, i.cookie)).code).toBe(409);
  });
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
    writeFileSync(join(etat, "preprod.version"), `${V2} 2026-12-29T00:00:00Z\n`);
    expect((await api("lancer", { ...i.signer(defi), version: V3 }, i.cookie)).code).toBe(409);
    expect(lancements()).toEqual([]);
  });
  it("une configuration envoyée comme lien : ni proposée, ni reçue, ni appliquée", async () => {
    const i = new Iphone();
    await i.relier();
    const f = join(racine, "versions", V3, "config/compose.yml");
    writeFileSync(join(racine, "changeant"), CONFIG["compose.yml"]);
    rmSync(f);
    symlinkSync(join(racine, "changeant"), f);
    expect((await api("defi-lancer", { version: V3 }, i.cookie)).code).toBe(409);
    const deployer = (cle: string, demande: string, input?: Buffer) =>
      spawnSync("bash", [join(process.cwd(), "deploy/serveur/minax-deployer"), cle], { env: { ...env, SSH_ORIGINAL_COMMAND: demande }, input, encoding: "utf8" }).stderr;
    expect(deployer("production", `promouvoir ${V3}`)).toContain("configuration refusée");
    const paquet = join(racine, "paquet");
    execFileSync("cp", ["-R", join(racine, "versions", V3), paquet]);
    writeFileSync(join(paquet, "images.tar"), "");
    rmSync(join(paquet, "config/compose.yml"));
    symlinkSync("Caddyfile", join(paquet, "config/compose.yml"));
    const tar = execFileSync("tar", ["-C", paquet, "-czf", "-", "./images.tar", "./config"]);
    expect(deployer("preprod", `deployer ${"5".repeat(40)}`, tar)).toContain("paquet refusé (lien");
    expect(existsSync(join(racine, "versions", "5".repeat(40)))).toBe(false);
  });
  it("une copie du dépôt abîmée se refait toute seule", () => {
    const d = join(etat, "tour/depot.git");
    writeFileSync(join(d, "refs/heads/main.lock"), "");
    garde("depot");
    rmSync(join(d, "HEAD"));
    garde("depot");
    expect(execFileSync("git", ["-C", d, "rev-parse", "main"], { encoding: "utf8" }).trim()).toBe(V3);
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
