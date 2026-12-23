// Cape de héros : drapé souple, doublure dorée, étoile cousue dans le dos, fermoir au cou.
H map(vec3 p){H h=H(1e3,0);float y=p.y,t=clamp((1.03-y)/.85,0.,1.2);float a=atan(p.x,-p.z);
 // le tissu tourne autour du dos : rayon qui s'évase, plis de plus en plus profonds
 float R=.235+.12*smoothstep(0.,.25,t)+.2*t*t;float g=abs(sin(a*4.+.25*sin(t*3.)*sin(a)));R+=(.035-.12*g*g*g)*smoothstep(.06,.75,t);R+=.08*t*t*max(cos(a),0.);
 float r=length(p.xz),A=1.42-.28*smoothstep(.1,.35,t)+.12*smoothstep(.5,1.,t);
 float c=(abs(a)-A)*r;float bas=.2+.03*(1.-2.*g*g);float n=max(c,max(bas-y,y-1.03));
 float d=length(max(vec2(n+.018,abs(r-R)-.004),0.))-.018;U(h,d*.5,1);
 float f=length(max(vec2(n+.034,abs(r-R+.017)-.004),0.))-.014;U(h,f*.5,2);
 // col roulé et fermoir
 U(h,length(vec2(length(p.xz*vec2(1.,.96))-.238,(y-1.005+.12*p.z)*.85))-.046,1);
 vec3 b=p-vec3(0,.965,.285);b.yz=rot(-.25)*b.yz;U(h,smax(length(b.xy)-.075,abs(b.z)-.026,.018),3);U(h,plaque(etoile(b.xy,.042,.5)-.008,b.z-.028,.014,.008),1);
 // étoile du dos
 vec2 u=vec2(a*R,y-.67);U(h,max(smax(abs(r-R-.022)-.016,etoile(u,.15,.5)-.018,.012),p.z)*.6,3);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.3;if(m==1)return vec3(.72,.018,.025);if(m==2){g=.35;return vec3(.85,.45,.05);}if(m==3){g=1.8;return vec3(1.,.64,.18);}return vec3(1);}
