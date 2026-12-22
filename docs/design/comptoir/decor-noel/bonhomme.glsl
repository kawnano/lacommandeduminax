// Le bonhomme de neige du décor de Noël : trois boules, une écharpe, un nez en carotte, des bras en bois.
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 float n=smin(ell(p-vec3(0,.42,0),vec3(.46,.42,.44)),ell(p-vec3(0,1.,0),vec3(.34,.31,.33)),.08);n=smin(n,ell(p-vec3(0,1.5,0),vec3(.33,.31,.32)),.05);
 n+=.006*sin(p.x*40.)*sin(p.y*37.)*sin(p.z*43.);U(h,n,1);
 U(h,length(q-vec3(.125,1.58,.315))-.011,7);
 // yeux, sourire et boutons en charbon
 U(h,ell(q-vec3(.11,1.56,.285),vec3(.04,.05,.035)),2);
 for(int i=0;i<5;i++){float a=(float(i)-2.)*.32;U(h,length(p-vec3(sin(a)*.15,1.4+.035*abs(float(i)-2.)*abs(float(i)-2.)*.5+(-.04+.035*(1.-cos(a))*3.),.285))-.024,2);}
 for(int i=0;i<3;i++)U(h,length(p-vec3(0,1.05-float(i)*.14,.33-float(i)*.01))-.035,2);
 // nez
 U(h,rc(p,vec3(0,1.49,.29),vec3(.03,1.47,.5),.05,.009),3);
 // écharpe
 float e=length(vec2(length(p.xz)*1.03-.26,(p.y-1.21)*1.3))-.065;U(h,e*.8,4);U(h,box(p-vec3(.13,1.06,.27),vec3(.06,.16,.025),.02)-.0*p.y,4);
 // bras
 U(h,rc(q,vec3(.3,1.05,0),vec3(.62,1.3,-.02),.03,.015),5);U(h,rc(q,vec3(.52,1.23,-.01),vec3(.6,1.38,0),.015,.008),5);
 // chapeau
 U(h,smin(box(p-vec3(0,1.77,0),vec3(.22,.025,.22),.02)+.0,rc(p,vec3(0,1.77,0),vec3(0,2.02,0),.16,.16),.02),6);U(h,length(vec2(length(p.xz)-.165,p.y-1.82))-.022,4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.3;
 if(m==1){g=.2;return vec3(.94,.95,.97);}if(m==2){g=.6;return vec3(.03);}if(m==3){g=.35;return vec3(.95,.4,.08);}
 if(m==4){g=.2;return mix(vec3(.65,.05,.05),vec3(.95,.93,.88),step(.5,fract(p.y*14.+p.x*2.)));}
 if(m==5){g=.25;return vec3(.3,.18,.1);}if(m==6){g=.5;return vec3(.05,.05,.06);}if(m==7){g=1.;return vec3(.95);}
 return vec3(.5);}
