// Livreuse, elle apporte la commande du Minax (La lucarne). Pas un membre : un personnage du jeu.
// Tenue de coursière : blouson zippé à bandes claires, sac isotherme marqué de la sonnette, bretelles, pantalon à revers, casquette au même logo.
float cloche(vec2 p){float d=max(length(p)-.066,-p.y+.004);d=min(d,seg(p,vec2(-.075,-.018),vec2(.075,-.018),.012));return min(d,length(p-vec2(0,.077))-.015);}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // baskets, pantalon à revers, passepoil
 tennis(h,q,vec3(.18,0,.08),14,6,6);
 float pj=cap(q,vec3(.165,.25,0),vec3(.14,.5,0),.125),pa=smin(pj,ell(p-vec3(0,.52,0),vec3(.29,.14,.24)),.07);pa=smax(pa,.225-p.y,.02);U(h,pa,4);U(h,pose(pj,abs(p.y-.255)-.03,.02),16);U(h,smax(pose(pa,abs(p.z)-.018,.009),max(.2-q.x,.29-p.y),.01),8);
 // blouson : bord côtelé, fermeture, col montant, empiècement clair
 float ve=smax(rc(p,vec3(0,.6,0),vec3(0,.88,0),.315,.255),.46-p.y,.04),an=atan(p.x,p.z);U(h,ve,3);U(h,pose(ve,p.y-.525,.014)-.004*abs(sin(an*30.)),15);
 float cl=smax(abs(length(p.xz)-.205-.12*(p.y-1.))-.03,abs(p.y-1.035)-.065,.025);U(h,smax(cl,.035-abs(p.x)-step(p.z,0.),.01),15);
 U(h,smax(pose(ve,max(abs(p.x)-.016,.53-p.y),.012),-p.z,.01),16);U(h,box(p-vec3(0,.965,.272),vec3(.014,.03,.012),.008),17);
 U(h,pose(ve,abs(p.y-.8)-.022,.01),8);
 // sac isotherme : rabat, bande claire, poche, sonnette
 vec3 s=p-vec3(0,.8,-.45);float sa=box(s,vec3(.32,.31,.2),.055);U(h,sa,7);U(h,smax(sa-.018,max(.2-s.y,-.35-s.y),.015),14);U(h,pose(sa,abs(s.y+.19)-.028,.012),8);
 U(h,pose(sa,abs(s.y-.185)-.012,.022),16);U(h,box(s-vec3(0,.33,0),vec3(.09,.02,.03),.018),16);
 U(h,smax(pose(sa,length(s.xy-vec2(0,.02))-.135,.016),s.z,.01),8);U(h,smax(pose(sa,cloche((s.xy-vec2(0,.0))/1.25)*1.25,.03),s.z,.01),14);
 U(h,smax(abs(sa)-.012,max(abs(q.x-.25)-.02,max(abs(s.y+.01)-.17,s.z)),.01),16);
 // bretelles rembourrées, boucles
 float br=smax(pose(ve,abs(q.x-.165+.05*(p.y-.8))-.036,.032),.56-p.y,.02);U(h,br,16);U(h,smax(pose(ve,max(abs(q.x-.165+.05*(p.y-.8))-.046,abs(p.y-.88)-.016),.042),-p.z,.01),17);
 // bras tendus qui portent un colis : bandes claires et poignets côtelés
 float ar=os(q,vec3(.27,.9,0),vec3(.43,.72,.14),vec3(.34,.7,.38),.105,.095,.08);U(h,ar,3);
 float a1=dot(q-vec3(.27,.9,0),vec3(.574,-.646,.502)),a2=dot(q-vec3(.43,.72,.14),vec3(-.35,-.078,.934));float ha=max(a2-.02,.12-a1);
 U(h,pose(ar,max(min(abs(a1-.15)-.015,abs(a1-.2)-.015),q.z-.13),.01),8);U(h,pose(ar,max(abs(a2-.205)-.03,.05-a2),.012),15);U(h,ell(q-vec3(.3,.7,.44),vec3(.08,.08,.085)),1);
 // le colis : ruban adhésif, étiquette, ficelle
 vec3 b=p-vec3(0,.76,.52);float bx=box(b,vec3(.25,.16,.17),.02);U(h,bx,9);U(h,pose(bx,abs(b.x)-.04,.006),10);U(h,smax(pose(bx,max(abs(b.x+.145)-.07,abs(b.y+.03)-.075),.008),.1-b.z,.004),8);
 float et=min(max(abs(b.x+.145)-.045,abs(b.y+.005)-.007),max(abs(b.x+.155)-.035,abs(b.y+.035)-.007));U(h,smax(pose(bx,et,.013),.1-b.z,.004),16);
 U(h,smax(pose(bx,cloche((b.xy-vec2(.145,-.02))/.85)*.85,.012),.1-b.z,.004),14);
 //@tete
 float te=ell(p-vec3(0,1.36,0),vec3(.48,.45,.44));te=smin(te,ell(p-vec3(0,1.18,.1),vec3(.32,.16,.27)),.12);U(h,te,1);U(h,ell(q-vec3(.485,1.32,-.01),vec3(.065,.1,.07)),1);
 yeux(h,p,.175,1.36,.405,1.,11,12);U(h,cap(q,vec3(.215,1.415,.43),vec3(.275,1.45,.395),.012),11);U(h,cap(q,vec3(.195,1.425,.435),vec3(.235,1.47,.41),.011),11);
 U(h,rc(q,vec3(.1,1.49,.415),vec3(.26,1.485,.355),.022,.012),2);U(h,ell(p-vec3(0,1.28,.46),vec3(.06,.05,.055)),1);U(h,sourire(p,te,vec2(0,1.23),.12,.019,.04),20);
 // cheveux longs attachés : mèches devant les oreilles, queue de cheval qui sort de la casquette
 float ch=ell(p-vec3(0,1.4,-.03),vec3(.505,.47,.475));ch=smax(ch,1.5-.3*smoothstep(.15,-.3,p.z)-p.y,.04);
 ch=smin(ch,smax(ell(q-vec3(.4,1.33,.12),vec3(.1,.22,.1)),-te+.012,.02),.05);
 ch=smin(ch,min(rc(p,vec3(0,1.46,-.5),vec3(0,1.36,-.68),.07,.12),rc(p,vec3(0,1.36,-.68),vec3(0,1.17,-.77),.12,.02)),.04);U(h,(ch+.007*sin(atan(p.x,p.z)*30.+p.y*12.))*.8,2);
 U(h,tor((p-vec3(0,1.45,-.53)).xzy,.075,.028),8);
 // casquette à visière : panneaux cousus, devant clair avec la sonnette, visière courbe
 vec3 c=p-vec3(0,1.56,-.02);c.yz=rot(.12)*c.yz;float ca=smax(ell(c,vec3(.5,.37,.49)),-c.y,.03);float co=min(abs(c.x),min(abs(c.x*.5+c.z*.866),abs(c.x*.5-c.z*.866)));U(h,ca+.007*smoothstep(.014,.0,co),3);
 float fa=max(abs(c.x)-.27+.32*max(c.y-.1,0.),.06-c.z);U(h,smax(pose(ca,fa,.012),.02-c.y,.01),8);
 vec3 vi=c;vi.y+=.32*c.x*c.x-.02;U(h,smax(ell(vi-vec3(0,.0,.42),vec3(.34,.034,.27)),.24-c.z,.02),3);U(h,length(c-vec3(0,.365,0))-.035,8);
 U(h,smax(pose(ca,cloche((c.xy-vec2(0,.125))/1.15)*1.15,.03),-c.z,.01),14);
 U(h,pose(ca,abs(c.y-.03)-.02,.011),15);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.45;
 if(m==1)return vec3(.58,.36,.24);if(m==2){g=.35;return vec3(.04,.025,.015);}
 if(m==3||m==7){g=.3;return vec3(.72,.06,.05);}if(m==4){g=.2;return vec3(.035,.05,.095);}if(m==14){g=.45;return vec3(.62,.035,.03);}if(m==15){g=.2;return vec3(.4,.02,.025);}if(m==16){g=.3;return vec3(.03,.035,.05);}if(m==17){g=1.;return vec3(.75,.55,.2);}
 if(m==6)return vec3(.9,.88,.84);if(m==8){g=.3;return vec3(.92,.88,.76);}
 if(m==9){g=.15;return vec3(.62,.44,.25);}if(m==10){g=.4;return vec3(.82,.74,.5);}
 if(m==13)return vec3(.2,.06,.05);if(m==20)return vec3(.55,.16,.18);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
