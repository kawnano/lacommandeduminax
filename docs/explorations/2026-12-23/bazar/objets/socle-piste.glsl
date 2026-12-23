// Socle : une piste de danse, seize dalles allumées, deux néons sur le bord.
H map(vec3 p){H h=H(1e3,0);
 U(h,box(p-vec3(0,.15,0),vec3(.84,.15,.84),.06),1);
 // les dalles, chacune un vrai pavé bombé
 vec2 c=clamp(floor(p.xz/.39)+.5,-1.5,1.5);vec3 q=vec3(p.x-c.x*.39,p.y-.275,p.z-c.y*.39);int k=int(mod(c.x+1.5+2.*(c.y+1.5)+floor((c.y+1.5)*.5),4.)+.5);
 U(h,box(q,vec3(.178,.065,.178),.03),k==0?2:k==1?3:k==2?4:5);
 // néons et coins chromés
 vec2 e=abs(p.xz)-.72;float b=length(max(e,0.))+min(max(e.x,e.y),0.)-.12;
 U(h,length(vec2(b-.008,p.y-.2))-.032,6);U(h,length(vec2(b-.008,p.y-.095))-.032,7);
 vec3 s=vec3(abs(p.x)-.77,p.y-.15,abs(p.z)-.77);U(h,smax(length(s.xz)-.125,abs(s.y)-.16,.03),8);U(h,length(s-vec3(0,.17,0))-.07,4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;
 if(m==1){return vec3(.025,.018,.05);}if(m==2){return vec3(1.,.06,.35);}if(m==3){return vec3(.03,.7,.95);}if(m==4){return vec3(1.,.62,.03);}if(m==5){return vec3(.42,.08,.95);}
 if(m==6){return vec3(1.,.2,.6);}if(m==7){return vec3(.2,.95,1.);}if(m==8){g=1.8;return vec3(.75,.77,.82);}return vec3(1);}
