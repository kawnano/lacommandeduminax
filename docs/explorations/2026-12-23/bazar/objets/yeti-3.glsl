// Le Yéti, à la fin : le yéti des cimes. Cornes de glace, barbe jusqu'au ventre et le drapeau du sommet.
const float TAILLE=1.16;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // énormes pieds bleus
 U(h,smax(ell(q-vec3(.25,.13,.11),vec3(.21,.15,.26)),-q.y+.004,.03),1);for(int i=0;i<3;i++){U(h,ell(q-vec3(.145+.1*float(i),.1,.335-.028*abs(float(i)-1.)),vec3(.058,.068,.065)),1);U(h,ell(q-vec3(.145+.1*float(i),.125,.385-.028*abs(float(i)-1.)),vec3(.034,.028,.024)),3);}
 // corps massif et larges mèches
 float c=smin(ell(p-vec3(0,.5,0),vec3(.46,.38,.38)),ell(p-vec3(0,.72,-.02),vec3(.46,.22,.3)),.1);
 if(c>.3)c-=.15;else for(int j=0;j<2;j++){float n=j==0?9.:8.;vec3 a=p;a.xz=rot(float(j)*.35)*a.xz;a=ronde(a,n);float y=j==0?.34:.56,R=j==0?.38:.4;c=smin(c,rc(a,vec3(0,y+.06,R-.05),vec3(.04,y-.13,R+.03),.14,.06),.03);}U(h,c*.85,2);
 // tête
 float t=boule(p);
 {float v=length((q.xy-vec2(.14,1.02))/vec2(1.05,1.))-.23;v=min(v,length((p.xy-vec2(0,.99))/vec2(1.3,1.))-.23);
 float fo=ell(p-vec3(0,1.06,-.04),vec3(.61,.56,.54));if(fo>.5)fo-=.32;else{for(int i=0;i<7;i++){float a=-1.32+.44*float(i),u=sin(a),v=cos(a);fo=smin(fo,rc(p,vec3(.25*u+.04,1.41+.07*v,.15),vec3(.51*u-.05*v,1.0+.33*v+.03*sin(a*9.),.3+.19*v),.15,.055),.03);}
 for(int i=0;i<2;i++){float f=float(i);fo=smin(fo,rc(q,vec3(.5,.95-.12*f,.1-.12*f),vec3(.68-.06*f,.72-.12*f,.12-.14*f),.13,.06),.035);}}
 fo=smax(fo,-max(v,-p.z+.05),.05);U(h,fo*.85,41);U(h,smax(t,v-.06,.02),44);}
 // la barbe : trois rangs de mèches, et la moustache par-dessus
 {float b=ell(p-vec3(0,.74,.33),vec3(.3,.15,.17));
 for(int i=0;i<3;i++){float f=float(i);b=smin(b,rc(q,vec3(.06+.13*f,.74+.02*f,.42-.05*f),vec3(.05+.13*f,.5+.09*f,.5-.06*f),.115,.055),.025);}
 b=smin(b,rc(p,vec3(0,.6,.44),vec3(.03,.3,.47),.13,.05),.03);U(h,b*.85,45);
 U(h,smin(rc(q,vec3(.05,.885,.505),vec3(.19,.86,.5),.06,.07),rc(q,vec3(.19,.86,.5),vec3(.33,.93,.45),.07,.03),.04)*.9,46);}
 yeux(h,p,.195,1.045,.42,1.4,31,32);U(h,ell(p-vec3(0,.965,.51),vec3(.075,.055,.05)),42);U(h,max(pose(t,length((q.xy-vec2(.345,.955))/vec2(1.2,1.))-.045,.005),-p.z),43);
 {vec3 e=q-vec3(.2,1.2,.45);e.xy=rot(.1)*e.xy;e.y+=1.2*e.x*e.x;U(h,ell(e,vec3(.13,.05,.06)),46);}
 // cornes de glace taillées à facettes
 {vec3 k=q-vec3(.4,1.36,-.03);k.xy=rot(-.85)*k.xy;vec3 u=k;float f=max(abs(u.x),max(abs(u.x*.5+u.z*.866),abs(u.x*.5-u.z*.866)));float a=smax(f-.125+.12*u.y,max(-.1-u.y,u.y-.36),.012);
 vec3 w=q-vec3(.665,1.585,-.03);f=max(abs(w.x),max(abs(w.x*.5+w.z*.866),abs(w.x*.5-w.z*.866)));float b=max((f-.105+.24*w.y)*.95,-.07-w.y);U(h,min(a,b)*.95,47);
 vec3 g=ronde(k,6.);U(h,length(vec2(length(k.xz)-.115,k.y-.05))-.04,48);}
 // bras droit : la bannière plantée
 {float b=os(p,vec3(-.3,.68,.02),vec3(-.6,.58,.1),vec3(-.76,.66,.26),.15,.14,.115);b=smin(b,rc(p,vec3(-.52,.56,.06),vec3(-.6,.36,.08),.12,.055),.03);b=smin(b,rc(p,vec3(-.66,.6,.14),vec3(-.78,.42,.14),.1,.05),.03);U(h,b*.9,11);
 vec3 s=p-vec3(-.84,.7,.32);U(h,length(s)-.115,12);for(int i=0;i<3;i++)U(h,cap(s,vec3(-.03,.055-.062*float(i),.07),vec3(.075,.055-.062*float(i),.07),.04),12);
 {float o=cap(s,vec3(-.14,-.6,0),vec3(-.14,1.,0),.26);if(o>.12)U(h,o,13);else{U(h,cap(s,vec3(0,-.665,0),vec3(0,1.05,0),.034),13);U(h,rc(s,vec3(0,1.05,0),vec3(0,1.17,0),.055,.012),14);U(h,length(vec2(length(s.xz)-.035,s.y-1.03))-.02,14);
 // le drapeau flotte vers l'extérieur
 float x=-s.x;vec3 k=vec3(x,s.y-.79,s.z-.05*sin(x*13.));float fl=max(max(-x,x-.32),abs(k.y)-.19);fl=max(fl,(x-abs(k.y)*.9-.23)*.74);U(h,plaque(fl,k.z,.02,.012)*.75,15);
 vec2 mo=vec2(x-.14,k.y+.02);float mt=max(abs(mo.x)*.8+mo.y*.6-.055,-.075-mo.y);U(h,plaque(mt,k.z,.03,.01)*.75,16);}}}
 // bras gauche : poing sur la hanche
 {float b=os(p,vec3(.3,.68,.02),vec3(.68,.56,.06),vec3(.56,.38,.26),.15,.14,.115);b=smin(b,rc(p,vec3(.58,.58,.0),vec3(.74,.36,.0),.12,.055),.03);b=smin(b,rc(p,vec3(.45,.7,-.05),vec3(.68,.58,-.08),.12,.055),.03);U(h,b*.9,21);
 U(h,length(p-vec3(.52,.34,.32))-.115,22);for(int i=0;i<3;i++)U(h,cap(p,vec3(.56-.07*float(i),.35,.41),vec3(.55-.07*float(i),.27,.41),.042),22);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==2||m==41||m==11||m==21){g=.25;return vec3(.8,.85,.92);}if(m==45){g=.25;return vec3(.36,.62,.86);}if(m==46){g=.25;return vec3(.88,.91,.95);}if(m==1||m==44||m==12||m==22){g=.45;return vec3(.1,.36,.68);}if(m==3){g=.6;return vec3(.55,.75,.88);}if(m==42){g=.6;return vec3(.03,.13,.36);}
 if(m==43){g=.3;return vec3(.75,.3,.45);}if(m==47){g=.95;return vec3(.35,.78,.9);}if(m==48){g=.6;return vec3(.92,.96,.98);}if(m==13){return vec3(.36,.17,.06);}if(m==14){g=1.75;return vec3(.95,.66,.2);}if(m==15){g=.4;return vec3(.8,.05,.05);}if(m==16){g=.4;return vec3(.92,.9,.84);}
 if(m==31){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
