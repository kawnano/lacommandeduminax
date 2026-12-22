// Calcule les poses du Gorille avec le moteur des figurines : node rendre.mjs <tient|force|lache> <hauteur> <passes> <sortie.png>
// Le modèle est celui de docs/design/comptoir/figurines/gorille.glsl : seuls ses bras et son visage changent. Une tenue refaite l'est donc ici aussi.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
import { debruiter } from "../../../comptoir/figurines/debruiter.mjs";
const ici = import.meta.dirname, figurines = path.join(ici, "../../../comptoir/figurines");

const VISAGE = "yeux(h,c,.135,-.005,.33,.82,11,12);U(h,rc(d,vec3(.055,.085,.365),vec3(.22,.135,.31),.032,.02),2);";
/** Il force : paupières serrées, sourcils bas. */
const FORCE = "U(h,cap(d,vec3(.075,-.01,.352),vec3(.185,.035,.322),.017),11);U(h,cap(d,vec3(.075,-.01,.352),vec3(.185,-.05,.322),.017),11);U(h,rc(d,vec3(.05,.06,.37),vec3(.225,.13,.31),.036,.022),2);";
/** Il a tout lâché : sourcils en accent, bouche à l'envers. */
const LACHE = "yeux(h,c,.135,-.025,.33,.82,11,12);U(h,rc(d,vec3(.06,.135,.355),vec3(.22,.075,.32),.03,.02),2);";
const BOUCHE_BAS = "{vec2 s=c.xy-vec2(0,-.245);float b=max(abs(length(s*vec2(.9,1.))-.085)-.015,.02-s.y);b=smax(b,abs(te)-.012,.012);U(h,max(b,.1-c.z)*.8,2);}";
/** Les bras levés, les poings ferment sur la barre (y = 2,36). */
const BRAS = `float br=smin(ell(q-vec3(.64,1.24,.0),vec3(.28,.27,.27)),rc(q,vec3(.7,1.26,.0),vec3(1.0,1.54,.06),.225,.185),.08);br=smin(br,rc(q,vec3(1.0,1.54,.06),vec3(.86,2.12,.04),.2,.14),.06);U(h,(br+fu)*.75,3);
 float ar=p.z+.06+.035*sin(q.x*30.);U(h,smax(min(tr,br)+fu-.016,max(ar,1.13+.04*abs(sin(q.x*17.))-p.y),.02)*.75,17);
 float po=ell(q-vec3(.84,2.33,.05),vec3(.165,.135,.13));for(int i=0;i<4;i++)po=smin(po,ell(q-vec3(.725+.074*float(i),2.35,.155),vec3(.042,.095,.062)),.018);po=smin(po,ell(q-vec3(.69,2.27,.13),vec3(.075,.05,.06)),.02);U(h,po,5);
 float av=dot(q-vec3(1.0,1.54,.06),vec3(-.235,.972,-.034));`;

function modele(pose) {
  let src = fs.readFileSync(path.join(figurines, "gorille.glsl"), "utf8");
  const changer = (de, a) => { if (!src.includes(de)) throw new Error(`gorille.glsl a changé : « ${de.slice(0, 40)} » introuvable`); src = src.replace(de, () => a); };
  if (pose === "lache") {
    changer(VISAGE, LACHE);
    changer(src.slice(src.indexOf(" vec2 s=c.xy-vec2(.01,-.175)"), src.indexOf(" h.d*=.84;return h;}")), " " + BOUCHE_BAS + "\n");
    return src;
  }
  changer("t.z-=.28*(p.y-.65)", "t.z-=.12*(p.y-.65)");
  changer("vec3(0,1.66,.24)", "vec3(0,1.66,.12)");
  changer(src.slice(src.indexOf("float br=smin("), src.indexOf("U(h,pose(br,abs(av")), BRAS);
  if (pose === "force") changer(VISAGE, FORCE);
  return src;
}

const [, , pose, hauteur, passes, sortie] = process.argv;
if (process.env.SOURCE) { fs.writeFileSync(process.env.SOURCE, modele(pose)); process.exit(); }
const nav = await chromium.launch({ args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.CHEMIN_CHROMIUM ? { executablePath: process.env.CHEMIN_CHROMIUM } : {}) });
const page = await nav.newPage();
page.setDefaultTimeout(0);
await page.goto("file://" + path.join(figurines, "moteur.html"));
const h = +hauteur;
const url = await page.evaluate((a) => globalThis.rendre(a), { nom: pose, src: modele(pose), w: Math.round(h * 0.85), h, n: +passes, angle: 0, zoom: 2.9, vue: [0.55, 7.5, 1.13] });
fs.writeFileSync(sortie, await debruiter(Buffer.from(url.split(",")[1], "base64")));
await nav.close();
