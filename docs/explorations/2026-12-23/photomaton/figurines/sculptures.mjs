// Les figurines du site, prêtes à prendre la pose : la même sculpture, avec de vrais bras tendus de côté (que le studio plie ensuite),
// les mains à part, et ce qu'elles tenaient devenu un accessoire que tout le monde peut prendre.
// Rien n'est recopié : chaque sculpture part du .glsl du site, on retire les lignes des bras et des objets, on pose les bras neufs.
import fs from "node:fs";
import path from "node:path";

export const figurines = path.join(import.meta.dirname, "../../../../design/comptoir/figurines");
export const lire = (id) => fs.readFileSync(path.join(figurines, id + ".glsl"), "utf8").replace(/\/\/.*$/gm, "");

/** La direction des bras dans la sculpture : de côté, un peu vers le bas. */
export const D = [0.9063, -0.4226, 0];
const n = (x) => (Number.isInteger(x) ? x + "." : String(x));
const v = (a) => `vec3(${a.map(n).join(",")})`;

/** Retire l'appel `U(…)` qui contient ce morceau (même idée que docs/design/expressions/nus.mjs). */
export function retirer(src, morceau, id) {
  const fin = (i) => { let k = 0; for (let j = src.indexOf("(", i); j < src.length; j++) { if (src[j] === "(") k++; if (src[j] === ")" && !--k) return j + 1; } throw new Error(id + " : parenthèse"); };
  const trouves = [...src.matchAll(/\b(?:U|yeux|tennis)\([hk],/g)].filter((m) => src.slice(m.index, fin(m.index)).includes(morceau));
  if (!trouves.length) throw new Error(`${id} : « ${morceau} » introuvable`);
  for (const m of trouves.reverse()) { const f = fin(m.index); src = src.slice(0, m.index) + ";" + src.slice(src[f] === ";" ? f + 1 : f); }
  return src;
}
const remplacer = (src, a, b, id) => { if (!src.includes(a)) throw new Error(`${id} : « ${a} » introuvable`); return src.replace(a, () => b); };

/**
 * Pour chaque figurine : les morceaux à ôter, l'épaule, la longueur du bras et de l'avant-bras, les trois rayons, la matière, la taille et la
 * couleur de la main, et les pièces en plus (`s` : la distance le long du bras, `br` : le bras). `e` : l'échelle interne de la sculpture.
 */
export const BRAS = {
  nain: { e: 0.75, oter: ["os(p,vec3(.24,.62,.02)", "dot(p-vec3(.43,.52,.12)", "length(p-vec3(.49,.74,.33))", "(co-.008)*.72", "length(m.xy)-.215", "cap(m,vec3(0,0,-.14)", "os(p,vec3(-.24,.62,0)", "p.xy-vec2(-.52,.508)", "ell(p-vec3(-.53,.49,.29)", "U(h,ca,6)", "length(c.xz)-.232", "abs(c.x)-.03"],
    epaule: [0.235, 0.62, 0.02], a: 0.225, b: 0.2, r: [0.1, 0.088, 0.078], m: 4, main: 0.1, peau: [0.7, 0.4, 0.25], plus: "U(h,length(vec2(length(bq-s*bd)-.07,s-.4))-.028,14);" },
  gobelin: { oter: ["U(h,b1,1)", "pose(b1,abs(s1-.15)-.04", "pose(b1,abs(s1-.15)-.016", "ell(p-vec3(-.6,.86,.4)", "cap(p,vec3(-.62,.02,.42)", "length(p.xz-vec2(-.612,.415)", "abs(g.x)+abs(g.y)*.75", "length(p-vec3(-.6,1.27,.41))", "rc(g,vec3(cos(a)*.05", "U(h,b2,1)", "pose(b2,", "ell(p-vec3(.31,.51,.31)"],
    epaule: [0.27, 0.83, 0.03], a: 0.27, b: 0.24, r: [0.085, 0.075, 0.066], m: 1, main: 0.1, peau: [0.15, 0.36, 0.085], plus: "U(h,pose(br,abs(s-.42)-.04,.016),7);U(h,pose(br,abs(s-.42)-.016,.024),8);" },
  chat: { oter: ["U(h,co,5)", "ell(c-vec3(0,-.05,.06)", "tetechat(t,1.)", "length(p.xz-vec2(0,.45))-.125", "length(p-vec3(0,.725,.585))", "vec3(.1,.02,.13)", "vec3(.1,-.2,.1)", "vec3(-.14,-.2,.02)", "cap(q,vec3(.29,.87,.0)", "abs(ap-.3)", "ell(q-vec3(.115,.545,.53)"], sans: ["faceChat(h,t,1.,0);"],
    epaule: [0.27, 0.87, 0], a: 0.27, b: 0.24, r: [0.118, 0.108, 0.096], m: 7, main: 0.098, peau: [0.155, 0.062, 0.032], plus: "U(h,max(length(bq-s*bd)-.102,abs(s-.475)-.035)-.005,16);" },
  parrain: { oter: ["U(h,b1,4)", "pose(b1,", "(p-vec3(.235,.597,.535)).yz", "ell(p-vec3(.13,.6,.57)", "U(h,b2,4)", "pose(b2,", "tor(p-vec3(-.695,.4,.29)", "ell(p-vec3(-.69,.35,.35)", "(p-vec3(.1,.6,.59)).yz", "box(p-vec3(.1,.6,.68)", "U(h,br*.38,14)", "U(h,to*.44,14)", "abs(c.y-.075)-.05"],
    epaule: [0.4, 0.92, -0.01], a: 0.31, b: 0.27, r: [0.165, 0.145, 0.118], m: 4, main: 0.112, peau: [0.66, 0.36, 0.21], plus: "float an2=atan(bq.z,bq.y);U(h,pose(br,max(abs(abs(fract(an2*.9549)-.5)-.5)/.9549*.13-.0075,.05-s),.007),20);U(h,length(vec2(length(bq-s*bd)-.085,(s-.585)*.8))-.03,6);" },
  randonneur: { oter: ["os(p,vec3(.28,.9,0)", "length(p-vec3(.555,.85,.29))", "ell(p-vec3(.57,.91,.36)", "cap(p,vec3(.6,.02,.3)", "length(p-vec3(.56,1.5,.34))", "os(p,vec3(-.28,.9,0)", "length(p-vec3(-.295,.643,.365))", "ell(p-vec3(-.23,.64,.43)", "U(h,bw*.8,10)", "pose(bw,", "length(w-vec3(sin(a)*.268", "length(w.xy)-.27,w.z", "ell(w-vec3(0,0,.02)", "U(h,fe*.6,16)"], sans: ["vec3 hp=versCompagnon(p);float hb=length(hp-vec3(.1,1.1,0))-1.35;if(hb>.1)U(h,hb*HE,0);else{H a=compagnon(hp);U(h,a.d*HE,a.m+30);}"],
    epaule: [0.27, 0.9, 0], a: 0.27, b: 0.24, r: [0.125, 0.112, 0.095], m: 3, main: 0.102, peau: null, plus: "U(h,(length(vec2(length(bq-s*bd)-.075,s-.49))-.034)*.9,22);" },
  coureur: { oter: ["tennis(h,p,vec3(.17,0,.2)", "tennis(h,g,", "os(p,vec3(.14,.58,0)", "smax(c1,p.y-.375", "pose(c1,", "os(p,vec3(-.14,.58,0)", "smax(c2,p.z+.12", "pose(c2,", "U(h,smin(s1,s2,.06),4)", "pose(s1,", "pose(s2,", "os(p,vec3(-.34,.84,.03)", "length(p-vec3(-.5,.87,-.36))", "os(p,vec3(.34,.84,.03)", "ell(p-vec3(.49,.88,.43)", "p-vec3(-.5,.795,-.25)", "box(b,vec3(.225", "box(b-vec3(0,0,.016)", "U(h,gr,15)", "box(b-vec3(-.12+.08*k"],
    epaule: [0.25, 0.92, 0.01], a: 0.27, b: 0.25, r: [0.08, 0.074, 0.066], m: 1, main: 0.1, peau: null, sleeve: true,
    // il courait : le voilà debout, sur ses deux jambes ; la manche du maillot suit le bras tendu
    change: [["cap(q,vec3(.24,.93,0),vec3(.4,.78,.04),.108)", "cap(q,vec3(.24,.925,0),vec3(.45,.827,.0),.108)"], ["float ms=dot(mv,vec3(.72,-.66,.18))", "float ms=dot(mv,vec3(.9063,-.4226,0.))"]],
    plus: "tennis(h,q,vec3(.18,0,.08),8,9,9);U(h,cap(q,vec3(.17,.2,0),vec3(.155,.55,0),.092),1);float cj=cap(q,vec3(.175,.2,0),vec3(.17,.36,0),.102);U(h,smax(cj,p.y-.375,.03),9);U(h,pose(cj,abs(p.y-.352)-.011,.01),8);U(h,pose(cj,abs(p.y-.318)-.011,.01),8);float sj=smin(cap(q,vec3(.172,.46,0),vec3(.15,.6,0),.152),ell(p-vec3(0,.58,0),vec3(.31,.13,.26)),.06);sj=smax(sj,.4-p.y,.02);U(h,sj,4);U(h,pose(sj,abs(p.y-.418)-.016,.014),7);U(h,smax(length(vec2(length(bq-s*bd)-.07,(s-.33)*.6))-.022,.0-p.x,.01),8);" },
  gorille: { e: 0.84, oter: ["(br+fu)*.8,3", "U(h,smax(po,-p.y+.004,.02),5)", "pose(br,abs(av-.4)-.062", "pose(br,abs(av-.4)-.02"], sans: ["float br=smin(ell(q-vec3(.68,1.2,.1),vec3(.28,.27,.27)),rc(q,vec3(.74,1.1,.12),vec3(.9,.74,.2),.215,.175),.08);br=smin(br,rc(q,vec3(.9,.74,.2),vec3(.78,.28,.42),.2,.145),.06);"], change: [["min(tr,br)+fu-.016", "tr+fu-.016"]],
    epaule: [0.6, 1.22, 0.06], a: 0.4, b: 0.36, r: [0.25, 0.205, 0.16], m: 3, main: 0.17, peau: [0.1, 0.1, 0.115], grain: "pelage(p)", epaulette: [0.27, 0.26, 0.26], plus: "U(h,pose(br,abs(s-.6)-.062,.03)*.9,9);U(h,pose(br,abs(s-.6)-.02,.042)*.9,8);" },
  ours: { oter: ["(length(q-vec3(.5,.585,.33))-.128)", "ell(p-vec3(-.45,.56,.43)", "U(h,po,7)", "pose(po,hx,.014)", "pose(po,hx+.016", "length(m.xz)-.135", "length(m.xz)-.13,abs", "cap(m,vec3(-.03,.15,.15)", "ell(p-vec3(.5,.6,.46)", "ell(p-vec3(.25,.5,.7)"], change: [["co=smin(co,os(q,vec3(.4,.88,0),vec3(.6,.64,.14),vec3(.5,.58,.34),.15,.14,.12),.05);", "co=smin(co,BRAS_ICI,.07);"]],
    epaule: [0.36, 0.86, 0], a: 0.3, b: 0.26, r: [0.155, 0.145, 0.125], m: 0, main: 0.12, peau: [0.58, 0.31, 0.17], plus: "U(h,(length(vec2(length(bq-s*bd)-.09,s-.545))-.04)*.9,14);" },
  durag: { oter: ["U(h,br,4)", "pose(br,abs(ab-.17)", "ell(q-vec3(.7,.99,-.02)"], sans: ["float br=os(q,vec3(.28,.93,-.02),vec3(.52,.82,-.12),vec3(.67,.95,-.06),.115,.105,.09);"],
    // les pans du manteau tombent droit, entrouverts sur les albums
    change: [["v.xz=rot(.38)*v.xz;", "v.xz=rot(-.62)*v.xz;"], ["vec3 v=q-vec3(.3,.62,.1);", "vec3 v=q-vec3(.325,.6,.12);"]],
    epaule: [0.27, 0.92, -0.02], a: 0.28, b: 0.25, r: [0.122, 0.108, 0.094], m: 4, main: 0.104, peau: null, plus: "U(h,pose(br,abs(s-.48)-.03,.014),28);" },
  fee: { e: 0.8, oter: ["os(p,vec3(-.2,.9,0)", "length(p-vec3(-.32,.54,.28))", "os(p,vec3(.2,.9,0)", "length(p-vec3(.69,1.05,.3))", "cap(m,vec3(0,-.22,0)", "length(t.yz)-.155", "length(t.yz)-.175"],
    epaule: [0.18, 0.9, 0], a: 0.27, b: 0.25, r: [0.066, 0.061, 0.056], m: 4, main: 0.092, peau: [0.17, 0.072, 0.04] },
};

/** La sculpture debout, bras tendus. */
export function articulee(id) {
  const b = BRAS[id];
  let src = lire(id);
  for (const m of b.oter) src = retirer(src, m, id);
  for (const m of b.sans ?? []) src = remplacer(src, m, "", id);
  for (const [x, y] of b.change ?? []) src = remplacer(src, x, y, id);
  const E = b.epaule, long = b.a + b.b, pt = (k) => v(E.map((c, i) => +(c + D[i] * k).toFixed(4)));
  const os = `os(q,${pt(0)},${pt(b.a)},${pt(long)},${b.r.map(n).join(",")})`;
  const epaulette = b.epaulette ? `br=smin(br,ell(q-${v(E)},${v(b.epaulette)}),.08);` : "";
  const bras = `{vec3 bd=${v(D)},bq=q-${v(E)};float s=dot(bq,bd),br=${os};${epaulette}br=smax(br,s-${n(+(long + 0.02).toFixed(3))},.02);${b.m ? `U(h,(br${b.grain ? "+" + b.grain : ""})*.85,${b.m});` : ""}${b.plus ?? ""}}\n`;
  if (src.includes("BRAS_ICI")) src = src.replace("BRAS_ICI", `smax(${os},dot(q-${v(E)},${v(D)})-${n(+(long + 0.02).toFixed(3))},.02)`);
  // juste après l'ouverture de map(), une fois q défini
  const i = src.indexOf("H map("), j = src.indexOf(";", src.indexOf("vec3 q=vec3(abs(p.x),p.yz)", i)) + 1;
  return src.slice(0, j) + "\n" + bras + src.slice(j);
}

/** La couleur de peau d'une figurine, si elle n'est pas donnée : celle de sa matière 1. */
export const peau = (id) => BRAS[id].peau ?? lire(id).match(/m==1\)\{?[^r]*return vec3\(([^)]*)\)/)[1].split(",").map(Number);
