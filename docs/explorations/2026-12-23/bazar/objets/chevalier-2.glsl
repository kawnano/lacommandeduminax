// Le Chevalier, au milieu : l'écuyer. Un vrai casque, mais trop grand, une cotte de mailles et une épée de bois.
const float TAILLE=1.08;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 bottines(h,q,.14,.09,2,3,4);
 // cotte de mailles : des rangs d'anneaux doux, en quinconce
 float c=smin(rc(p,vec3(0,.34,0),vec3(0,.62,0),.265,.18),cap(p,vec3(0,.6,0),vec3(0,.72,0),.15),.08);c=smax(c,.215-p.y,.03);
 U(h,c,5);if(c<.08){float an=atan(p.x,p.z),li=floor(p.y/.052);vec2 u=vec2((mod(an+li*.1309,.2618)-.1309)*.26,mod(p.y,.052)-.026);U(h,length(vec2(length(u*vec2(.85,1.))-.024,c*.9-.002))-.0085,6);}
 // tabard bleu à bande crème et ceinture
 float ta=max(c-.018,abs(p.x)-.135-.12*(.6-p.y));U(h,smax(ta,.17-p.y,.02),7);U(h,smax(c-.034,abs(p.y-.41)-.032,.01),3);U(h,smax(box(p-vec3(0,.41,.275),vec3(.055,.048,.03),.015),.028-max(abs(p.x),abs(p.y-.41)),.008),8);
 // tête et regard, une mèche qui dépasse
 float t=boule(p);U(h,t,41);U(h,ell(p-vec3(0,.93,.49),vec3(.045,.036,.04)),41);
 minois(h,p,t,31,32,42,43);
 // le casque : une cloche ronde, bord, nasal et rivets ; penché, trop grand
 vec3 k=p-vec3(0,1.09,-.03);k.xy=rot(-.1)*k.xy;k.yz=rot(-.08)*k.yz;float e=ell(k-vec3(0,.02,0),vec3(.62,.6,.59));float de=smoothstep(.12,-.12,k.z);float ca=smax(abs(e+.03)-.03,mix(.1,-.3,de)-k.y,.02);U(h,ca,44);
 float bo=length(vec2(e+.02,(mix(.1,-.3,de)-k.y)*.75))-.042;U(h,bo*.8,45);
 U(h,smax(abs(e-.012)-.022,max(abs(k.x)-.045,.1-k.y),.012),45);
 U(h,rc(k,vec3(0,.12,.585),vec3(0,-.06,.6),.045,.05),45);
 {vec3 a=ronde(k,16.);U(h,length(vec3(a.x,(k.y-mix(.1,-.3,de))*.75,e-.022))-.021,46);}
 U(h,length(k-vec3(0,.645,0))-.05,45);
 vec3 m=p-vec3(-.16,1.12,.47);m.xy=rot(.5)*m.xy;U(h,ell(m,vec3(.11,.045,.04)),47);m=p-vec3(.09,1.15,.475);m.xy=rot(-.45)*m.xy;U(h,ell(m,vec3(.13,.05,.04)),47);
 // bras droit : l'épée de bois brandie
 U(h,os(p,vec3(-.19,.62,.02),vec3(-.44,.52,.1),vec3(-.58,.64,.24),.095,.085,.08),12);U(h,length(p-vec3(-.61,.68,.27))-.09,11);
 vec3 s=p-vec3(-.61,.68,.27);s.xy=rot(.3)*s.xy;U(h,cap(s,vec3(0,-.13,0),vec3(0,.1,0),.036),13);U(h,length(s-vec3(0,-.16,0))-.05,14);U(h,cap(s,vec3(-.13,.12,0),vec3(.13,.12,0),.035),14);
 U(h,smax(box(s-vec3(0,.42,0),vec3(.068,.3,.03),.024),(abs(s.x)*.9+s.y-.72)*.74,.02),14);U(h,cap(s,vec3(0,.17,.025),vec3(0,.56,.025),.014),13);
 // bras gauche : l'écu
 U(h,os(p,vec3(.19,.62,.02),vec3(.4,.5,.1),vec3(.42,.48,.26),.095,.085,.08),22);
 vec3 v=p-vec3(.44,.47,.38);v.xz=rot(-.4)*v.xz;v.z+=v.x*v.x*.7;float w=mix(.0,.27,sqrt(clamp((v.y+.36)/.44,0.,1.)));float ec=max((abs(v.x)-w)*.75,v.y-.26);ec=max(ec,-.36-v.y);
 U(h,plaque(ec,v.z,.03,.02)*.8,23);U(h,plaque(ec+.035,v.z-.012,.034,.02)*.8,24);U(h,plaque(max(ec+.035,-v.x),v.z-.017,.035,.012)*.8,25);U(h,plaque(etoile(v.xy-vec2(0,.03),.125,.5),v.z-.045,.025,.012)*.8,26);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==41||m==11){g=.35;return vec3(.8,.47,.29);}if(m==2){return vec3(.2,.13,.08);}if(m==3||m==13){g=.6;return vec3(.24,.09,.035);}if(m==4){return vec3(.05,.03,.02);}
 if(m==5||m==12||m==22){g=.75;return vec3(.24,.26,.3);}if(m==6){g=1.6;return vec3(.72,.74,.78);}if(m==7){g=.3;return vec3(.035,.13,.5);}if(m==8||m==46){g=1.75;return vec3(.95,.66,.2);}
 if(m==44){g=1.72;return vec3(.62,.64,.68);}if(m==45){g=1.6;return vec3(.42,.44,.49);}if(m==47){g=.45;return vec3(.42,.16,.04);}
 if(m==14){g=.4;return vec3(.62,.35,.15);}if(m==23){g=.5;return vec3(.42,.2,.08);}if(m==24){g=.45;return vec3(.85,.8,.66);}if(m==25){g=.45;return vec3(.7,.04,.04);}if(m==26){g=.6;return vec3(.92,.6,.1);}
 if(m==43){g=.3;return vec3(.8,.22,.18);}if(m==31||m==42){g=1.;return vec3(.008,.007,.012);}if(m==32){g=.8;return vec3(.9,.9,.88);}return vec3(1);}
