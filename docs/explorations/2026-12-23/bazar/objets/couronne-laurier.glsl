// Couronne de laurier en or : deux branches qui se rejoignent sur le front, feuilles épaisses et baies.
float feuille(vec3 p,vec3 a,vec3 b,vec3 n,float w){vec3 e=b-a;float l=length(e);e/=l;vec3 s=normalize(cross(e,n)),q=p-(a+b)*.5;vec3 k=vec3(dot(q,s),dot(q,normalize(cross(s,e))),dot(q,e));k.y+=1.1*k.x*k.x;
 float t=clamp(k.z/l+.5,0.,1.);float f=(length(vec2(k.x*(1.+.35*t),k.z*w/(l*.5)))-w);return max(length(max(vec2(f+.012,abs(k.y)-.006),0.))-.012,f)*.6;}
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.665,-.03);c.y-=.1*c.z;vec3 q=vec3(abs(c.x),c.yz);
 float r=length(c.xz),a=atan(q.x,q.z);U(h,max(length(vec2(r-.468,c.y))-.021,.16-a),2);
 const float N=9.;float P=(3.1416-.12)/N;float i0=floor((a-.12)/P);
 for(int j=-1;j<=2;j++){float i=i0+float(j);if(i<0.||i>=N)continue;float A=.12+(i+.98)*P;float B=A-P*1.35;vec3 u=vec3(sin(A),0,cos(A)),v=vec3(sin(B),0,cos(B));
  U(h,feuille(q,u*.47,v*.555+vec3(0,.165,0),u+vec3(0,.2,0),.068),1);U(h,feuille(q,u*.475,v*.57+vec3(0,-.075,0),u+vec3(0,.5,0),.06),1);
  if(mod(i,2.)<.5)U(h,length(q-u*.535-vec3(0,.045,0))-.032,3);}
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){g=1.8;return vec3(1.,.63,.17);}if(m==2){g=1.7;return vec3(.8,.42,.09);}if(m==3){g=1.9;return vec3(1.,.74,.3);}return vec3(1);}
