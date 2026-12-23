// Sombrero : une soucoupe de paille, frise en zigzag, et des pompons tout autour.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.66,-.03);float r=length(c.xz),y=c.y,a=atan(c.x,c.z);
 // bord relevé
 float w=y-.55*pow(max(r-.45,0.),2.)*1.35+.02;float b=smax(smax(abs(w)-.024,r-.94,.03),.4-r,.01)*.72;U(h,b,1);U(h,length(vec2(r-.94,w-.01))*.8-.036,2);
 // calotte haute
 float f=.47-.36*y-.09*sin(y*5.);float d=smax((r-f)*.88,y-.6,.14);d=smax(d,-y-.03,.02);U(h,d*.9,1);
 U(h,pose(d,abs(y-.075)-.05,.026)*.9,2);U(h,pose(d,abs(y-.165)-.02,.02)*.9,3);
 float z=abs(fract(a*1.9099)-.5)*2.;U(h,pose(d,(abs(y-.255-.085*z)-.024)*.8,.022)*.8,4);
 // frise du bord
 float q=abs(fract(a*2.8648)-.5)*2.;U(h,smax(abs(w-.012)-.028,(abs(r-.67-.09*q)-.022)*.8,.006)*.62,4);U(h,smax(abs(w-.012)-.026,abs(r-.835)-.02,.006)*.7,3);
 // pompons
 vec3 n=ronde(vec3(c.x,c.y,c.z),14.);U(h,length(n-vec3(0,.075,1.0))-.062,2);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.25;if(m==1)return vec3(.88,.56,.16);if(m==2){g=.35;return vec3(.8,.03,.04);}if(m==3){g=.35;return vec3(.01,.36,.2);}if(m==4){g=.35;return vec3(.02,.2,.62);}return vec3(1);}
