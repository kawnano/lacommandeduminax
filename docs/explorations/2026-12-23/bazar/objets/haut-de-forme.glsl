// Haut-de-forme de velours prune, un peu de travers, ruban de satin et boucle dorée.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.66,-.03);
 // bord roulé sur les côtés
 vec3 b=c;b.y-=.3*b.x*b.x-.1*b.z*b.z;float r=length(b.xz/vec2(1.,1.04));
 U(h,smax(r-.68,abs(b.y-.012)-.022,.03)*.8,1);U(h,length(vec2(r-.68,b.y-.012))*.8-.026,2);
 // tuyau évasé et penché
 vec3 k=c;float y=clamp(k.y,0.,.7);k.x-=.22*y*y;k.y-=.12*k.x*smoothstep(.3,.7,k.y);r=length(k.xz);float f=.445+.02*exp(-y*14.)+.19*y*y;
 float t=smax(r-f,abs(k.y-.3)-.31,.05);t=smax(t,-smax(r-f+.045,.575-k.y,.03),.02);t=smax(t,-b.y,.01);U(h,t*.8,1);U(h,length(vec2(r-f+.012,k.y-.6))*.8-.024,2);
 // ruban et boucle
 U(h,max(pose(r-f,abs(k.y-.115)-.075,.018),-b.y)*.8,3);U(h,smax(r-f-.026,abs(abs(k.y-.115)-.058)-.007,.006)*.8+max(0.,.01-b.y),4);
 vec3 u=k-vec3(0,.115,.475);u.yz=rot(.06)*u.yz;float q=max(abs(u.x)-.095,abs(u.y)-.075);U(h,plaque(abs(q)-.02,u.z,.026,.012),5);U(h,cap(u,vec3(-.02,0,.01),vec3(.09,0,.012),.013),5);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.1;if(m==1)return vec3(.075,.018,.11);if(m==2){g=.45;return vec3(.13,.03,.18);}if(m==3){g=.8;return vec3(.7,.03,.09);}if(m==4){g=.7;return vec3(.4,.012,.045);}if(m==5){g=1.85;return vec3(1.,.66,.2);}return vec3(1);}
