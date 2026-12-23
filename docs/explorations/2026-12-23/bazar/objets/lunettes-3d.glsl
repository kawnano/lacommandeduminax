// Lunettes de cinéma en relief : du carton blanc plié, un verre rouge, un verre bleu.
float cadre(vec2 p,vec2 b,float r){vec2 w=abs(p)-b+r;return length(max(w,0.))+min(max(w.x,w.y),0.)-r;}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 vec3 s=p-vec3(0,1.375,.515);s.z+=.42*s.x*s.x;vec2 a=vec2(abs(s.x),s.y);
 // la face : un bandeau de carton, une encoche pour le nez, deux fenêtres
 float f=cadre(s.xy,vec2(.44,.135),.035);f=smax(f,-(length((s.xy-vec2(0,-.15))/vec2(1.,1.35))-.085),.03);
 float v=cadre(a-vec2(.205,.005),vec2(.135,.082),.02);
 U(h,plaque(max(f,-v),s.z,.016,.007)*.75,1);
 U(h,plaque(max(v-.012,s.x),s.z,.0105,.004)*.75,2);U(h,plaque(max(v-.012,-s.x),s.z,.0105,.004)*.75,3);
 // les branches : deux bandes de carton pliées, crochet derrière l'oreille
 vec3 b=q-vec3(.482,1.44,.2);b.xz=rot(.19)*b.xz;U(h,box(b,vec3(.0135,.05,.235),.007),1);U(h,box(q-vec3(.525,1.42,-.07),vec3(.0135,.07,.06),.007),1);
 // une bande rouge et une bande bleue imprimées sur les branches
 float t=abs(b.x)-.0185;U(h,max(max(t,abs(b.y-.017)-.012),abs(b.z)-.19),p.x<0.?2:3);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.2;if(m==1)return vec3(.86,.85,.8);g=1.;if(m==2)return vec3(.75,.012,.015);if(m==3)return vec3(.01,.16,.72);return vec3(1);}
