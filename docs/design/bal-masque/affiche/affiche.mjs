// Site lancé sur http://localhost:3000 : node affiche.mjs, puis python3 recadrer.py <racine du dépôt>. `?visages` garde les visages animés sans carte graphique.
import { chromium } from "@playwright/test";
(async () => {
  const b = await chromium.launch(); const U = 'http://localhost:3000';
  const post = async (c, a, d) => (await c.request.post(U + a, { data: d, headers: { origin: U } })).json();
  const c = await b.newContext({ viewport: { width: 960, height: 1280 }, deviceScaleFactor: 2, locale: 'fr-FR' });
  const code = (await post(c, '/api/bal-masque', {})).donnees.code;
  for (const [i, f] of ['gobelin', 'chat', 'durag'].entries()) { const x = i === 0 ? c : await b.newContext(); console.log(await post(x, '/api/bal-masque/' + code, { type: 'rejoindre', pseudo: 'A' + i, figurine: f, perso: f })); }
  const cache = '.bm-ecran,.bm-coin,.bm-voile,.bm-bulle,.bm-noms{opacity:0!important}.bm-bas{height:var(--h)!important;overflow:hidden}*{animation:none!important;transition:none!important}';
  const p = await c.newPage();
  // Une vue « seul » : chacun garde son masque à lui, sans la couleur des joueurs ni leur cercle au sol.
  await p.addInitScript(() => { const lire = JSON.parse; JSON.parse = (...a) => { const v = lire(...a); if (v?.joueurs && v.phase) v.seul = true; return v; }; });
  await p.goto(U + '/jeux/bal-masque/' + code + '?visages'); await p.addStyleTag({ content: cache }); await p.evaluate(() => document.documentElement.style.setProperty('--h', '430px'));
  await p.locator('.bm-chargement').waitFor({ state: 'detached', timeout: 60000 }); await p.waitForTimeout(4000); await p.setViewportSize({ width: 960, height: 1281 }); await p.setViewportSize({ width: 960, height: 1280 }); await p.waitForTimeout(1500);
  await p.screenshot({ path: '/tmp/affiche.png' });
  for (let k = 0; k < 8; k++) {
    const d = await b.newContext({ viewport: { width: 960, height: 1280 }, deviceScaleFactor: 2 }); const q = await d.newPage(); await q.route('**/nain*.corps*', () => {});
    await q.goto(U + '/jeux/bal-masque'); const ok = await q.locator('.bm-chargement').waitFor({ state: 'detached', timeout: 5000 }).then(() => 1, () => 0);
    if (ok) { await q.addStyleTag({ content: cache }); await q.evaluate(() => document.documentElement.style.setProperty('--h', '430px')); await q.getByRole('button', { name: 'Entrer au bal' }).dispatchEvent('click'); await q.getByRole('radio', { name: 'Le Nain' }).dispatchEvent('click'); await q.waitForTimeout(2500); await q.screenshot({ path: '/tmp/salle.png' }); console.log('salle'); break; }
    await d.close();
  }
  await b.close();
})();
