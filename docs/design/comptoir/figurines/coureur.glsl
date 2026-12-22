// Coureur, le coureur qui analyse tout, roi du mercato : maillot floqué du 10, brassard, chaussettes rayées, tablette de recruteur
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // il court : une jambe posée, l'autre derrière
 tennis(h,p,vec3(.17,0,.2),8,9,9);
 U(h,os(p,vec3(.14,.58,0),vec3(.19,.4,.17),vec3(.17,.2,.14),.12,.095,.08),1);
 float c1=cap(p,vec3(.17,.2,.13),vec3(.182,.36,.155),.102);U(h,smax(c1,p.y-.375,.03),9);U(h,pose(c1,abs(p.y-.352)-.011,.01),8);U(h,pose(c1,abs(p.y-.318)-.011,.01),8);
 U(h,os(p,vec3(-.14,.58,0),vec3(-.2,.36,.02),vec3(-.2,.36,-.3),.12,.095,.075),1);
 float c2=cap(p,vec3(-.2,.36,-.13),vec3(-.2,.36,-.3),.095);U(h,smax(c2,p.z+.12,.03),9);U(h,pose(c2,abs(p.z+.145)-.011,.01),8);U(h,pose(c2,abs(p.z+.179)-.011,.01),8);
 vec3 g=p-vec3(-.2,.36,-.5);g=vec3(g.x,g.z,-g.y);g.yz=rot(.15)*g.yz;tennis(h,g,vec3(0,0,.08),8,9,9);
 // short : ourlet et bande
 float s1=cap(p,vec3(.14,.56,0),vec3(.18,.44,.11),.152),s2=cap(p,vec3(-.14,.56,0),vec3(-.19,.43,.015),.152);float b1=dot(p-vec3(.14,.56,0),vec3(.24,-.72,.65)),b2=dot(p-vec3(-.14,.56,0),vec3(-.36,-.93,.1));
 s1=smax(s1,b1-.2,.02);s2=smax(s2,b2-.17,.02);U(h,smin(s1,s2,.06),4);U(h,pose(s1,max(b1-.205,.175-b1),.014),7);U(h,pose(s2,max(b2-.175,.145-b2),.014),7);
 // maillot : col et poignets bleus, bandes sur les flancs, numéro en relief devant et derrière
 vec3 mv=q-vec3(.24,.93,0);float ms=dot(mv,vec3(.72,-.66,.18)),tr=smax(rc(p,vec3(0,.66,0),vec3(0,.9,0),.3,.245),.52-p.y,.02),mn=cap(q,vec3(.24,.93,0),vec3(.4,.78,.04),.108);float ma=smin(tr,smax(mn,ms-.2,.02),.05);U(h,ma,7);
 U(h,length(vec2(length(p.xz)-.2,(p.y-1.045)))-.036,4);U(h,pose(mn,max(ms-.206,.168-ms),.012),4);U(h,pose(tr,p.y-.555,.011),4);
 U(h,smax(pose(tr,abs(p.z+.01)-.035,.009),max(.2-q.x,p.y-.84),.01),4);
 vec2 nu=vec2(p.x*sign(p.z),p.y-.755);float di=dix(nu)*.9;U(h,smax(pose(ma,di,.02),.1-abs(p.z),.01),14);U(h,smax(pose(ma,di-.013,.011),.1-abs(p.z),.01),9);
 // bras, brassard de capitaine
 U(h,os(p,vec3(-.34,.84,.03),vec3(-.5,.68,-.08),vec3(-.5,.82,-.3),.075,.07,.065),1);U(h,length(p-vec3(-.5,.87,-.36))-.095,1);
 U(h,os(p,vec3(.34,.84,.03),vec3(.5,.7,.16),vec3(.5,.84,.38),.075,.07,.065),1);U(h,ell(p-vec3(.49,.88,.43),vec3(.09,.09,.085)),1);
 U(h,smax(length(vec2(length((p-vec3(-.5,.795,-.25)).xy-vec2(0,.0))-.068,(p.z+.235)*.6))-.024,-1.,.01),8);
 // la tablette : coque sombre, écran clair, courbe qui monte
 vec3 b=p-vec3(.46,1.02,.5);b.xz=rot(.25)*b.xz;b.yz=rot(.22)*b.yz;U(h,box(b,vec3(.225,.175,.022),.02),4);U(h,box(b-vec3(0,0,.016),vec3(.195,.145,.012),.008),10);
 float gr=min(min(cap(b,vec3(-.14,-.075,.032),vec3(-.06,.005,.032),.014),cap(b,vec3(-.06,.005,.032),vec3(.01,-.035,.032),.014)),cap(b,vec3(.01,-.035,.032),vec3(.125,.085,.032),.014));gr=min(gr,min(cap(b,vec3(.13,.09,.032),vec3(.065,.09,.032),.014),cap(b,vec3(.13,.09,.032),vec3(.13,.025,.032),.014)));U(h,gr,15);
 for(int i=0;i<4;i++){float k=float(i);U(h,box(b-vec3(-.12+.08*k,-.115+.012*k,.026),vec3(.022,.012+.012*k,.008),.004),16);}
 // queue
 float qu=1e3;vec3 a0=vec3(0,.6,-.26);for(int i=1;i<17;i++){float t=float(i)/16.;vec3 a1=vec3(-.5*sin(t*2.6),.6-.28*sin(t*3.1)+.5*t*t,-.26-.36*sin(t*2.2));qu=min(qu,cap(p,a0,a1,.034-.016*t));a0=a1;}U(h,qu,6);
 //@tete
 // tête
 float te=ell(p-vec3(0,1.46,0),vec3(.49,.45,.45));te=smin(te,ell(p-vec3(0,1.3,.2),vec3(.25,.16,.22)),.14);U(h,te,1);U(h,ell(q-vec3(.49,1.42,-.02),vec3(.065,.1,.07)),1);
 float ch=ell(p-vec3(0,1.49,-.03),vec3(.515,.475,.48));ch=smax(ch,1.6-.36*smoothstep(.1,-.3,p.z)+.035*abs(sin(atan(p.x,p.z)*9.))*smoothstep(0.,-.3,p.z)-p.y,.03);ch+=.012*sin(p.x*34.+sin(p.z*20.))*smoothstep(1.6,1.8,p.y);U(h,ch*.7,2);
 float ba=abs(p.y-1.63-.09*p.z)-.06;U(h,smax(ell(p-vec3(0,1.49,-.02),vec3(.535,.49,.5)),ba,.025),8);
 // oreilles de souris sur le bandeau
 vec3 o=q-vec3(.36,1.93,-.04);U(h,smax(length(o)-.19,abs(o.z)-.05,.04),5);U(h,ell(o-vec3(0,0,.045),vec3(.12,.12,.03)),6);
 // visage
 yeux(h,p,.175,1.47,.41,1.,11,12);U(h,rc(q,vec3(.1,1.565,.42),vec3(.25,1.6,.36),.024,.016),2);U(h,ell(p-vec3(0,1.385,.455),vec3(.06,.045,.05)),6);
 U(h,sourire(p,te,vec2(0,1.35),.11,.014,.045),13);U(h,box(q-vec3(.03,1.215,.415),vec3(.028,.045,.016),.012),9);
 for(int i=0;i<2;i++){float k=float(i);U(h,cap(q,vec3(.2,1.33-.05*k,.37),vec3(.42,1.35-.1*k,.35),.0065),2);}
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.55;
 if(m==1)return vec3(.62,.32,.17);if(m==2){g=.4;return vec3(.022,.012,.008);}if(m==4){g=.2;return vec3(.02,.035,.085);}if(m==5){g=.25;return vec3(.3,.3,.34);}if(m==6)return vec3(.72,.33,.31);
 if(m==7){g=.25;return vec3(.74,.4,.04);}if(m==14)return vec3(.02,.035,.085);if(m==15){g=.5;return vec3(.68,.05,.035);}if(m==16){g=.5;return vec3(.09,.3,.55);}
 if(m==8){g=.5;return vec3(.68,.05,.035);}if(m==9){g=.4;return vec3(.85,.83,.8);}if(m==10){g=.4;return vec3(.85,.85,.83);}if(m==13)return vec3(.1,.02,.015);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
