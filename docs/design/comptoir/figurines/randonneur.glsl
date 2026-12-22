// Randonneur, le randonneur à l'allure de viking, et Compagnon, sa toute petite IA qui le suit partout
H compagnon(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 U(h,smax(ell(q-vec3(.15,.12,.06),vec3(.135,.125,.2)),-p.y+.004,.03),5);U(h,cap(q,vec3(.15,.16,0),vec3(.13,.42,0),.065),4);U(h,length(vec2(length((q-vec3(.145,.25,0)).xz)-.07,p.y-.25))-.026,5);
 // robe, cœur
 float an=atan(p.x,p.z);float ro=length(p.xz)-mix(.42,.17,smoothstep(.34,.98,p.y))-.012*sin(an*10.)*smoothstep(.8,.34,p.y);ro=smax(ro,max(p.y-.98,.35-p.y),.05);U(h,ro*.75,7);
 vec3 c=p-vec3(0,.7,.3);c.yz=rot(.42)*c.yz;vec2 k=vec2(abs(c.x),c.y+.09)/.17;float co=k.x+k.y>1.?length(k-vec2(.25,.75))-.353553:min(length(k-vec2(0,1)),length(k-.5*max(k.x+k.y,0.)))*sign(k.x-k.y);U(h,smax(co*.17,abs(c.z-.01)-.035,.02)*.8,12);
 // bras
 U(h,os(p,vec3(-.2,.9,0),vec3(-.42,.72,.06),vec3(-.34,.56,.24),.065,.06,.055),4);U(h,length(p-vec3(-.32,.54,.28))-.085,4);
 U(h,os(p,vec3(.2,.9,0),vec3(.46,.82,.08),vec3(.68,1.0,.26),.065,.06,.055),4);U(h,length(p-vec3(.69,1.05,.3))-.09,4);
 // maillet
 vec3 m=p-vec3(.69,1.05,.3);m.xy=rot(.12)*m.xy;U(h,cap(m,vec3(0,-.22,0),vec3(0,.6,0),.032),9);vec3 t=m-vec3(0,.72,0);t.xz=rot(.55)*t.xz;U(h,smax(length(t.yz)-.155,abs(t.x)-.17,.04),6);U(h,smax(length(t.yz)-.175,abs(abs(t.x)-.17)-.045,.03),8);
 // tête : un vieil écran
 float te=box(p-vec3(0,1.45,0),vec3(.47,.4,.33),.15);U(h,te,4);float ec=box(p-vec3(0,1.42,.3),vec3(.375,.275,.06),.055);U(h,ec,11);
 vec3 y=q-vec3(.17,1.45,.362);U(h,min(cap(y,vec3(.065,.07,0),vec3(-.055,0,0),.02),cap(y,vec3(.065,-.07,0),vec3(-.055,0,0),.02)),10);
 vec2 s=p.xy-vec2(0,1.215);U(h,max(length(vec2(length(s)-.085,p.z-.362))-.016,.035-s.y)*.9,10);
 
 // cheveux et antenne
 float ch=box(p-vec3(0,1.49,-.03),vec3(.52,.42,.375),.17);float fr=1.665+.05*abs(sin(p.x*8.+.9))-.5*smoothstep(.12,-.1,p.z);ch=smax(ch,fr-p.y,.04);U(h,ch*.85,5);U(h,smin(rc(q,vec3(.46,1.74,.05),vec3(.56,1.36,.02),.1,.1),rc(q,vec3(.56,1.36,.02),vec3(.6,1.06,.08),.1,.03),.04),5);
 U(h,cap(p,vec3(0,1.9,0),vec3(.02,2.08,0),.018),9);U(h,length(p-vec3(.02,2.13,0))-.065,8);
 return h;}
vec3 compagnonMat(int m,vec3 p,out float g){g=.5;
 if(m==4){g=.55;return vec3(.17,.072,.04);}if(m==5){g=.5;return vec3(.13,.04,.24);}if(m==6){g=.5;return vec3(.75,.42,.05);}if(m==7){g=.3;return vec3(.66,.045,.06);}if(m==8){g=.8;return vec3(.7,.035,.04);}if(m==9){g=.6;return vec3(.25,.12,.05);}
 if(m==10){g=.2;return vec3(.35,.95,1.);}if(m==12){g=.7;return vec3(.82,.81,.77);}g=1.;return vec3(.006,.01,.022);}
