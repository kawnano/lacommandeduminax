// Le bouton inutile · maquette. Un appui, une surprise au hasard, jamais deux fois la même avant de les avoir toutes vues.
// Règles : la page revient toujours exactement comme avant, rien ne s'ouvre, rien n'est perdu, un nouvel appui (ou Échap) coupe la surprise.
{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const racine = document.documentElement, dessus = $("#dessus"), voile = $("#voile"), bouton = $("#bouton");
const calme = matchMedia("(prefers-reduced-motion: reduce)");
const hasard = (a, b) => a + Math.random() * (b - a), borne = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const doux = (t) => t * t * (3 - 2 * t), sort = (t) => 1 - (1 - t) ** 3, entre = (t) => t * t * t, lin = (t) => t;
const elastique = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const L = () => innerWidth, H = () => innerHeight, ordi = () => innerWidth >= 1100;
const son = Moteurs.jouerEffet, voix = Moteurs.voiesAudio;
const el = (classe, html = "", balise = "div") => { const e = document.createElement(balise); e.className = classe; e.innerHTML = html; return e; };

// --- La page : les liens ne mènent nulle part, la figurine de l'affiche et le carrousel vivent comme sur le site ---
document.addEventListener("click", (e) => { if (e.target.closest("a")) e.preventDefault(); });
const place = $(".bi-place");
function ranger() { racine.dataset.scene = ordi() || H() < 790 ? "cache" : ""; const h = $(".haut"), dans = place.parentElement === h; if (ordi() && !dans) h.insertBefore(place, $(".carte-compte")); if (!ordi() && dans) document.body.append(place); }
ranger(); addEventListener("resize", ranger);
$(".bouton-menu").onclick = () => { racine.dataset.menu = racine.dataset.menu === "replie" ? "" : "replie"; };
$$(".ticket-telephone [aria-expanded]").forEach((b) => (b.onclick = () => { const o = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", o); $(".ticket-reste").inert = !o; }));

const cartes = $$(".carrousel-jeux>li"); let rang = 1, occupe = null;
function tourner() {
  const n = cartes.length;
  cartes.forEach((li, i) => {
    let d = (((i - rang) % n) + n) % n; if (d > n / 2) d -= n;
    const a = Math.abs(d), p = Math.min(a, 1), c = borne(d, -1, 1);
    li.style.transform = `translateX(calc(${c * 100}% * var(--pas, .72))) rotateY(${-c * 16}deg) scale(${1 - .2 * p - .12 * borne(a - 1, 0, 1)})`;
    li.style.filter = a ? `blur(${3 * p + Math.max(0, a - 1) * 2}px) brightness(.82)` : ""; li.style.opacity = a < 2 ? 1 : 0; li.style.zIndex = 10 - 3 * a; li.style.visibility = a < 2 ? "" : "hidden";
    li.toggleAttribute("data-centre", !a); if (!a) li.dataset.centre = "true";
  });
}
tourner(); setInterval(() => { if (!occupe && !calme.matches && !document.hidden) { rang++; tourner(); } }, 3200);

const lus = new Map();
async function lireModele(adresse) {
  if (!lus.has(adresse)) lus.set(adresse, fetch(`modeles/${adresse}.json`).then((r) => r.json()));
  const t = atob(await lus.get(adresse)), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i);
  return Object.assign(new Response(o), {});
}
window.lireModele = lireModele;
(async () => {
  const c = $(".perso canvas"), s = Moteurs.creerScene(c, { hauteur: .02, zoom: 4.85 }); if (!s) return;
  const qui = [["chat", "Habiboo"], ["gobelin", "Est-ce que t'as une tour ?"]], m = []; let i = 0;
  for (const [id] of qui) m.push(await s.charger(id));
  $(".perso-bouton").onclick = () => { i = 1 - i; $(".phrase span").textContent = qui[i][1]; };
  let avant = 0;
  (function image(t) { requestAnimationFrame(image); if (t - avant < 30 || document.hidden) return; avant = t; const b = c.getBoundingClientRect(); if (b.width < 40) return; const l = Math.round(c.offsetWidth * Math.min(devicePixelRatio, 2)); s.effacer(l, Math.round(l * 4 / 3)); s.dessiner(m[i], -(.3 + (calme.matches ? 0 : .09 * Math.sin(t / 1430))), 1); })(0);
})();

// --- Le moteur des surprises : une horloge, des figurines 3D posées sur la page, un peu de poussière -------------------
class Fini extends Error {}
const toile = $("#scene"), rendu = Moteurs.creerRendu3D(toile), modeles = new Map(), poudre = $("#poudre"), pc = poudre.getContext("2d");
const modele = (id) => { if (!modeles.has(id)) modeles.set(id, rendu.charger(id)); return modeles.get(id); };
let acteurs = [], grains = [], taches = new Set(), tourne = false, dernier = 0, horloge = 0;

function image(t) {
  if (!tourne) return;
  requestAnimationFrame(image);
  const dt = Math.min(.05, (t - dernier) / 1000 || 0); dernier = t; avancer(dt); dessiner();
}
function avancer(dt) {
  horloge += dt;
  for (const f of [...taches]) f(dt);
  for (const a of acteurs) a.vivre(dt);
  grains = grains.filter((g) => (g.t += dt) < g.vie);
  for (const g of grains) { g.vy += g.g * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.a += g.va * dt; }
}
function dessiner() {
  const l = L(), h = H(), r = Math.min(devicePixelRatio || 1, 2);
  if (rendu) {
    rendu.effacer(Math.round(l * r), Math.round(h * r), { x: l / 2, y: h / 2, hx: l / 2, hy: h / 2 });
    for (const a of acteurs) { if (a.modele && a.vu) rendu.dessiner({ modele: a.modele, proportions: Moteurs.PROPORTIONS[a.id], x: a.x, y: h - a.y, angle: a.angle, jA: a.jA, jB: a.jB, ecrase: a.ecrase + a.souffle, penche: a.penche, regard: a.regard, taille: a.taille, flash: 0, teinte: a.teinte }); }
  }
  if (poudre.width !== Math.round(l * r) || poudre.height !== Math.round(h * r)) { poudre.width = Math.round(l * r); poudre.height = Math.round(h * r); }
  pc.setTransform(r, 0, 0, r, 0, 0); pc.clearRect(0, 0, l, h);
  for (const g of grains) {
    pc.save(); pc.translate(g.x, g.y); pc.rotate(g.a); pc.globalAlpha = Math.min(1, (g.vie - g.t) * 3); pc.fillStyle = g.c;
    if (g.sorte === "papier") { pc.scale(1, Math.cos(g.t * 9 + g.a)); pc.fillRect(-g.r, -g.r * .6, g.r * 2, g.r * 1.2); }
    else if (g.sorte === "piece") { pc.scale(Math.max(.12, Math.abs(Math.cos(g.t * 5 + g.a))), 1); pc.beginPath(); pc.arc(0, 0, g.r, 0, 7); pc.fillStyle = "#c78414"; pc.fill(); pc.beginPath(); pc.arc(0, -g.r * .08, g.r * .84, 0, 7); pc.fillStyle = "#ffd35c"; pc.fill(); pc.fillStyle = "#8a5608"; pc.font = `${g.r * 1.05}px Bungee`; pc.textAlign = "center"; pc.textBaseline = "middle"; pc.fillText("M", 0, g.r * .04); }
    else { pc.beginPath(); pc.arc(0, 0, g.r * (1 + g.t * .7), 0, 7); pc.fill(); }
    pc.restore();
  }
}
const grain = (o) => grains.push({ vx: 0, vy: 0, g: 0, a: hasard(0, 6), va: 0, r: 6, vie: 1, t: 0, c: "#fff", ...o });
const poussiere = (x, y, n = 16, f = 230) => { for (let i = 0; i < n; i++) grain({ x: x + hasard(-30, 30), y, vx: hasard(-f, f), vy: hasard(-f * .6, -20), g: 260, r: hasard(5, 14), vie: hasard(.4, .9), c: racine.dataset.theme === "sombre" ? "rgb(190 200 206/.5)" : "rgb(255 255 255/.9)" }); };
const COULEURS = ["#c62a1b", "#f3b72e", "#8f3ff0", "#2f7dd8", "#33a56b", "#fff"];
const papiers = (x, y, n = 36, f = 420) => { for (let i = 0; i < n; i++) grain({ sorte: "papier", x, y, vx: hasard(-f, f), vy: hasard(-f * 1.3, -f * .3), g: 760, va: hasard(-6, 6), r: hasard(4, 8), vie: hasard(1, 1.9), c: COULEURS[i % 6] }); };

/** La taille des figurines sur cet écran : pixels par unité (une figurine fait environ 3,2 unités de haut). */
const T = () => borne(Math.min(L() * .165, H() * .115), 46, 108);
/** Le sol : le bas de la page, au-dessus du menu au téléphone. */
const sol = () => (ordi() ? H() - 26 : H() - 104);

/** Une surprise en cours. Tout ce qu'elle touche passe par ici, et revient en place à la fin, même coupée au milieu. */
class Scene {
  constructor() { this.vivant = true; this.attentes = new Set(); this.apres = []; this.styles = new Map(); }
  arreter() { this.vivant = false; for (const f of this.attentes) f(new Fini()); this.attentes.clear(); }
  faire(ms, f = () => {}, courbe = lin) {
    return new Promise((ok, non) => {
      if (!this.vivant) return non(new Fini());
      let t = 0; const jeter = (e) => { taches.delete(pas); non(e); };
      const pas = (dt) => { t += dt * 1000; const k = Math.min(1, t / ms); f(courbe(k), dt); if (k === 1) { taches.delete(pas); this.attentes.delete(jeter); ok(); } };
      taches.add(pas); this.attentes.add(jeter);
    });
  }
  attendre(ms) { return this.faire(ms); }
  /** Attend un geste (ou la fin du délai) : la valeur donnée à `ok`, sinon undefined. */
  geste(ms, brancher) { return new Promise((ok, non) => { if (!this.vivant) return non(new Fini()); const jeter = (e) => non(e); this.attentes.add(jeter); const finir = (v) => { this.attentes.delete(jeter); ok(v); }; brancher(finir); this.faire(ms).then(() => finir(), () => {}); }); }
  toujours(f) { taches.add(f); this.apres.push(() => taches.delete(f)); return () => taches.delete(f); }
  style(e, o) { if (!this.styles.has(e)) this.styles.set(e, {}); const s = this.styles.get(e); for (const k in o) { if (!(k in s)) s[k] = e.style[k]; e.style[k] = o[k]; } }
  poser(e) { dessus.append(e); this.apres.push(() => e.remove()); return e; }
  ecouter(cible, type, f, o) { cible.addEventListener(type, f, o); this.apres.push(() => cible.removeEventListener(type, f, o)); }
  async figurine(id, o = {}) { const a = new Acteur(this, id, o); a.modele = await modele(id); if (!this.vivant) throw new Fini(); acteurs.push(a); return a; }
  voiler(fond, opacite, ms = 350) { this.style(voile, { background: fond, transition: `opacity ${ms}ms`, mixBlendMode: "normal" }); void voile.offsetWidth; this.style(voile, { opacity: opacite }); }
  absent(e) { this.style(e, { visibility: "hidden" }); return () => (e.style.visibility = ""); }
  ranger() {
    this.arreter(); for (const f of this.apres.reverse()) f();
    racine.classList.add("retour"); for (const [e, s] of this.styles) for (const k in s) e.style[k] = s[k]; setTimeout(() => racine.classList.remove("retour"), 380);
    acteurs = []; dessus.replaceChildren();
  }
}

class Acteur {
  constructor(c, id, o) { Object.assign(this, { c, id, x: L() / 2, y: sol(), taille: T(), angle: 0, jA: 0, jB: 0, ecrase: 0, souffle: 0, penche: 0, regard: 0, vu: true, marche: 0, phase: 0 }, o); this.graine = hasard(0, 9); }
  vivre(dt) { this.souffle = Math.sin(horloge * 3.1 + this.graine) * .012; if (this.marche) { this.phase += dt * this.marche; this.jA = Math.sin(this.phase) * .85; this.jB = -this.jA; } if (this.bulle) this.placerBulle(); }
  haut() { return this.y - this.taille * ({ chat: 3.75, gorille: 2.85, nain: 2.6 }[this.id] ?? 3.2); }
  placerBulle() { const [tx, ty] = this.tete ?? [this.x, this.haut()], b = this.bulle, l = b.offsetWidth, x = borne(tx - l / 2, 10, L() - l - 10), y = Math.max(8, ty - b.offsetHeight - 12); b.style.transform = `translate(${x}px,${y}px)`; b.style.setProperty("--pointe", `${borne(tx - x, 20, l - 20)}px`); }
  dire(t, classe = "") { this.taire(); this.bulle = this.c.poser(el(`bulle nait ${classe}`, `${t}<i></i>`)); this.placerBulle(); }
  taire() { this.bulle?.remove(); this.bulle = null; }
  /** Marche ou court jusqu'à x (px), à tant de pixels par seconde, tournée vers sa route. */
  async aller(x, vitesse, cadence = 11) { const x0 = this.x, sens = Math.sign(x - x0), a0 = this.angle; this.marche = cadence; let t = 0; await this.c.faire(Math.abs(x - x0) / vitesse * 1000, (k, dt) => { t += dt; this.x = mix(x0, x, k); this.angle = mix(a0, sens * 1.15, Math.min(1, t * 6)); this.penche = -sens * .06; }); this.marche = 0; this.jA = this.jB = 0; this.penche = 0; }
  tourner(a, ms = 260) { const a0 = this.angle; return this.c.faire(ms, (k) => (this.angle = mix(a0, a, k)), doux); }
  async sauter(h, ms = 420, dx = 0) { const y = this.y, x = this.x; await this.c.faire(90, (k) => (this.ecrase = -.16 * k)); await this.c.faire(ms, (k) => { this.y = y - 4 * h * k * (1 - k); this.x = x + dx * k; this.ecrase = .1 * (1 - k); }); this.y = y; await this.c.faire(140, (k) => (this.ecrase = -.16 * (1 - k))); }
}

/** Les blocs visibles de la page : ce que les surprises secouent, soulèvent ou penchent. */
const blocs = () => $$(`.affiche,.ticket,.carrousel-jeux>li,.menu>a,.barre.fixe>a,.logo,${ordi() ? ".carte-compte" : ".carte-compte>*"}`).filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.bottom > 0 && r.top < H() && s.visibility !== "hidden"; });

/** Une secousse : tout saute, plus fort près du choc, puis se repose. */
function secouer(c, x, y, force = 1) {
  const l = blocs().map((e) => { const r = e.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y); return { e, h: force * 58 * Math.exp(-d / 620) * hasard(.8, 1.2), a: hasard(-4, 4) * force, d: d / 2600 }; });
  for (const b of l) c.style(b.e, { translate: "0 0", rotate: "0deg" });
  let t = 0; const fin = c.toujours((dt) => { t += dt; let reste = false; for (const b of l) { const u = t - b.d; if (u < 0) { reste = true; continue; } const k = Math.exp(-u * 4.2); if (k > .01) reste = true; b.e.style.translate = `0 ${-Math.abs(Math.sin(u * 8)) * b.h * k}px`; if (!b.e.dataset.pris) b.e.style.rotate = `${Math.sin(u * 13) * b.a * k}deg`; } if (!reste) { for (const b of l) { b.e.style.translate = ""; if (!b.e.dataset.pris) b.e.style.rotate = ""; } fin(); } });
}

