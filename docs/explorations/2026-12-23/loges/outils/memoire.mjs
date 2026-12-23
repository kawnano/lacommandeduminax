/** Compte ce qu'une page garde dans la carte graphique : à poser avant son chargement (addInitScript). */
export function compter() {
  const P = WebGL2RenderingContext.prototype;
  const c = (window.memoire = { octets: 0, tampons: 0, images: 0, perdus: 0 });
  const poids = new Map();
  const lies = new WeakMap();
  const lien = (gl) => lies.get(gl) ?? (lies.set(gl, new Map()), lies.get(gl));
  const poser = (o, n) => o && ((c.octets += n - (poids.get(o) ?? 0)), poids.set(o, n));
  const autour = (nom, avant) => {
    const f = P[nom];
    P[nom] = function (...a) {
      avant(this, a);
      return f.apply(this, a);
    };
  };
  const naitre = (nom, cle) => {
    const f = P[nom];
    P[nom] = function () {
      const o = f.call(this);
      if (o) (c[cle]++, poids.set(o, 0));
      return o;
    };
  };
  const mourir = (nom, cle) => autour(nom, (_, [o]) => o && poids.has(o) && ((c.octets -= poids.get(o)), poids.delete(o), c[cle]--));
  naitre("createBuffer", "tampons");
  naitre("createTexture", "images");
  mourir("deleteBuffer", "tampons");
  mourir("deleteTexture", "images");
  // Les indices se rangent dans le VAO : on suit le dernier lié, c'est ce que fait le moteur.
  autour("bindBuffer", (gl, [cible, o]) => lien(gl).set(cible, o));
  autour("bindTexture", (gl, [cible, o]) => lien(gl).set(cible, o));
  autour("bufferData", (gl, [cible, d]) => poser(lien(gl).get(cible), typeof d === "number" ? d : (d?.byteLength ?? 0)));
  autour("texStorage2D", (gl, [cible, , , l, h]) => poser(lien(gl).get(cible), l * h * 4));
  autour("texImage2D", (gl, a) => {
    const s = a.at(-1);
    const [l, h] = a.length > 6 ? [a[3], a[4]] : [s.naturalWidth || s.width, s.naturalHeight || s.height];
    poser(lien(gl).get(a[0]), l * h * 4 * 1.33);
  });
}
