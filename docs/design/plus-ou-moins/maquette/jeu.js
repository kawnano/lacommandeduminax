{
/* ---------- Règles (à confirmer avec le PO) ---------- */
const REGLES = {
  temps: 10,            // secondes par comparaison
  barreVide: 20,        // la barre olympique pèse 20 kg
  ecartDebut: 2.4,      // au début, une valeur vaut plus du double de l'autre
  ecartPas: 0.13,       // puis l'écart se resserre à chaque bonne réponse
  ecartMin: 1.05,       // jamais deux valeurs trop proches pour être sûres
  parSujet: 3,          // en « Tout », on change de sujet toutes les trois réponses ; la question, elle, change à chaque carte
};
/* Le poids gagné selon l'écart : [écart à partir de, kilos en tout]. Un disque de chaque côté. */
const POIDS = [[1.8, 10], [1.35, 20], [1.15, 30], [0, 40]];
const DISQUES = { 10: ["#f4f3ee", 0.2, 0.03], 20: ["#3da35d", 0.25, 0.037], 30: ["#f2b92c", 0.3, 0.043], 40: ["#2f6fd0", 0.35, 0.05] }; // couleur, hauteur, épaisseur (en part du Gorille)
const PASTILLE = { 10: "#ffffff", 20: "#24804a", 30: "#f2b92c", 40: "#2f6fd0" };
/* Les poings, sur l'image du Gorille */
const POING = { y: 0.172, bord: 0.335 };
const REPLIQUES = { debut: ["Charge.", "Vas-y.", "On chauffe."], bien: ["Encore.", "Léger.", "Ça passe.", "Rajoute.", "Facile."], lourd: ["Ah, ça pèse.", "Ça brûle.", "Serré."], vite: ["Vite.", "Mes bras."], rate: ["Mon dos.", "Aïe.", "Pas mes orteils."], tard: ["Trop long."], record: ["Quel homme."] };

const $ = (i) => document.getElementById(i);
const app = $("app"), scene = $("scene"), porteur = $("porteur"), barre = $("barre"), bulle = $("bulle");
const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
const memoire = { lire(c, d) { try { return JSON.parse(localStorage.getItem("plus-ou-moins:" + c)) ?? d; } catch { return d; } }, ecrire(c, v) { try { localStorage.setItem("plus-ou-moins:" + c, JSON.stringify(v)); } catch {} } };
const hasard = (t) => t[Math.floor(Math.random() * t.length)];

let sujet = memoire.lire("sujet", "tout"); if (!SUJETS[sujet]) sujet = "tout";
let record = memoire.lire("record", 0);
let j = null;           // la partie en cours, ou la démo
let tour = 0;           // annule les suites prévues quand on change d'écran
const plusTard = (ms, f) => { const t = tour; setTimeout(() => t === tour && f(), ms); };

/* ---------- Son : du métal, rien d'autre, et pas fort ---------- */
let audio = null, volume = memoire.lire("effets", 50);
function note(f, d, g, type = "sine", quand = 0) {
  if (!audio || !volume) return;
  const o = audio.createOscillator(), a = audio.createGain(), t = audio.currentTime + quand;
  o.type = type; o.frequency.value = f; a.gain.setValueAtTime(g * (volume / 100) * 0.35, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a).connect(audio.destination); o.start(t); o.stop(t + d);
}
const son = {
  disque: (kg) => [1, 2.76, 5.4, 8.9].forEach((m, i) => note((340 - kg * 3.5) * m, 0.5 / (i + 1), 0.3 / (i + 1), "sine", 0.24)),
  chute: () => { [0, 0.42, 0.6].forEach((t, i) => { note(62, 0.35, 0.8 / (i + 1), "triangle", t + 0.33); [210, 583, 1130].forEach((f) => note(f, 0.5, 0.16 / (i + 1), "sine", t + 0.33)); }); },
  tic: () => note(980, 0.05, 0.12, "square"),
};
const reveiller = () => { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} };

