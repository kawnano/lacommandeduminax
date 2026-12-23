/**
 * Rendre la mémoire d'une toile 3D quand on quitte sa page. Next garde les dernières pages quittées, cachées dans le document : sans ça,
 * chaque jeu ouvert gardait ses images, ses volumes et sa toile (des dizaines de Mo) derrière les autres, et l'iPhone, qui a peu de
 * mémoire et n'accepte qu'une poignée de toiles 3D, finissait par vider celle qu'on regarde ou par recharger la page.
 *
 * Une toile rendue ne resservira plus. Si React la garde (page retrouvée), le composant la voit avec `toileRendue` et en demande une
 * neuve : `if (toileRendue(c)) return setNeuve((n) => n + 1)`, avec `<canvas key={neuve}>`.
 */
const rendues = new WeakSet<HTMLCanvasElement>();

export function rendreToile(gl: WebGL2RenderingContext) {
  const toile = gl.canvas as HTMLCanvasElement;
  rendues.add(toile);
  // D'abord la toile elle-même : une fois le contexte rendu, changer sa taille ne libère plus rien.
  toile.width = toile.height = 1;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
}

export const toileRendue = (toile: HTMLCanvasElement) => rendues.has(toile);
