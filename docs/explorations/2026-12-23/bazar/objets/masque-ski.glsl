// Masque de ski : un grand écran orangé, un cadre blanc épais, un bandeau à rayures.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.385,-.02);
 // la face suit un ovale autour de la tête ; a = le long du visage
 float r=length(c.xz/vec2(.53,.56));float d=(r-1.)*.54+.45*c.y*c.y;float a=atan(c.x,c.z)*.52;
 vec2 w=vec2(a,c.y);vec2 k=abs(w)-vec2(.445,.175)+.13;float f=length(max(k,0.))+min(max(k.x,k.y),0.)-.13;
 f=smax(f,-(length((w-vec2(0,-.215))/vec2(1.,1.1))-.115),.06);
 U(h,(length(max(vec2(abs(f)-.018,abs(d-.01)-.034),0.))-.018)*.7,1);
 U(h,(length(max(vec2(abs(f+.004)-.014,abs(d+.03)-.03),0.))-.02)*.7,2);
 U(h,smax(f,abs(d-.02+.08*dot(w,w))-.014,.01)*.7,3);
 // reflets : deux barres obliques en relief sur l'écran
 float o=w.x+w.y*.55+.235;float z=smax(max(abs(o)-.024,f+.05),d-.041+.08*dot(w,w),.006);z=min(z,smax(max(abs(o-.07)-.011,f+.05),d-.041+.08*dot(w,w),.006));U(h,max(z,-d)*.7,4);
 // bandeau
 float b=(length(c.xz/vec2(.565,.535))-1.)*.55;float e=max(abs(b)-.016,abs(c.y)-.065);e=smax(abs(b)-.018,abs(c.y)-.066,.012);e=max(e,c.z-.34);U(h,e*.8,2);
 float l=max(smax(abs(b)-.027,abs(abs(c.y)-.033)-.0125,.006),c.z-.33);U(h,l*.8,5);
 vec3 q=vec3(abs(c.x),c.yz);vec3 u=q-vec3(.475,0,.315);u.xz=rot(-.95)*u.xz;U(h,box(u,vec3(.045,.09,.026),.018),1);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.7;if(m==1)return vec3(.88,.88,.87);if(m==2){g=.15;return vec3(.02,.02,.028);}if(m==3){g=1.95;return vec3(1.,.27,.03);}if(m==4){g=.9;return vec3(1.,.72,.42);}if(m==5){g=.3;return vec3(.9,.2,.02);}return vec3(1);}
