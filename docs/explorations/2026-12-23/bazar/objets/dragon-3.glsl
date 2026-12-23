// Le Dragon, à la fin : trapu, ailes grandes ouvertes, ventre doré et une flamme au bout de la queue.
const float TAILLE=1.15;
float cote(vec2 p,vec2 a,vec2 b){vec2 e=normalize(b-a);return dot(p-a,vec2(-e.y,e.x));}
void aile(inout H h,vec3 w,int os1,int peau){float o=length(w-vec3(.42,.3,-.2))-.95;if(o>.12){U(h,o,peau);return;}w.xz=rot(.5)*w.xz;w.z+=.22*w.x*w.x;vec2 u=w.xy,A=vec2(0,-.02),B=vec2(.34,.66),C=vec2(1.02,.56),D=vec2(.93,.04),E=vec2(.5,-.2);
 float d=max(max(cote(u,A,B),cote(u,B,C)),max(max(cote(u,C,D),cote(u,D,E)),cote(u,E,A)));d=max(d,-(length(u-vec2(1.15,.24))-.26));d=max(d,-(length(u-vec2(.76,-.27))-.27));d=max(d,-(length(u-vec2(.18,-.3))-.24));
 U(h,smax(d,abs(w.z)-.02,.02)*.75,peau);
 float b=smin(rc(w,vec3(-.05,-.06,0),vec3(B,0),.07,.05),rc(w,vec3(B,0),vec3(C,0),.05,.022),.04);b=min(b,min(rc(w,vec3(B,0),vec3(D,0),.04,.02),rc(w,vec3(B,0),vec3(E,0),.04,.02)));U(h,b*.85,os1);U(h,rc(w,vec3(B,0),vec3(.3,.82,.02),.045,.008),os1+2);}
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // gros pieds griffus
 U(h,smax(ell(q-vec3(.22,.13,.07),vec3(.18,.15,.23)),-q.y+.004,.03),1);for(int i=0;i<3;i++)U(h,rc(q,vec3(.14+.08*float(i),.06,.24-.02*abs(float(i)-1.)),vec3(.135+.085*float(i),.025,.325-.02*abs(float(i)-1.)),.042,.014),2);
 // corps large, ventre doré à grosses plaques bombées
 float c=smin(ell(p-vec3(0,.43,0),vec3(.4,.36,.33)),cap(p,vec3(0,.5,0),vec3(0,.72,0),.25),.12);U(h,c,1);
 {float ve=length(vec2(p.x/1.02,(p.y-.44)/1.3))-.235;U(h,max(pose(c,ve,.012),.05-p.z),4);float v=mod(p.y+.012,.118)-.059;U(h,max(smax(c-.05+7.*v*v,max(ve+.018,abs(v)-.053),.012),.05-p.z),3);}
 // queue, et sa flamme
 U(h,smin(rc(p,vec3(0,.3,-.16),vec3(.42,.17,-.38),.22,.14),rc(p,vec3(.42,.17,-.38),vec3(.84,.38,-.2),.14,.05),.07),71);
 for(int i=0;i<3;i++){float f=float(i);vec3 k=p-mix(vec3(.2,.42,-.36),vec3(.66,.43,-.3),f*.5);k.xy=rot(-.35+.15*f)*k.xy;U(h,rc(k,vec3(0,-.03,0),vec3(.02,.09-.015*f,-.02),.055,.012),73);}
 {vec3 k=p-vec3(.89,.46,-.18);float o=length(k-vec3(0,.1,0))-.3;if(o>.12)U(h,o,72);else{float f=smin(ell(k,vec3(.12,.125,.12)),rc(k,vec3(0,.05,0),vec3(-.03,.33,0),.1,.012),.05);f=smin(f,rc(k,vec3(.05,.03,0),vec3(.12,.21,0),.07,.012),.03);f=smin(f,rc(k,vec3(-.05,.02,.02),vec3(-.13,.16,.02),.065,.012),.03);U(h,f*.85,72);
 float g=smin(ell(k-vec3(.0,-.01,.075),vec3(.078,.085,.07)),rc(k,vec3(0,.03,.09),vec3(-.01,.18,.06),.055,.01),.03);U(h,g*.85,74);}}
 // bras forts : un poing sur la hanche, l'autre levé
 U(h,os(p,vec3(-.26,.6,.03),vec3(-.52,.52,.1),vec3(-.6,.7,.28),.125,.105,.105),11);for(int i=0;i<3;i++)U(h,rc(p,vec3(-.655+.055*float(i),.77,.33),vec3(-.665+.055*float(i),.85,.36),.03,.008),12);
 U(h,os(p,vec3(.26,.6,.03),vec3(.53,.48,.1),vec3(.4,.38,.29),.125,.105,.105),21);for(int i=0;i<3;i++)U(h,rc(p,vec3(.41-.05*float(i),.4-.035*float(i),.37),vec3(.36-.05*float(i),.385-.035*float(i),.42),.03,.008),22);
 // grandes ailes
 if(p.x<0.)aile(h,q-vec3(.2,.72,-.24),51,52);else aile(h,q-vec3(.2,.72,-.24),61,62);
 // tête, gros museau, crocs, arcades
 float t=smin(boule(p),ell(p-vec3(0,.88,.36),vec3(.33,.2,.23)),.1);t=smin(t,ell(q-vec3(.1,.97,.51),vec3(.085,.06,.07)),.05);{vec3 e=q-vec3(.22,1.235,.36);e.xy=rot(.2)*e.xy;t=smin(t,ell(e,vec3(.16,.06,.11)),.04);}U(h,t,41);
 yeux(h,p,.235,1.08,.405,1.5,31,32);U(h,ell(q-vec3(.09,.985,.575),vec3(.026,.022,.02)),42);U(h,sourire(p,t,vec2(0,.9),.15,.015,.03),43);U(h,rc(q,vec3(.125,.825,.55),vec3(.122,.735,.56),.034,.006),44);U(h,max(pose(t,length((q.xy-vec2(.4,.93))/vec2(1.2,1.))-.05,.005),-p.z),45);
 vec3 e=q-vec3(.52,1.1,-.05);e.xy=rot(.45)*e.xy;U(h,ell(e-vec3(.12,0,0),vec3(.21,.09,.045)),41);U(h,ell(e-vec3(.12,0,.03),vec3(.145,.052,.03)),46);
 // longues cornes annelées
 {float k=smin(rc(q,vec3(.24,1.4,-.06),vec3(.42,1.62,-.18),.105,.085),rc(q,vec3(.42,1.62,-.18),vec3(.4,1.95,-.16),.085,.012),.08);U(h,k,47);vec3 a=q-vec3(.27,1.44,-.08);float s=dot(a,normalize(vec3(.18,.22,-.12)));U(h,smax(k-.014,abs(s-.115-clamp(floor((s-.115)/.08+.5),-1.,1.)*.08)-.019,.01),48);}
 // crête de grandes épines
 {float o=boule(p)-.32;if(o>.12)U(h,o,49);else for(int i=0;i<6;i++){float a=-.12+.42*float(i);vec3 k=p-vec3(0,1.02+.47*cos(a),-.47*sin(a));k.yz=rot(a)*k.yz;float L=.27-.03*float(i);U(h,smin(ell(k,vec3(.045,.07,.11)),rc(k,vec3(0,.02,0),vec3(0,L,-.09),.06,.012),.04)*.9,49);}}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1||m==41||m==11||m==21||m==51||m==61||m==71){g=.6;return vec3(.015,.2,.23);}if(m==2||m==44||m==12||m==22||m==53||m==63){g=.6;return vec3(.86,.76,.52);}if(m==3){g=1.7;return vec3(.95,.62,.18);}if(m==4){g=.6;return vec3(.55,.26,.04);}
 if(m==46||m==52||m==62||m==73||m==49){g=.5;return vec3(.78,.1,.045);}if(m==47){g=.7;return vec3(.85,.6,.24);}if(m==48){g=1.7;return vec3(.95,.62,.18);}if(m==72){g=.6;return vec3(.95,.27,.02);}if(m==74){g=.6;return vec3(1.,.75,.12);}
 if(m==42){return vec3(.005,.06,.07);}if(m==45){g=.3;return vec3(.75,.24,.2);}if(m==31||m==43){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
