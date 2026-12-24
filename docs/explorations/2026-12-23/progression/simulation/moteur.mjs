/**
 * Le moteur de la simulation : un groupe de joueurs fictifs vit une année sur le site, jour par jour.
 * Il tourne tel quel dans Node (mesurer.mjs, essais.mjs) et dans la page de la maquette. Le hasard part d'une graine :
 * la même graine redonne exactement la même année.
 *
 * « Aujourd'hui » n'est pas recopié : les règles arrivent du vrai fichier du site (src/lib/progression.ts et bazar.ts), par `site`.
 * « Proposition » ajoute par-dessus ce que décrit REGLES_PROPOSEES.
 */

/** Un hasard reproductible (mulberry32). */
export function hasard(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Les rythmes de jeu. HYPOTHÈSES, pas des mesures : les vraies données du site ne sont pas lues ici.
 * `semaine` : la chance de venir, du lundi au dimanche. `defis` : la chance de finir le facile, le varié, le corsé quand on vient.
 * `parties` : les parties d'une visite. `rattrape` : le nombre de tickets en attente que l'on a le temps de faire dans la même visite.
 */
export const RYTHMES = {
  quotidien: { nom: "Tous les jours", semaine: [0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 0.95], defis: [0.98, 0.95, 0.88], parties: [4, 9], rattrape: 3 },
  passage: { nom: "Une fois par semaine", semaine: [0.1, 0.1, 0.12, 0.1, 0.15, 0.2, 0.25], defis: [0.8, 0.5, 0.35], parties: [1, 3], rattrape: 1 },
  weekend: { nom: "Le week-end", semaine: [0.04, 0.04, 0.04, 0.06, 0.25, 0.8, 0.8], defis: [0.9, 0.75, 0.55], parties: [3, 7], rattrape: 2 },
  habitue: { nom: "Un soir sur deux", semaine: [0.5, 0.5, 0.55, 0.5, 0.55, 0.6, 0.65], defis: [0.92, 0.8, 0.6], parties: [2, 6], rattrape: 2 },
  pause: { nom: "Longue absence, puis retour", semaine: [0.6, 0.6, 0.6, 0.6, 0.6, 0.75, 0.75], defis: [0.92, 0.8, 0.6], parties: [2, 6], rattrape: 3, absences: [[25, 110], [200, 245]] },
  nouveau: { nom: "Arrivé au 4e mois", semaine: [0.5, 0.5, 0.55, 0.5, 0.55, 0.6, 0.65], defis: [0.88, 0.75, 0.55], parties: [2, 6], rattrape: 2, arrivee: 110 },
};

/** Le groupe simulé : neuf joueurs, des plus présents aux plus rares. */
export const GROUPE = ["quotidien", "quotidien", "habitue", "habitue", "weekend", "weekend", "passage", "pause", "nouveau"];

/** Les réglages de la proposition. Tout ce que la maquette laisse bouger est ici. */
export const REGLES_PROPOSEES = {
  /** Chaque défi paie, dans l'ordre facile, varié, corsé ; finir les trois donne le reste. Total d'une journée pleine : 25, comme aujourd'hui. */
  defi: [4, 5, 6],
  complete: 10,
  /** Les tickets des jours manqués attendent sur le pique-notes. */
  tickets: 3,
  /** La grande commande de la semaine : ce que gagne chaque participant à chacun des trois paliers. */
  grande: [10, 10, 15],
  /** Parties comptées par personne et par semaine. */
  plafondSemaine: 10,
  /** L'objectif suit le groupe : cette part de ses quatre dernières semaines. Un petit groupe a une petite caisse. */
  objectif: 0.9,
  /** Le Bazar : objets nouveaux par semaine, et le prix moyen d'un objet. */
  arrivages: 1,
  prix: 1,
  /** La statue du groupe : le nombre de semaines qu'elle demande si personne ne donne rien, et l'or versé pour chaque partie jouée. */
  statueSemaines: 8,
  orParPartie: 5,
  /** Les titres au-delà du niveau 15, et la part de Minax des niveaux. */
  titresJusqua: 60,
};

/** Les prix des arrivages : un petit, un moyen, un moyen, un gros, et de temps en temps une pièce rare. */
const GAMME = [60, 120, 180, 90, 240, 150, 80, 600];

/**
 * Les trois années que l'on compare, avec les vrais objets des équipes du Bazar et des loges (catalogues.json) :
 * le site d'aujourd'hui ; le même, avec tous ces objets en vente et rien d'autre de changé ; la proposition, qui en garde un pour chaque vendredi.
 */
export function scenarios(objets, regles = REGLES_PROPOSEES) {
  return {
    aujourdhui: { regles: null },
    objets: { regles: null, ajouts: objets },
    proposition: { regles, ajouts: objets.filter((o) => o.vendredi === undefined), file: objets.filter((o) => o.vendredi !== undefined).sort((a, b) => a.vendredi - b.vendredi) },
  };
}

const JOUR = 86_400_000;
const enJour = (t) => new Date(t).toISOString().slice(0, 10);

/**
 * Fait vivre une année à un groupe.
 * @param {{ site: any, regles?: object | null, groupe?: string[], jours?: number, graine?: number, depart?: string }} o
 *   `regles` null : le site d'aujourd'hui. `ajouts` : des objets en vente dès le premier jour, en plus de ceux du site.
 *   `file` : les objets qui arriveront au fil des vendredis, dans l'ordre ; sans elle, des arrivages inventés aux prix de GAMME.
 */
export function vivre({ site, regles = null, groupe = GROUPE, jours = 365, graine = 1, depart = "2027-01-04", ajouts = [], file = null }) {
  const R = regles;
  const t0 = Date.parse(`${depart}T00:00:00Z`);
  // Le hasard de chaque joueur est séparé : changer un réglage ne change pas ses jours de présence.
  const joueurs = groupe.map((id, i) => {
    const venir = hasard(graine * 7919 + i * 104729);
    const r = RYTHMES[id];
    return {
      id,
      r,
      venir,
      gout: hasard(graine * 31337 + i * 611953),
      xp: 0,
      minax: 0,
      verse: 0,
      gagne: 0,
      depense: 0,
      possedes: new Set(),
      tickets: [],
      semaineParties: 0,
      actif: -99,
      visites: 0,
      visitesNeuf: 0,
      jours: [],
      moments: [],
    };
  });
  const catalogue = site.OBJETS.map((o) => ({ id: o.id, prix: Math.round(o.prix * (R?.prix ?? 1)), jour: 0 }));
  for (const o of ajouts) catalogue.push({ id: o.id, prix: Math.round((o.prix * (R?.prix ?? 1)) / 5) * 5, jour: 0 });
  const socle = catalogue.length;
  const statues = [];
  let statue = R?.statueSemaines ? { ou: 0, cout: 0, debut: 0 } : null;
  const semaines = [];
  let recolte = 0;
  let nouveaux = 0;

  for (let j = 0; j < jours; j++) {
    const date = enJour(t0 + j * JOUR);
    const lundi = (new Date(t0 + j * JOUR).getUTCDay() + 6) % 7;
    if (R && lundi === 4) {
      // Le vendredi, l'arrivage. En dessous d'un par semaine, il ne vient pas toutes les semaines.
      nouveaux += R.arrivages;
      while (nouveaux >= 1) {
        nouveaux--;
        const n = catalogue.length - socle;
        const o = file ? file[n] : { id: `arrivage-${n}`, prix: GAMME[n % GAMME.length] };
        if (o) catalogue.push({ id: o.id, prix: Math.round((o.prix * R.prix) / 5) * 5, jour: j });
      }
    }
    for (const p of joueurs) {
      const arrivee = p.r.arrivee ?? 0;
      const h = p.venir;
      // Tous les tirages du jour sont faits d'avance, qu'il vienne ou non.
      const tirages = Array.from({ length: 24 }, h);
      if (j === arrivee) {
        p.minax += site.MINAX_BIENVENUE;
        p.gagne += site.MINAX_BIENVENUE;
        noter(p, j, "arrivee");
      }
      const absent = j < arrivee || p.r.absences?.some(([a, b]) => j >= a && j < b);
      const la = !absent && tirages[0] < p.r.semaine[lundi];
      const defis = site.defisDuJour(date);
      if (!la) {
        // Les plus récents restent ; au-delà, le plus vieux ticket tombe sans rien coûter.
        if (R?.tickets && j >= arrivee) p.tickets = [...p.tickets, defis].slice(-R.tickets);
      } else {
        p.visites++;
        p.actif = j;
        const avant = p.moments.length;
        const faits = defis.map((_, k) => tirages[1 + k] < p.r.defis[k]);
        crediter(p, defis, faits, j);
        if (R) {
          const gardes = p.tickets.splice(0, Math.min(p.r.rattrape, p.tickets.length));
          gardes.forEach((t, n) => {
            const f = t.map((_, k) => tirages[4 + n * 3 + k] < p.r.defis[k] * 0.85);
            crediter(p, t, f, j);
          });
        }
        const [a, b] = p.r.parties;
        const n = a + Math.floor(tirages[20] * (b - a + 1));
        if (R) {
          const comptees = Math.min(n, R.plafondSemaine - p.semaineParties);
          p.semaineParties += comptees;
          recolte += comptees;
        }
        acheter(p, j);
        if (p.moments.length > avant) p.visitesNeuf++;
      }
      p.jours.push({ xp: p.xp, minax: p.minax, objets: p.possedes.size, verse: p.verse });
    }
    if (R && lundi === 6) {
      // Le dimanche soir, on ouvre la caisse. L'objectif suit ce que le groupe fait d'habitude.
      const actifs = joueurs.filter((p) => j - p.actif < 14).length;
      const passees = semaines.slice(-4);
      const rythme = passees.length ? passees.reduce((s, x) => s + x.recolte, 0) / passees.length : actifs * 5;
      const but = Math.max(6, Math.round(rythme * R.objectif));
      const palier = Math.min(3, Math.floor((recolte / but) * 3));
      const gain = R.grande.slice(0, palier).reduce((x, y) => x + y, 0);
      for (const p of joueurs) {
        if (p.semaineParties > 0 && gain) {
          p.minax += gain;
          p.gagne += gain;
        }
        p.semaineParties = 0;
      }
      semaines.push({ jour: j, palier, recolte, but, actifs });
      if (statue) avancerStatue(j, rythme, recolte * R.orParPartie);
      recolte = 0;
    }
  }
  return { joueurs, catalogue, statues, statue, semaines, jours };

  function noter(p, jour, quoi, plus) {
    p.moments.push({ jour, quoi, ...plus });
  }

  function crediter(p, defis, faits, j) {
    const avant = site.niveauDe(p.xp).niveau;
    let gain = 0;
    defis.forEach((d, k) => {
      if (!faits[k]) return;
      p.xp += d.xp;
      if (R) gain += R.defi[k];
    });
    if (faits.every(Boolean)) gain += R ? R.complete : site.BONUS_COMMANDE;
    const apres = site.niveauDe(p.xp).niveau;
    for (let n = avant + 1; n <= apres; n++) {
      const c = site.cadeauDe(n);
      gain += c.minax;
      const titre = c.titre ?? (R && n % 5 === 0 && n <= R.titresJusqua ? `titre ${n}` : null);
      if (titre) noter(p, j, "titre", { titre, niveau: n });
    }
    p.minax += gain;
    p.gagne += gain;
  }

  /** Il a un objet en tête et économise pour lui ; s'il est trop loin, il en choisit un plus simple. */
  function acheter(p, j) {
    for (let tour = 0; tour < 4; tour++) {
      const libres = catalogue.filter((o) => !p.possedes.has(o.id));
      if (!libres.length) {
        if (!p.vide) noter(p, j, "vide");
        p.vide = true;
        break;
      }
      p.vide = false;
      const revenu = Math.max(3, p.gagne / Math.max(7, p.jours.length));
      if (!p.envie || p.possedes.has(p.envie.id)) {
        const proches = libres.filter((o) => o.prix <= p.minax + revenu * 30);
        const choix = proches.length ? proches : [...libres].sort((a, b) => a.prix - b.prix).slice(0, 2);
        p.envie = choix[Math.floor(p.gout() * choix.length)];
      }
      if (p.envie.prix > p.minax) break;
      p.minax -= p.envie.prix;
      p.depense += p.envie.prix;
      p.possedes.add(p.envie.id);
      noter(p, j, "objet", { objet: p.envie.id, prix: p.envie.prix });
    }
  }

  /** L'or vient d'abord des parties jouées. Personne n'est obligé de donner : ici, seul le surplus est versé. */
  function avancerStatue(j, rythme, or) {
    if (!statue.cout) statue = { ou: 0, cout: Math.max(150, Math.round(rythme * R.orParPartie * R.statueSemaines)), debut: j };
    statue.ou = Math.min(statue.cout, statue.ou + or);
    for (const p of joueurs) {
      if (j - p.actif >= 14) continue;
      // On garde de quoi s'offrir l'objet que l'on a en tête, et un peu plus.
      const surplus = p.minax - (p.envie && !p.possedes.has(p.envie.id) ? p.envie.prix + 40 : 60) - 60;
      if (surplus <= 0) continue;
      const don = Math.min(surplus, statue.cout - statue.ou);
      p.minax -= don;
      p.verse += don;
      statue.ou += don;
    }
    if (statue.ou >= statue.cout) {
      statues.push({ jour: j, cout: statue.cout, debut: statue.debut });
      for (const p of joueurs) if (j - p.actif < 14) noter(p, j, "statue");
      statue = { ou: 0, cout: 0, debut: j };
    }
  }
}

/** Le plus long temps passé sans rien de neuf (objet, titre, statue), parmi les jours où l'on était là pour le voir. */
export function plusLongueAttente(p, jours) {
  const debut = p.r.arrivee ?? 0;
  const visibles = p.moments.filter((m) => m.quoi !== "vide").map((m) => m.jour);
  let max = 0;
  let avant = debut;
  const enPause = (a, b) => (p.r.absences ?? []).reduce((s, [x, y]) => s + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0);
  for (const j of [...visibles, jours]) {
    max = Math.max(max, j - avant - enPause(avant, j));
    avant = j;
  }
  return max;
}

/** Ce que l'on retient d'un joueur à un moment donné. */
export function bilan(p, annee, jour) {
  const e = p.jours[Math.min(jour, p.jours.length) - 1];
  const vide = p.moments.find((m) => m.quoi === "vide" && m.jour < jour);
  const disponibles = annee.catalogue.filter((o) => o.jour < jour).length;
  return { xp: e.xp, minax: e.minax, objets: e.objets, verse: e.verse, disponibles, vide: vide ? vide.jour + 1 : null };
}
