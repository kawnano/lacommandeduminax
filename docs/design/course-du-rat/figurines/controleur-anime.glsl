// Contrôleur, l'agent des impôts de La course du rat, en mouvement. Le même que controleur.glsl, qui court. Pas un membre : un personnage du jeu.
const float PHI=0.;    // foulée, de 0 à 6.2832
const float FOULEE=1.; // amplitude de la foulée (0 = debout)
const float TAMPON=0.; // bras du tampon levé (0 à 1)
vec3 fw(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c+v.z*s,-v.y*s+v.z*c);}
void jambe(inout H h,vec3 p,float s,float th,float ka,float bob){
 vec3 a=vec3(.13*s,.56+bob,0.),b=a+fw(vec3(0,-.22,0),-th),c=b+fw(vec3(0,-.19,0),-(th-ka));
 U(h,os(p,a,b,c,.115,.1,.09),4);
 vec3 g=fw(p-c,(th-ka));vec3 o=vec3(0,-.075,.07);
 U(h,smax(ell(g-o,vec3(.135,.105,.25)),-(g.y-o.y+.1),.025),5);U(h,max(ell(g-o,vec3(.145,.115,.26)),abs(g.y-o.y+.085)-.022),9);
}
void bras(inout H h,vec3 p,float s,float ps,out vec3 M){
 vec3 S=vec3(.32*s,.86,.02),E=S+fw(vec3(.14*s,-.18,0),-ps);M=E+fw(vec3(0,.02,.19),-ps);
 U(h,os(p,S,E,M,.105,.088,.08),3);U(h,max(length(cross(p-E,normalize(M-E)))-.083,abs(dot(p-E,normalize(M-E))-length(M-E)+.004)-.022)-.006,7);U(h,length(p-M-fw(vec3(0,.02,.05),-ps))-.085,1);
}
H map(vec3 p){H h=H(1e3,0);
 float A=FOULEE,bob=-.03*cos(2.*PHI)*A;vec3 pu=p-vec3(0,bob,0),q=vec3(abs(pu.x),pu.yz);
 // jambes de pantalon gris et souliers vernis
 float thR=.7*A*sin(PHI),kaR=(.3+1.*max(0.,cos(PHI)))*A,thL=.7*A*sin(PHI+3.1416),kaL=(.3+1.*max(0.,cos(PHI+3.1416)))*A;
 if(A<.01){kaR=.25;kaL=.25;}
 jambe(h,p,1.,thR,kaR,bob);jambe(h,p,-1.,thL,kaL,bob);
 vec3 hR=vec3(.13,.55+bob,0),hL=vec3(-.13,.55+bob,0);
 U(h,smin(cap(p,hR,hR+fw(vec3(0,-.1,0),-thR),.14),cap(p,hL,hL+fw(vec3(0,-.1,0),-thL),.14),.06),4);
 // costume trois pièces : revers, gilet, chemise à col, cravate club, boutons, pochette à stylos et badge
 float ve=rc(pu,vec3(0,.6,0),vec3(0,.93,0),.315,.262);ve=smax(ve,.45-pu.y,.04);U(h,smax(ve,-max(max(abs(pu.x)-.055*smoothstep(.6,.46,pu.y),pu.y-.6),-pu.z),.012),3);
 U(h,smax(smax(ve+.014,.5-pu.y,.03),.05-pu.z,.02),17);
 float vv=abs(pu.x)-(pu.y-.56)*.44,dv=.1-pu.z;U(h,pose(ve,max(vv+.02,dv),.006),7);U(h,smax(pose(ve,max(vv+.01,dv),.014),abs(pu.x)*.9+pu.y-.77,.01),17);
 float rl=.062*smoothstep(.55,.75,pu.y)+.012-.035*smoothstep(.014,.0,abs(pu.y-.9+.3*(abs(pu.x)-.18)));U(h,smax(pose(ve,max(abs(vv-rl*.5)-rl*.5-.003,dv),.027),.56-pu.y,.01),16);
 U(h,length(vec2(length(pu.xz)-.19,(pu.y-1.05)))-.04,7);vec3 cl=q-vec3(.07,.995,.243);cl.xy=rot(.65)*cl.xy;cl.yz=rot(-.3)*cl.yz;U(h,box(cl,vec3(.052,.03,.014),.011),7);
 float cr=max(abs(pu.x)-.026-.03*smoothstep(1.,.75,pu.y),max(pu.y-.98,.7-pu.y+.6*abs(pu.x)));U(h,smax(pose(ve,cr,.026),-pu.z,.01),8);U(h,smax(pose(ve,max(cr,abs(fract((pu.y+pu.x*.7)*11.)-.5)*.0909-.011),.033),-pu.z,.01),15);U(h,ell(pu-vec3(0,.965,.272),vec3(.04,.032,.028)),8);
 U(h,ell(pu-vec3(0,.6,.325),vec3(.022,.022,.014)),9);
 U(h,smax(pose(ve,max(abs(q.x-.2)-.055,abs(pu.y-.6)-.012),.018),-pu.z,.01),16);
 float po=max(abs(pu.x-.185)-.045,abs(pu.y-.8)-.05);U(h,smax(pose(ve,po,.014),-pu.z,.01),16);U(h,cap(pu,vec3(.165,.8,.262),vec3(.165,.885,.268),.011),8);U(h,cap(pu,vec3(.2,.8,.25),vec3(.2,.875,.256),.011),15);
 vec3 bg=pu-vec3(-.18,.81,.27);bg.xz=rot(.55)*bg.xz;U(h,box(bg,vec3(.05,.036,.01),.008),7);U(h,box(bg-vec3(-.022,0,.008),vec3(.016,.022,.006),.004),8);U(h,box(bg-vec3(.02,.006,.008),vec3(.018,.005,.005),.002),9);
 // bras : la main droite tient la mallette, la gauche le tampon
 float psR=.35-.7*A*sin(PHI),psL=.7+.7*A*sin(PHI);
 vec3 MR;bras(h,pu,1.,psR,MR);
 vec3 m=pu-MR-vec3(.02,-.24,0);m.yz=rot(.15*sin(PHI)*A)*m.yz;float ml=box(m,vec3(.068,.17,.25),.03);U(h,ml,14);U(h,pose(ml,abs(m.y-.05)-.007,.007),9);U(h,pose(ml,.27-abs(m.y)-abs(m.z)*.6+.0,.012),15);U(h,max(tor((pu-MR-vec3(.02,-.07,0)).zyx,.07,.016),-(pu.y-MR.y+.075)),9);
 U(h,box(vec3(m.x,m.y-.05,abs(m.z)-.12)-vec3(.072,0,0),vec3(.012,.03,.022),.006),15);U(h,pose(ml,abs(abs(m.z)-.19)-.014,.009),10);
 // le tampon : tenu devant en courant, brandi au-dessus de la tête quand il attrape
 vec3 S=vec3(-.32,.86,.02),E0=S+fw(vec3(-.14,-.18,0),-psL),M0=E0+fw(vec3(0,.02,.19),-psL),E1=S+vec3(-.17,.3,.05),M1=E1+vec3(.04,.28,.05);
 vec3 E=mix(E0,E1,TAMPON),M=mix(M0,M1,TAMPON),u=normalize(M-E);
 U(h,os(pu,S,E,M,.105,.088,.08),3);U(h,max(length(cross(pu-E,u))-.083,abs(dot(pu-E,u)-length(M-E)+.004)-.022)-.006,7);U(h,length(pu-M-u*.04)-.085,1);
 float ta=dot(pu-M,u),tb=length(cross(pu-M,u));U(h,cap(pu,M-u*.09,M+u*.2,.03),10);U(h,length(pu-M+u*.1)-.05,10);U(h,smax(tb-.035-.04*smoothstep(.14,.2,ta),abs(ta-.17)-.04,.01),10);U(h,smax(tb-.105,abs(ta-.225)-.03,.018),9);U(h,smax(tb-.112,abs(ta-.235)-.007,.006),15);U(h,smax(tb-.092,abs(ta-.262)-.02,.008),8);
 //@tete
 // tête : crâne dégarni, couronne de cheveux gris, moustache, lunettes, sourcils froncés
 p=pu;
 float te=ell(p-vec3(0,1.37,0),vec3(.47,.44,.43));te=smin(te,ell(p-vec3(0,1.19,.08),vec3(.34,.17,.28)),.12);U(h,te,1);U(h,ell(q-vec3(.47,1.34,-.01),vec3(.065,.1,.07)),1);
 float ch=ell(p-vec3(0,1.37,-.02),vec3(.495,.46,.455));ch=smax(ch,p.y-1.44+.08*p.z,.05);ch=smax(ch,p.z-.1,.06);ch=smax(ch,1.17-p.y,.05);ch+=.01*sin(atan(p.x,p.z)*30.+p.y*24.)+.006*sin(p.y*70.);U(h,ch*.75,2);
 yeux(h,p,.17,1.37,.4,.9,11,12);
 U(h,rc(q,vec3(.07,1.47,.41),vec3(.26,1.52,.35),.028,.02),2);
 U(h,anneau(q-vec3(.17,1.37,.455),.115,.014),15);U(h,cap(q,vec3(0,1.38,.48),vec3(.055,1.375,.47),.012),15);U(h,cap(q,vec3(.285,1.38,.44),vec3(.465,1.39,.05),.011),15);
 U(h,ell(p-vec3(0,1.29,.46),vec3(.07,.06,.065)),1);
 vec3 s=q-vec3(0,1.215,.445);float mo=smin(ell(s-vec3(.07,0,0),vec3(.1,.04,.05)),rc(s,vec3(.12,-.01,-.02),vec3(.19,-.06,-.06),.03,.014),.04);U(h,mo*.85,2);
 //@corps
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1)return vec3(.6,.37,.25);if(m==2){g=.4;return vec3(.42,.42,.44);}
 if(m==3){g=.25;return vec3(.16,.18,.2);}if(m==16){g=.4;return vec3(.075,.085,.1);}if(m==17){g=.3;return vec3(.1,.11,.13);}
 if(m==4){g=.25;return vec3(.14,.155,.17);}if(m==5){g=.85;return vec3(.012,.01,.01);}if(m==7)return vec3(.86,.86,.84);if(m==8){g=.3;return vec3(.55,.04,.03);}
 if(m==9){g=.4;return vec3(.04,.04,.045);}if(m==10){g=.45;return vec3(.42,.24,.1);}if(m==13)return vec3(.2,.06,.04);if(m==14){g=.55;return vec3(.24,.12,.05);}if(m==15){g=1.6;return vec3(.75,.62,.3);}
 g=1.;if(m==12)return vec3(.95);return vec3(.008);}
