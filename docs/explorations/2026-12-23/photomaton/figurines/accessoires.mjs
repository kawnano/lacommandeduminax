// Les mains et les accessoires du photomaton. Les accessoires sont ceux que les figurines du site tiennent déjà : leurs lignes sont lues
// dans leur .glsl, puis recentrées sur l'endroit où la main les prend. Repère d'un accessoire : la main à l'origine, debout le long de y,
// l'avant vers +z. Quelques nouveaux sont sculptés ici. MODELES[nom] = { src, zoom, vue }.
import { lire } from "./sculptures.mjs";

const C = "vec3(0.,1.27778,0.)"; // le centre du cuiseur : l'origine du fichier

/** Prend des morceaux du map() d'une figurine. `garder` : le début et la fin de chaque morceau ; `prise` : où la main tient l'objet ; `tourne` : code GLSL qui redresse. */
function extraire(id, morceaux, prise, { e = 1, tourne = "", avant = "" } = {}) {
  const src = lire(id), map = src.slice(src.indexOf("H map("));
  const corps = morceaux.map(([a, b]) => { const i = map.indexOf(a), j = map.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`${id} : ${i < 0 ? a : b}`); return map.slice(i, j + b.length); }).join("\n");
  const aides = src.slice(0, src.indexOf("H map(")), mat = src.slice(src.indexOf("vec3 mat("));
  const ici = `vec3 ici(vec3 p){p-=${C};${tourne}return p+vec3(${prise.map((x) => (Number.isInteger(x) ? x + "." : x)).join(",")})*${e.toFixed(3)};}\n`;
  return `${aides}\n${ici}H map(vec3 p){H h=H(1e3,0);p=ici(p)/${e.toFixed(3)};vec3 q=vec3(abs(p.x),p.yz);${avant}\n${corps}\nh.d*=${e.toFixed(3)};return h;}\n${mat.replace("vec3 mat(", "vec3 mat0(")}\nvec3 mat(int m,vec3 p,out float g){return mat0(m,ici(p),g);}`;
}
const neuf = (map, mat, aides = "") => `${aides}\nH map(vec3 p){H h=H(1e3,0);p-=${C};vec3 q=vec3(abs(p.x),p.yz);\n${map}\nreturn h;}\nvec3 mat(int m,vec3 p,out float g){g=.5;p-=${C};${mat}return vec3(.8);}`;

const pres = { zoom: 9, vue: [0.9, 7.5, 1.27778] };

/* ---------- Les mains, sculptées en grand (6 fois) : la gauche, bras vers +x, paume vers l'avant, pouce en haut ---------- */
const GRANDE = 4.8, REDUIT = 0.8; // l'index tendu doit tenir dans la boule du cuiseur
const doigt = (y, a, l, r = 0.17) => `m=smin(m,rc(p,vec3(.28,${y.toFixed(3)},.02),vec3(${(0.28 + l * Math.cos(a)).toFixed(3)},${(y + l * Math.sin(a)).toFixed(3)},.05),${r},${(r * 0.9).toFixed(3)}),.07);`;
const plie = (y) => `m=smin(m,smin(rc(p,vec3(.2,${y.toFixed(2)},-.1),vec3(.44,${y.toFixed(2)},.12),.17,.17),rc(p,vec3(.44,${y.toFixed(2)},.12),vec3(.16,${y.toFixed(2)},.34),.17,.16),.06),.05);`;
const paume = "float m=smin(ell(p-vec3(-.08,0,0),vec3(.5,.46,.32)),cap(p,vec3(-.62,0,0),vec3(-.2,0,0),.3),.2);";
const poignee = "float m=smin(ell(p-vec3(-.1,0,0),vec3(.46,.44,.36)),cap(p,vec3(-.62,0,0),vec3(-.2,0,0),.3),.2);";
const MAINS = {
  ouverte: paume + doigt(0.27, 0.32, 0.6) + doigt(0, 0, 0.68) + doigt(-0.27, -0.32, 0.56) + "m=smin(m,rc(p,vec3(-.16,.3,.08),vec3(.1,.78,.16),.18,.15),.1);",
  detendue: paume + "m=smin(m,ell(p-vec3(.28,-.02,.08),vec3(.42,.42,.3)),.14);m=smin(m,rc(p,vec3(-.12,.3,.12),vec3(.22,.5,.32),.17,.14),.1);",
  poing: poignee + plie(0.27) + plie(0) + plie(-0.27) + "m=smin(m,rc(p,vec3(-.1,.3,.24),vec3(.26,.22,.5),.16,.14),.04);",
  pouce: poignee + plie(0.22) + plie(-0.04) + plie(-0.29) + "m=smin(m,rc(p,vec3(-.06,.3,.08),vec3(-.02,.92,.04),.19,.175),.09);",
  victoire: poignee + plie(-0.27) + "m=smin(m,rc(p,vec3(-.06,.24,.26),vec3(.22,-.06,.5),.16,.14),.04);" + doigt(0.24, 0.3, 0.86, 0.165) + doigt(-0.02, -0.22, 0.88, 0.165),
  index: poignee + plie(0) + plie(-0.27) + "m=smin(m,rc(p,vec3(-.08,.3,.24),vec3(.22,.14,.48),.16,.14),.04);" + doigt(0.25, 0.03, 0.9, 0.168),
};

