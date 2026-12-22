// Kit de façades (docs/design/decor/LISEZMOI.md) : un immeuble de ville, vu de face, en unités du jeu
// (1 = un couloir ; le rat mesure 1,25). La façade regarde +z, posée sur y = 0, centrée en x.
// Le script remplace chaque réglage ci-dessous (« const ... ; //@ »), puis le moteur des figurines la calcule.
const float L=4.9;            //@ largeur
const int NE=2;               //@ étages au-dessus de la boutique
const int NF=3;               //@ fenêtres par étage
const int STYLE=0;            //@ 0 enduit, 1 pierre, 2 brique, 3 bureaux
const int TOIT=0;             //@ 0 zinc et lucarnes, 1 tuiles, 2 terrasse
const int VOLETS=1;           //@ 0 sans, 1 avec
const int BALCON=1;           //@ 0 sans, 1 balconnets, 2 balcon filant au 1er
const int BOUTIQUE=0;         //@ 0 vitrine et porte, 1 vitrine pleine (bureaux), 2 porche
const int FLEURS=0;           //@ 0 sans, 1 jardinières fleuries aux fenêtres
const vec3 MUR=vec3(.93,.86,.74);   //@ enduit, pierre ou brique
const vec3 VOLET=vec3(.25,.45,.38); //@ volets
const vec3 BOIS=vec3(.18,.29,.36);  //@ devanture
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
vec2 TAILLE(){return STYLE==3?vec2(PAS()*.4,.36):vec2(.27,.36);}

