// Socle : le tas d'or de la mine, des pièces et quatre gemmes.
float gem(vec3 p,float r){vec3 q=abs(p);float o=max(q.x*.866+q.z*.5,q.z);return max(max(o,q.y*.75),(o+(p.y>0.?p.y*1.5:-p.y*.95))*.72)-r;}
const float TOLERANCE=.045;
float ecu(vec3 q,float s){float l=length(q.xz);return smax(plaque(l-s,q.y,.026,.014),-plaque(l-s+.035,abs(q.y)-.026,.009,.004),.006);}
H map(vec3 p){H h=H(1e3,0);float r=length(p.xz);
 float t=smax(ell(p-vec3(0,-.02,0),vec3(.88,.42,.88)),p.y-.29,.05);t=smax(t,-p.y,.02);U(h,t,1);if(t>.3){h.d=t-.15;return h;}
 // les pièces en couronnes, chacune penchée à sa façon ; on ne regarde que les plus proches
 float a=atan(p.x,p.z);U(h,ecu(p-vec3(0,.314,0),.185),2);
 for(int k=0;k<4;k++){float n=k==0?6.:k==1?13.:k==2?15.:17.,R=k==0?.375:k==1?.6:k==2?.75:.88,u=a/6.2831853*n-float(k)*.37,b=floor(u);
  for(int e=-1;e<3;e++){float i=mod(b+float(e),n),f=i*5.3+float(k)*17.,t=(i+float(k)*.37)/n*6.2831853,r2=R+(k==0?0.:.045*sin(f*2.1));
   float inc=k==0?0.:mix(.15,1.,(r2-.5)/.4)+.35*sin(f*1.7),y=k==0?.314:max(min(.42*sqrt(max(0.,1.-r2*r2/.8649))-.02,.285)+.014,.15*abs(sin(inc))+.03);
   vec3 q=p-vec3(r2*sin(t),y,r2*cos(t));if(dot(q,q)>.09)continue;q.xz=rot(t)*q.xz;q.yz=rot(inc)*q.yz;q.xy=rot(k==0?0.:.35*sin(f*2.7))*q.xy;
   U(h,ecu(q,k==0?.18:.15),int(mod(i+float(k),2.))==0?2:3);}}
 // gemmes
 for(int i=0;i<4;i++){float a=i==0?.35:i==1?-1.:i==2?2.4:-2.5;vec3 q=p-vec3(.78*sin(a),.27,.78*cos(a));q.xz=rot(a)*q.xz;q.yz=rot(.55)*q.yz;U(h,gem(q,.115)*.9,4+i);}
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;
 if(m==1){return vec3(.62,.22,.01);}if(m==2){return vec3(1.,.5,.03);}if(m==3){g=1.65;return vec3(1.,.55,.1);}
 if(m==4){g=1.;return vec3(.9,.02,.06);}if(m==5){g=1.;return vec3(.02,.7,.22);}if(m==6){g=1.;return vec3(.03,.22,.95);}if(m==7){g=1.;return vec3(.42,.05,.85);}return vec3(1);}
