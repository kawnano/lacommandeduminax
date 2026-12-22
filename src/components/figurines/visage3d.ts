/**
 * Le visage qui bouge, posé en direct sur les figurines 3D (.corps et .tete), sans recalculer leurs modèles.
 *
 * Au chargement, `preparerVisage` retire du modèle les yeux, les sourcils et la bouche d'origine (ce sont des morceaux à part),
 * et relève la forme de la peau à cet endroit. Ensuite `dessiner` sculpte le visage par-dessus, dans la carte graphique,
 * avec les volumes des modèles d'origine (docs/design/comptoir/figurines/*.glsl) et la même lumière : au repos,
 * la figurine est la même qu'avant ; la bouche s'ouvre vraiment, avec des dents et une langue dedans.
 *
 * Les nombres d'une expression viennent de src/lib/expressions.ts, la place des traits de src/lib/visages.ts.
 * Mode d'emploi : docs/design/expressions/LISEZMOI.md.
 */
import { MENTON, type Couleur, type Visage } from "@/lib/visages";

/** La partie de la tête que le visage couvre, dans le repère de la tête. */
const ZONE = { x0: -0.45, x1: 0.45, y0: 0.86, y1: 1.76, z0: 0.05, z1: 0.78 };
const N = 96;

const SOMMET = `#version 300 es
layout(location=0)in vec3 p;uniform mat4 P;out vec3 F;void main(){F=p;gl_Position=P*vec4(p,1);gl_Position.z=0.;}`;

