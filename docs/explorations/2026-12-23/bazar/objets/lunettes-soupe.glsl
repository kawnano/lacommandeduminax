// Lunettes en cul de bouteille : les verres sont si épais que les yeux ont doublé de taille. Pont réparé au ruban adhésif.
float branche(vec3 q,vec3 a,float r){return min(cap(q,a,vec3(.515,1.435,.02),r),rc(q,vec3(.515,1.435,.02),vec3(.505,1.33,-.13),r,r*1.25));}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz),s=q-vec3(.195,1.365,.5);s.xz=rot(-.16)*s.xz;float r=length(s.xy),sg=p.x<0.?-1.:1.;
 U(h,(length(max(vec2(abs(r-.17)-.012,abs(s.z)-.03),0.))-.022)*.9,1);
 // verres : une galette, puis un dôme, comme un fond de bouteille
 float v=smax(r-.165,abs(s.z)-.026,.01);v=min(v,smax(length(s-vec3(0,0,-.13))-.215,-s.z,.01));U(h,v,2);
 U(h,length(vec2(r-.138,s.z-.034))-.011,3);
 // les yeux grossis, qui louchent un peu
 vec2 e=s.xy-vec2(-.022,-.006);float o=length(s-vec3(0,0,-.13))-.215;U(h,max(-s.z,smax(o-.012,(length(e/vec2(.066,.088))-1.)*.066,.012)*.8),4);
 vec3 l=p-vec3(sg*.195,1.365,.5);U(h,max(-s.z,min(smax(o-.022,length(l.xy-vec2(-sg*.03+.026,.036))-.022,.008),smax(o-.022,length(l.xy-vec2(-sg*.03-.02,-.042))-.012,.006))*.8),5);
 U(h,cap(q,vec3(0,1.385,.525),vec3(.04,1.385,.52),.026),1);U(h,box(p-vec3(0,1.385,.525),vec3(.034,.05,.058),.018),6);
 U(h,branche(q,vec3(.375,1.41,.45),.031),1);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;if(m==1)return vec3(.085,.028,.012);if(m==2){g=1.;return vec3(.68,.84,.86);}if(m==3)return vec3(.42,.66,.7);if(m==4)return vec3(.008,.007,.012);if(m==5)return vec3(.95);if(m==6){g=.35;return vec3(.85,.83,.76);}return vec3(1);}
