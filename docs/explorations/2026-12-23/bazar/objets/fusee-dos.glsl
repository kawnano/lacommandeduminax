// Fusée dorsale : deux réservoirs rouges, un manomètre, des buses, et deux flammes (pièce 1) qui frémissent.
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz),r=q-vec3(.2,0,-.475);r.y-=.98;r.xy=rot(.2)*r.xy;r.y+=.98;float l=length(r.xz),y=r.y;
 // réservoirs, ogives, cerclages
 U(h,smax(l-.145,abs(y-.76)-.235,.03),1);float o=smax(ell(r-vec3(0,.985,0),vec3(.145,.235,.145)),.985-y,.01);U(h,o,2);U(h,length(r-vec3(0,1.215,0))-.03,3);
 U(h,smax(l-.158,abs(y-.985)-.022,.012),3);U(h,smax(l-.158,abs(y-.57)-.022,.012),3);
 // buses évasées
 float b=l-mix(.075,.13,smoothstep(.52,.36,y));U(h,smax(smax(b,abs(y-.44)-.09,.015),-smax(b+.026,y-.42,.01),.008)*.85,3);
 // ailerons
 vec3 f=r-vec3(.15,.6,-.02);U(h,plaque(max(max(f.x-.16,-f.x-.05),max(f.y-.13+1.05*f.x,-f.y-.13-.35*f.x)),f.z,.02,.014),2);
 // bloc central et manomètre
 U(h,box(p-vec3(0,.78,-.4),vec3(.13,.19,.1),.035),4);vec3 m=p-vec3(0,.86,-.5);U(h,smax(length(m.xy)-.08,abs(m.z)-.026,.012),3);U(h,smax(length(m.xy)-.06,abs(m.z+.01)-.026,.006),2);U(h,cap(m,vec3(0,0,-.04),vec3(-.032,.032,-.04),.0105),1);
 U(h,box(p-vec3(0,.68,-.505),vec3(.05,.022,.02),.012),5);
 // bretelles
 vec3 e=q-vec3(.2-.28*(p.y-.83),.83,-.015);e.xz=rot(-.12)*e.xz;float v=(length(e.yz/vec2(.225,.285))-1.)*.25;U(h,(length(max(abs(vec2(v,e.x))-vec2(.004,.028),0.))-.012)*.75,4);
 // flammes
 float w=.012*sin(y*38.);vec3 t=r-vec3(w,0,0);U(h,smin(rc(t,vec3(0,.36,0),vec3(0,.24,0),.082,.07),rc(t,vec3(0,.24,0),vec3(0,.06,0),.07,.014),.03)*.8,11);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;if(m==1)return vec3(.78,.03,.025);if(m==2)return vec3(.9,.89,.85);if(m==3){g=1.75;return vec3(.62,.64,.68);}if(m==4){g=.4;return vec3(.03,.032,.04);}if(m==5){g=.9;return vec3(.95,.55,.02);}if(m==11){g=.6;return vec3(1.,.36,.01);}return vec3(1);}