const PIXEL = `#version 300 es
precision highp float;precision highp sampler2D;
in vec3 F;layout(location=0)out vec4 s;
uniform vec4 oeil;uniform vec4 prof;uniform mat3 rot;uniform vec3 L[9];uniform vec4 X[14];uniform sampler2D H,T,S1,S2;uniform float bas;uniform vec4 lapin;
uniform vec3 cPoils,cTrait,cBlanc,cPeau,teinte;uniform float gPeau,ecran,cils,lueur,avant;
const vec2 Z0=vec2(${ZONE.x0},${ZONE.y0}),Z1=vec2(${ZONE.x1},${ZONE.y1});
float ell(vec3 p,vec3 r){float k=length(p/r),l=length(p/(r*r));return k*(k-1.)/max(l,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float cap2(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);return (length(q-e*h)-mix(r1,r2,h))*.85;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float Z(vec2 p){return texture(H,(p-Z0)/(Z1-Z0)).r;}
// La bouche, à plat. rive : hauteur du bord du haut et du bas pour x de -1 à 1.
vec2 rive(float c,float x){float u=max(1.-c*c,0.),h=pow(u,X[10].z),k=c*c,b=X[10].w*sqrt(max(1.-k*k*k*k,0.)),m=X[9].w*c*c+X[11].x*c+X[13].z*.011*sin(x*62.+X[13].y*9.)*(1.-.5*c*c);
 return vec2(m+X[10].x*(1.-X[10].y)*h+b,m-X[10].x*X[10].y*h-b);}
// Négatif dedans.
float bord(vec2 p,out float haut,out float bas){float w=X[9].z+X[10].w,t=(p.x-X[9].x)/w;vec2 v=rive(clamp(t,-1.,1.),p.x);
 float y=p.y-X[9].y;haut=v.x-y;bas=y-v.y;return max(max(-haut,-bas),(abs(t)-1.)*w);}
float bouche(vec2 p,out float haut,out float bas){float a,b;vec2 e=vec2(.003,0);float g=bord(p,haut,bas);if(g>0.)return g;
 vec2 d=vec2(bord(p+e,a,b)-bord(p-e,a,b),bord(p+e.yx,a,b)-bord(p-e.yx,a,b))/.006;return g/clamp(length(d),1.,40.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/max(dot(e,e),1e-9),0.,1.));}
float contour(vec2 p){p-=X[9].xy;float w=X[9].z+X[10].w,d=1.;vec2 a=vec2(-w,rive(-1.,X[9].x-w).x),b=a;for(int i=1;i<17;i++){float c=-cos(3.14159*float(i)/16.);vec2 v=rive(c,X[9].x+c*w),n=vec2(c*w,v.x),l=vec2(c*w,v.y);d=min(d,min(seg(p,a,n),seg(p,b,l)));a=n;b=l;}return d;}
// La peau, creusée par la bouche. m : 0 peau, 1 bouche, 2 dents, 3 langue. Rend la profondeur du creux.
float creux(vec2 p,out int m){m=0;if(X[10].w<0.)return 0.;vec2 c=p-vec2(X[9].x,X[9].y);float w=X[9].z;
 if(abs(c.x)>w+.05||c.y>X[10].x+.12||c.y<-X[10].x-.24)return 0.;
 float ha,ba,d=bouche(p,ha,ba),z=0.;
 if(d<0.){m=1;z=-smoothstep(0.,1.,-d/(.012+X[10].x*.25))*min(.1,.01+X[10].x*1.1);
  if(ecran<.5&&X[10].x>.012){
   float ht=X[11].y>1.5?1.:X[11].y*min(.058,X[10].x*.62),hb=X[11].z*min(.05,X[10].x*.5);
   float th=ht-ha,tb=hb-ba,dt=max(min(th,-d-.004),-1.);
   if(ht>.003&&th>0.&&d<-.002){float zt=-.03+.02*smoothstep(0.,.012,min(th,-d));if(zt>z||z<-.012){z=max(z,min(zt,-.006));z=zt;m=2;}}
   else if(hb>.003&&tb>0.&&d<-.002){z=-.034+.02*smoothstep(0.,.012,min(tb,-d));m=2;}
   else if(X[11].w>.01){vec2 l=(c-vec2(0,-X[10].x*(X[10].y+.02)+X[13].z*0.))/vec2(w*.62,max(.01,X[10].x*.42*X[11].w));float q=dot(l,l);if(q<1.){z=max(z,-.055+.036*sqrt(1.-q));m=3;}}
  }}
 float lt=X[12].x;if(lt>.01&&ecran<.5){float bl=-X[10].x*X[10].y*.7,r=min(.052,w*.55);r=max(r,.02);float dl=cap2(c,vec2(0,bl),vec2(.008,bl-.02-.085*lt),r);if(dl<0.&&(c.y<bl||d<0.)){float k=clamp(-dl/r,0.,1.);z=.004+.03*sqrt(k*(2.-k))*min(1.,lt*2.)-.006*exp(-c.x*c.x/.00006);m=3;}}
 return z;}
float coeur(vec2 p){p=vec2(abs(p.x),p.y+.55);p/=1.1;if(p.y+p.x>1.)return (sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.35355)*1.1;vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y)*1.1;}
float etoile(vec2 p){const vec2 k1=vec2(.809,-.5878),k2=vec2(-.809,-.5878);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=.68;vec2 ba=.5*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,.68);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
// Les reliefs posés sur la peau. m : 4 œil, 5 paupière, 6 sourcil, 7 cil, 8 goutte, 9 forme.
float traits(vec3 p,float zp,out int m,out vec3 e){m=0;float d=1e3;e=vec3(0);float pz=p.z-zp;
 for(int i=0;i<2;i++){float c=i==0?1.:-1.;vec4 E=X[3+i],B=X[5+i];vec3 q=vec3(p.xy-E.xy,0);if(dot(q.xy,q.xy)<.045){
  float pl=1.-smoothstep(.02,.045,E.w);
  if(X[8].w<.5){vec3 r=vec3(E.zw,X[7].y);q.z=mix(p.z-X[7].x,pz,pl);vec3 u=q;u.y+=B.x*(min(q.x*q.x/(r.x*r.x),1.5)-.45);if(pl>.5)r.z=max(.016,r.z*.5);
   float a=ell(u,r)*(B.x!=0.?.75:1.),lh=u.y-B.y-B.z*u.x*c,lb=B.w-u.y;float o=max(a,max(lh,lb)*.8);if(o<d){d=o;m=4;e=u;}
   if(B.y<8.){float l=max(ell(u,r+vec3(.007,.007,.009)),-lh*.8);if(l<d){d=l;m=5;}}
   if(cils>.5){vec3 k=vec3(u.x*c,u.y,u.z);float f=clamp(E.w/.07,.15,1.2);k.y-=(min(B.y,E.w)-E.w)*.8;
    float l=cap(k,vec3(.038,.05*f,.022),vec3(.1,.02+.068*f,-.012),.0115);l=min(l,cap(k,vec3(.02,.062*f,.028),vec3(.06,.022+.088*f,.004),.0105));if(l<d){d=l;m=7;}}
  }else{float t=X[8].w,k=.088*E.z/.052;vec2 v=q.xy/k;float f;
   if(t<1.5)f=coeur(v);else if(t<2.5)f=etoile(v)-.12;else if(t<3.5)f=min(cap2(v,vec2(-.6,-.6),vec2(.6,.6),.2),cap2(v,vec2(-.6,.6),vec2(.6,-.6),.2));
   else{v.x*=c;f=min(cap2(v,vec2(.74,.72),vec2(-.62,0),.2),cap2(v,vec2(.74,-.72),vec2(-.62,0),.2));}
   vec2 w=vec2(f*k+.008,abs(pz-.004)-.012);float o=(min(max(w.x,w.y),0.)+length(max(w,0.))-.008)*.8;if(o<d){d=o;m=9;}}
 }}
 if(X[2].z>.002&&p.y>X[0].y-.16)for(int i=0;i<2;i++){vec4 S=X[i];vec3 q=vec3(i==0?p.x:-p.x,p.y,pz*.85);if(q.x<-.08)continue;vec3 a=vec3(S.xy,0),b=vec3(S.zw,0);
  if(q.x>b.x+.08||abs(q.y-(a.y+b.y)*.5)>.16)continue;float o=1e3,r0=X[2].z;for(int k=1;k<5;k++){float t=float(k)*.25,r1=mix(X[2].z,X[2].w,t);vec3 n=mix(vec3(S.xy,0),vec3(S.zw,0),t)+vec3(0,X[2][i]*4.*t*(1.-t),0);o=min(o,rc(q,a,n,r0,r1));a=n;r0=r1;}o*=.85;if(o<d){d=o;m=6;}}
 if(X[12].z>.01)for(int i=0;i<2;i++){float c=i==0?1.:-1.;vec4 E=X[3+i];float n=X[12].z,sz=min(1.,n);
  for(int k=0;k<2;k++){if(k==1&&n<1.01)break;float f=n<.99?.12+.06*sin(X[13].y*2.):fract(X[13].y*.75+.5*float(k)+.23*float(i));vec3 q=vec3(p.x-E.x-c*(.03+.045*f),p.y-(E.y-.06-.26*f),pz-.004);float g=sz*.024*smoothstep(0.,.12,f)*smoothstep(1.,.85,f);if(g<.003)continue;
   q.x*=1.+smoothstep(-g,g*2.2,q.y)*1.1;float o=ell(q,vec3(g,g*1.55,g*.75))*.6;if(o<d){d=o;m=8;}}}
 if(X[12].w>.01){float f=.5+.5*sin(X[13].y*1.7);vec3 q=vec3(p.x+.315,p.y-1.56+.035*f,pz-.006);float g=.032*X[12].w;q.x*=1.+smoothstep(-g,g*2.2,q.y)*1.4;float o=ell(q,vec3(g,g*1.5,g*.7))*.6;if(o<d){d=o;m=8;}}
 if(lapin.x>0.){float y=X[9].y+rive(0.,X[9].x).x-X[10].w+lapin.y;vec3 q=vec3(abs(p.x-X[9].x)-lapin.x,p.y-y,p.z-Z(vec2(X[9].x,y+lapin.w*.3))-.004-.03*min(1.,X[12].x*2.));vec3 b=abs(q)-vec3(lapin.zw,.016)+.012;float o=length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.)-.012;if(o<d){d=o;m=10;}}
 return d;}
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
vec3 ton(vec3 c){c*=.56*teinte;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 recu(vec3 n){return max(L[0]*.282095+.667*.488603*(L[1]*n.y+L[2]*n.z+L[3]*n.x)+.25*(1.092548*(L[4]*n.x*n.y+L[5]*n.y*n.z+L[7]*n.x*n.z)+.315392*(3.*n.z*n.z-1.)*L[6]+.546274*(n.x*n.x-n.y*n.y)*L[8]),0.);}
// La lumière que le modèle a reçue à cet endroit, ombres comprises (cuisson.js).
vec3 cuite(vec2 p,out float V){vec2 u=(p-Z0)/(Z1-Z0);vec4 a=texture(S1,u),b=texture(S2,u);V=clamp(a.x*3.5449,0.,1.);
 return max(a.x*L[0]+a.y*L[1]+a.z*L[2]+a.w*L[3]+b.x*L[4]+b.y*L[5]+b.z*L[6]+b.w*L[7]+(texture(T,u).a-.5)*L[8],0.);}
float champ(vec3 p){int m;vec3 e;float z=Z(p.xy);float t=traits(p,z,m,e);return t;}
vec3 neon(){return mix(vec3(.59,.98,1.),X[13].w>0.?vec3(1.,.3,.28):vec3(.55,1.,.35),min(1.,abs(X[13].w)*1.4));}
// La couleur d'un relief, éclairé comme le reste de la figurine.
vec4 relief(vec3 p,float z,int m,vec3 e,vec3 cam){
 vec4 alb=texture(T,(p.xy-Z0)/(Z1-Z0));float Vc;vec3 cu=cuite(p.xy,Vc);float V=mix(.55,1.,Vc)*mix(.3,1.,smoothstep(-.004,.018,p.z-z)),g=.5;vec3 peau=alb.rgb*alb.rgb,n,c;
 vec2 h=vec2(.0012,-.0012);n=normalize(h.xyy*champ(p+h.xyy)+h.yyx*champ(p+h.yyx)+h.yxy*champ(p+h.yxy)+h.xxx*champ(p+h.xxx)+vec3(0,0,1e-7));
 if(m==4){g=1.;c=vec3(.008);
  if(ecran>.5){c=cTrait;g=.2;}
  else{float w=length((e.xy-vec2(X[8].z,0))/X[8].xy);float bl=X[7].w>.02?smoothstep(.96,1.04,w):0.;
   float ry=p.x>0.?X[3].w:X[4].w;bl*=smoothstep(.02,.034,ry);c=mix(c,cBlanc,bl);if(bl>.5)g=.8;
   // les reflets, peints : toujours en haut à droite, comme sur les modèles
   float k=X[7].z*clamp(X[8].x/.05,.45,1.),r=.0135*k;vec2 u=e.xy-vec2(.02,.03)*min(1.,k)-vec2(X[8].z,0);float f=smoothstep(r,r*.75,length(u));if(k>1.35)f=max(f,smoothstep(r*.6,r*.4,length(e.xy+vec2(.02,.03))));f*=smoothstep(.02,.034,ry);c=mix(c,vec3(1.6),f);g=mix(g,.3,f);}}
 else if(m==5){g=gPeau;float te=X[13].w;c=mix(peau,te>0.?vec3(.62,.05,.03):vec3(.2,.42,.1),abs(te)*.7)*.84;if(ecran>.5)return vec4(.078,.098,.15,1);}
 else if(m==6){c=cPoils;g=.35;}else if(m==7){c=vec3(.008);g=.6;}else if(m==8){c=vec3(.42,.72,.95);g=1.;V=1.;}else if(m==10){c=vec3(.85,.83,.8);g=.6;V=max(V,.75);}
 else{float f=X[8].w;g=.6;c=f<1.5?vec3(.78,.02,.05):f<2.5?vec3(.95,.62,.05):vec3(.01);if(f>2.5)g=.5;}
 if(ecran>.5&&m!=8)return vec4(m==9&&X[8].w<1.5?vec3(1.,.36,.52):m==9&&X[8].w<2.5?vec3(1.,.86,.35):m==4&&X[7].w>.3&&length((e.xy-vec2(X[8].z,0))/X[8].xy)<1.?vec3(.078,.098,.15):neon(),1);
 vec3 N=normalize(rot*n);float f=.04+.96*pow(clamp(1.-dot(cam,N),0.,1.),5.);vec3 col;
 if(g>1.)col=c*env(reflect(-cam,N),2.-g)*mix(.3,1.,V);else{f*=mix(.35,1.,g);col=(m==5?c*cu:c*recu(n)*V)*(1.-f)+f*env(reflect(-cam,N),(1.-g)*.55)*V;}
 return vec4(ton(col),1);}
void main(){
 vec3 ro=oeil.w>.5?oeil.xyz:F-oeil.xyz*4.,rd=oeil.w>.5?normalize(F-oeil.xyz):oeil.xyz;
 vec3 ir=1./(abs(rd)+1e-6)*sign(rd+1e-9),a=(vec3(Z0,${ZONE.z0})-ro)*ir,b=(vec3(Z1,${ZONE.z1})-ro)*ir,mi=min(a,b),ma=max(a,b);
 float t=max(max(mi.x,mi.y),mi.z)+1e-4,fin=min(min(ma.x,ma.y),ma.z);if(t>fin)discard;
 float px=max(length(dFdx(F)),length(dFdy(F)))*.8; // un pixel, dans l'unité de la tête : les bords se fondent sur cette largeur
 vec3 p=ro+rd*t,e,pp=p,pe=p;int m=0,ms=0,mp=0;float z=Z(p.xy),zp=0.,pres=1e3;if(p.z<z)discard;
 float entree=-1.,ta0=t;bool vu=false,gueule=false;
 for(int i=0;i<90;i++){p=ro+rd*t;z=Z(p.xy);float c=creux(p.xy,ms),q=traits(p,z,m,e),h=p.z-z-max(c,0.);if(h<.0015&&entree<0.){entree=t;gueule=ms>0;}
  if(q<pres){pres=q;pp=p;pe=e;mp=m;zp=z;}
  float g=(p.z-z-c)*.5;if(g<.0009&&g<=q){
   if(g<-.0015){ // passé sous la peau d'un coup, sur une pente raide : on revient au point d'entrée
    float t0=ta0,t1=t;for(int k=0;k<7;k++){float tm=(t0+t1)*.5;vec3 o=ro+rd*tm;int mo;if(o.z-Z(o.xy)-creux(o.xy,mo)<0.)t1=tm;else t0=tm;}t=t1;p=ro+rd*t;z=Z(p.xy);creux(p.xy,ms);}
   m=ms;vu=true;break;}
  ta0=t;if(q<.0009){vu=true;break;}t+=max(min(min(g,.03),q)*.92,.0009);if(t>fin)break;}
 if(!gueule&&(!vu||m==0)&&entree>0.&&p.z<z-.004&&X[10].w>0.){float h1,h2;gueule=bord(p.xy,h1,h2)<.012;}
 if(gueule&&(!vu||m==0)){vu=true;m=1;}
 if(!vu||m==0&&p.z<z-.006)discard;
 vec3 cam=normalize(rot*-rd);vec4 r;float biais=.006;
 if(m>3)r=relief(p,z,m,e,cam);
 else{
  vec4 alb=texture(T,(p.xy-Z0)/(Z1-Z0));float Vc;vec3 cu=cuite(p.xy,Vc);float V=mix(.55,1.,Vc);vec3 peau=alb.rgb*alb.rgb;biais=.004;
  if(m==0){ // la peau : elle est déjà dessinée, on n'ajoute que l'ombre des traits, les joues et le teint
   float pareil=smoothstep(.3,.18,distance(alb.rgb,cPeau));
   vec2 j=(vec2(abs(p.x),p.y)-vec2(abs(X[3].x)+.075,X[3].y-.135))/vec2(.085,.055);float rj=X[12].y*.6*exp(-dot(j,j))*pareil;
   int mm;vec3 ee;float dd=traits(p,z,mm,ee);float om=.34*exp(-max(dd,0.)/.016)*step(ecran,.5),bo=1.;
   if(X[10].w>0.&&ecran<.5){float h1,h2;vec2 c=p.xy-X[9].xy;if(abs(c.x)<X[9].z+.08&&c.y<X[10].x+.15&&c.y>-X[10].x-.15){bo=bord(p.xy,h1,h2)>0.?contour(p.xy):0.;om=max(om,.3*exp(-max(bo,0.)/.007));}}
   float te=X[13].w,lim=smoothstep(0.,.13,min(min(p.x-Z0.x,Z1.x-p.x),min(p.y-Z0.y,Z1.y-p.y)))*smoothstep(.45,.2,abs(p.x))*smoothstep(bas-.03,bas+.05,p.y)*pareil*step(ecran,.5);
   float vv=0.;if(X[13].x>.01&&ecran<.5){vec2 ak=abs(p.xy-vec2(.3,X[3].y+.22))/(.062*X[13].x);if(max(ak.x,ak.y)<1.05)vv=smoothstep(.2,.12,abs(length(ak-vec2(1.02))-.72));}
   vec3 lum=cu;
   float ta=abs(te)*.55*lim;r=vec4(ton((te>0.?vec3(.62,.05,.03):vec3(.2,.42,.1))*lum)*ta,ta);
   vec4 jo=ecran>.5?vec4(vec3(1.,.42,.6)*rj,rj):vec4(ton(vec3(.85,.16,.14)*lum)*rj,rj);r=jo+r*(1.-jo.a);
   r=vec4(r.rgb*(1.-om),r.a+om*(1.-r.a));r=mix(r,vec4(ton(vec3(.7,.02,.02)*lum),1),vv);
   // sous les yeux et les sourcils d'origine, le modèle n'a pas de peau : on la remet
   float tr=smoothstep(.02,.95,texture(H,(p.xy-Z0)/(Z1-Z0)).g);if(tr>.01){vec2 h=vec2(.012,0);vec3 np=normalize(vec3(Z(p.xy-h)-Z(p.xy+h),Z(p.xy-h.yx)-Z(p.xy+h.yx),.024)),NN=normalize(rot*np);float ff=(.04+.96*pow(clamp(1.-dot(cam,NN),0.,1.),5.))*mix(.35,1.,min(gPeau,1.));
    vec3 pc=gPeau>1.?peau*env(reflect(-cam,NN),2.-gPeau)*mix(.3,1.,Vc):peau*cu*(1.-ff)+ff*env(reflect(-cam,NN),(1.-gPeau)*.55)*Vc;r+=vec4(ton(pc),1)*tr*(1.-r.a);biais=mix(.004,.008,tr);}
   float bb=smoothstep(px,0.,bo)*step(0.,X[10].w)*.9;if(ecran<.5&&bb>0.){r=mix(r,vec4(ton(cTrait*lum*.6),1),bb);}
  }else{ // la bouche
   float g,ombre;vec3 n,c;vec2 h=vec2(.003,0);int q;float zx=Z(p.xy+h)+creux(p.xy+h,q)-Z(p.xy-h)-creux(p.xy-h,q),zy=Z(p.xy+h.yx)+creux(p.xy+h.yx,q)-Z(p.xy-h.yx)-creux(p.xy-h.yx,q);n=normalize(vec3(-zx,-zy,.006));
   if(m==1){n=normalize(vec3(n.xy*.5,1));c=mix(cTrait,vec3(.075,.012,.012),smoothstep(.008,.03,X[10].x));g=.3;}
   else if(m==2){c=vec3(.86,.84,.79);g=.8;c*=mix(.72,1.,smoothstep(.0,.07,abs(fract((p.x-X[9].x)*18.+.5)-.5)));}
   else{c=vec3(.72,.17,.17);g=.7;}
   ombre=mix(1.,.3,smoothstep(0.,.085,z-p.z));biais=avant;if(gueule)p=ro+rd*min(entree,t);
   vec3 N=normalize(rot*n);float f=(.04+.96*pow(clamp(1.-dot(cam,N),0.,1.),5.))*mix(.35,1.,g);if(m==1)f=min(f,.05);
   r=ecran>.5?vec4(m==3?vec3(1.,.42,.6):neon(),1):vec4(ton(c*recu(n)*V*ombre*(1.-f)+f*env(reflect(-cam,N),(1.-g)*.55)*V*ombre*ombre),1);
  }
  // le bord d'un relief frôlé par ce pixel : on le fond
  if(pres<px&&mp>3){vec4 f=relief(pp,zp,mp,pe,cam);r=mix(r,f,(1.-pres/px)*.8);if(r.a>.5)p=pp;}
 }
 if(r.a<.006)discard;s=r;
 gl_FragDepth=clamp((dot(prof,vec4(p,1))+1.)*.5-biais*lueur,0.,1.);
}`;

