// Le Ninja : une cagoule, un bandeau qui flotte et un sabre plus grand que lui.
const float TAILLE=1.1;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 bottines(h,q,.14,.1,1,1,9);U(h,length(vec2(length((q-vec3(.135,.25,0)).xz)-.088,abs(p.y-.25)-.022))-.02,2);
 // tunique croisée, ceinture nouée
 float c=rc(p,vec3(0,.36,0),vec3(0,.6,0),.255,.195);U(h,c,1);U(h,max(pose(c,abs(p.x*.8+(p.y-.52)*.75)-.026,.014),.0-p.z),5);U(h,max(max(pose(c,abs(-p.x*.8+(p.y-.52)*.75)-.026,.012),.0-p.z),-p.x),5);U(h,smax(c-.024,abs(p.y-.36)-.042,.012),4);U(h,ell(p-vec3(.1,.36,.285),vec3(.05,.045,.035)),4);U(h,rc(p,vec3(.11,.34,.29),vec3(.17,.17,.31),.026,.034),4);U(h,rc(p,vec3(.09,.34,.29),vec3(.07,.19,.32),.026,.034),4);
 // bras : une étoile dans une main, l'autre tendue
 U(h,os(p,vec3(-.2,.61,0),vec3(-.42,.56,.08),vec3(-.5,.72,.22),.09,.08,.075),1);U(h,length(p-vec3(-.52,.78,.27))-.083,1);U(h,os(p,vec3(.2,.61,0),vec3(.42,.5,.08),vec3(.38,.5,.3),.09,.08,.075),1);U(h,length(p-vec3(.37,.52,.36))-.083,1);
 vec3 s=p-vec3(-.56,.95,.3);float sa=atan(s.x,s.y),sr=length(s.xy);U(h,max(max((sr-.055-.15*pow(abs(cos(sa*2.+.5)),3.))*.45,abs(s.z)-.018),.035-sr),8);
 // sabre dans le dos
 vec3 z=p-vec3(0,.72,-.3);z.xy=rot(.75)*z.xy;U(h,cap(z,vec3(0,-.5,0),vec3(0,.7,0),.05),9);U(h,smax(length(z.xz)-.11,abs(z.y-.74)-.02,.012),7);U(h,cap(z,vec3(0,.76,0),vec3(0,1.04,0),.043),4);U(h,length(z-vec3(0,1.08,0))-.052,7);
 // cagoule ouverte sur les yeux
 float t=boule(p);U(h,t,6);yeux(h,p,.2,1.0,.415,1.45,3,2);vec3 e=q-vec3(.2,1.135,.43);e.xy=rot(-.3)*e.xy;U(h,ell(e,vec3(.09,.024,.035)),9);
 float ca=smax(ell(p-vec3(0,1.02,-.005),vec3(.585,.525,.52)),-max(box(p-vec3(0,1.01,.5),vec3(.42,.135,.4),.12),-p.z),.04);U(h,ca,1);U(h,ell(p-vec3(0,.86,.49),vec3(.05,.035,.03)),1);
 // bandeau et ses rubans
 U(h,smax(ell(p-vec3(0,1.03,-.005),vec3(.605,.545,.54)),abs(p.y-1.235)-.062,.02),4);vec3 pl=p-vec3(0,1.235,.5);U(h,box(pl,vec3(.15,.052,.035),.02),8);U(h,length(q-vec3(.095,1.235,.54))-.012,9);
 U(h,length(p-vec3(-.1,1.22,-.55))-.07,4);for(int i=0;i<2;i++){float f=float(i);vec3 r=p-vec3(-.12,1.2-.05*f,-.56);float x=clamp(-r.x,0.,.62-.1*f);U(h,box(vec3(r.x+x,r.y-.09*sin(x*7.+f*1.3)+.25*f*x,r.z+.06*x),vec3(.012,.062,.02),.01)*.6,4);}
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){return vec3(.035,.05,.13);}if(m==2){return vec3(.84,.83,.78);}if(m==3){g=1.;return vec3(.008,.007,.012);}if(m==4){return vec3(.7,.03,.04);}if(m==5){return vec3(.16,.2,.36);}if(m==6){g=.35;return vec3(.74,.43,.26);}if(m==7){g=1.75;return vec3(.95,.66,.2);}if(m==8){g=1.8;return vec3(.78,.81,.86);}return vec3(.02,.016,.018);}
