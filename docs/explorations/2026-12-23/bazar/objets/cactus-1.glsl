// Le Cactus, au début : une graine qui vient de germer, les mains sur le bord de son pot.
const float TAILLE=1.05;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // deux petits pieds qui sortent du pot
 U(h,smax(ell(q-vec3(.15,.1,.09),vec3(.12,.11,.18)),-q.y+.004,.03),1);U(h,cap(q,vec3(.14,.1,.01),vec3(.13,.24,0),.07),1);
 // le pot en terre cuite, un peu ébréché, et sa terre bombée
 float r=length(p.xz);float po=smax(r-mix(.3,.41,smoothstep(.17,.55,p.y)),abs(p.y-.36)-.19,.05)*.9;U(h,po,2);
 float bo=smax(r-.465,abs(p.y-.54)-.075,.045);bo=smax(bo,-(r-.39),.02);bo=smax(bo,-(length(p-vec3(.3,.64,.36))-.085),.02);U(h,bo,3);
 {float t=ell(p-vec3(0,.53,0),vec3(.41,.11,.41));U(h,t,4);for(int i=0;i<7;i++){float a=float(i)*2.4+.5;U(h,length(p-vec3(.33*sin(a),.6,.33*cos(a)))-.045-.012*sin(a*3.),4);}}
 // la graine : ronde en bas, pointue en haut
 vec3 c=p-vec3(0,.98,0);float t=smin(ell(c,vec3(.48,.44,.44)),rc(c,vec3(0,.2,0),vec3(0,.52,-.01),.3,.09),.18);U(h,t,41);
 minois(h,p,t+.0,31,32,42,43);
 // l'écorce fendue : une coque de châtaigne, au bord cassé en dents rondes
 {float a=atan(p.x,c.y+.05);float bd=c.z-.1-.55*max(c.y-.1,0.)-.055*sin(a*9.)*smoothstep(.1,.3,length(p.xy-vec2(0,.93)));float s=smax(t-.032,bd,.025);U(h,s*.85,44);
 vec3 l=c-vec3(-.2,.2,-.38);U(h,max(pose(t,length((l.xy)/vec2(1.,1.4))-.07,.045),c.z),45);l=c-vec3(.2,-.05,-.38);U(h,max(pose(t,length((l.xy)/vec2(1.,1.4))-.095,.045),c.z),45);l=c-vec3(-.13,-.2,-.38);U(h,max(pose(t,length((l.xy)/vec2(1.,1.3))-.05,.045),c.z),45);}
 // la pousse : une tige et deux feuilles rondes
 U(h,os(p,vec3(0,1.44,-.01),vec3(.03,1.6,0),vec3(-.01,1.72,.02),.05,.038,.034),46);
 {vec3 l=p-vec3(.0,1.72,.02);l.yz=rot(.75)*l.yz;l.xy=rot(.3)*l.xy;l.y-=.35*l.x*l.x;float f=ell(l-vec3(.2,.0,0),vec3(.21,.045,.14));U(h,f*.85,47);U(h,smax(f-.008,max(abs(l.z)-.012,.05-l.x),.006)*.85,46);
 l=p-vec3(.0,1.72,.02);l.x=-l.x;l.yz=rot(.65)*l.yz;l.xy=rot(.5)*l.xy;l.y-=.35*l.x*l.x;f=ell(l-vec3(.16,.0,0),vec3(.17,.042,.115));U(h,f*.85,47);U(h,smax(f-.008,max(abs(l.z)-.012,.05-l.x),.006)*.85,46);}
 // les bras : deux petites pousses, l'une tient le bord, l'autre fait coucou
 U(h,smin(os(p,vec3(.34,.76,.12),vec3(.5,.74,.2),vec3(.42,.65,.42),.075,.07,.065),length(p-vec3(.41,.64,.45))-.078,.03),21);
 U(h,smin(os(p,vec3(-.36,.78,.06),vec3(-.6,.8,.1),vec3(-.7,1.,.16),.075,.07,.065),length(p-vec3(-.71,1.03,.17))-.082,.03),11);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41){g=.45;return vec3(.86,.6,.3);}if(m==44){g=.5;return vec3(.3,.09,.03);}if(m==45){g=.5;return vec3(.5,.2,.07);}if(m==11||m==21||m==1||m==46){g=.45;return vec3(.24,.55,.1);}if(m==47){g=.5;return vec3(.12,.46,.08);}
 if(m==2){g=.35;return vec3(.68,.22,.08);}if(m==3){g=.4;return vec3(.78,.29,.12);}if(m==4){g=.1;return vec3(.1,.045,.022);}if(m==43){g=.3;return vec3(.86,.24,.14);}
 if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