/** Une doublure du bouton, libre de bouger sur la page ; l'original se cache pendant ce temps. */
function doublure(c, vivant = false) {
  const r = $(".bi-corps", bouton).getBoundingClientRect(), d = c.poser(el(`bi-double${vivant ? " vivant" : ""}`, `${vivant ? '<span class="pattes"></span>' : ""}<span class="bi-corps"><img class="haut-img" src="objets/bouton-haut.webp" alt="" draggable="false"><img class="bas-img" src="objets/bouton-bas.webp" alt="" draggable="false"></span>`, "button"));
  d.type = "button"; d.setAttribute("aria-label", "Le bouton"); d.style.width = `${bouton.offsetWidth}px`;
  const montrer = c.absent(bouton), o = { e: d, x: r.left + r.width / 2, y: r.top + r.height / 2, l: bouton.offsetWidth, h: bouton.offsetWidth * .835, a: 0, s: 1, chez: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, montrer: () => { d.remove(); montrer(); }, poser() { d.style.transform = `translate(${o.x - o.l / 2}px,${o.y - o.h / 2}px) rotate(${o.a}deg) scale(${o.s})`; } };
  o.poser(); return o;
}
/** Une bulle au-dessus d'un point (le bouton parle). */
function bulleA(c, x, y, texte) { const b = c.poser(el("bulle nait", `${texte}<i></i>`)), l = b.offsetWidth, g = borne(x - l / 2, 10, L() - l - 10); b.style.transform = `translate(${g}px,${y - b.offsetHeight - 14}px)`; b.style.setProperty("--pointe", `${borne(x - g, 18, l - 18)}px`); return b; }
const surLeBouton = (c, t) => { const r = $(".bi-corps", bouton).getBoundingClientRect(); return bulleA(c, r.left + r.width / 2, r.top, t); };

