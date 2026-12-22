// Ce que les deux maquettes partagent : l'horloge, le son, la feuille « ? » et les réglages, les petites aides.
"use strict";
(function () {
  const essai = /[?&]test/.test(location.search), calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const hasard = (g) => { let s = g >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const melange = (l, h = Math.random) => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const nombre = (n) => Math.round(n).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, "\u00a0");

  // --- L'horloge : le jeu attend sur elle, jamais sur l'heure du navigateur (les essais la font avancer à la main) ---
  const horloge = { t: 0, attentes: [] };
  const attendre = (ms) => new Promise((ok) => horloge.attentes.push({ fin: horloge.t + ms, ok }));
  function avancer(ms) { horloge.t += ms; const pretes = horloge.attentes.filter((a) => a.fin <= horloge.t); horloge.attentes = horloge.attentes.filter((a) => a.fin > horloge.t); pretes.forEach((a) => a.ok()); }

  // --- Le son : tout est fabriqué ici, aucun fichier ---
  let ctx = null, sortie = null, actif = true, souffleBrut = null;
  try { actif = localStorage.getItem("univers:son") !== "non"; } catch { /* navigation privée */ }
  const son = {
    get actif() { return actif; },
    regler(v) { actif = v; try { localStorage.setItem("univers:son", v ? "oui" : "non"); } catch { /* tant pis */ } if (sortie) sortie.gain.value = v ? 0.8 : 0; },
    ouvrir() { if (essai || ctx) { if (ctx && ctx.state === "suspended") ctx.resume(); return; } try { ctx = new AudioContext(); sortie = ctx.createGain(); sortie.gain.value = actif ? 0.8 : 0; const c = ctx.createDynamicsCompressor(); sortie.connect(c); c.connect(ctx.destination); const n = ctx.sampleRate * 2; souffleBrut = ctx.createBuffer(1, n, ctx.sampleRate); const d = souffleBrut.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } catch { ctx = null; } },
    /** Une note : hauteur, durée, force ; vers : la hauteur où elle glisse. */
    note(f, { d = 0.2, g = 0.2, type = "sine", vers, dans = 0, att = 0.004 } = {}) { if (!ctx) return; const t = ctx.currentTime + dans, o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + d); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + att); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v); v.connect(sortie); o.start(t); o.stop(t + d + 0.02); },
    /** Un souffle filtré : roche, craie, éponge, mèche. */
    souffle({ d = 0.3, g = 0.3, f = 900, vers, q = 0.8, type = "bandpass", dans = 0, att = 0.005 } = {}) { if (!ctx) return; const t = ctx.currentTime + dans, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = souffleBrut; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (vers) b.frequency.exponentialRampToValueAtTime(vers, t + d); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + att); v.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(v); v.connect(sortie); s.start(t, Math.random()); s.stop(t + d + 0.02); },
    /** Un souffle qui dure tant qu'on ne l'arrête pas ; rend { force, stop }. */
    tenir({ f = 4200, q = 0.7, g = 0.05 } = {}) { if (!ctx) return { force() {}, stop() {} }; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = souffleBrut; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.value = f; v.gain.value = g; s.connect(b); b.connect(v); v.connect(sortie); s.start(); return { force: (x) => v.gain.setTargetAtTime(x, ctx.currentTime, 0.05), stop: () => { v.gain.setTargetAtTime(0, ctx.currentTime, 0.04); s.stop(ctx.currentTime + 0.3); } }; },
  };
  addEventListener("pointerdown", () => son.ouvrir(), { capture: true }); addEventListener("keydown", () => son.ouvrir(), { capture: true });

  // --- Les feuilles (Comment jouer, Réglages) : <dialog data-feuille="nom">, ouvertes par [data-ouvre="nom"] ---
  document.addEventListener("click", (e) => {
    const o = e.target.closest("[data-ouvre]"); if (o) { const f = $(`dialog[data-feuille="${o.dataset.ouvre}"]`); if (f && !f.open) f.showModal(); return; }
    if (e.target.closest("[data-ferme]") || e.target.matches("dialog")) e.target.closest("dialog").close();
  });
  addEventListener("DOMContentLoaded", () => { const c = $("#reglage-son"); if (c) { c.checked = actif; c.addEventListener("change", () => son.regler(c.checked)); } });

  /** La boucle : image(dt en secondes) à chaque image ; l'image s'allège toute seule si l'appareil peine. */
  function boucle(toile, taille, image) {
    let finesse = Math.min(2, devicePixelRatio || 1), avant = 0, lent = 0;
    const poser = () => { const l = innerWidth, h = innerHeight; toile.width = Math.round(l * finesse); toile.height = Math.round(h * finesse); taille(l, h); };
    addEventListener("resize", poser); poser();
    if (essai) return { poser, finesse: (f) => { finesse = f; poser(); } };
    const tic = (t) => {
      requestAnimationFrame(tic); if (document.hidden) { avant = 0; return; }
      const dt = avant ? (t - avant) / 1000 : 0.016; avant = t;
      if (dt > 0.034 && dt < 0.4) lent++; else lent = Math.max(0, lent - 0.5);
      if (lent > 45 && finesse > 0.8) { finesse = Math.max(0.8, finesse * 0.75); lent = 0; poser(); }
      avancer(Math.min(dt, 0.1) * 1000); image(Math.min(dt, 0.05));
    };
    requestAnimationFrame(tic); return { poser };
  }
  window.UI = { $, $$, essai, calme, hasard, melange, nombre, horloge, attendre, avancer, son, boucle };
})();
