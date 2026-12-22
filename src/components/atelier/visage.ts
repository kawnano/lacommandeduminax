/**
 * Le visage qui vit, pour les figurines de l'atelier : les mêmes expressions que les autres (src/lib/expressions.ts), sculptées ici
 * dans la formule de la tête que dessine moteur.ts. Les 60 nombres d'un visage (`traits`) arrivent dans `X` ; leur sens est noté
 * dans src/components/figurines/visage3d.ts. Seul le moteur « vivant » s'en sert : les tuiles et le portrait enregistré gardent le visage au repos.
 */
import type { Reglages } from "@/lib/atelier";
import { VISAGES, type Visage } from "@/lib/visages";

/** Avant `map` : la surface de la peau vue de face, la bouche, et tout ce qui se pose sur le visage. */
export const VISAGE = `
uniform vec4 X[15];uniform vec2 K[28],Y;
float machoire(){return X[14].x*max(0.,X[10].x*X[10].y-.025)*.62;}
float peauZ(vec2 q){float y=q.y-1.36,v=q.y-1.18+machoire();
 return max(.44*sqrt(max(1.-q.x*q.x/.2304-y*y/.2025,0.)),.1+.27*sqrt(max(1.-q.x*q.x/.1024-v*v/.0256,0.)))+.004;}
// La distance à la bouche, vue de face (négative dedans) : son contour est un trait fermé de 28 points, calculé par contour().
float bouche(vec2 q){vec2 lo=vec2(X[9].x-X[9].z-.005,Y.x),hi=vec2(X[9].x+X[9].z+.005,Y.y),e=max(max(lo-q,q-hi),0.);if(e.x+e.y>.07)return length(e);
 float d=dot(q-K[0],q-K[0]),s=1.;
 for(int i=0,j=27;i<28;j=i,i++){vec2 a=K[j]-K[i],w=q-K[i],b=w-a*clamp(dot(w,a)/max(dot(a,a),1e-9),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(q.y>=K[i].y,q.y<K[j].y,a.x*w.y>a.y*w.x);if(all(c)||all(not(c)))s=-s;}
 return s*sqrt(d);}
// Le haut et le bas de la bouche à cet endroit, pour poser les dents.
vec2 bords(float x){float u=clamp((x-X[9].x)/max(X[9].z,.004),-1.,1.)*13.;int i=int(min(floor((acos(u/13.))*13./3.14159),12.));
 float a=K[i].x,b=K[i+1].x,t=clamp((x-a)/min(b-a,-1e-5),0.,1.);return vec2(mix(K[i].y,K[i+1].y,t),mix(K[27-i].y,K[26-i].y,t));}
// La peau rougit de colère ou verdit de dégoût, sans devenir plus claire qu'elle n'est.
vec3 teinter(vec3 c,float w){float t=X[13].w;return mix(c,(t>0.?vec3(.62,.05,.03):vec3(.24,.42,.1))*clamp(cPeau.x*1.6,.3,1.),min(1.,abs(t))*.36*w);}
float coeur(vec2 p){p.x=abs(p.x);p.y+=.55;if(p.y+p.x>1.)return length(p-vec2(.25,.75))-.3536;vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float etoile(vec2 p,float r){const vec2 a=vec2(.809,-.5878),b=vec2(-.809,-.5878);p.x=abs(p.x);p-=2.*max(dot(a,p),0.)*a;p-=2.*max(dot(b,p),0.)*b;p.x=abs(p.x);p.y-=r;vec2 c=.5*vec2(-b.y,b.x)-vec2(0,1);float h=clamp(dot(p,c)/dot(c,c),0.,r);return length(p-c*h)*sign(p.y*c.x-p.x*c.y);}
float goutte(vec3 p,vec2 c,float r){vec3 q=vec3(p.xy-c,p.z-peauZ(c)-.3*r);float t=clamp(q.y/(2.*r),0.,1.);return (length(q-vec3(0,2.*r*t,0))-r*mix(1.,.2,t))*.8;}
// Pose le visage sur la tête (te) et la rend creusée par la bouche.
float visage(inout H h,vec3 p,float te){
 if(p.z<.02)return te;
 // Loin de la tête, inutile de chercher ses traits : rien n'en dépasse de plus de .11.
 if(te>.3){U(h,te-.11,1);return te;}
 float t0=te,zs=peauZ(p.xy),dz=p.z-zs;
 // les joues qui montent
 vec2 jo=(vec2(abs(p.x),p.y)-vec2(max(.2,X[9].z+.07),X[9].y+.12))/vec2(.11,.09);te-=.02*min(X[14].y,1.)*exp(-dot(jo,jo));t0=te;
 float d=bouche(p.xy),e=X[10].w,o=smoothstep(.004,.03,X[10].x);
 if(e>.0005){
  if(o>0.){
   float fond=min(.085,.012+X[10].x*.75);te=smax(te,-max(d,zs-fond-p.z),.014);
   if(o>.3&&d<.03){
    vec2 bo=bords(p.x);float yT=bo.x,yB=bo.y;
    float a=min(.058,X[10].x*.6)*min(X[11].y,1.),b=min(.046,X[10].x*.42)*X[11].z;
    if(a>.004)U(h,smax(max(d,yT-a-p.y),abs(dz+.019)-.01,.008)*.8,28);
    if(b>.004)U(h,smax(max(d,p.y-yB-b),abs(dz+.019)-.01,.008)*.8,28);
    if(X[11].w>.05&&X[12].x<.05){float bas=X[9].y-X[10].x*X[10].y;U(h,max(ell(p-vec3(X[9].x,bas+X[10].x*.06,zs-.05),vec3(X[9].z*.6,X[10].x*.36,.04)),d)*.8,29);}
   }
   if(uLev>0)U(h,(length(vec2(max(abs(d-.007)-.002,0.),t0))-.0095)*.8,13);
  }
  // fermée : le trait de la sculpture, ou des lèvres
  float f=e*(1.-o);if(f>.001)U(h,max(smax(d-f,abs(t0)-.012,.012),.1-p.z)*.8,13);
  if(X[12].x>.05){float bas=X[9].y-X[10].x*X[10].y,r=min(.056,X[9].z*.72),l=.105*X[12].x*(uBa>2?.55:uBa>1?.7:1.),sort=smoothstep(bas+.05,bas-.002,p.y);
   vec2 q=vec2(p.x-X[9].x,p.y-clamp(p.y,bas-l+r*.8,bas+.05));q.y*=1.25;
   float ep=p.z-peauZ(vec2(p.x*.7,max(p.y,1.1)))-mix(-.055,uBa>2?.1:uBa>1?.055:.019,sort)+.0035*exp(-q.x*q.x*7000.)*sort;
   U(h,(length(vec3(q,ep*1.9))-r)*.5,29);}
 }
 int fo=int(X[8].w+.5);
 for(int i=0;i<2;i++){float c=i==0?1.:-1.;vec4 E=X[3+i],B=X[5+i];vec2 a=p.xy-E.xy;
  if(fo==0){
   float pl=1.-smoothstep(.02,.05,E.w),ry=mix(E.w,max(E.w,.02),pl),oz=X[7].x;
   vec2 b=a;b.y+=B.x*(min(a.x*a.x/(E.z*E.z),1.5)-.45);
   float ou=ell(vec3(b,p.z-oz),vec3(E.z,ry,X[7].y)),fe=length(vec3(max(abs(b.x)-E.z+.018,0.),b.y,dz))-.018;
   U(h,mix(ou,fe,pl)*.9,26);
   float vi=smoothstep(.018,.034,E.w),bl=X[7].w,pu=bl>.02?clamp(X[8].x/.052,.4,1.):1.;vec2 r=vec2((bl>.02?X[8].z:0.)+.02*pu,.03*min(pu,ry/.07));
   if(vi>.1&&r.y+.008<B.y+B.z*r.x*c)U(h,length(vec3(a-r,p.z-oz-X[7].y*sqrt(max(0.,1.-dot(r/vec2(E.z,ry),r/vec2(E.z,ry))))))-.0132*vi*mix(1.,X[7].z,.85)*mix(.7,1.,pu),12);
   if(pl<.9){float g=ell(vec3(a,p.z-oz),vec3(E.z+.006,ry+.006,X[7].y+.007));
    if(B.y<8.)U(h,smax(g,B.y+B.z*a.x*c-a.y,.008),27);
    if(B.w>-8.)U(h,smax(g,a.y-B.w,.008),27);}
   if(uCils==1){float y=E.y-.07+ry+min(B.y-ry,0.)*.8-B.x*.5*pl,k=clamp(ry/.07,.3,1.2);vec3 q=vec3(p.x*c,p.y-y,p.z);
    U(h,cap(q,vec3(.205,.058*k,.43),vec3(.25,.02+.065*k,.415),.009),11);U(h,cap(q,vec3(.19,.07*k,.437),vec3(.22,.025+.085*k,.43),.008),11);U(h,cap(q,vec3(.215,.04*k,.425),vec3(.262,.01+.045*k,.4),.008),11);}
  }else{
   float k=.088*E.z/.052,f;
   if(fo<3){f=fo==1?coeur(a/(k*1.65))*k*1.65:etoile(a,k*1.1)-.006;U(h,(length(max(vec2(f+.012,abs(dz-.004)-.004),0.))+min(max(f+.012,abs(dz-.004)-.004),0.)-.012)*.8,29+fo);}
   else{vec3 q=vec3(a.x*c/k,a.y/k,dz/k);f=fo==3?min(cap(q,vec3(-.62,-.62,0),vec3(.62,.62,0),.2),cap(q,vec3(-.62,.62,0),vec3(.62,-.62,0),.2)):min(cap(q,vec3(.76,.74,0),vec3(-.62,0,0),.2),cap(q,vec3(.76,-.74,0),vec3(-.62,0,0),.2));U(h,f*k*.85,11);}
  }
  // sourcils : un bâton que l'on plie
  vec4 s=X[i];vec3 q=vec3(p.x*c,p.y,dz);float v=clamp((q.x-s.x)/(s.z-s.x),0.,1.)*2.-1.;q.y-=(X[2][i]+(uSo==1?.027:0.))*(1.-v*v);
  U(h,rc(q,vec3(s.xy,0),vec3(s.zw,0),X[2].z,X[2].w)*.9,2);
  // larmes
  if(X[12].z>.01)for(int k=0;k<2;k++){if(k==1&&X[12].z<1.01)break;float t=X[13].y,f=X[12].z<.99?.12+.06*sin(t*2.):fract(t*.75+.5*float(k)+.23*float(i)),r=min(1.,X[12].z)*.026*smoothstep(0.,.12,f)*smoothstep(1.,.85,f);
   if(r>.003)U(h,goutte(p,vec2(E.x+c*(.035+.045*f),E.y-.07-.25*f),r),32);}
 }
 if(X[12].w>.1)U(h,goutte(p,vec2(-.315,1.54-.0175*sin(X[13].y*1.7)),.032*X[12].w),32);
 return te;}
`;

