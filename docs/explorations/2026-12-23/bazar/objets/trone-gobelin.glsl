// Le trône du gobelin : or biscornu, coussin rouge, gemmes et deux petits crânes rigolos.
void crane(inout H h,vec3 p,float s){p/=s;vec3 q=vec3(abs(p.x),p.yz);H k=H(1e3,0);
 U(k,smin(ell(p-vec3(0,.05,0),vec3(.16,.145,.15)),box(p-vec3(0,-.09,.04),vec3(.085,.06,.07),.035),.06),4);
 U(k,ell(q-vec3(.066,.035,.125),vec3(.044,.052,.04)),5);U(k,ell(p-vec3(0,-.03,.15),vec3(.018,.024,.02)),5);
 U(k,max(min(abs(p.x)-.009,1.),max(abs(p.y+.115)-.035,abs(p.z-.11)-.012)),5);U(h,k.d*s,k.m);}
float gemme(vec3 p,float r){vec3 q=abs(p);q.z*=1.1;return max(max(q.x*.9+q.y*.42,q.y*.95),max(q.z*.9+max(q.x,q.y)*.62,q.z+.0))*.85-r*.8;}
H map(vec3 p){H h=H(1e3,0);vec3 w=p;w.x+=.05*sin(p.y*3.)*smoothstep(.6,1.6,p.y);vec3 q=vec3(abs(w.x),w.yz);
 // l'assise et ses pieds griffus
 U(h,box(p-vec3(0,.46,.05),vec3(.7,.17,.55),.08),1);U(h,box(p-vec3(0,.46,.075),vec3(.52,.085,.56),.04),2);
 vec3 f=vec3(abs(p.x)-.56,p.y,p.z>.05?p.z-.46:-(p.z+.38));U(h,smin(smin(rc(f,vec3(0,.38,0),vec3(.03,.16,.06),.13,.09),ell(f-vec3(.03,.1,.1),vec3(.14,.1,.17)),.08),1e3,.01),1);
 for(int i=0;i<3;i++)U(h,ell(vec3(abs(p.x),p.yz)-vec3(.505+.085*float(i),.055,.71-.03*abs(float(i)-1.)),vec3(.035,.045,.07)),4);
 // le dossier : un écu aux trois pointes tordues
 float bo=length(max(vec2(q.x-.36,abs(q.y-1.13)-.42),0.))-.2;
 float ec=plaque(bo,w.z+.42,.1,.06);
 vec2 g=vec2(q.x,q.y);ec=smin(ec,rc(q,vec3(.45,1.6,-.42),vec3(.66,1.98,-.42),.13,.045),.1);ec=smin(ec,rc(w,vec3(0,1.65,-.42),vec3(.05,2.12,-.42),.17,.05),.12);U(h,ec,1);
 // capitonnage rouge et boutons
 float ca=length(max(vec2(q.x-.26,abs(q.y-1.1)-.32),0.))-.17;vec2 u=vec2(q.x,q.y-1.1);
 float bosse=length(vec2(max(ca+.1,0.),(w.z+.33)*.9))-.12;for(int i=0;i<2;i++){float y=i==0?.2:-.16;bosse=smax(bosse,-(length(vec3(u.x-.17,u.y-y,w.z+.2))-.05),.09);}bosse=smax(bosse,-(length(vec3(u.x,u.y-.02,w.z+.2))-.05),.09);U(h,bosse*.85,3);
 for(int i=0;i<2;i++){float y=i==0?.2:-.16;U(h,length(vec3(u.x-.17,u.y-y,w.z+.238))-.034,7);}U(h,length(vec3(u.x,u.y-.02,w.z+.238))-.034,7);
 U(h,length(vec2(ca-.015,w.z+.32))-.03,7);
 // boules au bout des pointes
 U(h,length(q-vec3(.67,2.02,-.42))-.085,8);
 // la gemme maîtresse, sertie
 vec3 j=w-vec3(.0,1.83,-.27);U(h,length(vec2(length(j.xy)-.115,j.z))-.03,7);U(h,gemme(j-vec3(0,0,.02),.12),9);
 // accoudoirs, un crâne au bout de chacun
 vec3 b=vec3(abs(p.x),p.yz);U(h,smin(cap(b,vec3(.68,.95,-.38),vec3(.7,.92,.4),.1),rc(b,vec3(.68,.5,.35),vec3(.7,.9,.38),.1,.085),.08),1);
 U(h,cap(b,vec3(.685,1.045,-.2),vec3(.7,1.02,.22),.055),3);
 crane(h,vec3(b.x-.7,b.y-1.02,b.z-.46),1.1);
 // au dos : un grand M en relief
 vec2 mq=vec2(q.x,p.y-1.15);U(h,plaque(min(seg(mq,vec2(.24,-.26),vec2(.24,.26),.07),seg(mq,vec2(.24,.26),vec2(0,-.06),.07)),w.z+.52,.045,.025),7);
 // le coussin, bien gonflé, et ses quatre pompons
 vec3 s=p-vec3(0,.7,.08);U(h,ell(s,vec3(.62,.13,.56))*.5+box(s,vec3(.52,.115,.46),.1)*.5,3);
 // gemmes de façade
 for(int i=0;i<3;i++){float x=(float(i)-1.)*.3;vec3 e=p-vec3(x,.46,.645);U(h,length(vec2(length(e.xy)-.08,e.z))-.022,7);U(h,gemme(e,.085),i==0?8:i==1?9:6);}
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.7;
 if(m==1){g=1.62;return vec3(1.,.5,.08);}if(m==7){g=1.85;return vec3(1.,.64,.2);}if(m==2){g=1.5;return vec3(.72,.3,.04);}if(m==3){g=.4;return vec3(.68,.02,.045);}
 if(m==4){g=.6;return vec3(.88,.82,.66);}if(m==5){return vec3(.02,.012,.02);}
 if(m==8){g=1.;return vec3(.02,.65,.2);}if(m==9){g=1.;return vec3(.42,.05,.85);}if(m==6){g=1.;return vec3(.02,.25,.95);}return vec3(1);}