H map(vec3 p){H h=H(1e3,0);p/=SC;float hx=L*.5;
 // Le mur, et ses trous de fenêtres
 float mur=box(p-vec3(0,HM*.5,-.35),vec3(hx,HM*.5,.35),.02);
 vec4 c=cellule(p);vec2 fw=TAILLE();vec3 w=p-vec3(c.xy,0);
 if(p.y>2.1)mur=smax(mur,-box(w,vec3(fw,.16),.01),.01);
 // Le rez-de-chaussée : vitrine, porte, devanture
 float vx0=-hx+.35,vx1=BOUTIQUE==1?hx-.35:hx-1.45;
 vec3 vc=vec3((vx0+vx1)*.5,.94,0),vh=vec3((vx1-vx0)*.5,.62,.25);
 mur=smax(mur,-box(p-vc,vh,.01),.01);
 vec3 pc=vec3(hx-.78,.82,0),ph=vec3(BOUTIQUE==2?.5:.36,.82,.3);
 if(BOUTIQUE!=1)mur=smax(mur,-box(p-pc,ph,.01),.01);
 U(h,mur,1);
 float dev=box(p-vec3(0,.95,.035),vec3(hx-.12,.95,.035),.015);
 dev=smax(dev,-box(p-vc,vh-vec3(.06,.06,-.2),.01),.01);
 if(BOUTIQUE!=1)dev=smax(dev,-box(p-pc,ph-vec3(.06,0,-.2),.01),.01);
 U(h,dev,6);
 U(h,box(p-vec3(0,1.75,.075),vec3(hx-.2,.13,.02),.01),7);                          // bandeau de l'enseigne (texte posé par le jeu)
 U(h,box(p-vc+vec3(0,0,.13),vec3(vh.xy,.01),0.),11);                                   // verre de la vitrine
 if(BOUTIQUE==1)for(int k=1;k<4;k++)U(h,box(p-vec3(vx0+(vx1-vx0)*float(k)/4.,.94,-.08),vec3(.025,.62,.04),0.),6);
 if(BOUTIQUE==0){U(h,box(p-pc+vec3(0,0,.2),vec3(ph.x-.02,ph.y,.02),.01),6);U(h,box(p-vec3(pc.x,1.17,-.16),vec3(.22,.3,.01),0.),12);U(h,length(p-vec3(pc.x+.22,.8,-.12))-.035,5);}
 if(BOUTIQUE==2){U(h,box(p-pc+vec3(0,0,.29),vec3(ph.x,ph.y,.01),0.),12);}
 U(h,box(p-vec3(0,.12,.06),vec3(hx-.1,.12,.03),.01),13);                              // soubassement
 // Bandeau sous les étages, corniche en haut
 U(h,box(p-vec3(0,2.05,.02),vec3(hx,.08,.07),.015),2);
 U(h,box(p-vec3(0,HM-.1,.04),vec3(hx+.04,.1,.12),.02),2);
 U(h,box(p-vec3(0,HM-.26,.0),vec3(hx,.06,.08),.015),2);
 if(STYLE==1)for(int k=0;k<3;k++)U(h,box(p-vec3(0,HM-.42-float(k)*.0,-.02),vec3(hx,.025,.05),.01),2);
 // La fenêtre : encadrement, appui, verre, croisillons, volets, balconnet
 if(p.y>2.1&&p.y<HM-.3){
  float cadre=box(w-vec3(0,0,.015),vec3(fw+.07,.03),.012);cadre=max(cadre,-box(w,vec3(fw,.2),0.));U(h,cadre,2);
  U(h,box(w-vec3(0,-fw.y-.04,.06),vec3(fw.x+.1,.035,.08),.01),2);
  if(STYLE==1)U(h,box(w-vec3(0,fw.y+.13,.03),vec3(fw.x+.12,.06,.05),.015),2);
  if(STYLE==1)U(h,box(w-vec3(0,fw.y+.12,.06),vec3(.06,.08,.05),.01),2);
  U(h,box(w-vec3(0,0,-.11),vec3(fw,.01),0.),3);
  U(h,box(w-vec3(0,0,-.09),vec3(.02,fw.y,.015),0.),2);U(h,box(w-vec3(0,.1,-.09),vec3(fw.x,.018,.015),0.),2);
  if(VOLETS==1&&STYLE!=3){vec3 v=vec3(abs(w.x)-fw.x-.18,w.y,w.z-.04);U(h,box(v,vec3(.15,fw.y+.03,.025),.01),4);}
  if(FLEURS==1&&STYLE!=3&&BALCON!=1){vec3 j=w-vec3(0,-fw.y+.02,.15);U(h,box(j,vec3(fw.x+.02,.07,.07),.02),10);
   vec3 f=j-vec3(0,.12,0);f.x=mod(f.x+.07,.14)-.07;float fl=length(f)-.065;if(abs(j.x)<fw.x)U(h,fl,hsh(floor(vec2((j.x+5.)/.14,c.w)))<.5?14:15);}
  if(BALCON==1&&STYLE!=3){vec3 b=w-vec3(0,-fw.y-.04,.2);
   U(h,box(b-vec3(0,.46,0),vec3(fw.x+.08,.02,.02),.01),5);
   vec3 r=b;r.x=mod(r.x+.045,.09)-.045;U(h,max(length(r.xz)-.012,max(abs(b.y-.23)-.23,abs(b.x)-fw.x-.08)),5);}
 }
 if(BALCON==2&&STYLE!=3){vec3 b=p-vec3(0,2.3,.22);
  U(h,box(b,vec3(hx-.05,.04,.22),.015),2);
  U(h,box(b-vec3(0,.5,.16),vec3(hx-.05,.02,.025),.01),5);
  vec3 r=b-vec3(0,.25,.16);r.x=mod(r.x+.045,.09)-.045;U(h,max(length(r.xz)-.012,max(abs(b.y-.27)-.23,abs(b.x)-hx+.05)),5);}
 // Le toit
 if(TOIT==0){vec3 n=normalize(vec3(0,.55,1.));float m=max(box(p-vec3(0,HM+.45,-.9),vec3(hx-.08,.45,.8),.02),dot(p-vec3(0,HM,-.12),n));U(h,m,8);
  float lu=box(vec3(p.x-c.x,p.y-HM-.36,p.z+.25),vec3(.22,.28,.25),.03);lu=smin(lu,cap(vec3(p.x-c.x,p.y-HM-.64,p.z+.25),vec3(0,0,-.25),vec3(0,0,.04),.23),.01);
  lu=smax(lu,-box(vec3(p.x-c.x,p.y-HM-.36,p.z-.02),vec3(.13,.19,.1),.01),.01);U(h,lu,2);
  U(h,box(vec3(p.x-c.x,p.y-HM-.36,p.z+.06),vec3(.13,.19,.01),0.),3);}
 if(TOIT==1){vec3 n=normalize(vec3(0,.9,1.));float m=max(box(p-vec3(0,HM+.42,-.9),vec3(hx+.1,.42,.95),.02),dot(p-vec3(0,HM,.12),n));U(h,m,9);}
 if(TOIT==2){U(h,box(p-vec3(0,HM+.18,-.3),vec3(hx,.18,.3),.015),1);U(h,box(p-vec3(0,HM+.38,-.28),vec3(hx+.03,.035,.33),.01),2);}
 if(TOIT!=2)for(int k=0;k<2;k++){float s=k==0?-1.:1.;vec3 q=p-vec3(s*(hx-.55),HM+.75,-1.);
  U(h,box(q,vec3(.22,.38,.16),.02),TOIT==1?1:2);U(h,box(q-vec3(0,.38,0),vec3(.25,.04,.19),.01),2);
  for(int j=0;j<2;j++)U(h,max(length(q.xz-vec2(float(j)*.18-.09,0))-.055,abs(q.y-.48)-.09),10);}
 h.d*=SC;return h;}

