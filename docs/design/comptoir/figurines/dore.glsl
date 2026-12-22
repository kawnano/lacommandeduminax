// Figurine d'or, le trophée des Jungles qui descend de son socle (La lucarne). Personnage secret, pas un membre.
// 1. Les réglages simples : souvent, ils suffisent pour une première version.
const float TAILLE=1.;        // .75 très petit, 1. normal, 1.1 grand
const float CARRURE=1.;       // .85 mince, 1. normal, 1.35 costaud
const int CHEVEUX=3;          // 0 aucun, 1 courts, 2 bouclés, 3 longs (ici au carré)
const int BARBE=0;            // 0 aucune, 1 courte, 2 longue
const int LUNETTES=0;         // 0 non, 1 oui
const vec3 PEAU=vec3(.9,.66,.22),POILS=vec3(.72,.46,.1),HAUT=vec3(.85,.6,.17),BAS=vec3(.7,.47,.12),CHAUSSURES=vec3(.95,.74,.3);
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float c=CARRURE;
 // sandales lacées, jambes nues : une statue antique
 vec3 f=q-vec3(.18,0,.07);float pi=(length(f.xz/vec2(.15,.25))-1.)*.15;U(h,smax(pi,abs(p.y-.03)-.028,.014),6);
 float ja=smin(cap(q,vec3(.16,.16,0),vec3(.145,.45,0),.09),ell(f-vec3(0,.09,0),vec3(.115,.085,.21)),.07);ja=smax(ja,.04-p.y,.01);U(h,ja,1);
 float la=min(min(abs(p.y-.2-.25*(q.x-.16)),abs(p.y-.2+.25*(q.x-.16))),min(abs(p.y-.29-.25*(q.x-.16)),abs(p.y-.29+.25*(q.x-.16))));U(h,pose(ja,la-.013,.014),6);U(h,smax(pose(ja,min(abs(f.z-.1)-.02,abs(f.z-.0)-.02),.014),p.y-.17,.01),6);
 // tunique à plis, ourlet perlé, ceinture à étoile
 float an=atan(p.x,p.z),pl=.012*sin(an*14.);float tu=length(p.xz*vec2(1.,1.08))-mix(.4,.235,smoothstep(.36,.95,p.y))+.05*smoothstep(.12,.0,abs(p.y-.7))-pl*smoothstep(.9,.5,p.y);tu=smax(tu,max(p.y-1.0,.36-p.y),.05)*.8;U(h,tu,3);
 U(h,pose(tu,abs(p.y-.4)-.018,.014),7);float pe=(fract(an*2.5465)-.5)/2.5465*.39;U(h,length(vec3(pe,p.y-.445,max(abs(tu)-.0,0.)))-.017,7);
 U(h,pose(tu,abs(p.y-.7)-.03,.03),5);vec3 e=p-vec3(0,.7,.275);float ea0=mod(atan(e.x,e.y)+.6283,1.2566)-.6283;vec2 es=length(e.xy)*vec2(cos(ea0),abs(sin(ea0)));float st=dot(es-vec2(.085,0),normalize(vec2(.62,.78)));U(h,smax(st*.9,abs(e.z)-.022,.01),7);
 // drapé sur l'épaule, agrafe
 float ob=dot(p.xy-vec2(.03,.84),normalize(vec2(1,-1.05)));U(h,smax(pose(tu,abs(ob)-.085,.03)+.008*sin(ob*110.),.7-p.y,.02)*.9,4);
 U(h,(smax(ell(p-vec3(.2,.96,.0),vec3(.17,.1,.21)),-.0-1.,.01)+.008*sin(p.x*70.+p.z*12.))*.9,4);U(h,length(p-vec3(.2,.95,.2))-.04,7);
 // bras nus, bracelets
 float br=os(q,vec3(.26*c,.9,0),vec3(.3*c+.17,.7,.05),vec3(.3*c+.13,.52,.2),.1*c,.09*c,.075*c);U(h,br,1);U(h,pose(br,abs(dot(q-vec3(.26,.9,0),vec3(.714,-.68,.17))-.15)-.022,.014),7);float bv=dot(q-vec3(.47,.7,.05),vec3(-.171,-.77,.615));U(h,pose(br,max(abs(bv-.17)-.035,.02-bv),.015),6);U(h,ell(q-vec3(.3*c+.12,.47,.25),vec3(.09,.09,.09)),1);
 //@tete
 // tête
 float te=ell(p-vec3(0,1.36,0),vec3(.48,.45,.44));te=smin(te,ell(p-vec3(0,1.18,.1),vec3(.32,.16,.27)),.12);U(h,te,1);U(h,ell(q-vec3(.485,1.32,-.01),vec3(.065,.1,.07)),1);
 yeux(h,p,.175,1.36,.405,1.,11,12);U(h,cap(q,vec3(.215,1.415,.43),vec3(.275,1.45,.395),.012),11);U(h,cap(q,vec3(.195,1.425,.435),vec3(.235,1.47,.41),.011),11);U(h,rc(q,vec3(.1,1.475,.415),vec3(.26,1.485,.355),.028,.018),2);U(h,ell(p-vec3(0,1.28,.46),vec3(.065,.055,.06)),1);U(h,sourire(p,te,vec2(0,1.23),.11,.014,.05),13);
 // options
 if(CHEVEUX==1||CHEVEUX==3){float ch=ell(p-vec3(0,1.4,-.03),vec3(.505,.47,.475));ch=smax(ch,1.6-.36*smoothstep(.15,-.3,p.z)-p.y,.04);if(CHEVEUX==3)ch=smin(ch,smax(smax(ell(p-vec3(0,1.24,-.12),vec3(.53,.42,.4)),p.z-.08,.05),.92-p.y,.03),.08);U(h,(ch+.007*sin(atan(p.x,p.z)*30.))*.8,2);}
 if(CHEVEUX==2)U(h,boucles(p)*.8,2);
 if(BARBE>0){float ba=te-.025;if(BARBE==2)ba=smin(ba,rc(p,vec3(0,1.06,.22),vec3(0,.8,.34),.22,.09),.12);ba=smax(ba,-ell(p-vec3(0,1.4,.4),vec3(.34,.24,.4)),.04);ba=smax(ba,max(p.y-1.36,-p.z),.04);ba+=.006*sin(atan(p.x,p.z)*40.);U(h,ba*.75,2);U(h,rc(q,vec3(.02,1.215,.47),vec3(.15,1.185,.42),.03,.015),2);}
 if(LUNETTES==1){U(h,anneau(q-vec3(.175,1.36,.475),.122,.016),11);U(h,cap(q,vec3(0,1.375,.5),vec3(.06,1.37,.49),.013),11);U(h,cap(q,vec3(.295,1.37,.46),vec3(.48,1.38,.04),.012),11);}
 // couronne de laurier
 for(int i=0;i<9;i++){float a=-1.35+float(i)*.3;vec3 c=vec3(sin(a)*.5,1.6+.05*cos(a*2.),cos(a)*.47-.06);vec3 l=p-c;l.xz=rot(-a)*l.xz;l.xy=rot(.6*sign(-a))*l.xy;U(h,ell(l,vec3(.05,.09,.025)),7);vec3 l2=p-c*vec3(-1,1,1);l2.xz=rot(a)*l2.xz;l2.xy=rot(.6*sign(a))*l2.xy;U(h,ell(l2,vec3(.05,.09,.025)),7);}
 //@corps
 // 2. Ce qui le rend unique : ajouter ici son objet, sa coiffe ou son costume.
 //    Formes : ell (boule), cap (bâton), rc (bâton qui s'affine), box (boîte), tor (anneau), os (bras plié), poil (fourrure).
 //    U(h, forme, numéro de couleur) ajoute une pièce ; smin soude deux formes ; smax(a,-b,k) creuse b dans a.
 h.d*=TAILLE;return h;}
// 3. Les couleurs : g va de .2 (mat) à 1. (brillant).
vec3 mat(int m,vec3 p,out float g){g=1.3;p/=TAILLE;
 if(m==1)return PEAU;if(m==2)return POILS;if(m==3)return HAUT;if(m==4)return BAS;if(m==5)return CHAUSSURES;if(m==6)return vec3(.6,.38,.08);if(m==7)return vec3(.95,.8,.4);
 if(m==13)return PEAU*vec3(.2,.1,.1);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
