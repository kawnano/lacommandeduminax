// Les ballons du décor du Nouvel An : trois ballons en métal (or, argent, rouge) et une étoile, retenus par leurs fils.
float etoile(vec2 p,float r,float rf){const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
void ballon(inout H h,vec3 p,vec3 c,int m){vec3 q=p-c;
 U(h,smin(ell(q,vec3(.27,.32,.27)),rc(q,vec3(0,-.3,0),vec3(0,-.36,0),.03,.045),.05),m);
 U(h,cap(p,vec3(0,0,0),c-vec3(0,.36,0),.006),9);}
H map(vec3 p){H h=H(1e3,0);
 ballon(h,p,vec3(-.32,1.85,.05),1);ballon(h,p,vec3(.3,2.05,-.08),2);ballon(h,p,vec3(.02,1.55,.25),3);
 // l'étoile
 vec3 e=p-vec3(.42,1.45,.22);e.xy=rot(-.25)*e.xy;U(h,(max(etoile(e.xy,.25,.5),abs(e.z)-.03-.04*(1.-length(e.xy)/.25))-.035)*.85,1);
 U(h,cap(p,vec3(0,0,0),vec3(.36,1.22,.22),.006),9);
 // le poids qui les retient
 U(h,smin(box(p-vec3(0,.08,0),vec3(.12,.08,.12),.04),length(p-vec3(0,.19,0))-.05,.04),4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;
 if(m==1){g=1.22;return vec3(.98,.76,.3);}
 if(m==2){g=1.2;return vec3(.85,.87,.92);}
 if(m==3){g=1.25;return vec3(.85,.12,.1);}
 if(m==4){g=1.2;return vec3(.97,.76,.3);}
 if(m==9){g=.3;return vec3(.95);}
 return vec3(.5);}