/* ---------- La barre ---------- */
function dessinerBarre(neuf = false) {
  const H = porteur.clientHeight, l = Math.min(scene.clientWidth - 6, H * 2.5, 960), m = l / 2, d0 = H * POING.bord;
  const pose = porteur.dataset.pose, sol = pose === "lache";
  const disques = j ? j.disques : [];
  const place = m - d0 - 14, brut = disques.reduce((s, k) => s + DISQUES[k][2] * H + 1.5, 0), serre = Math.min(1, place / Math.max(brut, 1));
  const plus = disques.length ? Math.max(...disques.map((k) => DISQUES[k][1])) * H : H * 0.06;
  const y = sol ? H * 0.955 - plus / 2 : H * POING.y;
  const kg = j ? j.kg : 20, pli = sol ? 0 : Math.min(H * 0.075, kg * H * 0.00016);
  const courbe = (x) => pli * Math.pow(Math.max(0, (Math.abs(x) - d0) / (m - d0)), 1.6);
  const pente = (x) => (Math.atan2(courbe(x + Math.sign(x)) - courbe(x), 1) * 180) / Math.PI * Math.sign(x);
  const e = Math.max(4, H * 0.02);
  barre.setAttribute("width", l); barre.setAttribute("height", H * 0.4); barre.setAttribute("viewBox", `${-m} ${-H * 0.2} ${l} ${H * 0.4}`);
  barre.style.top = y + "px"; barre.style.setProperty("--chute", H * POING.y - y + "px");
  const points = Array.from({ length: 41 }, (_, i) => { const x = -m + (i * l) / 40; return `${x.toFixed(1)},${courbe(x).toFixed(1)}`; }).join(" ");
  let h = `<polyline points="${points}" fill="none" stroke="#56666a" stroke-width="${e}" stroke-linecap="round"/><polyline points="${points}" fill="none" stroke="#dfe8ea" stroke-width="${e * 0.45}" stroke-linecap="round" transform="translate(0 ${-e * 0.16})"/>`;
  for (const s of [-1, 1]) {
    let x = d0;
    h += `<rect x="${s > 0 ? x : -x - e * 0.9}" y="${-e * 1.3}" width="${e * 0.9}" height="${e * 2.6}" rx="2" fill="#7b8b8f"/>`;
    x += e;
    disques.forEach((k, i) => {
      const [c, ht, ep] = DISQUES[k], w = ep * H * serre, hh = ht * H, cx = s * (x + w / 2), r = Math.min(w * 0.42, 6);
      h += `<g transform="translate(${cx.toFixed(1)} ${courbe(cx).toFixed(1)}) rotate(${pente(cx).toFixed(2)})"><g class="${neuf && i === disques.length - 1 ? (s < 0 ? "neuf-g" : "neuf-d") : ""}"><rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="${r}" fill="${c}"/><rect x="${-w / 2}" y="${hh * 0.12}" width="${w}" height="${hh * 0.38}" rx="${r}" fill="#0b2023" opacity=".2"/><rect x="${-w * 0.28}" y="${-hh * 0.44}" width="${Math.max(1, w * 0.2)}" height="${hh * 0.5}" rx="1" fill="#fff" opacity=".45"/><rect x="${w / 2 - 1}" y="${-hh / 2 + r}" width="1" height="${hh - 2 * r}" fill="#0b2023" opacity=".35"/></g></g>`;
      x += w + 1.5 * serre;
    });
  }
  barre.innerHTML = h;
}
const poser = (p) => { if (porteur.dataset.pose !== p) { porteur.dataset.pose = p; dessinerBarre(); } };
const rejouer = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
function dire(liste) { bulle.hidden = true; if (!liste) return; void bulle.offsetWidth; bulle.textContent = hasard(REPLIQUES[liste]); bulle.hidden = false; }

/* ---------- Tirer la question et les cartes ---------- */
const ecart = (a, b) => (MESURES[j.mesure].loin ?? rapport)(a[j.mesure], b[j.mesure]);
const poidsDe = (r) => POIDS.find(([m]) => r >= m)[1];
const paquetDe = () => PAQUETS[j.paquet];
const connues = () => paquetDe().cartes.filter((c) => c[j.mesure] !== null);
/* Une autre question que la précédente, à laquelle la carte de gauche sait répondre. */
function autreMesure(a) {
  const l = paquetDe().mesures.filter((m) => m !== j.mesure && (!a || a[m] !== null));
  if (l.length) j.mesure = hasard(l);
}
function autrePaquet() {
  const l = SUJETS[sujet].paquets, p = l.filter((x) => x !== j.paquet);
  j.paquet = hasard(p.length ? p : l); j.mesure = null; j.depuis = 0; autreMesure();
}
function suivante(a) {
  const but = Math.max(REGLES.ecartMin, REGLES.ecartDebut - REGLES.ecartPas * j.bonnes), toutes = connues(), m = j.mesure;
  const libres = (n) => toutes.filter((c) => c !== a && ecart(a, c) >= REGLES.ecartMin && !j.vues.slice(-n).includes(c));
  // Une carte déjà vue revient le plus tard possible.
  let n = Math.min(toutes.length - 3, 40), l = libres(n); while (l.length < 2 && n > 3) l = libres(--n);
  // Autant de « plus » que de « moins » quand c'est possible : sinon une carte extrême donne la réponse.
  const sens = Math.random() < 0.5, cote = l.filter((c) => c[m] > a[m] === sens); if (cote.length > 1) l = cote;
  return hasard(l.sort((x, y) => Math.abs(Math.log(ecart(a, x) / but)) - Math.abs(Math.log(ecart(a, y) / but))).slice(0, 3));
}
function premiere() {
  const m = j.mesure, t = connues().sort((x, y) => x[m] - y[m]), q = Math.floor(t.length / 4), milieu = t.slice(q, t.length - q);
  const l = milieu.filter((c) => !j.vues.includes(c));
  return hasard(l.length ? l : milieu);
}

