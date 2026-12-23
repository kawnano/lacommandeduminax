// Un juke-box de diner : arches lumineuses, disque doré qui tourne derrière la vitre, touches de couleur.
float arche(vec2 p,float l,float y){return p.y>y?length(p-vec2(0,y))-l:abs(p.x)-l;}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 float a=arche(p.xy,.8,1.36),haut=.09-p.y;
 // le meuble : bois rouge laqué, socle noir
 float co=smax(plaque(a,p.z+.06,.36,.07),haut,.04);
 // la niche du disque
 float n=arche(p.xy-vec2(0,.12),.4,1.24);co=smax(co,-max(max(n,.98-p.y),.06-p.z),.03);U(h,co,1);
 U(h,box(p-vec3(0,.075,-.05),vec3(.84,.075,.42),.035),2);
 // trois arches de lumière en façade
 float bas=.2-p.y,f=.3;
 U(h,smax(length(vec2(a+.045,p.z-f))-.062,bas,.02),4);U(h,smax(length(vec2(a+.155,p.z-f-.01))-.055,bas,.02),5);U(h,smax(length(vec2(a+.255,p.z-f-.01))-.05,bas,.02),6);
 // joncs dorés entre les lumières et bagues
 U(h,smax(length(vec2(a+.1,p.z-f-.03))-.02,bas,.01),3);U(h,smax(length(vec2(a+.207,p.z-f-.03))-.018,bas,.01),3);
 for(int i=0;i<3;i++){float y=i==0?.24:i==1?.72:1.3;U(h,box(q-vec3(.655,y,f),vec3(.17,.035,.085),.025),3);}
 vec3 t=p-vec3(0,2.03,f);U(h,box(t,vec3(.05,.17,.09),.025),3);
 // le fond de la niche, le plateau
 U(h,max(max(n,.98-p.y),abs(p.z-.055)-.015),7);
 // le disque : une pièce d'or au centre d'un vinyle, pièce mobile
 vec3 d=p-vec3(0,1.33,.16);float r=length(d.xy);U(h,plaque(r-.31,d.z,.028,.015),11);U(h,length(vec2(r-.235,d.z-.026))-.011,14);U(h,plaque(r-.15,d.z-.02,.035,.015),12);
 vec2 mq=vec2(abs(d.x),d.y);float mm=min(seg(mq,vec2(.06,-.06),vec2(.06,.06),.018),seg(mq,vec2(.06,.06),vec2(0,-.015),.018));U(h,plaque(mm,d.z-.045,.025,.01),13);
 // le bras de lecture
 U(h,cap(p,vec3(.33,1.56,.2),vec3(.17,1.42,.235),.02),3);U(h,length(p-vec3(.33,1.57,.17))-.045,3);
 // tableau de touches : une tablette inclinée
 vec3 k=p-vec3(0,.88,.36);k.yz=rot(.6)*k.yz;U(h,box(k,vec3(.42,.1,.07),.04),3);
 for(int i=0;i<6;i++){float x=(float(i)-2.5)*.125;U(h,box(k-vec3(x,0,.075),vec3(.045,.055,.035),.02),i%3==0?8:i%3==1?9:5);}
 // le haut-parleur : grille dorée en rayons autour d'une étoile
 float g=plaque(length((p.xy-vec2(0,.48))/vec2(1.12,1.))-.24,p.z-.3,.03,.02);U(h,g,2);
 U(h,length(vec2(length((p.xy-vec2(0,.48))/vec2(1.12,1.))-.245,p.z-.325))-.026,3);
 for(int i=-2;i<3;i++){float x=float(i)*.095;U(h,max(cap(p,vec3(x,.2,.33),vec3(x,.76,.33),.018),length((p.xy-vec2(0,.48))/vec2(1.12,1.))-.24),3);}
 U(h,plaque(etoile(p.xy-vec2(0,.48),.12,.52)-.02,p.z-.34,.035,.02),8);
 // au dos : une trappe et ses ouïes
 U(h,smax(plaque(arche(p.xy-vec2(0,.1),.5,1.2),p.z+.42,.025,.015),.05-p.y,.01),2);for(int i=0;i<4;i++)U(h,cap(q,vec3(0,.7+.16*float(i),-.45),vec3(.28,.7+.16*float(i),-.45),.028),3);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.8;
 if(m==1){return vec3(.42,.02,.035);}if(m==2){return vec3(.03,.02,.035);}if(m==3){g=1.75;return vec3(1.,.55,.13);}
 if(m==4){g=.6;return vec3(1.,.12,.32);}if(m==5){g=.6;return vec3(.05,.85,.95);}if(m==6){g=.6;return vec3(1.,.72,.1);}if(m==7){g=.4;return vec3(.1,.04,.34);}
 if(m==8){return vec3(.95,.05,.06);}if(m==9){return vec3(.95,.9,.8);}
 if(m==11){return vec3(.025,.022,.035);}if(m==14){return vec3(.16,.14,.2);}if(m==12){return vec3(.85,.3,.01);}if(m==13){return vec3(1.,.62,.06);}return vec3(1);}