const vec3 HP=vec3(-.72,1.09,.22);const float HE=.33;vec3 versCompagnon(vec3 p){p=(p-HP)/HE;p.xz=rot(-.35)*p.xz;return p;}
// Sur les portraits (tête seule), le compagnon vole à côté de la tête, maillet levé : FP sa place, FE sa taille, FI son inclinaison.
const vec3 FP=vec3(-.58,1.58,.46);const float FE=.3;const float FI=-.3;vec3 versFee(vec3 p){p=(p-FP)/FE;p.xz=rot(-.35)*p.xz;p.xy=rot(FI)*p.xy;return p;}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 vec3 f=vec3(.2,.13,.08);float bo=smin(smax(ell(q-f,vec3(.18,.145,.27)),-p.y+.004,.03),cap(q,vec3(.19,.16,0),vec3(.18,.3,0),.13),.06);U(h,bo,5);U(h,semelle(q,f+vec3(0,.01,0)),9);U(h,length(vec2(length((q-vec3(.18,.36,0)).xz)-.115,p.y-.35))-.04,6);
 U(h,cap(q,vec3(.175,.36,0),vec3(.16,.5,0),.1),1);U(h,smin(cap(q,vec3(.17,.5,0),vec3(.15,.6,0),.15),ell(p-vec3(0,.58,0),vec3(.31,.13,.26)),.06),4);
 // veste, bretelles
 float ve=rc(p,vec3(0,.66,0),vec3(0,.88,0),.325,.26);ve=smax(ve,.52-p.y,.04);U(h,ve,3);U(h,length(vec2(length(p.xz)-.235,(p.y-1.0)*.8))-.07,3);
 U(h,smax(max(abs(q.x-.19)-.04,abs(ve)-.026),-p.z-.1,.02)*.8,7);U(h,max(abs(p.x)-.008,abs(ve)-.012),9);
 float fo=length(vec2(length(p.xz*vec2(.86,1.))-.3,(p.y-.97-.04*p.z)*.95))-.125;U(h,(fo+poil(p)*1.5)*.7,14);U(h,ell(p-vec3(0,.9,.4),vec3(.055,.055,.03)),15);
 // sac à dos et tapis
 vec3 s=p-vec3(0,.8,-.42);U(h,box(s,vec3(.36,.36,.2),.12),8);U(h,box(s-vec3(0,-.12,-.18),vec3(.22,.16,.08),.06),8);U(h,max(abs(abs(p.x)-.2)-.03,box(s,vec3(.37,.37,.21),.12)),7);
 vec3 r=p-vec3(0,1.2,-.42);float ro=smax(length(r.yz)-.135,abs(r.x)-.5,.03);U(h,ro,7);U(h,max(length(r.yz)-.145,abs(abs(r.x)-.22)-.025),5);
 // bras : le bâton et la carte
 U(h,os(p,vec3(.28,.9,0),vec3(.5,.74,.1),vec3(.56,.86,.3),.11,.1,.085),3);U(h,ell(p-vec3(.57,.91,.36),vec3(.1,.09,.09)),1);U(h,cap(p,vec3(.6,.02,.3),vec3(.56,1.5,.34),.026),5);U(h,length(p-vec3(.56,1.5,.34))-.045,5);
 U(h,os(p,vec3(-.28,.9,0),vec3(-.46,.68,.14),vec3(-.28,.64,.38),.11,.1,.085),3);U(h,ell(p-vec3(-.23,.64,.43),vec3(.1,.085,.085)),1);
 vec3 w=p-vec3(-.3,.58,.56);w.xz=rot(-.22)*w.xz;w.z+=.35*dot(w.xy,w.xy);U(h,smax(length(w.xy)-.27,abs(w.z)-.022,.012)*.8,10);U(h,length(vec2(length(w.xy)-.27,w.z))-.028,15);U(h,ell(w-vec3(0,0,.02),vec3(.08,.08,.06)),15);
 // fer de hache au bout du bâton
 vec3 x=p-vec3(.565,1.36,.335);x.xz=rot(-.35)*x.xz;float fe=max(abs(x.y+.02)-.05-.55*max(x.x-.02,0.)*max(x.x,0.)*4.,max(-x.x-.05,length(x.xy-vec2(-.06,0))-.29));fe=smax(fe,abs(x.z)-.032+.07*max(x.x,0.),.01);U(h,fe*.6,16);
 // Compagnon
 vec3 hp=versCompagnon(p);float hb=length(hp-vec3(.1,1.1,0))-1.35;if(hb>.1)U(h,hb*HE,0);else{H a=compagnon(hp);U(h,a.d*HE,a.m+30);}
 //@tete
 // tête chauve, couronne de cheveux
 float te=ell(p-vec3(0,1.42,0),vec3(.48,.47,.45));te=smin(te,ell(q-vec3(.2,1.25,.18),vec3(.2,.16,.2)),.12);U(h,te,1);U(h,ell(q-vec3(.49,1.38,0),vec3(.07,.105,.075)),1);
 float cv=ell(p-vec3(0,1.42,-.03),vec3(.51,.49,.475));cv=smax(cv,max(p.y-1.56-.05*sin(p.z*8.),1.2-p.y),.04);cv=smax(cv,p.z-.06,.04);cv+=.008*sin(atan(p.x,p.z)*40.);U(h,cv*.7,2);
 // la mèche, qui se soulève
 float me=length(p-vec3(0,1.62,.1))-.72;if(me<.06){me=1e3;for(int i=0;i<5;i++){float k=float(i),z=-.12+.1*k;vec3 a0=vec3(0);float R=.485-.02*abs(k-1.5);for(int n=0;n<9;n++){float t=float(n)/8.,w=mix(-1.25,.62,t);vec3 a1=vec3(sin(w)*R,1.43+cos(w)*(R+.02)-.018*k,z+.07*sin(t*3.+k*.5));if(t>.8)a1+=vec3(.07,.13,.03)*(t-.8)*5.*(.6+.15*k);if(n>0)me=min(me,rc(p,a0,a1,mix(.052,.062,sin(t*2.6)),n==8?.012:mix(.054,.062,sin(t*2.8))));a0=a1;}}}U(h,(me+.004*sin(p.z*60.))*.8,2);
 // visage et lunettes
 yeux(h,p,.18,1.4,.41,.95,11,12);for(int i=0;i<1;i++){U(h,anneau(q-vec3(.18,1.4,.475),.125,.0165),9);}U(h,cap(q,vec3(0,1.415,.5),vec3(.06,1.41,.49),.014),9);U(h,cap(q,vec3(.3,1.41,.46),vec3(.48,1.42,.06),.013),9);
