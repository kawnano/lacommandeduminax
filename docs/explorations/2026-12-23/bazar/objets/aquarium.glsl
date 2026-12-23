// L'aquarium : l'eau est un volume bleu creusé devant, un canard de bain flotte dessus, un poisson nage dans le creux.
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // le meuble : bois clair, deux portes, pieds ronds
 U(h,box(p-vec3(0,.43,0),vec3(.8,.29,.46),.07),1);U(h,rc(vec3(q.xy,abs(p.z)),vec3(.64,.2,.32),vec3(.69,.03,.35),.075,.05),2);
 U(h,box(vec3(q.x-.375,p.y-.42,p.z-.455),vec3(.33,.2,.035),.03),3);U(h,length(vec3(q.x-.12,p.y-.43,p.z-.51))-.045,4);
 // le cadre doré
 U(h,box(p-vec3(0,.76,0),vec3(.87,.055,.53),.045),4);U(h,box(vec3(q.x-.81,p.y-1.24,abs(p.z)-.47),vec3(.042,.5,.042),.03),4);
 vec2 e=vec2(q.x-.81,abs(p.z)-.47);float ca=length(max(e,0.))+min(max(e.x,e.y),0.);U(h,length(max(abs(vec2(ca,p.y-1.74))-.02,0.))-.03,4);
 // l'eau, vagues dessus, grotte devant
 float o=1.5+.025*sin(p.x*9.+p.z*5.)+.015*sin(p.z*13.);
 float eau=smax(box(p-vec3(0,1.2,0),vec3(.79,.42,.45),.05),p.y-o,.05);float cr=ell(p-vec3(0,1.13,.5),vec3(.69,.3,.56));U(h,smax(eau,-cr,.06)*.85,5);
 // l'écume du bord et des reflets en relief
 U(h,pose(eau,max(abs(p.y-1.44)-.022,-cr),.014),6);
 // le sable, les cailloux, les algues, le petit coffre
 U(h,smax(box(p-vec3(0,.86,0),vec3(.78,.09,.45),.04),p.y-.88-.025*sin(p.x*7.),.03),7);
 vec3 w=p-vec3(.5,.86,.22);w.x+=.035*sin(w.y*13.);U(h,rc(w,vec3(0,0,0),vec3(.02,.42,0),.05,.022)*.85,8);U(h,rc(w,vec3(-.12,0,.05),vec3(-.13,.26,.05),.045,.02)*.85,8);
 vec3 v=p-vec3(-.6,.86,.12);v.x+=.035*sin(v.y*12.+2.);U(h,rc(v,vec3(0,0,0),vec3(0,.36,0),.05,.022)*.85,9);
 U(h,ell(p-vec3(.18,.9,.32),vec3(.1,.07,.08)),9);U(h,ell(p-vec3(-.44,.9,.33),vec3(.08,.06,.07)),4);
 // les bulles
 for(int i=0;i<3;i++)U(h,length(p-vec3(-.36-.03*float(i%2),1.12+.1*float(i),.2+.02*float(i)))-.034+.006*float(i),6);
 // le canard, pièce 1
 vec3 d=p-vec3(.16,1.5,.02);d.xz=rot(.35)*d.xz;d/=1.28;vec3 k=vec3(abs(d.x),d.yz);
 float c=smin(ell(d-vec3(0,.09,-.03),vec3(.2,.15,.25)),rc(d,vec3(0,.14,-.2),vec3(0,.29,-.31),.09,.03),.08);c=smin(c,length(d-vec3(0,.33,.09))-.155,.05);c=smin(c,ell(k-vec3(.19,.12,-.05),vec3(.05,.09,.15)),.02);U(h,c*1.28,11);
 U(h,smin(ell(d-vec3(0,.305,.255),vec3(.085,.026,.08)),ell(d-vec3(0,.275,.235),vec3(.065,.022,.06)),.015)*1.28,12);U(h,ell(k-vec3(.066,.37,.21),vec3(.026,.036,.022))*1.28,13);
 // le poisson, pièce 2, de profil
 vec3 f=p-vec3(.0,1.16,.24);f.xz=rot(-.15)*f.xz;U(h,ell(f,vec3(.19,.135,.095)),21);
 U(h,plaque(max(length((f.xy-vec2(.27,0))/vec2(1.,1.3))-.1,-(length(f.xy-vec2(.4,0))-.075)),f.z,.03,.02),21);
 U(h,plaque(length((f.xy-vec2(.01,.12))/vec2(1.5,1.))-.055,f.z,.025,.02),21);
 float fl=ell(f,vec3(.19,.135,.095));U(h,pose(fl,abs(f.x+.02+.6*f.y*f.y)-.026,.012),22);U(h,pose(fl,abs(f.x-.105)-.02,.012),22);
 vec3 y=vec3(f.x+.115,f.y-.03,abs(f.z)-.072);U(h,length(y)-.04,22);U(h,length(y-vec3(-.01,0,.02))-.026,23);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.7;
 if(m==1){return vec3(.5,.2,.06);}if(m==2){return vec3(.2,.07,.02);}if(m==3){return vec3(.88,.8,.62);}if(m==4){g=1.72;return vec3(1.,.58,.16);}
 if(m==5){g=1.;return vec3(.01,.42,.85);}if(m==6){g=1.;return vec3(.7,.93,1.);}if(m==7){g=.2;return vec3(.92,.66,.32);}if(m==8){return vec3(.06,.55,.1);}if(m==9){return vec3(.85,.12,.35);}
 if(m==11){g=1.;return vec3(1.,.6,.015);}if(m==12){return vec3(1.,.2,.01);}if(m==13||m==23){g=1.;return vec3(.01,.008,.015);}
 if(m==21){g=.9;return vec3(1.,.17,.01);}if(m==22){return vec3(.95,.93,.88);}return vec3(1);}