vec3 mat(int m,vec3 p,out float g){p/=SC;g=0.;vec4 c=cellule(p);float r=hsh(c.zw+3.);
#if NUIT
 g=0.;
 if(m==3)return r<.45?vec3(1):vec3(0);
 if(m==11)return vec3(.62);
 if(m==12)return vec3(.8);
 return vec3(0);
#endif
 if(m==1){vec3 a=MUR*(.96+.06*hsh(floor(p.xy*3.)));
  if(STYLE==2){float y=p.y/.11,ro=floor(y);float x=p.x/.26+.5*mod(ro,2.);float b=step(.12,fract(y))*step(.06,fract(x));a=mix(vec3(.86,.84,.8),MUR*(.85+.3*hsh(vec2(floor(x),ro))),b);}
  if(STYLE==1){float y=fract(p.y/.35),x=fract(p.x/.9+.5*floor(p.y/.35));a*=mix(.86,1.,step(.035,y)*step(.02,x));}
  if(STYLE==3)a*=mix(.9,1.,step(.03,fract(p.y/1.05+.1)));
  return a;}
 if(m==2)return STYLE==2?vec3(.9,.88,.83):mix(MUR,vec3(.97,.95,.91),.65);
 if(m==3){g=.9;return vec3(.07,.1,.13);}
 if(m==4){float s=step(.25,fract(p.y/.07));return VOLET*mix(.72,1.,s);}
 if(m==5){g=.5;return vec3(.04,.045,.05);}
 if(m==6){g=.6;return BOIS;}
 if(m==7){g=.4;return BOIS*.72;}
 if(m==8){g=.35;return vec3(.42,.47,.52)*mix(.85,1.,step(.04,fract(p.x/.35)));}
 if(m==9){float y=fract(p.y/.12),x=fract(p.x/.22+.5*floor(p.y/.12));return vec3(.66,.3,.19)*mix(.72,1.,step(.18,y))*mix(.9,1.05,hsh(floor(vec2(p.x/.22,p.y/.12))));}
 if(m==10)return vec3(.72,.36,.2);
 if(m==11){g=.85;vec3 a=vec3(.1,.12,.13); // derrière la vitrine : des étagères et des produits, à peine visibles
  float y=fract(p.y/.4),x=p.x/.18;float r2=hsh(vec2(floor(x),floor(p.y/.4)));
  if(y<.08)return a*1.6; if(y<.55&&r2<.6)return mix(a,vec3(r2,.6-r2*.5,.3+r2*.4)*.45,.8);return a;}
 if(m==12){g=.9;return vec3(.07,.1,.13);}
 if(m==13)return vec3(.56,.56,.54);
 if(m==14)return vec3(.78,.12,.1);
 if(m==15)return vec3(.3,.55,.25);
 return vec3(.5);}
