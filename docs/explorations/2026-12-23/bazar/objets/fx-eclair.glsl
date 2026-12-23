// Effet : un éclair jaune bien épais.
const float TOLERANCE=.06;
float zig(vec2 p){vec2 v[6]=vec2[6](vec2(.12,.44),vec2(-.24,-.04),vec2(-.02,-.04),vec2(-.1,-.44),vec2(.25,.1),vec2(.03,.1));float d=dot(p-v[0],p-v[0]),s=1.;
 for(int i=0,j=5;i<6;j=i,i++){vec2 e=v[j]-v[i],w=p-v[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;}return s*sqrt(d);}
H map(vec3 p){H h=H(1e3,0);p.y-=1.15;U(h,plaque(zig(p.xy)-.05,p.z,.115,.05),1);return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){return vec3(1.,.6,.01);}return vec3(1);}
