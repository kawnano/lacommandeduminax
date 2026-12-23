/**
 * Le moteur de l'atelier (maquette validée par le PO le 18/12, docs/design/atelier/) : la figurine personnalisée dessinée en direct
 * par la carte graphique, sans bibliothèque. Mêmes volumes que les figurines de la bande
 * (docs/design/comptoir/figurines/modele.glsl), avec une lumière simplifiée (ombre douce, occlusion) pour répondre tout de suite.
 * Une seule toile : la vitrine ; les tuiles, l'avatar et le portrait enregistré sont dessinés hors écran puis recopiés.
 */
import { rendreToile } from "@/components/jeux/toile-rendue";
import type { Reglages } from "@/lib/atelier";
import { contour, COULEURS_VISAGE, VISAGE } from "./visage";

const SOMMET = "#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}";
const PIXEL = `#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform float A,Z;uniform vec3 T,O;uniform vec2 J;
uniform float uT,uC;uniform int uCh,uBa,uLu,uCo,uCou,uHs,uSol,uTete,uCorps,uCils,uLev,uOr,uBas,uSo;
uniform vec3 cPeau,cPoils,cBarbe,cHaut,cBas,cChau,cCoiffe,cCou;
out vec4 o;
struct H{float d;int m;};
float ell(vec3 p,vec3 r){float k=length(p/r),l=length(p/(r*r));return k*(k-1.)/max(l,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);return (length(q-e*h)-mix(r1,r2,h))*.85;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void U(inout H h,float d,int m){if(d<h.d){h.d=d;h.m=m;}}
vec3 nor0(vec3 v){return v/max(length(v),1e-5);}
float os(vec3 p,vec3 a,vec3 b,vec3 c,float r1,float r2,float r3){return smin(rc(p,a,b,r1,r2),rc(p,b,c,r2,r3),.05);}
void yeux(inout H h,vec3 p,float x,float y,float z,float k,int noir,int blanc){vec3 q=vec3(abs(p.x),p.yz);U(h,ell(q-vec3(x,y,z),vec3(.052,.07,.038)*k),noir);U(h,length(p-vec3(x+.02*k,y+.03*k,z+.033*k))-.013*k,blanc);U(h,length(p-vec3(-x+.02*k,y+.03*k,z+.037*k))-.013*k,blanc);}
float sourire(vec3 p,float peau,vec2 c,float r,float e,float coupe){vec2 s=p.xy-c;float d=max(abs(length(s*vec2(.92,1.))-r)-e,s.y+coupe);d=smax(d,abs(peau)-.012,.012);return max(d,.1-p.z)*.8;}
float anneau(vec3 p,float r,float e){return length(vec2(length(p.xy)-r,p.z))-e;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// Une pièce posée sur une surface : col, ourlet, revers (moteur.html des figurines).
float pose(float d,float bord,float e){return smax(d-e,bord,.008);}
// Une basket : semelle épaisse, bout renforcé, col rembourré, lacets. La même que celle des figurines.
void tennis(inout H h,vec3 q,vec3 c,int tige,int gomme,int lacet){
 vec3 f=q-c;float lo=length(f-vec3(0,.14,0));if(lo>.5){U(h,lo-.36,tige);return;}
 float pi=(length(f.xz/vec2(.172,.283))-1.)*.172;
 U(h,smax(pi,abs(f.y-.043)-.041,.03),gomme);
 float ti=smax(ell(f-vec3(0,.11,0),vec3(.157,.145,.265)),.05-f.y,.02);ti=smin(ti,cap(f,vec3(0,.15,-.08),vec3(-.01,.22,-.08),.112),.07);ti=smax(ti,f.y-.262,.03);
 U(h,ti,tige);U(h,length(vec2(length(f.xz-vec2(-.01,-.08))-.1,f.y-.255))-.03,tige);
 U(h,pose(ti,.165-f.z+.25*f.x*f.x,.009),gomme);
 float la=1e3;for(int i=0;i<3;i++){float k=float(i);la=min(la,length(vec2(f.z-.055-.043*k,max(ti-.004,0.)))-.0135);}U(h,smax(la,abs(f.x)-.062+.01*f.z,.012),lacet);}
float rb2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float boucles(vec3 p){vec3 c=p-vec3(0,1.4,-.03);float b=ell(c,vec3(.6,.6,.58));if(b>.06)return b;float d=ell(c-vec3(0,.04,-.03),vec3(.485,.46,.46));d=smax(d,max(.08-.5*smoothstep(.15,-.2,c.z)-c.y,-.0),.04);d=smax(d,.22*smoothstep(.1,.3,c.z)-c.y,.04);
 for(int i=0;i<84;i++){float f=float(i),y=1.-(f+.5)/84.*1.28,a=f*2.39996,r=sqrt(max(0.,1.-y*y));vec3 n=vec3(r*sin(a),y,r*cos(a));if(n.z>.25&&n.y<.5||n.y<-.02&&n.z>-.15)continue;vec3 q=c-n*vec3(.5,.49,.48);float k=.95+.22*sin(f*3.7);vec3 t=nor0(n+.45*vec3(sin(f*5.1),sin(f*2.3),cos(f*4.1)));float h=dot(q,t);d=smin(d,length(vec2(length(q-t*h)-.044*k,h))-.036*k,.014);}return d;}

#ifdef VIVANT
${VISAGE}
#endif
H map(vec3 p){p/=uT;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float c=uC;
 // la tête seule (portrait) : pas de corps
 if(uTete==0){
 // courbes : épaules plus étroites, taille marquée, hanches plus larges
 bool cb=uCorps==1;float ep=cb?.87:1.,ha=cb?1.12:1.;
 // jambes et chaussures ; la robe et la jupe laissent voir les jambes, le short les mollets
 tennis(h,q,vec3(.16*c+.02,0,.08),5,25,25);
 bool robe=uHs==2,jupe=robe||uBas==1;
 if(jupe||uBas==2)U(h,cap(q,vec3(.15*c,.2,0),vec3(.14*c,jupe?.46:.4,0),.082),1);
 if(jupe){float j=smax(rc(p,vec3(0,.62,0),vec3(0,robe?.3:.36,0),.25*c*ha,(robe?.38:.35)*c*ha),max(p.y-.66,(robe?.3:.36)-p.y),.02);j+=.004*sin(atan(p.x,p.z)*14.);U(h,j*.9,robe?3:4);}
 else{float bo=uBas==2?.37:.22,ja=cap(q,vec3(.165*c,bo+.03,0),vec3(.14*c,.5,0),uBas==2?.132:.122),pa=smax(smin(ja,ell(p-vec3(0,.52,0),vec3(.285*c*ha,.14,.235*c)),.07),bo-p.y,.02);U(h,pa,4);U(h,pose(ja,abs(p.y-bo-.03)-.028,.015),24);}
 // corps, bras et mains
 float tr=smax(rc(p,vec3(0,.62,0),vec3(0,.88,0),.29*c*(cb?.94:1.),.24*c*ep),.48-p.y,.04);
 if(cb)tr=smin(tr,ell(q-vec3(.095*c,.8,.15*c),vec3(.1,.09,.09)*c),.07);
 U(h,length(vec2(length(p.xz)-.2*c*ep,p.y-1.03))-(uHs==1?.045:.038),uHs==1?3:23);
 // les manches : longues et serrées au poignet pour le sweat ; courtes, à ourlet, pour le tee-shirt et la robe
 vec3 ea=vec3(.26*c*ep,.9,0),eb=vec3(.3*c*ep+.17,.7,.05),ec=vec3(.3*c*ep+.13,.52,.2);
 if(uHs==1){float mn=os(q,ea,eb,ec,.105*c*ep,.095*c*ep,.082*c*ep),mp=dot(q-ec,normalize(ec-eb));U(h,smin(tr,mn,.04),3);U(h,pose(mn,abs(mp+.025)-.024,.012),23);}
 else{float mn=os(q,ea,eb,ec,.112*c*ep,.108*c*ep,.09*c*ep),ms=dot(q-ea,normalize(eb-ea));U(h,smin(tr,smax(mn,ms-.19,.02),.05),3);U(h,pose(mn,abs(ms-.18)-.017,.01),23);U(h,os(q,ea,eb,ec,.085*c*ep,.08*c*ep,.07*c*ep),1);}
 if(!robe)U(h,pose(tr,p.y-.51,.011),23);
U(h,ell(q-vec3(.3*c*ep+.12,.47,.25),vec3(.09,.09,.09)),1);
 // le sweat à capuche : la capuche roulée dans le dos, les cordons, la poche
 if(uHs==1){U(h,ell(p-vec3(0,1.03,-.17*c-.05),vec3(.27*c,.14,.15)),3);U(h,cap(q,vec3(.07,1.,.2*c+.05),vec3(.08,.82,.26*c+.02),.014),16);
  U(h,max(max(tr-.014,abs(p.y-.66)-.07),max(abs(p.x)-.16*c,-p.z)),3);}
 // au cou
 if(uCou==1){float ch=max(abs(tr-.012)-.011,abs(length(p.xy-vec2(0,1.09))-.31)-.015);ch=max(ch,-p.z);U(h,ch,15);U(h,ell(p-vec3(0,.765,.262*c+.01),vec3(.05,.06,.022)),15);}
 if(uCou==2){vec3 e=p-vec3(0,1.01-.04*p.z,0);float ec=length(vec2(length(e.xz*vec2(1.,1.08))-.2*c,e.y*1.3))-.075;ec+=.004*sin(atan(p.x,p.z)*26.);U(h,ec*.85,17);
  vec3 t=p-vec3(.1,.82,.25*c+.06);t.xy=rot(-.1)*t.xy;t.yz=rot(.18)*t.yz;U(h,box(t,vec3(.068,.15,.02),.018),17);
  t=p-vec3(.18,.86,.235*c+.04);t.xy=rot(.12)*t.xy;t.yz=rot(.12)*t.yz;U(h,box(t,vec3(.062,.12,.018),.016),17);}
 }
 // tête
 float te=ell(p-vec3(0,1.36,0),vec3(.48,.45,.44));
#ifdef VIVANT
 te=visage(h,p,smin(te,ell(p-vec3(0,1.18-machoire(),.1),vec3(.32,.16,.27)),.12));
#else
 te=smin(te,ell(p-vec3(0,1.18,.1),vec3(.32,.16,.27)),.12);
#endif
 U(h,te,1);U(h,ell(p-vec3(0,1.28,.46),vec3(.065,.055,.06)),1);U(h,ell(q-vec3(.485,1.32,-.01),vec3(.065,.1,.07)),1);
#ifndef VIVANT
 yeux(h,p,.175,1.36,.405,1.,11,12);if(uSo==1){U(h,rc(q,vec3(.1,1.468,.418),vec3(.18,1.5,.405),.015,.013),2);U(h,rc(q,vec3(.18,1.5,.405),vec3(.27,1.477,.35),.013,.008),2);}else U(h,rc(q,vec3(.1,1.475,.415),vec3(.26,1.485,.355),.028,.018),2);U(h,sourire(p,te,vec2(0,1.23),.11,uLev>0?.021:.014,.05),13);
 // cils : trois petits traits au coin extérieur de chaque œil
 if(uCils==1){U(h,cap(q,vec3(.205,1.418,.43),vec3(.25,1.445,.415),.009),11);U(h,cap(q,vec3(.19,1.43,.437),vec3(.22,1.47,.43),.008),11);U(h,cap(q,vec3(.215,1.4,.425),vec3(.262,1.415,.4),.008),11);}
#endif
 // aux oreilles : 1 anneaux, 2 perles
 if(uOr==1){vec3 o=q-vec3(.5,1.165,0);U(h,length(vec2(length(o.yz)-.048,o.x))-.009,15);}
 if(uOr==2)U(h,length(q-vec3(.5,1.205,.005))-.03,22);
 // ce qui coupe les cheveux sous un couvre-chef
 float sous=uCo==1?p.y-1.49-.07*p.z:uCo==2?p.y-1.47-.05*p.z:-1.;
 // cheveux : 1 ras, 2 courts, 3 bouclés, 4 longs, 5 chignon, 6 queue de cheval, 7 couettes, 8 carré, 9 frange
 if(uCh==1){float ch=ell(p-vec3(0,1.385,-.02),vec3(.49,.462,.455));ch=smax(ch,1.6-.36*smoothstep(.15,-.3,p.z)-p.y,.03);ch=max(ch,sous);U(h,(ch+.003*sin(p.x*90.)*sin(p.y*80.))*.8,2);}
 if(uCh==2||uCh==4||uCh==5||uCh==6||uCh==7||uCh==9){float ch=ell(p-vec3(0,1.4,-.03),vec3(.505,.47,.475));ch=smax(ch,(uCh==9?1.5:1.6)-(uCh==9?.26:.36)*smoothstep(.15,-.3,p.z)-p.y,uCh==9?.012:.04);if(uCh==4||uCh==9)ch=smin(ch,smax(ell(p-vec3(0,1.15,-.2),vec3(.5,.5,.3)),p.z-.02,.05),.08);
  if(uCh==6)ch=smin(ch,smin(rc(p,vec3(0,1.74,-.34),vec3(0,1.52,-.62),.12,.1),rc(p,vec3(0,1.52,-.62),vec3(0,1.06,-.6),.1,.045),.06),.05);
  if(uCh==7)ch=smin(ch,rc(q,vec3(.43,1.46,-.2),vec3(.5,.98,-.17),.115,.06),.06);
  if(uCh==5&&uCo==0)ch=smin(ch,ell(p-vec3(0,1.84,-.15),vec3(.18,.16,.17)),.06);ch=max(ch,sous);U(h,(ch+(uCh==9&&p.z>.25&&p.y<1.62?.002:.007)*sin(atan(p.x,p.z)*30.))*.8,2);}
 if(uCh==3)U(h,max(boucles(p),sous)*.8,2);
 if(uCh==8){float ch=ell(p-vec3(0,1.38,-.02),vec3(.535,.5,.51));ch=smax(ch,-max(.1-p.z,p.y-1.57),.04);ch=smax(ch,1.1-p.y,.03);ch=max(ch,sous);U(h,(ch+.006*sin(atan(p.x,p.z)*34.))*.8,2);}
 // barbe : 1 moustache, 2 courte, 3 longue
 if(uBa>=2){float ba=te-.025;if(uBa==3)ba=smin(ba,rc(p,vec3(0,1.06,.22),vec3(0,.8,.34),.22,.09),.12);ba=smax(ba,-ell(p-vec3(0,1.4,.4),vec3(.34,.24,.4)),.04);ba=smax(ba,max(p.y-1.36,-p.z),.04);ba+=.006*sin(atan(p.x,p.z)*40.);
#ifdef VIVANT
 {float mo=bouche(p.xy);ba=smax(ba,-max(mo-(.012+.045*smoothstep(X[9].y-.01,X[9].y+.01,p.y)*smoothstep(1.,.75,abs(p.x-X[9].x)/X[9].z))*smoothstep(.004,.03,X[10].x),.1-p.z),.012);}
#endif
 U(h,ba*.75,7);}
 if(uBa>=1)U(h,rc(q,vec3(.02,1.215,.47),vec3(.15,1.185,.42),.03,.015),7);
 // lunettes : 1 rondes, 2 carrées, 3 de soleil
 if(uLu==1)U(h,anneau(q-vec3(.175,1.36,.475),.122,.016),11);
 if(uLu>=2){vec2 g=q.xy-vec2(.178,1.36);float e=uLu==3?.022:.015;U(h,max(abs(rb2(g,vec2(.128,.092),.04))-e,abs(q.z-.472)-.016),11);if(uLu==3)U(h,max(rb2(g,vec2(.12,.085),.035),abs(q.z-.468)-.008),14);}
 if(uLu>=1){U(h,cap(q,vec3(0,1.375,.5),vec3(.06,1.37,.49),.013),11);U(h,cap(q,vec3(.3,1.37,.455),vec3(.48,1.38,.04),.012),11);}
 // sur la tête : 1 casquette, 2 bonnet, 3 bandeau, 4 nœud
 if(uCo==1){float cq=smax(ell(p-vec3(0,1.4,-.025),vec3(.508,.478,.49)),1.49+.07*p.z-p.y,.012);U(h,cq+.002*sin(atan(p.x,p.z)*6.),20);
  vec3 v=p;v.y+=.16*(p.z-.42);U(h,smax(ell(v-vec3(0,1.53,.48),vec3(.34,.024,.25)),.3-p.z,.02),21);U(h,length(p-vec3(0,1.875,-.025))-.032,21);}
 if(uCo==2){float bo=smax(ell(p-vec3(0,1.41,-.02),vec3(.525,.535,.505)),1.47+.05*p.z-p.y,.02);U(h,(bo+.004*sin(atan(p.x,p.z)*40.))*.9,20);
  U(h,smax(ell(p-vec3(0,1.41,-.02),vec3(.56,.54,.54)),abs(p.y-1.52-.05*p.z)-.055,.02),21);U(h,length(p-vec3(0,1.97,-.04))-.105+.012*sin(p.x*60.)*sin(p.y*55.)*sin(p.z*50.),21);}
 if(uCo==3)U(h,max(abs(ell(p-vec3(0,1.38,-.01),vec3(.505,.472,.47)))-.016,abs(p.y-1.6-.04*p.z)-.05),20);
 if(uCo==4){vec3 n=p-vec3(.24,1.8,.1);n.xy=rot(-.5)*n.xy;vec3 m=vec3(abs(n.x),n.yz);m.xy=rot(.25)*m.xy;U(h,ell(m-vec3(.095,0,0),vec3(.1,.07,.045)),20);U(h,ell(n,vec3(.045,.05,.05)),21);}
 h.d*=uT;return h;}

vec3 mat(int m,vec3 p,out float g){g=.5;
#ifdef VIVANT
${COULEURS_VISAGE}
#endif
 if(m==1)return cPeau;if(m==2){g=.35;return cPoils;}if(m==7){g=.35;return cBarbe;}if(m==3){g=.25;return cHaut;}if(m==4){g=.2;return cBas;}if(m==23){g=.25;return cHaut*.72;}if(m==24){g=.2;return cBas*.72;}if(m==25){g=.4;return vec3(.8,.79,.76);}if(m==5)return cChau;
 if(m==13){if(uLev==1){g=.6;return vec3(.7,.16,.28);}if(uLev==2){g=.6;return vec3(.5,.02,.03);}if(uLev==3){g=.6;return vec3(.2,.025,.07);}return cPeau*vec3(.2,.1,.1);}if(m==22){g=1.3;return vec3(.86,.83,.78);}if(m==15){g=1.25;return vec3(.85,.55,.12);}if(m==16){g=.3;return vec3(.8,.78,.74);}if(m==17){g=.2;return mix(cCou,cCou*.4+.02,smoothstep(.35,.45,abs(fract(p.y*11.)-.5))*step(p.y,.97));}
 if(m==20){g=.3;return cCoiffe;}if(m==21){g=.3;return cCoiffe*.78;}if(m==14){g=1.;return vec3(.012,.014,.02);}
 g=1.;if(m==12)return vec3(.95);return vec3(.008);}

H scene(vec3 p){p.xz=rot(A)*p.xz;return map(p);}
float sol(vec3 p){return min(scene(p).d,p.y);}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*scene(p+e.xyy).d+e.yyx*scene(p+e.yyx).d+e.yxy*scene(p+e.yxy).d+e.xxx*scene(p+e.xxx).d);}
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
float ombre(vec3 ro,vec3 rd){float r=1.,t=.015;for(int i=0;i<22;i++){float d=scene(ro+rd*t).d;r=min(r,9.*d/t);t+=clamp(d,.015,.18);if(r<.02||t>2.4)break;}return clamp(r,0.,1.);}
float occ(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.012+.07*float(i);o+=(h-sol(p+n*h))*s;s*=.72;}return clamp(1.-2.2*o,0.,1.);}
bool touche(vec3 ro,vec3 rd,out vec3 p,out int m){float t=.002;vec3 c=ro-vec3(0,1.2,0);float b=dot(c,rd),k=dot(c,c)-1.75*1.75*uT*uT;float q=b*b-k;if(q<0.)return false;q=sqrt(q);if(-b+q<0.)return false;t=max(t,-b-q);float f=-b+q;
 for(int i=0;i<160;i++){H h=scene(ro+rd*t);if(h.d<.0008){p=ro+rd*t;m=h.m;return true;}t+=h.d*.9;if(t>f)break;}return false;}
vec3 ton(vec3 c){c*=.56;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
const vec3 L1=vec3(-.5717,.6479,.5336),L2=vec3(.9234,.3232,.2309),L3=vec3(.3913,.5478,-.7399);
void main(){vec2 u=(gl_FragCoord.xy+J-R*.5)/R.y;
 vec3 ro=T+O,w=normalize(T-ro),x=normalize(cross(w,vec3(0,1,0))),y=cross(x,w),rd=normalize(w*Z+u.x*x+u.y*y);
 vec3 p;int m;
 if(touche(ro,rd,p,m)){vec3 n=nor(p);float g;vec3 pm=p;pm.xz=rot(A)*pm.xz;vec3 al=mat(m,pm/uT,g);float a=occ(p,n),s=ombre(p+n*.004,L1);
  vec3 dif=vec3(1.,.95,.88)*1.3*max(dot(n,L1),0.)*s+(vec3(.8,.9,1.)*.36*max(dot(n,L2),0.)+.62*max(dot(n,L3),0.))*mix(.4,1.,a);
  vec3 amb=mix(vec3(.36),mix(vec3(.5,.52,.55),vec3(.86,.88,.92),clamp(n.y,0.,1.))*.78,smoothstep(-.7,.3,n.y))*a;
  vec3 r=reflect(rd,n);float fr=.04+.96*pow(clamp(1.+dot(rd,n),0.,1.),5.);vec3 c;
  if(g>1.)c=al*env(r,2.-g)*mix(.3,1.,a)*mix(.5,1.,s);
  else{fr*=mix(.35,1.,g);c=al*(dif+amb)*(1.-fr)+fr*env(r,(1.-g)*.55)*a*mix(.45,1.,s);}
  o=vec4(ton(c),1);}
 else if(uSol==1&&rd.y<0.){vec3 q=ro+rd*(-ro.y/rd.y);float e=length(q.xz);if(e>1.3){o=vec4(0);return;}
  q.y=.002;float s=ombre(q,L1),a=occ(q,vec3(0,1,0));float v=(1.-(.5*s+.5*a))*.8*smoothstep(1.3,.6,e);o=vec4(vec3(.03)*v,v);}
 else o=vec4(0);
}`;