#ifdef PORTRAIT
 vec3 fp=versFee(p);float fb=length(fp-vec3(.1,1.1,0))-1.4;if(fb>.1)U(h,fb*FE,0);else{H a=compagnon(fp);U(h,a.d*FE,a.m+30);}
#endif
 U(h,rc(p,vec3(.09,1.555,.43),vec3(.28,1.615,.345),.028,.018),2);U(h,rc(p,vec3(-.09,1.55,.43),vec3(-.28,1.58,.35),.028,.018),2);U(h,ell(p-vec3(0,1.3,.455),vec3(.06,.05,.055)),1);U(h,sourire(p,te,vec2(.02,1.27),.1,.014,.05),13);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.55;if(m>=30)return compagnonMat(m-30,versCompagnon(p),g);if(m==14){g=.12;return vec3(.36,.22,.12);}if(m==15){g=.9;return vec3(.72,.36,.045);}if(m==16){g=.9;return vec3(.42,.46,.5);}
 if(m==1){g=p.y>1.6?.9:.55;return vec3(.72,.42,.27);}if(m==2){g=.6;return vec3(.028,.014,.009);}if(m==3){g=.25;return vec3(.06,.2,.09);}if(m==4){g=.2;return vec3(.42,.3,.16);}
 if(m==5){g=.4;return vec3(.2,.085,.035);}if(m==6){g=.2;return vec3(.8,.77,.7);}if(m==7){g=.35;return vec3(.74,.38,.05);}if(m==8){g=.3;return vec3(.55,.07,.03);}if(m==9){g=.7;return vec3(.02);}
 if(m==10){g=.3;vec2 c=(p-vec3(-.3,.58,.56)).xy;float a=atan(c.x,c.y);return sin(a*4.)>0.?vec3(.62,.05,.035):vec3(.83,.8,.72);}
 if(m==13)return vec3(.16,.04,.025);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
