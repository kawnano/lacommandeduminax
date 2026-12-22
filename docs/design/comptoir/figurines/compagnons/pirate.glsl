// La Pirate : tricorne, bandeau sur l'œil, sabre et couettes.
const float TAILLE=1.12;
H map(vec3 p){p/=TAILLE;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 bottines(h,q,.14,.1,5,5,9);
 // marinière à grosses rayures, ceinture et boucle
 float c=smin(rc(p,vec3(0,.36,0),vec3(0,.56,0),.25,.2),rc(p,vec3(0,.56,0),vec3(0,.66,0),.2,.15),.05);U(h,c,2);U(h,pose(c,abs(mod(p.y-.045,.11)-.055)-.027,.008),4);U(h,smax(c-.02,abs(p.y-.33)-.042,.012),9);U(h,box(p-vec3(0,.33,.275),vec3(.06,.05,.03),.015),7);
 U(h,smax(c-.012,p.y-.29,.02),5);
 // bras : une main sur la hanche, l'autre lève le sabre
 U(h,os(p,vec3(-.2,.58,0),vec3(-.4,.46,.02),vec3(-.28,.36,.16),.085,.075,.07),2);U(h,length(p-vec3(-.26,.35,.2))-.078,1);
 U(h,os(p,vec3(.2,.58,0),vec3(.42,.5,.06),vec3(.55,.62,.2),.085,.075,.07),2);U(h,length(p-vec3(.59,.66,.24))-.082,1);
 vec3 s=p-vec3(.59,.66,.24);s.xy=rot(-.28)*s.xy;U(h,cap(s,vec3(0,-.1,0),vec3(0,.07,0),.033),9);U(h,smax(length(s.xz)-.115,abs(s.y-.1)-.018,.012),7);
 vec2 l=vec2(s.x+.16*(s.y-.1)*(s.y-.1),s.y);U(h,max(box(vec3(l.x,l.y-.4,s.z),vec3(.055,.3,.014),.012),(l.x+l.y*.5-.36)*.8),8);
 // tête, couettes
 float t=boule(p);t=smin(t,ell(q-vec3(.535,.97,-.02),vec3(.06,.085,.06)),.03);U(h,t,1);frimousse(h,p,t,3,2,6);U(h,ell(p-vec3(0,.94,.485),vec3(.04,.032,.035)),1);
 float ch=smax(ell(p-vec3(0,1.07,-.05),vec3(.585,.52,.52)),max(p.z-.1-.5*max(p.y-1.12,0.)*3.,.68-p.y),.05);U(h,ch,9);
 U(h,smin(ell(q-vec3(.6,.86,-.04),vec3(.13,.13,.12)),smin(ell(q-vec3(.66,.7,-.02),vec3(.11,.12,.1)),ell(q-vec3(.65,.57,0),vec3(.07,.09,.065)),.05),.05),9);U(h,length(q-vec3(.555,.97,-.04))-.07,4);
 // bandeau sur l'œil
 vec3 e=p-vec3(-.2,.99,.44);U(h,ell(e,vec3(.115,.12,.05)),3);U(h,smax(abs(t)-.014,abs(p.y-1.05-.32*p.x-.05)-.017,.006),3);
 // foulard et tricorne
 U(h,smax(ell(p-vec3(0,1.04,0),vec3(.575,.515,.515)),abs(p.y-1.25-.03*sin(p.x*3.))-.07,.03),4);
 vec3 o=p-vec3(0,1.36,-.01);float a=atan(o.x,o.z),R=.68+.05*cos(a*3.),k=length(o.xz);U(h,smin(ell(o-vec3(0,.07,0),vec3(.44,.26,.42)),smax(k-R,abs(o.y-.33*smoothstep(.36,.68,k)*(.75-.55*cos(a*3.)))-.035,.04)*.55,.05),5);
 U(h,length(vec2(k-R,o.y-.33*smoothstep(.36,.68,k)*(.75-.55*cos(a*3.))))*.5-.017,7);
 // la tête de mort
 vec3 w=p-vec3(0,1.52,.4);w.yz=rot(-.35)*w.yz;U(h,smin(ell(w,vec3(.1,.088,.045)),box(w-vec3(0,-.085,0),vec3(.05,.035,.03),.02),.03),2);U(h,ell(vec3(abs(w.x)-.04,w.y,w.z-.038),vec3(.024,.028,.018)),3);
 h.d*=TAILLE;return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){g=.35;return vec3(.62,.31,.16);}if(m==2){return vec3(.84,.83,.78);}if(m==3){g=1.;return vec3(.008,.007,.012);}if(m==4){return vec3(.62,.03,.04);}if(m==5){return vec3(.03,.035,.075);}if(m==6){g=.3;return vec3(.72,.2,.13);}if(m==7){g=1.75;return vec3(.95,.66,.2);}if(m==8){g=1.8;return vec3(.8,.83,.87);}return vec3(.045,.02,.012);}
