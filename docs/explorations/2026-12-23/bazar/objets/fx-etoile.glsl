// Effet : une étoile dorée, gonflée comme un ballon.
const float TOLERANCE=.06;
H map(vec3 p){H h=H(1e3,0);p.y-=1.12;float d=etoile(p.xy,.46,.56);
 U(h,(length(vec2(max(d+.13,0.),p.z*.85))-.17)*.85,1);return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){return vec3(1.,.44,.012);}return vec3(1);}