/* ---------- Les cartes à l'écran ---------- */
const valeur = (v) => { const [n, u] = MESURES[j.mesure].ecrire(v); return `${n}${u ? ` <small>${u}</small>` : ""}`; };
function remplir(el, c, cachee) {
  el.className = "carte";
  const kg = cachee ? poidsDe(ecart(j.a, c)) : 0;
  el.innerHTML = `<div class="art">${c.art()}</div>${cachee ? `<span class="poids" data-c="${kg}" style="--p:${PASTILLE[kg]}">+${kg} kg</span>` : ""}<div class="bas"><p class="nom">${c.n}</p>${c.p ? `<p class="sous">${c.p}</p>` : ""}<p class="val">${cachee ? "?" : valeur(c[j.mesure])}</p></div>`;
}
function montrer(glisse) {
  const s = MESURES[j.mesure], q = $("question"), neuve = q.dataset.m !== j.mesure;
  remplir($("ca"), j.a); remplir($("cb"), j.b, true);
  if (glisse) $("ca").classList.add("entre-g");
  $("cb").classList.add("entre-d");
  q.dataset.m = j.mesure; q.innerHTML = `<svg class="ic" viewBox="0 0 24 24">${s.icone}</svg>${s.titre}`; if (neuve) rejouer(q, "neuve");
  $("plus").lastElementChild.textContent = s.plus; $("moins").lastElementChild.textContent = s.moins;
  delete $("choix").dataset.ferme; for (const b of ["plus", "moins"]) $(b).classList.remove("pris");
  j.reste = REGLES.temps; j.ouvert = true; j.tic = 4; chrono();
}
function chrono() {
  const c = $("chrono"), r = Math.max(0, j.reste);
  c.lastElementChild.textContent = Math.ceil(r); c.querySelector(".reste").style.strokeDashoffset = 100 - (r / REGLES.temps) * 100;
  c.classList.toggle("presse", r <= 3);
}
function kilos() { $("kilos").firstElementChild.textContent = j.kg; }
function abattre() {
  const v = RANGS.find((r) => r[2] > j.kg), el = $("abattre");
  if (!v) { el.style.visibility = "hidden"; return; }
  el.style.visibility = ""; const neuf = el.dataset.v && el.dataset.v !== v[0]; el.dataset.v = v[0];
  el.firstElementChild.src = `img/tete-${v[0]}.webp`; el.querySelector("small").textContent = "À battre"; el.querySelector("b").textContent = v[2] + " kg"; el.firstElementChild.alt = v[1];
  if (neuf) rejouer(el, "passe");
}

