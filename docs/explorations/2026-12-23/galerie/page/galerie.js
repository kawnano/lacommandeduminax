{
// Tout le texte vient des fiches des équipes : il est posé comme texte, jamais comme code.
const D = self.GALERIE, vue = document.getElementById('vue');
const h = (balise, attrs = {}, ...enfants) => {
  const [nom, ...cl] = balise.split('.'), e = document.createElement(nom || 'div');
  if (cl.length) e.className = cl.join(' ');
  for (const [c, v] of Object.entries(attrs)) if (v != null && v !== false) c.startsWith('on') ? e.addEventListener(c.slice(2), v) : e.setAttribute(c, v === true ? '' : v);
  e.append(...enfants.flat(3).filter(x => x != null && x !== false && x !== ''));
  return e;
};
const surLien = u => typeof u === 'string' && u.startsWith('https://') ? u : null;
const ETATS = { attente: 'En préparation', 'en cours': 'En cours', montrable: 'À essayer', fini: 'Fini' };
// Un lien vers GitHub n'est pas un prototype : il reste dans « Pour l'intégrer ».
const jouables = c => (c.prototypes || []).filter(p => surLien(p.lien) && !p.lien.startsWith('https://github.com/'));
const corrections = c => c.correctif && !jouables(c).length;
const etat = c => h('span.etat.' + c.etat.replace(' ', '-'), {}, corrections(c) && c.etat === 'montrable' ? 'À relire' : ETATS[c.etat] || c.etat);
const vignette = (c, image, avecEtat) => h('div.vignette', { style: `--c1:${c.fond[0]};--c2:${c.fond[1]}` },
  image ? h('img.pleine', { src: image, alt: '', loading: 'lazy' })
    : [c.figurines.map(f => h('img.fig' + (c.figurines.length > 1 ? '.deux' : ''), { src: `img/${f.replace('@', 'c-')}.webp`, alt: '' })), c.objet && h('img.objet', { src: `img/o-${c.objet}.webp`, alt: '' })],
  avecEtat && etat(c));
const liste = (titre, xs) => xs?.length ? h('section.partie', {}, h('h2', {}, titre), h('ul.points', {}, xs.map(x => h('li', {}, x)))) : null;

// Les réponses du PO : gardées avec la page (lisibles par l'équipe), et sur l'appareil en secours.
let choix = {}, base = null;
try { choix = JSON.parse(localStorage.getItem('choix-23-12') || '{}'); } catch {}
const compter = () => { const n = questions().filter(q => !choix[q.id]).length, b = document.getElementById('nb'); b.hidden = !n; b.textContent = n; };
// La grande question d'abord, prototype par prototype ; les détails ensuite, pour qui veut.
const REPONSES = ['On garde', 'À retravailler', 'Pas pour nous'];
const cle = t => t.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase().slice(0, 48);
// Une page d'idées se trie sur place, on ne lui demande pas de verdict. Un chantier de corrections ne se garde ni ne se jette : il n'a que ses questions à lui.
const verdicts = c => c.correctif ? (c.decisions || []).map((q, i) => ({ ...q, titre: q.question, image: jouables(c)[i]?.apercu || c.apercu, c }))
  : c.prototypes?.length > 1
  ? c.prototypes.filter(p => !/\bidées\b/.test(p.nom)).map((p, i) => ({ id: `garder-${c.id}-${cle(p.nom)}`, question: p.nom, titre: p.nom, image: p.apercu || c.apercu, options: REPONSES, c, details: i ? [] : c.decisions }))
  : c.prototypes?.length || c.decisions?.length ? [{ id: 'garder-' + c.id, question: 'On le garde ?', titre: c.titre, image: c.apercu, options: REPONSES, c, details: c.decisions }] : [];
const questions = () => D.chantiers.flatMap(verdicts);
const repondre = (q, option) => {
  choix[q.id] = choix[q.id] === option ? undefined : option;
  try { localStorage.setItem('choix-23-12', JSON.stringify(choix)); } catch {}
  marquer(); compter();
  const doc = base?.doc('choix/' + q.id);
  if (doc) (choix[q.id] ? doc.set({ question: q.question, choix: choix[q.id], chantier: q.c.id, le: new Date().toISOString() }) : doc.delete()).catch(() => {});
};
const marquer = () => document.querySelectorAll('.option').forEach(b => b.setAttribute('aria-pressed', choix[b.dataset.q] === b.dataset.o));
const options = q => h('div.options', { role: 'group', 'aria-label': q.question }, q.options.map(o => h('button.option', { type: 'button', 'data-q': q.id, 'data-o': o, 'aria-pressed': 'false', onclick: () => repondre(q, o) }, o)));
const question = q => h('article.question', {},
  h('h3', {}, q.question),
  options(q),
  q.conseil && h('p.conseil', {}, 'Conseil : ' + q.conseil));

const accueil = () => {
  const prets = D.chantiers.filter(c => !corrections(c) && c.prototypes?.length > 0).length, reparations = D.chantiers.filter(c => corrections(c) && c.etat !== 'attente').length;
  return [
    h('section.une', {}, h('picture', {}, h('source', { media: '(max-width: 760px)', srcset: 'img/une-haut.webp' }), h('img', { src: 'img/une.webp', alt: 'Les figurines au vernissage, devant des tableaux' })),
      h('div', {}, h('h1', {}, 'Galerie des prototypes'),
        h('p', {}, prets ? `${prets} chantiers à essayer${reparations ? `, ${reparations} de corrections` : ''}. Rien n'est encore sur le site.` : `${D.chantiers.length} chantiers ont démarré le 23 décembre. Leurs prototypes arrivent ici.`))),
    h('section.grille', { 'aria-label': 'Les chantiers' }, D.chantiers.map(c => h('a.chantier', { href: '#' + c.id }, vignette(c, c.apercu, true),
      h('div.corps', {}, h('h2', {}, c.titre), h('p.doux', {}, c.resume || c.attente)))),
      h('a.chantier.or', { href: '#bilan' }, h('div.vignette', {}, h('img.fig', { src: 'img/parrain.webp', alt: '' }), h('img.objet', { src: 'img/o-liste.webp', alt: '' })),
        h('div.corps', {}, h('h2', {}, 'Le bilan de la session'), h('p.doux', {}, 'Ce qui est fini, ce qu’on garde, la suite.')))),
  ];
};
// Avant / après : un rideau à glisser, au doigt, à la souris ou au clavier.
const comparer = paires => {
  const avant = h('img', { alt: 'Avant' }), apres = h('img', { alt: 'Après' }), legende = h('p.legende', { 'aria-live': 'polite' });
  const curseur = h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Glisser entre avant et après', oninput: e => cadre.style.setProperty('--x', e.target.value + '%') });
  const cadre = h('div.rideau', {}, avant, h('div.apres', {}, apres), h('i.barre', { 'aria-hidden': 'true' }), curseur);
  const cotes = h('div.cotes', { 'aria-hidden': 'true' }, h('span', {}, 'Avant'), h('span', {}, 'Après'));
  const minis = paires.map((p, i) => h('button.mini', { type: 'button', 'aria-label': p.legende, onclick: () => montrer(i) }, h('img', { src: p.mini, alt: '', loading: 'lazy' })));
  const montrer = i => {
    const p = paires[i];
    avant.src = p.avant; apres.src = p.apres; legende.textContent = p.legende; curseur.value = 50;
    cadre.style.cssText = cotes.style.cssText = `--x:50%;--l:${p.taille[0]};--h:${p.taille[1]}`;
    minis.forEach((m, j) => m.setAttribute('aria-pressed', i === j));
  };
  montrer(0);
  return h('section.partie', {}, h('h2', {}, 'Avant, après'), legende, cotes, cadre, h('div.minis', {}, minis));
};
const fiche = c => {
  const premier = jouables(c)[0], plusieurs = jouables(c).length > 1;
  return [
    h('a.retour', { href: '#accueil' }, 'Tous les chantiers'),
    h('div.fiche', {},
      h('section.fiche-haut', {}, vignette(c, c.apercu), h('div', {}, etat(c), h('h1', {}, c.titre), h('p', {}, c.resume || c.attente),
        premier && !plusieurs && h('a.bouton', { href: premier.lien, target: '_blank', rel: 'noopener' }, 'Essayer'))),
      plusieurs && h('section.partie', {}, h('h2', {}, 'À essayer'), h('div.protos', {}, jouables(c).map((p, i) => h('div.proto', {}, vignette(c, p.apercu || c.apercu), h('h3', {}, p.nom),
        surLien(p.lien) && h('a.bouton.petit' + (i ? '.second' : ''), { href: p.lien, target: '_blank', rel: 'noopener' }, 'Essayer'))))),
      c.avis && h('section.avis', {}, h('h2', {}, c.avis.verdict), h('p', {}, c.avis.texte)),
      c.avantApres?.length > 0 && comparer(c.avantApres),
      c.captures?.length > 0 && !c.correctif && h('section.partie', {}, h('h2', {}, 'En images'), h('div.bande-h', { tabindex: 0, 'aria-label': 'Captures' }, c.captures.map(s => h('img', { src: s.src, alt: s.nom, loading: 'lazy' })))),
      verdicts(c).length > 0 && h('section.partie', {}, h('h2', {}, 'À toi de trancher'), h('div.pile', {}, [...verdicts(c), ...(c.correctif ? [] : c.decisions || []).map(q => ({ ...q, c }))].map(question))),
      h('div.deux-col', {}, liste('Bugs corrigés', c.bugs), liste('Reste à faire', c.reste)),
      (c.complexite || c.code || c.tests) && h('details', {}, h('summary', {}, 'Pour l’intégrer au site'), h('div', {}, h('dl', {},
        [['Difficulté', c.complexite], ['Dépend de', c.dependances?.join(', ')], ['Tests', c.tests], ['Ressources', c.ressources?.join(' · ')], ['Code', c.code]].filter(l => l[1]).map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]),
        c.pr?.length > 0 && [h('dt', {}, 'PR'), h('dd', {}, c.pr.map((p, i) => [i ? ', ' : '', surLien(p.lien) ? h('a', { href: p.lien, target: '_blank', rel: 'noopener', style: 'text-decoration:underline' }, p.nom) : p.nom]))])))),
  ];
};
const trancher = () => {
  const qs = questions();
  return [h('div.titre-page', {}, h('h1', {}, 'À toi de trancher'), h('p.doux', {}, qs.length ? 'Un toucher par prototype. Sans réponse sur les détails, on suit nos conseils.' : 'Aucune question pour l’instant.')),
    h('div.pile', {}, qs.map(q => h('article.question.choisir', {},
      h('a', { href: '#' + q.c.id, 'aria-hidden': 'true', tabindex: -1 }, vignette(q.c, q.image)),
      h('div', {}, h('h2', {}, h('a', { href: '#' + q.c.id }, q.titre)), options(q), q.conseil && h('p.conseil', {}, 'Conseil : ' + q.conseil),
        q.details?.length > 0 && h('details', {}, h('summary', {}, q.details.length > 1 ? `${q.details.length} détails, si tu veux` : 'Un détail, si tu veux'), h('div', {}, q.details.map(d => question({ ...d, c: q.c }))))))))];
};
const bilan = () => {
  const B = D.bilan;
  const suivi = [['Terminé', 'fini'], ['À essayer', 'montrable'], ['En cours', 'en cours'], ['En préparation', 'attente']].map(([t, e]) => [t, D.chantiers.filter(c => c.etat === e)]).filter(x => x[1].length);
  return [h('div.titre-page', {}, h('h1', {}, B?.titre || 'Où on en est'), h('p.doux', {}, 'Mis à jour le ' + D.maj)),
    h('div.bilan', {},
      h('section', {}, h('div.tableau', {}, suivi.map(([t, cs]) => h('div', {}, h('h2', {}, t), h('ul.points', {}, cs.map(c => h('li', {}, h('a', { href: '#' + c.id }, c.titre))))))
        , ['bloque', 'ameliorer'].map(k => B?.[k]?.length > 0 && h('div', {}, h('h2', {}, k === 'bloque' ? 'Bloqué' : 'À améliorer'), h('ul.points', {}, B[k].map(x => h('li', {}, x))))))),
      (B?.sections || []).map(s => h('section', {}, h('h2', {}, s.titre), s.texte && h('p', {}, s.texte), surLien(s.url) && h('a.bouton.petit.second', { href: s.url, target: '_blank', rel: 'noopener' }, 'Ouvrir'),
        s.rangs ? h('ol.rangs', {}, s.rangs.map((r, i) => h('li', {}, h('b.n', {}, i + 1), h('div', {}, h('h3', {}, r.lien ? h('a', { href: '#' + r.lien }, r.titre) : r.titre), h('p.doux', {}, r.texte))))) : h('ul.points', {}, (s.points || []).map(x => h('li', {}, x))))))];
};
const router = () => {
  const cle = location.hash.slice(1) || 'accueil', c = D.chantiers.find(x => x.id === cle);
  vue.replaceChildren(...(c ? fiche(c) : cle === 'a-trancher' ? trancher() : cle === 'bilan' ? bilan() : accueil()));
  document.querySelectorAll('.tete nav a').forEach(a => { const ici = a.hash === '#' + (c ? 'accueil' : cle); ici ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  marquer(); scrollTo(0, 0);
};
addEventListener('hashchange', () => { router(); vue.focus({ preventScroll: true }); });
router(); compter();
self.claude?.use?.('db').then(async db => {
  if (!db) return;
  base = db;
  const s = await db.collection('choix').get();
  s.docs.forEach(d => { const v = d.data(); if (typeof v.choix === 'string') choix[d.id] = v.choix; });
  marquer(); compter();
}).catch(() => {});
}
