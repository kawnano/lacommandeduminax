// Le Cactus, à la fin : le roi. Une couronne de fleurs, deux maracas et un pot peint.
const float TAILLE=1.13;
float cotes(vec3 p,float n,float e){return e*abs(cos(atan(p.x,p.z)*n*.5));}
void fleur(inout H h,vec3 f,float r,int petale,int coeur){float o=length(f)-r*1.3;if(o>.06){U(h,o,petale);return;}vec3 l=ronde(f,5.);l.yz=rot(-.4)*l.yz;U(h,ell(l-vec3(0,.01,.6)*r,vec3(.42,.17,.55)*r),petale);U(h,ell(f-vec3(0,.12*r,0),vec3(.3,.26,.3)*r),coeur);}
void maraca(inout H h,vec3 s,int m,int d,int e){float o=length(s-vec3(0,.15,0))-.38;if(o>.12){U(h,o,m);return;}U(h,rc(s,vec3(0,-.13,0),vec3(0,.16,0),.04,.032),m);U(h,length(s-vec3(0,-.15,0))-.05,m);float b=ell(s-vec3(0,.31,0),vec3(.155,.185,.155));U(h,b,d);U(h,pose(b,abs(s.y-.31)-.026,.012),e);vec3 a=ronde(s,8.);U(h,length(a-vec3(0,.4,.132))-.022,e);U(h,length(vec2(length(s.xz)-.05,s.y-.135))-.022,e);}
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // les pieds
 U(h,smax(ell(q-vec3(.18,.1,.09),vec3(.14,.125,.2)),-q.y+.004,.03),1);U(h,cap(q,vec3(.16,.1,0),vec3(.15,.24,0),.09),1);
 // le pot peint : zigzag, points et liserés en relief
 float r=length(p.xz),an=atan(p.x,p.z),pr=mix(.31,.41,smoothstep(.15,.56,p.y));float po=smax(r-pr,abs(p.y-.36)-.2,.05)*.9;U(h,po,2);
 if(p.y<.8){float u=abs(mod(an+.0,.5236)-.2618);float z=abs(p.y-.31-(u-.131)*.42)-.021;U(h,max(pose(po,z*.85,.014),abs(p.y-.31)-.1)*.85,3);vec3 a=ronde(p,12.);U(h,ell(a-vec3(0,.415,.378),vec3(.026,.026,.02)),4);a=ronde(vec3(p.x*.9659+p.z*.2588,p.y,p.z*.9659-p.x*.2588),12.);U(h,ell(a-vec3(0,.235,.338),vec3(.026,.026,.02)),4);}
 float bo=smax(r-.46,abs(p.y-.545)-.07,.045);bo=smax(bo,-(r-.38),.02);U(h,bo,6);U(h,length(vec2(r-.455,p.y-.545))-.026,3);
 U(h,ell(p-vec3(0,.56,0),vec3(.4,.05,.4)),5);
 // un corps plus grand, en forme d'œuf
 vec3 c=p-vec3(0,1.14,0);float li=smoothstep(.12,.36,c.z)*smoothstep(.5,.3,abs(c.x))*smoothstep(.42,.2,abs(c.y+.17));
 float t=ell(c,vec3(.5+.03*smoothstep(.1,-.4,c.y),.74,.48))-cotes(c,14.,.05)*(1.-li)*smoothstep(0.,.2,length(c.xz))-.03*li;t*=.72;U(h,t,41);
 yeux(h,p,.2,.985,.445,1.4,31,32);U(h,sourire(p,t,vec2(0,.905),.1,.017,.02),42);U(h,max(pose(t,length((q.xy-vec2(.35,.87))/vec2(1.25,1.))-.055,.006),-p.z),43);
 // des sourcils de roi, contents
 {vec3 e=q-vec3(.2,1.135,.47);e.xy=rot(.2)*e.xy;e.y+=2.5*e.x*e.x;U(h,ell(e,vec3(.075,.021,.03)),48);}
 vec3 k=ronde(c,14.);for(int i=0;i<4;i++){float f=-.4+.25*float(i);U(h,max(ell(k-vec3(0,.785*sin(f),.53*cos(f)),vec3(.021,.034,.021)),li*.12-.02),46);}
 // couronne de fleurs : feuilles, huit fleurs de deux couleurs, une grande devant
 {vec3 o=p-vec3(0,1.5,0);o.yz=rot(.12)*o.yz;U(h,length(vec2(length(o.xz)-.46,o.y))-.045,49);float g=length(vec2(length(o.xz)-.47,o.y))-.28;if(g>.12)U(h,g,49);else for(int i=0;i<9;i++){float a=float(i)*.69813;vec3 f=o;f.xz=rot(-a)*f.xz;f-=vec3(0,.02,.49);f.yz=rot(1.05)*f.yz;fleur(h,f,i==0?.2:.145,i==0?44:(i%2==1?47:45),i==0?45:44);}
 vec3 l=ronde(vec3(o.x*.94+o.z*.342,o.y,o.z*.94-o.x*.342),9.);U(h,ell(l-vec3(0,.05,.5),vec3(.035,.1,.03)),49);}
 // bras et maracas
 {float b=os(p,vec3(-.4,.92,0),vec3(-.72,.86,.05),vec3(-.76,1.1,.12),.115,.13,.125);b-=.011*cos(atan(p.x+.74,p.z-.08)*8.);U(h,b*.85,11);vec3 s=p-vec3(-.79,1.26,.15);s.xy=rot(.32)*s.xy;s.yz=rot(.12)*s.yz;maraca(h,s,12,13,14);}
 {float b=os(p,vec3(.4,.84,0),vec3(.72,.76,.06),vec3(.78,.98,.16),.115,.13,.125);b-=.011*cos(atan(p.x-.75,p.z-.1)*8.);U(h,b*.85,21);vec3 s=p-vec3(.82,1.13,.19);s.xy=rot(-.4)*s.xy;s.yz=rot(.15)*s.yz;maraca(h,s,22,23,24);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41||m==11||m==21){g=.4;return vec3(.045,.34,.12);}if(m==1){return vec3(.03,.22,.08);}if(m==2){g=.5;return vec3(.03,.2,.42);}if(m==6){g=.5;return vec3(.04,.3,.55);}if(m==3){g=.5;return vec3(.95,.55,.08);}if(m==4){g=.5;return vec3(.9,.82,.65);}if(m==5){g=.1;return vec3(.11,.05,.025);}
 if(m==43){g=.3;return vec3(.85,.3,.22);}if(m==44){g=.45;return vec3(.88,.1,.3);}if(m==45){g=.45;return vec3(.96,.6,.06);}if(m==47){g=.45;return vec3(.92,.86,.78);}if(m==46){return vec3(.9,.88,.7);}if(m==48){g=.4;return vec3(.02,.12,.045);}if(m==49){g=.4;return vec3(.1,.4,.06);}
 if(m==12||m==22){return vec3(.5,.26,.09);}if(m==13||m==23){g=.8;return vec3(.8,.07,.05);}if(m==14||m==24){g=.6;return vec3(.96,.68,.1);}
 if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
