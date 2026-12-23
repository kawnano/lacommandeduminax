// Le Cactus, au milieu : tout rond dans son pot, les bras en l'air, une fleur sur la tête.
const float TAILLE=1.08;
// Les côtes : des bourrelets doux tout autour.
float cotes(vec3 p,float n,float e){return e*abs(cos(atan(p.x,p.z)*n*.5));}
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // les pieds sous le pot
 float s=smax(ell(q-vec3(.15,.1,.08),vec3(.125,.12,.18)),-q.y+.004,.03);U(h,s,1);U(h,cap(q,vec3(.14,.1,0),vec3(.13,.24,0),.08),1);
 // le pot, sa terre, une frise de points
 float r=length(p.xz),po=smax(r-mix(.27,.37,smoothstep(.17,.6,p.y)),abs(p.y-.38)-.2,.05)*.9;U(h,po,2);
 float bo=smax(r-.42,abs(p.y-.575)-.065,.045);bo=smax(bo,-(r-.35),.02);U(h,bo,3);
 vec3 a=ronde(p,12.);U(h,ell(a-vec3(0,.36,.325),vec3(.04,.045,.03)),4);
 U(h,ell(p-vec3(0,.58,0),vec3(.37,.05,.37)),5);
 // la tête : une boule à côtes, le visage reste lisse
 vec3 c=p-vec3(0,1.0,0);float li=smoothstep(.12,.36,c.z)*smoothstep(.5,.3,abs(c.x))*smoothstep(.42,.2,abs(c.y+.03));
 float t=ell(c,vec3(.5,.5,.47))+.0-cotes(c,14.,.05)*(1.-li)*smoothstep(.0,.2,length(c.xz))-.03*li;t*=.75;U(h,t,41);
 yeux(h,p,.2,1.0,.44,1.4,31,32);U(h,sourire(p,t,vec2(0,.915),.085,.016,.02),42);U(h,max(pose(t,length((q.xy-vec2(.345,.885))/vec2(1.25,1.))-.055,.006),-p.z),43);
 // des épines rondes et douces, sur les côtes
 vec3 k=ronde(c,14.);for(int i=0;i<4;i++){float f=-.35+.38*float(i);U(h,max(ell(k-vec3(0,.545*sin(f),.518*cos(f)),vec3(.02,.032,.02)),li*.12-.02),46);}
 // la fleur
 vec3 f=p-vec3(.12,1.5,.1);f.xy=rot(.25)*f.xy;f.yz=rot(.45)*f.yz;vec3 l=ronde(f,6.);l.yz=rot(-.55)*l.yz;U(h,ell(l-vec3(0,.02,.16),vec3(.105,.04,.16)),44);l=ronde(vec3(f.x*.866+f.z*.5,f.y,f.z*.866-f.x*.5),6.);l.yz=rot(-1.)*l.yz;U(h,ell(l-vec3(0,.02,.12),vec3(.075,.035,.12)),47);U(h,ell(f-vec3(0,.07,0),vec3(.07,.07,.07)),45);
 // bras levés, avec des côtes
 {vec3 u=p;float b=os(u,vec3(-.4,.9,0),vec3(-.72,.92,.03),vec3(-.74,1.22,.06),.12,.135,.13);b-=.012*cos(atan(u.x+.73,u.z-.04)*8.);U(h,b*.85,11);}
 {vec3 u=p;float b=os(u,vec3(.4,.82,0),vec3(.7,.82,.03),vec3(.74,1.06,.06),.12,.135,.13);b-=.012*cos(atan(u.x-.72,u.z-.04)*8.);U(h,b*.85,21);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41||m==11||m==21){g=.4;return vec3(.09,.42,.13);}if(m==1){g=.5;return vec3(.05,.27,.08);}if(m==2){g=.35;return vec3(.68,.22,.08);}if(m==3){g=.4;return vec3(.78,.29,.12);}if(m==4){return vec3(.9,.78,.55);}if(m==5){g=.1;return vec3(.11,.05,.025);}
 if(m==43){g=.3;return vec3(.85,.3,.22);}if(m==44){g=.45;return vec3(.88,.13,.33);}if(m==47){g=.45;return vec3(.95,.36,.52);}if(m==46){return vec3(.9,.88,.7);}if(m==45){return vec3(.95,.62,.08);}
 if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
