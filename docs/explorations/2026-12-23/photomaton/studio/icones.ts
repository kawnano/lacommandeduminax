/** Les icônes, dessinées d'un même trait. */
const T: Record<string, string> = {
  gens: '<circle cx="9" cy="8.5" r="3.4"/><path d="M3 19c.6-3.6 2.9-5.4 6-5.4s5.4 1.8 6 5.4"/><circle cx="16.8" cy="9.5" r="2.5"/><path d="M17.5 14c2.1.3 3.3 1.8 3.7 4"/>',
  place: '<circle cx="6" cy="8" r="2.4"/><circle cx="18" cy="8" r="2.4"/><circle cx="12" cy="16" r="2.4"/><path d="M8 10l2.2 3.8M16 10l-2.2 3.8M8.8 8h6.4"/>',
  decor: '<path d="M3 19.5h18M4.5 19.5V6.5C4.5 5 7 4 12 4s7.5 1 7.5 2.5v13"/><path d="M4.5 7c1.7 4 1.5 8-.5 10M19.5 7c-1.7 4-1.5 8 .5 10"/>',
  lampe: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.7 5.7l1.4 1.4M16.9 16.9l1.4 1.4M5.7 18.3l1.4-1.4M16.9 7.1l1.4-1.4"/>',
  lune: '<path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z"/>',
  cadre: '<path d="M4 9V5.5C4 4.7 4.7 4 5.5 4H9M15 4h3.5c.8 0 1.5.7 1.5 1.5V9M20 15v3.5c0 .8-.7 1.5-1.5 1.5H15M9 20H5.5C4.7 20 4 19.3 4 18.5V15"/><circle cx="12" cy="12" r="2.6"/>',
  couleurs: '<circle cx="12" cy="9" r="5"/><circle cx="8.5" cy="14.5" r="5"/><circle cx="15.5" cy="14.5" r="5"/>',
  chapeau: '<path d="M7.5 15.5V7.5C7.5 6 9.5 5 12 5s4.5 1 4.5 2.5v8M7.5 12.5c1.2.7 2.8 1 4.5 1s3.3-.3 4.5-1M3 16.5c1.8 1.5 5 2.5 9 2.5s7.2-1 9-2.5c-1.2-1.2-2.6-1.5-4.5-1.2"/>',
  pose: '<circle cx="12" cy="5" r="2.5"/><path d="M12 8v6M12 10L6 6M12 10l6-4M12 14l-3.5 6.5M12 14l3.5 6.5"/>',
  visage: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c.8 1.7 2 2.5 3.5 2.5s2.7-.8 3.5-2.5M9 9.5v.8M15 9.5v.8"/>',
  objet: '<path d="M4 10.5l9-5v12l-9-4z"/><path d="M7 14.5l1.2 5h2.3L9.5 15.5M16.5 9c1 .7 1.5 1.5 1.5 2.5s-.5 1.8-1.5 2.5"/>',
  regler: '<path d="M5 7h7M16 7h3M5 17h3M12 17h7"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  retour: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', fermer: '<path d="M6 6l12 12M18 6L6 18"/>', annule: '<path d="M8.5 5L4.5 9l4 4M4.5 9H14a5.5 5.5 0 010 11h-3"/>',
  des: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5v.01M15.5 15.5v.01M15.5 8.5v.01M8.5 15.5v.01M12 12v.01" stroke-width="2.6"/>',
  tourneG: '<path d="M7 5L4 8.5l3.5 3M4.5 8.5H13a6 6 0 11-5.5 8.5"/>', tourneD: '<path d="M17 5l3 3.5-3.5 3M19.5 8.5H11a6 6 0 105.5 8.5"/>',
  petit: '<circle cx="12" cy="13" r="3"/>', grand: '<circle cx="12" cy="12" r="8"/>', net: '<path d="M12 4l8 15H4z"/>', flou: '<path d="M12 4l8 15H4z" stroke-dasharray="1.5 3"/>',
  double: '<rect x="4" y="4" width="11" height="11" rx="3"/><path d="M19 9v7.5c0 1.4-1.1 2.5-2.5 2.5H9"/>', sortir: '<path d="M13 5H7.5C6.7 5 6 5.7 6 6.5v11c0 .8.7 1.5 1.5 1.5H13M11 12h9M16.5 8.5L20 12l-3.5 3.5"/>',
  quatre: '<rect x="7.5" y="3" width="9" height="18" rx="1.5"/><path d="M7.5 7.5h9M7.5 12h9M7.5 16.5h9"/>', album: '<rect x="4" y="6" width="13" height="13" rx="2"/><path d="M8 6V4.5h12V16h-3"/>',
  garder: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14"/>', copier: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M4 15V6.5C4 5.1 5.1 4 6.5 4H15"/>',
  bulle: '<path d="M5 5h14c.6 0 1 .4 1 1v9c0 .6-.4 1-1 1h-7l-4.5 3.5V16H5c-.6 0-1-.4-1-1V6c0-.6.4-1 1-1z"/>', retouche: '<path d="M5 19l1-4L16.5 4.5l3 3L9 18z"/>', fait: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
export type NomIcone = "gens" | "place" | "decor" | "lampe" | "lune" | "cadre" | "couleurs" | "pose" | "visage" | "objet" | "regler" | "retour" | "fermer" | "annule" | "des" | "tourneG" | "tourneD" | "petit" | "grand" | "net" | "flou" | "double" | "sortir" | "quatre" | "album" | "chapeau" | "garder" | "copier" | "bulle" | "retouche" | "fait";
export const icone = (n: NomIcone) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${T[n]}</svg>`;
