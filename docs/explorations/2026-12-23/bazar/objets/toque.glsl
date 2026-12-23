// Toque de chef : un gros champignon de tissu plissé, posé de travers, avec son étoile d'or.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.65,-.03);float a=atan(c.x,c.z),r=length(c.xz);
 U(h,smax(abs(r-.475)-.035,abs(c.y-.11)-.125,.025),1);U(h,smax(r-.46,abs(c.y-.12)-.1,.02),1);
 // liseré tricolore de grand chef
 U(h,smax(abs(r-.514)-.014,abs(c.y-.205)-.013,.006),4);U(h,smax(abs(r-.514)-.014,abs(c.y-.155)-.013,.006),5);
 vec3 k=c-vec3(.04,.42,-.01);k.xy=rot(.1)*k.xy;float s=smoothstep(.26,-.1,k.y);float pl=.075*pow(cos(a*5.+.4*sin(a*2.+1.)),6.)-.014;
 float f=ell(k,vec3(.63,.3,.61));f=smin(f,ell(k-vec3(-.12,.07,.05),vec3(.42,.19,.42)),.12);f=smin(f,smax(rc(c,vec3(0,.2,0),vec3(.02,.36,0),.47,.52)+.02,c.y-.5,.1),.06);
 f=smax(f+pl*s*smoothstep(.08,.4,length(k.xz)),.215-c.y,.03);U(h,f*.6,2);
 vec3 e=c-vec3(0,.09,.522);U(h,plaque(etoile(e.xy,.078,.5)-.014,e.z,.022,.013),3);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.25;if(m==1)return vec3(.88,.87,.84);if(m==2)return vec3(.9,.89,.86);if(m==3){g=1.82;return vec3(1.,.64,.18);}if(m==4)return vec3(.015,.06,.42);if(m==5)return vec3(.75,.02,.03);return vec3(1);}
