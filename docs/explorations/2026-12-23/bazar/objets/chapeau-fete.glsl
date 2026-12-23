// Chapeau de fête : cône de carton à pois en relief, collerette froncée, pompon.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(-.03,1.72,-.03);c.xy=rot(.1)*c.xy;float r=length(c.xz),y=c.y,a=atan(c.x,c.z);
 float f=.385-.6*y;float d=(r-f)*.857;U(h,smax(d,abs(y-.29)-.3,.02),1);
 for(int j=0;j<4;j++){float J=float(j),n=j==0?7.:j==1?6.:j==2?4.:3.,Y=.1+.125*J;vec3 k=vec3(c.xz*rot(J*.55),y).xzy;vec3 u=ronde(k,n);float o=length(vec2(u.x,(y-Y)*1.17))-(.05-.003*J);U(h,smax(d-.02,o,.012),2+j%3);}
 float w=.02*sin(a*18.);vec2 s=vec2(r-.4,y-.0-w);U(h,(length(max(abs(s)-vec2(.045,.004),0.))-.02)*.6,5);
 float m=length(c-vec3(0,.6,0))-.095;vec3 k=c-vec3(0,.6,0);if(m<.06){vec3 n=nor0(k);m+=.016*sin(n.x*15.)*sin(n.y*15.)*sin(n.z*15.);m*=.7;}U(h,m,5);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;if(m==1)return vec3(.03,.13,.62);if(m==2)return vec3(.95,.55,.02);if(m==3)return vec3(.88,.05,.16);if(m==4)return vec3(.88,.88,.86);if(m==5){g=.25;return vec3(.92,.08,.2);}return vec3(1);}
