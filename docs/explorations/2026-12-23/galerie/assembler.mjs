// Assemble la galerie : lit les fiches des équipes, réduit les images, écrit la page prête à publier.
// node assembler.mjs [dossier des fiches] [dossier de sortie]
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url)), depot = join(ici, '../../../..');
const fiches = process.argv[2] || '/mnt/project-files/explorations-2026-12-23', sortie = process.argv[3] || '/home/user/pub/galerie';
const lire = (f, defaut) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { if (existsSync(f)) console.warn('illisible', f, e.message); return defaut; } };
const texte = v => v == null ? '' : typeof v === 'string' ? v : Array.isArray(v) ? v.map(texte).join(', ') : typeof v === 'object' ? texte(v.nom ?? v.titre ?? v.texte ?? Object.values(v).map(texte).join(' : ')) : String(v);
const tableau = v => (Array.isArray(v) ? v : v ? [v] : []).map(texte).filter(Boolean);
mkdirSync(join(sortie, 'img'), { recursive: true }); mkdirSync(join(sortie, 'polices'), { recursive: true });
for (const f of readdirSync(join(ici, 'page'))) copyFileSync(join(ici, 'page', f), join(sortie, f));
for (const p of ['400', '600']) copyFileSync(join(depot, `public/polices/geologica-${p}.woff2`), join(sortie, `polices/geologica-${p}.woff2`));
for (const u of ['une.webp', 'une-haut.webp']) copyFileSync(join(ici, u), join(sortie, 'img', u));

const reduire = (source, nom, taille) => {
  const but = join(sortie, 'img', nom + '.webp');
  if (!existsSync(but) || statSync(but).mtimeMs < statSync(source).mtimeMs) execFileSync('convert', [source + '[0]', '-resize', taille, '-quality', '80', but]);
  return `img/${nom}.webp?v=${Math.round(statSync(source).mtimeMs / 1000)}`;
};
// La question elle-même sert d'identifiant : une réponse reste à sa place si l'équipe change l'ordre.
const cle = t => t.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase().slice(0, 48);
const chantiers = lire(join(ici, 'chantiers.json')).map(c => {
  for (const f of c.figurines) copyFileSync(join(depot, 'public/bande', f[0] === '@' ? `compagnons/${f.slice(1)}-2x.webp` : `entiere/${f}.webp`), join(sortie, 'img', f.replace('@', 'c-') + '.webp'));
  if (c.objet) copyFileSync(join(depot, `public/menu/${c.objet}.webp`), join(sortie, `img/o-${c.objet}.webp`));
  const d = join(fiches, c.id), f = lire(join(d, 'fiche.json'));
  const image = (chemin, nom, taille = '1200x800^') => {
    if (typeof chemin !== 'string' || !chemin) return null;
    const p = chemin.startsWith('/') ? chemin : [join(d, chemin), join(fiches, chemin)].find(existsSync) || '';
    return existsSync(p) && statSync(p).isFile() ? reduire(p, `${c.id}-${nom}`, taille) : null;
  };
  const avis = lire(join(ici, 'avis.json'), {})[c.id];
  if (!f) return { ...c, etat: 'attente', prototypes: [], avis, apercu: image('apercu.png', 'apercu') };
  // Les paires avant / après : ma légende d'abord, celle de l'équipe si elle en donne une. Sans légende, la paire n'est pas montrée.
  const paires = join(d, 'avant-apres'), legendes = { ...lire(join(ici, 'avant-apres.json'), {}), ...lire(join(paires, 'legendes.json'), {}) };
  const avantApres = Object.entries(legendes).filter(([n]) => ['avant', 'apres'].every(m => existsSync(join(paires, `${n}-${m}.jpg`)))).map(([n, legende]) => {
    const [avant, apres] = ['avant', 'apres'].map(m => reduire(join(paires, `${n}-${m}.jpg`), `${c.id}-${n}-${m}`, '1100x1100>'));
    return { avant, apres, mini: reduire(join(paires, `${n}-apres.jpg`), `${c.id}-${n}-mini`, 'x150'), legende: texte(legende), taille: execFileSync('identify', ['-format', '%w %h', join(paires, `${n}-avant.jpg`)], { encoding: 'utf8' }).split(' ').map(Number) };
  });
  const ranger = [], fouiller = (dossier, n = 0) => { for (const x of existsSync(dossier) ? readdirSync(dossier, { withFileTypes: true }) : []) { const p = join(dossier, x.name); if (x.isDirectory() && n < 1 && /capture/i.test(x.name)) fouiller(p, n + 1); else if (/\.(png|jpe?g|webp)$/i.test(x.name) && !/^(apercu|vignette)/.test(x.name)) ranger.push(p); } };
  fouiller(d);
  return {
    ...c, titre: f.titre_galerie || c.titre, resume: c.resume || texte(f.resume), etat: ['en cours', 'montrable', 'fini'].includes(f.etat) ? f.etat : 'en cours',
    apercu: image('apercu.png', 'apercu'),
    prototypes: (f.prototypes || []).filter((p, i, t) => !p.lien || t.findIndex(o => o.lien === p.lien) === i).map((p, i) => ({ nom: texte(p.nom), lien: p.lien, apercu: image(p.apercu, 'proto-' + cle(texte(p.nom))) })).filter(p => p.nom || p.lien),
    captures: ranger.sort().slice(0, 14).map((p, i) => ({ src: reduire(p, `${c.id}-vue${i}`, '1100x1100>'), nom: p.split('/').pop().replace(/\.\w+$/, '').replace(/[-_]/g, ' ') })),
    decisions: (f.decisions_po || []).map(q => ({ id: `${c.id}-${q.id || cle(texte(q.question ?? q))}`, question: texte(q.question ?? q), options: tableau(q.options).length ? tableau(q.options) : ['Oui', 'Non'], conseil: texte(q.conseil) })),
    ressources: tableau(f.ressources), code: texte(f.code), tests: texte(f.tests), complexite: texte(f.complexite), dependances: tableau(f.dependances), bugs: tableau(f.bugs_corriges), reste: tableau(f.reste_a_faire),
    pr: (Array.isArray(f.pr) ? f.pr : f.pr ? [f.pr] : []).map(p => { const n = String(p?.numero ?? p?.lien ?? p).match(/(\d+)\D*$/)?.[1]; return { nom: p?.titre ? `${n} · ${p.titre}` : n || texte(p), lien: n && `https://github.com/kawnano/lacommandeduminax/pull/${n}` }; }),
    avis, avantApres,
  };
});
const maj = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date());
writeFileSync(join(sortie, 'donnees.js'), 'self.GALERIE = ' + JSON.stringify({ maj, chantiers, bilan: lire(join(ici, 'bilan.json'), null) }, null, 1).replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1').replace(/</g, '\\u003c') + ';\n');
console.log(chantiers.map(c => `${c.id} ${c.etat} p${c.prototypes.length} c${c.captures?.length || 0} d${c.decisions?.length || 0}`).join('\n'));
