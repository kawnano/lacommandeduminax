// Rat, le rat des rues en sweat à capuche (La lucarne). Pas un membre : un personnage du jeu.
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // baskets, chaussettes, short en jean effiloché
 tennis(h,q,vec3(.18,0,.1),5,16,8);U(h,cap(q,vec3(.16,.22,0),vec3(.15,.4,0),.088),1);float cs=cap(q,vec3(.165,.2,0),vec3(.16,.31,0),.1);U(h,smax(cs,p.y-.33,.02),9);U(h,pose(cs,abs(p.y-.31)-.009,.009),8);
 float sh=smin(cap(q,vec3(.155,.38,0),vec3(.14,.5,0),.14),ell(p-vec3(0,.52,0),vec3(.29,.14,.24)),.07);sh=smax(sh,.36-p.y,.015);U(h,sh,4);U(h,pose(sh,p.y-.385+.012*sin(atan(q.x-.15,p.z)*17.),.012),15);
 // sweat à capuche : bord-côte, poche kangourou, cordons
 float sw=smax(rc(p,vec3(0,.6,0),vec3(0,.88,0),.31,.25),.47-p.y,.04),an=atan(p.x,p.z);U(h,sw,3);U(h,length(vec2(length(p.xz)-.292,(p.y-.5)*.75))-.037+.004*abs(sin(an*24.)),17);
 float pk=max(abs(p.y-.62)-.075,abs(p.x)-.17+.9*max(p.y-.62,0.));U(h,smax(pose(sw,pk,.026),-p.z,.01),3);
 float cp=smin(ell(p-vec3(0,.98,-.2),vec3(.27,.17,.17)),length(vec2(length(p.xz)-.22,p.y-1.0))-.06,.06);U(h,cp,3);U(h,smax(abs(ell(p-vec3(0,1.07,-.2),vec3(.2,.1,.14)))-.014,p.y-1.09,.01),17);
 U(h,cap(q,vec3(.07,.98,.27),vec3(.085,.79,.315),.0125),9);U(h,cap(q,vec3(.085,.79,.315),vec3(.086,.755,.318),.019),9);
 // bras, poignets, mains roses
 float br=os(q,vec3(.27,.9,0),vec3(.47,.7,.05),vec3(.43,.53,.2),.105,.095,.08);U(h,br,3);float bv=dot(q-vec3(.47,.7,.05),vec3(-.171,-.729,.643));U(h,pose(br,max(abs(bv-.2)-.03,.05-bv),.012),17);U(h,ell(q-vec3(.42,.47,.25),vec3(.08,.08,.08)),6);
 // longue queue
 float qu=1e3;vec3 a0=vec3(0,.55,-.24);for(int i=1;i<17;i++){float t=float(i)/16.;vec3 a1=vec3(.45*sin(t*2.8),.55-.4*sin(t*2.)+.75*t*t,-.24-.42*sin(t*1.9));qu=min(qu,cap(p,a0,a1,.04-.022*t));a0=a1;}U(h,qu,6);
 //@tete
 // tête de rat : museau pointu, nez rose, dents, moustaches
 float te=ell(p-vec3(0,1.36,-.02),vec3(.45,.42,.42));te=smin(te,rc(p,vec3(0,1.3,.18),vec3(0,1.22,.58),.24,.075),.1);te+=.0025*sin(p.x*60.)*sin(p.y*50.)*smoothstep(.3,-.1,p.z);U(h,te,1);
 U(h,ell(q-vec3(0,1.17,.3),vec3(.17,.08,.18)),14);
 U(h,ell(p-vec3(0,1.24,.64),vec3(.07,.06,.06)),6);
 yeux(h,p,.165,1.44,.37,.9,11,12);U(h,rc(q,vec3(.08,1.56,.38),vec3(.25,1.58,.31),.024,.016),2);
 U(h,box(q-vec3(.026,1.1,.5),vec3(.024,.05,.016),.01),9);
 for(int i=0;i<3;i++){float k=float(i);U(h,cap(q,vec3(.07,1.25-.025*k,.58),vec3(.4,1.29-.06*k,.48),.006),2);}
 // grandes oreilles rondes
 vec3 o=q-vec3(.34,1.73,-.06);o.xy=rot(-.35)*o.xy;U(h,smax(length(o)-.22,abs(o.z)-.05,.04),1);U(h,ell(o-vec3(0,0,.04),vec3(.15,.15,.03)),6);
 // casquette à l'envers
 vec3 c=p-vec3(0,1.62,-.02);c.yz=rot(-.25)*c.yz;float ca=smax(ell(c,vec3(.4,.24,.4)),-c.y,.03);float cc=min(abs(c.x),min(abs(c.x*.5+c.z*.866),abs(c.x*.5-c.z*.866)));U(h,ca+.006*smoothstep(.013,.0,cc),8);U(h,pose(ca,abs(c.y-.025)-.02,.011),20);U(h,smax(ell(c-vec3(0,0,-.38),vec3(.26,.025,.24)),c.z+.3,.02),8);U(h,length(c-vec3(0,.235,0))-.035,8);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.45;
 if(m==1){g=.3;return vec3(.42,.4,.42);}if(m==2){g=.4;return vec3(.05,.045,.05);}if(m==3){g=.22;return vec3(.85,.42,.06);}if(m==4){g=.2;return vec3(.06,.07,.1);}
 if(m==5){g=.4;return vec3(.86,.85,.82);}if(m==6){g=.45;return vec3(.85,.42,.46);}if(m==8){g=.3;return vec3(.08,.22,.42);}if(m==9){g=.6;return vec3(.92,.9,.84);}
 if(m==15){g=.2;return vec3(.3,.34,.42);}if(m==16){g=.4;return vec3(.75,.28,.05);}if(m==17){g=.2;return vec3(.6,.27,.03);}if(m==18+2){g=.35;return vec3(.05,.15,.3);}
 if(m==14){g=.3;return vec3(.72,.7,.7);}
 if(m==13)return vec3(.2,.05,.05);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