export const MODELES = {};
for (const [nom, forme] of Object.entries(MAINS)) MODELES[`main-${nom}`] = { ...pres, zoom: 5.5, src: neuf(`p/=${REDUIT};${forme}U(h,m*${REDUIT},1);`, "g=.55;return vec3(1.);"), main: true };

const V2 = (nom, src, plus = {}) => { MODELES[nom] = { ...pres, src, ...plus }; };

V2("megaphone", extraire("nain", [["vec3 m=(p-vec3(.5,.84,.4))/.72;", "vec3(0,0,-.1),.065)*.72,10);"]], [0.49, 0.74, 0.33], { e: 0.75, tourne: "p.yz=rot(-.32)*p.yz;p.xz=rot(.35)*p.xz;" }));
V2("casque", extraire("nain", [["vec3 c=p-vec3(-.42,.52,.22);", "-c.y-.05,.01),7);"]], [-0.42, 0.46, 0.22], { e: 0.75, tourne: "p.yz=rot(-.35)*p.yz;p.xy=rot(.5)*p.xy;" }));
V2("sceptre", extraire("gobelin", [["U(h,cap(p,vec3(-.62,.02,.42)", ".018,.008),7);}"]], [-0.604, 0.86, 0.413]), { zoom: 5 });
V2("chat-roux", extraire("chat", [["vec3 c=p-vec3(0,.61,.4);", "vec3(-.4,-.14,.14),.035),.05),5);"]], [0, 0.45, 0.4]), { zoom: 7 });
V2("feutre", extraire("parrain", [["vec3 c=(p-vec3(-.52,.37,.47))/.46;", "abs(c.y-.075)-.05,.01)*.44,8);"]], [-0.52, 0.37, 0.47], { tourne: "p.xy=rot(-.12)*p.xy;p.yz=rot(-1.3)*p.yz;" }));
V2("baton", extraire("randonneur", [["U(h,cap(p,vec3(.6,.02,.3),vec3(.56,1.5,.34),.026),5);", "vec3(.56,1.5,.34))-.045,5);"], ["vec3 x=p-vec3(.565,1.36,.335);", "U(h,fe*.6,16);"]], [0.577, 0.91, 0.324]), { zoom: 4.6 });
V2("bouclier", extraire("randonneur", [["vec3 w=p-vec3(-.3,.58,.56);", "ell(w-vec3(0,0,.02),vec3(.08,.08,.06)),15);"]], [-0.3, 0.58, 0.46], { tourne: "p.xz=rot(.22)*p.xz;" }));
V2("tablette", extraire("coureur", [["vec3 b=p-vec3(.46,1.02,.5);", "vec3(.022,.012+.012*k,.008),.004),16);}"]], [0.46, 0.87, 0.47], { tourne: "p.yz=rot(-.22)*p.yz;p.xz=rot(-.25)*p.xz;" }));
V2("miel", extraire("ours", [["vec3 m=p-vec3(.34,.62,.56);", "vec3(.07,.08,.18),.026),.04),8);"]], [0.34, 0.5, 0.52]));
V2("maillet", extraire("fee", [["vec3 m=p-vec3(.69,1.05,.3);", "abs(abs(t.x)-.17)-.045,.03),8);"]], [0.69, 1.02, 0.3], { e: 0.8, tourne: "p.xy=rot(-.12)*p.xy;" }), { zoom: 6 });

