// Effet : un cœur rouge bien dodu.
const float TOLERANCE=.06;
H map(vec3 p){H h=H(1e3,0);p.y-=1.13;float d=coeur(p.xy/.72)*.72;
 U(h,(length(vec2(max(d+.17,0.),p.z*.8))-.2)*.85,1);return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){return vec3(.95,.035,.08);}return vec3(1);}
