/* La tour du Roi gobelin · le moteur 3D (repris de docs/design/tour-gobelin/maquette/moteur.js).
   Tout est dessiné par la carte graphique avec les mêmes volumes mathématiques que les figurines du site :
   des boules, des bâtons et des boîtes soudés entre eux. Chaque pièce est rendue une fois en image,
   puis la scène 2D les pose. Vue orthographique légèrement plongeante. */

/** Le Roi gobelin : copie de docs/design/comptoir/figurines/gobelin.glsl. */
const ROI = "// Gobelin, le roi des gobelins\nH map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);\n // pieds nus et jambes\n float ja=cap(q,vec3(.17,.14,0),vec3(.15,.42,0),.085);ja=smin(ja,ell(q-vec3(.19,.08,.1),vec3(.12,.085,.2)),.06);for(int i=0;i<3;i++)ja=smin(ja,length(q-vec3(.115+.07*float(i),.065,.29-.02*float(i)))-.047,.025);U(h,smax(ja,-p.y+.004,.02),1);\n // tunique, ceinture\n float tu=rc(p,vec3(0,.5,0),vec3(0,.84,0),.31,.24);tu=smax(tu,.33-p.y+.025*sin(atan(p.x,p.z)*9.),.03);U(h,tu,4);U(h,length(vec2(length(p.xz)-.305,(p.y-.5)*.6))-.026,7);U(h,ell(p-vec3(0,.5,.33),vec3(.07,.07,.03)),7);\n // cape\n float an=atan(p.x,p.z);float ra=mix(.6,.31,smoothstep(.02,.95,p.y))+.02*sin(an*11.);float ca=abs(length(p.xz)-ra)-.022;ca=max(ca,max(p.y-.97,.03-p.y));ca=smax(ca,p.z-.08-.1*(1.-p.y),.03);U(h,ca*.7,5);\n float bo=length(vec2(length(p.xz)-.62-.02*sin(an*11.),p.y-.06))-.05;bo=smax(bo,p.z-.17,.03);U(h,bo*.8,6);\n U(h,length(vec2(length(p.xz)-.27,(p.y-.94)*.9))-.088,6);U(h,length(p-vec3(0,.88,.36))-.05,8);\n // bras et sceptre\n U(h,os(p,vec3(-.27,.82,.05),vec3(-.5,.66,.14),vec3(-.58,.8,.34),.08,.075,.065),1);U(h,ell(p-vec3(-.6,.86,.4),vec3(.1,.09,.09)),1);\n U(h,cap(p,vec3(-.62,.02,.42),vec3(-.6,1.28,.41),.027),7);vec3 g=p-vec3(-.6,1.4,.41);U(h,(abs(g.x)+abs(g.y)*.75+abs(g.z)-.12)*.55-.008,8);U(h,length(p-vec3(-.6,1.27,.41))-.05,7);\n U(h,os(p,vec3(.27,.82,.05),vec3(.5,.62,.1),vec3(.34,.52,.28),.08,.075,.065),1);U(h,ell(p-vec3(.31,.51,.31),vec3(.09,.085,.09)),1);\n //@tete\n // tête et grandes oreilles\n float te=ell(p-vec3(0,1.33,0),vec3(.51,.43,.43));te=smin(te,ell(p-vec3(0,1.14,.12),vec3(.3,.17,.27)),.12);\n vec3 o=q-vec3(.4,1.36,-.04);o.xy=rot(.32)*o.xy;float or=ell(o-vec3(.2,0,0),vec3(.27,.15,.07));or=smin(or,rc(o,vec3(.3,.0,0),vec3(.49,.03,-.02),.08,.012),.08);U(h,smin(te,or,.06),1);U(h,ell(o-vec3(.22,-.005,.062),vec3(.2,.085,.04)),2);\n // visage\n U(h,ell(q-vec3(.18,1.35,.385),vec3(.1,.082,.05)),3);U(h,ell(q-vec3(.17,1.345,.425),vec3(.026,.052,.024)),11);U(h,length(p-vec3(.185,1.372,.447))-.011,12);U(h,length(p-vec3(-.155,1.372,.447))-.011,12);\n float so=rc(q,vec3(.06,1.415,.43),vec3(.3,1.5,.345),.047,.026);U(h,so,9);\n float ne=smin(rc(p,vec3(0,1.32,.4),vec3(0,1.21,.53),.05,.072),ell(q-vec3(.055,1.215,.48),vec3(.045,.04,.045)),.04);U(h,ne,1);\n U(h,sourire(p,te,vec2(0,1.2),.17,.014,.075),10);U(h,rc(q,vec3(.12,1.07,.375),vec3(.125,1.145,.4),.03,.007),6);\n // couronne\n vec3 k=p-vec3(0,1.66,-.02);k.yz=rot(.08)*k.yz;float kr=.335+k.y*.22,a=atan(k.x,k.z),t=abs(fract(a*7./6.2831853+.5)-.5)*2.;float co=max(abs(length(k.xz)-kr)-.022,max(-.02-k.y,(k.y-.3+.19*t)*.7));U(h,co*.6-.006,7);U(h,length(vec2(length(k.xz)-.335,k.y-.01))-.034,7);\n float s=6.2831853/7.,b=(floor(a/s+.5))*s;vec3 c=vec3(sin(b)*.405,.315,cos(b)*.405);U(h,length(k-c)-.036,8);U(h,ell(k-vec3(sin(b)*.365,.09,cos(b)*.365),vec3(.035,.04,.035)),b==0.?8:13);\n return h;}\nvec3 mat(int m,vec3 p,out float g){g=.5;\n if(m==1)return vec3(.15,.36,.085);if(m==2)return vec3(.36,.33,.12);if(m==3){g=1.;return vec3(.85,.6,.05);}if(m==4){g=.2;return vec3(.24,.1,.04);}\n if(m==5){g=.25;return vec3(.55,.025,.035);}if(m==6){g=.3;return vec3(.85,.82,.76);}if(m==7){g=1.;return vec3(.75,.38,.045);}if(m==8){g=1.;return vec3(.7,.02,.04);}\n if(m==9)return vec3(.05,.13,.03);if(m==10)return vec3(.03,.05,.015);if(m==13){g=1.;return vec3(.02,.12,.5);}g=1.;if(m==12)return vec3(.95);return vec3(.008);}\n";