/* ---------- Une réponse ---------- */
function repondre(plus) {
  if (!j || !j.ouvert) return;
  j.ouvert = false; $("choix").dataset.ferme = ""; porteur.classList.remove("tremble");
  if (plus !== null) $(plus ? "plus" : "moins").classList.add("pris");
  const { a, b } = j, juste = plus !== null && plus === b[j.mesure] > a[j.mesure], x = a[j.mesure], y = b[j.mesure], val = $("cb").querySelector(".val"), debut = performance.now(), duree = calme ? 1 : 850, t = tour;
  // Le chiffre part de la première carte et monte ou descend jusqu'au bon : on voit la réponse arriver.
  (function compter(m) {
    if (t !== tour) return;
    const p = Math.min(1, Math.max(0, (m - debut) / duree)), q = 1 - Math.pow(1 - p, 3);
    val.innerHTML = valeur(p < 1 ? x + (y - x) * q : y);
    if (p < 1) return requestAnimationFrame(compter);
    $("cb").classList.remove("entre-d"); $("cb").classList.add(juste ? "juste" : "faux");
    juste ? gagner() : lacher(plus === null);
  })(debut);
}
function gagner() {
  const kg = poidsDe(ecart(j.a, j.b));
  j.bonnes++; j.kg += kg; j.disques.push(kg);
  poser("tient"); dessinerBarre(true); rejouer(porteur, "charge"); son.disque(kg); vibrer(18);
  if (j.demo) { if (j.bonnes >= 6) return plusTard(900, () => { j.rate = true; enchainer(); }); }
  else { kilos(); rejouer($("kilos"), "bat"); $("gain").textContent = `+${kg} kg`; rejouer($("gain"), "vu"); abattre(); dire(kg >= 30 ? "lourd" : j.bonnes % 2 ? "bien" : null); }
  plusTard(calme ? 900 : 1050, enchainer);
}
function enchainer() {
  // Un paquet qui n'a qu'une question laisse la place plus vite.
  const reste = SUJETS[sujet].paquets.length < 2 || ++j.depuis < (paquetDe().mesures.length > 1 ? REGLES.parSujet : 2);
  if (reste) { j.a = j.b; autreMesure(j.a); }
  else { autrePaquet(); j.a = premiere(); j.vues.push(j.a); }
  j.b = suivante(j.a); j.vues.push(j.b); montrer(reste);
  if (j.demo) demoRepond();
}
function lacher(tard) {
  j.fini = true; poser("lache"); dessinerBarre(); son.chute(); vibrer([60, 60, 120]);
  plusTard(calme ? 0 : 340, () => rejouer(app, "secoue"));
  if (j.demo) return plusTard(2400, demo);
  $("kilos").classList.remove("bat"); dire(tard ? "tard" : "rate"); j.tard = tard;
  plusTard(calme ? 1200 : 2100, finir);
}
const vibrer = (x) => { try { if (!j.demo && volume) navigator.vibrate?.(x); } catch {} };

/* ---------- Le temps ---------- */
let avant = 0;
requestAnimationFrame(function image(m) {
  const dt = Math.min(0.1, (m - avant) / 1000); avant = m;
  if (j && j.ouvert && !j.demo && !document.querySelector("dialog[open]") && !document.hidden) {
    j.reste -= dt; chrono();
    if (j.reste <= 3) { if (porteur.dataset.pose !== "force") { poser("force"); dire("vite"); } porteur.classList.add("tremble"); if (Math.ceil(j.reste) < j.tic) { j.tic = Math.ceil(j.reste); son.tic(); } }
    if (j.reste <= 0) repondre(null);
  }
  requestAnimationFrame(image);
});

/* ---------- Les écrans ---------- */
function ouvrir(phase) { tour++; app.dataset.phase = phase; app.classList.remove("secoue", "pause"); porteur.classList.remove("tremble", "charge"); bulle.hidden = true; document.querySelector(".legende")?.remove(); }
function nouvelle(demoSeule) {
  j = { demo: demoSeule, paquet: null, mesure: null, kg: REGLES.barreVide, disques: [], bonnes: 0, vues: [] };
  autrePaquet(); j.a = premiere(); j.vues.push(j.a); j.b = suivante(j.a); j.vues.push(j.b);
  porteur.dataset.pose = "tient"; dessinerBarre();
}
function jouer() { reveiller(); ouvrir("jeu"); nouvelle(false); delete $("abattre").dataset.v; dessinerBarre(); kilos(); abattre(); montrer(); dire("debut"); }
/* La démo de l'accueil : le vrai jeu, qui répond tout seul */
function demo() {
  ouvrir("accueil"); nouvelle(true);
  if (calme) { j.disques = [10, 20, 20, 30]; j.kg = 180; dessinerBarre(); montrer(); j.ouvert = false; return; }
  montrer(); demoRepond();
}
function demoRepond() {
  plusTard(1250, () => {
    const vrai = j.b[j.mesure] > j.a[j.mesure], plus = j.rate ? !vrai : vrai, s = MESURES[j.mesure];
    const l = document.createElement("p"); l.className = "legende"; l.innerHTML = $(plus ? "plus" : "moins").querySelector("svg").outerHTML + (plus ? s.plus : s.moins);
    $("cartes").append(l); plusTard(500, () => repondre(plus)); plusTard(1750, () => l.remove());
  });
}
function finir() {
  const { a, b, kg, tard } = j, s = MESURES[j.mesure], bat = kg > record && j.bonnes > 0;
  if (bat) { record = kg; memoire.ecrire("record", record); }
  ouvrir("fin"); dessinerBarre();
  $("tampon").textContent = bat ? "Record" : "Lâché"; $("tampon").toggleAttribute("data-record", bat);
  $("total").firstElementChild.textContent = kg;
  const dit = (c) => `<b>${c.n}, ${s.ecrire(c[j.mesure]).join(" ").trim()}</b>`;
  $("faute").innerHTML = `${tard ? "Temps écoulé : " : ""}${dit(b)}<br>contre ${dit(a)}`;
  const liste = [...RANGS.map(([f, n, k]) => ({ f, n, k })), { n: "Toi", k: kg, toi: true }].sort((x, y) => y.k - x.k || (x.toi ? 1 : -1)), i = liste.findIndex((x) => x.toi), d = Math.min(Math.max(0, i - 1), liste.length - 3);
  $("rangs").innerHTML = liste.slice(d, d + 3).map((x, n) => `<li class="${x.toi ? "toi" : ""}"><span class="n">${d + n + 1}</span><img src="img/tete-${x.toi ? "gorille" : x.f}.webp" alt=""><span>${x.n}</span><span class="k">${x.k} kg</span></li>`).join("");
  dire(bat && kg > 200 ? "record" : null);
}