// Nouveaux
V2("album", neuf(`vec3 b=p-vec3(0,.2,0);U(h,box(b,vec3(.2,.2,.02),.012),1);U(h,smax(abs(length(b.xy)-.1)-.03,abs(b.z)-.027,.004),2);U(h,smax(length(b.xy)-.035,abs(b.z)-.029,.004),3);
 vec3 d=b-vec3(.14,0,-.004);U(h,smax(length(d.xy)-.18,abs(d.z)-.007,.004),4);U(h,smax(abs(fract(length(d.xy)*32.)-.5)/32.-.004,max(length(d.xy)-.17,abs(d.z)-.0095),.002),5);U(h,smax(length(d.xy)-.055,abs(d.z)-.011,.004),3);`,
  "if(m==1){g=.5;return vec3(.78,.42,.05);}if(m==2){g=.5;return vec3(.05,.12,.33);}if(m==3){g=.5;return vec3(.68,.05,.035);}if(m==4){g=.9;return vec3(.014,.014,.018);}if(m==5){g=.95;return vec3(.05,.05,.06);}"));
V2("micro", neuf(`U(h,rc(p,vec3(0,-.16,0),vec3(0,.13,0),.03,.045),1);U(h,smax(length(p.xz)-.05,abs(p.y-.135)-.018,.008),2);U(h,length(p-vec3(0,.215,0))-.082,3);U(h,length(vec2(length(p.xz)-.081,p.y-.215))-.012,2);U(h,box(p-vec3(0,.02,.043),vec3(.012,.022,.01),.006),4);`,
  "if(m==1){g=.6;return vec3(.03,.035,.06);}if(m==2){g=1.;return vec3(.78,.45,.08);}if(m==3){g=1.45;return vec3(.55,.57,.62);}if(m==4){g=.8;return vec3(.7,.04,.04);}"));
// La Cloche d'or : le trophée de The Jungles, une cloche de service sur son socle
V2("cloche-or", neuf(`float so=smax(length(p.xz)-.105-.02*smoothstep(-.02,-.09,p.y),abs(p.y+.05)-.05,.015);U(h,so,1);U(h,smax(length(p.xz)-.112,abs(p.y+.035)-.012,.006),2);U(h,rc(p,vec3(0,.0,0),vec3(0,.12,0),.045,.03),2);U(h,length(p-vec3(0,.075,0))-.05,2);
 vec3 c=p-vec3(0,.15,0);U(h,smax(length(c.xz)-.235,abs(c.y)-.014,.012),2);float d=smax(length(c/vec3(1.,.95,1.))-.2,-c.y+.012,.01);U(h,d,2);U(h,length(vec2(length(c.xz)-.2,c.y-.025))-.014,3);U(h,cap(c,vec3(0,.19,0),vec3(0,.225,0),.02),2);U(h,length(c-vec3(0,.25,0))-.034,2);`,
  "if(m==1){g=.75;return vec3(.24,.03,.045);}if(m==2){g=1.;return vec3(.92,.58,.13);}if(m==3){g=1.;return vec3(.6,.3,.05);}"));
