// Canard de bain, installé sur un matelas de mousse. Sa tête (pièce 1) regarde autour de lui.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.66,-.03),q=vec3(abs(c.x),c.yz);
 // la mousse : des bulles serrées qui couvrent le crâne
 float m=smax(ell(c-vec3(0,-.02,0),vec3(.45,.24,.45)),-c.y-.03,.02);
 for(int i=0;i<26;i++){float f=float(i),a=f*2.39996,s=sqrt((f+.5)/26.);vec3 o=vec3(.47*s*sin(a),.235*sqrt(max(0.,1.-s*s*.98))-.0,.47*s*cos(a));m=smin(m,length(c-o)-.085-.035*sin(f*5.3),.018);}U(h,m,1);
 // corps, queue relevée, ailes
 vec3 b=c-vec3(0,.31,-.04);float d=ell(b,vec3(.29,.19,.33));d=smin(d,rc(b,vec3(0,.02,-.2),vec3(0,.17,-.38),.13,.035),.1);d=smin(d,ell(b-vec3(0,.08,.14),vec3(.18,.18,.17)),.1);U(h,d,2);
 vec3 w=q-vec3(.27,.34,-.07);w.xy=rot(.2)*w.xy;U(h,smin(ell(w,vec3(.055,.1,.17)),rc(w,vec3(0,.03,-.08),vec3(.02,.11,-.21),.06,.025),.05),2);
 // tête : pièce mobile
 vec3 t=c-vec3(0,.55,.12),u=vec3(abs(t.x),t.yz);U(h,smin(length(t)-.205,ell(t-vec3(0,.19,-.03),vec3(.03,.045,.05)),.05),11);
 float bec=smin(ell(t-vec3(0,-.02,.23),vec3(.105,.036,.1)),ell(t-vec3(0,-.055,.2),vec3(.075,.026,.08)),.012);U(h,bec,12);
 U(h,ell(u-vec3(.095,.05,.165),vec3(.033,.045,.026)),13);U(h,length(t-vec3(.105,.07,.187))-.0115,14);U(h,length(t-vec3(-.085,.07,.19))-.0115,14);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;if(m==1){g=.75;return vec3(.86,.92,.95);}if(m==2||m==11)return vec3(.96,.56,.012);if(m==12)return vec3(.92,.17,.01);if(m==13){g=1.;return vec3(.008);}if(m==14)return vec3(.95);return vec3(1);}
