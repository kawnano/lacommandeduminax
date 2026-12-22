export type Programme = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

/** Compile un programme et range ses réglages par nom. Une carte graphique qui le refuse lève une erreur : au jeu de passer à son dessin à plat. */
export function compiler(gl: WebGL2RenderingContext, sommet: string, pixel: string): Programme {
  const p = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, sommet],
    [gl.FRAGMENT_SHADER, pixel],
  ] as const) {
    const s = gl.createShader(type);
    if (!s) throw new Error("Carte graphique perdue");
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "Dessin refusé");
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "Dessin refusé");
  const u: Programme["u"] = {};
  const nb = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < nb; i++) {
    const nom = gl.getActiveUniform(p, i)!.name.replace("[0]", "");
    u[nom] = gl.getUniformLocation(p, nom);
  }
  return { p, u };
}
