/** La maquette du journal : le vrai moteur (../moteur) sur des amis inventés, et l'écran de lecture. */
import decors from "../images/decors/decors.json";
import { surnomDe, sansArticle } from "../../../../../src/lib/bande";
import { titreDe } from "../../../../../src/lib/progression";
import { inventer, FIGURINES } from "../moteur/donnees";
import { cours, edition, lignesDuels, lignesRecords, meteo, parutions, retenir, semaine } from "../moteur/edition";
import { CALMES, confrontation } from "../moteur/faits";
import { JEUX, JOUR, dateLongue, hasard, jourSemaine, nomDe, nombre } from "../moteur/mots";
import type { Archives, Article, Edition, Encart, Journaliste, LigneDuel, Meteo, Partie, Podium } from "../moteur/types";

// ——— L'état ———
const MAINTENANT = Date.parse("2026-12-23T18:00:00Z");
const GRAINES = [3, 7, 12, 21, 34, 5];
const TITRES = ["Le Petit Minax", "L'Addition", "Minax Matin", "Le Minax déchaîné"];
const REACTIONS = { rire: "Mort de rire", respect: "Respect", choc: "Pas possible", larmes: "Trop triste", rage: "Scandale", malin: "Bien fait", blase: "Bof", ko: "Je suis à terre" } as const;
type Reaction = keyof typeof REACTIONS;
const JOURNALISTES: Record<Journaliste, string> = { rat: "Le Rat", arbitre: "L'Arbitre", controleur: "Le Contrôleur", troll: "Le Troll" };

type Etat = { moi: string; graine: number; visite: number; titre: number; calme: "" | "une" | "aucune" | "premier"; ajouts: Partie[]; page: number; recul: number; dimanche: boolean; speciale: boolean };
const s: Etat = { moi: "nain", graine: 0, visite: 1, titre: 0, calme: "", ajouts: [], page: 0, recul: 0, dimanche: false, speciale: false };
/** Ce que chacun a fait des articles : réactions, réponses, retraits. Rangé sur l'appareil, pour la maquette. */
type Social = { reactions: Record<string, Record<string, Reaction>>; reponses: Record<string, Record<string, string>>; retraits: Record<string, string> };
let social: Social = { reactions: {}, reponses: {}, retraits: {} };
try { social = { ...social, ...JSON.parse(localStorage.getItem("minax-journal") ?? "{}") }; } catch { /* sans stockage, on garde en mémoire */ }
const garder = () => { try { localStorage.setItem("minax-journal", JSON.stringify(social)); } catch { /* idem */ } };

/** Les vingt derniers numéros, du plus ancien à celui du jour : chacun sait ce que les précédents ont raconté. */
let parus: Edition[];
let archives: Archives, numero: Edition, dimanche: Podium | null, nouveaux: Set<string>;
const fin = () => MAINTENANT - s.recul * JOUR;
function calculer() {
  archives = inventer(GRAINES[s.graine], MAINTENANT);
  if (s.calme) {
    const avant = MAINTENANT - 5 * JOUR;
    const seule = s.calme === "une" ? archives.parties.filter((p) => p.le > avant && confrontation(p)).slice(-1) : [];
    archives = s.calme === "premier" ? { ...archives, parties: [], classements: [], contrats: [] } : { ...archives, parties: [...archives.parties.filter((p) => p.le < avant), ...seule], classements: archives.classements.filter((c) => c.le < avant), contrats: archives.contrats.filter((c) => c.le < avant) };
  }
  archives.parties.push(...s.ajouts);
  parus = parutions(archives, MAINTENANT, 20);
  if (s.speciale) {
    parus.pop();
    parus.push(edition(archives, MAINTENANT, { speciale: true, passe: parus.map(retenir) }));
  }
  numero = parus.at(-1 - s.recul)!;
  dimanche = s.dimanche ? leDimanche(s.recul) : null;
  nouveaux = s.recul ? new Set() : new Set(numero.articles.filter((x) => !CALMES.has(x.fait.type) && x.fait.le > MAINTENANT - s.visite * JOUR).map((x) => x.id));
}
const leDimanche = (recul: number) => semaine(archives, MAINTENANT - recul * JOUR, parus.slice(0, parus.length - recul).map(retenir));

// ——— Petits outils ———
const $ = <T extends HTMLElement = HTMLElement>(q: string, dans: ParentNode = document) => dans.querySelector<T>(q)!;
const echapper = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const joueur = (id: string) => archives.joueurs.find((j) => j.id === id)!;
const nom = (id: string) => nomDe(joueur(id));
const court = (id: string) => sansArticle(surnomDe(joueur(id).figurine));
const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const large = () => innerWidth >= 900 && innerHeight >= 520;
const tete = (figurine: string, humeur: Reaction | "" = "", c = "") => `<img class="tete ${c}" src="${humeur ? `images/tetes/${figurine}-${humeur}.webp` : `images/portraits/${figurine}.webp`}" alt="" width="120" height="120">`;
const icone = (n: string) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const surligne = (x: Article, t: string) => (nouveaux.has(x.id) ? `<mark>${t}</mark>` : t);
const surMoi = (x: Article) => x.fait.qui.includes(s.moi);

/** La largeur d'un titre, en cadratins : la feuille de style en déduit la plus grande taille qui tient sur une ligne. */
const regle = document.createElement("canvas").getContext("2d")!;
function em(t: string, police = "Manchette") {
  regle.font = `800 100px ${police}`;
  return Math.max(police === "Gothique" ? 2 : 1.7, regle.measureText(police === "Gothique" ? t : t.toUpperCase()).width / 100).toFixed(3);
}

// ——— La photo : un décor, des figurines, parfois une couche devant ———
type Place = { decor: string; gens: { figurine: string; attitude: string; place: number }[] };
/** Le milieu de la tête dans l'image d'une figurine, en part de sa hauteur (les pieds sont à 0,815). Le Nain est vraiment plus petit. */
const milieuTete = (g: { figurine: string; attitude: string }) => (g.attitude === "ko" ? 0.69 : (g.figurine === "nain" ? 0.6 : 0.47) - (g.attitude === "victoire" ? 0.05 : 0));
function gens(p: Place, petit = false) {
  const d = decors[p.decor as keyof typeof decors] as { taille: number; places: number[][]; devant: string | null };
  const h = (d.taille / 0.5614) * 100;
  return p.gens.map((g) => {
    const [x, y] = d.places[g.place];
    return `<i class="ombre" style="--x:${x};top:${y * 100}%"></i><img class="gens" src="images/corps/${g.figurine}-${g.attitude}.webp" data-tete="${milieuTete(g)}" alt="" style="--x:${x};height:${h}%;top:${y * 100 - h * 0.815}%">`;
  }).join("") + (d.devant ? `<img class="fond" src="images/decors${petit ? "-petit" : ""}/${d.devant}" alt="">` : "");
}
/** Le cadrage suit les têtes, un peu plus la plus haute : la feuille de style centre la scène dessus sans jamais découvrir un bord. */
function cadre(p: Place) {
  const d = decors[p.decor as keyof typeof decors] as { taille: number; places: number[][] };
  const l = p.gens.map((g) => [d.places[g.place][0], d.places[g.place][1] - (d.taille / 0.5614) * (0.815 - milieuTete(g))]);
  if (!l.length) return `class="scene n0" style="--fx:0.5;--fy:0.45"`;
  const moyenne = (i: number) => l.reduce((n, x) => n + x[i], 0) / l.length;
  return `class="scene n${l.length}" style="--fx:${moyenne(0).toFixed(3)};--fy:${((moyenne(1) + Math.min(...l.map((x) => x[1]))) / 2).toFixed(3)}"`;
}
const fond = (decor: string, petit = false) => `<img class="fond" src="images/decors${petit ? "-petit" : ""}/${decor}.webp" alt="">`;
const photo = (x: Article, petit = false, c = "") => retire(x)
  ? `<div class="photo retiree ${c}"><div ${cadre(x.photo)}>${fond(x.photo.decor, petit)}</div><span class="tampon">Retiré</span></div>`
  : `<div class="photo ${c}" role="img" aria-label="${echapper(x.legende)}"><div ${cadre(x.photo)}>${fond(x.photo.decor, petit)}${gens(x.photo, petit)}</div></div>`;