const LIB = `#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform vec4 uCrop;uniform float uTilt,uA,uEch;uniform vec2 J;
out vec4 o;
struct H{float d;int m;};
float ell(vec3 p,vec3 r){float k=length(p/r),l=length(p/(r*r));return k*(k-1.)/max(l,1e-4);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);return (length(q-e*h)-mix(r1,r2,h))*.85;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void U(inout H h,float d,int m){if(d<h.d){h.d=d;h.m=m;}}
float os(vec3 p,vec3 a,vec3 b,vec3 c,float r1,float r2,float r3){return smin(rc(p,a,b,r1,r2),rc(p,b,c,r2,r3),.05);}
float sourire(vec3 p,float peau,vec2 c,float r,float e,float coupe){vec2 s=p.xy-c;float d=max(abs(length(s*vec2(.92,1.))-r)-e,s.y+coupe);d=smax(d,abs(peau)-.012,.012);return max(d,.1-p.z)*.8;}
float anneau(vec3 p,float r,float e){return length(vec2(length(p.xy)-r,p.z))-e;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float cylx(vec3 p,float r,float h){return cyl(p.yxz,r,h);}
float cylz(vec3 p,float r,float h){return cyl(p.xzy,r,h);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 ton(vec3 c){c*=.56;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void camera(out vec3 ro,out vec3 rd){vec2 f=(gl_FragCoord.xy+J)/R;float sx=mix(uCrop.x,uCrop.y,f.x),sy=mix(uCrop.z,uCrop.w,f.y);
 float ca=cos(uTilt),sa=sin(uTilt);vec3 V=vec3(0,ca,-sa),D=vec3(0,-sa,-ca);ro=vec3(sx,0,0)+V*sy-D*14.;rd=D;}
`;

