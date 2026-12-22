// Coureur en mouvement, pour La course du rat : le coureur de coureur.glsl, articulé.
// Les poses se règlent ici ; rendu.js remplace ces valeurs pour chaque image.
const float PHI=0.;    // foulée, de 0 à 6.2832
const float FOULEE=1.; // amplitude de la foulée (0 = debout)
const float GROUPE=0.; // saut : genoux repliés, bras levés (0 à 1)
const float GLISSE=0.; // glissade à plat ventre, bras devant (0 à 1)
const float REGARD=0.; // tête tournée (radians, + = regarde par-dessus son épaule droite)
const float CHUTE=0.;  // bascule en avant (radians)
vec3 fw(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c+v.z*s,-v.y*s+v.z*c);} // tourne vers l'avant (le bas part devant)
void jambe(inout H h,vec3 p,float s,float th,float ka,float bob){
 vec3 a=vec3(.14*s,.58+bob,0.),b=a+fw(vec3(0,-.22,0),-th),c=b+fw(vec3(0,-.19,0),-(th-ka));
 U(h,os(p,a,b,c,.12,.095,.08),1);
 vec3 up=normalize(b-c);float ch=cap(p,c+up*.02,c+up*.16,.1),hc=dot(p-c,up);U(h,smax(ch,hc-.175,.03),9);U(h,pose(ch,abs(hc-.152)-.011,.01),8);U(h,pose(ch,abs(hc-.118)-.011,.01),8);
 tennis(h,fw(p-c,th-ka)-vec3(0,-.19,.06),vec3(0),8,9,9);
}
void bras(inout H h,vec3 p,float s,float ps,out vec3 M){
 vec3 S=vec3(.34*s,.84,.03),E=S+fw(vec3(.15*s,-.17,0),-ps);M=E+fw(vec3(0,.03,.2),-ps);
 U(h,os(p,S,E,M,.075,.07,.065),1);U(h,length(p-M-fw(vec3(0,.03,.05),-ps))-.095,1);
}
H map(vec3 p){H h=H(1e3,0);
 // poses d'ensemble : glissade (à plat ventre) et chute (en avant)
 p.z+=.45*GLISSE;float L=-1.25*GLISSE-CHUTE;vec3 piv=vec3(0,.3,0);p=fw(p-piv,-L)+piv;p.y+=.08*GLISSE;
 float A=FOULEE*(1.-GROUPE)*(1.-GLISSE);
 float bob=-.035*cos(2.*PHI)*A+.04*GROUPE;
 vec3 pu=p-vec3(0,bob,0);vec3 q=vec3(abs(pu.x),pu.yz);
 // jambes
 float thR=.75*A*sin(PHI)+GROUPE*1.1-GLISSE*.12,kaR=(.3+1.1*max(0.,cos(PHI)))*A+GROUPE*1.9+GLISSE*.1;
 float thL=.75*A*sin(PHI+3.1416)+GROUPE*.7-GLISSE*.25,kaL=(.3+1.1*max(0.,cos(PHI+3.1416)))*A+GROUPE*1.6+GLISSE*.7;
 if(A<.01&&GROUPE<.01&&GLISSE<.01){kaR=.3;kaL=.3;}
 jambe(h,p,1.,thR,kaR,bob);jambe(h,p,-1.,thL,kaL,bob);
 vec3 hR=vec3(.14,.56+bob,0),hL=vec3(-.14,.56+bob,0);
 vec3 dR=fw(vec3(0,-1,0),-thR),dL=fw(vec3(0,-1,0),-thL);float s1=cap(p,hR,hR+dR*.16,.152),s2=cap(p,hL,hL+dL*.16,.152),b1=dot(p-hR,dR),b2=dot(p-hL,dL);
 s1=smax(s1,b1-.19,.02);s2=smax(s2,b2-.19,.02);U(h,smin(s1,s2,.06),4);U(h,pose(s1,max(b1-.195,.165-b1),.014),7);U(h,pose(s2,max(b2-.195,.165-b2),.014),7);
 // maillot : col et poignets bleus, bandes sur les flancs, numéro en relief devant et derrière
 vec3 mv=q-vec3(.24,.93,0);float ms=dot(mv,vec3(.72,-.66,.18)),tr=smax(rc(pu,vec3(0,.66,0),vec3(0,.9,0),.3,.245),.52-pu.y,.02),mn=cap(q,vec3(.24,.93,0),vec3(.4,.78,.04),.108);float ma=smin(tr,smax(mn,ms-.2,.02),.05);U(h,ma,7);
 U(h,length(vec2(length(pu.xz)-.2,(pu.y-1.045)))-.036,4);U(h,pose(mn,max(ms-.206,.168-ms),.012),4);U(h,pose(tr,pu.y-.555,.011),4);
 U(h,smax(pose(tr,abs(pu.z+.01)-.035,.009),max(.2-q.x,pu.y-.84),.01),4);
 vec2 nu=vec2(pu.x*sign(pu.z),pu.y-.755);float di=dix(nu)*.9;U(h,smax(pose(ma,di,.02),.1-abs(pu.z),.01),14);U(h,smax(pose(ma,di-.013,.011),.1-abs(pu.z),.01),9);
 // bras : ils balancent à l'opposé des jambes ; le droit tient le graphique
 float psR=.5-.8*A*sin(PHI)+GROUPE*2.+GLISSE*2.3,psL=.5+.8*A*sin(PHI)+GROUPE*1.6+GLISSE*2.5;
 vec3 MR,ML;bras(h,pu,1.,psR,MR);bras(h,pu,-1.,psL,ML);
 vec3 b=fw(pu-MR-fw(vec3(-.03,.14,.07),-psR),psR-.5);b.xz=rot(.25)*b.xz;b.yz=rot(.22)*b.yz;U(h,box(b,vec3(.205,.165,.022),.02),4);U(h,box(b-vec3(0,0,.016),vec3(.177,.137,.012),.008),10);
 float gr=min(min(cap(b,vec3(-.13,-.07,.032),vec3(-.055,.005,.032),.013),cap(b,vec3(-.055,.005,.032),vec3(.01,-.033,.032),.013)),cap(b,vec3(.01,-.033,.032),vec3(.115,.08,.032),.013));gr=min(gr,min(cap(b,vec3(.12,.085,.032),vec3(.06,.085,.032),.013),cap(b,vec3(.12,.085,.032),vec3(.12,.025,.032),.013)));U(h,gr,15);
 for(int i=0;i<4;i++){float k=float(i);U(h,box(b-vec3(-.11+.073*k,-.105+.011*k,.026),vec3(.02,.011+.011*k,.008),.004),16);}
 // brassard de capitaine, au bras gauche
 vec3 eL=vec3(-.34,.84,.03)+fw(vec3(-.15,-.17,0),-psL),uL=normalize(ML-eL);U(h,max(length(cross(pu-eL,uL))-.077,abs(dot(pu-eL,uL)-.1)-.026)-.008,8);
 // queue, qui fouette au rythme de la course
 float qu=1e3,w=sin(PHI)*A;vec3 a0=vec3(0,.6,-.26);for(int i=1;i<17;i++){float t=float(i)/16.;vec3 a1=vec3(-.5*sin(t*2.6)+.35*w*t*t,.6-.28*sin(t*3.1)+.5*t*t-.25*GLISSE*t,-.26-.36*sin(t*2.2));qu=min(qu,cap(pu,a0,a1,.034-.016*t));a0=a1;}U(h,qu,6);
 //@tete
 // tête, qui peut se tourner
 vec3 ph=pu;ph.xz=rot(REGARD)*ph.xz;q=vec3(abs(ph.x),ph.yz);p=ph;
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