// ——— Réactions, réponses, retraits ———
const HUMEURS: Record<string, Reaction[]> = { gloire: ["respect", "blase", "rage", "respect", "malin"], honte: ["rire", "malin", "rire", "larmes", "ko"], neutre: ["choc", "malin", "rire", "respect"] };
/** Pour la maquette, les autres ont déjà réagi. */
function reactions(x: Article): [string, Reaction][] {
  const autres = archives.joueurs.filter((j) => j.id !== s.moi && hasard(x.id + j.id) % 10 < 4).slice(0, 5).map((j): [string, Reaction] => [j.id, x.fait.qui[0] === j.id && x.fait.ton === "honte" ? "rage" : HUMEURS[x.fait.ton][hasard(j.id + x.id) % HUMEURS[x.fait.ton].length]]);
  const mienne = social.reactions[x.id]?.[s.moi];
  return mienne ? [[s.moi, mienne], ...autres] : autres;
}
const EXEMPLES: Record<string, string[]> = {
  honte: ["Le terrain penchait.", "Je découvrais les touches.", "On en reparle à la prochaine.", "Je laissais gagner, c'est tout."],
  gloire: ["Je n'étais même pas à fond.", "Merci à ma chaise.", "Normal."],
  neutre: ["Demain, c'est réglé.", "Je n'ai rien à déclarer, sauf que je vais gagner."],
};
function reponseDe(x: Article, qui: string): string | null {
  const ecrite = social.reponses[x.id]?.[qui];
  if (ecrite !== undefined) return ecrite || null;
  if (qui === s.moi || hasard(qui + x.id) % 10 > 3) return null;
  const l = EXEMPLES[qui === x.fait.qui[0] ? x.fait.ton : x.fait.ton === "honte" ? "gloire" : "neutre"];
  return l[hasard(x.id + qui) % l.length];
}
const retire = (x: Article) => social.retraits[x.id] ?? null;
const titreArticle = (x: Article) => (retire(x) ? `Article retiré à la demande ${nom(retire(x)!).du}` : x.titre);
const manchette = (x: Article) => (retire(x) ? "Censuré" : x.manchette);
const grappe = (x: Article, n = 4) => `<span class="grappe">${reactions(x).slice(0, n).map(([q, r]) => tete(joueur(q).figurine, r)).join("")}</span>`;

// ——— Les morceaux de page ———
const ouvrir = (x: Article, contenu: string, c = "") => `<article class="art ${c}"><button class="toucher" data-lire="${x.id}" aria-label="Lire : ${echapper(titreArticle(x))}"></button>${contenu}</article>`;
const corps = (x: Article) => (retire(x) ? `<p class="noirci" aria-hidden="true">${x.corps.join(" ").replace(/[^\s]/g, "█")}</p>` : x.corps.map((p) => `<p>${p}</p>`).join(""));
const signature = (x: Article) => `<p class="signature">${tete(x.signature)}<span>${JOURNALISTES[x.signature]}</span></p>`;
const grand = (x: Article, c = "") => ouvrir(x, `${photo(x)}<div class="texte"><h2 class="manchette" style="--w:${em(manchette(x))}">${manchette(x)}</h2><h3>${surligne(x, titreArticle(x))}</h3><div class="corps">${corps(x)}</div></div>`, `grand ${c}`);
const petitArt = (x: Article) => ouvrir(x, `${photo(x, true)}<div class="texte"><h3>${surligne(x, titreArticle(x))}</h3><p>${retire(x) ? "" : x.corps[0]}</p></div>`, "petit");
const encart = (e: Encart) => `<article class="art grand"><button class="toucher" data-profil="${e.qui}" aria-label="La fiche ${echapper(nom(e.qui).du)}"></button><div class="photo" role="img" aria-label="${echapper(e.titre)}"><div ${cadre(e.photo)}>${fond(e.photo.decor)}${gens(e.photo)}</div></div><div class="texte"><h2 class="manchette" style="--w:${em(e.manchette)}">${e.manchette}</h2><h3>${e.titre}</h3><div class="corps"><p>${e.texte}</p></div></div></article>`;
const tetiere = (t: string, page: number | string) => `<header class="tetiere"><h1 style="--w:${em(t, "Gothique")}">${t}</h1><span>${dateLongue(numero.jour).split(" ").slice(1, 3).join(" ")}</span><b>${page}</b></header>`;

function duelHTML(d: LigneDuel) {
  return `<li class="duel"><button data-profil="${d.a}">${tete(joueur(d.a).figurine)}</button><div><p><b>${d.va}</b><span>${court(d.a)} contre ${court(d.b)}</span><b>${d.vb}</b></p>
    <div class="bras" role="img" aria-label="${d.va} à ${d.vb}"><i style="flex:${d.va || 0.15}"></i><i style="flex:${d.vb || 0.15}"></i></div></div><button data-profil="${d.b}">${tete(joueur(d.b).figurine)}</button></li>`;
}
const temps3D = (m: Meteo) => `<img class="ciel" src="images/decors/temps-${m.temps}.webp" alt="" width="120" height="120">`;
const ligneMeteo = (m: Meteo) => `<li><button data-profil="${m.qui}">${temps3D(m)}<span><b>${court(m.qui)}</b>${m.texte}</span></button></li>`;
function courbe(l: number[]) {
  if (l.length < 2) return "";
  const pt = l.map((v, i) => [2 + (i * 76) / (l.length - 1), 26 - (v / 100) * 24]);
  const [x, y] = pt.at(-1)!;
  return `<svg class="courbe" viewBox="0 0 84 28" aria-hidden="true"><polyline points="${pt.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}"/><circle cx="${x}" cy="${y.toFixed(1)}" r="3.4"/></svg>`;
}

