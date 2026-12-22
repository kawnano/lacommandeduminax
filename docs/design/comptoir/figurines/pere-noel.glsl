// Père Noël, à gagner seulement pendant les fêtes (La lucarne). Le Père Noël du décor (decor-noel/pere-noel.glsl), son bonnet cousu dedans. Pas un membre.
// 1. Les réglages simples : souvent, ils suffisent pour une première version.
const float TAILLE=1.;        // .75 très petit, 1. normal, 1.1 grand
const float CARRURE=1.18;       // .85 mince, 1. normal, 1.35 costaud
const int CHEVEUX=1;          // 0 aucun, 1 courts, 2 bouclés, 3 longs
const int BARBE=2;            // 0 aucune, 1 courte, 2 longue
const int LUNETTES=0;         // 0 non, 1 oui
const vec3 PEAU=vec3(.78,.52,.42),POILS=vec3(.93,.92,.9),HAUT=vec3(.62,.04,.035),BAS=vec3(.55,.035,.03),CHAUSSURES=vec3(.035,.03,.03);

void bonnetNoel(inout H h,vec3 p,vec3 c,float r,float ax,float az,float cote){
 vec3 b=p-c;b.xy=rot(az)*b.xy;b.yz=rot(ax)*b.yz;b.x*=cote;
 float fo=length(vec2(length(b.xz)-r,b.y*.85))-r*.2;fo+=r*.016*sin(atan(b.x,b.z)*26.)*sin(b.y*60./r+1.);
 float co=rc(b,vec3(0,.05,0)*r,vec3(.08,.85,-.04)*r,.96*r,.6*r);
 co=smin(co,rc(b,vec3(.08,.85,-.04)*r,vec3(.62,1.22,-.08)*r,.6*r,.27*r),.18*r);
 co=smin(co,rc(b,vec3(.62,1.22,-.08)*r,vec3(1.05,.86,-.1)*r,.27*r,.12*r),.1*r);
 co=smax(co,-b.y-.03*r,.05*r);
 vec3 o=b-vec3(1.1,.72,-.1)*r;float po=length(o)-.21*r;po+=r*.014*sin(o.x*95./r)*sin(o.y*95./r)*sin(o.z*95./r);
 U(h,co,18);U(h,fo*.8,19);U(h,po*.8,19);}
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float c=CARRURE;
 // bottes à revers de fourrure et boucle, pantalon
 vec3 f=q-vec3(.16*c+.02,0,.08);float pi=(length(f.xz/vec2(.172,.283))-1.)*.172;U(h,smax(pi,abs(p.y-.03)-.028,.016),6);float bt=smin(smax(ell(f-vec3(0,.12,0),vec3(.16,.14,.265)),.05-p.y,.01),cap(q,vec3(.16*c,.16,0),vec3(.155*c,.3,0),.13),.06);U(h,bt,5);
 U(h,pose(bt,abs(p.y-.2-.1*(q.z-.1))-.02,.014),7);U(h,box(q-vec3(.16*c+.02,.2,.165),vec3(.036,.032,.014),.01),8);
 U(h,(length(vec2(length(q.xz-vec2(.16*c,0.))-.115,p.y-.335))-.052+poil(q)*.4)*.85,9);
 U(h,smin(cap(q,vec3(.16*c,.33,0),vec3(.14*c,.5,0),.13),ell(p-vec3(0,.52,0),vec3(.28*c,.14,.23*c)),.07),4);
 // corps, bras et mains
 U(h,smax(rc(p,vec3(0,.62,0),vec3(0,.88,0),.29*c,.24*c),.48-p.y,.04),3);U(h,length(vec2(length(p.xz)-.2*c,p.y-1.03))-.045,3);
 U(h,os(q,vec3(.26*c,.9,0),vec3(.3*c+.17,.7,.05),vec3(.3*c+.13,.52,.2),.1*c,.09*c,.075*c),3);U(h,smin(ell(q-vec3(.3*c+.12,.465,.25),vec3(.095,.1,.095)),ell(q-vec3(.3*c+.05,.49,.3),vec3(.04,.055,.045)),.03),16);
 //@tete
 // tête
 float te=ell(p-vec3(0,1.36,0),vec3(.48,.45,.44));te=smin(te,ell(p-vec3(0,1.18,.1),vec3(.32,.16,.27)),.12);U(h,te,1);U(h,ell(q-vec3(.485,1.32,-.01),vec3(.065,.1,.07)),1);
 yeux(h,p,.175,1.36,.405,1.,11,12);U(h,rc(q,vec3(.1,1.475,.415),vec3(.26,1.485,.355),.028,.018),2);U(h,ell(p-vec3(0,1.28,.46),vec3(.065,.055,.06)),1);U(h,sourire(p,te,vec2(0,1.23),.11,.014,.05),13);
 // options
 if(CHEVEUX==1||CHEVEUX==3){float ch=ell(p-vec3(0,1.4,-.03),vec3(.505,.47,.475));ch=smax(ch,1.6-.36*smoothstep(.15,-.3,p.z)-p.y,.04);if(CHEVEUX==3)ch=smin(ch,smax(ell(p-vec3(0,1.15,-.2),vec3(.5,.5,.3)),p.z-.02,.05),.08);U(h,(ch+.007*sin(atan(p.x,p.z)*30.))*.8,2);}
 if(CHEVEUX==2)U(h,boucles(p)*.8,2);
 if(BARBE>0){float ba=te-.025;if(BARBE==2)ba=smin(ba,rc(p,vec3(0,1.06,.22),vec3(0,.8,.34),.22,.09),.12);ba=smax(ba,-ell(p-vec3(0,1.4,.4),vec3(.34,.24,.4)),.04);ba=smax(ba,max(p.y-1.36,-p.z),.04);ba+=.006*sin(atan(p.x,p.z)*40.);U(h,ba*.75,2);U(h,rc(q,vec3(.02,1.215,.47),vec3(.15,1.185,.42),.03,.015),2);}
 if(LUNETTES==1){U(h,anneau(q-vec3(.175,1.36,.475),.122,.016),11);U(h,cap(q,vec3(0,1.375,.5),vec3(.06,1.37,.49),.013),11);U(h,cap(q,vec3(.295,1.37,.46),vec3(.48,1.38,.04),.012),11);}
 //@corps
 // ventre, ceinture et boucle, fourrure du manteau et des poignets
 U(h,ell(p-vec3(0,.72,.06),vec3(.36,.31,.33)*vec3(c,1,c)),3);
 U(h,smax(ell(p-vec3(0,.66,.06),vec3(.375,.075,.345)*vec3(c,1,c)),abs(p.y-.66)-.05,.02),7);vec3 bo=p-vec3(0,.66,.06+.352*c);U(h,max(box(bo,vec3(.092,.072,.03),.018),-box(bo,vec3(.055,.038,.08),.01)),8);U(h,box(bo-vec3(.02,0,.008),vec3(.045,.011,.018),.006),8);
 U(h,(length(vec2((length((p.xz-vec2(0,.04))/vec2(.3*c,.285*c))-1.)*.3*c,(p.y-.5)*.75))-.05+poil(p)*.5)*.8,9);
 U(h,(length(q-vec3(.3*c+.13,.55,.18))-.105+poil(q)*.4)*.85,9);
 U(h,smax(cap(p,vec3(0,.88,.27),vec3(0,.52,.36),.05),-ell(p-vec3(0,.66,.06),vec3(.39,.08,.36)*vec3(c,1,c)),.01),9);
 // joues roses
 U(h,ell(q-vec3(.25,1.25,.36),vec3(.08,.055,.05)),10);
 // le sac de cadeaux, sur le dos
 vec3 s=p-vec3(-.12,.95,-.42);s.xy=rot(-.35)*s.xy;float sa=ell(s,vec3(.36,.42,.3));sa+=.012*sin(s.y*40.+sin(s.x*20.))*smoothstep(.2,-.3,s.y);U(h,sa,14);U(h,rc(s,vec3(0,.34,0),vec3(.02,.5,0),.07,.12),14);U(h,tor(s-vec3(0,.38,0),.075,.022),15);
 // la pièce cousue du sac
 vec2 pz=rot(.2)*(s.xy-vec2(.08,-.1));float pq=max(abs(pz.x)-.085,abs(pz.y)-.075);U(h,smax(pose(sa,pq,.03),s.z,.01),21);float pc=1e3;for(int i=0;i<3;i++){float k=float(i)-1.;pc=min(pc,min(max(abs(pz.x-k*.05)-.008,abs(abs(pz.y)-.075)-.02),max(abs(pz.y-k*.045)-.008,abs(abs(pz.x)-.085)-.02)));}U(h,smax(pose(sa,pc,.042),s.z,.01),9);
 // 2. Ce qui le rend unique : ajouter ici son objet, sa coiffe ou son costume.
 //    Formes : ell (boule), cap (bâton), rc (bâton qui s'affine), box (boîte), tor (anneau), os (bras plié), poil (fourrure).
 //    U(h, forme, numéro de couleur) ajoute une pièce ; smin soude deux formes ; smax(a,-b,k) creuse b dans a.
 bonnetNoel(h,p,vec3(0,1.66,-0.03),0.47,-0.3,0.12,1.);h.d*=TAILLE;return h;}
// 3. Les couleurs : g va de .2 (mat) à 1. (brillant).
vec3 mat(int m,vec3 p,out float g){if(m==18){g=.3;return vec3(.6,.035,.03);}if(m==19){g=.2;return vec3(.92,.9,.86);}g=.5;p/=TAILLE;
 if(m==1)return PEAU;if(m==2){g=.35;return POILS;}if(m==3){g=.25;return HAUT;}if(m==4){g=.2;return BAS;}if(m==5)return CHAUSSURES;if(m==6)return vec3(.09,.06,.045);if(m==16){g=.3;return vec3(.03,.19,.07);}if(m==21){g=.3;return vec3(.3,.15,.06);}
 if(m==7){g=.6;return vec3(.03,.025,.025);}if(m==8){g=1.25;return vec3(.95,.7,.25);}if(m==9){g=.2;return vec3(.93,.91,.87);}if(m==10)return vec3(.9,.45,.42);if(m==14){g=.2;p.y+=.02*sin(p.x*30.);return vec3(.52,.36,.2);}if(m==15){g=.3;return vec3(.75,.12,.08);}
 if(m==13)return PEAU*vec3(.2,.1,.1);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
