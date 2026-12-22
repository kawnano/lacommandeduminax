// L'IA, la petite IA du Randonneur (id technique « fee »), en grand (La lucarne). Personnage à gagner, pas un membre.
// Même modèle que le compagnon de randonneur.glsl : un changement là-bas se reporte ici à la main.
// Aussi une figurine de compte (SPECIALES, src/lib/bande.ts) : TAILLE la ramène à la hauteur des membres, bonnet de Noël compris.
// La changer oblige à recaler ses proportions dans La lucarne (src/lib/lucarne/regles.ts).
const float TAILLE=.8;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 U(h,smax(ell(q-vec3(.15,.12,.06),vec3(.135,.125,.2)),-p.y+.004,.03),5);U(h,cap(q,vec3(.15,.16,0),vec3(.13,.42,0),.065),4);U(h,smax(ell(q-vec3(.15,.12,.06),vec3(.147,.137,.212)),abs(p.y-.018)-.018,.01),13);U(h,smax(ell(q-vec3(.15,.12,.06),vec3(.147,.137,.212)),abs(q.z-.1)-.022,.01),13);U(h,length(vec3(abs(q.x-.15)-.0,p.y-.262,p.z-.02)-vec3(.0,0,.215)*.0-vec3(0,-.02,.23))-.02,14);U(h,length(vec2(length((q-vec3(.145,.25,0)).xz)-.07,p.y-.25))-.026,5);
 // robe, cœur
 float an=atan(p.x,p.z);float ro=length(p.xz)-mix(.42,.17,smoothstep(.34,.98,p.y))-.012*sin(an*10.)*smoothstep(.8,.34,p.y);ro=smax(ro,max(p.y-.98,.35-p.y),.05);U(h,ro*.75,7);U(h,pose(ro,abs(p.y-.4)-.018,.014)*.75,12);U(h,pose(ro,abs(p.y-.45)-.006,.012)*.75,12);U(h,smax(length(vec2(length(p.xz)-.17,(p.y-.955)*1.6))-.055+.012*sin(an*8.),.93-p.y-.06,.01)*.8,12);
 vec3 c=p-vec3(0,.7,.3);c.yz=rot(.42)*c.yz;vec2 k=vec2(abs(c.x),c.y+.09)/.17;float co=k.x+k.y>1.?length(k-vec2(.25,.75))-.353553:min(length(k-vec2(0,1)),length(k-.5*max(k.x+k.y,0.)))*sign(k.x-k.y);U(h,smax(co*.17,abs(c.z-.01)-.035,.02)*.8,12);
 // bras
 U(h,os(p,vec3(-.2,.9,0),vec3(-.42,.72,.06),vec3(-.34,.56,.24),.065,.06,.055),4);U(h,length(p-vec3(-.32,.54,.28))-.085,4);
 U(h,os(p,vec3(.2,.9,0),vec3(.46,.82,.08),vec3(.68,1.0,.26),.065,.06,.055),4);U(h,length(p-vec3(.69,1.05,.3))-.09,4);
 // maillet
 vec3 m=p-vec3(.69,1.05,.3);m.xy=rot(.12)*m.xy;U(h,cap(m,vec3(0,-.22,0),vec3(0,.6,0),.032),9);vec3 t=m-vec3(0,.72,0);t.xz=rot(.55)*t.xz;U(h,smax(length(t.yz)-.155,abs(t.x)-.17,.04),6);U(h,smax(length(t.yz)-.175,abs(abs(t.x)-.17)-.045,.03),8);
 //@tete
 // tête : un vieil écran
 float te=box(p-vec3(0,1.45,0),vec3(.47,.4,.33),.15);U(h,te,4);float ec=box(p-vec3(0,1.42,.3),vec3(.375,.275,.06),.055);U(h,ec,11);
 vec3 y=q-vec3(.17,1.45,.362);U(h,min(cap(y,vec3(.065,.07,0),vec3(-.055,0,0),.02),cap(y,vec3(.065,-.07,0),vec3(-.055,0,0),.02)),10);
 vec2 s=p.xy-vec2(0,1.215);U(h,max(length(vec2(length(s)-.085,p.z-.362))-.016,.035-s.y)*.9,10);
 
 // cheveux et antenne
 float ch=box(p-vec3(0,1.49,-.03),vec3(.52,.42,.375),.17);float fr=1.665+.05*abs(sin(p.x*8.+.9))-.5*smoothstep(.12,-.1,p.z);ch=smax(ch,fr-p.y,.04);U(h,ch*.85,5);U(h,smin(rc(q,vec3(.46,1.74,.05),vec3(.56,1.36,.02),.1,.1),rc(q,vec3(.56,1.36,.02),vec3(.6,1.06,.08),.1,.03),.04),5);
 // antenne (sous le bonnet à Noël)
 U(h,cap(p,vec3(0,1.9,0),vec3(.02,2.08,0),.018),9);U(h,length(p-vec3(.02,2.13,0))-.065,8);
 //@corps
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;p/=TAILLE;
 if(m==4){g=.55;return vec3(.17,.072,.04);}if(m==5){g=.5;return vec3(.13,.04,.24);}if(m==6){g=.5;return vec3(.75,.42,.05);}if(m==7){g=.3;return vec3(.66,.045,.06);}if(m==8){g=.8;return vec3(.7,.035,.04);}if(m==9){g=.6;return vec3(.25,.12,.05);}
 if(m==13){g=.5;return vec3(.05,.015,.1);}if(m==14){g=1.;return vec3(.75,.42,.05);}
 if(m==10){g=.2;return vec3(.35,.95,1.);}if(m==12){g=.7;return vec3(.82,.81,.77);}g=1.;return vec3(.006,.01,.022);}
