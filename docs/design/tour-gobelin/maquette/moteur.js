/* La tour du Roi gobelin · le moteur 3D.
   Tout est dessiné par la carte graphique avec les mêmes volumes mathématiques que les figurines du site
   (docs/design/comptoir/figurines/) : des boules, des bâtons et des boîtes soudés entre eux.
   Deux programmes : les « pièces » (gobelins, Roi, troll, objets) et les « étages » (diorama en coupe).
   Vue orthographique légèrement plongeante : les étages s'empilent sans couture et les gobelins y tombent juste. */
(() => {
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

/* ---------- Les pièces : gobelins, le Roi, le troll, les objets ---------- */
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
` + `ROI_GLSL` + `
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

/* ---------- Les étages : diorama en coupe ---------- */
const ETAGES = LIB + `
uniform int uMet,uPal;uniform float uFill;
const float HP=1.8;
// l'enveloppe : dalle, mur du fond, mur extérieur gauche, cage du monte-charge à droite
float briques(vec3 p,float w,float hh){vec2 b=vec2(w,hh);float r=floor(p.y/b.y);vec2 u=vec2(p.x+mod(r,2.)*b.x*.5,p.y);vec2 f=mod(u,b)-b*.5;return max(abs(f.x)-b.x*.5+.012,abs(f.y)-b.y*.5+.012);}
// pierres irrégulières : distance au joint (négative dans la pierre) ; id = la pierre
float pierres(vec2 u,float s,out vec2 id){u/=s;float r=floor(u.y);u.x+=h1(r+7.)*.6+mod(r,2.)*.5;id=vec2(floor(u.x),r);vec2 f=fract(u)-.5;
 float w=.45+.04*h2(id);return max(abs(f.x)-w,abs(f.y)-.44)*s;}
float pierresD(vec2 u,float s){vec2 id;return pierres(u,s,id);}
// planches : distance au joint (positive dans la fente)
float planches(float x,float w){return (abs(fract(x/w)-.5)-.47)*w;}
H coque(vec3 p){H h=H(1e3,0);
 bool echaf=uMet==9;float fm=float(uMet);
 // dalles : le sol de l'étage et celui de l'étage du dessus, chacune bordée d'une poutre
 for(int k=0;k<2;k++){float y=k==0?-.1:HP-.1;U(h,box(p-vec3(-.22,y,-.25),vec3(1.66,.1,.87),.015),30);
  U(h,box(p-vec3(-.22,y-.015,.645),vec3(1.67,.07,.045),.035)+.003*sin(p.x*11.+fm),32);}
 if(uMet==-1)return h;
 // de la mousse sur la poutre
 for(int i=0;i<4;i++){float f=float(i)*1.7+fm*3.1;float x=-1.5+2.6*h1(f);U(h,ell(p-vec3(x,-.02,.69),vec3(.1+.08*h1(f+1.),.03,.035))+.006*sin(p.x*60.),63);}
 if(!echaf){
  // mur du fond : une matière par métier
  float mf=box(p-vec3(-.17,HP*.5,-1.1),vec3(1.48,HP*.5,.12),0.),rel=0.;
  if(uMet==0)rel=-.012*step(0.,planches(p.x+.05,.22));
  else if(uMet==1)rel=.012*smoothstep(0.,-.01,briques(p,.3,.14));
  else if(uMet==2||uMet==5||uMet==10)rel=.016*smoothstep(0.,-.012,pierresD(p.xy,uMet==2?.34:.27));
  else if(uMet==3&&p.y<.6){vec2 t=abs(fract(p.xy/.15)-.5);rel=.008*smoothstep(0.,-.03,max(t.x,t.y)-.46);}
  else if(uMet==4)rel=.035*(.5+.5*sin(p.x*15.+.8*sin(p.x*4.)));
  U(h,mf-rel,34);
  // soubassement et frises qui viennent avec les paliers
  if(uPal>=1||uMet==3)U(h,box(p-vec3(-.17,.6,-.97),vec3(1.48,.03,.025),.01),uPal==2?36:32);
  if(uPal==2)U(h,box(p-vec3(-.17,.05,-.96),vec3(1.48,.05,.02),.01),36);
 }
 // mur gauche en pierre, coupé : on voit l'épaisseur
 float ml=box(p-vec3(-1.75,HP*.5,-.25),vec3(.14,HP*.5,.88),0.);if(echaf)ml=max(ml,p.y-.45-.2*sin(p.z*5.));
 U(h,ml-.016*smoothstep(0.,-.014,pierresD(vec2(p.x+p.z,p.y),.25)),37);
 // mur droit, plus fin, ouvert sur le monte-charge
 float mr=box(p-vec3(1.33,HP*.5,-.25),vec3(.08,HP*.5,.88),0.);if(echaf)mr=max(mr,p.y-.35-.2*sin(p.z*4.));
 mr=max(mr,-box(p-vec3(1.33,.55,-.55),vec3(.2,.55,.24),.05));U(h,mr-.012*smoothstep(0.,-.012,pierresD(vec2(p.x+p.z,p.y),.21)),37);
 // charpente : deux poteaux un peu tordus devant les murs, et des contrefiches
 if(!echaf){float pen=.06*sin(fm*2.3+1.);
  vec3 q=p-vec3(-1.55,HP*.5,.58);q.x-=pen*q.y;U(h,box(q,vec3(.055,HP*.5,.05),.02)+.003*sin(p.y*30.),32);
  q=p-vec3(1.2,HP*.5,.58);q.x+=pen*q.y*.7;U(h,box(q,vec3(.05,HP*.5,.05),.02)+.003*sin(p.y*27.),32);
  U(h,cap(p,vec3(-1.53,1.05,.58),vec3(-1.05,1.55,.6),.03),32);U(h,cap(p,vec3(1.18,1.05,.58),vec3(.75,1.55,.6),.03),32);
  for(int i=0;i<2;i++){float x=i==0?-1.53:1.18;U(h,length(p-vec3(x,1.05,.63))-.018,43);}}
 // le monte-charge, dehors : montants, croix de bois, palier
 for(int i=0;i<2;i++){float x=i==0?1.45:1.86;U(h,box(p-vec3(x,HP*.5,-.55),vec3(.03,HP*.5,.035),.01),64);}
 U(h,cap(p,vec3(1.46,.05,-.6),vec3(1.85,HP-.1,-.6),.014),64);U(h,cap(p,vec3(1.85,.05,-.6),vec3(1.46,HP-.1,-.6),.014),64);
 U(h,box(p-vec3(1.65,-.03,-.55),vec3(.24,.03,.05),.01),64);U(h,box(p-vec3(1.47,-.03,-.55),vec3(.08,.025,.22),.01),32);
 U(h,cap(p,vec3(1.65,-1.,-.55),vec3(1.65,HP+1.,-.55),.012),40);
 return h;}
// les décors des métiers
H decor(vec3 p){H h=H(1e3,0);int m=uMet;float pal=float(uPal);
 // lanterne commune
 if(m>=0&&m<=5){vec3 l=p-vec3(-.3,1.32,-.55);U(h,cap(p,vec3(-.3,1.6,-.55),vec3(-.3,1.42,-.55),.008),40);U(h,max(box(l,vec3(.06,.08,.06),.01),-box(l,vec3(.045,.06,.07),.0)),39);U(h,ell(l,vec3(.04,.055,.04)),m==4?52:50);}
 if(m==0){ // la décharge
  vec3 c=p-vec3(-.9,0,-.7);float tas=ell(c,vec3(.75,.55,.45));tas+=.04*sin(p.x*13.)*sin(p.z*11.)*sin(p.y*9.);U(h,tas,41);
  for(int i=0;i<7;i++){float f=float(i);vec3 b=c-vec3(-.5+f*.17,.3+.12*sin(f*2.3),.2+.1*cos(f*1.7));b.xy=rot(f)*b.xy;U(h,box(b,vec3(.06,.04,.05),.01),i%3==0?42:i%3==1?39:44);}
  U(h,anneau((c-vec3(.35,.38,.1)).xzy*vec3(1,1,1),.12,.025),43);
  U(h,max(cyl(p-vec3(.75,.32,-.75),.2,.32),-cyl(p-vec3(.75,.4,-.75),.17,.32)),39);U(h,cyl(p-vec3(.75,.35,-.75),.17,.25)+.02*sin(p.x*40.),41);
  for(int i=0;i<5;i++){float f=float(i);U(h,cyl(p-vec3(-.3+f*.3,.012,.2-.1*f),.04,.01),8);}
  if(pal>0.)U(h,box(p-vec3(.2,.2,-.85),vec3(.22,.2,.12),.02),pal>1.?36:42);
 }
 if(m==1){ // la fonderie
  vec3 f=p-vec3(-.55,0,-.75);float fo=box(f-vec3(0,.5,0),vec3(.5,.5,.3),.06);fo=smax(fo,-box(f-vec3(0,.36,.25),vec3(.22,.2,.2),.08),.03);U(h,fo,37);U(h,box(f-vec3(0,.36,.1),vec3(.2,.18,.1),.05),51);
  U(h,cyl(f-vec3(.25,1.2,-.05),.1,.5),39);
  vec3 cr=p-vec3(.45,.3,-.6);U(h,cyl(cr+vec3(0,.15,0),.03,.15),39);float cu=max(ell(cr-vec3(0,.12,0),vec3(.2,.17,.2)),-ell(cr-vec3(0,.2,0),vec3(.16,.15,.16)));U(h,cu,39);U(h,cyl(cr-vec3(0,.2,0),.155,.01),51);
  for(int i=0;i<6;i++){float f2=float(i);vec3 b=p-vec3(.85+.0*f2,.05+.09*floor(f2/3.),-.75+.2*mod(f2,3.)-.0);U(h,box(b,vec3(.07,.035,.09),.012),pal>1.?36:8);}
 }
 if(m==2){ // la forge
  vec3 a=p-vec3(.1,0,-.55);U(h,box(a-vec3(0,.15,0),vec3(.12,.15,.1),.02),39);U(h,smin(box(a-vec3(0,.36,0),vec3(.25,.07,.12),.03),rc(a,vec3(.2,.36,0),vec3(.42,.38,0),.07,.01),.05),43);
  vec3 f=p-vec3(-.8,0,-.75);U(h,box(f-vec3(0,.25,0),vec3(.4,.25,.25),.04),37);float br=box(f-vec3(0,.52,0),vec3(.33,.03,.18),.02)+.03*sin(p.x*30.)*sin(p.z*30.);U(h,br,51);
  vec3 hq=f-vec3(0,.62,-.02);float lw=mix(.4,.13,clamp(hq.y/.45,0.,1.));U(h,max(box(hq-vec3(0,.22,0),vec3(.42,.22,.24),.0),abs(hq.x)-lw)*.8,37);U(h,box(f-vec3(0,1.25,-.05),vec3(.13,.25,.13),.01),37);
  for(int i=0;i<4;i++){float x=.6+float(i)*.15;U(h,box(p-vec3(x,.55,-.92),vec3(.02,.4,.008),.004),pal>1.?36:43);U(h,box(p-vec3(x,.18,-.92),vec3(.06,.015,.02),.004),39);}
  U(h,box(p-vec3(.82,.95,-.95),vec3(.32,.03,.04),.01),32);
 }
 if(m==3){ // la brasserie
  for(int i=0;i<3;i++){vec3 b=p-vec3(-1.1+float(i)*.42,.24,-.72);if(i==2)b=p-vec3(-.89,.66,-.72);float t=cylz(b,.22-.03*abs(b.z)*0.,.26);U(h,t+.02*smoothstep(.1,.2,abs(b.z))*0.,45);for(int k=-1;k<2;k+=2)U(h,cylz(b-vec3(0,0,float(k)*.16),.225,.015),43);}
  vec3 v=p-vec3(.55,0,-.7);U(h,cyl(v-vec3(0,.45,0),.32,.4),46);U(h,ell(v-vec3(0,.85,0),vec3(.32,.14,.32)),46);U(h,cyl(v-vec3(0,1.1,0),.04,.25),46);
  U(h,cyl(v-vec3(0,.88,0),.33,.015),36);
  for(int i=0;i<3;i++){vec3 c=p-vec3(-.3+float(i)*.13,.97,-.95);U(h,cyl(c,.04,.05),47);}U(h,box(p-vec3(-.17,.9,-.95),vec3(.25,.02,.05),.005),32);
 }
 if(m==4){ // le marché noir
  for(int i=0;i<4;i++){float f=float(i);vec3 c=p-vec3(-1.15+.42*mod(f,2.),.2+.4*floor(f/2.),-.75);if(i==3)c.x-=.2;U(h,box(c,vec3(.19,.19,.19),.015),i==2?42:45);}
  vec3 s=p-vec3(.55,0,-.85);U(h,box(s-vec3(0,.6,0),vec3(.45,.02,.12),.005),32);U(h,box(s-vec3(0,1.,0),vec3(.45,.02,.12),.005),32);
  for(int i=0;i<5;i++){float f=float(i);U(h,cyl(s-vec3(-.36+f*.18,.7,0),.05,.08),48+i%3);U(h,cyl(s-vec3(-.36+f*.18+.08,1.09,0),.045,.07),48+(i+1)%3);}
  U(h,ell(p-vec3(-.25,.2,-.65),vec3(.25,.2,.2))+.01*sin(p.y*30.)*sin(p.x*20.),23);for(int i=0;i<4;i++)U(h,cyl(p-vec3(-.25+.07*float(i-2),.4+.02*float(i%2),-.6),.045,.012),8);
  vec3 r=p-vec3(-.2,1.45,-1.);U(h,box(r,vec3(.7,.2,.01)+vec3(0,0,.01*sin(p.x*12.)),.005),53);
 }
 if(m==5){ // l'alchimie
  vec3 c=p-vec3(-.45,0,-.62);float ch=max(ell(c-vec3(0,.3,0),vec3(.38,.32,.38)),c.y-.52);ch=max(ch,-ell(c-vec3(0,.3,0),vec3(.33,.28,.33)));U(h,ch,43);U(h,cyl(c-vec3(0,.46,0),.33,.012)+.01*sin(length(c.xz)*40.),54);
  for(int i=0;i<4;i++){float f=float(i);U(h,length(c-vec3(.15*cos(f*2.),.5+.05*f,.15*sin(f*2.)))-.035-.01*f,54);}
  vec3 s=p-vec3(.6,0,-.9);U(h,box(s-vec3(0,.7,0),vec3(.4,.02,.1),.005),32);
  for(int i=0;i<4;i++){float f=float(i);vec3 b=s-vec3(-.3+f*.2,.82,0);U(h,smin(length(b)-.07,cap(b,vec3(0),vec3(0,.13,0),.022),.03),55+i%3);}
  U(h,box(p-vec3(.55,.25,-.6),vec3(.2,.25,.15),.02),32);vec3 l=p-vec3(.55,.55,-.6);l.yz=rot(.4)*l.yz;U(h,box(l,vec3(.18,.02,.13),.01),44);
 }
 if(m==9){ // échafaudage
  for(int i=0;i<3;i++){float x=-1.3+float(i)*1.2;U(h,cyl(p-vec3(x,.8,-.9),.04,.9),32);U(h,cyl(p-vec3(x,.8,.4),.04,.9),32);}
  U(h,box(p-vec3(-.1,1.,-.9),vec3(1.3,.03,.03),.01),32);vec3 d=p-vec3(-.1,.8,-.9);d.xy=rot(.5)*d.xy;U(h,box(d,vec3(1.,.025,.025),.01),32);
  vec3 e=p-vec3(.7,.8,.0);e.xy=rot(-.25)*e.xy;U(h,box(vec3(abs(e.x)-.15,e.y,e.z),vec3(.02,.85,.02),.005),39);for(int i=0;i<6;i++)U(h,box(e-vec3(0,-.7+float(i)*.28,0),vec3(.15,.015,.015),.004),39);
  U(h,box(p-vec3(-.7,.12,-.1),vec3(.4,.12,.15),.02),45);
 }
 if(m==10){ // le trésor du roi : coffre, tas d'or, treuil au-dessus du puits
  vec3 c=p-vec3(-.6,0,-.65);U(h,box(c-vec3(0,.2,0),vec3(.38,.2,.24),.03),45);vec3 cv=c-vec3(0,.42,-.24);cv.yz=rot(-1.)*cv.yz;U(h,box(cv-vec3(0,0,.24),vec3(.38,.03,.24),.03),45);
  U(h,box(c-vec3(0,.2,.245),vec3(.07,.08,.01),.01),36);U(h,box(vec3(abs(c.x)-.3,c.y-.2,c.z),vec3(.03,.205,.245),.01),36);
  float g=ell(c-vec3(0,.38,0),vec3(.36,.12+.15*uFill,.22));g+=.01*h2(floor(c.xz*20.));U(h,g,8);
  float tas=ell(p-vec3(.2,0,-.55),vec3(.3+.5*uFill,.12+.4*uFill,.3+.2*uFill));tas+=.01*h2(floor(p.xz*22.));U(h,tas,8);
  U(h,ell(p-vec3(-1.05,0,-.4),vec3(.2+.2*uFill,.08+.15*uFill,.2)),8);
  vec3 w=p-vec3(1.65,1.35,-.55);U(h,max(abs(length(w.xy)-.24)-.025,abs(w.z)-.03),45);for(int i=0;i<4;i++){vec3 r=w;r.xy=rot(float(i)*.785)*r.xy;U(h,box(r,vec3(.24,.012,.012),.004),45);}
  U(h,cylz(w,.04,.15),43);U(h,box(p-vec3(1.65,.7,-.55),vec3(.03,.65,.03),.005),32);
  // le toit
  // le toit : un cône pentu en bardeaux, dont la pointe penche, posé sur une couronne de bois
  vec3 t=p-vec3(-.22,HP,-.25);float hy=clamp(t.y/1.8,0.,1.);t.x-=.32*hy*hy;float rt=1.92*(1.-hy)+.03;
  float to=max(length(t.xz*vec2(1.,1.8))-rt,max(-t.y,t.y-1.8));U(h,to*.5+.006*sin(t.y*42.),59);
  U(h,max(abs(length(t.xz*vec2(1.,1.8))-1.9)-.07,abs(t.y-.03)-.06),32);
  vec3 tip=vec3(-.22+.32,HP+1.78,-.25);U(h,cap(p,tip,tip+vec3(.02,.42,0),.02),39);vec3 dr=p-tip-vec3(.3,.33,0);U(h,box(dr+vec3(0,.04*sin(dr.x*8.),0),vec3(.27,.1,.008),.004),60);
 }
 if(m==-1){ // le pied de la tour : rochers, porte, torches, sol
  vec3 b=p-vec3(-.22,.55,-.25);U(h,box(b,vec3(1.67,.55,.88),.0)-.016*smoothstep(0.,-.014,pierresD(vec2(p.x+p.z,p.y),.3)),37);
  for(int i=0;i<2;i++){float x=i==0?1.45:1.86;U(h,box(p-vec3(x,.6,-.55),vec3(.03,.6,.035),.01),64);}
  vec3 po=p-vec3(-.2,0,.6);float pt=max(box(po-vec3(0,.3,0),vec3(.25,.3,.05),.0),-po.y);pt=min(pt,max(length(po.xy-vec2(0,.6))-.25,abs(po.z)-.05));U(h,pt,45);
  for(int i=0;i<2;i++){float x=i==0?-.62:.22;U(h,cap(p,vec3(x,.55,.62),vec3(x,.75,.68),.025),45);U(h,ell(p-vec3(x,.82,.69),vec3(.045,.08,.045)),51);}
  for(int i=0;i<6;i++){float f=float(i);U(h,ell(p-vec3(-2.2+f*.85,.05,.9+.25*sin(f*3.)),vec3(.22,.14,.18)),37);}
  for(int i=0;i<9;i++){float f=float(i);U(h,rc(p,vec3(-2.4+f*.6,0,1.1+.2*sin(f*5.)),vec3(-2.38+f*.6+.05*sin(f),.18,1.12+.2*sin(f*5.)),.03,.005),62);}
 }
 return h;}
H scene(vec3 p){H h=coque(p);H d=decor(p);if(d.d<h.d)h=d;return h;}
vec3 sol(vec3 p,out float g){g=.3;int m=uMet;
 if(m==0){float n=h2(floor(p.xz*14.));float t=h2(floor(p.xz*5.)+3.);return mix(vec3(.3,.25,.15),vec3(.4,.32,.19),n)*(.85+.2*t);}
 if(m==1||m==10){vec2 t=floor(p.xz*2.6);vec2 f=abs(fract(p.xz*2.6)-.5);float j=smoothstep(.47,.5,max(f.x,f.y));
  vec3 c=m==10?(mod(t.x+t.y,2.)<1.?vec3(.82,.78,.68):vec3(.32,.3,.3)):vec3(.48,.44,.38)*(.85+.25*h2(t));g=m==10?.7:.3;return mix(c,vec3(.15,.13,.11),j);}
 if(m==2){vec2 id;float d=pierres(p.xz*vec2(1,1.4),.3,id);return mix(vec3(.12,.11,.11),vec3(.3,.29,.31)*(.8+.35*h2(id)),smoothstep(0.,-.01,d));}
 if(m==5){vec2 t=floor(p.xz*3.);g=.6;return mod(t.x+t.y,2.)<1.?vec3(.72,.7,.62):vec3(.14,.18,.36);}
 // planches (brasserie, marché noir, échafaudage), tapis au marché noir
 float u=p.z*4.6;float r=floor(u);float n=h1(r+floor(p.x*1.3+h1(r)*3.));vec3 c=mix(vec3(.4,.25,.12),vec3(.56,.37,.18),n)*(1.-.5*smoothstep(.44,.5,abs(fract(u)-.5)));
 if(m==4&&abs(p.x+.2)<1.05&&p.z>-.75&&p.z<.38){float b=min(1.05-abs(p.x+.2),min(p.z+.75,.38-p.z));c=b<.06?vec3(.8,.55,.15):mix(vec3(.45,.07,.1),vec3(.3,.04,.08),step(.5,fract((p.x+p.z)*5.)))*1.;g=.15;}
 return c;}
vec3 fond(vec3 p,out float g){g=.2;int m=uMet;float y=p.y;
 if(m==0){float k=floor((p.x+.05)/.22);float n=h1(k);vec3 c=mix(vec3(.3,.26,.14),vec3(.4,.34,.18),n)*(.85+.15*sin(p.y*40.+n*9.));
  float rap=step(.75,h2(floor(vec2(p.x*2.,p.y*3.))));c=mix(c,vec3(.48,.4,.24),rap*.6);c=mix(c,vec3(.2,.3,.12),.4*smoothstep(.35,0.,y)*h2(floor(p.xy*9.)));return c;}
 if(m==1){float r=briques(p,.3,.14);float n=h2(floor(vec2(p.x/.3+mod(floor(p.y/.14),2.)*.5,p.y/.14)));vec3 c=mix(vec3(.16,.1,.08),vec3(.58,.24,.15)*(.8+.35*n),smoothstep(0.,-.008,r));return c*mix(1.,.45,smoothstep(.3,1.2,y));}
 if(m==2||m==5||m==10){vec2 id;float d=pierres(p.xy,m==2?.34:.27,id);float n=h2(id);vec3 b=m==2?vec3(.3,.29,.31):m==5?vec3(.16,.2,.42):vec3(.62,.58,.52);
  vec3 c=mix(b*.35,b*(.8+.4*n),smoothstep(0.,-.01,d));if(m==5){vec2 q=fract(p.xy*1.6)-.5;float run=abs(length(q)-.18)-.012;run=min(run,max(abs(q.x)-.012,abs(q.y)-.14));if(h2(floor(p.xy*1.6))>.55&&run<0.){g=2.;return vec3(.3,1.6,1.4);}}return c;}
 if(m==3){if(y<.6){vec2 t=abs(fract(p.xy/.15)-.5);float j=smoothstep(.44,.47,max(t.x,t.y));g=.8;return mix(vec3(.18,.45,.3)*(.85+.25*h2(floor(p.xy/.15))),vec3(.75,.72,.62),j);}return vec3(.78,.7,.55)*(.9+.1*h2(floor(p.xy*8.)));}
 if(m==4){float f=.5+.5*sin(p.x*15.+.8*sin(p.x*4.));return mix(vec3(.2,.06,.22),vec3(.42,.14,.42),f)*(step(.5,fract(p.x*1.2))*.15+.85);}
 return vec3(.4,.25,.12);}
vec3 matE(int m,vec3 p,out float g){g=.4;float pal=float(uPal);
 if(m==30){if(p.y>-.012&&p.z<.6)return sol(p,g);vec2 id;float d=pierres(vec2(p.x+p.z,p.y),.2,id);g=.15;return mix(vec3(.22,.2,.18),vec3(.55,.52,.46)*(.8+.3*h2(id)),smoothstep(0.,-.008,d));}
 if(m==34)return fond(p,g);
 if(m==32){g=.25;float n=h1(floor(p.y*2.)+floor(p.x*.7));return vec3(.44,.27,.13)*(.8+.15*sin(p.x*38.+4.*sin(p.y*9.+p.z*7.))+.15*n);}
 if(m==33){g=.5;vec2 t=floor(p.xz*3.);return (mod(t.x+t.y,2.)<1.?vec3(.75,.7,.6):vec3(.3,.28,.26))*(p.y<-.01?.7:1.);}
 if(m==36){g=1.;return vec3(.9,.6,.12);}
 if(m==37){g=.15;vec2 id;float d=pierres(vec2(p.x+p.z,p.y),.25,id);float n=h2(id);vec3 c=mix(vec3(.2,.19,.18),mix(vec3(.5,.47,.42),vec3(.6,.56,.48),n)*(.85+.2*h2(id+5.)),smoothstep(0.,-.01,d));
  c=mix(c,vec3(.25,.4,.13),.55*smoothstep(.35,0.,p.y)*step(.6,h2(floor(vec2(p.x+p.z,p.y)*8.))));return c;}
 if(m==38)return vec3(.16,.15,.15);if(m==39){g=.9;return vec3(.3,.3,.32);}if(m==40){g=.2;return vec3(.5,.42,.28);}
 if(m==41){g=.2;float n=h2(floor(p.xz*9.)+floor(p.y*9.));return mix(vec3(.3,.26,.16),vec3(.45,.35,.2),n);}
 if(m==42){g=.3;return vec3(.6,.15,.1);}if(m==43){g=1.;return vec3(.24,.24,.26);}if(m==44){g=.3;return vec3(.75,.7,.55);}
 if(m==45){g=.3;return vec3(.45,.27,.12)*(.85+.25*step(.5,fract(p.y*6.)));}
 if(m==46){g=1.;return vec3(.85,.45,.25);}if(m==47){g=.4;return vec3(.45,.6,.15);}
 if(m==48){g=.6;return vec3(.2,.45,.25);}if(m==49){g=.6;return vec3(.55,.2,.45);}if(m==50){g=2.;return vec3(3.,2.,.8);}
 if(m==51){g=2.;float n=.7+.5*h2(floor(p.xz*30.));return vec3(3.2,1.2,.2)*n;}if(m==52){g=2.;return vec3(3.,.6,.4);}if(m==53){g=.2;return vec3(.35,.05,.08);}
 if(m==54){g=2.;return vec3(.4,2.4,.6);}if(m==55){g=2.;return vec3(2.,.4,1.6);}if(m==56){g=2.;return vec3(.4,1.2,2.4);}if(m==57){g=2.;return vec3(2.4,1.8,.3);}
 if(m==59){g=.3;float a=atan(p.x+.22,p.z+.25);float rg=floor(p.y*7.);float r=step(.5,fract(a*5.+.5*rg));float bord=smoothstep(.0,.25,fract(p.y*7.));float n=h2(vec2(floor(a*10.+.5*rg),rg));return mix(vec3(.36,.13,.08),vec3(.5,.2,.11),r)*(.5+.45*bord)*(.8+.35*n);}
 if(m==60){g=.2;return vec3(.25,.55,.15);}
 if(m==61){g=.15;return vec3(.32,.42,.16)*(.85+.25*h2(floor(p.xz*5.)));}if(m==62){g=.2;return vec3(.35,.55,.15);}
 if(m==63){g=.1;return vec3(.22,.42,.12)*(.8+.4*h2(floor(p.xz*30.)));}
 if(m==64){g=.25;return vec3(.55,.37,.18)*(.85+.15*sin(p.y*30.+p.x*20.));}
 g=1.;return vec3(.85,.55,.08);}
// lumière de la pièce : chaude près des feux, verte à l'alchimie, rouge au marché noir
vec3 lumPos(){if(uMet==1)return vec3(-.55,.4,-.3);if(uMet==2)return vec3(-.8,.7,-.4);if(uMet==5)return vec3(-.45,.75,-.4);if(uMet==-1)return vec3(-.2,.8,.9);return vec3(-.3,1.1,-.3);}
vec3 lumCoul(){if(uMet==1)return vec3(2.6,1.05,.3);if(uMet==2)return vec3(2.6,.8,.25);if(uMet==5)return vec3(.5,2.3,1.);if(uMet==4)return vec3(2.,.55,.6);if(uMet==3)return vec3(1.9,1.5,.6);if(uMet==0)return vec3(1.4,1.2,.6);if(uMet==10)return vec3(2.2,1.6,.5);return vec3(0);}
vec3 ambE(){if(uMet==0)return vec3(.32,.34,.24);if(uMet==1)return vec3(.38,.26,.2);if(uMet==2)return vec3(.3,.26,.26);if(uMet==3)return vec3(.32,.36,.28);if(uMet==4)return vec3(.3,.2,.32);if(uMet==5)return vec3(.2,.28,.38);return vec3(.4,.38,.34);}
float ombreE(vec3 ro,vec3 rd){float r=1.,t=.02;for(int i=0;i<24;i++){float d=scene(ro+rd*t).d;r=min(r,8.*d/t);t+=clamp(d,.02,.25);if(r<.02||t>3.)break;}return clamp(r,0.,1.);}
vec3 norE(vec3 p){vec2 e=vec2(.002,-.002);return normalize(e.xyy*scene(p+e.xyy).d+e.yyx*scene(p+e.yyx).d+e.yxy*scene(p+e.yxy).d+e.xxx*scene(p+e.xxx).d);}
float occE(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.02+.09*float(i);o+=(h-scene(p+n*h).d)*s;s*=.7;}return clamp(1.-1.6*o,0.,1.);}
void main(){vec3 ro,rd;camera(ro,rd);float t=6.;bool hit=false;H hh;
 for(int i=0;i<200;i++){hh=scene(ro+rd*t);if(hh.d<.001){hit=true;break;}t+=hh.d*.85;if(t>24.)break;}
 if(!hit){o=vec4(0);return;}
 vec3 p=ro+rd*t,n=norE(p);float g;vec3 al=matE(hh.m,p,g);
 if(g>=2.){o=vec4(ton(al),1);return;}
 vec3 L=normalize(vec3(-.5,.75,.6));float a=occE(p,n),s=ombreE(p+n*.004,L);
 // dedans : la pièce est plus sombre, éclairée par sa propre lumière ; dehors : plein soleil
 float piece=uMet>=0&&uMet!=9?smoothstep(.62,.15,p.z)*step(-1.62,p.x)*step(p.x,1.26)*step(-.03,p.y)*step(p.y,HP-.15):0.;
 float vign=1.-piece*(.4*smoothstep(.35,1.15,p.y)+.3*smoothstep(1.05,1.5,abs(p.x+.18)));
 vec3 lp=lumPos()-p;float ld=length(lp);vec3 lc=lumCoul();vec3 pl=lc*(max(dot(n,lp/ld),0.)*.9+.25)/(1.+ld*ld*1.1);
 vec3 dif=vec3(1.,.93,.8)*1.35*max(dot(n,L),0.)*s*(1.-.7*piece)+vec3(.7,.82,1.)*.35*max(dot(n,normalize(vec3(.8,.35,.5))),0.)*a*(1.-.5*piece);
 vec3 amb=mix(mix(vec3(.32,.3,.3),vec3(.66,.68,.74),clamp(n.y*.5+.5,0.,1.)),ambE()*(.8+.4*clamp(n.z,0.,1.)),piece)*a;
 vec3 r=reflect(rd,n);float fr=.04+.96*pow(clamp(1.+dot(rd,n),0.,1.),5.);
 vec3 en=mix(vec3(.35,.33,.32),vec3(.95,.9,.85),smoothstep(-.2,.7,r.y))*(1.-.5*piece)+lc*.5/(1.+ld*ld);
 vec3 c;if(g>.8)c=al*(en*.8+pl*.8)*mix(.35,1.,a)*mix(.6,1.,s);else{fr*=mix(.3,1.,g);c=al*(dif+amb+pl*a)*(1.-fr)+fr*en*a*.6;}
 o=vec4(ton(c*vign),1);}
`;

let gl = null, cv = null, progP = null, progE = null, locP = {}, locE = {};
function compiler(src) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, src]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  return p;
}
function locs(p, noms) {const l = {}; for (const k of noms.split(' ')) l[k] = gl.getUniformLocation(p, k); return l;}

