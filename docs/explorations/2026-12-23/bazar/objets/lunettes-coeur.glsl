// Lunettes en cœur : deux gros cœurs rouges laqués, verres framboise bombés.
float branche(vec3 q,vec3 a,float r){return min(cap(q,a,vec3(.515,1.435,.02),r),rc(q,vec3(.515,1.435,.02),vec3(.505,1.33,-.13),r,r*1.25));}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz),s=q-vec3(.195,1.355,.49);s.xz=rot(-.2)*s.xz;s.xy=rot(-.1)*s.xy;
 const float E=.285;float d=coeur(s.xy/E+vec2(0,.03))*E-.012;
 U(h,(length(max(vec2(abs(d)-.007,abs(s.z)-.018),0.))-.016)*.8,1);U(h,smax(d,abs(s.z)-.02+.1*dot(s.xy,s.xy),.012)*.8,2);
 U(h,cap(q,vec3(0,1.385,.515),vec3(.06,1.4,.51),.027),1);
 U(h,branche(q,vec3(.365,1.425,.42),.026),1);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1)return vec3(.82,.02,.035);if(m==2)return vec3(.3,.004,.03);return vec3(1);}
