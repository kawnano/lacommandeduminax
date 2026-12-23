// Une citrouille géante évidée en fauteuil : elle sourit sous le coussin.
H map(vec3 p){H h=H(1e3,0);p.y+=.05;vec3 q=vec3(abs(p.x),p.yz);
 float a=atan(p.x,p.z),r=length(p.xz);
 float co=.075*pow(abs(sin(a*5.+1.5708)),.6)*smoothstep(.1,.7,r);
 vec3 c=p-vec3(0,.98,-.05);float b=ell(c,vec3(1.14,1.08,1.08))-co+.05;
 // l'assise creusée, sa chair plus claire
 float cr=smax(ell(p-vec3(0,1.78,.6),vec3(.78,.8,.98)),1.08-p.y,.12);cr=smin(cr,smax(length(p.xy-vec2(0,1.8))-.78,-p.z-.05,.1),.1);
 U(h,smax(smax(b,-cr,.06),.05-p.y,.05)*.7,1);U(h,smax(smax(b+.07,-cr-.03,.05),.05-p.y,.03)*.7,2);
 // le visage : des trous sombres, la lueur au fond
 vec2 e=vec2(q.x-.33,p.y-.79)*.85;float oe=max(max(e.x*.87+e.y*.5-.075,-e.x*.87+e.y*.5-.075),-e.y-.085)-.02;
 float so=max(length(p.xy-vec2(0,.74))-.53,-(length(p.xy-vec2(0,.98))-.56));so=max(so,q.x-.5);
 float de=min(box(vec3(q.x-.15,p.y-.415,0),vec3(.055,.05,1.),.01),box(vec3(p.x,p.y-.225,0),vec3(.06,.055,1.),.01));so=max(so,-de)-.012;
 float vi=min(oe,so);U(h,smax(smax(abs(b)-.022,vi,.015),.1-p.z,.01)*.7,3);U(h,smax(smax(abs(b)-.036,vi+.034,.012),.1-p.z,.01)*.7,4);
 // le coussin violet, passepoil et bouton
 vec3 s=p-vec3(0,1.17,.3);float cs=ell(s,vec3(.66,.2,.52));U(h,cs,5);U(h,length(vec2(length(s.xz/vec2(.66,.52))*.57-.57,s.y))-.03,6);U(h,ell(s-vec3(0,.195,0),vec3(.05,.03,.05)),6);
 // la queue tordue, une feuille, une vrille
 U(h,smin(rc(p,vec3(0,1.9,-.42),vec3(.03,2.12,-.46),.17,.1),rc(p,vec3(.03,2.12,-.46),vec3(.17,2.24,-.42),.1,.085),.06)-.012*sin(atan(p.x-.02,p.z+.44)*7.),7);
 vec3 f=p-vec3(-.36,2.02,-.36);f.xy=rot(-.45)*f.xy;f.yz=rot(.35)*f.yz;f.y+=.35*f.x*f.x;U(h,plaque((length(f.xz/vec2(.32,.2))-1.)*.2-.02*sin(atan(f.x,f.z)*5.),f.y,.028,.02)*.8,8);
 float t=clamp((p.x-.18)/.42,0.,1.)*12.;vec3 v=p-vec3(clamp(p.x,.18,.6),2.+.055*sin(t)-.12*t/12.,-.42+.055*cos(t));U(h,(length(v)-.024)*.55,8);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.7;
 if(m==1){return vec3(.95,.2,.01);}if(m==2){g=.4;return vec3(1.,.5,.1);}if(m==3){g=.4;return vec3(.07,.012,.01);}if(m==4){return vec3(1.,.72,.06);}
 if(m==5){g=.35;return vec3(.2,.05,.45);}if(m==6){return vec3(.45,.8,.08);}if(m==7){g=.4;return vec3(.16,.24,.05);}if(m==8){return vec3(.08,.4,.05);}return vec3(1);}