/* ---------- Boutons ---------- */
$("themes").innerHTML = Object.entries(SUJETS).map(([id, s]) => `<button type="button" role="radio" data-s="${id}"><svg class="ic" viewBox="0 0 24 24">${s.icone}</svg>${s.nom}</button>`).join("");
const marquer = () => document.querySelectorAll("#themes button").forEach((b) => { const c = b.dataset.s === sujet; b.setAttribute("aria-checked", c); b.tabIndex = c ? 0 : -1; });
$("themes").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; sujet = b.dataset.s; memoire.ecrire("sujet", sujet); marquer(); demo(); };
$("themes").onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = [...$("themes").children], n = l[(l.findIndex((b) => b.dataset.s === sujet) + d + l.length) % l.length]; n.click(); n.focus(); };
$("jouer").onclick = $("rejouer").onclick = jouer;
$("quitter").onclick = $("changer").onclick = demo;
$("plus").onclick = () => repondre(true); $("moins").onclick = () => repondre(false);
addEventListener("keydown", (e) => { if (app.dataset.phase !== "jeu" || document.querySelector("dialog[open]") || e.repeat) return; if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); repondre(e.key === "ArrowUp"); } });
for (const [b, f] of [["aide", "f-aide"], ["reglages", "f-reglages"]]) {
  $(b).onclick = () => { if (app.dataset.phase === "jeu" && j.ouvert) app.classList.add("pause"); $(f).showModal(); };
  $(f).onclose = () => app.classList.remove("pause");
  $(f).onclick = (e) => { if (e.target === $(f)) $(f).close(); };
}
$("r-effets").value = volume;
$("r-effets").oninput = (e) => { volume = +e.target.value; memoire.ecrire("effets", volume); };
$("r-effets").onchange = () => { reveiller(); son.disque(20); };
const racine = document.documentElement, origine = racine.dataset.theme ?? "auto";
function apparence(v) { const t = v === "auto" ? (origine === "auto" ? (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light") : origine) : v; racine.dataset.theme = t; document.querySelectorAll("#apparence button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v)); }
$("apparence").onclick = (e) => { const v = e.target.dataset.v; if (v) { memoire.ecrire("apparence", v); apparence(v); } };
apparence(memoire.lire("apparence", "auto"));

/* Le décor : un râtelier d'haltères de chaque côté, un rond clair derrière lui */
const haltere = (x, y, r) => `<rect class="fer" x="${x - r}" y="${y - r * 0.8}" width="${r * 0.7}" height="${r * 1.6}" rx="3"/><rect class="fer" x="${x + r * 0.3}" y="${y - r * 0.8}" width="${r * 0.7}" height="${r * 1.6}" rx="3"/><rect class="fer" x="${x - r * 0.4}" y="${y - 2}" width="${r * 0.8}" height="4"/>`;
document.querySelector(".rayon").innerHTML = `<circle class="rond-clair" cx="200" cy="118" r="92"/>` + [0, 1].map((c) => `<g transform="${c ? "translate(400 0) scale(-1 1)" : ""}"><rect class="fer" x="-200" y="146" width="284" height="5"/><rect class="fer" x="-200" y="182" width="284" height="5"/><rect class="fer" x="78" y="128" width="6" height="72"/>${[-120, -90, -60, -30, 0, 30, 60].map((x, i) => haltere(x, 137, 9 - (i % 2)) + haltere(x, 172, 11)).join("")}</g>`).join("");

marquer();
new ResizeObserver(() => dessinerBarre()).observe(scene);
demo();
}
