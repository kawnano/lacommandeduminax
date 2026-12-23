// Le Chevalier, au début : une casserole sur la tête, une cuillère en bois, un couvercle pour bouclier.
const float TAILLE=1.1;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // corps : une tunique en toile de jute, serrée par une ficelle
 bottines(h,q,.14,.085,2,3,4);
 float c=smin(rc(p,vec3(0,.33,0),vec3(0,.62,0),.255,.17),cap(p,vec3(0,.6,0),vec3(0,.72,0),.15),.08);c=smax(c,.235+.012*sin(atan(p.x,p.z)*11.)-p.y,.03);U(h,c,5);
 U(h,length(vec2(length(p.xz)-.232,p.y-.42))-.022,6);U(h,cap(p,vec3(.05,.42,.235),vec3(.08,.3,.27),.018),6);U(h,cap(p,vec3(.05,.42,.235),vec3(.015,.29,.275),.018),6);
 // tête et regard
 float t=boule(p);U(h,t,41);U(h,ell(q-vec3(.53,.97,0),vec3(.06,.09,.06)),41);U(h,ell(p-vec3(0,.93,.49),vec3(.045,.036,.04)),41);
 minois(h,p,t,31,32,42,43);
 // la casserole : le fond en l'air, le manche derrière
 vec3 k=p-vec3(0,1.23,-.02);k.xy=rot(-.09)*k.xy;k.yz=rot(-.1)*k.yz;float r=length(k.xz);
 float ca=smax(smax(r-.53,abs(k.y-.16)-.2,.05),-smax(r-.49,k.y-.3,.04),.01);U(h,ca,44);U(h,length(vec2(r-.535,k.y+.03))-.024,44);
 U(h,rc(k,vec3(-.5,.14,-.12),vec3(-1.,.23,-.24),.05,.065),45);
 // bras droit : la cuillère brandie
 U(h,smin(os(p,vec3(-.2,.62,.02),vec3(-.4,.55,.1),vec3(-.5,.7,.24),.08,.075,.07),length(p-vec3(-.5,.73,.26))-.085,.03),11);
 U(h,cap(p,vec3(-.47,.55,.24),vec3(-.6,1.12,.34),.028),12);U(h,ell(p-vec3(-.63,1.24,.36),vec3(.095,.14,.05)),12);
 // bras gauche : le couvercle
 U(h,smin(os(p,vec3(.2,.62,.02),vec3(.38,.5,.12),vec3(.4,.5,.28),.08,.075,.07),length(p-vec3(.4,.5,.3))-.085,.03),21);
 vec3 s=p-vec3(.43,.5,.4);s.xz=rot(-.35)*s.xz;float d=length(s.xy);U(h,smax(length(s-vec3(0,0,-.35))-.45,-.01-s.z,.02),22);U(h,length(vec2(d-.29,s.z+.005))-.022,22);U(h,ell(s-vec3(0,0,.13),vec3(.055,.055,.045)),23);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41||m==11||m==21){g=.35;return vec3(.8,.47,.29);}if(m==2){return vec3(.2,.13,.08);}if(m==3){g=.6;return vec3(.2,.08,.035);}if(m==4){return vec3(.05,.03,.02);}
 if(m==5){g=.15;return vec3(.55,.38,.2);}if(m==6){g=.2;return vec3(.32,.17,.07);}if(m==43){g=.3;return vec3(.8,.22,.18);}
 if(m==44||m==22){g=1.75;return vec3(.62,.64,.68);}if(m==45||m==23){g=.8;return vec3(.03,.03,.035);}if(m==12){g=.4;return vec3(.56,.3,.12);}
 if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
