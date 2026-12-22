// La Sirène : cheveux roses, étoile de mer et coquillage, debout sur sa queue.
const float TAILLE=1.06;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // la queue : un fuseau qui se pose et remonte derrière, écailles en relief
 float c=smin(rc(p,vec3(0,.5,0),vec3(0,.28,.02),.2,.24),rc(p,vec3(0,.28,.02),vec3(.2,.13,.0),.24,.13),.08);c=smin(c,rc(p,vec3(.2,.13,.0),vec3(.46,.16,-.08),.13,.07),.07);c=smin(c,rc(p,vec3(.46,.16,-.08),vec3(.62,.3,.08),.07,.045),.05);c=smax(c,-p.y+.004,.02);
 vec2 k=vec2(atan(p.x,p.z)*.3,p.y);k.x+=mod(floor(k.y/.075),2.)*.055;vec2 ec=vec2(mod(k.x,.11)-.055,mod(k.y,.075)-.055);U(h,c,2);U(h,max(pose(c,abs(length(ec)-.05)-.006,.008),max(p.y-.46,.05-p.y))*.8,5);
 // nageoire en éventail
 vec3 f=p-vec3(.63,.32,.09);f.xy=rot(.1)*f.xy;U(h,smax(smin(cap(vec3(abs(f.x),f.y,0.),vec3(0,0,0),vec3(.1,.11,0),.055),length((vec2(abs(f.x),f.y)-vec2(.12,.15))/vec2(.8,1.15))*.8-.075,.05),abs(f.z)-.022,.02)*.8,5);
 // haut : peau, coquillages, ceinture de perles
 float b=rc(p,vec3(0,.48,0),vec3(0,.64,0),.195,.15);U(h,b,1);for(int i=0;i<9;i++){float a=-1.5+.375*float(i);U(h,length(p-vec3(.212*sin(a),.475-.02*cos(a),.212*cos(a)))-.026,12);}
 vec3 s=q-vec3(.085,.575,.15);float r=length(s.xy+vec2(0,.05)),an=atan(s.x,s.y+.05);U(h,smax(ell(s,vec3(.083,.075,.055))-.005*cos(an*14.),-1.+0.*r,.01),6);
 // bras : elle salue, un coquillage dans l'autre main
 U(h,os(p,vec3(-.16,.62,0),vec3(-.4,.6,.06),vec3(-.54,.78,.16),.062,.058,.055),1);U(h,ell(p-vec3(-.57,.85,.18),vec3(.07,.085,.05)),1);
 U(h,os(p,vec3(.16,.62,0),vec3(.36,.5,.1),vec3(.4,.55,.3),.062,.058,.055),1);U(h,length(p-vec3(.41,.57,.34))-.07,1);
 vec3 w=p-vec3(.42,.68,.4);float wa=atan(w.x,w.y+.08),wr=length(w.xy+vec2(0,.08));U(h,smax(smax(wr-.2-.012*cos(wa*11.),abs(wa)-1.05,.02),abs(w.z+.0)-.035-.006*cos(wa*22.),.02)*.6,13);
 // tête
 float t=boule(p);U(h,t,1);frimousse(h,p,t,3,12,8);U(h,ell(p-vec3(0,.94,.485),vec3(.038,.03,.034)),1);
 vec3 l=q-vec3(.285,1.03,.4);U(h,rc(l,vec3(-.03,-.005,.012),vec3(.035,.03,-.008),.012,.005),3);
 // longue chevelure ondulée, raie de côté
 float ch=smax(ell(p-vec3(0,1.07,-.05),vec3(.6,.545,.54)),max(p.z-.1-1.9*max(p.y-1.09-.2*p.x,0.),.75-p.y),.06);
 for(int i=0;i<5;i++){float v=float(i)*.86;ch=smin(ch,ell(q-vec3(.5+.05*sin(v*1.9),.92-.14*v,-.1+.02*v),vec3(.135-.012*v,.115,.15-.015*v)),.07);}
 ch=smin(ch,smax(ell(p-vec3(0,.72,-.25),vec3(.47,.42,.2)),.32-p.y,.05),.08);U(h,ch,4);
 // étoile de mer et perles dans les cheveux
 vec3 z=p-vec3(-.34,1.4,.36);z.xz=rot(-.6)*z.xz;z.yz=rot(-.45)*z.yz;float za=atan(z.x,z.y);U(h,smax(length(z.xy)-(.09+.045*cos(za*5.)),abs(z.z)-.035+.12*length(z.xy)*.8,.02)*.6,9);
 U(h,length(p-vec3(-.17,1.485,.33))-.035,12);U(h,length(p-vec3(-.07,1.52,.32))-.028,12);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){g=.35;return vec3(.55,.27,.14);}if(m==2){g=.8;return vec3(.03,.42,.4);}if(m==3){g=1.;return vec3(.008,.007,.012);}if(m==4){g=.55;return vec3(.82,.16,.3);}if(m==5){g=.8;return vec3(.08,.6,.5);}if(m==6){g=.7;return vec3(.55,.28,.7);}if(m==8){g=.3;return vec3(.75,.17,.14);}if(m==9){g=.5;return vec3(.85,.38,.05);}if(m==13){g=.7;return vec3(.86,.62,.42);}g=1.;return vec3(.86,.85,.82);}
