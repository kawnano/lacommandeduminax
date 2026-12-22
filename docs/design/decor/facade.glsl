// Kit de façades (docs/design/decor/LISEZMOI.md) : un immeuble de ville en jouet, de la même matière que les figurines
// (plastique lisse, bords arrondis, couleurs franches). Vu de face, en unités du jeu (1 = un couloir ; le rat mesure 1,25).
// La façade regarde +z, posée sur y = 0, centrée en x.
// Le script remplace chaque réglage ci-dessous (« const ... ; //@ »), puis le moteur des figurines la calcule.
const float L=4.9;            //@ largeur
const int NE=2;               //@ étages au-dessus de la boutique
const int NF=3;               //@ fenêtres par étage
const int STYLE=0;            //@ 0 enduit, 1 pierre (chaînages d'angle), 2 brique, 3 bureaux
const int TOIT=0;             //@ 0 zinc et lucarnes, 1 tuiles, 2 terrasse, 3 pignon sur rue
const int ARC=0;              //@ 0 fenêtres droites, 1 fenêtres en arc
const int VOLETS=1;           //@ 0 sans, 1 avec
const int BALCON=1;           //@ 0 sans, 1 balconnets, 2 balcon filant au 1er
const int BOUTIQUE=0;         //@ 0 vitrine et porte, 1 vitrine pleine (bureaux), 2 porche
const int FLEURS=0;           //@ 0 sans, 1 jardinières fleuries aux fenêtres
const int STORE=1;            //@ 0 sans, 1 store rayé au-dessus de la vitrine
const vec3 MUR=vec3(.93,.86,.74);   //@ enduit, pierre ou brique
const vec3 VOLET=vec3(.25,.45,.38); //@ volets
const vec3 BOIS=vec3(.18,.29,.36);  //@ devanture et bandeau de l'enseigne
const vec3 CADRE=vec3(1,1,1);       //@ encadrements des fenêtres, corniche
const vec3 PORTE=vec3(.8,.6,.1);    //@ porte de la boutique
const vec3 TOILE=vec3(.7,.15,.1);   //@ rayures du store
const float GRAINE=1.;        //@ fenêtres allumées la nuit, petites variations
const float SC=.27;           // échelle du rendu : tout tient dans la sphère du moteur
const float HM=2.35+float(NE)*1.05+.5; // hauteur jusqu'en haut de la corniche
#ifndef NUIT
#define NUIT 0
#endif

float hsh(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233))+GRAINE*7.13)*43758.5453);}
// La fenêtre la plus proche : son centre (x, y) et son numéro (colonne, étage).
float PAS(){return (L-.6)/float(NF);}
vec4 cellule(vec3 p){float pas=PAS();float i=clamp(floor((p.x+L*.5-.3)/pas),0.,float(NF-1));float j=clamp(floor((p.y-2.25)/1.05),0.,float(NE-1));
 return vec4(-L*.5+.3+pas*(i+.5),2.35+j*1.05+.36,i,j);}
vec2 TAILLE(){return STYLE==3?vec2(PAS()*.4,.36):vec2(.29,.37);}
// La forme d'une fenêtre (droite ou en arc), grossie de e, épaisse de 2 dz.
float fen(vec3 w,vec2 fw,float e,float dz){
 if(ARC==0||STYLE==3)return box(w,vec3(fw+e,dz),min(e*.7+.03,.08));
 float b=box(w-vec3(0,-fw.x*.5,0),vec3(fw.x+e,fw.y-fw.x*.5+e,dz),.02);
 return min(b,max(length(w.xy-vec2(0,fw.y-fw.x))-fw.x-e,abs(w.z)-dz));}
float GABLE(){return L*.3;}

