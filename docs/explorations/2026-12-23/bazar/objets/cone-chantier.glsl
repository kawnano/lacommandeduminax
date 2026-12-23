// Cône de chantier : posé un peu de travers, avec ses deux bandes blanches.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.65,-.03);c.xy=rot(-.07)*c.xy;c.yz=rot(-.05)*c.yz;float r=length(c.xz),y=c.y;
 float f=.45-.47*y;float d=(r-f)*.905;float k=smax(d,abs(y-.36)-.37,.025);k=smax(k,-smax(r-.06,.62-y,.01),.015);U(h,k,1);
 U(h,length(vec2(r-f-.012,y-.03))-.03,1);
 vec3 b=c-vec3(0,-.005,0);vec2 a=abs(b.xz);float s=max(max(a.x,a.y)-.56,(a.x+a.y)*.7071-.68);U(h,plaque(s,b.y,.032,.02),2);
 U(h,smax(d-.016,abs(y-.27)-.07,.008),3);U(h,smax(d-.016,abs(y-.5)-.05,.008),3);
 // quatre patins sous la semelle
 U(h,box(vec3(a.x-.42,b.y+.04,a.y-.42),vec3(.05,.02,.05),.012),4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.55;if(m==1)return vec3(.95,.17,.008);if(m==2){g=.4;return vec3(.85,.13,.008);}if(m==3){g=.75;return vec3(.9,.9,.9);}if(m==4){g=.3;return vec3(.02,.02,.022);}return vec3(1);}
