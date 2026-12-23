// Le Chevalier, à la fin : armure dorée, visière relevée, grand plumet rouge, cape et épée qui brille.
const float TAILLE=1.14;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // solerets, genouillères
 U(h,smax(ell(q-vec3(.155,.115,.06),vec3(.135,.125,.2)),-q.y+.004,.03),2);U(h,smax(ell(q-vec3(.155,.115,.06),vec3(.146,.137,.212)),abs(q.z-.1)-.022,.01),3);
 U(h,cap(q,vec3(.15,.12,0),vec3(.14,.34,0),.1),2);U(h,ell(q-vec3(.15,.27,.075),vec3(.075,.07,.055)),3);
 // plastron bombé, jupe de lames, ceinture rouge
 float c=smin(ell(p-vec3(0,.56,.01),vec3(.3,.24,.245)),cap(p,vec3(0,.6,0),vec3(0,.74,0),.16),.06);U(h,c,2);
 U(h,max(abs(p.x)-.011,max(c-.014,-p.z)),3);
 for(int i=0;i<2;i++){float f=float(i),r=length(p.xz*vec2(1.,1.08))-mix(.3+.03*f,.25+.03*f,smoothstep(.0,.1,p.y-.29+.075*f));U(h,smax(r,abs(p.y-.335+.075*f)-.048,.02)*.85,i==0?2:3);}
 U(h,length(vec2(length(p.xz*vec2(.92,1.1))-.258,(p.y-.385)*.8))-.03,5);
 // un soleil sur la poitrine
 {vec3 a=p-vec3(0,.535,.268);U(h,plaque(etoile(a.xy,.09,.5),a.z,.028,.012)*.8,6);}
 // cape
 {float x=p.x,y=p.y-.72;float la=mix(.2,.52,smoothstep(0.,-.64,y));vec3 k=p;float z=-.2-.16*smoothstep(0.,-.64,y)+.035*sin(x*17.)*smoothstep(-.1,-.6,y)+.5*x*x;float d=max(abs(k.z-z)-.022,max(abs(x)-la,max(y-.02,-.65-y+.03*cos(x*17.))));U(h,smax(d,-1.,.01)*.62,5);U(h,length(vec2(length(p.xz*vec2(.9,1.))-.2,p.y-.72))-.045,5);}
 // tête, regard décidé
 float t=boule(p);U(h,t,41);U(h,ell(p-vec3(0,.93,.49),vec3(.045,.036,.04)),41);
 minois(h,p,t,31,32,42,43);{vec3 e=q-vec3(.2,1.125,.445);e.xy=rot(-.28)*e.xy;U(h,ell(e,vec3(.075,.022,.03)),47);}
 // heaume : coque ouverte sur le visage, mentonnière
 vec3 k=p-vec3(0,1.03,-.02);float e=ell(k,vec3(.61,.57,.57));float ou=max(box(vec3(k.x,k.y+.05,0),vec3(.42,.27,1.),.2),-k.z);
 U(h,smax(smax(abs(e+.02)-.03,-ou,.03),-.44-k.y,.02),44);U(h,max(length(vec2(ou,e))-.032,-k.z),45);
 // visière relevée sur le front : une lame à fentes, avec ses pivots
 {vec3 v=k-vec3(0,.06,0);v.yz=rot(-.92)*v.yz;float f=ell(v,vec3(.68,.6,.69));float w=smax(abs(f)-.024,max(abs(v.y)-.17+.13*smoothstep(.2,.68,abs(v.x)),-.05-v.z),.02);w=smax(w,-max(abs(abs(v.y)-.05)-.016,abs(v.x)-.28),.008);U(h,w*.85,45);
 vec3 r=vec3(abs(k.x),k.yz);U(h,smax(length(r.yz-vec2(.06,0))-.085,abs(r.x-.625)-.045,.02),45);U(h,length(r-vec3(.67,.06,0))-.035,46);}
 // cimier et plumet : cinq grosses plumes couchées vers l'arrière
 U(h,smax(ell(k,vec3(.655,.63,.62)),max(abs(k.x)-.035,k.z-.1),.015),45);
 {vec3 a=p-vec3(0,1.6,-.02);U(h,rc(a,vec3(0,-.05,0),vec3(0,.06,-.01),.085,.06),46);float d=1e3;for(int i=0;i<5;i++){float f=float(i);vec3 o=a-vec3(0,.05,-.0);o.x-=(mod(f,2.)-.5)*.05*step(.5,f);o.yz=rot(-.12-.4*f)*o.yz;float L=.28+.035*f;o.z+=.5*o.y*o.y;d=smin(d,ell(o-vec3(0,L*.82,0),vec3(.085+.012*f,L*.8,.13)),.02);}U(h,d*.7,48);}
 // épaulières et bras
 U(h,os(p,vec3(-.22,.62,.02),vec3(-.5,.55,.1),vec3(-.63,.68,.24),.09,.085,.08),12);U(h,smax(ell(p-vec3(-.31,.66,.03),vec3(.15,.13,.15)),.6-p.y,.02),13);U(h,length(p-vec3(-.67,.71,.27))-.1,12);U(h,smax(length((p-vec3(-.62,.65,.22))-.0)-.105,abs(dot(p-vec3(-.62,.65,.22),normalize(vec3(-.3,.8,.5))))-.025,.01),13);
 vec3 s=p-vec3(-.67,.71,.27);s.xy=rot(.3)*s.xy;s.yz=rot(.1)*s.yz;U(h,cap(s,vec3(0,-.14,0),vec3(0,.1,0),.036),15);U(h,length(s-vec3(0,-.18,0))-.052,16);U(h,rc(vec3(abs(s.x),s.yz),vec3(0,.13,0),vec3(.17,.16,0),.034,.045),16);
 {float l=.075-.02*smoothstep(.2,.8,s.y);float d=(abs(s.x)/l+abs(s.z)/.034-1.)*.031;d=smax(d,max(.14-s.y,(s.y+abs(s.x)*1.6-1.)*.53),.006);U(h,d,14);}
 // bras gauche : le poing sur la hanche
 U(h,os(p,vec3(.22,.62,.02),vec3(.5,.52,.02),vec3(.36,.39,.16),.09,.085,.08),22);U(h,smax(ell(p-vec3(.31,.66,.03),vec3(.15,.13,.15)),.6-p.y,.02),23);U(h,length(p-vec3(.33,.38,.19))-.095,22);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41){g=.35;return vec3(.8,.47,.29);}if(m==2||m==44||m==12||m==22){g=1.72;return vec3(.95,.62,.17);}if(m==3||m==45||m==13||m==23){g=1.75;return vec3(.98,.78,.4);}
 if(m==5){g=.35;return vec3(.62,.025,.035);}if(m==48){g=.4;return vec3(.78,.03,.035);}if(m==6||m==46||m==16){g=1.75;return vec3(.8,.82,.86);}if(m==14){g=1.85;return vec3(.86,.9,.95);}if(m==15){g=.5;return vec3(.3,.02,.03);}
 if(m==47){g=.4;return vec3(.2,.08,.03);}if(m==43){g=.3;return vec3(.8,.22,.18);}if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
