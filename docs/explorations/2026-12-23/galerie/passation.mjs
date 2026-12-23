// Écrit PASSATION.md à partir des fiches des équipes et du bilan. node passation.mjs [dossier des fiches]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url)), fiches = process.argv[2] || '/mnt/project-files/explorations-2026-12-23';
const lire = f => JSON.parse(readFileSync(f, 'utf8'));
const mots = v => (Array.isArray(v) ? v : v ? [v] : []).map(x => (typeof x === 'string' ? x : x.nom || x.titre || x.texte || JSON.stringify(x)).trim().replace(/\.$/, '')).join(' ; ');
const court = (t, n = 420) => (t = mots(t)).length > n ? t.slice(0, t.lastIndexOf(' ', n)) + '…' : t;
const PR = { journal: 194, loges: 196, jeux: 200, soiree: 193, photomaton: 205, bazar: 199, secrets: 195, progression: 198, ux: 211, rd: null };
const tete = readFileSync(join(ici, 'passation-tete.md'), 'utf8'), pied = readFileSync(join(ici, 'passation-pied.md'), 'utf8');
const chantiers = lire(join(ici, 'chantiers.json')).filter(c => c.id in PR && existsSync(join(fiches, c.id, 'fiche.json'))).map(c => {
  const f = lire(join(fiches, c.id, 'fiche.json')), pr = PR[c.id] ?? String([f.pr].flat()[0] ?? '').match(/\d+$/)?.[0];
  return [`### ${c.titre}`,
    `- Branche : \`claude/explo-${c.id}\`${pr ? `, PR #${pr}` : ''}`,
    ...f.prototypes.map(p => `- ${p.nom} : ${p.lien}`),
    `- Difficulté : ${mots(f.complexite)}`,
    `- Dépend de : ${mots(f.dependances) || 'rien'}`,
    `- Tests : ${court(f.tests)}`,
    `- Reste : ${mots(f.reste_a_faire) || 'rien'}`,
    f.decisions_po?.length && `- Questions ouvertes : ${f.decisions_po.map(q => `${q.question} (conseil : ${mots(q.conseil)})`).join(' / ')}`,
  ].filter(Boolean).join('\n');
});
const ordre = lire(join(ici, 'bilan.json')).sections.find(s => s.titre.startsWith('7')).rangs.map((r, i) => `${i + 1}. ${r.titre} : ${r.texte}`);
writeFileSync(join(ici, 'PASSATION.md'), `${tete.trim()}\n\n${chantiers.join('\n\n')}\n\n## L'ordre conseillé\n${ordre.join('\n')}\n\n${pied.trim()}\n`);
