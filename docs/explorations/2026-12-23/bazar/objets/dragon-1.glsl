// Le Dragon, au début : un œuf à grosses écailles. Il est réveillé, il n'a pas encore fini de sortir.
const float TAILLE=1.05;
float oeuf(vec3 p,float g){vec3 c=p-vec3(0,.78,0);return ell(c,vec3(.6-.13*smoothstep(-.1,.8,c.y),c.y>0.?.82:.66,.58-.13*smoothstep(-.1,.8,c.y))+g);}
// La cassure en dents de scie, tout autour.
float dent(vec3 p){float a=atan(p.x,p.z)/6.2831853*11.+.25;return (abs(fract(a)-.5)-.25)*.36;}
// De grosses écailles qui se recouvrent, rangée par rangée, le bas décollé.
float ecailles(vec3 p){float d=1e3;for(int j=0;j<9;j++){float y=.19+.16*float(j);if(abs(p.y-y)>.26)continue;float e=y-.78,b=e>0.?.82:.66,R=(.6-.13*smoothstep(-.1,.8,e))*sqrt(max(1.-e*e/b/b,0.)),n=max(5.,floor(R*20.+.5)),f=atan(e/b/b,R/.33);vec3 a=p;a.xz=rot(float(j%2)*3.14159/n)*a.xz;a=ronde(a,n)-vec3(0,y,R);a.yz=rot(-f-.2)*a.yz;d=min(d,ell(a-vec3(0,-.02,.0),vec3(.152,.155,.06)));}return d*.62;}
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // les pieds griffus percent la coquille
 U(h,smax(ell(q-vec3(.2,.12,.2),vec3(.15,.13,.2)),-q.y+.004,.03),1);for(int i=0;i<3;i++)U(h,ell(q-vec3(.135+.065*float(i),.05,.375-.02*abs(float(i)-1.)),vec3(.027,.03,.045)),2);
 // la coquille du bas
 float o=oeuf(p,0.),z=dent(p);
 {float b=p.y-.74-z;float s=smax(smax(o*.8-.01,b*.8,.012),.1-p.y,.04);s=smax(s,-max(o+.055,.58-p.y),.01);U(h,s,3);if(o<.2)U(h,smax(smax(ecailles(p),max(-o-.02,b*.8+.03),.02),.12-p.y,.03),4);}
 // le dragon dedans
 float t=ell(p-vec3(0,.93,0),vec3(.535,.5,.5));t=smin(t,ell(q-vec3(.2,1.09,.4),vec3(.12,.05,.07)),.05);U(h,t,41);
 yeux(h,p,.2,.955,.435,1.5,31,32);U(h,ell(q-vec3(.05,.855,.492),vec3(.017,.02,.015)),42);
 U(h,max(pose(t,length((q.xy-vec2(.35,.86))/vec2(1.2,1.))-.05,.005),-p.z),43);
 // la coquille du haut, en chapeau penché
 {vec3 k=p-vec3(0,.9,0);k.xy=rot(.1)*k.xy;k.yz=rot(.1)*k.yz;k+=vec3(0,.86,0);float o2=oeuf(k,0.),z2=dent(k),b=1.0+.3*k.z+z2-k.y;U(h,smax(o2*.8-.01,b*.8,.012),44);if(o2<.2)U(h,smax(ecailles(k),max(-o2-.02,b*.8+.03),.02),45);
 }
 // les cornes traversent
 U(h,smin(rc(q,vec3(.3,1.36,-.02),vec3(.43,1.6,-.05),.095,.065),rc(q,vec3(.43,1.6,-.05),vec3(.4,1.8,-.02),.065,.014),.04),46);
 // deux mains agrippées au bord
 for(int i=0;i<3;i++){vec3 f=vec3(-.385+.075*float(i),.74+.012*float(i%2),.455+.03*float(i));U(h,ell(p-f,vec3(.042,.075,.055)),11);f.x=-f.x;U(h,ell(p-f,vec3(.042,.075,.055)),21);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1||m==41||m==11||m==21){g=.6;return vec3(.03,.3,.3);}if(m==2){g=.6;return vec3(.86,.76,.52);}if(m==3||m==44){g=.3;return vec3(.92,.8,.58);}if(m==4||m==45){g=.65;return vec3(.85,.24,.12);}
 if(m==46){g=.7;return vec3(.82,.52,.14);}if(m==42){return vec3(.01,.1,.1);}if(m==43){g=.3;return vec3(.75,.24,.2);}
 if(m==31){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