// ——— Les pages ———
/** Le studio de la météo, présenté par la personne qui a le plus beau temps. */
function presentateur() {
  if (!numero.presente) return "";
  const p: Place = { decor: "meteo", gens: [{ figurine: joueur(numero.presente).figurine, attitude: "fier", place: 0 }] };
  return `<div class="photo studio" role="img" aria-label="${echapper(nom(numero.presente).Le)} présente la météo"><div ${cadre(p)}>${fond("meteo")}${gens(p)}</div></div>`;
}
function pages(): string[] {
  if (dimanche) return pagesDimanche(dimanche);
  const reste = numero.articles.slice(1);
  const de = (r: string) => reste.filter((x) => x.rubrique === r);
  const [sports, records, bourse, divers] = [de("Sports"), de("Records"), de("La Bourse"), de("Faits divers")];
  // Une page sans rien à dire n'est pas imprimée.
  const suite: [boolean, string][] = [
    [!!sports.length, `${tetiere("Sports", "{n}")}<div class="contenu sports">${sports[0] ? grand(sports[0]) : ""}<div class="bas">${sports.slice(1, 3).map(petitArt).join("")}</div></div>`],
    [!!(records.length || numero.records.length), `${tetiere("Records", "{n}")}<div class="contenu records">${records[0] ? grand(records[0]) : ""}<section class="tableau"><h2>À battre</h2><ul>${numero.records.map((r) => `<li><button data-profil="${r.qui}">${tete(joueur(r.qui).figurine)}<span class="qui"><b>${JEUX[r.jeu].nom}</b>${court(r.qui)}, ${r.depuis ? `${r.depuis}&nbsp;jour${r.depuis > 1 ? "s" : ""}` : "aujourd'hui"}</span><span class="valeur">${r.valeur}</span>${r.talonne ? `<span class="talonne">${court(r.talonne.qui)} à ${r.talonne.ecart}</span>` : ""}</button></li>`).join("")}</ul></section>${records[1] ? `<div class="bas">${petitArt(records[1])}</div>` : ""}</div>`],
    [!!(bourse.length || numero.bourse.length), `${tetiere("La Bourse", "{n}")}<div class="contenu bourse">${bourse[0] ? grand(bourse[0]) : numero.valeurDuJour ? encart(numero.valeurDuJour) : ""}<section class="cotes"><h2>Le cours des tierlists</h2><ul>${numero.bourse.map((v) => `<li><button data-profil="${v.figurine}">${tete(v.figurine)}<b>${sansArticle(surnomDe(v.figurine))}</b>${courbe(v.histoire)}<span class="var ${v.variation > 0 ? "hausse" : ""}" ${v.variation ? `role="img" aria-label="${v.variation > 0 ? "en hausse" : "en baisse"}"` : ""}>${v.variation ? icone(v.variation > 0 ? "haut" : "bas") : ""}</span><span class="rang r${v.rang}">${v.rang}</span></button></li>`).join("")}</ul></section></div>`],
    [!!(divers.length || numero.recherche || numero.annonces.length), `${tetiere("Faits divers", "{n}")}<div class="contenu divers">${divers[0] ? grand(divers[0]) : numero.recherche ? encart(numero.recherche) : ""}<div class="colonnes">${numero.annonces.length ? `<section class="annonces"><h2>Petites annonces</h2><ul>${numero.annonces.slice(0, 3).map((a) => `<li>${a.texte}</li>`).join("")}</ul></section>` : ""}${numero.necrologie.length ? `<section class="necro"><h2>Ils nous ont quittés</h2>${numero.necrologie.slice(0, 1).map((a) => `<p>${a.texte}</p>`).join("")}</section>` : ""}</div></div>`],
    [!!numero.meteo.length, `${tetiere("Météo", "{n}")}<div class="contenu meteo">${presentateur()}<section class="bulletins"><h2>Le temps ${jourSemaine(fin() + JOUR)}</h2><ul>${numero.meteo.map(ligneMeteo).join("")}</ul></section><section class="affiches"><h2>Ça chauffe entre eux</h2><ul>${numero.duels.slice(0, 2).map(duelHTML).join("")}</ul></section></div>`],
  ];
  return [pageUne(), ...suite.filter(([oui]) => oui).map(([, html], i) => html.replace("{n}", String(i + 2)))];
}

const bandeau = (t: string) => `<p class="speciale">${t}</p>`;
function mat() {
  const t = TITRES[s.titre];
  return `<header class="titre-journal"><p><span>${dateLongue(numero.jour)}</span><span>n° ${numero.numero}</span></p><h1 style="--w:${em(t, "Gothique")}">${t}</h1></header>`;
}
function pageUne(petit = false, ed = numero): string {
  const x = ed.une, appels = ed.articles.slice(1, 4);
  return `<div class="une-photo ${x.photo.decor}"><div ${cadre(x.photo)}>${fond(x.photo.decor, petit)}</div></div>${mat()}
    ${retire(x) ? `<span class="tampon">Retiré</span>` : `<div class="une-photo dessus ${x.photo.decor}"><div ${cadre(x.photo)}>${gens(x.photo, petit)}</div></div>`}
    ${ouvrir(x, `<div class="gros">${ed.speciale ? bandeau("Édition spéciale") : ""}<h2 class="manchette" style="--w:${em(manchette(x))}">${manchette(x)}</h2></div><h3>${surligne(x, titreArticle(x))}</h3>${appels.length < 2 && !retire(x) ? `<div class="corps">${appels.length ? `<p>${x.corps[0]}</p>` : corps(x)}</div>` : ""}${petit || retire(x) ? "" : grappe(x, 5)}`, "une-titre")}
    <div class="appels a${appels.length}">${appels.map((y) => ouvrir(y, `${tete(joueur(y.fait.qui[0]).figurine, retire(y) ? "blase" : y.fait.type === "modestie" ? "malin" : ({ gloire: "respect", honte: "larmes", neutre: "rage" } as const)[y.fait.ton])}<div><b style="--w:${em(manchette(y))}">${manchette(y)}</b><span>${surligne(y, retire(y) ? "Article retiré" : y.bref)}</span></div>`)).join("")}</div>`;
}

