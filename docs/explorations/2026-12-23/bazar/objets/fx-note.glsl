// Effet : deux croches liées.
const float TOLERANCE=.06;
H map(vec3 p){H h=H(1e3,0);p.y-=1.15;float d=1e3;
 for(int i=0;i<2;i++){float s=float(i)*2.-1.;vec3 q=p-vec3(s*.24-.07,-.3+s*.05,0);q.xy=rot(-.4)*q.xy;d=min(d,ell(q,vec3(.165,.125,.12)));d=smin(d,cap(p,vec3(s*.24+.045,-.27+s*.05,0),vec3(s*.24+.045,.3+s*.05,0),.042),.03);}
 vec3 b=p-vec3(.045,.29,0);b.y-=b.x*.21;d=smin(d,box(b,vec3(.283,.085,.065),.05),.03);U(h,d,1);return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){return vec3(.32,.05,.75);}return vec3(1);}