H map(vec3 p){H h=H(1e3,0);p/=SC;float hx=L*.5;
 // Le mur, et ses trous de fenêtres
 float mur=box(p-vec3(0,HM*.5,-.35),vec3(hx,HM*.5,.35),.06);
 if(TOIT==3){float g=GABLE();float t=max(box(p-vec3(0,HM+g*.5,-.35),vec3(hx,g*.5+.01,.35),.0),(abs(p.x)*g+(p.y-HM-g)*hx)/length(vec2(g,hx)));mur=smin(mur,t,.02);}
 vec4 c=cellule(p);vec2 fw=TAILLE();vec3 w=p-vec3(c.xy,0);
 if(p.y>2.1&&p.y<HM)mur=smax(mur,-fen(w,fw,0.,.16),.02);
 // Le rez-de-chaussée : vitrine, porte, devanture
 float vx0=-hx+.35,vx1=BOUTIQUE==1?hx-.35:hx-1.45;
 vec3 vc=vec3((vx0+vx1)*.5,.94,0),vh=vec3((vx1-vx0)*.5,.62,.25);
 mur=smax(mur,-box(p-vc,vh,.06),.02);
 vec3 pc=vec3(hx-.78,.82,0),ph=vec3(BOUTIQUE==2?.5:.36,.82,.3);
 if(BOUTIQUE!=1)mur=smax(mur,-box(p-pc,ph,.06),.02);
 U(h,mur,1);
 float dev=box(p-vec3(0,.95,.05),vec3(hx-.1,.95,.05),.05);
 dev=smax(dev,-box(p-vc,vh-vec3(.09,.09,-.2),.05),.02);
 if(BOUTIQUE!=1)dev=smax(dev,-box(p-pc,ph-vec3(.09,0,-.2),.05),.02);
 U(h,dev,6);
 U(h,box(p-vec3(0,1.75,.11),vec3(hx-.22,.15,.035),.05),7);                          // bandeau de l'enseigne (texte posé par le jeu)
 U(h,box(p-vc+vec3(0,0,.13),vec3(vh.xy,.01),0.),11);                                   // verre de la vitrine
 if(BOUTIQUE==1)for(int k=1;k<4;k++)U(h,box(p-vec3(vx0+(vx1-vx0)*float(k)/4.,.94,-.08),vec3(.04,.62,.05),.03),6);
 if(BOUTIQUE==0){U(h,box(p-pc+vec3(0,0,.2),vec3(ph.x-.02,ph.y,.03),.04),17);U(h,box(p-vec3(pc.x,1.15,-.14),vec3(.2,.32,.015),.12),12);U(h,length(p-vec3(pc.x+.22,.8,-.1))-.055,2);}
 if(BOUTIQUE==2){U(h,box(p-pc+vec3(0,0,.29),vec3(ph.x,ph.y,.01),0.),12);U(h,box(p-pc+vec3(0,-ph.y,.25),vec3(ph.x+.1,.07,.12),.05),2);}
 U(h,box(p-vec3(0,.1,.1),vec3(hx-.08,.1,.05),.05),13);                               // soubassement
 // Le store : une toile rayée qui avance au-dessus de la vitrine, bord en festons
 if(STORE==1){vec3 s=p-vec3(vc.x,1.42,.22);vec2 n=normalize(vec2(.62,1.));
  float t=max(max(abs(s.x)-vh.x-.06,abs(s.z)-.36),abs(dot(s.zy,n))-.025);
  float fe=max(max(abs(s.x)-vh.x-.06,abs(s.z-.36)-.02),abs(s.y+.27)-.1+.05*abs(sin(s.x*12.57)));
  U(h,min(t,fe)-.012,16);}
 // Bandeau sous les étages, corniche en haut
 U(h,box(p-vec3(0,2.05,.03),vec3(hx+.02,.09,.08),.06),2);
 if(TOIT!=3){U(h,box(p-vec3(0,HM-.1,.05),vec3(hx+.06,.12,.13),.07),2);U(h,box(p-vec3(0,HM-.3,.0),vec3(hx,.06,.09),.05),2);}
 // Chaînages d'angle en pierre
 if(STYLE==1&&p.y>2.15&&p.y<HM-.35){vec3 q=vec3(abs(p.x)-hx+.22,mod(p.y-2.15,.44)-.22,p.z-.02);float lg=mod(floor((p.y-2.15)/.44),2.)<.5?.2:.13;
  q.x+=.2-lg;U(h,box(q,vec3(lg,.19,.05),.05),2);}
 // La fenêtre : encadrement, appui, verre, croisillons, volets, balconnet
 if(p.y>2.1&&p.y<HM-.3){
  float cadre=fen(w-vec3(0,0,.02),fw,.1,.045);cadre=smax(cadre,-fen(w,fw,0.,.2),.015);U(h,cadre,2);
  U(h,box(w-vec3(0,-fw.y-.06,.08),vec3(fw.x+.14,.05,.1),.045),2);
  U(h,fen(w-vec3(0,0,-.11),fw,0.,.01),3);
  U(h,box(w-vec3(0,0,-.08),vec3(.025,fw.y,.02),.02),2);U(h,box(w-vec3(0,.06,-.08),vec3(fw.x,.022,.02),.02),2);
  if(VOLETS==1&&STYLE!=3){vec3 v=vec3(abs(w.x)-fw.x-.21,w.y-(ARC==1?-.04:0.),w.z-.05);U(h,box(v,vec3(.16,fw.y+.02-(ARC==1?.04:0.),.035),.05),4);}
  if(FLEURS==1&&STYLE!=3&&BALCON!=1){vec3 j=w-vec3(0,-fw.y+.01,.2);U(h,box(j,vec3(fw.x+.04,.08,.09),.05),10);
   vec3 f=j-vec3(0,.13,0);float id=floor((f.x+.09)/.18);f.x=mod(f.x+.09,.18)-.09;float fl=length(f)-.085;if(abs(j.x)<fw.x+.02)U(h,fl,hsh(vec2(id,c.w+c.z*7.))<.5?14:(hsh(vec2(id+3.,c.w))<.5?18:15));}
  if(BALCON==1&&STYLE!=3){vec3 b=w-vec3(0,-fw.y-.04,.22);
   U(h,box(b-vec3(0,.44,0),vec3(fw.x+.1,.035,.035),.03),5);
   vec3 r=b;r.x=mod(r.x+.07,.14)-.07;U(h,max(length(r.xz)-.022,max(abs(b.y-.22)-.22,abs(b.x)-fw.x-.1)),5);}
 }
 if(BALCON==2&&STYLE!=3){vec3 b=p-vec3(0,2.3,.24);
  U(h,box(b,vec3(hx-.05,.05,.24),.04),2);
  U(h,box(b-vec3(0,.5,.18),vec3(hx-.05,.035,.035),.03),5);
  vec3 r=b-vec3(0,.25,.18);r.x=mod(r.x+.07,.14)-.07;U(h,max(length(r.xz)-.022,max(abs(b.y-.27)-.23,abs(b.x)-hx+.05)),5);}
 // Le toit
 if(TOIT==0){vec3 n=normalize(vec3(0,.55,1.));float m=max(box(p-vec3(0,HM+.45,-.9),vec3(hx-.08,.45,.8),.06),dot(p-vec3(0,HM,-.12),n)-.0);U(h,m,8);
  float lu=box(vec3(p.x-c.x,p.y-HM-.36,p.z+.25),vec3(.24,.28,.25),.06);lu=smin(lu,cap(vec3(p.x-c.x,p.y-HM-.64,p.z+.25),vec3(0,0,-.25),vec3(0,0,.04),.25),.02);
  lu=smax(lu,-box(vec3(p.x-c.x,p.y-HM-.38,p.z-.02),vec3(.13,.19,.1),.06),.02);U(h,lu,2);
  U(h,box(vec3(p.x-c.x,p.y-HM-.38,p.z+.06),vec3(.13,.19,.01),.06),3);}
 if(TOIT==1){vec3 n=normalize(vec3(0,.9,1.));float m=max(box(p-vec3(0,HM+.42,-.9),vec3(hx+.12,.42,.95),.06),dot(p-vec3(0,HM,.14),n));U(h,m,9);}
 if(TOIT==2){U(h,box(p-vec3(0,HM+.18,-.3),vec3(hx,.18,.3),.05),1);U(h,box(p-vec3(0,HM+.38,-.28),vec3(hx+.04,.05,.34),.04),2);}
 if(TOIT==3){float g=GABLE();
  // les deux rives du toit, épaisses et arrondies, et un œil-de-bœuf
  vec3 q=vec3(abs(p.x),p.y-HM-g,p.z-.0);float s=dot(q.xy,vec2(g,hx))/length(vec2(g,hx));
  float rive=max(max(abs(s-.08)-.12,abs(q.z+.3)-.42),max(-q.y-g-.2,q.x-hx-.2));U(h,rive-.03,9);
  vec3 o=p-vec3(0,HM+g*.38,.0);U(h,max(abs(length(o.xy)-.27)-.07,abs(o.z)-.06)-.01,2);U(h,max(length(o.xy)-.22,abs(o.z-.005)-.012),3);
  U(h,box(p-vec3(0,HM-.1,.05),vec3(hx+.06,.1,.12),.06),2);}
 if(TOIT<2)for(int k=0;k<2;k++){float s=k==0?-1.:1.;vec3 q=p-vec3(s*(hx-.55),HM+.75,-1.);
  U(h,box(q,vec3(.22,.38,.16),.07),TOIT==1?1:2);U(h,box(q-vec3(0,.38,0),vec3(.26,.05,.2),.04),2);
  for(int j=0;j<2;j++)U(h,max(length(q.xz-vec2(float(j)*.18-.09,0))-.06,abs(q.y-.48)-.09)-.01,10);}
 h.d*=SC;return h;}

