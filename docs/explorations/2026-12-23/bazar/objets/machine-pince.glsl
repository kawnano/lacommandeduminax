// La machine à pince de fête foraine : une vitrine ouverte, des peluches rondes, une pince qui descend.
// Une peluche ronde : c = sa place, a = où elle regarde, o = la forme des oreilles (0 rondes, 1 pointues, 2 bec de canard).
void peluche(inout H h,vec3 p,vec3 c,float a,float r,int o,int m){p-=c;float l=length(p);if(l>r*1.6){U(h,l-r*1.45,m);return;}
 p.xz=rot(a)*p.xz;p.yz=rot(.35)*p.yz;p/=r;vec3 q=vec3(abs(p.x),p.yz);H k=H(1e3,0);float b=length(p)-1.;
 if(o==0)b=smin(b,length(q-vec3(.68,.78,0))-.34,.1);if(o==1)b=smin(b,rc(q,vec3(.5,.7,0),vec3(.74,1.16,-.05),.3,.1),.1);if(o==2)b=smin(b,cap(p,vec3(0,.95,0),vec3(.12,1.2,-.1),.09),.1);U(k,b,m);
 U(k,ell(q-vec3(.36,.14,.9),vec3(.13,.17,.1)),9);
 if(o==2)U(k,ell(p-vec3(0,-.12,1.),vec3(.3,.12,.26)),4);else{U(k,ell(p-vec3(0,-.16,.92),vec3(.28,.2,.16)),8);U(k,ell(p-vec3(0,-.08,1.07),vec3(.1,.075,.06)),9);}
 U(h,k.d*r,k.m);}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // le bas : caisson rouge, plinthe, jonc doré
 U(h,box(p-vec3(0,.46,0),vec3(.76,.4,.62),.07),1);U(h,box(p-vec3(0,.06,0),vec3(.72,.06,.58),.03),9);
 U(h,box(p-vec3(0,.85,0),vec3(.8,.05,.66),.04),4);
 // trappe à lots, avec son entourage
 U(h,box(p-vec3(-.3,.36,.6),vec3(.27,.2,.05),.05),4);U(h,box(p-vec3(-.3,.36,.63),vec3(.2,.135,.05),.03),9);
 // trois étoiles et le pupitre : manche à boule, gros bouton
 U(h,plaque(etoile(p.xy-vec2(.36,.36),.15,.52)-.025,p.z-.62,.035,.02),4);
 vec3 u=p-vec3(0,.86,.72);u.yz=rot(.35)*u.yz;U(h,box(u,vec3(.52,.055,.16),.045),3);
 U(h,cap(u,vec3(-.2,.04,.02),vec3(-.24,.24,.05),.024),8);U(h,length(u-vec3(-.245,.27,.055))-.075,1);
 U(h,plaque(length(u.xz-vec2(.2,.02))-.085,u.y-.075,.035,.02),4);U(h,plaque(length(u.xz-vec2(.2,.02))-.06,u.y-.105,.035,.025),5);
 // montants, fond clair, plafond
 U(h,box(vec3(q.x-.71,p.y-1.4,abs(p.z)-.57),vec3(.055,.6,.055),.03),4);
 U(h,box(p-vec3(0,1.4,-.56),vec3(.7,.55,.03),.015),10);
 U(h,box(p-vec3(0,1.98,0),vec3(.8,.08,.66),.05),1);
 // l'enseigne : un fronton arrondi avec une étoile et des ampoules
 float fr=max(length(p.xy-vec2(0,1.72))-.7,1.95-p.y);U(h,plaque(fr,p.z-.56,.08,.04),3);
 U(h,plaque(etoile(p.xy-vec2(0,2.19),.13,.54)-.02,p.z-.64,.035,.02),4);
 for(int i=0;i<7;i++)U(h,length(p-vec3((float(i)-3.)*.225,1.98,.665))-.042,7);
 // au dos : une grande étoile
 U(h,plaque(etoile(p.xy-vec2(0,1.4),.34,.52)-.04,p.z+.6,.04,.02),4);
 // le tas de peluches
 U(h,box(p-vec3(0,.92,-.02),vec3(.66,.06,.52),.03),3);
 if(p.y<1.6&&max(q.x,abs(p.z))<.95){
 peluche(h,p,vec3(-.48,1.08,.3),.35,.17,0,2);peluche(h,p,vec3(-.13,1.07,.36),-.15,.16,1,5);peluche(h,p,vec3(.2,1.09,.32),.2,.17,2,7);peluche(h,p,vec3(.51,1.07,.29),-.45,.165,1,6);
 peluche(h,p,vec3(-.5,1.1,-.08),.5,.18,1,3);peluche(h,p,vec3(-.28,1.27,.12),.1,.17,2,7);peluche(h,p,vec3(.08,1.26,.08),-.2,.175,0,6);peluche(h,p,vec3(.42,1.25,.07),-.4,.17,0,2);peluche(h,p,vec3(-.1,1.15,-.28),0.,.2,0,2);peluche(h,p,vec3(.46,1.12,-.25),-.2,.2,1,5);}
 // le rail, puis la pince : câble, boîtier, trois doigts
 U(h,cap(p,vec3(-.66,1.86,.05),vec3(.66,1.86,.05),.03),8);
 vec3 c=p-vec3(.1,1.72,.05);U(h,box(c-vec3(0,.12,0),vec3(.085,.05,.085),.025),11);U(h,cap(c,vec3(0,.1,0),vec3(0,-.02,0),.022),11);U(h,smax(length(c-vec3(0,-.06,0))-.085,-.1-c.y,.02),12);
 vec3 d=ronde(c,3.);U(h,smin(cap(d,vec3(0,-.07,.05),vec3(0,-.15,.16),.024),cap(d,vec3(0,-.15,.16),vec3(0,-.3,.09),.022),.02),11);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.8;
 if(m==1){return vec3(.85,.03,.09);}if(m==10){return vec3(.1,.62,.7);}if(m==3){return vec3(.04,.18,.62);}if(m==4){return vec3(1.,.5,.02);}if(m==9){g=1.;return vec3(.012,.01,.018);}
 if(m==11){g=1.8;return vec3(.8,.82,.86);}if(m==12){g=.9;return vec3(.95,.05,.12);}if(m==8){g=.6;return vec3(.92,.88,.78);}g=.3;
 if(m==2){return vec3(.5,.22,.07);}if(m==5){return vec3(.1,.6,.12);}if(m==6){return vec3(1.,.38,.5);}if(m==7){return vec3(1.,.72,.12);}return vec3(1);}
