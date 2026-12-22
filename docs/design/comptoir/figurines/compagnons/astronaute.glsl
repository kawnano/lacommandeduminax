// L'Astronaute : casque trop grand, étoile sur le ventre, fanion.
const float TAILLE=1.06;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 bottines(h,q,.15,.115,2,4,9);U(h,length(vec2(length((q-vec3(.145,.24,0)).xz)-.1,p.y-.24))-.032,5);
 // combinaison, ceinture, boîtier, sac à dos
 float c=rc(p,vec3(0,.38,0),vec3(0,.6,0),.265,.21);U(h,c,2);U(h,smax(c-.018,abs(p.y-.31)-.035,.012),5);
 U(h,box(p-vec3(0,.47,.245),vec3(.13,.09,.05),.03),9);U(h,length(p-vec3(-.065,.47,.295))-.03,4);U(h,length(p-vec3(.0,.47,.297))-.03,7);U(h,length(p-vec3(.065,.47,.295))-.03,10);
 U(h,box(p-vec3(0,.52,-.27),vec3(.22,.22,.11),.06),9);
 // bras
 U(h,os(p,vec3(-.22,.62,0),vec3(-.46,.5,.06),vec3(-.6,.5,.2),.1,.095,.085),2);U(h,length(vec2(length((p-vec3(-.56,.5,.16))-dot(p-vec3(-.56,.5,.16),vec3(-.76,.03,.65))*vec3(-.76,.03,.65))-.075,dot(p-vec3(-.56,.5,.16),vec3(-.76,.03,.65))))-.028,5);U(h,length(p-vec3(-.67,.53,.28))-.095,4);
 U(h,os(p,vec3(.22,.62,0),vec3(.44,.5,.06),vec3(.55,.54,.22),.1,.095,.085),2);U(h,length(p-vec3(.62,.52,.27))-.095,4);
 // fanion
 vec3 s=p-vec3(.62,.52,.27);U(h,cap(s,vec3(0,-.42,0),vec3(0,.17,0),.02),8);U(h,length(s-vec3(0,.2,0))-.035,7);vec3 f=s-vec3(.17,.06,.03*sin(s.x*14.));U(h,box(f,vec3(.165,.11,.012),.01)*.8,5);vec2 z=f.xy;float an=atan(z.x,z.y),et=length(z)-(.052+.022*cos(an*5.));U(h,max(et,abs(f.z)-.02)*.7,2);
 // tête dans le casque : une coque ouverte devant
 float t=boule(p);U(h,t,1);frimousse(h,p,t,3,2,6);U(h,ell(p-vec3(0,.94,.485),vec3(.04,.032,.035)),1);
 U(h,smax(ell(p-vec3(.05,1.33,.2),vec3(.33,.16,.27)),.09-length(p.xy-vec2(.32,1.18)),.03),11);
 vec3 o=p-vec3(0,1.07,-.03);float co=ell(o,vec3(.7,.64,.64)),ou=length((o.xy-vec2(0,-.03))/vec2(1.12,1.))-.45,ca=smax(abs(co+.03)-.03,-max(ou,-.05-o.z),.04);U(h,ca,2);
 U(h,length(vec2(ou,max(abs(co+.03)-.03,0.)+max(.1-o.z,0.)))*.8-.038,5);
 U(h,smax(length(q.yz-vec2(1.06,-.05))-.17,abs(q.x-.7)-.05,.03),4);U(h,cap(q,vec3(.72,1.12,-.05),vec3(.74,1.62,-.05),.018),8);U(h,length(p-vec3(.74,1.66,-.05))-.055,7);U(h,cap(p,vec3(-.72,1.1,-.05),vec3(-.72,1.2,-.05),.02),4);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){g=.35;return vec3(.24,.1,.05);}if(m==2){g=.7;return vec3(.82,.83,.85);}if(m==3){g=1.;return vec3(.008,.007,.012);}if(m==4){g=.6;return vec3(.8,.24,.03);}if(m==5){g=.6;return vec3(.05,.17,.55);}if(m==6){g=.3;return vec3(.42,.1,.06);}if(m==7){g=.8;return vec3(.85,.55,.06);}if(m==8){g=1.75;return vec3(.75,.78,.82);}if(m==9){return vec3(.3,.33,.4);}if(m==10){g=.8;return vec3(.05,.45,.3);}return vec3(.018,.012,.012);}