const TILT = .27, CT = Math.cos(TILT), ST = Math.sin(TILT);
/* Coordonnées « écran » d'un point du monde (vue orthographique) */
const versEcran = (x, y, z) => ({x, y: y * CT - z * ST});

function init(roiGlsl) {
  cv = document.createElement('canvas');
  gl = cv.getContext('webgl2', {premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true});
  if (!gl) return false;
  const roi = roiGlsl.replace('H map(', 'H mapRoi(').replace('vec3 mat(int m', 'vec3 matRoi(int m');
  progP = compiler(PIECES.replace('ROI_GLSL', roi));
  progE = compiler(ETAGES);
  locP = locs(progP, 'R uCrop uTilt uA uEch J uObj uOr uNez uDent uCoif uOut uYeux uLeg uVentre uTaille uPose uFill uFis uPas uPorte uPeau uTenue uTenue2 uOutM');
  locE = locs(progE, 'R uCrop uTilt uA uEch J uMet uPal uFill');
  gl.disable(gl.BLEND);
  return true;
}
function rendre(prog, w, h, crop, poser) {
  if (cv.width !== w || cv.height !== h) {cv.width = w; cv.height = h;}
  gl.viewport(0, 0, w, h); gl.useProgram(prog);
  const l = prog === progP ? locP : locE;
  gl.uniform2f(l.R, w, h); gl.uniform4f(l.uCrop, ...crop); gl.uniform1f(l.uTilt, TILT); gl.uniform2f(l.J, 0, 0);
  poser(l); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
/* Copie du rendu dans une toile 2D, réduite (anticrénelage) */
function copier(w, h, ss) {
  const c = document.createElement('canvas'); c.width = Math.round(w / ss); c.height = Math.round(h / ss);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, c.width, c.height); return c;
}

