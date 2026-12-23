// Socle : un burger géant. Le dessus du pain est plat pour s'y tenir.
H map(vec3 p){H h=H(1e3,0);float r=length(p.xz),a=atan(p.x,p.z);
 U(h,plaque(r-.9,p.y-.08,.08,.06),1);
 U(h,plaque(r-.93+.015*sin(a*11.),p.y-.195,.06,.045)*.9,2);
 // la tomate et la salade frisée
 U(h,plaque(r-.86,p.y-.29,.025,.02),4);
 float sa=max(abs(p.y-.34-.028*sin(a*16.)*smoothstep(.6,.95,r))-.02,r-.96-.035*sin(a*9.+1.));U(h,smax(sa,r-1.02,.01)*.6,5);
 // le fromage qui coule
 float f=plaque(r-.92,p.y-.255,.022,.018);
 for(int i=0;i<7;i++){float t=float(i)*.8976+.25*sin(float(i)*3.1)+.2,l=.09+.055*sin(float(i)*2.3+1.);vec3 q=p;q.xz=rot(-t)*q.xz;q-=vec3(0,.25,.945);if(q.z>-.4)f=smin(f,rc(q,vec3(0,0,-.03),vec3(0,-l,.012),.05,.045),.06);}U(h,f,3);
 // le pain du dessus, plat au milieu, et ses graines
 float b=smax(smax(ell(p-vec3(0,.36,0),vec3(.94,.2,.94)),.365-p.y,.03),p.y-.5,.05);U(h,b,1);
 for(int j=0;j<2;j++){float n=j==0?17.:13.;vec3 q=p;q.xz=rot(j==0?.1:.25)*q.xz;q=ronde(q,n);vec3 c=j==0?vec3(0,.455,.835):vec3(0,.497,.69);q-=c;q.yz=rot(j==0?-.75:-.2)*q.yz;q.xz=rot(.5)*q.xz;U(h,ell(q,vec3(.026,.018,.045)),6);}
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.6;
 if(m==1){return vec3(.78,.33,.07);}if(m==2){g=.5;return vec3(.15,.045,.018);}if(m==3){g=.8;return vec3(1.,.48,.015);}if(m==4){g=.9;return vec3(.8,.04,.025);}
 if(m==5){return vec3(.16,.55,.04);}if(m==6){return vec3(.95,.8,.5);}return vec3(1);}