// La pancarte : une ardoise sur son manche ; le studio y écrit
V2("pancarte", neuf(`U(h,cap(p,vec3(0,-.2,0),vec3(0,.2,0),.026),1);vec3 b=p-vec3(0,.38,.02);U(h,box(b,vec3(.4,.21,.028),.025),2);U(h,box(b-vec3(0,0,.022),vec3(.365,.175,.012),.008),3);for(int i=0;i<4;i++){vec2 s=vec2(i%2==0?-1.:1.,i<2?-1.:1.);U(h,length(b-vec3(s*vec2(.378,.188),.03))-.012,4);}`,
  "if(m==1){g=.4;return vec3(.42,.2,.07);}if(m==2){g=.45;return vec3(.5,.25,.09);}if(m==3){g=.3;return vec3(.86,.83,.75);}if(m==4){g=1.;return vec3(.75,.45,.1);}"), { zoom: 6, vue: [0.9, 7.5, 1.5] });
V2("ballon", neuf(`vec3 b=p-vec3(0,.12,.1);float r=.2,d=length(b)-r;U(h,d,1);vec3 n=normalize(b);float f=1.618034,k=1e3;
 vec3 a=abs(n);float x=max(max(dot(a,normalize(vec3(0.,1.,f))),dot(a,normalize(vec3(1.,f,0.)))),dot(a,normalize(vec3(f,0.,1.))));U(h,smax(d-.004,(.94-x)*.25,.004),2);`,
  "if(m==1){g=.75;return vec3(.86,.85,.83);}if(m==2){g=.75;return vec3(.02,.025,.06);}"));
V2("coeur", neuf(`vec3 b=p-vec3(0,.27,0);vec2 k=vec2(abs(b.x),b.y+.16)/.3;float c=k.x+k.y>1.?length(k-vec2(.25,.75))-.353553:min(length(k-vec2(0,1)),length(k-.5*max(k.x+k.y,0.)))*sign(k.x-k.y);c*=.3;U(h,length(vec2(max(c+.055,0.),b.z))-.055+min(c+.055,0.)*0.,1);U(h,cap(p,vec3(0,-.16,0),vec3(0,.13,0),.018),2);`,
  "if(m==1){g=.85;return vec3(.78,.03,.06);}if(m==2){g=.5;return vec3(.85,.83,.8);}"));
export const ECHELLE_MAIN = GRANDE;

// La caisse où l'on monte au second rang : trois planches par face, un cadre, des clous. Posée au sol (y = 0 en sculpture), haute de 0,55.
V2("caisse", neuf(
  "vec3 b=p-vec3(0,-1.00278,0);float ci=box(b,vec3(.5,.255,.4),.02);float ry=abs(fract(b.y/.17+.5)-.5)*.17;ci=min(max(ci,.01-ry),box(b,vec3(.485,.24,.385),.02));U(h,ci,1);" +
  "vec3 k=abs(b);float ca=box(k-vec3(.485,0,.385),vec3(.05,.272,.05),.014);ca=min(ca,box(k-vec3(0,.237,.4),vec3(.53,.038,.03),.012));ca=min(ca,box(k-vec3(.5,.237,0),vec3(.03,.038,.43),.012));U(h,ca,2);" +
  "float to=box(b-vec3(0,.245,0),vec3(.525,.028,.425),.012);U(h,max(to,.008-abs(fract(b.z/.17+.5)-.5)*.17),1);" +
  "U(h,length(vec3(k.x-.485,abs(k.y-.13)-.05,k.z-.437))-.014,3);",
  "if(m==1){g=.35;return vec3(.56,.33,.14)*(.92+.08*sin(p.x*9.+p.y*31.));}if(m==2){g=.35;return vec3(.4,.21,.075);}if(m==3){g=.8;return vec3(.55,.5,.42);}"), { zoom: 6, vue: [0.9, 8.5, 0.35] });
