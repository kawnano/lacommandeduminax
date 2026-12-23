// La Momie : mal emballée, un œil plus gros que l'autre, et une chauve-souris qui l'a prise pour un perchoir.
const float TAILLE=1.1;
// Des bandelettes larges, de travers : chacune est un vrai bourrelet.
float tours(vec3 p,float d,float pas,float inc,float o){float y=p.y+inc*p.x+.02*sin(p.z*5.+o)+o,v=abs(mod(y,pas)-pas*.5)/pas;return d-.024*(1.-smoothstep(.27,.42,v));}
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // jambes et pieds emmaillotés
 {float f=smin(smax(ell(q-vec3(.16,.115,.06),vec3(.135,.125,.2)),-q.y+.004,.03),cap(q,vec3(.15,.14,0),vec3(.14,.34,0),.105),.04);U(h,tours(vec3(p.x,p.y-.75*p.z,p.z),f,.12,.25,.03)*.8,1);U(h,f-.006,2);}
 // corps
 float c=rc(p,vec3(0,.38,0),vec3(0,.62,0),.27,.19);U(h,tours(p,c,.105,-.22,.03)*.8,1);U(h,c-.002,2);
 // bandelettes qui pendent
 {vec3 a=p-vec3(-.15,.36,.27);float x=clamp(-a.y,0.,.27);U(h,box(vec3(a.x+.03*sin(x*14.),a.y+x,a.z-.05*x-.02*sin(x*12.)),vec3(.042,.012,.013),.01)*.65,3);
 a=p-vec3(.2,.45,-.2);x=clamp(-a.y,0.,.34);U(h,box(vec3(a.x-.1*x-.03*sin(x*12.),a.y+x,a.z+.25*x),vec3(.045,.012,.013),.01)*.65,3);}
 // bras tendus devant, comme il se doit
 {float b=os(p,vec3(-.2,.62,.02),vec3(-.42,.6,.12),vec3(-.44,.68,.42),.1,.09,.085);b=smin(b,length(p-vec3(-.44,.7,.48))-.1,.03);float u=dot(p,vec3(-.1,.15,1.));U(h,(b-.022*(1.-smoothstep(.3,.5,abs(mod(u,.1)-.05)/.1)))*.8,11);U(h,b-.003,12);
 for(int i=0;i<3;i++)U(h,cap(p,vec3(-.5+.06*float(i),.73,.53),vec3(-.505+.065*float(i),.67,.61),.04),12);
 vec3 a=p-vec3(-.45,.62,.38);float x=clamp(-a.y,0.,.36);U(h,box(vec3(a.x+.05*sin(x*10.),a.y+x,a.z-.03*sin(x*13.)),vec3(.013,.012,.045),.01)*.65,13);}
 {float b=os(p,vec3(.2,.6,.02),vec3(.43,.54,.12),vec3(.43,.52,.42),.1,.09,.085);b=smin(b,length(p-vec3(.43,.52,.48))-.1,.03);float u=dot(p,vec3(.1,-.12,1.));U(h,(b-.022*(1.-smoothstep(.3,.5,abs(mod(u,.1)-.05)/.1)))*.8,21);U(h,b-.003,22);for(int i=0;i<3;i++)U(h,cap(p,vec3(.37+.06*float(i),.54,.53),vec3(.365+.065*float(i),.47,.6),.04),22);
 vec3 a=p-vec3(.46,.46,.34);float x=clamp(-a.y,0.,.22);U(h,box(vec3(a.x-.03*sin(x*12.),a.y+x,a.z),vec3(.013,.012,.042),.01)*.65,23);}
 // tête bandée, une fente de travers sur le regard
 float t=boule(p),ta=tours(vec3(p.x,p.y,p.z),t,.135,.16,.02);{vec3 e=p-vec3(.01,1.0,.4);e.xy=rot(-.12)*e.xy;float v=box(e,vec3(.42,.165,.4),.15);U(h,smax(smax(t-.045,-v,.03),-1.,.01),42);U(h,smax(ta-.03,-v,.03)*.8,41);U(h,t,43);}
 // un petit œil malicieux, un gros œil rond
 {vec3 e=p-vec3(-.2,1.0,.43);U(h,ell(e,vec3(.062,.078,.05)),31);U(h,length(e-vec3(.022,.032,.045))-.017,32);
 e=p-vec3(.17,1.02,.4);U(h,ell(e,vec3(.158,.165,.09)),33);U(h,ell(e-vec3(-.012,-.005,.068),vec3(.088,.1,.045)),31);U(h,length(e-vec3(.025,.045,.108))-.027,32);}
 U(h,max(pose(t-.045,length((p.xy-vec2(-.0,.775))/vec2(2.6,1.))-.026,.012),-p.z),44);U(h,rc(p,vec3(.035,.785,.475),vec3(.036,.735,.485),.022,.014),45);
 // le bout qui dépasse sur la tête
 {vec3 a=p-vec3(-.3,1.42,.05);float x=clamp(-a.x,0.,.34);U(h,box(vec3(a.x+x,a.y-.16*sin(x*8.)+.35*x,a.z+.1*x),vec3(.017,.017,.06),.014)*.6,46);}
 // la chauve-souris endormie dessus, ailes repliées en éventail
 {vec3 b=p-vec3(.14,1.6,.06);b.xy=rot(-.12)*b.xy;float o=length(b)-.5;if(o>.12)U(h,o,71);else{vec3 a=vec3(abs(b.x),b.yz);float k=smin(ell(b,vec3(.15,.145,.135)),ell(b-vec3(0,.02,.03),vec3(.14,.12,.12)),.03);U(h,k,71);
 U(h,rc(a,vec3(.075,.1,0),vec3(.115,.225,.0),.055,.014),71);U(h,rc(a,vec3(.077,.11,.028),vec3(.108,.19,.016),.03,.008),73);
 U(h,ell(a-vec3(.055,.02,.125),vec3(.026,.032,.02)),74);U(h,length(b-vec3(.063,.032,.143))-.008,75);U(h,length(b-vec3(-.047,.032,.143))-.008,75);U(h,rc(a,vec3(.024,-.045,.13),vec3(.024,-.08,.135),.013,.004),75);U(h,ell(b-vec3(0,-.012,.15),vec3(.016,.012,.012)),73);
 U(h,ell(a-vec3(.05,-.15,.06),vec3(.032,.03,.04)),73);
 // ailes ouvertes
 vec3 w=a-vec3(.1,-.02,-.04);w.xz=rot(.3)*w.xz;float d=max(length(w.xy-vec2(.16,-.01))-.19,w.y-.13-.2*w.x);d=max(d,-(length(w.xy-vec2(.08,-.2))-.1));d=max(d,-(length(w.xy-vec2(.27,-.17))-.1));U(h,smax(d,abs(w.z)-.014,.014)*.8,b.x<0.?52:62);U(h,smin(cap(w,vec3(0,.02,0),vec3(.13,.16,0),.022),cap(w,vec3(.13,.16,0),vec3(.34,.08,0),.017),.02),b.x<0.?51:61);}}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.35;
 if(m==1||m==41||m==11||m==21){return vec3(.83,.69,.45);}if(m==2||m==42||m==12||m==22){return vec3(.52,.38,.21);}if(m==3||m==13||m==23||m==46){return vec3(.9,.79,.57);}if(m==43){g=.4;return vec3(.09,.2,.13);}if(m==44){g=.5;return vec3(.05,.02,.02);}if(m==45||m==75){g=.6;return vec3(.92,.9,.84);}
 if(m==51||m==61||m==71){g=.5;return vec3(.13,.05,.22);}if(m==52||m==62){g=.5;return vec3(.42,.12,.45);}if(m==73){g=.4;return vec3(.75,.3,.45);}if(m==33){g=.8;return vec3(.92,.9,.8);}
 if(m==31||m==74){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.95,.95,.92);}return vec3(1);}
