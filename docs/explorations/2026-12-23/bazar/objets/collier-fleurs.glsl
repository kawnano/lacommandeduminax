// Collier de fleurs : quatorze fleurs charnues, quatre couleurs, accueil au soleil.
H map(vec3 p){H h=H(1e3,0);const float N=14.;float a=atan(p.x,p.z),P=6.2831853/N,i0=floor(a/P+.5);
 vec3 c=p-vec3(0,.965,.01);float b0=length(vec2(length(p.xz)-.275,c.y+.36*c.z-.6*p.x*p.x));if(b0>.3){U(h,b0-.17,5);return h;}
 for(int j=-1;j<=1;j++){float i=i0+float(j),A=i*P;vec3 n=vec3(sin(A),0,cos(A));vec3 o=n*.29;o.y=-.36*o.z+.05*n.x*n.x+(mod(i+N,2.)<.5?.012:-.012);
  i=mod(i+N,N);vec3 z=normalize(n+vec3(0,.42,0)),x=vec3(cos(A),0,-sin(A)),y=cross(z,x);vec3 q=c-o;q=vec3(dot(q,x),dot(q,y),dot(q,z));
  float t=atan(q.x,q.y)+i*1.3;float s=mod(t+.6283,1.2566)-.6283,r=length(q.xy);vec3 u=vec3(r*sin(s),r*cos(s),q.z-.25*r);
  int m=int(mod(i,4.));U(h,ell(u-vec3(0,.06,0),vec3(.041,.05,.024))*.85,1+m);U(h,length(q-vec3(0,0,.016))-.031,6);}
 U(h,b0-.022,5);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;if(m==1)return vec3(.9,.06,.2);if(m==2)return vec3(.92,.9,.84);if(m==3)return vec3(.95,.32,.02);if(m==4)return vec3(.42,.08,.6);if(m==5)return vec3(.04,.3,.06);if(m==6)return vec3(.98,.66,.04);return vec3(1);}