function pagesDimanche(d: Podium): string[] {
  const [un, deux, trois] = d.places;
  const total = (x: Podium["places"][number]) => x.victoires + 3 * x.records;
  const scene = { decor: "podium", gens: [deux && { figurine: joueur(deux.qui).figurine, attitude: "moqueur", place: 1 }, trois && { figurine: joueur(trois.qui).figurine, attitude: "larmes", place: 2 }, un && { figurine: joueur(un.qui).figurine, attitude: "victoire", place: 0 }].filter(Boolean) as Place["gens"] };
  const roi = nom(un.qui);
  const mots = (x: Podium["places"][number]) => [x.victoires ? `${x.victoires} victoire${x.victoires > 1 ? "s" : ""}` : "", x.records ? `${x.records} record${x.records > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ");
  return [
    `<div class="une-photo podium"><div ${cadre(scene)}>${fond("podium")}</div></div>${mat()}<div class="une-photo dessus podium"><div ${cadre(scene)}>${gens(scene)}</div></div>
     <div class="art une-titre"><div class="gros">${bandeau("Le numéro du dimanche")}<h2 class="manchette" style="--w:${em(court(un.qui))}">${court(un.qui)}</h2></div><h3>Sept jours, trois marches, et ${roi.le} tout en haut</h3></div>
     <div class="appels">${d.places.map((x, i) => `<article class="art"><button class="toucher" data-profil="${x.qui}" aria-label="La fiche ${echapper(nom(x.qui).du)}"></button>${tete(joueur(x.qui).figurine, (["respect", "malin", "larmes"] as const)[i])}<div><b style="--w:3">${total(x)} pts</b><span>${mots(x)}</span></div></article>`).join("")}</div>`,
    `${tetiere("La personne de la semaine", 2)}<div class="contenu heros"><div class="pose"><img src="images/corps/${joueur(un.qui).figurine}-fier.webp" alt=""></div><h2 class="manchette" style="--w:${em(`${total(un)} points`)}">${total(un)} points</h2><h3>${roi.Le} : ${mots(un)} en sept jours</h3><div class="corps"><p>Une victoire vaut un point, un record du site en vaut trois. ${deux ? `${nom(deux.qui).Le} suit à ${total(un) - total(deux)} point${total(un) - total(deux) > 1 ? "s" : ""}.` : ""}</p></div>${d.duel ? `<section class="affiches"><h2>L'affiche de la semaine</h2><ul>${duelHTML(d.duel)}</ul></section>` : ""}</div>`,
    `${tetiere("Ce qu'on retiendra", 3)}<div class="contenu retenir">${d.articles[0] ? grand(d.articles[0]) : ""}<div class="bas">${d.articles.slice(1, 4).map(petitArt).join("")}</div></div>`,
  ];
}

// ——— La bande autour du journal : depuis ta dernière visite ———
const VISITES: Record<number, string> = { 0: "tout à l'heure", 1: "hier", 3: "trois jours", 7: "une semaine" };
const coupureHTML = (x: Article) => ouvrir(x, `${photo(x, true)}<div class="texte">${surMoi(x) ? `<b class="toi">Tu es dedans</b>` : ""}<h3>${titreArticle(x)}</h3>${grappe(x)}</div>`, "coupure");
function bande() {
  const ancien = s.recul || dimanche;
  const l = ancien ? tousArticles().slice(0, 5) : numero.articles.filter((x) => nouveaux.has(x.id)).sort((a, b) => Number(surMoi(b)) - Number(surMoi(a)) || b.fait.poids - a.fait.poids);
  if (ancien) return `<div class="bande"><h2>${dateLongue(numero.jour).replace(/^./, (c) => c.toUpperCase())}</h2><p class="resume">Au sommaire de ce numéro.</p><ul>${l.map((x) => `<li>${coupureHTML(x)}</li>`).join("")}</ul></div>`;
  const moi = l.filter(surMoi).length;
  const quand = s.visite === 1 ? "Depuis hier" : s.visite ? `Depuis ${VISITES[s.visite]}` : "Depuis ta dernière visite";
  return `<div class="bande"><h2>${quand}</h2>${l.length ? `<p class="resume"><mark>${l.length} nouvelle${l.length > 1 ? "s" : ""}</mark>${moi ? ` ${moi === 1 ? "dont une" : `dont ${moi}`} sur toi` : " et rien sur toi"}</p><ul>${l.slice(0, 5).map((x) => `<li>${coupureHTML(x)}</li>`).join("")}</ul>` : `<p class="resume">${numero.articles.every((x) => CALMES.has(x.fait.type)) ? "Rien de neuf : la rédaction a ouvert ses tiroirs." : "Tu as tout lu."}</p>`}</div>`;
}
const finDuJournal = () => `<div class="bande fin"><h2>C'est tout pour aujourd'hui</h2><p class="resume">Les anciens numéros t'attendent au kiosque.</p><button class="bouton second" data-ouvrir="kiosque"><img class="jouet" src="images/decors/objet-journal.webp" alt="">Aller au kiosque</button></div>`;

// ——— Des phrases entières : dans une petite place, on enlève les phrases de trop, on ne coupe jamais au milieu ———
function tenir(dans: ParentNode) {
  for (const e of dans.querySelectorAll<HTMLElement>(".page :is(.corps,.petit>.texte>p):not(:has(.noirci))")) {
    const deborde = () => e.scrollHeight > e.clientHeight + 2;
    if (!e.clientHeight || !deborde()) continue;
    const phrases = e.innerText.trim().split(/(?<=[.!?])\s+/);
    for (let n = phrases.length - 1; n > 0; n--) { e.textContent = phrases.slice(0, n).join(" "); if (!deborde()) break; }
    if (!deborde()) continue;
    // Même la première est trop longue : la plus longue qui tient, sinon rien. Le titre suffit.
    const seule = [...phrases].sort((a, b) => b.length - a.length).find((p) => { e.textContent = p; return !deborde(); });
    if (!seule) e.hidden = true;
  }
}

// ——— Le livre : une page à la fois au téléphone, deux sur ordinateur ———
let planches: string[] = [];
const nbVues = () => (large() ? Math.floor(planches.length / 2) + 1 : planches.length);
const feuille = (html: string | null, c = "", i = 0) => html === null ? "" : `<section class="page p${i} ${c}">${html}</section>`;
/** Ce qu'on voit à gauche et à droite d'une vue d'ordinateur. */
const cotes = (v: number): [string, string] => [
  v === 0 ? bande() : feuille(planches[2 * v - 1], "", 2 * v),
  2 * v < planches.length ? feuille(planches[2 * v], "", 2 * v + 1) : planches.length > 1 ? finDuJournal() : "",
];
function dessiner() {
  planches = pages();
  s.page = Math.min(s.page, nbVues() - 1);
  poser(s.page);
  const n = numero.articles.filter((x) => nouveaux.has(x.id)).length;
  $("#nouveau").textContent = String(n);
  $("#nouveau").hidden = !n;
  $<HTMLImageElement>("#ma-tete").src = `images/portraits/${joueur(s.moi).figurine}.webp`;
  barre();
  prechauffer();
  if (!s.recul) plier2();
}
/** Les images des autres pages arrivent d'avance : une page qui tourne n'est jamais vide. */
const chaudes = new Map<string, HTMLImageElement>();
function prechauffer() {
  for (const [, src] of planches.join("").matchAll(/src="([^"]+)"/g)) if (!chaudes.has(src)) {
    const i = new Image();
    i.src = src;
    i.decode().catch(() => {});
    chaudes.set(src, i);
  }
}
function poser(v: number) {
  const livre = $("#livre");
  livre.className = large() ? "double" : "simple";
  if (large()) {
    const [g, d] = cotes(v);
    livre.innerHTML = `<div class="cote gauche">${g}</div><div class="cote droite">${d}</div>`;
  } else livre.innerHTML = `<div class="cote droite">${feuille(planches[v], "", v + 1)}</div>`;
  tenir(livre);
}
function barre() {
  const n = nbVues();
  const l = large() ? Array.from({ length: n }, (_, v) => (v === 0 ? "Une" : `${2 * v}${2 * v < planches.length ? `-${2 * v + 1}` : ""}`)) : planches.map((_, i) => String(i + 1));
  $("#points").innerHTML = l.map((t, i) => `<button data-page="${i}" ${i === s.page ? 'aria-current="page"' : ""} aria-label="Page ${t}">${t}</button>`).join("");
  $<HTMLButtonElement>("#avant").disabled = s.page === 0;
  $<HTMLButtonElement>("#apres").disabled = s.page >= n - 1;
  $("#kiosque-retour").hidden = !(s.recul || s.dimanche);
  document.body.classList.toggle("ancien", !!(s.recul || s.dimanche));
}

// ——— Sur l'accueil : le journal du jour dépasse. Le badge ne compte que les vraies nouvelles. ———
const plie = $("#plie");
function plier2() {
  const n = numero.articles.filter((x) => nouveaux.has(x.id)).length;
  plie.hidden = false;
  $(".mini", plie).innerHTML = `<section class="page p1">${pageUne(true)}</section>`;
  tenir($(".mini", plie));
  $("#plie-nouveau").textContent = String(n);
  $("#plie-nouveau").hidden = !n;
  tailler();
}
const tailler = () => plie.style.setProperty("--z", String(plie.offsetWidth / 420));
const lecture = () => document.body.classList.contains("lecture");
/** Le journal quitte l'accueil en tournant et s'ouvre en grand. */
function deplier() {
  const de = plie.getBoundingClientRect();
  document.body.classList.add("lecture");
  const droite = $("#livre .droite");
  if (calme() || !de.width) return;
  const a = droite.getBoundingClientRect();
  const [x, y] = [de.left + de.width / 2 - (a.left + a.width / 2), de.top + de.height / 2 - (a.top + a.height / 2)];
  droite.animate([{ transform: `translate(${x}px,${y}px) rotate(-6deg) scale(${plie.offsetWidth / a.width})` }, { transform: `translate(${x * 0.3}px,${y * 0.3 - 40}px) rotate(300deg) scale(.7)`, offset: 0.55 }, { transform: "rotate(364deg) scale(1.03)", offset: 0.85 }, { transform: "rotate(360deg)" }], { duration: 900, easing: "cubic-bezier(.3,.6,.3,1)" });
  $(".gauche .bande")?.animate([{ opacity: 0, transform: "translateX(-40px)" }, { opacity: 0, transform: "translateX(-40px)", offset: 0.5 }, {}], { duration: 1300, easing: "ease-out" });
}
function refermer() {
  if (s.recul || s.dimanche || s.page) { Object.assign(s, { recul: 0, dimanche: false, page: 0 }); calculer(); dessiner(); }
  document.body.classList.remove("lecture");
  tailler();
}

type Tour = { feuille: HTMLElement; sens: 1 | -1; vers: number };
let tour: Tour | null = null;
const DEMI = () => (large() ? 180 : 105);
/** Prépare la feuille qui tourne : dessous, la page d'arrivée ; dessus, une feuille à deux faces. */
function lever(sens: 1 | -1): Tour | null {
  const vers = s.page + sens;
  if (tour || vers < 0 || vers >= nbVues()) return null;
  const livre = $("#livre");
  const f = document.createElement("div");
  f.className = `feuille ${sens > 0 ? "avance" : "recule"}`;
  if (large()) {
    const [ag, ad] = cotes(s.page);
    const [vg, vd] = cotes(vers);
    $(".gauche", livre).innerHTML = sens > 0 ? ag : vg;
    $(".droite", livre).innerHTML = sens > 0 ? vd : ad;
    f.innerHTML = `<div class="face recto">${sens > 0 ? ad : vd}</div><div class="face verso">${sens > 0 ? vg : ag}</div>`;
  } else {
    $(".droite", livre).innerHTML = feuille(planches[sens > 0 ? vers : s.page], "", (sens > 0 ? vers : s.page) + 1);
    f.innerHTML = `<div class="face recto">${feuille(planches[sens > 0 ? s.page : vers], "", (sens > 0 ? s.page : vers) + 1)}</div><div class="face verso papier"></div>`;
  }
  livre.append(f);
  tenir(livre);
  tour = { feuille: f, sens, vers };
  plier(0);
  return tour;
}
/** `p` : de 0 (rien n'a bougé) à 1 (page tournée). */
function plier(p: number) {
  if (!tour) return;
  const a = (tour.sens > 0 ? p : 1 - p) * DEMI();
  tour.feuille.style.transform = `rotateY(${-a}deg)`;
  tour.feuille.style.setProperty("--pli", String(Math.sin((a / 180) * Math.PI)));
}
function lacher(p: number, garde: boolean) {
  if (!tour) return;
  const t = tour;
  const debut = performance.now();
  const duree = calme() ? 1 : 620 * Math.max(0.25, garde ? 1 - p : p);
  const pas = (m: number) => {
    const k = Math.min(1, (m - debut) / duree);
    const e = 1 - (1 - k) ** 3;
    plier(garde ? p + (1 - p) * e : p * (1 - e));
    if (k < 1) return void requestAnimationFrame(pas);
    if (garde) s.page = t.vers;
    tour = null;
    poser(s.page);
    barre();
  };
  requestAnimationFrame(pas);
}
function aller(vers: number) {
  if (vers === s.page || tour) return;
  const sens = vers > s.page ? 1 : -1;
  // Loin : on saute les pages du milieu, une seule feuille tourne.
  s.page = vers - sens;
  if (lever(sens)) lacher(0, true);
}

// ——— L'arrivée du journal : il tourne sur lui-même et se pose ———
function arriver() {
  const l = $("#livre");
  document.body.classList.add("lecture");
  if (calme()) return;
  l.classList.add("vole");
  $(".gauche .bande")?.animate([{ opacity: 0, transform: "translateX(-40px)" }, { opacity: 0, transform: "translateX(-40px)", offset: 0.6 }, {}], { duration: 1500, easing: "ease-out" });
  $(".droite", l).animate([{ transform: "translateZ(-2600px) rotate(-1080deg)", opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: "translateZ(60px) rotate(8deg)", offset: 0.82 }, { transform: "none" }], { duration: 1250, easing: "cubic-bezier(.25,.7,.3,1)" }).finished.then(() => l.classList.remove("vole"), () => {});
}

// ——— La coupure : un article découpé, en grand ———
let lu: Article | null = null;
const tousArticles = () => (dimanche ? [...dimanche.articles] : numero.articles);
function lire(id: string) {
  const x = tousArticles().find((y) => y.id === id) ?? null;
  if (!x) return;
  lu = x;
  const f = $<HTMLDialogElement>("#coupure");
  const qui = x.fait.qui;
  const retireur = retire(x);
  const mienne = social.reactions[x.id]?.[s.moi];
  const rep = qui.map((q) => [q, reponseDe(x, q)] as const);
  // Au téléphone, on réagit juste sous le texte ; sur ordinateur, sous la photo, et le reste suit dans la colonne du texte.
  const apres = `${retireur ? "" : `<p class="legende">${x.legende}</p>`}
      <div class="pied">${signature(x)}<span class="gens-cites">${qui.map((q) => `<button class="puce" data-profil="${q}">${tete(joueur(q).figurine)}${court(q)}</button>`).join("")}</span></div>
      ${retireur ? (retireur === s.moi ? `<button class="bouton second petit" data-remettre>Remettre l'article</button>` : "") : `
      ${qui.length ? `<section class="reponses"><h4>Droit de réponse</h4>${rep.map(([q, t]) => t ? `<blockquote>${tete(joueur(q).figurine, x.fait.ton === "honte" && q === qui[0] ? "rage" : "malin")}<p><b>${court(q)}</b>« ${echapper(t)} »</p>${q === s.moi ? `<button class="bouton texte petit" data-effacer>Effacer</button>` : ""}</blockquote>` : q === s.moi ? `<form id="repondre">${tete(joueur(q).figurine, "rage")}<label class="cache" for="reponse">Ta réponse, 90 lettres au plus</label><input id="reponse" class="champ" maxlength="90" placeholder="Ta version, en une ligne" autocomplete="off"><button class="bouton second">Publier</button></form>` : `<p class="muet">${nom(q).Le} n'a pas encore répondu.</p>`).join("")}</section>` : ""}`}`;
  $(".dedans", f).innerHTML = `
    ${photo(x)}
    <div class="texte">
      <h2 class="manchette" style="--w:${em(manchette(x))}">${manchette(x)}</h2>
      <h3>${titreArticle(x)}</h3>
      <div class="corps">${corps(x)}</div>
      ${large() ? apres : ""}
    </div>
    <section class="reagir"><div class="deja">${reactions(x).map(([q, r]) => `<span class="${q === s.moi ? "moi" : ""}" title="${court(q)} : ${REACTIONS[r]}">${tete(joueur(q).figurine, r)}<small>${court(q)}</small></span>`).join("") || "<p>Personne n'a encore réagi.</p>"}</div>
      <button class="bouton" id="ouvrir-reactions" aria-expanded="false" aria-controls="choix-reactions">${mienne ? "Changer de tête" : "Réagir"}</button>
      <div id="choix-reactions" hidden>${(Object.entries(REACTIONS) as [Reaction, string][]).map(([r, t]) => `<button data-reagir="${r}" aria-pressed="${mienne === r}">${tete(joueur(s.moi).figurine, r)}<span>${t}</span></button>`).join("")}</div>
    </section>
    ${large() ? "" : `<div class="texte apres">${apres}</div>`}
    <div class="outils">${retireur ? "" : `<button class="bouton texte petit" data-image>${icone("image")}Garder l'image</button>`}${qui.includes(s.moi) && !retireur ? `<button class="bouton texte petit" data-retirer>Retirer cet article</button>` : ""}</div>`;
  if (!f.open) f.showModal();
  f.scrollTop = 0;
}

// ——— La fiche d'un membre ———
function profil(id: string) {
  const j = joueur(id);
  const n = nomDe(j);
  const f = $<HTMLDialogElement>("#fiche");
  const face = lignesDuels(archives, fin(), 99).find((d) => (d.a === id && d.b === s.moi) || (d.b === id && d.a === s.moi));
  const [lui, toi] = face ? (face.a === id ? [face.va, face.vb] : [face.vb, face.va]) : [0, 0];
  const recs = lignesRecords(archives, fin()).filter((r) => r.qui === id);
  const temps = meteo(archives, fin()).find((m) => m.qui === id);
  const cote = cours(archives, fin()).find((v) => v.figurine === j.figurine);
  const deLui = tousArticles().filter((x) => x.fait.qui.includes(id));
  const niveau = 3 + (hasard(id) % 15);
  const pose = !temps || temps.temps === "nuages" ? "moqueur" : temps.temps === "soleil" ? "victoire" : temps.temps === "eclaircies" ? "fier" : temps.temps === "averses" ? "larmes" : "rage";
  $(".dedans", f).innerHTML = `<nav class="membres" aria-label="Les membres">${archives.joueurs.map((x) => `<button data-profil="${x.id}" ${x.id === id ? 'aria-current="true"' : ""} aria-label="${surnomDe(x.figurine)}">${tete(x.figurine)}</button>`).join("")}</nav>
    <div class="portrait"><img src="images/corps/${j.figurine}-${pose}.webp" alt=""></div>
    <div class="cote-fiche"><h2>${surnomDe(j.figurine)}</h2><p class="niveau">Niveau ${niveau}, ${titreDe(niveau).toLowerCase()}</p>
    ${id === s.moi ? "" : `<section><h3>Face à toi</h3>${face ? `<div class="corde"><span>${lui}</span><div class="bras"><i style="flex:${lui || 0.15}"></i><i style="flex:${toi || 0.15}"></i></div><span>${toi}</span></div><p class="suite">${lui > toi ? `${n.Le} mène.` : lui < toi ? "Tu mènes." : "Égalité parfaite."}<span role="img" aria-label="Tes dernières parties, de la plus ancienne à la plus récente">${face.derniers.map((x) => ((x === "a") === (face.a === s.moi) ? `<b class="v">V</b>` : "<b>D</b>")).join("")}</span></p>` : `<p>Aucune partie l'un contre l'autre pour l'instant.</p>`}</section>`}
    <section class="cases"><div>${temps ? temps3D(temps) : ""}<b>${temps ? temps.texte : "Aucun bulletin"}</b></div><div>${cote ? `${courbe(cote.histoire)}<b>En ${cote.rang} à la Bourse</b>` : ""}</div></section>
    ${recs.length ? `<section><h3>Records tenus</h3><ul class="tenus">${recs.map((r) => `<li><span>${JEUX[r.jeu].nom}</span><b>${r.valeur}</b></li>`).join("")}</ul></section>` : ""}
    ${deLui.length ? `<section><h3>Dans le journal</h3><ul class="siens">${deLui.slice(0, 3).map((x) => `<li>${ouvrir(x, `${photo(x, true)}<h4>${titreArticle(x)}</h4>`)}</li>`).join("")}</ul></section>` : ""}
    ${id === s.moi ? "" : `<button class="bouton" data-defier="${id}">Défier ${n.le}</button>`}</div>`;
  if (!f.open) f.showModal();
  f.scrollTop = 0;
  $("[aria-current=true]", f)?.scrollIntoView({ inline: "center", block: "nearest" });
}

// ——— Le kiosque ———
function kiosque() {
  const f = $<HTMLDialogElement>("#kiosque");
  const tel = innerWidth / innerHeight < 0.9;
  const d = decors[tel ? "kiosque-tel" : "kiosque"];
  const nums = [0, 1, 2, 3, 4, 5].map((k) => ({ k, ed: parus.at(-1 - k)! }));
  const memoire = numero;
  $(".dedans", f).innerHTML = `<img class="flou" src="images/decors/${tel ? "kiosque-tel" : "kiosque"}.webp" alt=""><div class="etal ${tel ? "tel" : ""}"><img class="mur" src="images/decors/${tel ? "kiosque-tel" : "kiosque"}.webp" alt="">${nums.map(({ k, ed }, i) => {
    const [x, y, l, h] = d.emplacements[i];
    const dim = new Date(MAINTENANT - k * JOUR).getUTCDay() === 0;
    numero = ed;
    const page = dim ? pagesDimanche(leDimanche(k))[0] : pageUne(true, ed);
    return `<div class="casier" style="left:${x * 100}%;top:${y * 100}%;width:${l * 100}%;height:${h * 100}%"><span class="mini" inert><section class="page p1">${page}</section></span><button class="toucher" data-numero="${k}" data-dimanche="${dim ? 1 : ""}" aria-label="Le numéro du ${dateLongue(ed.jour)}${dim ? ", numéro du dimanche" : ""}"></button></div>`;
  }).join("")}</div>`;
  numero = memoire;
  if (!f.open) f.showModal();
  tenir($(".dedans", f));
  // Les six numéros tiennent toujours à l'écran ; le décor remplit le reste.
  const etal = $(".etal", f);
  const [cl, ch, ratio] = [f.clientWidth, f.clientHeight, tel ? 0.6 : 4 / 3];
  const e = d.emplacements;
  const [x0, x1, y0, y1] = [e[0][0] - 0.03, e[5][0] + e[5][2] + 0.03, e[0][1] - 0.07, e[5][1] + e[5][3] + 0.03];
  const l = Math.min(Math.max(cl, ch * ratio), cl / (x1 - x0), (ch / (y1 - y0)) * ratio);
  const caler = (dispo: number, taille: number, milieu: number) => (taille <= dispo ? (dispo - taille) / 2 : Math.min(0, Math.max(dispo - taille, dispo / 2 - milieu * taille)));
  etal.style.cssText = `width:${l}px;left:${caler(cl, l, 0.5)}px;top:${caler(ch, l / ratio, (y0 + y1) / 2)}px`;
  for (const c of f.querySelectorAll<HTMLElement>(".casier")) c.style.setProperty("--z", String(c.offsetWidth / 420));
}

// ——— L'image à garder ———
const charger = (src: string) => new Promise<HTMLImageElement>((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = src; });
async function image(x: Article) {
  const [L, H] = [1080, 1350];
  const c = document.createElement("canvas");
  c.width = L; c.height = H;
  const g = c.getContext("2d")!;
  await Promise.all(["800 100px Manchette", "800 100px Gothique", "600 40px Geologica"].map((p) => document.fonts.load(p, "Aé")));
  g.fillStyle = "#f8d0d5"; g.fillRect(0, 0, L, H);
  const d = decors[x.photo.decor as keyof typeof decors] as { taille: number; places: number[][]; devant: string | null };
  const [sy, sh] = [150, 830];
  const sw = (sh * 4) / 3, sx = (L - sw) / 2;
  g.save(); g.beginPath(); g.rect(0, sy, L, sh); g.clip();
  g.drawImage(await charger(`images/decors/${x.photo.decor}.webp`), sx, sy, sw, sh);
  g.restore();
  const ecrire = (t: string, y: number, taille: number, police: string, couleur: string, large = L - 90) => { do g.font = `800 ${taille}px ${police}`; while (g.measureText(t).width > large && --taille > 20); g.fillStyle = couleur; g.textAlign = "center"; g.fillText(t, L / 2, y); return taille; };
  ecrire(TITRES[s.titre], 176, 190, "Gothique", "#1a1420");
  g.save(); g.beginPath(); g.rect(0, 0, L, sy + sh); g.clip();
  const h = (d.taille / 0.5614) * sh;
  for (const p of x.photo.gens) {
    const [px, py] = d.places[p.place];
    const [cx, cy] = [sx + px * sw, sy + py * sh];
    const o = g.createRadialGradient(0, 0, 0, 0, 0, 100); o.addColorStop(0, "#1a142099"); o.addColorStop(1, "#1a142000");
    g.save(); g.translate(cx, cy); g.scale(1.2, 0.2); g.fillStyle = o; g.fillRect(-100, -100, 200, 200); g.restore();
    g.drawImage(await charger(`images/corps/${p.figurine}-${p.attitude}.webp`), cx - (h * 0.75) / 2, cy - h * 0.815, h * 0.75, h);
  }
  if (d.devant) g.drawImage(await charger(`images/decors/${d.devant}`), sx, sy, sw, sh);
  g.restore();
  g.fillStyle = "#f8d0d5"; g.fillRect(0, 930, L, H - 930);
  const t = ecrire(x.manchette.toUpperCase(), 1116, 270, "Manchette", "#1a1420");
  g.font = "600 46px Geologica"; g.fillStyle = "#1a1420";
  const lignes: string[] = [""];
  for (const m of x.titre.split(" ")) { const e = `${lignes.at(-1)} ${m}`.trim(); if (g.measureText(e).width > L - 140) lignes.push(m); else lignes[lignes.length - 1] = e; }
  lignes.slice(0, 3).forEach((l, i) => g.fillText(l, L / 2, 1186 + (t < 120 ? -20 : 0) + i * 56));
  g.font = "400 28px Geologica"; g.fillText(`${dateLongue(numero.jour)}, n° ${numero.numero}`, L / 2, H - 28);
  const f = $<HTMLDialogElement>("#image");
  const url = c.toDataURL("image/jpeg", 0.92);
  $(".dedans", f).innerHTML = `<img src="${url}" alt="La une : ${echapper(x.titre)}"><p>Appuie longtemps sur l'image, ou clic droit, pour l'enregistrer.</p>`;
  f.showModal();
}

// ——— Essayer : ce qui n'existe que dans la maquette ———
const autres = (n: number) => archives.joueurs.filter((j) => j.id !== s.moi)[n].id;
let compteur = 0;
const instant = () => MAINTENANT - 1000 + ++compteur;
const seul = (jeu: Partie["jeu"], qui: string, score: number, points?: number): Partie => ({ id: `e${compteur}`, jeu, le: instant(), joueurs: [{ qui, score, rang: null, gagnant: null }], ...(points ? { resultat: { points } } : {}) });
const duel = (g: string, p: string, pour: number, contre: number, remontee?: number): Partie => ({ id: `d${compteur}`, jeu: "lucarne", le: instant(), joueurs: [{ qui: g, score: pour, rang: 1, gagnant: true }, { qui: p, score: contre, rang: 2, gagnant: false }], ...(remontee ? { resultat: { remontee } } : {}) });
const EVENEMENTS: { id: string; nom: () => string; faire: () => Partie[] }[] = [
  { id: "record", nom: () => `Tu prends le record des Neuf vies`, faire: () => { const r = lignesRecords(archives, fin()).find((x) => x.jeu === "neuf"); const v = Math.max(...archives.parties.filter((p) => p.jeu === "neuf").map((p) => p.joueurs[0].score ?? 0)); return r?.qui === s.moi ? [seul("neuf", autres(2), v + 9)] : [seul("neuf", s.moi, v + 7)]; } },
  { id: "raclee", nom: () => `${nom(autres(1)).Le} te bat 9 à 0`, faire: () => [duel(autres(1), s.moi, 9, 0)] },
  { id: "remontee", nom: () => `Tu remontes 4 buts ${nom(autres(4)).au}`, faire: () => [duel(s.moi, autres(4), 5, 4, 4)] },
  { id: "serie", nom: () => `${nom(autres(6)).Le} enchaîne cinq victoires`, faire: () => [0, 2, 3, 5, 7].map((k) => duel(autres(6), autres(k), 4, 2)) },
];
function provoquer(id: string) {
  const e = EVENEMENTS.find((x) => x.id === id)!;
  s.calme = ""; s.recul = 0; s.dimanche = false; s.speciale = true; s.page = 0;
  calculer();
  s.ajouts = e.faire();
  calculer();
  // Le numéro spécial s'ouvre sur ce qui vient d'arriver : le fait le plus fort parmi les derniers.
  dessiner(); essais(); arriver();
}
function essais() {
  $("#essais .dedans").innerHTML = `<section><h3>Lire en tant que</h3><div class="membres">${FIGURINES.map((f) => `<button data-moi="${f}" aria-pressed="${f === s.moi}" aria-label="${surnomDe(f)}">${tete(f)}</button>`).join("")}</div></section>
    <section><h3>Ma dernière visite</h3><div class="cartouche">${[0, 1, 3, 7].map((v) => `<button data-visite="${v}" aria-pressed="${v === s.visite}">${v === 0 ? "Tout lu" : v === 1 ? "Hier" : v === 3 ? "3 jours" : "1 semaine"}</button>`).join("")}</div></section>
    <section><h3>Provoquer une édition spéciale</h3><div class="liste">${EVENEMENTS.map((e) => `<button class="bouton second" data-evenement="${e.id}">${e.nom()}</button>`).join("")}</div></section>
    <section><h3>Changer d'histoire</h3><div class="liste"><button class="bouton second" data-graine>Une autre semaine d'amis inventés</button><button class="bouton second" data-calme="une" aria-pressed="${s.calme === "une"}">Un jour avec une seule partie</button><button class="bouton second" data-calme="aucune" aria-pressed="${s.calme === "aucune"}">Cinq jours sans partie</button><button class="bouton second" data-calme="premier" aria-pressed="${s.calme === "premier"}">Le tout premier numéro</button></div></section>
    <section><h3>Le nom du journal</h3><div class="liste noms">${TITRES.map((t, i) => `<button data-titre="${i}" aria-pressed="${i === s.titre}">${t}</button>`).join("")}</div></section>`;
}

// ——— Les gestes ———
const fermer = (q: string) => $<HTMLDialogElement>(q).close();
document.addEventListener("click", (ev) => {
  const c = (ev.target as Element).closest<HTMLElement>("[data-lire],[data-profil],[data-page],[data-numero],[data-reagir],[data-moi],[data-visite],[data-evenement],[data-graine],[data-calme],[data-titre],[data-ouvrir],[data-fermer],[data-retirer],[data-remettre],[data-effacer],[data-image],[data-defier],#plie,#refermer,#ouvrir-reactions,#avant,#apres,#kiosque-retour");
  if (ev.target instanceof HTMLDialogElement) return ev.target.close();
  // L'accueil n'est qu'une image dans la maquette : tout doigt posé ailleurs montre le journal.
  if (!c && !lecture() && !plie.hidden) { plie.classList.remove("saute"); void plie.offsetWidth; plie.classList.add("saute"); }
  if (!c || c.closest("[inert]")) return;
  const d = c.dataset;
  if (c.id === "plie") return deplier();
  if (c.id === "refermer") return refermer();
  if (c.id === "avant") return aller(s.page - 1);
  if (c.id === "apres") return aller(s.page + 1);
  if (c.id === "kiosque-retour") { s.recul = 0; s.dimanche = false; s.page = 0; calculer(); dessiner(); return arriver(); }
  if (c.id === "ouvrir-reactions") { const b = $("#choix-reactions"); b.hidden = !b.hidden; c.setAttribute("aria-expanded", String(!b.hidden)); if (!b.hidden) b.scrollIntoView({ block: "nearest", behavior: calme() ? "auto" : "smooth" }); return; }
  if (d.fermer !== undefined) return void c.closest("dialog")?.close();
  if (d.lire) { if ($<HTMLDialogElement>("#fiche").open) fermer("#fiche"); return lire(d.lire); }
  if (d.profil) { if ($<HTMLDialogElement>("#coupure").open) fermer("#coupure"); return profil(d.profil); }
  if (d.page) return aller(Number(d.page));
  if (d.ouvrir === "kiosque") return kiosque();
  if (d.ouvrir === "nouvelles") { const f = $<HTMLDialogElement>("#nouvelles"); $(".dedans", f).innerHTML = bande(); return f.showModal(); }
  if (d.ouvrir === "essais") { essais(); return void $<HTMLDialogElement>("#essais").showModal(); }
  if (d.numero) { s.recul = Number(d.numero); s.dimanche = !!d.dimanche; s.page = 0; if (s.recul) s.speciale = false; calculer(); fermer("#kiosque"); dessiner(); return arriver(); }
  if (lu && d.reagir) { (social.reactions[lu.id] ??= {})[s.moi] = d.reagir as Reaction; garder(); lire(lu.id); $(".deja .moi")?.classList.add("pose"); return poser(s.page); }
  if (lu && d.retirer !== undefined) { social.retraits[lu.id] = s.moi; garder(); lire(lu.id); return poser2(); }
  if (lu && d.remettre !== undefined) { delete social.retraits[lu.id]; garder(); lire(lu.id); return poser2(); }
  if (lu && d.effacer !== undefined) { (social.reponses[lu.id] ??= {})[s.moi] = ""; delete social.reponses[lu.id][s.moi]; garder(); return lire(lu.id); }
  if (lu && d.image !== undefined) return void image(lu);
  if (d.defier) { c.textContent = "Défi envoyé"; (c as HTMLButtonElement).disabled = true; return; }
  if (d.moi) { s.moi = d.moi; calculer(); dessiner(); return essais(); }
  if (d.visite) { s.visite = Number(d.visite); calculer(); dessiner(); return essais(); }
  if (d.titre) { s.titre = Number(d.titre); dessiner(); return essais(); }
  if (d.evenement) { fermer("#essais"); return provoquer(d.evenement); }
  if (d.graine !== undefined) { s.graine = (s.graine + 1) % GRAINES.length; Object.assign(s, { ajouts: [], speciale: false, calme: "", recul: 0, dimanche: false, page: 0 }); fermer("#essais"); calculer(); dessiner(); return refermer(); }
  if (d.calme !== undefined) { s.calme = s.calme === d.calme ? "" : (d.calme as Etat["calme"]); Object.assign(s, { ajouts: [], speciale: false, recul: 0, dimanche: false, page: 0 }); if ($<HTMLDialogElement>("#essais").open) fermer("#essais"); calculer(); dessiner(); return refermer(); }
});
const poser2 = () => { planches = pages(); poser(s.page); };
document.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const t = $<HTMLInputElement>("#reponse").value.trim();
  if (!lu || !t) return;
  (social.reponses[lu.id] ??= {})[s.moi] = t;
  garder();
  lire(lu.id);
});
document.addEventListener("keydown", (ev) => {
  if (document.querySelector("dialog[open]") || !lecture()) return;
  if (ev.key === "Escape") refermer();
  if (ev.key === "ArrowRight") aller(Math.min(nbVues() - 1, s.page + 1));
  if (ev.key === "ArrowLeft") aller(Math.max(0, s.page - 1));
});

