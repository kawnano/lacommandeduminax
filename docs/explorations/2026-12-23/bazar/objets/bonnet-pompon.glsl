// Bonnet à pompon : grosses côtes tricotées, revers épais, pompon énorme.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.64,-.03);float r=length(c.xz),a=atan(c.x,c.z),y=c.y;
 float co=.02*abs(sin(a*13.))*smoothstep(.0,.3,r);
 float d=smax(ell(c-vec3(0,.02,0),vec3(.515,.47,.515)),-y,.02);float s=(d-co)*.75;U(h,s,1);
 U(h,smax(s-.016,abs(y-.245)-.045,.012),3);
 float e=smax(abs(r-.52)-.03,abs(y-.055)-.085,.03)-.028*abs(sin(a*13.));U(h,e*.72,2);
 vec3 k=c-vec3(0,.56,0);float m=length(k)-.165;if(m<.08){vec3 n=nor0(k);float b=sin(n.x*14.+n.y*3.)*sin(n.y*14.+n.z*3.)*sin(n.z*14.+n.x*3.);m=(m+.03*b)*.62;}U(h,m,4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.12;if(m==1)return vec3(.03,.2,.17);if(m==2)return vec3(.85,.3,.04);if(m==3)return vec3(.88,.82,.68);if(m==4)return vec3(.9,.85,.74);return vec3(1);}
