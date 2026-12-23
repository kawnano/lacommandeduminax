// Lunettes pixel : la frime ultime, en gros cubes noirs, avec leurs reflets blancs en escalier.
const float C=.056;
// Une rangée de cubes, de la colonne a à la colonne b, à la ligne j (comptée vers le bas).
float rangee(vec3 p,float a,float b,float j,float e){return box(p-vec3((a+b)*.5*C,1.505-j*C,.495),vec3((b-a)*.5*C,C*.5+.001,e),.007);}
float cube(vec3 p,float i,float j){return box(p-vec3((i+.5)*C,1.505-j*C,.53),vec3(C*.5-.003,C*.5-.003,.016),.007);}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 float d=rangee(q,-1.,8.8,0.,.036);d=min(d,rangee(q,1.,7.5,1.,.036));d=min(d,rangee(q,1.,7.5,2.,.036));d=min(d,rangee(q,2.,6.5,3.,.036));d=min(d,rangee(q,3.,5.5,4.,.036));U(h,d,1);
 // branches en marches d'escalier
 U(h,box(q-vec3(.494,1.505,.26),vec3(.026,C*.5+.004,.27),.007),1);U(h,box(q-vec3(.512,1.505-C,-.02),vec3(.026,C*.5+.004,.09),.007),1);U(h,box(q-vec3(.53,1.505-2.*C,-.1),vec3(.026,C*.5+.004,.05),.007),1);
 // reflets : deux diagonales du même côté sur chaque verre
 float r=1e3;for(int k=0;k<2;k++){float o=k==0?-6.5:2.;r=min(r,cube(p,o,1.));r=min(r,cube(p,o+1.,2.));r=min(r,cube(p,o+2.,1.));r=min(r,cube(p,o+3.,2.));}U(h,r,2);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.85;if(m==1)return vec3(.012,.012,.016);if(m==2){g=.6;return vec3(.9,.92,.95);}return vec3(1);}
