// Monocle : un gros anneau d'or, son reflet, et la chaînette qui passe derrière l'oreille.
H map(vec3 p){H h=H(1e3,0);vec3 s=p-vec3(.185,1.365,.475);s.xz=rot(-.24)*s.xz;
 float r=length(s.xy);U(h,length(vec2(r-.145,s.z))-.027,1);U(h,length(vec2(r-.145,s.z-.024))-.012,3);
 // reflet du verre : un croissant posé contre le bord
 float a=atan(s.y,-s.x);U(h,max(length(vec2(r-.112,s.z-.006))-.0115,(abs(a-.75)-.42)*.11)*.9,2);
 // cran et anneau
 U(h,length(s-vec3(.16,-.055,0))-.024,1);
 // chaînette : des perles sur une courbe qui pend sous la joue
 vec3 A=vec3(.34,1.3,.425),B=vec3(.52,.96,.42),D=vec3(.535,1.33,-.05);float c=1e3;
 for(int i=0;i<25;i++){float t=float(i)/24.;vec3 k=mix(mix(A,B,t),mix(B,D,t),t);c=min(c,length(p-k)-(i%2==0?.0195:.0165));}U(h,c,1);
 U(h,cap(p,vec3(.52,1.43,-.02),vec3(.535,1.31,-.08),.018),1);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){g=1.85;return vec3(1.,.66,.2);}if(m==3){g=1.9;return vec3(1.,.8,.42);}if(m==2){g=1.;return vec3(.93,.96,1.);}return vec3(1);}