/** Un cadrage : le point visé (T), la place de l'appareil par rapport à lui (O), le zoom (Z). Les hauteurs suivent la taille de la figurine. */
export type Cadrage = { T: readonly number[]; O: readonly number[]; Z: number };
export const CADRAGES = {
  /** La figurine entière dans la vitrine. */
  entiere: { T: [0, 1.06, 0], O: [0, 0.55, 7.5], Z: 2.9 },
  tete: { T: [0, 1.5, 0], O: [0, 0.3, 7.5], Z: 4.5 },
  buste: { T: [0, 1.08, 0], O: [0, 0.45, 7.5], Z: 3.5 },
  jambes: { T: [0, 0.55, 0], O: [0, 0.9, 7.5], Z: 3.9 },
  /** Petites images des tuiles. */
  tuileTete: { T: [0, 1.42, 0], O: [0, 0.25, 7.5], Z: 5.6 },
  tuileBuste: { T: [0, 1.12, 0], O: [0, 0.45, 7.5], Z: 3.9 },
  tuileCorps: { T: [0, 1.06, 0], O: [0, 0.55, 7.5], Z: 2.95 },
  /** Le portrait standard, réglé comme docs/design/comptoir/figurines/portraits.mjs : la tête seule, de trois quarts. */
  portrait: { T: [0, 1.42, 0], O: [0, 0.55, 7.5], Z: 4 },
} as const satisfies Record<string, Cadrage>;
export type NomCadrage = keyof typeof CADRAGES;

