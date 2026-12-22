// Base : la figurine des inscrits hors bande, encore à peindre (gris de figurine brute). Point de départ de la personnalisation.
// 1. Les réglages simples : souvent, ils suffisent pour une première version.
const float TAILLE=1.;        // .75 très petit, 1. normal, 1.1 grand
const float CARRURE=1.;       // .85 mince, 1. normal, 1.35 costaud
const int CHEVEUX=1;          // 0 aucun, 1 courts, 2 bouclés, 3 longs
const int BARBE=0;            // 0 aucune, 1 courte, 2 longue
const int LUNETTES=0;         // 0 non, 1 oui
const vec3 PEAU=vec3(.5,.5,.49),POILS=vec3(.13,.13,.135),HAUT=vec3(.3,.31,.32),BAS=vec3(.1,.105,.11),CHAUSSURES=vec3(.8,.8,.78);
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float c=CARRURE;
 // baskets, pantalon à revers et surpiqûre
 tennis(h,q,vec3(.16*c+.02,0,.08),5,14,6);
 float pj=cap(q,vec3(.165*c,.25,0),vec3(.14*c,.5,0),.122),pa=smin(pj,ell(p-vec3(0,.52,0),vec3(.285*c,.14,.235*c)),.07);pa=smax(pa,.22-p.y,.02);U(h,pa,4);U(h,pose(pj,abs(p.y-.25)-.028,.015),15);U(h,smax(pose(pa,abs(p.z)-.006,.008),.18-q.x,.01),16);
 // tee-shirt : col côtelé, manches à ourlet, poche ; avant-bras nus
 vec3 ea=vec3(.26*c,.9,0),eb=vec3(.3*c+.17,.7,.05),ec=vec3(.3*c+.13,.52,.2);
 float tr=smax(rc(p,vec3(0,.6,0),vec3(0,.88,0),.302*c,.245*c),.475-p.y,.025),mn=os(q,ea,eb,ec,.112*c,.108*c,.09*c),ms=dot(q-ea,normalize(eb-ea));float te0=smin(tr,smax(mn,ms-.19,.02),.05);U(h,te0,3);
 U(h,pose(mn,abs(ms-.18)-.017,.01),16);U(h,pose(tr,p.y-.505,.01),16);U(h,length(vec2(length(p.xz)-.2*c,p.y-1.02))-.04,16);
 vec2 po=p.xy-vec2(.13,.8);float pb=max(abs(po.x)-.055,max(po.y-.055,-po.y-.06+.5*abs(po.x)));U(h,smax(pose(tr,pb,.013),-p.z,.01),3);U(h,smax(pose(tr,max(pb,.03-po.y),.018),-p.z,.01),16);
 U(h,os(q,ea,eb,ec,.085*c,.08*c,.07*c),1);U(h,ell(q-vec3(.3*c+.12,.47,.25),vec3(.09,.09,.09)),1);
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
 // 2. Ce qui le rend unique : ajouter ici son objet, sa coiffe ou son costume.
 //    Formes : ell (boule), cap (bâton), rc (bâton qui s'affine), box (boîte), tor (anneau), os (bras plié), poil (fourrure).
 //    U(h, forme, numéro de couleur) ajoute une pièce ; smin soude deux formes ; smax(a,-b,k) creuse b dans a.
 h.d*=TAILLE;return h;}
// 3. Les couleurs : g va de .2 (mat) à 1. (brillant).
vec3 mat(int m,vec3 p,out float g){g=.5;p/=TAILLE;
 if(m==1)return PEAU;if(m==2){g=.35;return POILS;}if(m==3){g=.25;return HAUT;}if(m==4){g=.2;return BAS;}if(m==5)return CHAUSSURES;if(m==6)return vec3(.68,.05,.035);
 if(m==14){g=.4;return vec3(.62,.62,.6);}if(m==15){g=.2;return vec3(.17,.175,.185);}if(m==16){g=.25;return vec3(.21,.22,.23);}
 if(m==13)return PEAU*vec3(.2,.1,.1);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
