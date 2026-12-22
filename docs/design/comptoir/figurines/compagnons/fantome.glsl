// Le Fantôme : un drap trop grand, des baskets rouges et une sucette.
const float TAILLE=1.14;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // le drap : une tête ronde qui s'évase en plis jusqu'en bas
 float an=atan(p.x,p.z),b=smoothstep(.95,.22,p.y),r=mix(.47,.5,b)+.032*b*b*sin(an*9.);
 float d=smin(boule(p),smax(length(p.xz)-r,max(p.y-1.,.2+.045*sin(an*9.+1.)-p.y),.06)*.75,.12);
 // deux petits bras levés sous le drap
 d=smin(d,rc(p,vec3(-.42,.62,.05),vec3(-.68,.8,.16),.13,.1),.1);d=smin(d,rc(p,vec3(.42,.6,.05),vec3(.64,.62,.26),.13,.105),.1);U(h,d,1);
 bottines(h,q,.17,.075,5,4,2);
 // le regard, la bouche ronde
 yeux(h,p,.19,1.03,.43,1.75,3,2);U(h,ell(p-vec3(0,.865,.465),vec3(.042,.055,.03)),3);U(h,max(pose(d,length((q.xy-vec2(.335,.89))/vec2(1.3,1.))-.055,.005),-p.z),6);
 // la sucette
 vec3 s=p-vec3(.67,.64,.35);U(h,cap(s,vec3(0,-.12,0),vec3(.03,.32,0),.018),2);vec3 t=s-vec3(.04,.47,0);float k=length(t.xy),sp=smax(k-.17,abs(t.z)-.05,.04);U(h,sp,2);U(h,smax(sp-.007,sin(atan(t.y,t.x)*1.+k*46.)*.03+.002,.01)*.7,4);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){g=.35;return vec3(.74,.73,.82);}if(m==2){g=.7;return vec3(.85,.84,.8);}if(m==3){g=1.;return vec3(.008,.007,.012);}if(m==4){g=.8;return vec3(.72,.03,.04);}if(m==5){return vec3(.1,.1,.17);}g=.3;return vec3(.85,.3,.36);}