// --- Quelques sons en plus de ceux du site, aussi bas qu'eux ---
function note(f, quand, duree, volume, { forme = "sine", vers, filtre, sortie } = {}) {
  const v = voix(); if (!v) return; const t = v.c.currentTime + quand, o = v.c.createOscillator(), g = v.c.createGain(); o.type = forme; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + duree); let n = o;
  if (filtre) { const b = v.c.createBiquadFilter(); b.type = "bandpass"; b.Q.value = 3; b.frequency.setValueAtTime(filtre[0], t); b.frequency.linearRampToValueAtTime(filtre[1] ?? filtre[0], t + duree); n = o.connect(b); }
  n.connect(g).connect(sortie ?? v.effets); o.start(t); o.stop(t + duree + .05);
}
const habiboo = (h = 1, vol = .3) => { note(190 * h, 0, .13, vol, { forme: "sawtooth", filtre: [750, 900] }); note(230 * h, .13, .12, vol, { forme: "sawtooth", filtre: [2100, 2300] }); note(265 * h, .26, .42, vol, { forme: "sawtooth", vers: 180 * h, filtre: [420, 330] }); };
const glisse = (a, b, d = .5, v = .1) => note(a, 0, d, v, { forme: "triangle", vers: b });

// ===================== Les surprises =====================
const SURPRISES = [
  { nom: "L'atterrissage", async jouer(c) {
    const a = $(".affiche"), r = a.getBoundingClientRect(), g = await c.figurine("gorille", { taille: T() * 1.15, x: ordi() ? r.left + r.width * .42 : L() * .42, y: -40 });
    const S = ordi() ? sol() : Math.min(sol(), r.bottom + T() * 1.6); g.angle = .25; g.jA = .5; g.jB = -.5; glisse(900, 160, .55, .08);
    await c.faire(520, (k) => { g.y = mix(-40, S, k); g.ecrase = .12; }, entre);
    son("fracas"); g.jA = g.jB = 0; poussiere(g.x, S, 26, 420);
    a.dataset.pris = 1; c.apres.push(() => delete a.dataset.pris); c.style(a, { transformOrigin: "0 0" }); secouer(c, g.x, S, 1.5);
    let t = 0; const pendule = c.toujours((dt) => { t += dt; a.style.rotate = `${(ordi() ? 6 : 9) * (1 - Math.exp(-t * 1.6) * Math.cos(t * 5.2))}deg`; });
    await c.faire(420, (k) => (g.ecrase = -.42 * (1 - k)), elastique);
    await c.attendre(700); await g.tourner(-.5); await c.attendre(350); g.dire("Pardon."); await c.attendre(1100); g.taire();
    await g.sauter(T() * 1.3, 430); pendule(); son("tampon"); poussiere(g.x, S, 12);
    const r0 = parseFloat(a.style.rotate) || 0; await c.faire(480, (k) => (a.style.rotate = `${mix(r0, 0, k)}deg`), elastique);
    await g.tourner(.2); await c.attendre(350); await c.faire(140, (k) => (g.ecrase = -.25 * k)); glisse(220, 1100, .4, .07); const y0 = g.y; await c.faire(480, (k) => { g.y = mix(y0, -H() * .2 - 60, k); g.ecrase = .15; }, entre);
  } },
  { nom: "Habiboo", async jouer(c) {
    const n = ordi() ? 16 : 12, cotes = [0, 1, 2, 3];
    for (let i = 0; i < n; i++) {
      const cote = cotes[i % 4], t = hasard(ordi() ? 120 : 84, ordi() ? 210 : 132), im = c.poser(el("tete-coin", "", "img")); im.src = "bande/portraits/chat-noel-256.webp"; im.alt = ""; im.style.width = `${t}px`;
      const u = hasard(.06, .94), l = L(), h = H(), [x, y, a, dx, dy] = [[u * l - t / 2, h - t * .84, 0, 0, t], [l - t * .84, u * h - t / 2, -90, t, 0], [u * l - t / 2, -t * .12, 180, 0, -t], [-t * .12, u * h - t / 2, 90, -t, 0]][cote];
      im.style.left = `${x}px`; im.style.top = `${y}px`; const p = hasard(-14, 14); habiboo(hasard(.8, 1.7), .22);
      c.faire(340, (k) => (im.style.transform = `translate(${dx * (1 - k)}px,${dy * (1 - k)}px) rotate(${a + p * k}deg)`), elastique).catch(() => {});
      const b = c.poser(el("bulle nait", "Habiboo")); const bx = borne(x + t / 2 - b.offsetWidth / 2 - Math.sign(dx) * t * .75, 6, l - b.offsetWidth - 6), by = borne(y + t / 2 - 20 - Math.sign(dy) * t * .72, 6, h - 46); b.style.left = `${bx}px`; b.style.top = `${by}px`; b.style.rotate = `${hasard(-8, 8)}deg`;
      await c.attendre(Math.max(110, 330 - i * 22));
    }
    await c.attendre(500); dessus.replaceChildren();
    const g = await c.figurine("chat", { taille: T() * (ordi() ? 2.3 : 2), y: H() * 1.75 }); const fin = H() * (ordi() ? 1.22 : 1.06); await c.attendre(250); habiboo(.62, .5);
    await c.faire(520, (k) => (g.y = mix(H() * 1.75, fin, k)), elastique); g.dire("Habiboo", "grosse"); secouer(c, L() / 2, H(), .7); await c.faire(1500, (k) => (g.penche = Math.sin(k * 12) * .06)); g.taire(); await c.faire(300, (k) => (g.y = mix(fin, H() * 1.8, k)), entre);
  } },
  { nom: "Le casse", async jouer(c) {
    const s = $(".solde"), r = s.getBoundingClientRect(), p0 = $(".piece", s), rp = p0.getBoundingClientRect(), t = T() * (ordi() ? .72 : .8), y = ordi() ? r.bottom + 30 : r.bottom + t * 2.1, cible = rp.left + rp.width / 2, bord = L() + 120;
    const texte = s.lastChild, montant = texte.textContent; c.apres.push(() => (texte.textContent = montant));
    const rat = await c.figurine("rat", { taille: t, x: bord, y, angle: -1.1 }), ctl = await c.figurine("controleur", { taille: t * 1.08, x: bord + 60, y, angle: -1.1 });
    await rat.aller(cible + t * 1.25, ordi() ? 620 : 360, 17); await rat.tourner(-.4, 120);
    const piece = c.poser(el("piece", "M", "span")); Object.assign(piece.style, { position: "absolute", left: 0, top: 0, fontSize: `${t * .42}px` });
    const poser = (x, yy, a = 0) => (piece.style.transform = `translate(${x - t * .35}px,${yy - t * .35}px) rotate(${a}deg)`);
    son("pose"); c.style(p0, { visibility: "hidden" }); const x0 = cible, y0 = rp.top + rp.height / 2, enMain = () => [rat.x + Math.sign(rat.angle) * t * .55, rat.y - t * 1.05];
    rat.sauter(t * .4, 300).catch(() => {}); await c.faire(260, (k) => { const [X, Y] = enMain(); poser(mix(x0, X, k), mix(y0, Y, k) - Math.sin(k * 3.1) * 30); });
    for (let v = +montant || 125, i = 0; i <= 8; i++) { texte.textContent = Math.round(v * (1 - i / 8)); son("tic"); await c.attendre(45); }
    const porte = c.toujours(() => poser(...enMain())); rat.dire("Merci."); await c.attendre(500); rat.taire();
    const fuite = rat.aller(bord, ordi() ? 640 : 330, 18); await c.attendre(ordi() ? 500 : 250); 
    ctl.dire("Contrôle."); son("cloche"); await Promise.all([fuite, ctl.aller(L() * (ordi() ? .62 : .5), ordi() ? 520 : 300, 15)]);
    await ctl.tourner(.9, 150); const chasse = ctl.aller(bord + 60, ordi() ? 620 : 340, 17); ctl.taire(); await chasse; await c.attendre(250); son("fracas"); await c.attendre(500);
    porte(); rat.vu = false; ctl.vu = false; const yr = y - t * .35; let a = 0;
    await c.faire(ordi() ? 1500 : 1100, (k) => { a -= 14; poser(mix(bord, x0, k), mix(yr, y0, Math.max(0, (k - .8) * 5)) - Math.abs(Math.sin(k * 14)) * 34 * (1 - k), a); }, sort);
    piece.remove(); p0.style.visibility = ""; texte.textContent = montant; son("valider"); await c.faire(300, (k) => c.style(s, { scale: `${1 + .16 * Math.sin(k * 3.14)}` }));
  } },
  { nom: "La fuite", async jouer(c) {
    const d = doublure(c, true); let vies = 4, vole = false, souris = { x: -999, y: -999 }, gagne = null; const MOTS = ["Raté.", "Trop lent.", "Presque.", "Non plus."]; let mot = null;
    c.toujours(() => { const dx = souris.x - d.x, dy = souris.y - d.y, n = Math.hypot(dx, dy) || 1; d.e.style.setProperty("--ox", souris.x < 0 ? 0 : dx / n); d.e.style.setProperty("--oy", souris.x < 0 ? 0 : dy / n); });
    const partir = async () => {
      if (vole) return; vole = true; d.e.classList.add("court"); mot?.remove(); const loin = d.l * .7; let x, y, i = 0; do { x = hasard(loin, L() - loin); y = hasard(loin + 60, H() - loin - 90); } while (Math.hypot(x - d.x, y - d.y) < Math.min(L(), H()) * .42 && i++ < 30);
      const x0 = d.x, y0 = d.y; glisse(420, 980, .22, .07); await c.faire(340, (k) => { d.x = mix(x0, x, k); d.y = mix(y0, y, k) - Math.sin(k * 3.14) * 70; d.a = Math.sin(k * 20) * 9; d.poser(); }, doux); d.a = 0; d.poser(); d.e.classList.remove("court"); son("pose"); vole = false; return true;
    };
    const esquiver = async () => { if (vole || gagne) return; if (vies <= 0) return; vies--; const m = MOTS[3 - vies]; if (await partir().catch(() => {})) { mot = bulleA(c, d.x, d.y - d.h / 2, m); if (!vies) { await c.attendre(700).catch(() => {}); mot?.remove(); if (c.vivant) mot = bulleA(c, d.x, d.y - d.h / 2, "Bon. Vas-y."); } } };
    await partir();
    await c.geste(16000, (ok) => {
      c.ecouter(window, "pointermove", (e) => { souris = { x: e.clientX, y: e.clientY }; if (e.pointerType === "mouse" && vies > 0 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < d.l * .95) esquiver(); });
      c.ecouter(window, "pointerdown", (e) => { souris = { x: e.clientX, y: e.clientY }; });
      d.e.onclick = () => { if (vole) return; if (vies > 0) return void esquiver(); gagne = true; ok(true); };
    });
    mot?.remove();
    if (gagne) { d.e.classList.add("presse"); son("sonnette"); papiers(d.x, d.y, 44); await c.attendre(350); d.e.classList.remove("presse"); mot = bulleA(c, d.x, d.y - d.h / 2, "Content ?"); await c.attendre(1100); mot.remove(); }
    d.e.classList.add("court"); const x0 = d.x, y0 = d.y; await c.faire(700, (k) => { d.x = mix(x0, d.chez.x, k); d.y = mix(y0, d.chez.y, k) - Math.sin(k * 3.14) * 50; d.a = Math.sin(k * 26) * 7; d.poser(); }, doux); son("pose"); d.montrer();
  } },
  { nom: "Zéro gravité", async jouer(c) {
    glisse(120, 520, 1.2, .1);
    const l = blocs().map((e) => { const r = e.getBoundingClientRect(), m = Math.max(r.width, r.height); return { e, l: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, x: 0, y: 0, a: 0, vx: hasard(-34, 34), vy: hasard(-70, -26) * (m > 400 ? .5 : 1), va: hasard(-14, 14) * (m > 400 ? .35 : 1.6) }; });
    for (const b of l) c.style(b.e, { translate: "0 0", rotate: "0deg" });
    const ia = await c.figurine("fee", { x: -90, y: H() * .55, taille: T() * .9 }); let force = 0;
    c.ecouter(window, "pointermove", (e) => pousser(e)); c.ecouter(window, "pointerdown", (e) => pousser(e, 3));
    const pousser = (e, k = 1) => { for (const b of l) { const dx = b.cx + b.x - e.clientX, dy = b.cy + b.y - e.clientY, d = Math.hypot(dx, dy) || 1, z = 150 + b.l / 2; if (d < z) { b.vx += (dx / d) * 60 * k * (1 - d / z); b.vy += (dy / d) * 60 * k * (1 - d / z); b.va += (dx > 0 ? 1 : -1) * 6 * k; } } };
    const flotte = c.toujours((dt) => { force = Math.min(1, force + dt); for (const b of l) { b.x += b.vx * dt * force; b.y += b.vy * dt * force; b.a += b.va * dt * force; b.vx *= 1 - .12 * dt; b.vy *= 1 - .12 * dt; const X = b.cx + b.x, Y = b.cy + b.y; if (X < 30 && b.vx < 0 || X > L() - 30 && b.vx > 0) b.vx *= -.8; if (Y < 40 && b.vy < 0 || Y > H() - 40 && b.vy > 0) b.vy *= -.8; b.e.style.translate = `${b.x}px ${b.y}px`; b.e.style.rotate = `${b.a}deg`; } });
    c.attendre(1800).then(() => ia.dire("Oups.")).then(() => c.attendre(1300)).then(() => ia.taire()).catch(() => {});
    const y0 = H() * .5, g = ia.taille * 1.5; await c.faire(6200, (k) => { const p = -k * 6.28, x = mix(-100, L() + 110, k), y = y0 - Math.sin(k * 5) * H() * .1; ia.penche = p; ia.x = x + g * Math.sin(p); ia.y = y + g * Math.cos(p); ia.tete = [x, y - g * 1.1]; ia.angle = .5 + Math.sin(k * 9) * .5; ia.jA = Math.sin(k * 30) * .4; ia.jB = -ia.jA; });
    flotte(); const pris = l.map((b) => ({ ...b })); glisse(500, 90, .4, .1);
    await c.faire(420, (k) => pris.forEach((b) => { b.e.style.translate = `${b.x * (1 - k)}px ${b.y * (1 - k)}px`; b.e.style.rotate = `${b.a * (1 - k)}deg`; }), entre);
    son("fracas"); poussiere(L() * .3, sol(), 14, 360); poussiere(L() * .7, sol(), 14, 360); secouer(c, L() / 2, H(), .8); await c.attendre(1100);
  } },
  { nom: "La tour", async jouer(c) {
    const t = T(), S = sol(), g = await c.figurine("gobelin", { x: ordi() ? L() * .46 : L() * .28, y: S + t * 4, angle: .15 });
    await c.faire(520, (k) => (g.y = mix(S + t * 4, S, k)), elastique); son("pose"); g.dire("Est-ce que t'as une tour ?"); glisse(150, 210, .3, .12);
    const boite = c.poser(el("choix", '<button type="button" class="bouton second" data-son="aucun">Oui</button><button type="button" class="bouton second" data-son="aucun">Non</button>')); boite.style.left = `${ordi() ? g.x : L() / 2}px`; boite.style.top = `${S - t * .95}px`;
    const oui = await c.geste(9000, (ok) => $$("button", boite).forEach((b, i) => (b.onclick = () => { son("toucher"); ok(!i); }))); boite.remove(); g.taire(); await c.attendre(250);
    if (oui) {
      g.dire("Elle est où ?"); await g.tourner(-.9, 300); await c.attendre(500); await g.tourner(.9, 500); await c.attendre(600); g.taire(); await g.tourner(0, 200); await c.attendre(250);
      const m = c.poser(el("tampon", "Menteur")); m.style.left = `${(L() - m.offsetWidth) / 2}px`; m.style.top = `${H() * .3}px`; await c.attendre(200); son("tampon"); secouer(c, L() / 2, H() * .35, .8); g.sauter(t * .5).catch(() => {}); await c.attendre(1500);
    } else {
      g.dire("Tiens."); await c.attendre(500);
      const im = $$(".menu .jouet,.barre.fixe .jouet,.bouton-inviter .jouet,.bouton-reglages .jouet,.ticket .jouet,.ticket .vignette-defi img").filter((e) => e.getBoundingClientRect().width > 8).slice(0, 8), z = ordi() ? 92 : Math.min(72, H() * .083), X = g.x + (ordi() ? t * 2.7 : t * 2.45);
      const p = im.map((e) => { const r = e.getBoundingClientRect(), n = c.poser(el("piece-tour", "", "img")); n.src = e.src; n.alt = ""; n.style.width = `${z}px`; n.style.height = `${z}px`; n.style.objectFit = "contain"; n.style.display = "none"; return { e, n, r, x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width / z, a: 0, pose: false }; });
      const met = (q) => (q.n.style.transform = `translate(${q.x - z / 2}px,${q.y - z / 2}px) rotate(${q.a}deg) scale(${q.s})`); let bal = 0;
      const vent = c.toujours((dt) => { bal += dt; p.forEach((q, i) => { if (q.pose) { const f = Math.sin(bal * 2.3) * i * i * (.35 + bal * .09); q.x = X + f; q.a = f * .35; met(q); } }); });
      for (const [i, q] of p.entries()) { q.n.style.display = ""; c.absent(q.e); const x0 = q.x, y0 = q.y, s0 = q.s, y1 = S - z * .5 - i * z * .8; g.jA = -.4; await c.faire(Math.max(150, 300 - i * 18), (k) => { q.x = mix(x0, X, k); q.y = mix(y0, y1, k) - Math.sin(k * 3.14) * 90; q.s = mix(s0, 1, k); q.a = k * 360; met(q); }, doux); g.jA = 0; q.a = 0; q.pose = true; note(260 * 1.12 ** i, 0, .14, .16, { forme: "triangle" }); son("pose"); if (i === 1) g.taire(); }
      g.dire("Une tour."); g.regard = .5; await c.attendre(1700); vent(); g.taire(); son("fracas");
      const v = p.map((q, i) => ({ vx: hasard(60, 330) * (Math.random() < .3 ? -1 : 1) * (.4 + i * .2), vy: hasard(-220, 0), va: hasard(-500, 500) }));
      await c.faire(1050, (k, dt) => p.forEach((q, i) => { v[i].vy += 1700 * dt; q.x += v[i].vx * dt; q.y += v[i].vy * dt; q.a += v[i].va * dt; if (q.y > S - z * .4) { if (v[i].vy > 160) son("pose"); q.y = S - z * .4; v[i].vy *= -.4; v[i].vx *= .7; v[i].va *= .5; } q.x = borne(q.x, z / 2, L() - z / 2); met(q); }));
      g.regard = 0; await c.attendre(250); g.dire("C'était une tour."); await c.attendre(1200); g.taire();
      const d = p.map((q) => ({ x: q.x, y: q.y, a: q.a })); await c.faire(520, (k) => p.forEach((q, i) => { q.x = mix(d[i].x, q.r.left + q.r.width / 2, k); q.y = mix(d[i].y, q.r.top + q.r.height / 2, k) - Math.sin(k * 3.14) * 60; q.a = mix(d[i].a, Math.round(d[i].a / 360) * 360, k); q.s = mix(1, q.r.width / z, k); met(q); }), doux);
      p.forEach((q) => { q.e.style.visibility = ""; q.n.remove(); }); son("valider");
    }
    await c.faire(420, (k) => (g.y = mix(S, S + t * 4, k)), entre);
  } },
  { nom: "La multiplication", async jouer(c) {
    const d = doublure(c), tous = [], l = ordi() ? 96 : 62, max = borne(Math.round(L() * H() / (l * l * 1.05)), 40, 150); d.e.remove(); let fin = null;
    const naitre = (de, x, y) => { const b = c.poser(el("bi-double", d.e.innerHTML, "button")); b.type = "button"; b.setAttribute("aria-label", "Un autre bouton"); b.style.width = `${l}px`; const o = { b, x, y }; b.onclick = () => fin?.(o); tous.push(o); const a = hasard(-12, 12); c.faire(300, (k) => (b.style.transform = `translate(${mix(de.x, x, k) - l / 2}px,${mix(de.y, y, k) - l * .42}px) rotate(${a * k}deg) scale(${.4 + .6 * k})`), elastique).catch(() => {}); };
    const libre = () => { let mieux = null, dm = -1; for (let i = 0; i < 14; i++) { const x = hasard(l * .4, L() - l * .4), y = hasard(l * .4, H() - l * .4); let dd = 1e9; for (const o of tous) dd = Math.min(dd, Math.hypot(o.x - x, o.y - y)); if (dd > dm) { dm = dd; mieux = [x, y]; } } return mieux; };
    naitre(d.chez, d.chez.x, d.chez.y); await c.attendre(350); let tapote = null; fin = (o) => (tapote = o);
    for (let r = 0; tous.length < max; r++) { const n = Math.min(tous.length, max - tous.length), parents = tous.slice(0, n); son("pose"); note(300 * 1.18 ** r, 0, .16, .14, { forme: "triangle" }); for (const p of parents) naitre(p, ...libre()); await c.attendre(Math.max(170, 620 - r * 80)); }
    tapote ??= await c.geste(5000, (ok) => (fin = ok)) ?? tous[Math.floor(tous.length / 2)];
    const ordre = tous.map((o) => ({ ...o, d: Math.hypot(o.x - tapote.x, o.y - tapote.y) })).sort((a, b) => a.d - b.d); let i = 0, dernierSon = 0;
    await c.faire(1500, (k) => { while (i < ordre.length && ordre[i].d <= k * ordre.at(-1).d) { const o = ordre[i++]; o.b.remove(); for (let j = 0; j < 4; j++) grain({ sorte: "papier", x: o.x, y: o.y, vx: hasard(-190, 190), vy: hasard(-260, -30), g: 700, va: hasard(-6, 6), r: hasard(4, 7), vie: hasard(.5, 1), c: ["#8f3ff0", "#c59bff", "#f3b72e", "#2c2738"][j] }); if (horloge - dernierSon > .05) { dernierSon = horloge; note(hasard(500, 1300), 0, .07, .12, { forme: "triangle", vers: 200 }); } } });
    await c.attendre(500); d.montrer(); son("pose");
  } },
  { nom: "La panne", async jouer(c) {
    son("tampon"); note(90, 0, .5, .2, { forme: "sawtooth", vers: 30, filtre: [300, 80] });
    const t = T() * .85, g = await c.figurine("durag", { taille: t, x: hasard(L() * (ordi() ? .3 : .2), L() * .82), y: hasard(H() * .42, sol()), angle: -.1 }), n = c.poser(el("noir")), cible = { x: g.x, y: g.y - t * 2.05 }; let doigt = false;
    const lampe = (x, y) => { n.style.setProperty("--x", `${x}px`); n.style.setProperty("--y", `${y}px`); yeux.forEach((o) => (o.e.style.opacity = Math.hypot(o.x - x, o.y - y) < R * .82 ? 0 : 1)); }, R = ordi() ? 190 : 118; n.style.setProperty("--r", `${R}px`);
    const yeux = [cible]; let i = 0; while (yeux.length < (ordi() ? 11 : 8) && i++ < 300) { const o = { x: hasard(36, L() - 36), y: hasard(60, H() - 60) }; if (yeux.every((q) => Math.hypot(q.x - o.x, q.y - o.y) > R * 1.1)) yeux.push(o); }
    yeux.forEach((o) => { o.e = c.poser(el("yeux")); o.e.style.left = `${o.x}px`; o.e.style.top = `${o.y}px`; o.e.style.setProperty("--d", `${-hasard(0, 3.4)}s`); });
    const b = c.poser(el("bulle nait", "Qui a éteint ?")); b.style.left = `${(L() - b.offsetWidth) / 2}px`; b.style.top = "24px"; c.attendre(2600).then(() => b.remove()).catch(() => {});
    let temps = 0; const auto = c.toujours((dt) => { temps += dt; if (!doigt) lampe(L() * (.5 + .36 * Math.sin(temps * .9)), H() * (.5 + .3 * Math.sin(temps * 1.37))); });
    await c.geste(22000, (ok) => { const suivre = (e) => { doigt = true; lampe(e.clientX, e.clientY); if (Math.abs(e.clientX - g.x) < t * .9 && e.clientY > g.haut() && e.clientY < g.y && (e.type === "pointerdown" || e.pointerType !== "mouse" || e.buttons)) ok(true); }; c.ecouter(n, "pointermove", suivre); c.ecouter(n, "pointerdown", suivre); });
    auto(); b.remove(); lampe(cible.x, cible.y + t * .4); g.dire("T'as rien vu."); son("entree"); await c.attendre(1300); son("tampon"); n.remove(); yeux.forEach((o) => o.e.remove()); await c.attendre(450); g.taire(); await g.aller(g.x > L() / 2 ? L() + 130 : -130, ordi() ? 760 : 420, 18);
  } },
  { nom: "La piste de danse", async jouer(c) {
    const ids = ["gobelin", "nain", "chat", "parrain", "gorille", "randonneur", "coureur", "ours", "durag"], rangs = ordi() ? [ids] : [ids.slice(0, 4), ids.slice(4)], t = ordi() ? Math.min(T(), L() / 14.5) : Math.min(L() / 7, 62);
    c.voiler("linear-gradient(#0b0b1ee0,#1c0f3ce0)", 1, 500); const danseurs = await Promise.all(rangs.flatMap((r, j) => r.map((id, i) => c.figurine(id, { taille: t * (j ? 1 : .92), x: L() * ((i + .5) / r.length) * .94 + L() * .03, y: sol() + (ordi() ? 0 : 40) - (rangs.length - 1 - j) * t * 2.6 + H() * .6 }))));
    acteurs.sort((a, b) => a.y - b.y); const sols = danseurs.map((d) => d.y - H() * .6), B = .5, boule = c.poser(el("boule", "<b></b><i></i>")); dessus.prepend(boule); $("i", boule).style.animationPlayState = "running";
    const fx = ["#ff4fa0", "#38d6ff", "#ffd23f", "#8f5bff"].map((k, i) => { const f = el("faisceau"); f.style.setProperty("--c", k); f.style.position = "fixed"; voile.append(f); return f; }); c.apres.push(() => voile.replaceChildren());
    c.faire(700, (k) => (boule.style.translate = `-50% ${mix(-110, ordi() ? 34 : 74, k)}%`), elastique).catch(() => {}); await c.faire(700, (k) => danseurs.forEach((d, i) => (d.y = sols[i] + H() * .6 * (1 - k))), elastique);
    // Seize temps de disco, tout en synthèse.
    const N = 20, v = voix(); if (v) { const bus = v.c.createGain(); bus.gain.value = 1; bus.connect(v.effets); c.apres.push(() => bus.gain.setTargetAtTime(0, v.c.currentTime, .04)); const basse = [55, 55, 65.4, 73.4, 49, 49, 55, 65.4], accord = [[220, 261.6, 329.6], [196, 246.9, 293.7]]; for (let i = 0; i < N; i++) { const q = i * B; note(120, q, .2, .42, { vers: 42, sortie: bus }); note(7000, q + B / 2, .05, .05, { forme: "square", filtre: [8000], sortie: bus }); if (i % 2) note(1800, q, .09, .12, { forme: "sawtooth", vers: 700, filtre: [2000], sortie: bus }); for (const z of [0, .5]) note(basse[i % 8] * (z ? 2 : 1), q + z * B, .2, .2, { forme: "triangle", sortie: bus }); if (i % 2 === 0) for (const f of accord[(i >> 2) % 2]) note(f * 2, q + B * .75, .16, .06, { forme: "sawtooth", filtre: [1700], sortie: bus }); } }
    const lb = blocs(); lb.forEach((e) => c.style(e, { scale: "1", rotate: "0deg" })); let tt = 0;
    await c.faire(N * B * 1000, (k, dt) => { tt += dt; const q = tt / B, i = Math.floor(q), f = q - i, coup = Math.exp(-f * 5), sens = i % 2 ? 1 : -1;
      danseurs.forEach((d, j) => { const o = (i >> 2) % 4; d.ecrase = -.13 * coup; d.penche = sens * .13 * Math.sin(f * 3.14) * (j % 2 ? 1 : -1); d.angle = o === 1 ? q * 3.14 / 2 : o === 3 ? Math.sin(q * 3.14) * .9 : sens * .35; d.y = sols[j] - Math.abs(Math.sin(q * 3.14)) * t * (o === 2 ? ((j + i) % 3 === 0 ? 1.1 : .12) : .22); d.jA = Math.sin(q * 3.14) * .5; d.jB = -d.jA; });
      lb.forEach((e, j) => { e.style.scale = `${1 + .022 * coup}`; e.style.rotate = `${(j % 2 ? 1 : -1) * sens * .7 * coup}deg`; }); fx.forEach((e, j) => (e.style.rotate = `${Math.sin(tt * (1 + j * .21) + j * 1.7) * 52}deg`)); if (i % 4 === 0 && f < dt / B) papiers(hasard(0, L()), H() * .2, 12, 200); });
    son("victoire"); papiers(L() * .25, H() * .4, 30); papiers(L() * .75, H() * .4, 30); await c.attendre(700); boule.style.transition = "translate .4s"; boule.style.translate = "-50% -120%"; c.style(voile, { opacity: 0 }); await c.faire(420, (k) => danseurs.forEach((d, i) => (d.y = sols[i] + H() * .7 * k)), entre);
  } },
  { nom: "La saisie", async jouer(c) {
    const d = doublure(c), t = T(), S = ordi() ? Math.min(sol(), d.y + t * 1.25) : sol() + 26, p = await c.figurine("parrain", { x: ordi() ? L() * .72 : L() + 90, y: S, taille: t, angle: -1.1 }), X = d.x + t * 1.35;
    c.voiler(`radial-gradient(circle ${t * 3.4}px at ${d.x + t * .6}px ${S - t * 1.3}px,transparent 55%,rgb(10 9 16/.72))`, 1, 700); if (ordi()) { p.x = L() + 100; }
    [110, 0, 110, 0, 131, 0, 104].forEach((f, i) => f && note(f, i * .28, .26, .16, { forme: "triangle" })); await p.aller(ordi() ? X : Math.min(X, L() - t), ordi() ? 640 : 210, 9); await p.tourner(-.45);
    p.dire("Ce bouton est à moi."); await c.attendre(1500); p.taire(); son("carte"); const x0 = d.x, y0 = d.y, enMain = () => [p.x + Math.sin(p.angle) * t * .5, p.y - t * 1.05]; await c.faire(380, (k) => { const [a, b] = enMain(); d.x = mix(x0, a, k); d.y = mix(y0, b, k) - Math.sin(k * 3.14) * 50; d.s = mix(1, ordi() ? .8 : .95, k); d.poser(); }, doux);
    const porte = c.toujours(() => { [d.x, d.y] = enMain(); d.poser(); }); await c.attendre(250); await p.aller(L() + 160, ordi() ? 560 : 230, 9); c.style(voile, { opacity: 0 }); porte(); d.e.style.display = "none"; await c.attendre(1300);
    // Il l'a essayé.
    const b = c.poser(el("bulle nait", "Il ne sert à rien.<i></i>")); b.style.left = `${L() - b.offsetWidth - 14}px`; b.style.top = `${S - t * 2}px`; b.style.setProperty("--pointe", "88%"); son("erreur"); await c.attendre(1100); b.remove(); d.e.style.display = ""; d.s = 1; glisse(300, 900, .5, .07);
    const X0 = L() + 60, Y0 = S - t; await c.faire(850, (k) => { d.x = mix(X0, d.chez.x, k); d.y = mix(Y0, d.chez.y, k) - Math.sin(k * 3.14) * H() * .35; d.a = k * -720; d.poser(); }); son("pose"); poussiere(d.chez.x, d.chez.y + d.h / 2, 10, 150); d.montrer(); await c.attendre(350);
  } },
  { nom: "Rien", async jouer(c) { await c.attendre(900); surLeBouton(c, "Rien."); son("toucher"); await c.attendre(1500); } },
  { nom: "La figurine d'or", rare: true, async jouer(c) {
    bouton.classList.add("dore"); const t = T() * 1.25, y = H() * .5 + t * 1.75; [523, 659, 784, 1046, 1318].forEach((f, i) => note(f, i * .12, .9, .09, { forme: "triangle" }));
    c.style(voile, { background: "#e9ab22", mixBlendMode: "color", transition: "opacity .9s" }); void voile.offsetWidth; c.style(voile, { opacity: 1 }); const r = c.poser(el("rayons")); c.apres.push(() => r.remove()); r.style.opacity = 0; document.body.append(r); Object.assign(r.style, { position: "fixed", zIndex: 58, pointerEvents: "none" });
    const g = await c.figurine("dore", { taille: t, y: -20, angle: -6.28 }); let tenu = 0; c.toujours((dt) => { tenu += dt; g.angle = -6.28 * (1 - sort(Math.min(1, tenu / 1.7))) + .3 * Math.sin(tenu * 1.8); if (Math.random() < dt * (ordi() ? 26 : 14)) grain({ sorte: "piece", x: hasard(0, L()), y: -20, vy: hasard(120, 260), g: 240, va: hasard(-1, 1), r: hasard(9, 17), vie: 3 }); });
    await c.faire(1500, (k) => { g.y = mix(-20, y, k); r.style.opacity = k; }, sort); son("victoire"); const m = c.poser(el("titre-or", "La figurine d'or<small>1 chance sur 100</small>")); m.style.top = `${y + 18}px`; m.animate([{ opacity: 0, scale: .7 }, { opacity: 1, scale: 1 }], { duration: 300, easing: "cubic-bezier(.3,1.6,.5,1)" });
    await c.attendre(3400); m.remove(); c.style(voile, { opacity: 0 }); const y0 = g.y; await c.faire(700, (k) => { g.y = mix(y0, -30, k); r.style.opacity = 1 - k; }, entre);
  } },
];

