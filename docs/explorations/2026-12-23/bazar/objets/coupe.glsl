// La Coupe : le trophée qu'on gagne et qui vous suit partout, très fière d'elle.
const float TAILLE=1.1;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float r=length(p.xz);
 // petits souliers et socle de bois verni
 {float s=ell(q-vec3(.15,.1,.09),vec3(.125,.11,.18));U(h,smax(s,.035-q.y,.02),1);U(h,smax(s-.012,abs(q.y-.025)-.024,.01),2);U(h,cap(q,vec3(.14,.12,.03),vec3(.13,.26,0),.065),3);}
 U(h,smax(r-mix(.34,.29,smoothstep(.22,.42,p.y)),abs(p.y-.31)-.1,.035)*.95,4);U(h,smax(r-.35,abs(p.y-.235)-.035,.02),4);
 {vec3 b=p-vec3(0,.32,.31);b.yz=rot(.24)*b.yz;U(h,box(b,vec3(.15,.052,.022),.015),6);U(h,box(b,vec3(.11,.011,.03),.008),7);}
 // le pied de la coupe : un galbe, un anneau
 float f=smin(smax(r-mix(.24,.09,smoothstep(.4,.55,p.y)),abs(p.y-.48)-.08,.03),length(p-vec3(0,.57,0))-.13,.05);U(h,f*.85,5);U(h,length(vec2(r-.125,p.y-.565))-.035,6);
 // la coupe : elle sert de tête
 vec3 c=p-vec3(0,1.12,0);float rr=length(c.xz);float ga=ell(c-vec3(0,.02,0),vec3(.53,.5,.5));float cy=rr-.5-.05*smoothstep(.1,.42,c.y);
 float t=smin(ga,smax(cy,max(-c.y-.02,c.y-.4),.04),.1);t=smax(t,c.y-.4,.03);t=smax(t,-smax(rr-.455-.05*smoothstep(.1,.42,c.y),.12-c.y,.05),.02);U(h,t*.9,41);
 U(h,length(vec2(rr-.535,c.y-.395))-.047,44);
 // regard ravi, grand sourire
 yeux(h,p,.195,1.1,.45,1.45,31,32);U(h,max(pose(t,length((q.xy-vec2(.335,.965))/vec2(1.25,1.))-.055,.008),-p.z),43);
 {vec2 s=p.xy-vec2(0,1.0);float d=max(length(s)-.105,s.y);d=smax(d,abs(t)-.014,.012);U(h,max(d,.1-p.z)*.8,42);U(h,max(smax(length(s-vec2(0,-.085))-.06,abs(t)-.02,.01),max(length(s)-.095,.1-p.z))*.8,47);}
 {vec3 e=q-vec3(.2,1.262,.475);e.xy=rot(.25)*e.xy;e.y+=2.*e.x*e.x;U(h,ell(e,vec3(.07,.019,.03)),48);}
 // l'étoile, posée sur le bord comme une coiffe
 {vec3 s=p-vec3(0,1.53,.53);s.yz=rot(.12)*s.yz;U(h,plaque(etoile(s.xy,.2,.52),s.z,.05,.035)*.8,45);U(h,plaque(etoile(s.xy,.115,.52),s.z-.04,.03,.02)*.8,46);}
 // pièces d'or et confettis dans la coupe
 for(int i=0;i<6;i++){float a=float(i)*1.05;vec3 k=p-vec3(.27*sin(a),1.46+.03*sin(a*5.),.27*cos(a)-.02);k.yz=rot(.9*cos(a*3.)+.3)*k.yz;k.xy=rot(.8*sin(a*2.))*k.xy;U(h,smax(length(k.xz)-.13,abs(k.y)-.03,.02),i%2==0?46:44);}
 U(h,ell(p-vec3(0,1.38,0),vec3(.45,.09,.45)),46);
 // les anses font les bras, en gants blancs
 U(h,os(p,vec3(-.4,1.02,0),vec3(-.76,1.08,.0),vec3(-.74,.74,.1),.07,.06,.055),11);U(h,length(p-vec3(-.74,.7,.12))-.075,12);U(h,smin(length(p-vec3(-.735,.61,.145))-.105,cap(p,vec3(-.68,.64,.2),vec3(-.63,.7,.26),.04),.03),13);
 for(int i=0;i<3;i++)U(h,cap(p,vec3(-.79+.055*float(i),.58,.2),vec3(-.785+.05*float(i),.51,.2),.036),13);
 U(h,os(p,vec3(.4,1.02,0),vec3(.76,.92,.04),vec3(.8,1.22,.16),.07,.06,.055),21);U(h,length(p-vec3(.81,1.26,.18))-.075,22);U(h,length(p-vec3(.815,1.36,.2))-.108,23);
 // le pouce levé
 U(h,rc(p,vec3(.78,1.4,.22),vec3(.75,1.55,.23),.05,.042),23);for(int i=0;i<3;i++)U(h,cap(p,vec3(.86,1.42-.058*float(i),.25),vec3(.77,1.41-.058*float(i),.3),.034),23);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41||m==5||m==11||m==21){g=1.7;return vec3(.95,.62,.17);}if(m==44||m==6){g=1.75;return vec3(.98,.78,.4);}if(m==1){g=.7;return vec3(.6,.03,.04);}if(m==2){return vec3(.9,.88,.82);}if(m==3){g=1.7;return vec3(.95,.62,.17);}if(m==4){g=.8;return vec3(.16,.04,.02);}if(m==7){return vec3(.25,.1,.02);}
 if(m==42){g=.6;return vec3(.12,.008,.012);}if(m==47){g=.6;return vec3(.8,.1,.1);}if(m==43){g=.35;return vec3(.85,.2,.1);}if(m==48){g=.5;return vec3(.25,.09,.01);}
 if(m==45){g=.6;return vec3(.72,.04,.05);}if(m==46){g=.75;return vec3(.98,.72,.12);}if(m==12||m==22){g=.5;return vec3(.72,.04,.05);}if(m==13||m==23){g=.4;return vec3(.9,.89,.86);}
 if(m==31){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