const PIECES = LIB + `
uniform int uObj,uOr,uNez,uDent,uCoif,uOut,uYeux,uLeg;
uniform float uVentre,uTaille,uPose,uFill,uFis,uPas;uniform int uPorte;
uniform vec3 uPeau,uTenue,uTenue2,uOutM;
// Le gobelin : pieds nus, tunique, grosse tête et grandes oreilles, comme le Roi
H gob(vec3 p){H h=H(1e3,0);p/=uTaille;vec3 q=vec3(abs(p.x),p.yz);float v=uVentre;
 // jambes et pieds
 float ph=uPas*(p.x>0.?1.:-1.);vec3 ql=q-vec3(0,max(ph,0.)*.07,ph*.15);vec3 qh=q-vec3(0,0,ph*.06);
 float ja=smin(cap(qh,vec3(.15,.36,0),vec3(.14,.2,0),.078),cap(ql,vec3(.14,.22,0),vec3(.13,.12,0),.076),.04);ja=smin(ja,ell(ql-vec3(.17,.065,.085),vec3(.11,.07,.18)),.05);
 for(int i=0;i<3;i++)ja=smin(ja,length(ql-vec3(.11+.06*float(i),.055,.245-.02*float(i)))-.042,.02);U(h,smax(ja,-p.y+.004,.02),1);
 // culotte, tunique, ventre, ceinture
 U(h,smax(rc(p,vec3(0,.33,0),vec3(0,.52,0),.22+.03*v,.25+.05*v),.3-p.y,.03),4);
 float tu=rc(p,vec3(0,.46,0),vec3(0,.82,0),.27+.07*v,.22);tu=smin(tu,ell(p-vec3(0,.56,.06+.04*v),vec3(.25+.09*v,.24+.04*v,.22+.12*v)),.08);
 tu=smax(tu,.42-p.y+.02*sin(atan(p.x,p.z)*8.),.03);U(h,tu,5);
 U(h,length(vec2(length(p.xz*vec2(1.,1.+.3*v))-.27-.08*v,(p.y-.5)*.7))-.025,7);U(h,box(p-vec3(0,.5,.28+.14*v),vec3(.05,.045,.02),.01),8);
 if(uPorte>0){vec3 qa=q;U(h,os(qa,vec3(.25,.78,0),vec3(.34,.62,.2),vec3(.2,.66,.38),.075,.068,.06),1);U(h,length(qa-vec3(.18,.67,.41))-.07,1);
  vec3 b=p-vec3(0,.7,.45);
  if(uPorte==1)U(h,ell(b,vec3(.2,.17,.15))+.01*sin(p.y*40.)*sin(p.x*30.),23);
  if(uPorte==2){U(h,box(b,vec3(.17,.06,.1),.02),8);U(h,box(b-vec3(0,.11,0),vec3(.12,.05,.08),.02),8);}
  if(uPorte==3){U(h,box(b-vec3(.12,0,0),vec3(.28,.022,.04),.01),14);U(h,box(b-vec3(-.2,0,0),vec3(.025,.02,.11),.01),8);U(h,cap(b,vec3(-.22,0,0),vec3(-.34,0,0),.025),19);}
  if(uPorte==4){U(h,cylx(b,.15-.03*smoothstep(.05,.18,abs(b.x)),.19),19);U(h,cylx(b-vec3(.12,0,0),.145,.012),14);U(h,cylx(b+vec3(.12,0,0),.145,.012),14);}
  if(uPorte==5){U(h,box(b,vec3(.18,.15,.14),.015),19);U(h,box(b-vec3(0,.16,0),vec3(.19,.015,.15),.01),14);}
  if(uPorte==6){U(h,smin(length(b)-.11,cap(b,vec3(0),vec3(0,.17,0),.035),.04),24);U(h,cap(b,vec3(0,.18,0),vec3(0,.22,0),.04),19);}
 }else{
 // bras gauche, le long du corps
 U(h,os(p,vec3(.25,.78,0),vec3(.4,.6,.04),vec3(.38,.46,.14),.075,.068,.06),1);U(h,ell(p-vec3(.37,.43,.17),vec3(.08,.075,.08)),1);
 // bras droit : il lève l'outil (uPose 0) et frappe (uPose 1)
 float an=mix(2.4,.35,uPose);vec3 sh=vec3(-.25,.8,0);vec3 el=sh+vec3(-.1,-.2*cos(an),.2*sin(an))*.9;
 vec3 dir=normalize(vec3(-.05,-cos(an+.5),sin(an+.5)));vec3 ha=el+dir*.22;
 U(h,os(p,sh,el,ha,.075,.068,.06),1);U(h,length(p-ha)-.075,1);
 // l'outil tenu dans la main droite, dans l'axe de l'avant-bras
 vec3 ax=dir,up2=normalize(cross(ax,vec3(1,0,0)));
 if(uOut==1){U(h,cap(p,ha-ax*.12,ha+ax*.42,.022),19);vec3 b=ha+ax*.5;vec3 l=p-b;float pe=box(vec3(dot(l,vec3(1,0,0)),dot(l,ax),dot(l,up2)),vec3(.1,.11,.012),.01);U(h,pe,20);}
 if(uOut==2){U(h,cap(p,ha-ax*.08,ha+ax*.46,.02),20);vec3 b=ha+ax*.52;float lo=smax(length(p-b)-.085,dot(p-b,up2)-.02,.01);lo=max(lo,-(length(p-b)-.07));U(h,lo,20);U(h,max(length(p-b)-.07,dot(p-b,up2)+.0),21);}
 if(uOut==3){U(h,cap(p,ha-ax*.1,ha+ax*.36,.024),19);vec3 b=ha+ax*.4;vec3 l=p-b;U(h,box(vec3(dot(l,vec3(1,0,0)),dot(l,ax),dot(l,up2)),vec3(.09,.08,.16),.018),20);}
 if(uOut==4){vec3 b=ha+vec3(0,.08,.04);U(h,max(cyl(b-p,.085,.1),-cyl(b-p+vec3(0,-.02,0),.065,.1)),20);U(h,ell(p-b-vec3(0,.11,0),vec3(.095,.045,.095))+.004*sin(p.x*60.)*sin(p.z*60.),22);U(h,anneau((p-b-vec3(-.1,0,0)).zyx,.05,.014),20);}
 if(uOut==5){U(h,ell(p-vec3(-.12,.92,-.24),vec3(.26,.24,.22))+.01*sin(p.y*30.)*sin(p.x*25.),23);U(h,length(p-vec3(-.02,1.08,-.15))-.04,8);}
 if(uOut==6){vec3 b=ha+vec3(0,.1,.03);U(h,smin(length(p-b)-.07,cap(p,b,b+vec3(0,.1,0),.025),.03),24);U(h,cap(p,b+vec3(0,.12,0),b+vec3(0,.15,0),.03),19);}
 }
 //@tete
 float te=ell(p-vec3(0,1.33,0),vec3(.51,.43,.43));te=smin(te,ell(p-vec3(0,1.14,.12),vec3(.3,.17,.27)),.12);
 // oreilles : 0 pointues, 1 tombantes, 2 en chou, 3 immenses percées
 vec3 o0=q-vec3(.4,1.36,-.04);float ro=uOr==1?-.55:uOr==3?.55:.32;o0.xy=rot(ro)*o0.xy;float sc=uOr==2?.6:uOr==3?1.25:1.;vec3 o=o0/sc;
 float or=ell(o-vec3(.2,0,0),vec3(.27,.15,.07));if(uOr!=2)or=smin(or,rc(o,vec3(.3,0,0),vec3(.49,.03,-.02),.08,.012),.08);U(h,smin(te,or*sc,.06),1);
 U(h,ell(o-vec3(.22,-.005,.062),vec3(.2,.085,.04))*sc,2);
 if(uOr==3)U(h,anneau((o-vec3(.3,-.17,.0)).zyx,.06,.014)*sc,8);
 // yeux jaunes, pupilles, sourcils
 float k=uYeux==1&&p.x<0.?1.28:1.;vec3 qe=vec3(abs(p.x),p.yz);
 U(h,ell(qe-vec3(.18,1.35,.385),vec3(.1,.082,.05)*k),3);U(h,ell(qe-vec3(.17,1.345,.425+.01*(k-1.)),vec3(.026,.052,.024)*k),11);
 U(h,length(p-vec3(.185,1.372,.447))-.011,12);U(h,length(p-vec3(-.155,1.372,.447+.01*(k-1.)))-.011*k,12);
 U(h,rc(q,vec3(.06,1.415+(uYeux==1?.02:0.),.43),vec3(.3,1.5,.345),.047,.026),9);
 // nez : 0 crochu, 1 patate, 2 long et pointu
 float ne=uNez==1?ell(p-vec3(0,1.25,.47),vec3(.11,.095,.1)):uNez==2?rc(p,vec3(0,1.31,.4),vec3(0,1.19,.7),.055,.012):smin(rc(p,vec3(0,1.32,.4),vec3(0,1.21,.53),.05,.072),ell(q-vec3(.055,1.215,.48),vec3(.045,.04,.045)),.04);U(h,ne,1);
 // bouche et dents : 0 deux crocs, 1 dents du bonheur, 2 un croc qui remonte
 U(h,sourire(p,te,vec2(0,1.2),.17,.014,.075),10);
 if(uDent==0)U(h,rc(q,vec3(.12,1.07,.375),vec3(.125,1.145,.4),.03,.007),6);
 if(uDent==1)U(h,box(q-vec3(.035,1.105,.43),vec3(.03,.035,.012),.008),6);
 if(uDent==2)U(h,rc(p,vec3(.1,1.06,.385),vec3(.12,1.19,.41),.035,.008),6);
 // sur la tête : 1 casque trop grand, 2 bonnet chaussette, 3 lunettes de soudeur, 4 bandeau
 if(uCoif==1){vec3 c=p-vec3(0,1.52,0);c.xy=rot(.18)*c.xy;float ca=smax(ell(c,vec3(.56,.5,.52)),-c.y-.04,.02);ca=max(ca,-ell(c,vec3(.52,.46,.48)));U(h,ca,14);U(h,length(vec2(length(c.xz)-.55,c.y+.03))-.03,14);U(h,length(c-vec3(0,.5,0))-.05,14);}
 if(uCoif==2){vec3 c=p-vec3(0,1.6,-.02);float b=smax(ell(c,vec3(.5,.36,.47)),-c.y-.05,.03);vec3 t=c-vec3(-.1,.3,-.05);t.xy=rot(.9)*t.xy;b=smin(b,rc(t,vec3(0),vec3(0,.5,0),.2,.05),.08);U(h,b+.005*sin(c.y*70.),15);U(h,length(c-vec3(-.55,.6,-.05))-.08,22);}
 if(uCoif==3){for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 c=p-vec3(.15*s,1.62,.3);c.yz=rot(-.6)*c.yz;U(h,cylz(c,.09,.06),14);U(h,cylz(c-vec3(0,0,.05),.07,.02),24);}U(h,max(abs(ell(p-vec3(0,1.38,-.01),vec3(.52,.47,.46)))-.02,abs(p.y-1.62+.25*p.z*0.)-.035),7);}
 if(uCoif==4)U(h,max(abs(ell(p-vec3(0,1.36,0),vec3(.53,.45,.45)))-.018,abs(p.y-1.53-.05*p.z)-.045),15);
 // les légendaires : 1 durag, 2 un chat sur la tête, 3 une mini-fée
 if(uLeg==1){float du=smax(ell(p-vec3(0,1.4,-.02),vec3(.53,.47,.47)),1.42-p.y+.12*p.z,.03);U(h,du+.003*sin(p.x*80.),16);U(h,max(abs(ell(p-vec3(0,1.39,-.02),vec3(.545,.48,.48)))-.016,abs(p.y-1.48+.1*p.z)-.04),16);U(h,rc(p,vec3(.05,1.52,-.42),vec3(.12,1.05,-.6),.06,.04),16);}
 if(uLeg==2){vec3 c=p-vec3(0,1.82,-.05);U(h,ell(c,vec3(.24,.16,.2)),17);vec3 t=c-vec3(0,.17,.16);U(h,ell(t,vec3(.15,.13,.13)),17);vec3 tq=vec3(abs(t.x),t.yz);U(h,rc(tq,vec3(.08,.08,0),vec3(.11,.2,-.01),.05,.008),17);
  U(h,length(tq-vec3(.055,.02,.115))-.022,11);U(h,rc(c,vec3(.15,-.05,-.15),vec3(.38,-.2,-.05),.04,.03),17);}
 if(uLeg==3){vec3 c=p-vec3(-.62,1.72,.2);U(h,length(c)-.075,18);vec3 a=vec3(abs(c.x),c.yz);a-=vec3(.08,.05,-.03);a.xy=rot(-.5)*a.xy;U(h,ell(a,vec3(.1,.05,.012)),25);}
 return h;}
// Le troll du monte-charge : énorme, voûté, petite tête, défenses
H troll(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 U(h,smin(cap(q,vec3(.25,.1,0),vec3(.27,.5,0),.15),ell(q-vec3(.28,.07,.1),vec3(.17,.08,.25)),.06),1);
 float co=ell(p-vec3(0,1.,0),vec3(.62,.6,.5));co=smin(co,ell(p-vec3(0,1.42,-.12),vec3(.55,.35,.4)),.2);U(h,co,1);
 U(h,smax(ell(p-vec3(0,.72,.04),vec3(.58,.32,.5)),p.y-.85,.04),5);
 U(h,os(q,vec3(.55,1.35,0),vec3(.8,.9,.15),vec3(.6,.55,.45),.17,.15,.13),1);U(h,ell(q-vec3(.55,.5,.5),vec3(.17,.15,.17)),1);
 vec3 t=p-vec3(0,1.6,.32);U(h,smin(ell(t,vec3(.26,.24,.24)),ell(t-vec3(0,-.12,.06),vec3(.24,.12,.2)),.08),1);
 vec3 tq=vec3(abs(t.x),t.yz);U(h,ell(tq-vec3(.09,.06,.2),vec3(.045,.04,.03)),3);U(h,length(tq-vec3(.09,.06,.228))-.018,11);
 U(h,rc(tq,vec3(.12,-.12,.2),vec3(.13,.02,.26),.04,.008),6);U(h,ell(t-vec3(0,.0,.26),vec3(.09,.1,.09)),1);
 U(h,rc(tq,vec3(.22,.06,0),vec3(.36,.16,-.04),.06,.015),1);
 return h;}
// La cabine du monte-charge : une cage de bois, de l'or dedans
H cabine(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.y,abs(p.z));
 U(h,box(p-vec3(0,.04,0),vec3(.32,.04,.26),.01),19);U(h,box(p-vec3(0,.66,0),vec3(.32,.03,.26),.01),19);
 U(h,box(q-vec3(.3,.35,.24),vec3(.025,.33,.025),.006),19);U(h,box(vec3(q.x,p.y,q.z)-vec3(.0,.35,.24),vec3(.32,.018,.012),.004),19);
 U(h,cap(p,vec3(0,.69,0),vec3(0,1.3,0),.014),26);U(h,cap(q,vec3(.3,.68,.24),vec3(0,.85,0),.008),26);
 if(uFill>0.){vec3 c=p-vec3(0,.08,0);float g=ell(c,vec3(.29,.12+.4*uFill,.23));g=max(g,-c.y);vec2 id=floor(p.xz*18.);g+=.008*h2(id);U(h,g,8);}
 return h;}
// L'oeuf : on ne sait pas ce qu'il contient
H oeuf(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,.42,0);c.y*=1.-.12*smoothstep(-.4,.4,c.y);float e=length(c*vec3(1,.78,1))-.31;
 if(uFis>0.){float a=atan(c.x,c.z),z=abs(c.y-.04-.05*sin(a*7.));e=max(e,-(max(z-.012*uFis,abs(e)-.03)));}U(h,e,27);
 U(h,smax(ell(p-vec3(0,.03,0),vec3(.38,.06,.38)),-p.y,.02),23);
 return h;}
// La pépite qui roule, le rat
H pepite(vec3 p){H h=H(1e3,0);float d=ell(p-vec3(0,.2,0),vec3(.22,.18,.2));d+=.03*sin(p.x*17.)*sin(p.y*13.)*sin(p.z*15.);U(h,d*.8,8);return h;}
H filon(vec3 p){H h=H(1e3,0);vec3 q=p-vec3(0,.6,0);
 float d=ell(q,vec3(.98,.68,.72));
 d+=.05*sin(q.x*5.+1.)*sin(q.y*6.)*sin(q.z*4.+2.)+.025*sin(q.x*11.+q.z*9.)*sin(q.y*13.+1.);
 d=max(d,dot(q,normalize(vec3(.6,.8,.35)))-.6);d=max(d,dot(q,normalize(vec3(-.7,.6,.45)))-.64);d=max(d,dot(q,normalize(vec3(.15,.9,-.5)))-.58);
 d=max(d,dot(q,normalize(vec3(.9,-.05,.5)))-.82);d=max(d,dot(q,normalize(vec3(-.95,.05,.35)))-.84);d=max(d,dot(q,normalize(vec3(.1,.35,1.)))-.66);
 d=max(d,-q.y-.58);
 float v=abs(sin(q.x*3.1+q.y*4.2+sin(q.z*2.6+q.x*1.7)*1.6)),w=.14+.08*sin(q.y*5.+q.z*4.+q.x*2.),k=smoothstep(-.5,.2,sin(q.x*2.3-q.z*1.9+.5));
 float v2=abs(sin(q.x*-2.4+q.y*6.+q.z*2.+1.3)),k2=smoothstep(.1,.5,sin(q.z*3.1+q.y*2.+2.));
 bool vn=(v<w*k)||(v2<.1*k2);U(h,d*.7+(vn?-.006:0.),vn?31:30);
 float nn=.012*sin(q.x*40.)*sin(q.y*37.)*sin(q.z*43.);U(h,ell(q-vec3(-.36,.18,.6),vec3(.15,.12,.1))*.8+nn,8);U(h,ell(q-vec3(.38,-.08,.62),vec3(.1,.085,.08))*.8,8);U(h,ell(q-vec3(.02,.42,.48),vec3(.1,.08,.08))*.8,8);
 U(h,ell(q-vec3(.66,.24,.22),vec3(.09,.075,.08))*.8,8);U(h,ell(q-vec3(-.7,-.1,.3),vec3(.08,.07,.07))*.8,8);
 return h;}
H tresor(vec3 p){H h=H(1e3,0);float s=.5+uFill*.7;
 vec3 e=vec3(1.,.8,.8)*s;float yb=-.12*s;
 float d=ell(p-vec3(0,yb,0),e);d=max(d,-p.y);
 U(h,d+.01*sin(p.x*31.)*sin(p.z*29.),32);
 // des pièces posées sur la pente, une par case
 vec2 c=floor(p.xz/.13),f=(c+.5)*.13;
 for(int i=0;i<2;i++){vec2 cc=c+vec2(float(i),0.)-vec2(step(fract(p.x/.13),.5),0.);vec2 ff=(cc+.5)*.13+(vec2(h2(cc),h2(cc+7.))-.5)*.05;
  float u=1.-dot(ff/e.xz,ff/e.xz);if(u<.02)continue;float yy=yb+e.y*sqrt(u);
  vec3 q=p-vec3(ff.x,yy,ff.y);float a1=(h2(cc+3.)-.5)*.9,a2=(h2(cc+5.)-.5)*.9;q.xy=rot(a1)*q.xy;q.zy=rot(a2)*q.zy;
  float co=max(length(q.xz)-.058,abs(q.y)-.011);U(h,co,8);}
 // quelques joyaux et une coupe
 U(h,length(p-vec3(-.3*s,yb+e.y*.82,.38*s))-.05,33);U(h,length(p-vec3(.42*s,yb+e.y*.66,.35*s))-.045,34);U(h,length(p-vec3(.12*s,yb+e.y*.93,.25*s))-.04,33);
 if(uFill>.45){vec3 g=p-vec3(-.55*s,yb+e.y*.7,.25*s);float cp=max(length(g.xz)-.09+.05*smoothstep(.12,0.,g.y),abs(g.y-.08)-.1);cp=max(cp,-(max(length(g.xz)-.07,-(g.y-.1))));
  cp=min(cp,cap(g,vec3(0,-.06,0),vec3(0,0.,0),.025));U(h,cp*.8,8);}
 return h;}
H rat(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);U(h,ell(p-vec3(0,.16,0),vec3(.13,.13,.26)),28);U(h,ell(p-vec3(0,.2,.25),vec3(.09,.09,.13)),28);
 U(h,ell(q-vec3(.07,.3,.22),vec3(.05,.06,.015)),29);U(h,length(p-vec3(0,.2,.39))-.025,29);U(h,length(q-vec3(.045,.24,.33))-.018,11);
 U(h,rc(p,vec3(0,.12,-.24),vec3(0,.08,-.62),.025,.008),29);for(int i=0;i<2;i++){float z=i==0?.12:-.12;U(h,ell(q-vec3(.08,.03,z),vec3(.04,.03,.06)),29);}return h;}
ROI_GLSL
H scene(vec3 p){p/=uEch;p.xz=rot(uA)*p.xz;H h;if(uObj==0)h=gob(p);else if(uObj==1)h=mapRoi(p);else if(uObj==2)h=troll(p);else if(uObj==3)h=cabine(p);else if(uObj==4)h=oeuf(p);else if(uObj==5)h=pepite(p);else if(uObj==7)h=filon(p);else if(uObj==8)h=tresor(p);else h=rat(p);h.d*=uEch;return h;}
vec3 matGob(int m,vec3 p,out float g){g=.5;
 if(m==1)return uPeau;if(m==2)return uPeau*vec3(.62,.55,.4);if(m==3){g=1.;return vec3(.85,.6,.05);}if(m==4){g=.2;return uTenue2;}if(m==5){g=.22;return uTenue;}
 if(m==6){g=.3;return vec3(.88,.84,.74);}if(m==7){g=.3;return vec3(.24,.12,.05);}if(m==8){g=1.;return vec3(.85,.55,.08);}if(m==9)return uPeau*.3;if(m==10)return vec3(.05,.02,.01);
 if(m==14){g=1.;return vec3(.42,.43,.45);}if(m==15){g=.2;return uTenue2*1.15+.03;}if(m==16){g=.9;return vec3(.05,.06,.14);}if(m==17){g=.25;return mix(vec3(.85,.42,.08),vec3(.95,.8,.6),step(.5,fract(p.z*9.+p.y*3.)));}
 if(m==18){g=2.;return vec3(1.6,1.4,2.2);}if(m==25){g=2.;return vec3(.9,.95,1.4);}if(m==19){g=.25;return vec3(.36,.2,.08);}if(m==20){g=1.;return uOutM;}
 if(m==21){g=2.;return vec3(3.,1.1,.15);}if(m==22){g=.2;return vec3(.95,.93,.85);}if(m==23){g=.15;return vec3(.55,.42,.24);}if(m==24){g=2.;return vec3(.4,2.2,.5);}
 if(m==26){g=.2;return vec3(.55,.45,.3);}
 if(m==27){g=.4;vec3 c=p-vec3(0,.42,0);float s=step(.72,h2(floor(vec2(atan(c.x,c.z)*2.2,c.y*7.))));return mix(vec3(.9,.86,.74),uTenue,s);}
 if(m==30){g=.04;float k=.5+.25*sin(p.x*9.+sin(p.y*7.)*2.)+.25*sin(p.z*11.+p.y*5.);return mix(vec3(.09,.07,.055),vec3(.24,.18,.13),k)*(.8+.35*smoothstep(.2,1.2,p.y));}if(m==32){g=1.;float k=h2(floor(p.xz*22.));return mix(vec3(.45,.24,.02),vec3(.78,.45,.04),k);}if(m==33){g=1.;return vec3(.75,.04,.1);}if(m==34){g=1.;return vec3(.05,.6,.3);}
 if(m==31){g=2.;return vec3(1.5,.95,.22);}
 if(m==28){g=.3;return vec3(.32,.3,.3);}if(m==29){g=.3;return vec3(.85,.55,.55);}
 g=1.;if(m==12)return vec3(.95);return vec3(.008);}
float ombreP(vec3 ro,vec3 rd){float r=1.,t=.02;for(int i=0;i<20;i++){float d=scene(ro+rd*t).d;r=min(r,8.*d/t);t+=clamp(d,.02,.2);if(r<.02||t>2.5)break;}return clamp(r,0.,1.);}
vec3 norP(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*scene(p+e.xyy).d+e.yyx*scene(p+e.yyx).d+e.yxy*scene(p+e.yxy).d+e.xxx*scene(p+e.xxx).d);}
float occP(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<4;i++){float h=.015+.06*float(i);o+=(h-scene(p+n*h).d)*s;s*=.7;}return clamp(1.-2.*o,0.,1.);}
const vec3 L1=vec3(-.5717,.6479,.5336),L2=vec3(.9234,.3232,.2309),L3=vec3(.3913,.5478,-.7399);
void main(){vec3 ro,rd;camera(ro,rd);float t=10.;bool hit=false;H hh;
 for(int i=0;i<150;i++){hh=scene(ro+rd*t);if(hh.d<.0007){hit=true;break;}t+=hh.d*.9;if(t>19.)break;}
 if(!hit){o=vec4(0);return;}
 vec3 p=ro+rd*t,n=norP(p);float g;vec3 pm=p/uEch;pm.xz=rot(uA)*pm.xz;vec3 al=uObj==1?matRoi(hh.m,pm,g):matGob(hh.m,pm,g);
 if(g>=2.){o=vec4(ton(al),1);return;}
 float a=occP(p,n),s=ombreP(p+n*.004,L1);
 vec3 dif=vec3(1.,.95,.88)*1.3*max(dot(n,L1),0.)*s+(vec3(.8,.9,1.)*.36*max(dot(n,L2),0.)+.62*max(dot(n,L3),0.))*mix(.4,1.,a);
 vec3 amb=mix(vec3(.36),mix(vec3(.5,.52,.55),vec3(.86,.88,.92),clamp(n.y,0.,1.))*.78,smoothstep(-.7,.3,n.y))*a;
 vec3 r=reflect(rd,n);float fr=.04+.96*pow(clamp(1.+dot(rd,n),0.,1.),5.);vec3 c;
 vec3 en=mix(vec3(.5,.52,.55),vec3(1.05,1.,.95),smoothstep(-.2,.7,r.y))+vec3(1.,.9,.75)*2.*pow(max(dot(r,L1),0.),12.);
 if(g>1.)c=al*en*mix(.35,1.,a)*mix(.55,1.,s);
 else{fr*=mix(.35,1.,g);c=al*(dif+amb)*(1.-fr)+fr*en*a*mix(.45,1.,s)*.8;}
 o=vec4(ton(c),1);}
`;

