// La lampe-champignon : un gros champignon qui dort, son petit à côté.
void champi(inout H h,vec3 p,float s){p/=s;vec3 q=vec3(abs(p.x),p.yz);H k=H(1e3,0);
 float pi=smin(rc(p,vec3(0,.3,0),vec3(0,1.15,0),.36,.25),ell(p-vec3(0,.2,0),vec3(.43,.24,.41)),.12);pi=smax(pi,.03-p.y,.03);U(k,pi,1);
 // le chapeau rouge, ourlé, le dessous lumineux à lamelles
 float r=length(p.xz),a=atan(p.x,p.z);float c=ell(p-vec3(0,1.24,0),vec3(.93,.78,.93));c=smax(c,1.2-p.y,.12);U(k,c,2);
 U(k,smax(ell(p-vec3(0,1.24,0),vec3(.8,.16,.8))-.014*sin(a*26.)*smoothstep(.2,.5,r),p.y-1.3,.03)*.8,3);
 // le néon rond, sous le bord du chapeau
 U(k,length(vec2(r-.76,p.y-1.15))-.085,3);
 // les pois, bombés
 float po=1e3;for(int i=0;i<9;i++){float f=float(i),t=i==0?0.:i<4?.72:1.22,b=i<4?f*2.094+.5:f*1.2566+.2;vec3 n=vec3(sin(t)*sin(b),cos(t),sin(t)*cos(b));vec3 o=p-vec3(0,1.24,0);o/=vec3(.93,.78,.93);po=min(po,length(o-n)-(i==0?.27:i<4?.21:.17));}U(k,smax(c-.028,po*.8,.03),4);
 // il dort : paupières et petite bouche, joues
 vec2 u=vec2(q.x-.14,p.y-.66);U(k,max(max(abs(length(u-vec2(0,.02))-.06)-.016,u.y-.0),max(abs(pi)-.014,-p.z))*.85,5);U(k,max(sourire(p,pi,vec2(0,.6),.045,.014,.0),-p.z),5);
 U(k,max(pose(pi,length((q.xy-vec2(.235,.575))/vec2(1.2,1.))-.05,.008),-p.z),6);U(h,k.d*s,k.m);}
H map(vec3 p){H h=H(1e3,0);
 champi(h,p-vec3(-.12,.1,-.05),1.02);champi(h,p-vec3(.72,.1,.42),.42);
 // la motte d'herbe et ses brins
 float r=length(p.xz-vec2(.05,.05));U(h,smax(ell(p-vec3(.08,.03,.06),vec3(1.12,.16,.9)),-p.y,.02),7);
 for(int i=0;i<7;i++){float a=float(i)*.9+.35;vec3 q=p-vec3(.08+.93*sin(a),.08,.06+.73*cos(a));U(h,rc(q,vec3(0),vec3(.05*sin(a),.2,.05*cos(a)),.05,.015),8);U(h,rc(q,vec3(.05,-.01,0),vec3(.12,.13,.02),.045,.015),8);}
 // l'interrupteur au bout de sa chaînette
 for(int i=0;i<4;i++)U(h,length(p-vec3(-.6,1.18-.075*float(i),.42))-.03,9);U(h,ell(p-vec3(-.6,.87,.42),vec3(.055,.075,.055)),9);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.7;
 if(m==1){g=.5;return vec3(1.,.74,.42);}if(m==2){g=.9;return vec3(.85,.025,.03);}if(m==3){g=.3;return vec3(1.,.76,.2);}if(m==4){return vec3(1.,.9,.68);}
 if(m==5){return vec3(.06,.02,.015);}if(m==6){g=.3;return vec3(1.,.28,.2);}if(m==7){g=.2;return vec3(.1,.38,.05);}if(m==8){g=.4;return vec3(.18,.55,.06);}if(m==9){g=1.8;return vec3(1.,.6,.17);}return vec3(1);}