// Le doigt tire la page ; elle suit, puis tombe d'un côté ou de l'autre.
{
  const zone = $("#livre");
  let x0 = 0, y0 = 0, suit = false, p = 0, id = -1;
  zone.addEventListener("pointerdown", (e) => { if (tour || (e.pointerType === "mouse" && e.button)) return; x0 = e.clientX; y0 = e.clientY; suit = false; p = 0; id = e.pointerId; });
  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0;
    if (!suit) {
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(e.clientY - y0) * 1.2) return;
      if (!lever(dx < 0 ? 1 : -1)) { id = -1; return; }
      suit = true;
      zone.setPointerCapture(id);
    }
    p = Math.max(0, Math.min(1, (tour!.sens > 0 ? -dx : dx) / (zone.clientWidth * 0.85)));
    plier(p);
  });
  const lache = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = -1;
    if (!suit) return;
    // Le clic qui suit le geste n'ouvre pas l'article sous le doigt ; celui d'après, si.
    const avaler = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
    addEventListener("click", avaler, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", avaler, { capture: true }), 60);
    lacher(p, p > 0.22 && e.type === "pointerup");
  };
  zone.addEventListener("pointerup", lache);
  zone.addEventListener("pointercancel", lache);
}
// Sur ordinateur, la photo de une bouge avec la souris : les figurines glissent devant le décor.
if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => {
  if (calme()) return;
  document.documentElement.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3));
}, { passive: true });
let etaitLarge = large();
addEventListener("resize", () => { tailler(); if (large() !== etaitLarge) { etaitLarge = large(); s.page = 0; } if (!tour) { poser(s.page); barre(); } });

await Promise.race([Promise.all(["800 100px Manchette", "800 100px Gothique"].map((p) => document.fonts.load(p, "Aé"))), new Promise((ok) => setTimeout(ok, 2500))]);
calculer();
dessiner();
// Pour les captures et les essais automatiques.
Object.assign(globalThis, { __journal: { s, calculer, dessiner, deplier, refermer, provoquer, lire, profil, kiosque, aller, image: () => image(numero.une!), articles: () => numero.articles, nombre } });
