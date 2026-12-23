// Clé de remontoir : la grosse clé des jouets mécaniques, plantée dans le dos (pièce 1, elle tourne).
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,.78,-.3);float r=length(c.xy);
 // rosace vissée
 U(h,smax(r-.15,abs(c.z)-.04,.022),1);U(h,length(vec2(r-.075,c.z+.045))-.018,1);
 float a=atan(c.y,c.x);float s=mod(a,1.5708)-.7854;U(h,length(vec3(r*cos(s)-.115,r*sin(s),c.z+.04))-.021,2);
 // axe et clé
 float k=cap(c,vec3(0,0,-.03),vec3(0,0,-.32),.045);U(h,k,12);U(h,length(vec2(r-.045,c.z+.17))-.022,12);
 vec3 u=vec3(abs(c.x),c.y,c.z+.33)/vec3(1.28,1.28,1.1);vec2 e=u.xy-vec2(.265,0);e.y*=1.+.35*(e.x);float o=length(e/vec2(1.12,1.));
 float n=abs(o-.135)-.05;n=smin(n,seg(u.xy,vec2(0,0),vec2(.11,0),.062),.07);U(h,(length(max(vec2(n+.03,abs(u.z)-.018),0.))-.03+min(max(n+.03,abs(u.z)-.018),0.))*.8,11);
 U(h,ell(u,vec3(.07,.075,.062)),12);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){g=1.7;return vec3(.62,.64,.69);}if(m==2){g=1.75;return vec3(.4,.42,.46);}if(m==11){g=1.84;return vec3(1.,.62,.17);}if(m==12){g=1.8;return vec3(.95,.52,.12);}return vec3(1);}
