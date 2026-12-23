// Le Yéti, au début : une boule de neige qui a deux yeux, deux pieds et une brindille.
const float TAILLE=1.05;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // les pieds bleus
 U(h,smax(ell(q-vec3(.2,.1,.13),vec3(.15,.12,.2)),-q.y+.004,.03),1);for(int i=0;i<3;i++)U(h,ell(q-vec3(.125+.072*float(i),.075,.305-.022*abs(float(i)-1.)),vec3(.042,.05,.05)),1);
 // la boule, tassée à la main : quelques creux et bosses larges
 vec3 c=p-vec3(0,.76,0);float t=ell(c,vec3(.62,.62,.6));
 t=smin(t,ell(c-vec3(-.2,.36,-.12),vec3(.27,.22,.27)),.14);t=smin(t,ell(c-vec3(.35,-.1,-.14),vec3(.27,.27,.29)),.14);t=smin(t,ell(c-vec3(-.3,-.26,-.18),vec3(.26,.25,.28)),.14);
 // le visage bleu apparaît dans un trou de neige
 {float v=length((p.xy-vec2(0,.73))/vec2(1.45,1.))-.25;v=min(v,length((q.xy-vec2(.17,.78))/vec2(1.,1.))-.235);h.d=1e3;t=smax(t,-max(v,-p.z+.05),.06);U(h,t*.85,41);
 float b=ell(c,vec3(.6,.57,.555));U(h,max(b,-p.z),44);
 yeux(h,p,.2,.79,.485,1.5,31,32);U(h,sourire(p,b,vec2(0,.68),.06,.015,.018),42);U(h,rc(p,vec3(.035,.615,.545),vec3(.035,.65,.55),.02,.013),46);U(h,max(pose(b,length((q.xy-vec2(.345,.67))/vec2(1.2,1.))-.048,.005),-p.z),43);}
 U(h,smax(ell(q-vec3(.2,.1,.13),vec3(.15,.12,.2)),-q.y+.004,.03),1);for(int i=0;i<3;i++)U(h,ell(q-vec3(.125+.072*float(i),.075,.305-.022*abs(float(i)-1.)),vec3(.042,.05,.05)),1);
 // la brindille, sa feuille, et un petit tas de neige dessus
 {vec3 o=vec3(.1,1.3,.02);U(h,smin(rc(p,o,o+vec3(.07,.26,.02),.034,.028),smin(rc(p,o+vec3(.07,.26,.02),o+vec3(.02,.44,.04),.028,.022),rc(p,o+vec3(.07,.25,.02),o+vec3(.24,.4,.05),.026,.02),.02),.02),47);
 vec3 l=p-o-vec3(-.03,.47,.05);l.xy=rot(.5)*l.xy;l.yz=rot(-.5)*l.yz;l.y-=.8*l.x*l.x;U(h,ell(l-vec3(-.1,0,0),vec3(.13,.028,.075))*.9,48);
 U(h,ell(p-o-vec3(.255,.42,.055),vec3(.07,.055,.065)),49);U(h,ell(p-o,vec3(.11,.05,.1)),49);}
 // deux bras minuscules en brindille, avec des moufles
 U(h,cap(p,vec3(-.54,.7,.12),vec3(-.8,.86,.18),.028),11);U(h,smin(length(p-vec3(-.86,.92,.2))-.092,cap(p,vec3(-.8,.95,.25),vec3(-.74,1.01,.27),.036),.03),12);U(h,length(vec2(dot(p-vec3(-.79,.855,.18),normalize(vec3(-.26,.16,.06))),length(cross(p-vec3(-.79,.855,.18),normalize(vec3(-.26,.16,.06))))-.05))-.028,13);
 U(h,cap(p,vec3(.56,.68,.12),vec3(.8,.6,.22),.028),21);U(h,smin(length(p-vec3(.87,.575,.25))-.092,cap(p,vec3(.84,.62,.31),vec3(.8,.69,.34),.036),.03),22);U(h,length(vec2(dot(p-vec3(.8,.6,.22),normalize(vec3(.24,-.08,.1))),length(cross(p-vec3(.8,.6,.22),normalize(vec3(.24,-.08,.1))))-.05))-.028,23);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41||m==49){g=.25;return vec3(.86,.89,.93);}if(m==1||m==44){g=.45;return vec3(.2,.52,.8);}if(m==46){g=.6;return vec3(.92,.9,.84);}if(m==43){g=.3;return vec3(.82,.32,.42);}
 if(m==47||m==11||m==21){g=.3;return vec3(.24,.11,.045);}if(m==48){g=.5;return vec3(.75,.3,.03);}if(m==12||m==22){g=.3;return vec3(.82,.07,.06);}if(m==13||m==23){g=.3;return vec3(.92,.86,.74);}
 if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
