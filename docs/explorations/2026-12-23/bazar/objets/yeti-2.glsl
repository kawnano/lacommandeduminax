// Le Yéti, au milieu : tout blanc, tout doux, avec un cache-oreilles. Il a froid.
const float TAILLE=1.08;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // gros pieds bleus
 U(h,smax(ell(q-vec3(.2,.11,.1),vec3(.17,.13,.23)),-q.y+.004,.03),1);for(int i=0;i<3;i++)U(h,ell(q-vec3(.115+.08*float(i),.085,.3-.025*abs(float(i)-1.)),vec3(.047,.055,.055)),1);
 // corps en poire, une jupe de mèches qui tombent
 float c=smin(ell(p-vec3(0,.44,0),vec3(.35,.31,.31)),cap(p,vec3(0,.5,0),vec3(0,.72,0),.2),.1);
 if(c>.3)c-=.15;else for(int j=0;j<2;j++){float n=j==0?8.:7.;vec3 a=p;a.xz=rot(float(j)*.3+.14)*a.xz;a=ronde(a,n);float y=j==0?.3:.47,R=j==0?.31:.31;c=smin(c,rc(a,vec3(0,y+.05,R-.04),vec3(.03,y-.1,R+.02),.115,.055),.03);}U(h,c*.85,2);
 U(h,max(pose(ell(p-vec3(0,.44,0),vec3(.35,.31,.31)),length((p.xy-vec2(0,.47))/vec2(1.,1.1))-.15,.045),-p.z),3);
 // tête : visage bleu glacier entouré de mèches
 float t=boule(p);
 {float v=length((q.xy-vec2(.13,.95))/vec2(1.05,1.))-.27;v=min(v,length((p.xy-vec2(0,.93))/vec2(1.25,1.))-.27);float k=t;
 float fo=ell(p-vec3(0,1.04,-.04),vec3(.6,.55,.54));if(fo>.3)fo-=.15;else {for(int i=0;i<6;i++){float a=-1.2+.48*float(i),u=sin(a),v=cos(a);fo=smin(fo,rc(p,vec3(.23*u-.05,1.39+.07*v,.15),vec3(.5*u+.05*v,.96+.33*v+.03*sin(a*8.),.3+.18*v),.15,.055),.03);}
 for(int i=0;i<2;i++){float f=float(i);fo=smin(fo,rc(q,vec3(.45-.09*f,.92-.07*f,.24+.03*f),vec3(.5-.13*f,.7-.05*f,.27+.05*f),.13,.055),.03);}}
 fo=smax(fo,-max(v,-p.z+.05),.05);U(h,fo*.85,41);U(h,smax(t,v-.06,.02),44);}
 // la houppe
 U(h,smin(rc(p,vec3(-.02,1.5,.12),vec3(.1,1.72,.16),.14,.06),smin(rc(p,vec3(.08,1.48,.1),vec3(.29,1.6,.12),.13,.055),rc(p,vec3(-.1,1.48,.1),vec3(-.15,1.65,.14),.13,.055),.03),.03)*.9,41);
 yeux(h,p,.195,.985,.42,1.4,31,32);U(h,ell(p-vec3(0,.94,.49),vec3(.06,.042,.045)),45);U(h,sourire(p,t,vec2(0,.875),.085,.015,.025),42);U(h,rc(q,vec3(.055,.8,.475),vec3(.054,.845,.485),.022,.014),46);U(h,max(pose(t,length((q.xy-vec2(.325,.865))/vec2(1.25,1.))-.05,.005),-p.z),43);
 // cache-oreilles
 {vec3 k=p-vec3(0,1.04,-.04);float e=length(vec2(length(k.xy/vec2(1.,.97))-.6,k.z))-.0;U(h,max(length(vec2(length(k.xy/vec2(1.,.95))-.61,k.z*.8))-.035,-k.y)*.9,47);
 vec3 o=q-vec3(.62,1.0,-.03);o.xy=rot(.1)*o.xy;U(h,smax(length(o.yz)-.185,abs(o.x+.01)-.085,.07),48);U(h,smax(length(o.yz)-.12,abs(o.x-.075)-.025,.02),47);}
 // bras à mèches, mains bleues ; l'un fait coucou
 {float b=os(p,vec3(-.24,.62,.02),vec3(-.5,.6,.08),vec3(-.6,.78,.2),.115,.115,.1);b=smin(b,rc(p,vec3(-.44,.56,.06),vec3(-.53,.4,.08),.1,.05),.03);b=smin(b,rc(p,vec3(-.56,.62,.1),vec3(-.68,.53,.12),.09,.05),.03);U(h,b*.9,11);U(h,smin(length(p-vec3(-.64,.87,.24))-.1,cap(p,vec3(-.58,.88,.29),vec3(-.52,.93,.32),.036),.03),12);for(int i=0;i<3;i++)U(h,cap(p,vec3(-.71+.06*float(i),.93,.25),vec3(-.735+.07*float(i),1.,.25),.037),12);}
 {float b=os(p,vec3(.24,.62,.02),vec3(.46,.48,.08),vec3(.42,.36,.24),.115,.115,.1);b=smin(b,rc(p,vec3(.44,.5,.04),vec3(.58,.36,.04),.1,.05),.03);b=smin(b,rc(p,vec3(.38,.58,-.02),vec3(.55,.5,-.03),.09,.05),.03);U(h,b*.9,21);U(h,length(p-vec3(.4,.31,.3))-.1,22);for(int i=0;i<3;i++)U(h,cap(p,vec3(.45-.06*float(i),.27,.35),vec3(.44-.06*float(i),.22,.37),.037),22);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==2||m==41||m==11||m==21){g=.25;return vec3(.86,.89,.93);}if(m==1||m==44||m==12||m==22){g=.45;return vec3(.2,.52,.8);}if(m==3){g=.35;return vec3(.62,.78,.9);}if(m==45){g=.6;return vec3(.05,.2,.48);}if(m==46){g=.6;return vec3(.92,.9,.84);}
 if(m==43){g=.3;return vec3(.82,.32,.42);}if(m==47){g=.6;return vec3(.95,.55,.08);}if(m==48){g=.25;return vec3(.82,.07,.06);}
 if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
