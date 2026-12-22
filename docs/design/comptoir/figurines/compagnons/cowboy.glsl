// Le Cow-boy : une moustache d'adulte, un lasso et une étoile de shérif.
const float TAILLE=1.1;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // bottes à éperons, jean
 bottines(h,q,.15,.105,5,9,8);U(h,smax(length((q-vec3(.145,.25,0)).xz)-.125,abs(p.y-.23)-.05,.03),9);U(h,length(vec2(length((q-vec3(.16,.13,-.17)).yz)-.035,q.x-.16))-.014,7);
 // chemise à carreaux, gilet ouvert, ceinture, étoile
 float c=smin(rc(p,vec3(0,.38,0),vec3(0,.58,0),.255,.2),rc(p,vec3(0,.58,0),vec3(0,.66,0),.2,.15),.05);U(h,c,4);U(h,pose(c,min(abs(mod(p.y,.1)-.05)-.008,abs(mod(p.x+.04,.08)-.04)-.007),.004),10);
 U(h,smax(c-.028,max(.115-.25*(p.y-.45)-q.x,.36-p.y)*step(-.05,p.z),.02),9);U(h,smax(c-.01,p.y-.31,.02),5);U(h,smax(c-.024,abs(p.y-.33)-.035,.012),8);U(h,ell(p-vec3(0,.33,.285),vec3(.065,.045,.025)),7);
 vec3 z=p-vec3(-.155,.53,.225);z.xz=rot(-.55)*z.xz;float an=atan(z.x,z.y);U(h,max(length(z.xy)-(.05+.016*cos(an*5.)),abs(z.z)-.02)*.7,7);
 // foulard
 U(h,length(vec2(length(p.xz-vec2(0,.0))-.2,p.y-.61))-.05,11);U(h,smax(ell(p-vec3(0,.52,.23),vec3(.12,.12,.05)),abs(p.x)*.8+.5-p.y-.06,.02),11);
 // bras : le lasso tourne
 U(h,os(p,vec3(-.2,.6,0),vec3(-.4,.48,.02),vec3(-.3,.36,.16),.088,.08,.075),4);U(h,length(p-vec3(-.28,.34,.2))-.08,1);
 U(h,os(p,vec3(.2,.6,0),vec3(.44,.52,.06),vec3(.58,.66,.18),.088,.08,.075),4);U(h,length(p-vec3(.63,.72,.22))-.083,1);
 vec3 l=p-vec3(.63,.72,.22);U(h,length(vec2(length(l.xy-vec2(.015,.33))-.2,l.z-.02*sin(atan(l.x,l.y)*3.)))-.022,2);U(h,cap(l,vec3(0,-.02,0),vec3(.015,.13,0),.024),2);U(h,rc(l,vec3(0,0,0),vec3(-.02,-.3,.04),.022,.02),2);U(h,cap(l,vec3(-.02,-.3,.04),vec3(.06,-.36,.02),.02),2);
 // tête, favoris, moustache
 float t=boule(p);t=smin(t,ell(q-vec3(.535,.97,-.02),vec3(.06,.085,.06)),.03);U(h,t,1);frimousse(h,p,t,3,12,6);U(h,ell(p-vec3(0,.955,.49),vec3(.055,.045,.045)),1);
 vec3 e=q-vec3(.2,1.13,.42);e.xy=rot(.2)*e.xy;U(h,ell(e,vec3(.085,.026,.035)),8);
 U(h,smin(ell(q-vec3(.075,.885,.475),vec3(.1,.047,.045)),rc(q,vec3(.13,.88,.465),vec3(.235,.925,.42),.034,.012),.03),8);
 U(h,smax(ell(p-vec3(0,1.05,-.04),vec3(.575,.51,.51)),max(p.z-.12-.5*max(p.y-1.12,0.)*3.,.82-p.y),.05),8);
 // grand chapeau aux bords relevés
 vec3 o=p-vec3(0,1.33,-.02);float k=length(o.xz/vec2(1.,.8)),y=o.y-.2*smoothstep(.35,.85,abs(o.x))+.03;U(h,smax(k-.82,abs(y)-.032,.03)*.6,14);U(h,length(vec2(k-.82,y))*.6-.022,8);
 float cr=smax(ell(o-vec3(0,.14,0),vec3(.42,.36,.38)),-(ell(o-vec3(0,.56,.05),vec3(.09,.15,.42))),.09);U(h,cr,14);U(h,smax(cr-.016,abs(o.y-.075)-.045,.012),4);U(h,smax(length(vec2(o.x,o.y-.08))-.05,abs(o.z-.4)-.02,.01),7);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){g=.35;return vec3(.78,.46,.3);}if(m==2){return vec3(.72,.5,.24);}if(m==3){g=1.;return vec3(.008,.007,.012);}if(m==4){return vec3(.66,.05,.045);}if(m==5){return vec3(.05,.12,.3);}if(m==6){g=.3;return vec3(.82,.23,.17);}if(m==7){g=1.75;return vec3(.95,.66,.2);}if(m==8){return vec3(.07,.03,.013);}if(m==9){g=.4;return vec3(.34,.17,.065);}if(m==10){return vec3(.84,.8,.7);}if(m==14){g=-.5;return vec3(.3,.15,.055);}if(m==11){return vec3(.8,.48,.05);}return vec3(.85,.84,.8);}
