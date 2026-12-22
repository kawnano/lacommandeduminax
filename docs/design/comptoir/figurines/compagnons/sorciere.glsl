// La Sorcière : grand chapeau mou, nattes rousses et balai.
const float TAILLE=1.04;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // bottines et collants rayés
 bottines(h,q,.13,.075,2,5,3);U(h,pose(cap(q,vec3(.13,.12,0),vec3(.12,.34,0),.075),abs(mod(p.y,.07)-.035)-.017,.007),4);
 // robe évasée, tablier, col
 float an=atan(p.x,p.z),ro=length(p.xz)-mix(.36,.16,smoothstep(.24,.66,p.y))-.013*sin(an*9.)*smoothstep(.6,.24,p.y);ro=smax(ro,max(p.y-.7,.25-p.y),.05)*.8;U(h,ro,5);U(h,pose(ro,abs(p.y-.3)-.022,.012),7);U(h,smax(ro-.02,abs(p.y-.5)-.028,.01),4);U(h,box(p-vec3(0,.5,.265),vec3(.045,.04,.025),.012),7);
 // bras
 U(h,os(p,vec3(-.17,.62,0),vec3(-.38,.52,.05),vec3(-.46,.62,.2),.08,.085,.09),5);U(h,length(p-vec3(-.5,.68,.24))-.075,1);
 U(h,os(p,vec3(.17,.62,0),vec3(.42,.5,.06),vec3(.62,.5,.2),.08,.085,.09),5);U(h,length(p-vec3(.68,.52,.25))-.078,1);
 // balai
 vec3 s=p-vec3(.68,.52,.25);s.xy=rot(-.1)*s.xy;U(h,cap(s,vec3(0,-.3,0),vec3(0,.78,0),.026),9);float ba=smax(length(s.xz)-mix(.17,.05,smoothstep(-.52,-.2,s.y))-.012*sin(atan(s.x,s.z)*14.),abs(s.y+.36)-.17,.03)*.7;U(h,ba,8);U(h,length(vec2(length(s.xz)-.075,s.y+.21))-.022,4);
 // tête, nattes, frange
 float t=boule(p);U(h,t,1);frimousse(h,p,t,3,2,6);U(h,ell(p-vec3(0,.94,.485),vec3(.042,.034,.038)),1);for(int i=0;i<3;i++){vec2 k=q.xy-vec2(.27+.05*float(i),.93-.018*abs(float(i)-1.)*2.);U(h,max(pose(t,length(k)-.011,.006),-p.z),8);}
 float ch=smax(ell(p-vec3(0,1.06,-.04),vec3(.585,.52,.52)),max(p.z-.12-1.4*max(p.y-1.12+.1*cos(p.x*7.),0.),.72-p.y),.05);U(h,ch,10);
 for(int i=0;i<4;i++){float f=float(i);U(h,ell(q-vec3(.54+.022*f,.84-.115*f,.06+.03*f),vec3(.095-.008*f,.075,.085-.006*f)),10);}U(h,length(q-vec3(.61,.44,.155))-.045,4);U(h,ell(q-vec3(.615,.375,.16),vec3(.05,.06,.045)),10);
 // chapeau : large bord ondulé, pointe qui retombe
 vec3 o=p-vec3(0,1.33,-.03);o.yz=rot(.1)*o.yz;float k=length(o.xz),a=atan(o.x,o.z);U(h,smax(k-.8,abs(o.y+.02-.05*sin(a*3.+.6)*smoothstep(.4,.8,k))-.03,.03)*.75,5);U(h,length(vec2(k-.8,o.y+.02-.05*sin(a*3.+.6)))*.8-.028,7);
 float po=smin(rc(o,vec3(0,0,0),vec3(.02,.36,-.02),.44,.23),rc(o,vec3(.02,.36,-.02),vec3(.16,.62,-.05),.23,.11),.08);po=smin(po,rc(o,vec3(.16,.62,-.05),vec3(.4,.62,.0),.11,.035),.06);po=smax(po,-o.y-.02,.03);U(h,po,5);U(h,smax(po-.02,abs(o.y-.08)-.055,.012),4);U(h,smax(box(o-vec3(0,.08,.46),vec3(.085,.075,.03),.015),.05-max(abs(o.x),abs(o.y-.08)),.01),7);U(h,length(o-vec3(.43,.6,0))-.055,7);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){g=.35;return vec3(.8,.5,.36);}if(m==2){return vec3(.84,.83,.78);}if(m==3){g=1.;return vec3(.008,.007,.012);}if(m==4){return vec3(.72,.24,.03);}if(m==5){g=.4;return vec3(.14,.045,.3);}if(m==6){g=.3;return vec3(.85,.25,.2);}if(m==7){g=.8;return vec3(.85,.55,.08);}if(m==8){return vec3(.5,.27,.09);}if(m==9){return vec3(.2,.095,.04);}return vec3(.55,.13,.025);}