/** Dans `mat` : les couleurs du visage, et la peau qui rougit. */
export const COULEURS_VISAGE = `
 if(m==1&&p.y>.9&&p.z>.05){vec3 c=cPeau;float d=bouche(p.xy);
  if(X[10].x>.004&&d<.004&&p.z<peauZ(p.xy)-.012){g=.6;return mix(c*.5,vec3(.13,.012,.014),smoothstep(.012,.03,peauZ(p.xy)-p.z));}
  c=teinter(c,smoothstep(.965,1.1,p.y)*smoothstep(.08,.32,p.z));
  vec2 e=(vec2(abs(p.x),p.y)-vec2(max(.2,X[9].z+.06),1.22))/vec2(.1,.07);
  return mix(c,vec3(min(1.,c.x*1.05+.04),c.y*.42,c.z*.42),.5*min(X[12].y,1.)*exp(-dot(e,e)));}
 if(m==26){g=1.;int i=p.x>0.?0:1;vec4 E=X[3+i];float b=smoothstep(.02,.5,X[7].w)*smoothstep(.02,.05,E.w);vec2 a=(p.xy-E.xy-vec2(X[7].w>.02?X[8].z:0.,0))/min(X[8].xy,E.zw*.98);return mix(vec3(.008),vec3(.92,.9,.87),b*smoothstep(.95,1.05,length(a)));}
 if(m==27)return teinter(cPeau,1.)*vec3(.93,.9,.9);if(m==28){g=.8;return vec3(1.3,1.26,1.18);}if(m==29){g=.7;return vec3(.78,.2,.2);}
 if(m==30){g=1.;return vec3(.74,.015,.05);}if(m==31){g=1.;return vec3(.95,.56,.05);}if(m==32){g=1.;return vec3(.36,.68,.95);}
`;

