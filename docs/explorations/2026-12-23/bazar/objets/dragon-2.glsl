// Le Dragon, au milieu : un enfant dragon, des ailes trop petites et deux crocs.
const float TAILLE=1.08;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // pieds griffus
 U(h,smax(ell(q-vec3(.17,.12,.06),vec3(.15,.13,.2)),-q.y+.004,.03),1);for(int i=0;i<3;i++)U(h,ell(q-vec3(.105+.065*float(i),.05,.235-.02*abs(float(i)-1.)),vec3(.027,.03,.045)),2);
 // corps, ventre à plaques
 float c=smin(ell(p-vec3(0,.42,0),vec3(.31,.33,.28)),cap(p,vec3(0,.5,0),vec3(0,.7,0),.2),.1);U(h,c,1);
 float ve=length(vec2(p.x/.92,(p.y-.42)/1.25))-.19;U(h,max(pose(c,ve,.014),.05-p.z),2);U(h,max(pose(c,max(ve+.012,abs(mod(p.y-.02,.105)-.0525)-.007),.02),.05-p.z),3);
 // queue
 U(h,smin(rc(p,vec3(0,.28,-.14),vec3(.34,.15,-.36),.175,.11),rc(p,vec3(.34,.15,-.36),vec3(.66,.3,-.26),.11,.045),.06),71);U(h,ell(p-vec3(.7,.36,-.25),vec3(.085,.13,.05)),72);
 // petits bras
 U(h,os(p,vec3(-.2,.6,.03),vec3(-.42,.58,.12),vec3(-.42,.74,.28),.095,.085,.085),11);U(h,os(p,vec3(.2,.6,.03),vec3(.4,.48,.14),vec3(.33,.46,.3),.095,.085,.085),21);
 // ailes
 vec3 w=q-vec3(.2,.62,-.22);w.xz=rot(.45)*w.xz;float ai=max(length(w.xy-vec2(.2,.12))-.36,-(length(w.xy-vec2(.3,-.2))-.24));ai=max(ai,-(length(w.xy-vec2(.02,-.24))-.2));ai=max(ai,-(length(w.xy-vec2(.13,-.24))-.17));bool dr=p.x<0.;U(h,smax(ai,abs(w.z)-.018,.02)*.8,dr?52:62);U(h,smin(cap(w,vec3(-.04,-.04,0),vec3(.16,.4,0),.042),cap(w,vec3(.16,.4,0),vec3(.53,.2,0),.032),.04),dr?51:61);
 // tête, museau, crocs, oreilles et cornes
 float t=smin(boule(p),ell(p-vec3(0,.9,.36),vec3(.27,.17,.2)),.1);t=smin(t,ell(q-vec3(.2,1.2,.33),vec3(.12,.06,.08)),.05);U(h,t,41);
 yeux(h,p,.225,1.06,.405,1.55,31,32);U(h,ell(q-vec3(.075,.965,.53),vec3(.022,.026,.02)),42);U(h,sourire(p,t,vec2(0,.9),.115,.014,.03),43);U(h,rc(q,vec3(.095,.838,.53),vec3(.092,.775,.535),.027,.006),44);U(h,max(pose(t,length((q.xy-vec2(.38,.92))/vec2(1.2,1.))-.05,.005),-p.z),45);
 vec3 e=q-vec3(.55,1.12,-.05);e.xy=rot(.55)*e.xy;U(h,ell(e-vec3(.1,0,0),vec3(.19,.085,.045)),41);U(h,ell(e-vec3(.1,0,.03),vec3(.13,.05,.03)),46);
 U(h,smin(rc(q,vec3(.24,1.42,-.05),vec3(.31,1.6,-.1),.085,.06),rc(q,vec3(.31,1.6,-.1),vec3(.27,1.77,-.06),.06,.012),.04),47);
 // crête
 for(int i=0;i<4;i++){float a=.35+.55*float(i);vec3 k=p-vec3(0,1.02+.5*cos(a),-.5*sin(a));k.yz=rot(a)*k.yz;U(h,ell(k,vec3(.035,.12-.012*float(i),.085)),46);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1||m==41||m==11||m==21||m==51||m==61||m==71){g=.6;return vec3(.03,.3,.3);}if(m==2||m==44){g=.6;return vec3(.86,.76,.52);}if(m==3||m==47){g=.7;return vec3(.82,.52,.14);}
 if(m==46||m==52||m==62||m==72){return vec3(.82,.16,.08);}if(m==42){return vec3(.01,.1,.1);}if(m==45){g=.3;return vec3(.75,.24,.2);}
 if(m==31||m==43){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
