// Socle : un nuage bien rebondi, un petit arc-en-ciel planté derrière.
H map(vec3 p){H h=H(1e3,0);float r=length(p.xz);
 float d=smax(ell(p-vec3(0,.14,0),vec3(.78,.24,.72)),p.y-.33,.06);
 // les bosses du tour, irrégulières
 for(int i=0;i<10;i++){float a=float(i)*.6283+.2,k=.5+.5*sin(float(i)*2.4),R=.17+.05*k;d=smin(d,length(p-vec3(.72*sin(a),R*.86,.66*cos(a)))-R,.05);}
 d=smin(d,length(p-vec3(.5,.24,.62))-.12,.04);d=smin(d,length(p-vec3(-.62,.27,.42))-.12,.04);
 d=smin(d,length(p-vec3(.66,.25,-.44))-.2,.05);d=smin(d,length(p-vec3(.63,.2,-.58))-.2,.05);float plat=length(p.xz)-.56;d=smax(d,.0-p.y,.03);d=max(d,-max(plat,.34-p.y));U(h,d,1);
 // l'arc-en-ciel, derrière à gauche, trois boudins
 vec3 q=p-vec3(.2,.2,-.4);q.xz=rot(-.32)*q.xz;vec2 c=vec2(length(q.xy),q.z);
 U(h,max(length(c-vec2(.46,0))-.062,-q.y-.16),2);U(h,max(length(c-vec2(.35,0))-.062,-q.y-.16),3);U(h,max(length(c-vec2(.24,0))-.062,-q.y-.16),4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.35;if(m==1){return vec3(.9,.92,.95);}g=.8;
 if(m==2){return vec3(.95,.07,.1);}if(m==3){return vec3(1.,.5,.02);}if(m==4){return vec3(.04,.42,.85);}return vec3(1);}