/** Où sont les yeux, les sourcils et la bouche d'une figurine de l'atelier : ceux de la figurine neutre, aux sourcils près. */
export function visageDe(r: Reglages): Visage {
  const base = VISAGES.base;
  const [cx, cy, large, creux] = base.bouche;
  return {
    ...base,
    sourcil: r.sourcils === 1 ? [0.1, 1.468, 0.27, 1.477, 0.015, 0.008] : base.sourcil,
    bouche: [cx, cy, large, creux, r.levres ? 0.021 : base.bouche[4]],
    moustache: r.barbe ? 1.185 : undefined,
  };
}

/** Le dessous du nez : une bouche grande ouverte ne monte pas plus haut. */
const NEZ = 1.232;

/** La bouche reste sous le nez et la moustache. Change `X` sur place. */
export function caler(X: Float32Array, moustache?: number): Float32Array {
  const joue = X[56];
  const haut = moustache ?? NEZ;
  const coin = moustache ? Math.min(1, joue * 2) * (X[37] + Math.max(0, X[39]) - moustache) : 0;
  if (coin > 0) {
    X[39] -= coin * 0.5;
    X[37] -= coin * 0.5;
  }
  const trop = joue * (X[37] + Math.max(0, Math.min(X[39], 0)) + X[40] * (1 - X[41]) + X[43] + 0.012 - haut);
  if (trop <= 0) return X;
  const monte = X[40] * (1 - X[41]);
  const bas = X[40] * X[41];
  const garde = Math.max(monte * (moustache ? 0.2 : 0.4), monte - trop);
  X[37] -= Math.max(0, trop - (monte - garde)) * (moustache ? 1 : 0.7);
  X[40] = garde + bas;
  if (X[40] > 1e-6) X[41] = bas / X[40];
  return X;
}

