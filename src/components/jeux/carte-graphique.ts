/** Le rendu 3D passe par le processeur (pas de carte graphique) : une scène entière y serait lente et prendrait tout l'appareil. */
export function logiciel(gl: WebGL2RenderingContext): boolean {
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const nom = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  return /swiftshader|llvmpipe|software|softpipe/i.test(nom);
}