export type Rgb = [number, number, number];
/** Ce que l'on dessine : 0 gobelin, 1 Roi, 2 troll, 3 cabine, 4 œuf, 5 pépite, 6 rat, 7 filon, 8 trésor. */
export type Piece = {
  obj?: number; pas?: number; porte?: number; or?: number; nez?: number; dent?: number; coif?: number; out?: number; yeux?: number; leg?: number;
  ventre?: number; taille?: number; pose?: number; fill?: number; fis?: number; peau?: Rgb; tenue?: Rgb; tenue2?: Rgb; outM?: Rgb; ech?: number; angle?: number;
  /** Cadrage, en unités du monde : gauche, droite, bas, haut. */
  boite?: [number, number, number, number];
};
/** Une image rendue, avec la position des pieds (pied, depuis le bas) et du centre (cx, depuis la gauche), en fractions. */
export type Image3d = HTMLCanvasElement & { pied: number; cx: number };

const TILT = 0.27;
const DEF: Required<Omit<Piece, "boite">> = {
  pas: 0, porte: 0, obj: 0, or: 0, nez: 0, dent: 0, coif: 0, out: 0, yeux: 0, leg: 0, ventre: 0, taille: 1, pose: 0.5, fill: 0, fis: 0,
  peau: [0.15, 0.36, 0.085], tenue: [0.4, 0.25, 0.1], tenue2: [0.25, 0.2, 0.12], outM: [0.45, 0.45, 0.47], ech: 0.42, angle: -0.55,
};
const BOITES: Record<number, [number, number, number, number]> = {
  0: [-0.95, 0.95, -0.32, 2.3], 1: [-0.85, 0.9, -0.3, 2.1], 2: [-1.05, 1.05, -0.35, 2.05], 3: [-0.42, 0.42, -0.18, 1.38], 4: [-0.45, 0.45, -0.15, 0.85],
  5: [-0.3, 0.3, -0.1, 0.45], 6: [-0.35, 0.35, -0.15, 0.45], 7: [-1.12, 1.12, -0.12, 1.42], 8: [-1.3, 1.3, -0.1, 1.05],
};
const UNIFORMES = "R uCrop uTilt uA uEch J uObj uOr uNez uDent uCoif uOut uYeux uLeg uVentre uTaille uPose uFill uFis uPas uPorte uPeau uTenue uTenue2 uOutM".split(" ");