const UNIFORMES = "R A Z T O J uT uC uCh uBa uLu uCo uCou uHs uSol uTete uCorps uCils uLev uOr uBas uSo cPeau cPoils cBarbe cHaut cBas cChau cCoiffe cCou X K Y".split(" ");

export type Moteur = NonNullable<ReturnType<typeof creerMoteur>>;

/**
 * Prépare le moteur sur une toile. `null` si l'appareil ne sait pas dessiner en 3D.
 * Le programme est compilé en arrière-plan quand l'appareil le permet (KHR_parallel_shader_compile) : la page ne se fige pas
 * pendant ce temps (quelques secondes sur un téléphone lent). `etat()` dit quand on peut dessiner ; avant, rien n'est dessiné.
 * `vivant` : avec un visage qui joue des expressions (visage.ts), donné à chaque image.
 */
export function creerMoteur(toile: HTMLCanvasElement, { vivant = false } = {}) {
  const gl = toile.getContext("webgl2", { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const prog = gl.createProgram();
  const shaders: WebGLShader[] = [];
  for (const [type, source] of [
    [gl.VERTEX_SHADER, SOMMET],
    [gl.FRAGMENT_SHADER, vivant ? PIXEL.replace("\n", "\n#define VIVANT\n") : PIXEL],
  ] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(prog, s);
    shaders.push(s);
  }
  gl.linkProgram(prog);
  const parallele = gl.getExtension("KHR_parallel_shader_compile");
  let pret: "attente" | "pret" | "echec" = "attente";
  let u: Record<string, WebGLUniformLocation | null> = {};
  /** Où en est la compilation (la demander ne fige rien tant que l'appareil compile en arrière-plan). */
  function etat() {
    if (pret !== "attente") return pret;
    const g = gl!;
    // Une carte graphique reprise n'est pas un échec : `webglcontextlost` prévient le composant.
    if (g.isContextLost()) return pret;
    if (parallele && !g.getProgramParameter(prog, parallele.COMPLETION_STATUS_KHR)) return pret;
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) {
      for (const sh of shaders) if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(sh));
      pret = "echec";
      return pret;
    }
    g.useProgram(prog);
    u = Object.fromEntries(UNIFORMES.map((k) => [k, g.getUniformLocation(prog, k)]));
    pret = "pret";
    return pret;
  }

  function poser(r: Reglages, c: Cadrage, angle: number, w: number, h: number, decale = 0, sol = false, tete = false) {
    const g = gl!;
    g.uniform1i(u.uSol, sol ? 1 : 0);
    g.uniform1i(u.uTete, tete ? 1 : 0);
    g.uniform2f(u.R, w, h);
    g.uniform1f(u.A, angle);
    g.uniform1f(u.Z, c.Z);
    g.uniform3f(u.T, c.T[0], c.T[1] * r.taille, c.T[2]);
    g.uniform3f(u.O, c.O[0], c.O[1], c.O[2]);
    g.uniform2f(u.J, decale, decale);
    g.uniform1f(u.uT, r.taille);
    g.uniform1f(u.uC, r.carrure);
    g.uniform1i(u.uCh, r.cheveux);
    g.uniform1i(u.uBa, r.barbe);
    g.uniform1i(u.uLu, r.lunettes);
    g.uniform1i(u.uCo, r.coiffe);
    g.uniform1i(u.uCou, r.cou);
    g.uniform1i(u.uHs, r.haut);
    g.uniform1i(u.uCorps, r.corps);
    g.uniform1i(u.uCils, r.cils);
    g.uniform1i(u.uLev, r.levres);
    g.uniform1i(u.uOr, r.oreilles);
    g.uniform1i(u.uBas, r.bas);
    g.uniform1i(u.uSo, r.sourcils);
    const k = r.couleurs;
    g.uniform3f(u.cPeau, ...k.peau);
    g.uniform3f(u.cPoils, ...k.couleurCheveux);
    g.uniform3f(u.cBarbe, ...k.couleurBarbe);
    g.uniform3f(u.cHaut, ...k.couleurHaut);
    g.uniform3f(u.cBas, ...k.couleurBas);
    g.uniform3f(u.cChau, ...k.couleurBaskets);
    g.uniform3f(u.cCoiffe, ...k.couleurCoiffe);
    g.uniform3f(u.cCou, ...k.couleurCou);
  }

  /** Le visage à montrer (les 60 nombres de `traits`, moteur vivant seulement). */
  function visage(traits: Float32Array) {
    if (etat() !== "pret") return;
    const c = contour(traits);
    gl!.uniform4fv(u.X, traits);
    gl!.uniform2fv(u.K, c.subarray(0, 56));
    gl!.uniform2fv(u.Y, c.subarray(56));
  }

  /** Redessine le visage seul, sur l'image déjà là : bien moins de points que toute la figurine. `lisse` : en deux passes, bords doux. */
  function dessinerVisage(r: Reglages, c: Cadrage, angle: number, lisse: boolean) {
    const g = gl!;
    const px = (toile.height * c.Z * r.taille) / 7.3;
    const milieu = toile.height / 2 - c.T[1] * px;
    g.enable(g.SCISSOR_TEST);
    g.scissor(Math.floor(toile.width / 2 - 0.58 * px), Math.floor(milieu + 0.76 * px), Math.ceil(1.16 * px), Math.ceil(0.98 * px));
    dessiner(r, c, angle, 0);
    if (lisse) dessiner(r, c, angle, 1);
    g.disable(g.SCISSOR_TEST);
  }

  /** Dessine sur la toile. `passe` 0 : une image nette ; 1 : une seconde image décalée d'un demi-point, mêlée à la première (bords lissés). */
  function dessiner(r: Reglages, c: Cadrage, angle: number, passe: 0 | 1 = 0): boolean {
    if (etat() !== "pret") return false;
    const g = gl!;
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, toile.width, toile.height);
    if (passe === 0) {
      g.disable(g.BLEND);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
    } else {
      g.enable(g.BLEND);
      g.blendColor(0, 0, 0, 0.5);
      g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA);
    }
    poser(r, c, angle, toile.width, toile.height, passe ? 0.5 : 0, true);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.disable(g.BLEND);
    return true;
  }

  // Hors écran : une cible par taille, gardée.
  const cibles = new Map<string, { fb: WebGLFramebuffer; tex: WebGLTexture }>();
  function cible(w: number, h: number) {
    const g = gl!;
    const cle = `${w}x${h}`;
    let c = cibles.get(cle);
    if (!c) {
      const tex = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h);
      const fb = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
      c = { fb, tex };
      cibles.set(cle, c);
    }
    return c;
  }

  /** Une image hors écran, deux passes mêlées (bords lissés), rendue comme une ImageData (couleurs non prémultipliées). */
  function image(r: Reglages, c: Cadrage, angle: number, w: number, h: number, tete = false): ImageData {
    const g = gl!;
    g.bindFramebuffer(g.FRAMEBUFFER, cible(w, h).fb);
    g.viewport(0, 0, w, h);
    g.disable(g.BLEND);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    poser(r, c, angle, w, h, 0, false, tete);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.enable(g.BLEND);
    g.blendColor(0, 0, 0, 0.5);
    g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA);
    poser(r, c, angle, w, h, 0.5, false, tete);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.disable(g.BLEND);
    const px = new Uint8ClampedArray(w * h * 4);
    g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    const im = new ImageData(w, h);
    const d = im.data;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = ((h - 1 - y) * w + x) * 4;
        const t = (y * w + x) * 4;
        const a = px[s + 3];
        if (!a) continue;
        const k = 255 / a;
        d[t] = px[s] * k;
        d[t + 1] = px[s + 1] * k;
        d[t + 2] = px[s + 2] * k;
        d[t + 3] = a;
      }
    return im;
  }

  /** Une petite image (tuile, avatar) recopiée dans une toile 2D. */
  function vignette(r: Reglages, c: Cadrage, angle: number, sortie: HTMLCanvasElement, w: number, h = w): boolean {
    if (etat() !== "pret") return false;
    sortie.width = w;
    sortie.height = h;
    sortie.getContext("2d")?.putImageData(image(r, c, angle, w, h), 0, 0);
    return true;
  }

  /**
   * Le portrait à enregistrer, fait comme ceux de public/bande/portraits/ (portraits.mjs) : la tête seule, dessinée
   * en grand, centrée dans un carré de 78 % du rendu (à l'échelle de la figurine), puis réduite à 512 px.
   * Fond transparent, en PNG : le serveur le vérifie et le réduit.
   */
  function portrait(r: Reglages): Promise<Blob | null> {
    if (etat() !== "pret") return Promise.resolve(null);
    const RENDU = 768;
    const im = image(r, CADRAGES.portrait, 0.28, RENDU, RENDU, true);
    let x0 = RENDU, y0 = RENDU, x1 = -1, y1 = -1;
    for (let y = 0; y < RENDU; y++)
      for (let x = 0; x < RENDU; x++)
        if (im.data[(y * RENDU + x) * 4 + 3] > 24) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
    if (x1 < 0) return Promise.resolve(null);
    const cote = Math.max(Math.round(0.78 * RENDU * r.taille), Math.round(Math.max(x1 - x0 + 1, y1 - y0 + 1) / 0.94));
    const brut = document.createElement("canvas");
    brut.width = brut.height = RENDU;
    brut.getContext("2d")?.putImageData(im, 0, 0);
    const t = document.createElement("canvas");
    t.width = t.height = 512;
    const ctx = t.getContext("2d");
    if (!ctx) return Promise.resolve(null);
    ctx.imageSmoothingQuality = "high";
    const k = 512 / cote;
    ctx.drawImage(brut, 256 - ((x0 + x1 + 1) / 2) * k, 256 - ((y0 + y1 + 1) / 2) * k, RENDU * k, RENDU * k);
    return new Promise((ok) => t.toBlob(ok, "image/png"));
  }

  /** La toile ne resservira plus : au composant d'en demander une neuve (../jeux/toile-rendue.ts). */
  const liberer = () => rendreToile(gl);

  return { etat, visage, dessiner, dessinerVisage, vignette, portrait, liberer };
}