vec3 mat(int m,vec3 p,out float g){p/=SC;g=.3;vec4 c=cellule(p);float r=hsh(c.zw+3.);
#if NUIT
 g=0.;
 if(m==3)return (r<.45&&p.y<HM)?vec3(1):vec3(0);
 if(m==11)return vec3(.75);
 if(m==12)return vec3(.85);
 return vec3(0);
#endif
 if(m==1){vec3 a=MUR;
  if(STYLE==2){float y=p.y/.2,ro=floor(y);float x=p.x/.46+.5*mod(ro,2.);vec2 f=abs(fract(vec2(x,y))-.5);
   float b=smoothstep(.47,.43,f.y)*smoothstep(.49,.46,f.x);a=mix(mix(MUR,vec3(1),.5),MUR*(.93+.12*hsh(vec2(floor(x),ro))),b);}
  if(STYLE==3)a*=mix(.9,1.,smoothstep(.45,.43,abs(fract((p.y-2.2)/1.05)-.5)));
  return a;}
 if(m==2){g=.45;return STYLE==2?vec3(.95,.93,.88):CADRE;}
 if(m==3){g=.95;return mix(vec3(.08,.16,.26),vec3(.3,.5,.62),smoothstep(-.3,.4,p.y-c.y-p.x*.6+c.x*.6)*.5);}
 if(m==4){g=.45;float s=smoothstep(.2,.3,fract(p.y/.12));return VOLET*mix(.8,1.,s);}
 if(m==5){g=.6;return BOIS*.6;}
 if(m==6){g=.5;return BOIS;}
 if(m==7){g=.5;return BOIS*.8;}
 if(m==8){g=.5;return vec3(.2,.29,.42)*mix(.85,1.,smoothstep(.0,.06,abs(fract(p.x/.45)-.5)));}
 if(m==9){g=.5;float y=fract(p.y/.2+p.z*.0);return vec3(.6,.14,.07)*mix(.75,1.,smoothstep(.05,.3,y));}
 if(m==10){g=.4;return vec3(.82,.42,.24);}
 if(m==11){g=.85;vec3 a=vec3(.12,.15,.2); // derrière la vitrine : des étagères et des produits de couleur
  float y=fract(p.y/.38),x=p.x/.2;float r2=hsh(vec2(floor(x),floor(p.y/.38)));
  vec3 pr=r2<.25?vec3(.9,.2,.12):r2<.5?vec3(.95,.75,.15):r2<.7?vec3(.2,.55,.85):vec3(.95,.95,.9);
  if(y<.1)return mix(a,vec3(.9),.35); if(y<.6&&r2<.85&&abs(fract(x)-.5)<.36)return mix(a,pr,.75);return a;}
 if(m==12){g=.95;return vec3(.1,.18,.28);}
 if(m==13){g=.3;return mix(BOIS,vec3(.2),.5);}
 if(m==14){g=.5;return vec3(.85,.13,.12);}
 if(m==15){g=.4;return vec3(.32,.66,.28);}
 if(m==16){g=.35;float s=step(.5,fract((p.x+L)/.32));return mix(vec3(.97,.95,.9),TOILE,s);}
 if(m==17){g=.5;return PORTE;}
 if(m==18){g=.5;return vec3(.98,.82,.2);}
 return vec3(.5);}
