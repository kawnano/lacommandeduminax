// Le Génie (secret) : il sort de sa lampe, les bras croisés, en attendant qu'on se décide.
const float TAILLE=.96;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // la lampe : panse, pied, bec, anse, bord perlé
 if(p.y>.8)U(h,p.y-.5,5);else{vec3 l=p-vec3(0,.19,0);float r=length(l.xz);float a=ell(l,vec3(.36,.15,.27));a=smin(a,rc(l,vec3(.2,-.02,.02),vec3(.52,.05,.04),.105,.06),.08);a=smin(a,rc(l,vec3(.52,.05,.04),vec3(.68,.17,.05),.06,.045),.05);a=smin(a,smax(length(l.xz/vec2(1.,.85))-.2,abs(l.y+.145)-.045,.03),.05);
 a=smax(a,-ell(l-vec3(.7,.215,.05),vec3(.032,.06,.032)),.01);U(h,a*.85,5);
 {vec3 k=l-vec3(-.42,.04,0);U(h,length(vec2(length(k.xy*vec2(.95,1.05))-.135,k.z))-.034,6);U(h,length(l-vec3(-.45,.2,0))-.05,7);}
 U(h,length(vec2(length(l.xz/vec2(1.,.85))-.2,l.y+.17))-.028,6);U(h,length(vec2(length(l.xz)-.165,l.y-.128))-.032,6);
 vec3 b=l;b.z/=.78;b=ronde(b,14.);U(h,(length(vec3(b.x,b.y,b.z)-vec3(0,.0,.352))-.03)*.8,7);}
 // la volute de fumée : elle serpente hors de la lampe et s'élargit jusqu'au torse
 {float o=cap(p,vec3(0,.36,0),vec3(0,.85,0),.4);if(o>.12)U(h,o,71);else{float s=1e3;vec3 a=vec3(0,.28,0);for(int i=1;i<12;i++){float f=float(i)/11.;vec3 b=vec3(.2*sin(f*8.5)*(1.-f*f),.28+.68*f,.1*sin(f*8.5+1.6)*(1.-f));float r0=f-.0909;s=smin(s,rc(p,a,b,.055+.155*r0*r0,.055+.155*f*f),.02);a=b;}U(h,s*.85,71);
 // des petits nuages au ras de la lampe
 float n=smin(ell(p-vec3(.15,.355,.1),vec3(.11,.075,.09)),ell(p-vec3(.25,.35,.03),vec3(.07,.055,.07)),.03);n=min(n,smin(ell(p-vec3(-.15,.36,.07),vec3(.11,.08,.1)),ell(p-vec3(-.25,.355,0),vec3(.07,.055,.07)),.03));n=min(n,ell(p-vec3(0,.35,-.14),vec3(.14,.075,.09)));n=min(n,length(p-vec3(.24,.62,.03))-.06);n=min(n,length(p-vec3(-.24,.76,.05))-.045);n=min(n,length(p-vec3(-.3,.86,.04))-.028);U(h,n,72);}}
 // le génie flotte au-dessus
 p.y-=.44;q.y-=.44;
 U(h,smin(ell(p-vec3(0,.52,0),vec3(.225,.13,.21)),rc(p,vec3(0,.56,0),vec3(0,.72,0),.23,.17),.05),71);
 // gilet violet bordé d'or, ceinture
 {float c=rc(p,vec3(0,.56,0),vec3(0,.72,0),.23,.17);U(h,smax(c-.02,max(.085+.45*(p.y-.5)-abs(p.x)+step(p.z,0.)*-1.,.5-p.y),.015),73);U(h,length(vec2(length(p.xz)-.225,(p.y-.49)*.75))-.038,74);U(h,ell(p-vec3(0,.49,.265),vec3(.06,.055,.035)),75);}
 // bras croisés, bracelets d'or
 U(h,os(p,vec3(-.21,.66,.02),vec3(-.44,.52,.14),vec3(-.04,.56,.36),.095,.085,.075),11);U(h,ell(p-vec3(.06,.585,.36),vec3(.1,.075,.075)),11);U(h,smax(cap(p,vec3(-.44,.52,.14),vec3(-.04,.56,.36),.098),abs(dot(p-vec3(-.17,.547,.29),normalize(vec3(.4,.04,.22))))-.035,.015),12);
 U(h,os(p,vec3(.21,.66,.02),vec3(.45,.5,.14),vec3(.08,.46,.36),.095,.085,.075),21);U(h,smax(cap(p,vec3(.45,.5,.14),vec3(.08,.46,.36),.098),abs(dot(p-vec3(.23,.476,.27),normalize(vec3(-.37,-.04,.22))))-.035,.015),22);U(h,ell(p-vec3(-.02,.465,.39),vec3(.1,.07,.07)),21);
 // tête, oreilles pointues, boucle d'or
 float t=boule(p);t=smin(t,rc(q,vec3(.5,.98,-.02),vec3(.7,1.1,-.06),.075,.022),.04);U(h,t,41);U(h,ell(p-vec3(0,.94,.49),vec3(.05,.042,.045)),41);U(h,anneau((p-vec3(-.575,.84,.0)).zyx,.055,.018),49);
 yeux(h,p,.2,.99,.415,1.4,31,32);U(h,max(pose(t,length((q.xy-vec2(.335,.88))/vec2(1.25,1.))-.052,.004),-p.z),43);
 {vec2 s=p.xy-vec2(.02,.875);s=rot(-.12)*s;U(h,sourire(vec3(s,p.z),t,vec2(0,.0),.09,.015,.03),42);}
 // sourcils levés, l'un plus haut
 {vec3 e=q-vec3(.2,p.x>0.?1.165:1.135,.44);e.xy=rot(-.12)*e.xy;e.y+=2.6*e.x*e.x;U(h,ell(e,vec3(.09,.026,.035)),44);}
 // barbiche en volute
 U(h,smin(rc(p,vec3(0,.725,.42),vec3(.0,.66,.49),.045,.036),rc(p,vec3(0,.66,.49),vec3(.05,.61,.54),.036,.014),.03),44);
 // turban : bourrelets enroulés, joyau et plume
 {vec3 k=p-vec3(0,1.33,-.03);k.yz=rot(.12)*k.yz;float d=ell(k-vec3(0,.1,0),vec3(.5,.33,.47));U(h,d,45);
 for(int i=0;i<3;i++){float f=float(i);vec3 a=k-vec3(0,.02+.11*f,0);a.xy=rot(i==1?-.2:.2)*a.xy;U(h,length(vec2(length(a.xz/vec2(1.06,1.))-(.47-.05*f*f),a.y))-.095+.008*f,i==1?46:45);}
 U(h,ell(k-vec3(0,.42,0),vec3(.13,.1,.13)),46);
 vec3 j=k-vec3(0,.1,.55);U(h,ell(j,vec3(.105,.125,.05)),49);U(h,ell(j-vec3(0,0,.035),vec3(.07,.088,.045)),47);
 vec3 f=k-vec3(0,.2,.5);f.yz=rot(-.35)*f.yz;f.x-=.5*f.y*f.y;U(h,ell(f-vec3(0,.23,0),vec3(.085,.24,.035))*.8,48);U(h,cap(f,vec3(0,0,.01),vec3(0,.4,.03),.014)*.8,49);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==71||m==41||m==11||m==21){g=.55;return vec3(.02,.42,.5);}if(m==72){g=.5;return vec3(.16,.68,.72);}if(m==5){g=1.7;return vec3(.95,.62,.17);}if(m==6||m==12||m==22||m==49||m==75){g=1.75;return vec3(.98,.76,.36);}if(m==7||m==47){g=.95;return vec3(.75,.02,.12);}
 if(m==73){g=.4;return vec3(.24,.04,.38);}if(m==74){g=.4;return vec3(.8,.12,.2);}if(m==43){g=.3;return vec3(.75,.28,.42);}if(m==44){g=.5;return vec3(.02,.05,.13);}if(m==45){g=.35;return vec3(.9,.85,.76);}if(m==46){g=.35;return vec3(.32,.06,.48);}if(m==48){g=.4;return vec3(.85,.16,.32);}
 if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