/* Un gobelin, le Roi, le troll ou un objet. g : description. ppm : pixels par unité du monde. */
const DEF = {pas: 0, porte: 0, obj: 0, or: 0, nez: 0, dent: 0, coif: 0, out: 0, yeux: 0, leg: 0, ventre: 0, taille: 1, pose: .5, fill: 0, fis: 0,
  peau: [.15, .36, .085], tenue: [.4, .25, .1], tenue2: [.25, .2, .12], outM: [.45, .45, .47], ech: .42, angle: -.55};
const BOITES = {0: [-.95, .95, -.32, 2.3], 1: [-.85, .9, -.3, 2.1], 2: [-1.05, 1.05, -.35, 2.05], 3: [-.42, .42, -.18, 1.38], 4: [-.45, .45, -.15, .85], 5: [-.3, .3, -.1, .45], 6: [-.35, .35, -.15, .45], 7: [-1.12, 1.12, -.12, 1.42], 8: [-1.3, 1.3, -.1, 1.05]};
function piece(gd, ppm, ss = 2, angle) {
  const g = Object.assign({}, DEF, gd), b = g.boite || BOITES[g.obj], e = g.ech;
  const crop = [b[0] * e, b[1] * e, b[2] * e, b[3] * e];
  const w = Math.max(8, Math.round((crop[1] - crop[0]) * ppm * ss)), h = Math.max(8, Math.round((crop[3] - crop[2]) * ppm * ss));
  rendre(progP, w, h, crop, l => {
    gl.uniform1f(l.uA, angle ?? g.angle); gl.uniform1f(l.uEch, e);
    gl.uniform1i(l.uObj, g.obj); gl.uniform1i(l.uOr, g.or); gl.uniform1i(l.uNez, g.nez); gl.uniform1i(l.uDent, g.dent); gl.uniform1i(l.uCoif, g.coif);
    gl.uniform1i(l.uOut, g.out); gl.uniform1i(l.uYeux, g.yeux); gl.uniform1i(l.uLeg, g.leg);
    gl.uniform1f(l.uVentre, g.ventre); gl.uniform1f(l.uTaille, g.taille); gl.uniform1f(l.uPose, g.pose); gl.uniform1f(l.uFill, g.fill); gl.uniform1f(l.uFis, g.fis); gl.uniform1f(l.uPas, g.pas); gl.uniform1i(l.uPorte, g.porte);
    gl.uniform3f(l.uPeau, ...g.peau); gl.uniform3f(l.uTenue, ...g.tenue); gl.uniform3f(l.uTenue2, ...g.tenue2); gl.uniform3f(l.uOutM, ...g.outM);
  });
  const c = copier(w, h, ss); c.pied = -crop[2] / (crop[3] - crop[2]); c.cx = -crop[0] / (crop[1] - crop[0]); return c;
}
/* Un étage. met : -1 pied, 0..5 métiers, 9 échafaudage, 10 trésor. Renvoie une toile qui couvre exactement une période. */
const XG = -2, XD = 2.2, HP = 1.8;
const Y0 = -.2 * CT - .63 * ST;
function etage(met, pal, ppm, ss = 1.5, fill = 0) {
  let y0 = Y0, y1 = Y0 + HP * CT;
  if (met === 10) y1 += 2.55;
  if (met === -1) {y0 = -.15 - 1.4 * ST; y1 = 1.15 * CT + .3;}
  const crop = [XG, XD, y0, y1];
  const w = Math.round((XD - XG) * ppm * ss), h = Math.round((y1 - y0) * ppm * ss);
  rendre(progE, w, h, crop, l => {gl.uniform1i(l.uMet, met); gl.uniform1i(l.uPal, pal); gl.uniform1f(l.uFill, fill);});
  const c = copier(w, h, ss); c.y0 = y0; c.y1 = y1; return c;
}
window.Moteur = {init, piece, etage, versEcran, XG, XD, HP, Y0, TILT, CT, ST};
})();
