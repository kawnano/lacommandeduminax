// Médaille d'or : ruban tricolore, disque épais, étoile en relief.
H map(vec3 p){H h=H(1e3,0);float t=smax(rc(p,vec3(0,.6,0),vec3(0,.88,0),.302,.245),.475-p.y,.025);
 // ruban : trois bandes qui épousent le torse, puis le tour du cou
 vec2 q=vec2(abs(p.x),p.y);vec2 A=vec2(0,.735),B=normalize(vec2(.2,.27));float u=dot(q-A,vec2(B.y,-B.x)),l=dot(q-A,B);float s=abs(t-.02)-.0135;float cou=(length(p.xz)-.232);
 float c0=max(max(-l-.02,-p.z),p.y-1.),z0=p.z-.12,yy=p.y-.985;
 U(h,min(smax(s,max(abs(u)-.046,c0),.006),smax(abs(cou)-.0135,max(abs(yy)-.046,z0),.006))*.8,2);
 U(h,min(smax(s-.007,max(abs(u+.031)-.0155,c0),.006),smax(abs(cou)-.0205,max(abs(yy-.031)-.0155,z0),.006))*.8,1);
 U(h,min(smax(s-.007,max(abs(u-.031)-.0155,c0),.006),smax(abs(cou)-.0205,max(abs(yy+.031)-.0155,z0),.006))*.8,3);
 // médaille
 vec3 c=p-vec3(0,.635,.355);c.yz=rot(.03)*c.yz;float r=length(c.xy);U(h,smax(r-.128,abs(c.z)-.026,.018),4);U(h,length(vec2(r-.115,c.z-.022))-.0185,4);
 U(h,plaque(etoile(c.xy-vec2(0,-.003),.068,.5)-.012,c.z-.03,.02,.012),5);U(h,anneau((c-vec3(0,.145,0)).zyx,.03,.0125),4);U(h,box(c-vec3(0,.165,-.012),vec3(.045,.014,.022),.01),4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;if(m==1)return vec3(.75,.02,.03);if(m==2)return vec3(.88,.88,.86);if(m==3)return vec3(.015,.07,.45);if(m==4){g=1.82;return vec3(1.,.62,.16);}if(m==5){g=1.9;return vec3(1.,.76,.32);}return vec3(1);}
