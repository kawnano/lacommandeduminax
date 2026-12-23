// Casque viking : calotte de fer cabossée, bandes dorées à gros rivets, deux cornes démesurées.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.65,-.03),q=vec3(abs(c.x),c.yz);
 float d=ell(c,vec3(.525,.43,.525));d=smax(d,-length(c-vec3(.36,.42,.36))+.17,.05);d=smax(d,-c.y,.02);U(h,d,1);
 // cerclage et bandes en croix
 float r=length(c.xz);float b=smax(abs(r-.53)-.03,abs(c.y-.045)-.06,.022);U(h,b,2);
 float e=ell(c,vec3(.525,.43,.525));U(h,smax(e-.028,min(abs(c.x)-.05,abs(c.z)-.05),.016)+max(0.,-c.y),2);U(h,ell(c-vec3(0,.44,0),vec3(.095,.06,.095)),2);
 vec3 n=ronde(c,12.);U(h,length(n-vec3(0,.045,.56))-.031,3);
 // nasal
 vec3 v=c-vec3(0,-.03,.535);U(h,smax(max(abs(v.x)-.075+.3*max(-v.y,0.),abs(v.y)-.085),abs(v.z)-.03,.022),2);
 // cornes : une coupelle dorée, l'ivoire, trois anneaux creusés
 float k=rc(q,vec3(.46,.17,0),vec3(.68,.2,0),.125,.115);k=smin(k,rc(q,vec3(.68,.2,0),vec3(.82,.38,.0),.115,.085),.08);k=smin(k,rc(q,vec3(.82,.38,0),vec3(.8,.68,.02),.085,.022),.07);
 float o=dot(q-vec3(.6,.19,0),normalize(vec3(1,.25,0)));U(h,k,4);U(h,smax(k-.022,abs(o+.03)-.034,.02),2);U(h,smax(k-.012,abs(o-.075)-.017,.01),5);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;if(m==1){g=1.62;return vec3(.5,.53,.58);}if(m==2){g=1.78;return vec3(.95,.58,.18);}if(m==3){g=1.8;return vec3(.72,.74,.78);}if(m==4){g=.55;return vec3(.86,.76,.56);}if(m==5){g=.4;return vec3(.42,.27,.13);}return vec3(1);}
