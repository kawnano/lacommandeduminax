// Les cadeaux du décor de Noël : trois paquets, rubans et nœuds.
float noeud(vec3 p){vec3 q=vec3(abs(p.x),p.yz);q-=vec3(.075,.03,0);q.xy=rot(-.6)*q.xy;float d=tor(q.yxz*vec3(1.5,1,1.1),.06,.02);return min(d,length(p)-.035);}
void paquet(inout H h,vec3 p,vec3 c,vec3 t,float a,int papier,int ruban){vec3 q=p-c;q.xz=rot(a)*q.xz;q.y-=t.y;
 U(h,box(q,t,.02),papier);
 float r=min(box(q,vec3(.045,t.y+.006,t.z+.006),.01),box(q,vec3(t.x+.006,t.y+.006,.045),.01));U(h,r,ruban);
 U(h,noeud(q-vec3(0,t.y+.02,0))*.9,ruban);}
H map(vec3 p){H h=H(1e3,0);
 paquet(h,p,vec3(-.16,0,.05),vec3(.32,.26,.28),.25,1,4);
 paquet(h,p,vec3(-.18,.52,.06),vec3(.19,.16,.17),-.35,3,5);
 paquet(h,p,vec3(.42,0,.2),vec3(.22,.18,.2),-.5,2,6);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.35;
 if(m==1){return mix(vec3(.6,.04,.04),vec3(.75,.08,.06),step(.5,fract((p.x+p.y)*7.)));}
 if(m==2){return vec3(.05,.3,.15);}
 if(m==3){return mix(vec3(.9,.9,.88),vec3(.15,.35,.85),step(.7,fract(p.y*10.+p.x*3.)));}
 if(m==4){g=1.25;return vec3(.96,.74,.3);}if(m==5){g=.4;return vec3(.75,.06,.05);}if(m==6){g=1.2;return vec3(.85,.86,.9);}
 return vec3(.5);}
