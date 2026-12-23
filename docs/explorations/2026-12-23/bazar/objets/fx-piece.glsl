// Effet : la pièce Minax, un M en relief des deux côtés.
const float TOLERANCE=.06;
H map(vec3 p){H h=H(1e3,0);p.y-=1.15;float r=length(p.xy);
 U(h,plaque(r-.42,p.z,.05,.02),1);
 U(h,length(vec2(max(abs(r-.425)-.035,0.),max(abs(p.z)-.055,0.)))-.03,2);
 vec2 q=vec2(abs(p.x),p.y);float m=min(seg(q,vec2(.17,-.17),vec2(.17,.17),.05),seg(q,vec2(.17,.17),vec2(0,-.04),.05));
 U(h,plaque(m,p.z,.09,.02),2);return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;if(m==1){return vec3(.8,.27,.01);}if(m==2){return vec3(1.,.5,.03);}return vec3(1);}