/** Le contour de la bouche décrite par `X` : 14 points en haut (du coin +x au coin −x), 14 en bas dans l'autre sens, puis ses limites basse et haute. */
export function contour(X: Float32Array, sortie = new Float32Array(58)): Float32Array {
  const [cx, cy, large, k, ouvre, bas, coins] = X.subarray(36, 43);
  const w = Math.max(large, 0.004);
  const W = w * 0.92;
  const arc = Math.abs(k) > 0.004 && Math.abs(k) < W;
  const r = arc ? (W * W + k * k) / (2 * k) : 0;
  let y0 = 9;
  let y1 = -9;
  for (let i = 0; i < 14; i++) {
    const u = Math.cos((Math.PI * i) / 13);
    let y = arc ? r - Math.sign(r) * Math.sqrt(Math.max(r * r - u * u * W * W, 0)) : k * u * u;
    y += cy + X[44] * u + X[54] * 0.011 * Math.sin(u * w * 62 + X[53] * 9) * (1 - 0.5 * u * u);
    const h = ouvre * Math.pow(Math.max(1 - u * u, 0), coins);
    const haut = y + h * (1 - bas);
    const dessous = y - h * bas;
    sortie[i * 2] = sortie[(27 - i) * 2] = cx + u * w;
    sortie[i * 2 + 1] = haut;
    sortie[(27 - i) * 2 + 1] = dessous;
    y0 = Math.min(y0, dessous);
    y1 = Math.max(y1, haut);
  }
  sortie[56] = y0;
  sortie[57] = y1;
  return sortie;
}
