// Arbitre (une femme), maillot rayé, sifflet et carton rouge (La lucarne). Pas un membre : un personnage du jeu.
// Polo à rayures blanches cousues, écusson, poche au carton jaune, montre, chaussettes hautes cerclées.
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // chaussures à crampons, chaussettes hautes, short noir à passepoil
 tennis(h,q,vec3(.18,0,.08),5,6,10);
 float cs=cap(q,vec3(.162,.2,0),vec3(.15,.38,0),.108);U(h,smax(cs,p.y-.335,.02),7);U(h,pose(cs,abs(p.y-.316)-.017,.013),9);U(h,pose(cs,abs(p.y-.272)-.008,.01),9);U(h,cap(q,vec3(.15,.38,0),vec3(.15,.46,0),.095),1);
 float sh=smin(cap(q,vec3(.16,.36,0),vec3(.14,.54,0),.146),ell(p-vec3(0,.54,0),vec3(.295,.14,.245)),.07);sh=smax(sh,.36-p.y,.02);U(h,sh,4);U(h,pose(sh,abs(p.y-.378)-.011,.011),9);U(h,smax(pose(sh,abs(p.z)-.02,.01),.2-q.x,.01),9);
 // maillot : rayures blanches en relief sur fond noir, bord-côte
 float ma=smax(rc(p,vec3(0,.6,0),vec3(0,.88,0),.312,.255),.485-p.y,.03),an=atan(p.x,p.z);U(h,ma,3);float ra=abs(fract(an*2.2282+.5)-.5)/2.2282;U(h,pose(ma,max(ra*.3-.033,.53-p.y),.01),14);U(h,pose(ma,p.y-.52,.014),4);
 // col de polo ouvert, patte de boutonnage
 U(h,length(vec2(length(p.xz)-.205,p.y-1.03))-.042,4);vec3 cl=q-vec3(.085,.975,.245);cl.xy=rot(.75)*cl.xy;cl.yz=rot(-.35)*cl.yz;U(h,box(cl,vec3(.07,.036,.016),.013),4);
 // écusson, poche et carton jaune
 vec2 ec=p.xy-vec2(.155,.83);float bl=max(abs(ec.x)-.052,max(ec.y-.05,-ec.y-.062+.9*max(abs(ec.x)-.01,0.)));U(h,smax(pose(ma,bl,.026),-p.z,.01),15);U(h,smax(pose(ma,length(ec-vec2(0,.004))-.024,.036),-p.z,.01),4);
 // sifflet chromé, cordon rouge
 U(h,smax(length(vec2(length((p.xz-vec2(0,.02))*vec2(1.,.92))-.262,(p.y-.985)*.5-.23*(p.z-.2)))-.0085,-p.z-.05,.01),10);U(h,min(cap(q,vec3(.13,.95,.262),vec3(.0,.8,.325),.0095),length(p-vec3(0,.79,.33))-.016),10);
 vec3 si=p-vec3(0,.74,.345);U(h,smin(smax(length(si.yz-vec2(0,0))-.043,abs(si.x)-.03,.012),box(si-vec3(0,.026,.05),vec3(.024,.016,.045),.01),.015),8);U(h,box(si-vec3(0,.044,.03),vec3(.014,.006,.012),.003),4);
 // manches courtes à revers, avant-bras nus ; la montre ; le bras droit montre le carton
 float s1=os(p,vec3(-.26,.9,0),vec3(-.47,.7,.05),vec3(-.43,.53,.2),.118,.105,.09),s2=os(p,vec3(.26,.9,0),vec3(.5,.74,.12),vec3(.46,.86,.36),.118,.105,.09);
 float a1=dot(p-vec3(-.26,.9,0),vec3(-.714,-.68,.17)),a2=dot(p-vec3(.26,.9,0),vec3(.768,-.512,.384));
 U(h,smax(s1,a1-.2,.02),3);U(h,smax(s2,a2-.2,.02),3);U(h,pose(s1,abs(a1-.19)-.022,.014),4);U(h,pose(s2,abs(a2-.19)-.022,.014),4);
 U(h,pose(s1,min(abs(a1-.05)-.02,abs(a1-.125)-.02),.01),14);U(h,pose(s2,min(abs(a2-.05)-.02,abs(a2-.125)-.02),.01),14);
 U(h,os(p,vec3(-.27,.9,0),vec3(-.47,.7,.05),vec3(-.43,.53,.2),.085,.078,.066),1);U(h,ell(p-vec3(-.42,.47,.25),vec3(.085,.085,.085)),1);
 U(h,os(p,vec3(.27,.9,0),vec3(.5,.74,.12),vec3(.46,.86,.36),.085,.078,.066),1);U(h,ell(p-vec3(.45,.89,.41),vec3(.085,.085,.085)),1);
 vec3 mo=p-vec3(-.437,.56,.175);float ax=dot(mo,vec3(.171,-.729,.643));U(h,max(length(mo-ax*vec3(.171,-.729,.643))-.083,abs(ax)-.02),4);vec3 mc=mo-vec3(-.075,.02,.02);U(h,ell(mc,vec3(.022,.04,.04)),8);
 vec3 c=p-vec3(.46,1.0,.44);c.xy=rot(-.2)*c.xy;U(h,box(c,vec3(.105,.145,.012),.012),10);
 //@tete
 float te=ell(p-vec3(0,1.36,0),vec3(.48,.45,.44));te=smin(te,ell(p-vec3(0,1.18,.1),vec3(.32,.16,.27)),.12);U(h,te,1);U(h,ell(q-vec3(.485,1.32,-.01),vec3(.065,.1,.07)),1);
 yeux(h,p,.175,1.36,.405,.95,11,12);U(h,cap(q,vec3(.215,1.415,.43),vec3(.275,1.45,.395),.012),11);U(h,cap(q,vec3(.195,1.425,.435),vec3(.235,1.47,.41),.011),11);
 U(h,rc(q,vec3(.08,1.49,.42),vec3(.27,1.485,.35),.024,.013),2);U(h,ell(p-vec3(0,1.28,.46),vec3(.06,.05,.055)),1);
 // bouche droite, sévère
 U(h,box(p-vec3(0,1.17,.43),vec3(.055,.011,.02),.008),16);
 // cheveux tirés en arrière
 float ch=ell(p-vec3(0,1.4,-.03),vec3(.505,.47,.475));ch=smax(ch,1.58-.34*smoothstep(.15,-.3,p.z)-p.y,.04);U(h,(ch+.004*sin(atan(p.x,p.z)*40.))*.8,2);
 // chignon haut (sous le bonnet à Noël)
 vec3 cg=p-vec3(0,1.8,-.22);U(h,smin(length(cg)-.16,ch+.02,.06)*.8+.004*sin(atan(cg.x,cg.z)*14.+cg.y*30.),2);
 U(h,tor((p-vec3(0,1.68,-.19)).xzy,.11,.024),10);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.45;
 if(m==1)return vec3(.42,.26,.17);if(m==2){g=.35;return vec3(.03,.02,.015);}
 if(m==3){g=.25;return vec3(.03,.03,.035);}if(m==14){g=.25;return vec3(.9,.9,.88);}if(m==15){g=.6;return vec3(.85,.55,.04);}if(m==4){g=.2;return vec3(.03,.03,.035);}
 if(m==5){g=.6;return vec3(.03,.03,.035);}if(m==6)return vec3(.86,.85,.82);if(m==7){g=.25;return vec3(.03,.03,.035);}if(m==9){g=.25;return vec3(.9,.9,.88);}
 if(m==8){g=1.2;return vec3(.75,.76,.78);}if(m==10){g=.5;return vec3(.85,.04,.04);}
 if(m==13)return vec3(.2,.06,.05);if(m==16)return vec3(.3,.12,.1);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
