// Lunettes étoile : la rockstar. Deux étoiles jaunes laquées, verres noirs.
float branche(vec3 q,vec3 a,float r){return min(cap(q,a,vec3(.515,1.435,.02),r),rc(q,vec3(.515,1.435,.02),vec3(.505,1.33,-.13),r,r*1.25));}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz),s=q-vec3(.205,1.365,.495);s.xz=rot(-.18)*s.xz;s.xy=rot(-.08)*s.xy;
 float d=etoile(s.xy,.178,.56)-.02;
 U(h,(length(max(vec2(abs(d-.004)-.012,abs(s.z)-.018),0.))-.017)*.8,1);U(h,smax(d,abs(s.z)-.012,.01)*.8,2);
 U(h,cap(q,vec3(0,1.415,.525),vec3(.05,1.415,.52),.026),1);
 U(h,branche(q,vec3(.385,1.425,.44),.026),1);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){g=.9;return vec3(.95,.56,.015);}if(m==2)return vec3(.012,.01,.02);return vec3(1);}
