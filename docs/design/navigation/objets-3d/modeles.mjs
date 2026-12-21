// La pose « La frime » et les lunettes du Bazar, posées sur la vraie figurine du nain (maquette « Navigation et progression »).
// node modeles.mjs [fin] : écrit travail/liste.json (essai rapide sans « fin »), à calculer avec rendre.mjs puis finir.py.
import fs from "node:fs";
import path from "node:path";
const F = path.join(import.meta.dirname, "../../comptoir/figurines"), T = path.join(import.meta.dirname, "travail");
fs.mkdirSync(T, { recursive: true });
const nain = fs.readFileSync(F + "/nain.glsl", "utf8");
const STAR=`float st(vec2 p,float r,float rf){const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(.587785252,.809016994)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}`;
// Une monture et ses verres, dans le repère de la tête.
const L=(a,b)=>`{vec3 s=vec3(abs(t.x),t.yz)-vec3(.19,1.385,.47);s.xz=rot(.2)*s.xz;vec2 w=s.xy;w.x/=1.+.55*w.y;w.y+=-.03*w.x/.2;float a=length(max(abs(w)-vec2(.085,.055),0.))+min(max(abs(w.x)-.085,abs(w.y)-.055),0.)-.075;float f=max(abs(a)-.022,abs(s.z)-.03);U(k,(length(max(vec2(abs(a)-.014,abs(s.z)-.022),0.))-.012)*.7,${a});U(k,max(a,abs(s.z)-.012)*.7,${b});U(k,cap(vec3(abs(t.x),t.yz),vec3(0,1.415,.5),vec3(.06,1.415,.495),.022),${a});U(k,cap(vec3(abs(t.x),t.yz),vec3(.35,1.44,.43),vec3(.5,1.4,.02),.024),${a});}`;
const ACC = { fumees: L(26, 27), cerise: L(28, 29) };
const MAT="if(m==26){g=1.;return vec3(.012,.014,.02);}if(m==27){g=1.;return vec3(.018,.03,.05);}if(m==28){g=1.;return vec3(.62,.03,.025);}if(m==29){g=1.;return vec3(.07,.01,.02);}";
function perso(acc,frime){let s=nain;
 if(frime){s=s.replace('vec3(.43,.52,.12),vec3(.47,.68,.28),.095,.085,.075),4);U(h,length(p-vec3(.49,.74,.33))-.095,1);','vec3(.52,.66,.1),vec3(.7,.95,.16),.095,.085,.075),4);U(h,length(p-vec3(.74,1.03,.18))-.095,1);')
  .replace('vec3 m=(p-vec3(.5,.84,.4))/.72;m.xz=rot(-.35)*m.xz;m.yz=rot(.32)*m.yz;','vec3 m=(p-vec3(.78,1.2,.22))/.72;m.xy=rot(-.25)*m.xy;m.yz=rot(-1.0)*m.yz;')
  .replace('yeux(k,t,.17,1.37,.395,1.05,11,12);','U(k,ell(t-vec3(.17,1.37,.395),vec3(.055,.074,.04)),11);U(k,length(t-vec3(.191,1.402,.43))-.014,12);{vec2 w=t.xy-vec2(-.18,1.335);U(k,max(max(abs(length(w*vec2(.9,1.))-.06)-.013,-w.y),max(abs(te)-.014,.1-t.z))*.8,11);}')
  .replace('sourire(t,te,vec2(.0,1.235),.115,.015,.045)','sourire(t,te,vec2(.02,1.25),.15,.02,.05)');
  if(s.split('1.2,.22').length<2||!s.includes('vec2 w=')||!s.includes('.15,.02,.05'))throw 1}
 if(acc)s=s.replace('U(h,k.d*HS,k.m);',ACC[acc]+'U(h,k.d*HS,k.m);');
 return STAR+s.replace(/vec3 mat\(int m,vec3 p,out float g\)\{/,x=>x+MAT)}
const fin = process.argv[2] === "fin";
const liste = [["", 1], ["fumees", 0], ["fumees", 1], ["cerise", 0], ["cerise", 1]].map(([a, f]) => {
  const nom = [f ? "frime" : "nain", a].filter(Boolean).join("-");
  return { nom, src: perso(a, f), w: fin ? 480 : 240, h: fin ? 640 : 320, n: fin ? 40 : 6, angle: 0.28, zoom: 2.9, vue: [0.55, 7.5, 1.13], out: `${T}/${nom}.png` };
});
fs.writeFileSync(T + "/liste.json", JSON.stringify(liste));
