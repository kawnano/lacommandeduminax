// Cheminée de Noël : briques, guirlande de sapin, trois chaussettes, un feu en volumes (pièce 1).
void chaussette(inout H h,vec3 p,int m){float d=smin(rc(p,vec3(0,-.02,0),vec3(0,-.24,0),.075,.08),rc(p,vec3(0,-.25,.0),vec3(.1,-.3,.03),.085,.075),.04);U(h,d,m);U(h,rc(p,vec3(-.035,.0,0),vec3(.035,.0,0),.075,.075)*.9,4);U(h,length(p-vec3(.135,-.315,.035))-.066,m==6?5:6);}
float fo2(vec2 p){return p.y>.62?length(p-vec2(0,.62))-.42:abs(p.x)-.42;}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // le corps, le foyer voûté
 float fo=max(p.y>.62?length(p.xy-vec2(0,.62))-.42:abs(p.x)-.42,-p.z-.12);
 float co=min(box(p-vec3(0,.72,-.08),vec3(.82,.66,.36),.03),box(p-vec3(0,1.85,-.14),vec3(.6,.45,.26),.03));U(h,smax(co,-fo,.02),1);
 // les briques, de vraies briques en relief
 float ra=floor(p.y/.165),de=mod(ra,2.)*.18;vec3 b=vec3(mod(p.x+de,.36)-.18,mod(p.y,.165)-.0825,0);float bo=max(abs(b.x)-.16,abs(b.y)-.064);
 vec3 b2=vec3(mod(p.z+de,.36)-.18,b.y,0);float bz=max(abs(b2.x)-.16,abs(b2.y)-.064);
 float corps=smax(co,-(fo-.12),.02);float avant=max(corps-.026,bo),cote=max(corps-.026,bz);bool face=p.y<1.4?p.z>.27:p.z>.115;
 float mur=face||p.z<-.41?avant:cote;U(h,mur*.8,mod(ra+floor((p.x+de)/.36),3.)<1.?3:2);
 // l'entourage du foyer, la clef
 U(h,smax(length(vec2(max(abs(fo2(p.xy)-.06)-.03,0.),max(abs(p.z-.27)-.04,0.)))-.03,-p.y+.1,.02),4);
 U(h,box(p-vec3(0,1.1,.3),vec3(.075,.09,.06),.03),9);
 // l'âtre, le fond noir
 U(h,box(p-vec3(0,.05,.05),vec3(.95,.05,.56),.035),8);U(h,box(p-vec3(0,.55,-.12),vec3(.45,.5,.03),.01),7);
 // le manteau de bois et sa neige
 U(h,box(p-vec3(0,1.43,.0),vec3(.98,.075,.5),.04),8);
 // la guirlande de sapin et ses boules
 float x=clamp(p.x,-.9,.9),y=1.42-.13*abs(sin(x*3.49));vec3 gu=vec3(p.x-x,p.y-y,p.z-.5);float an=atan(gu.y,gu.z);U(h,(length(gu)-.075-.018*sin(p.x*45.+an*3.))*.6,10);
 for(int i=0;i<6;i++){float xx=(float(i)-2.5)*.32;U(h,length(p-vec3(xx,1.42-.13*abs(sin(xx*3.49)),.585))-.052,i%3==0?6:i%3==1?9:5);}
 // chaussettes pendues au manteau
 chaussette(h,p-vec3(-.72,1.14,.42),6);chaussette(h,p-vec3(.52,1.14,.42),5);chaussette(h,p-vec3(.78,1.12,.42),6);
 // les bûches et le feu
 U(h,cap(p,vec3(-.26,.16,.02),vec3(.24,.16,.16),.065),8);U(h,cap(p,vec3(.26,.16,.02),vec3(-.24,.17,.16),.065),8);
 vec3 f=p-vec3(0,.2,.09);f.x+=.03*sin(f.y*14.);U(h,smin(smin(rc(f,vec3(0,.05,0),vec3(.02,.5,0),.15,.02),rc(f,vec3(-.16,.04,0),vec3(-.22,.32,0),.1,.018),.05),rc(f,vec3(.16,.04,0),vec3(.21,.37,0),.1,.018),.05)*.8,11);
 vec3 f2=f-vec3(0,0,.08);U(h,smin(rc(f2,vec3(.01,.04,0),vec3(-.01,.31,0),.105,.018),rc(f2,vec3(-.13,.03,0),vec3(-.16,.18,0),.065,.015),.04)*.8,12);U(h,rc(f2,vec3(.04,.03,.05),vec3(.03,.18,.05),.06,.015)*.8,13);
 // sur le manteau : deux bougies, un sapin miniature, de la neige en haut
 vec3 bo2=p-vec3(.78,1.5,.12);U(h,plaque(length(bo2.xz)-.065,bo2.y-.11,.12,.03),4);U(h,rc(bo2,vec3(0,.28,0),vec3(0,.36,0),.034,.01),9);
 vec3 sa=p-vec3(-.78,1.5,.12);for(int i=0;i<3;i++){float k=float(i);U(h,smax(rc(sa,vec3(0,.08+.12*k,0),vec3(0,.3+.13*k,0),.17-.035*k,.02),.05+.12*k-sa.y,.03),10);}U(h,length(sa-vec3(0,.6,0))-.045,9);
 U(h,smin(box(p-vec3(0,2.31,-.14),vec3(.66,.055,.32),.05),ell(vec3(q.x-.4,p.y-2.27,p.z-.17),vec3(.14,.1,.06)),.05),4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;
 if(m==1){g=.1;return vec3(.62,.5,.4);}if(m==2){return vec3(.55,.09,.045);}if(m==3){return vec3(.72,.17,.07);}if(m==4){g=.4;return vec3(.93,.91,.87);}
 if(m==5){return vec3(.04,.36,.12);}if(m==6){return vec3(.82,.02,.035);}if(m==7){return vec3(.03,.015,.015);}if(m==8){return vec3(.28,.1,.03);}if(m==9){g=1.75;return vec3(1.,.58,.15);}if(m==10){return vec3(.03,.22,.06);}
 g=.6;if(m==11){return vec3(1.,.16,.01);}if(m==12){return vec3(1.,.5,.02);}if(m==13){return vec3(1.,.9,.35);}return vec3(1);}