export type Moteur3d = { piece: (p: Piece, ppm: number, ss?: number, angle?: number) => Image3d; liberer: () => void };

/** Prépare la carte graphique. Rend null si l'appareil ne sait pas (pas de WebGL2) ou si le programme ne compile pas. */
export function creerMoteur(): Moteur3d | null {
  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl2", { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const compiler = (src: string): WebGLProgram => {
    const p = gl.createProgram();
    const sources: [number, string][] = [
      [gl.VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}"],
      [gl.FRAGMENT_SHADER, src],
    ];
    for (const [t, s] of sources) {
      const h = gl.createShader(t)!;
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? "shader");
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "programme");
    return p;
  };
  let prog: WebGLProgram;
  try {
    prog = compiler(PIECES.replace("ROI_GLSL", ROI.replace("H map(", "H mapRoi(").replace("vec3 mat(int m", "vec3 matRoi(int m")));
  } catch (e) {
    console.error(e);
    return null;
  }
  const l: Record<string, WebGLUniformLocation | null> = {};
  for (const k of UNIFORMES) l[k] = gl.getUniformLocation(prog, k);
  gl.disable(gl.BLEND);

  function piece(gd: Piece, ppm: number, ss = 2, angle?: number): Image3d {
    const g = { ...DEF, ...gd };
    const b = gd.boite ?? BOITES[g.obj];
    const e = g.ech;
    const crop = [b[0] * e, b[1] * e, b[2] * e, b[3] * e] as const;
    const w = Math.max(8, Math.round((crop[1] - crop[0]) * ppm * ss));
    const h = Math.max(8, Math.round((crop[3] - crop[2]) * ppm * ss));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const c3 = gl!;
    c3.viewport(0, 0, w, h);
    c3.useProgram(prog);
    c3.uniform2f(l.R, w, h);
    c3.uniform4f(l.uCrop, crop[0], crop[1], crop[2], crop[3]);
    c3.uniform1f(l.uTilt, TILT);
    c3.uniform2f(l.J, 0, 0);
    c3.uniform1f(l.uA, angle ?? g.angle);
    c3.uniform1f(l.uEch, e);
    const entiers: [string, number][] = [["uObj", g.obj], ["uOr", g.or], ["uNez", g.nez], ["uDent", g.dent], ["uCoif", g.coif], ["uOut", g.out], ["uYeux", g.yeux], ["uLeg", g.leg], ["uPorte", g.porte]];
    for (const [k, v] of entiers) c3.uniform1i(l[k], v);
    const reels: [string, number][] = [["uVentre", g.ventre], ["uTaille", g.taille], ["uPose", g.pose], ["uFill", g.fill], ["uFis", g.fis], ["uPas", g.pas]];
    for (const [k, v] of reels) c3.uniform1f(l[k], v);
    const couleurs: [string, Rgb][] = [["uPeau", g.peau], ["uTenue", g.tenue], ["uTenue2", g.tenue2], ["uOutM", g.outM]];
    for (const [k, v] of couleurs) c3.uniform3f(l[k], v[0], v[1], v[2]);
    c3.clearColor(0, 0, 0, 0);
    c3.clear(c3.COLOR_BUFFER_BIT);
    c3.drawArrays(c3.TRIANGLES, 0, 3);
    // Copie réduite dans une toile 2D (anticrénelage).
    const c = document.createElement("canvas") as Image3d;
    c.width = Math.round(w / ss);
    c.height = Math.round(h / ss);
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(cv, 0, 0, c.width, c.height);
    c.pied = -crop[2] / (crop[3] - crop[2]);
    c.cx = -crop[0] / (crop[1] - crop[0]);
    return c;
  }
  return { piece, liberer: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}
