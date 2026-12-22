// Gorille, le gorille de la muscu : lui-même dans une combinaison de gorille, les poings au sol. Débardeur à haltère, ceinture de force, bandes aux poignets.
// La fourrure : de longues mèches douces, qui tiennent sur le modèle léger du site (un grain fin y devenait des facettes).
float pelage(vec3 p){return .009*sin(p.x*27.+3.*sin(p.y*7.)+2.*sin(p.z*9.))*sin(p.z*21.+2.*sin(p.y*8.+p.x*5.));}
H map(vec3 p){p/=.84;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float fu=pelage(p);
 // baskets montantes, petites jambes fléchies
 tennis(h,q,vec3(.27,0,.05),8,9,9);U(h,(os(q,vec3(.19,.6,-.08),vec3(.31,.42,.06),vec3(.27,.22,-.03),.18,.15,.12)+fu)*.8,3);
 // short : ourlet blanc, bande sur le côté
 vec3 cu=q-vec3(.19,.6,-.08);float al=dot(cu,vec3(.44,-.71,.55));float sh=smin(rc(q,vec3(.19,.6,-.08),vec3(.31,.4,.07),.2,.195),ell(p-vec3(0,.62,-.08),vec3(.34,.17,.28)),.06);sh=smax(sh,al-.225,.02);U(h,sh,4);
 U(h,pose(sh+.004,max(al-.231,.195-al),.017),9);U(h,smax(pose(sh,abs(cu.z-.55*al)-.03,.012),.1-cu.x,.01),9);
 // torse penché : le poitrail, puis le débardeur échancré et son biais blanc
 vec3 t=p;t.z-=.28*(p.y-.65);float to=smin(rc(t,vec3(0,.74,-.06),vec3(0,1.06,-.04),.29,.38),ell(t-vec3(0,1.16,-.06),vec3(.6,.32,.35)),.18);to=smin(to,ell(vec3(abs(t.x),t.yz)-vec3(.19,1.12,.18),vec3(.23,.18,.16)),.07);to=smax(to,.62-p.y,.04);
 U(h,to*.85,5);
 float en=t.z>-.02?.3-length((p.xy-vec2(0,1.47))*vec2(1.12,.8)):.2-length((p.xy-vec2(0,1.46))*vec2(.8,1.));float ep=max(en,q.x-.43-.4*max(1.02-p.y,0.));
 U(h,pose(to,ep,.018)*.85,7);U(h,pose(to,abs(ep+.012)-.017,.032)*.85,9);
 // l'haltère en relief sur le poitrail
 vec2 m=vec2(q.x,p.y-1.0);float ha=min(max(m.x-.215,abs(m.y)-.016),min(max(abs(m.x-.1)-.021,abs(m.y)-.085),max(abs(m.x-.152)-.018,abs(m.y)-.058)));U(h,smax(pose(to,ha-.004,.034),.05-t.z,.01)*.85,14);
 // ceinture de force en cuir, boucle dorée
 float cy=p.y-.705+.05*t.z;U(h,pose(to,abs(cy)-.06-.025*smoothstep(.1,-.25,t.z),.045)*.85,13);U(h,pose(to,abs(abs(cy)-.042)-.006,.052)*.85,16);
 vec3 bl=t-vec3(0,.705,.275);U(h,max(box(bl,vec3(.085,.07,.035),.02),-box(bl,vec3(.05,.036,.08),.01)),15);U(h,box(bl-vec3(0,0,.012),vec3(.012,.05,.022),.008),15);
 // trapèzes, dos argenté : une cape de poils clairs à elle, au bord en mèches
 float tr=smin(ell(q-vec3(.27,1.4,.1),vec3(.28,.15,.22)),ell(p-vec3(0,1.38,-.02),vec3(.34,.2,.26)),.1);U(h,(tr+fu)*.75,3);
 // très longs bras, poings au sol
 float br=smin(ell(q-vec3(.68,1.2,.1),vec3(.28,.27,.27)),rc(q,vec3(.74,1.1,.12),vec3(.9,.74,.2),.215,.175),.08);br=smin(br,rc(q,vec3(.9,.74,.2),vec3(.78,.28,.42),.2,.145),.06);U(h,(br+fu)*.8,3);
 float ar=p.z+.06+.035*sin(q.x*30.);U(h,smax(min(tr,br)+fu-.016,max(ar,1.13+.04*abs(sin(q.x*17.))-p.y),.02)*.75,17);
 float po=smin(ell(q-vec3(.755,.15,.47),vec3(.17,.145,.16)),ell(q-vec3(.6,.15,.5),vec3(.06,.085,.07)),.03);for(int i=0;i<3;i++)po=smin(po,ell(q-vec3(.67+.085*float(i),.1,.585),vec3(.05,.085,.06)),.02);U(h,smax(po,-p.y+.004,.02),5);
 // bandes de force aux poignets
 float av=dot(q-vec3(.9,.74,.2),vec3(-.229,-.878,.42));U(h,pose(br,abs(av-.4)-.062,.03)*.9,9);U(h,pose(br,abs(av-.4)-.02,.042)*.9,8);
 //@tete
 // tête : capuche de gorille, arcade, petites oreilles
 vec3 c=p-vec3(0,1.66,.24);vec3 d=vec3(abs(c.x),c.yz);
 float ca=ell(c-vec3(0,.04,-.06),vec3(.45,.43,.42));ca=smin(ca,ell(c-vec3(0,.34,-.12),vec3(.2,.2,.27)),.16);ca=smax(ca,-ell(c-vec3(0,-.06,.34),vec3(.335,.3,.4)),.05);U(h,(ca+fu)*.75,3);
 U(h,smin(rc(d,vec3(0,.205,.35),vec3(.22,.215,.28),.062,.055),rc(d,vec3(.22,.215,.28),vec3(.32,.1,.16),.055,.04),.04),5);U(h,smax(ell(d-vec3(.45,.02,-.06),vec3(.075,.12,.1)),-ell(d-vec3(.5,.02,.0),vec3(.05,.07,.07)),.02),5);
 float te=ell(c-vec3(0,-.04,0),vec3(.37,.36,.36));te=smin(te,box(c-vec3(0,-.19,.07),vec3(.24,.12,.23),.1),.1);U(h,te,1);
 yeux(h,c,.135,-.005,.33,.82,11,12);U(h,rc(d,vec3(.055,.085,.365),vec3(.22,.135,.31),.032,.02),2);U(h,ell(c-vec3(0,-.07,.39),vec3(.052,.042,.045)),1);
 vec2 s=c.xy-vec2(.01,-.175);float bo=smax(length(s*vec2(1.,1.75))-.125,s.y-.015,.012);bo=smax(bo,abs(te)-.014,.01);bo=max(bo,-c.z);U(h,bo*.7,10);
 h.d*=.84;return h;}
vec3 mat(int m,vec3 p,out float g){g=.55;p/=.84;
 if(m==1)return vec3(.56,.28,.14);if(m==2){g=.2;return vec3(.016,.01,.008);}if(m==3){g=.25;return vec3(.04,.042,.052);}if(m==17){g=.25;return vec3(.27,.28,.31);}if(m==4){g=.25;return vec3(.02,.035,.085);}if(m==5){g=.45;return vec3(.1,.1,.115);}
 if(m==7){g=.3;return vec3(.62,.035,.035);}if(m==13){g=.5;return vec3(.24,.1,.035);}if(m==14){g=.4;return vec3(.88,.86,.82);}if(m==15){g=1.;return vec3(.75,.42,.08);}if(m==16){g=.4;return vec3(.62,.36,.14);}
 if(m==8){g=.4;return vec3(.68,.05,.035);}if(m==9){g=.4;return vec3(.85,.83,.8);}if(m==10){g=.8;float l=abs(fract(p.x*22.)-.5);return l<.06?vec3(.45,.42,.4):vec3(.88,.87,.84);}g=1.;if(m==12)return vec3(.95);return vec3(.008);}