/** Un modèle déballé, avant d'aller dans la carte graphique (même format que tetes3d.ts et figurines3d.ts). */
export type Maillage = { n: number; echelle: number; portee: number; indices: Uint16Array; points: Int16Array; reste: Int8Array; couleurs: Uint8Array };

/** Comment le fichier a été réduit : (point du modèle - centre) / k. Celui des .corps ; un .tete a le sien (`boule`, bande.json). */
export type Cadrage = { k: number; y: number; z: number };
export const CADRAGE_CORPS: Cadrage = { k: 0.8 / 0.9, y: 1.15 / 0.9, z: 0 };

export type VisagePret = {
  visage: Visage;
  hauteur: WebGLTexture;
  teint: WebGLTexture;
  lumieres: readonly [WebGLTexture, WebGLTexture];
  peau: Couleur;
  /** Du repère de la tête au repère du fichier : p * k + (x, y, z). */
  k: number;
  x: number;
  y: number;
  z: number;
};

/** Range les triangles du visage d'origine à la fin de `indices` et rend le nombre d'indices à dessiner sans eux ; relève la peau. */
export function lireVisage(m: Maillage, v: Visage, c: Cadrage) {
  const [s, tx, ty, tz] = v.place ?? [1, 0, 0, 0];
  const e = (m.echelle / 2047) * (c.k / s);
  const ox = -tx / s;
  const oy = (c.y - ty) / s;
  const oz = (c.z - tz) / s;
  const P = new Float32Array(m.n * 3);
  for (let i = 0; i < m.n; i++) {
    P[i * 3] = m.points[i * 4] * e + ox;
    P[i * 3 + 1] = m.points[i * 4 + 1] * e + oy;
    P[i * 3 + 2] = m.points[i * 4 + 2] * e + oz;
  }
  // Les morceaux du modèle : des points reliés par des triangles.
  const pere = new Int32Array(m.n);
  for (let i = 0; i < m.n; i++) pere[i] = i;
  const chef = (i: number) => {
    while (pere[i] !== i) i = pere[i] = pere[pere[i]];
    return i;
  };
  const I = m.indices;
  for (let i = 0; i < I.length; i += 3) {
    pere[chef(I[i])] = chef(I[i + 1]);
    pere[chef(I[i + 2])] = chef(I[i + 1]);
  }
  type Morceau = { n: number; b: number[]; c: number[]; role: number };
  const morceaux = new Map<number, Morceau>();
  for (let i = 0; i < m.n; i++) {
    const r = chef(i);
    let q = morceaux.get(r);
    if (!q) morceaux.set(r, (q = { n: 0, b: [9, 9, 9, -9, -9, -9], c: [0, 0, 0], role: 0 }));
    q.n++;
    for (let j = 0; j < 3; j++) {
      q.b[j] = Math.min(q.b[j], P[i * 3 + j]);
      q.b[j + 3] = Math.max(q.b[j + 3], P[i * 3 + j]);
      q.c[j] += m.couleurs[i * 4 + j];
    }
  }
  const [bx, by, bw, bc, be] = v.bouche;
  const [ex, ey, , ek] = v.oeil;
  const [x1, y1, x2, y2] = v.sourcil;
  const J = 0.036;
  const boites: number[][] = [];
  for (const g of [1, -1]) {
    const w = v.iris ? v.iris[0] : v.ecran ? 0.09 : 0.055 * ek;
    const h = v.iris ? v.iris[1] : v.ecran ? 0.09 : 0.072 * ek;
    boites.push([g * ex - w - (v.cils && g < 0 ? 0.06 : 0), ey - h, g * ex + w + (v.cils && g > 0 ? 0.06 : 0), ey + h + (v.cils ? 0.05 : 0)]);
    boites.push([Math.min(g * x1, g * x2) - 0.02, Math.min(y1, y2) - 0.02, Math.max(g * x1, g * x2) + 0.02, Math.max(y1, y2) + 0.02]);
  }
  boites.push([-x2 - 0.02, Math.min(y1, y2) - 0.03, x2 + 0.02, Math.max(y1, y2) + 0.05]);
  if (!v.boucheDiscrete) boites.push([bx - bw - be, by - be - (v.dents ?? 0) * 0.6, bx + bw + be, by + Math.max(0, bc) + be + (v.dents ?? 0) * 0.6]);
  if (v.lapin) boites.push([bx - v.lapin[0] - v.lapin[2], by + v.lapin[1] - v.lapin[3], bx + v.lapin[0] + v.lapin[2], by + v.lapin[1] + v.lapin[3]]);
  const dans = (q: Morceau) => q.b[5] > 0.2 && q.n < 400 && boites.some((b) => q.b[0] > b[0] - J && q.b[1] > b[1] - J && q.b[3] < b[2] + J && q.b[4] < b[3] + J);
  const proche = (q: Morceau, d: Couleur) => d.every((x, j) => Math.abs(Math.sqrt(x) * 255 - q.c[j] / q.n) < 7);
  /** Une bosse du museau (le Rat) : on garde sa couleur, pas sa forme. */
  const bosse = (q: Morceau) => v.museau !== undefined && q.b[0] > v.museau[0] && q.b[1] > v.museau[1] && q.b[3] < v.museau[2] && q.b[4] < v.museau[3];
  // Un petit morceau est une moustache, un verre de lunettes… sauf s'il a la couleur de la joue (un nez) ou si c'est l'écran de L'IA.
  let joue = -1;
  let ecart = 9;
  for (let i = 0; i < m.n; i++) {
    const d = Math.hypot(P[i * 3] - ex * 0.75, P[i * 3 + 1] - ey + 0.1, Math.min(0, P[i * 3 + 2] - 0.2));
    if (d < ecart && morceaux.get(chef(i))!.n >= 130) [joue, ecart] = [i, d];
  }
  const petit = (q: Morceau) => q.n < (v.ecran ? 60 : 130) && !(joue >= 0 && [0, 1, 2].every((j) => Math.abs(q.c[j] / q.n - m.couleurs[joue * 4 + j]) < 28));
  for (const q of morceaux.values()) q.role = dans(q) ? 1 : v.devant?.some((d) => proche(q, d)) ? 2 : bosse(q) ? 3 : petit(q) ? 2 : 0;

  // Sous les traits d'origine, le modèle n'a pas de peau, ou une peau froissée : on retire ce qui reste et on tend la peau d'un bord à l'autre.
  const cote = (ZONE.x1 - ZONE.x0) / (N - 1);
  const cote2 = (ZONE.y1 - ZONE.y0) / (N - 1);
  const trou = new Uint8Array(N * N);
  for (const q of morceaux.values()) {
    if (q.role !== 1) continue;
    const y0 = Math.max(1, Math.floor((q.b[1] - ZONE.y0) / cote2 - 1.5), Math.ceil(((v.menton ?? MENTON) - 0.01 - ZONE.y0) / cote2));
    const y1 = Math.min(N - 2, Math.ceil((q.b[4] - ZONE.y0) / cote2 + 1.5));
    const x0 = Math.max(1, Math.floor((q.b[0] - ZONE.x0) / cote - 1.5));
    const x1 = Math.min(N - 2, Math.ceil((q.b[3] - ZONE.x0) / cote + 1.5));
    for (let y = y0; y <= y1; y++) trou.fill(1, y * N + x0, y * N + x1 + 1);
  }
  // Entre l'œil et le sourcil, il reste parfois un ruban de peau : on le reprend aussi.
  for (let k = N; k < N * (N - 6); k++) if (trou[k] && !trou[k + N]) for (let j = 2; j < 6; j++) if (trou[k + j * N]) for (let i = 1; i < j; i++) trou[k + i * N] = 1;
  if (v.museau) {
    const [x0, y0, x1, y1] = v.museau;
    for (let y = Math.ceil((y0 - ZONE.y0) / cote2); y <= (y1 - ZONE.y0) / cote2; y++) trou.fill(2, y * N + Math.ceil((x0 - ZONE.x0) / cote), y * N + Math.floor((x1 - ZONE.x0) / cote) + 1);
  }
  const DEDANS = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.34, 0.33, 0.33], [0.75, 0.25, 0], [0.25, 0.75, 0], [0, 0.75, 0.25], [0, 0.25, 0.75], [0.75, 0, 0.25], [0.25, 0, 0.75]];
  /** Un triangle entièrement sous les traits d'origine, sur le devant. */
  const couvert = (t: number[]) =>
    t.every((i) => P[i * 3 + 2] > 0.1) &&
    DEDANS.every((w) => {
      const [x, y] = [0, 1].map((j) => w[0] * P[t[0] * 3 + j] + w[1] * P[t[1] * 3 + j] + w[2] * P[t[2] * 3 + j]);
      const [u, k] = [Math.round((x - ZONE.x0) / cote), Math.round((y - ZONE.y0) / cote2)];
      return u >= 0 && k >= 0 && u < N && k < N && trou[k * N + u] > 0;
    });

  // La peau vue de face : pour chaque case, le point le plus en avant, sa couleur et l'ombre qu'il reçoit.
  const hauteur = new Float32Array(N * N).fill(-1);
  const teint = new Uint8Array(N * N * 4);
  const neuf = new Uint16Array(I.length);
  let ou = 0;
  let fond = I.length;
  const recue = new Float32Array(N * N * 9);
  const V = 13; // hauteur, couleur (3), lumière (9)
  const l0 = m.portee / 63;
  for (let f = 0; f < I.length; f += 3) {
    const t = [I[f], I[f + 1], I[f + 2]];
    const role = morceaux.get(chef(t[0]))!.role;
    if (role === 1 || (role === 0 && couvert(t))) {
      fond -= 3;
      neuf.set(t, fond);
      continue;
    }
    if (role === 3) neuf.set(t, (fond -= 3));
    else {
      neuf.set(t, ou);
      ou += 3;
    }
    if (role === 2) continue;
    const [a, b, d] = t.map((i) => [(P[i * 3] - ZONE.x0) / cote, (P[i * 3 + 1] - ZONE.y0) / cote2, P[i * 3 + 2]]);
    if (Math.max(a[2], b[2], d[2]) < 0) continue;
    const aire = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(aire) < 1e-6) continue;
    const u0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]) - 1e-3));
    const u1 = Math.min(N - 1, Math.floor(Math.max(a[0], b[0], d[0]) + 1e-3));
    const v0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]) - 1e-3));
    const v1 = Math.min(N - 1, Math.floor(Math.max(a[1], b[1], d[1]) + 1e-3));
    for (let y = v0; y <= v1; y++)
      for (let x = u0; x <= u1; x++) {
        const w1 = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / aire;
        const w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / aire;
        const w0 = 1 - w1 - w2;
        if (w0 < -1e-3 || w1 < -1e-3 || w2 < -1e-3) continue;
        const z = a[2] * w0 + b[2] * w1 + d[2] * w2;
        const k = y * N + x;
        if (z <= hauteur[k]) continue;
        hauteur[k] = z;
        for (let j = 0; j < 3; j++) teint[k * 4 + j] = m.couleurs[t[0] * 4 + j] * w0 + m.couleurs[t[1] * 4 + j] * w1 + m.couleurs[t[2] * 4 + j] * w2;
        for (let j = 0; j < 9; j++) recue[k * 9 + j] = (m.reste[t[0] * 12 + 2 + j] * w0 + m.reste[t[1] * 12 + 2 + j] * w1 + m.reste[t[2] * 12 + 2 + j] * w2) * l0;
      }
  }
  const cases = [...trou.keys()].filter((k) => trou[k]);
  // Le museau garde ses couleurs : seule sa forme est lissée.
  const couleurs = cases.filter((k) => trou[k] === 2 && hauteur[k] > 0.15).map((k) => [k, teint.slice(k * 4, k * 4 + 3)] as const);
  for (const k of cases) hauteur[k] = -1;
  const bon = (k: number) => hauteur[k] >= 0.15;
  // D'abord de proche en proche, puis lissé : hauteur, couleur et ombre.
  const doux = new Float32Array(N * N * V);
  for (let k = 0; k < N * N; k++) {
    doux.set([hauteur[k], teint[k * 4], teint[k * 4 + 1], teint[k * 4 + 2]], k * V);
    for (let j = 0; j < 9; j++) doux[k * V + 4 + j] = recue[k * 9 + j];
  }
  for (let reste = cases; reste.length; ) {
    const pose = reste.map((k) => [k, [k - 1, k + 1, k - N, k + N].filter(bon)] as const).filter(([, l]) => l.length);
    if (!pose.length) break;
    for (const [k, l] of pose) for (let j = 0; j < V; j++) doux[k * V + j] = l.reduce((a, q) => a + doux[q * V + j], 0) / l.length;
    for (const [k] of pose) hauteur[k] = doux[k * V];
    reste = reste.filter((k) => !bon(k));
  }
  const lisses = cases.filter((k) => bon(k) && [k - 1, k + 1, k - N, k + N].every(bon));
  for (let tour = 0; tour < 70; tour++) for (const k of lisses) for (let j = 0; j < V; j++) doux[k * V + j] = (doux[(k - 1) * V + j] + doux[(k + 1) * V + j] + doux[(k - N) * V + j] + doux[(k + N) * V + j]) / 4;
  for (const [k, c] of couleurs) doux.set(c, k * V + 1);
  const relief = new Float32Array(N * N * 2);
  const lumiere1 = new Float32Array(N * N * 4);
  const lumiere2 = new Float32Array(N * N * 4);
  for (let k = 0; k < N * N; k++) {
    relief[k * 2] = doux[k * V];
    for (let j = 0; j < 3; j++) teint[k * 4 + j] = doux[k * V + 1 + j];
    for (let j = 0; j < 4; j++) {
      lumiere1[k * 4 + j] = doux[k * V + 4 + j];
      lumiere2[k * 4 + j] = doux[k * V + 8 + j];
    }
    teint[k * 4 + 3] = Math.max(0, Math.min(255, (doux[k * V + 12] + 0.5) * 255));
  }
  // La peau remise se fond dans celle du modèle sur quelques cases.
  let flou = Float32Array.from(trou, (x) => (x ? 1 : 0));
  for (let tour = 0; tour < 4; tour++) {
    const f = flou.slice();
    for (let k = N; k < N * N - N; k++) f[k] = Math.max(flou[k], (flou[k - 1] + flou[k + 1] + flou[k - N] + flou[k + N]) / (tour ? 4 : 1.2));
    flou = f;
  }
  for (let k = 0; k < N * N; k++) relief[k * 2 + 1] = Math.min(1, flou[k]);
  // La couleur de la peau : celle de la joue, sous l'œil.
  const j = Math.round((ey - 0.1 - ZONE.y0) / cote2) * N + Math.round((ex * 0.75 - ZONE.x0) / cote);
  const peau: Couleur = [teint[j * 4] / 255, teint[j * 4 + 1] / 255, teint[j * 4 + 2] / 255];
  return { indices: neuf, nb: ou, retires: [...morceaux.values()].filter((q) => q.role & 1).length, relief, teint, lumiere1, lumiere2, peau, k: s / c.k, x: tx / c.k, y: (ty - c.y) / c.k, z: (tz - c.z) / c.k };
}

