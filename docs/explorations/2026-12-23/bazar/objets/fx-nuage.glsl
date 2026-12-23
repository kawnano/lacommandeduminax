// Effet : une bouffée de fumée de dessin animé.
const float TOLERANCE=.06;
H map(vec3 p){H h=H(1e3,0);p.y-=1.12;float d=length(p)-.3;
 d=smin(d,length(p-vec3(-.27,-.05,.06))-.21,.04);d=smin(d,length(p-vec3(.28,-.07,.02))-.2,.04);d=smin(d,length(p-vec3(.12,.21,.1))-.21,.04);d=smin(d,length(p-vec3(-.16,.2,-.06))-.2,.04);
 d=smin(d,length(p-vec3(.03,-.12,.23))-.19,.04);d=smin(d,length(p-vec3(-.02,-.05,-.25))-.2,.04);U(h,d,1);return h;}
vec3 mat(int m,vec3 p,out float g){g=.25;if(m==1){return vec3(.93,.91,.86);}return vec3(1);}