// --- Le tirage et l'appui ---
const vues = new Set(); let sac = [], premieres = [0, 1, 2, 3], enCours = null, dernierAppui = 0;
const melanger = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
function tirer() {
  if (!sac.length) { // Maquette : les quatre premiers appuis montrent des surprises très différentes, et la rare vient à la fin du premier tour.
    const reste = SURPRISES.map((_, i) => i).filter((i) => !SURPRISES[i].rare && !premieres.includes(i)); sac = [...premieres, ...melanger(reste), SURPRISES.findIndex((s) => s.rare)]; if (!premieres.length) sac = melanger(sac); premieres = [];
  }
  return sac.shift();
}
function etat() { parent.postMessage({ surprises: SURPRISES.map((s, i) => ({ nom: s.nom, vue: vues.has(i) })), enCours: enCours?.i ?? null }, "*"); }
async function lancer(i) {
  enCours?.c.ranger();
  const c = new Scene(), moi = { c, i }; enCours = occupe = moi; grains = []; vues.add(i); etat(); racine.classList.add("surprise");
  if (!tourne) { tourne = true; dernier = performance.now(); requestAnimationFrame(image); }
  try { if (calme.matches || !rendu) await tranquille(c, i); else await SURPRISES[i].jouer(c); } catch (e) { if (!(e instanceof Fini)) console.error(e); }
  if (enCours !== moi) return;
  c.ranger(); enCours = occupe = null; bouton.classList.remove("dore"); etat();
  setTimeout(() => { if (enCours) return; tourne = false; taches.clear(); grains = []; racine.classList.remove("surprise"); dessiner(); }, 700);
}
/** Mouvements réduits : une figurine et sa phrase, sans rien qui bouge. */
async function tranquille(c, i) {
  const [id, mot] = [["gorille", "Pardon."], ["chat", "Habiboo"], ["rat", "Merci."], ["coureur", "Raté."], ["fee", "Oups."], ["gobelin", "Est-ce que t'as une tour ?"], ["nain", "Encore ?"], ["durag", "T'as rien vu."], ["ours", "Pas ce soir."], ["parrain", "Il ne sert à rien."], [null, "Rien."], ["dore", "1 chance sur 100"]][i];
  if (!id || !rendu) surLeBouton(c, mot); else { const g = await c.figurine(id, { y: Math.min(sol(), H() * .5 + T() * 1.8) }); g.dire(mot); } await c.attendre(2600);
}
const appuyer = (oui) => bouton.classList.toggle("presse", oui);
bouton.addEventListener("pointerdown", () => { Moteurs.deverrouiller(); appuyer(true); note(170, 0, .07, .3, { forme: "triangle", vers: 90 }); });
for (const x of ["pointerup", "pointerleave", "pointercancel"]) bouton.addEventListener(x, () => setTimeout(() => appuyer(false), 90));
bouton.addEventListener("click", (e) => { Moteurs.deverrouiller(); if (performance.now() - dernierAppui < 250) return; dernierAppui = performance.now(); if (!e.detail) { appuyer(true); setTimeout(() => appuyer(false), 160); } setTimeout(() => note(240, 0, .05, .2, { forme: "triangle", vers: 420 }), 90); lancer(tirer()); });
addEventListener("keydown", (e) => { if (e.key === "Escape") enCours?.c.arreter(); });
setInterval(() => { if (enCours || document.hidden || calme.matches) return; bouton.classList.remove("dort"); void bouton.offsetWidth; bouton.classList.add("dort"); }, 9000);
addEventListener("message", (e) => { const d = e.data ?? {}; if ("sombre" in d) racine.dataset.theme = d.sombre ? "sombre" : "clair"; if ("jouer" in d) { Moteurs.deverrouiller(); sac = sac.filter((x) => x !== d.jouer); lancer(d.jouer); } });
etat();
// Pour les captures : l'horloge avance image par image (window.essai), sans attendre une carte graphique.
window.essai = { lancer, modele, dessiner, figer: () => (tourne = true), async pas(ms) { for (let t = 0; t < ms; t += 1000 / 60) { avancer(1 / 60); for (let i = 0; i < 6; i++) await null; } dessiner(); }, enCours: () => !!enCours };
// Les premières figurines se chargent dès que la page est tranquille.
setTimeout(() => ["gorille", "chat", "rat", "controleur", "gobelin", "fee", "parrain", "durag"].reduce((p, id) => p.then(() => rendu && modele(id)).catch(() => {}), Promise.resolve()), 1500);
}