const UNIFORMES = ["P", "oeil", "prof", "rot", "L", "X", "H", "T", "cPoils", "cTrait", "cBlanc", "cPeau", "teinte", "gPeau", "ecran", "cils", "lueur", "S1", "S2", "bas", "lapin", "avant"] as const;

/** Où est la caméra pour une figurine donnée, dans le repère de sa tête. */
export type Vue = {
  /** Repère de la tête vers l'écran (4 x 4, en colonnes). */
  projection: Float32Array;
  /** L'œil (x, y, z, 1) s'il est à une distance finie, ou la direction du regard (x, y, z, 0). */
  oeil: readonly [number, number, number, number];
  /** Profondeur à l'écran : produit avec (point, 1), de -1 à 1. */
  profondeur: readonly [number, number, number, number];
  /** Repère de la tête vers le monde, pour les reflets (3 x 3, en colonnes). */
  rotation: Float32Array;
  /** La lumière, déjà tournée avec la figurine (9 x 3 harmoniques). */
  lumiere: Float32Array;
  teinte?: readonly [number, number, number];
  /** Petit décalage vers l'avant, dans l'unité de la profondeur. */
  biais?: number;
};

/** Le dessin du visage, pour une toile. `null` si l'appareil ne sait pas le faire : la figurine garde alors son visage d'origine. */
export function creerVisage3d(gl: WebGL2RenderingContext) {
  const prog = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, SOMMET],
    [gl.FRAGMENT_SHADER, PIXEL],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (process.env.NODE_ENV !== "production" && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const U = Object.fromEntries(UNIFORMES.map((nom) => [nom, gl.getUniformLocation(prog, nom)])) as Record<(typeof UNIFORMES)[number], WebGLUniformLocation | null>;
  const boite = gl.createVertexArray();
  gl.bindVertexArray(boite);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const { x0, x1, y0, y1, z0, z1 } = ZONE;
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]), gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  function image(interne: number, format: number, type: number, donnees: ArrayBufferView) {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, interne, N, N, 0, format, type, donnees);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }

  /** À appeler avec un modèle déballé, avant de l'envoyer à la carte : rend les indices rangés et ce qu'il faut pour dessiner le visage. */
  function preparer(m: Maillage, visage: Visage, cadrage: Cadrage = CADRAGE_CORPS): { indices: Uint16Array; nb: number; pret: VisagePret } {
    const r = lireVisage(m, visage, cadrage);
    return {
      indices: r.indices,
      nb: r.nb,
      pret: { visage, hauteur: image(gl.RG16F, gl.RG, gl.FLOAT, r.relief), teint: image(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, r.teint), lumieres: [image(gl.RGBA16F, gl.RGBA, gl.FLOAT, r.lumiere1), image(gl.RGBA16F, gl.RGBA, gl.FLOAT, r.lumiere2)], peau: r.peau, k: r.k, x: r.x, y: r.y, z: r.z },
    };
  }

  function dessiner(v: VisagePret, traits: Float32Array, vue: Vue) {
    gl.useProgram(prog);
    gl.uniformMatrix4fv(U.P, false, vue.projection);
    gl.uniform4f(U.oeil, ...vue.oeil);
    gl.uniform4f(U.prof, ...vue.profondeur);
    gl.uniformMatrix3fv(U.rot, false, vue.rotation);
    gl.uniform3fv(U.L, vue.lumiere);
    gl.uniform4fv(U.X, traits);
    gl.uniform3f(U.cPoils, ...v.visage.poils);
    gl.uniform3f(U.cTrait, ...v.visage.trait);
    gl.uniform3f(U.cBlanc, ...(v.visage.blanc ?? ([0.88, 0.87, 0.84] as const)));
    gl.uniform3f(U.cPeau, ...v.peau);
    gl.uniform3f(U.teinte, ...(vue.teinte ?? ([1, 1, 1] as const)));
    gl.uniform1f(U.gPeau, v.visage.peau ?? 0.5);
    gl.uniform1f(U.ecran, v.visage.ecran ? 1 : 0);
    gl.uniform1f(U.cils, v.visage.cils ? 1 : 0);
    gl.uniform1f(U.lueur, vue.biais ?? 1);
    gl.uniform1f(U.avant, v.visage.avant ?? 0.016);
    gl.uniform1f(U.bas, v.visage.menton ?? MENTON);
    gl.uniform4f(U.lapin, ...(v.visage.lapin ?? ([0, 0, 0, 0] as const)));
    for (const [i, t] of [v.teint, ...v.lumieres].entries()) {
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, v.hauteur);
    gl.uniform1i(U.H, 0);
    gl.uniform1i(U.T, 1);
    gl.uniform1i(U.S1, 2);
    gl.uniform1i(U.S2, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT); // les faces arrière de la boîte : chaque pixel une seule fois
    gl.bindVertexArray(boite);
    gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_BYTE, 0);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
  }

  return { preparer, dessiner };
}
export type Visage3d = NonNullable<ReturnType<typeof creerVisage3d>>;
