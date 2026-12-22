// Chat et ses chats
float tetechat(vec3 p,float s){p/=s;vec3 q=vec3(abs(p.x),p.yz);float d=ell(p,vec3(.2,.165,.165));float e=rc(q,vec3(.115,.09,0),vec3(.155,.215,-.01),.07,.016);return smin(d,e,.04)*s;}
void faceChat(inout H h,vec3 p,float s,int dort){vec3 q=vec3(abs(p.x),p.yz)/s;
 if(dort==1){vec3 e=q-vec3(.08,.015,.15);float a=length(vec2(length(e.xy)-.028,e.z))-.008;U(h,max(a,e.y)*s,11);}else U(h,ell(q-vec3(.08,.02,.145),vec3(.022,.03,.016))*s,11);
 U(h,ell(q-vec3(.034,-.045,.15),vec3(.046,.034,.03))*s,9);U(h,ell(q-vec3(0,-.02,.18),vec3(.018,.013,.012))*s,10);}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // baskets montantes, jean à revers et poches surpiquées
 tennis(h,q,vec3(.19,0,.09),9,8,8);
 float pj=cap(q,vec3(.18,.26,0),vec3(.16,.46,0),.138),pa=smin(pj,ell(p-vec3(0,.48,0),vec3(.31,.16,.25)),.08);pa=smax(pa,.23-p.y,.02);U(h,pa,4);U(h,pose(pj,abs(p.y-.262)-.03,.016),14);U(h,smax(pose(pa,abs(p.z)-.006,.008),.2-q.x,.01),15);
 // sweat à capuche : bord-côte, poche kangourou, cordons, capuche tombée dans le dos
 float sw=rc(p,vec3(0,.6,0),vec3(0,.86,0),.335,.27);sw=smax(sw,.45-p.y,.04);float an=atan(p.x,p.z);U(h,sw,7);U(h,length(vec2(length(p.xz)-.3,(p.y-.475)*.8))-.04+.004*abs(sin(an*26.)),16);
 float ca=length(vec2(length((p-vec3(0,1.0,-.03)).xz)-.25,(p.y-.98)*.8))-.075;ca=smin(ca,ell(p-vec3(0,.93,-.27),vec3(.24,.17,.11)),.08);U(h,ca,7);U(h,smax(abs(ell(p-vec3(0,1.04,-.26),vec3(.2,.1,.12)))-.014,p.y-1.05,.01),16);
 U(h,min(cap(q,vec3(.1,.97,.27),vec3(.13,.79,.33),.0125),cap(q,vec3(.13,.79,.33),vec3(.131,.755,.33),.019)),17);
 //@tete
 // tête
 float te=ell(p-vec3(0,1.4,0),vec3(.5,.455,.45));te=smin(te,ell(q-vec3(.22,1.25,.18),vec3(.2,.16,.2)),.12);U(h,te,1);
 U(h,ell(q-vec3(.5,1.37,-.02),vec3(.07,.105,.075)),1);
 // cheveux courts
 float ch=ell(p-vec3(0,1.43,-.025),vec3(.523,.475,.48));float li=1.6-.28*smoothstep(.1,-.35,p.z)-.06*smoothstep(.25,.45,q.x);ch=smax(ch,li-p.y,.025);
 vec3 f=p*40.;ch+=.006*sin(f.x)*sin(f.y)*sin(f.z);U(h,ch*.8,2);
 // visage
 U(h,ell(q-vec3(.175,1.375,.415),vec3(.053,.071,.038)),11);U(h,length(p-vec3(.195,1.406,.448))-.013,13);U(h,length(p-vec3(-.155,1.406,.453))-.013,13);U(h,ell(p-vec3(0,1.28,.465),vec3(.065,.045,.05)),1);
 U(h,rc(q,vec3(.115,1.508,.42),vec3(.25,1.492,.368),.02,.015),2);
 vec2 s=p.xy-vec2(0,1.25);float so=max(abs(length(s*vec2(.92,1.))-.105)-.017,s.y+.028);so=smax(so,abs(te)-.012,.012);so=max(so,.1-p.z);U(h,so*.8,12);
 //@corps
 // le chat roux dans les bras
 vec3 c=p-vec3(0,.61,.4);float co=ell(c-vec3(0,-.03,0),vec3(.2,.235,.16));U(h,co,5);U(h,ell(c-vec3(0,-.05,.06),vec3(.12,.16,.12)),9);
 vec3 t=p-vec3(.0,.865,.49);t.xy=rot(.1)*t.xy;U(h,tetechat(t,1.),5);faceChat(h,t,1.,0);U(h,length(vec2(length(p.xz-vec2(0,.45))-.125,p.y-.745))-.024,20);U(h,length(p-vec3(0,.725,.585))-.032,21);
 U(h,cap(vec3(abs(c.x),c.yz),vec3(.1,.02,.13),vec3(.085,-.07,.2),.045),9);U(h,cap(vec3(abs(c.x),c.yz),vec3(.1,-.2,.1),vec3(.13,-.28,.14),.05),5);
 U(h,smin(cap(c,vec3(-.14,-.2,.02),vec3(-.34,-.27,.1),.035),cap(c,vec3(-.34,-.27,.1),vec3(-.4,-.14,.14),.035),.05),5);
 // bras
 U(h,smin(cap(q,vec3(.29,.87,.0),vec3(.4,.64,.16),.105),cap(q,vec3(.4,.64,.16),vec3(.19,.56,.46),.095),.06),7);float ap=dot(q-vec3(.4,.64,.16),vec3(-.561,-.214,.801));U(h,max(length(q-vec3(.4,.64,.16)-ap*vec3(-.561,-.214,.801))-.106,abs(ap-.3)-.035)-.004,16);U(h,ell(q-vec3(.115,.545,.53),vec3(.1,.085,.075)),1);
 //@tete
 // le chat blanc qui dort sur sa tête
 vec3 k=p-vec3(.04,1.955,-.03);float kc=ell(k,vec3(.3,.145,.215));vec3 kt=p-vec3(-.23,1.99,.09);kt.xz=rot(.25)*kt.xz;kt.xy=rot(-.12)*kt.xy;U(h,smin(kc,tetechat(kt,.92),.03),9);
 vec3 fq=vec3(abs(kt.x),kt.yz)/.92;vec3 e=fq-vec3(.08,.01,.15);U(h,max(length(vec2(length(e.xy)-.028,e.z))-.009,e.y)*.92,11);U(h,ell(fq-vec3(0,-.025,.168),vec3(.018,.013,.012))*.92,10);
 U(h,smin(cap(k,vec3(.27,-.02,.02),vec3(.36,-.1,.2),.036),cap(k,vec3(.36,-.1,.2),vec3(.22,-.11,.32),.034),.05),9);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.55;
 if(m==1)return vec3(.155,.062,.032);if(m==2){g=.15;return vec3(.011,.009,.009);}
 if(m==4){g=.2;return vec3(.02,.035,.075);}
 if(m==5){g=.4;vec3 a=vec3(.78,.27,.055);float s=smoothstep(.2,.5,sin(p.y*58.+abs(p.x)*9.))*smoothstep(.06,.12,abs(p.x));return mix(a,vec3(.46,.12,.02),s*.8);}
 if(m==14){g=.2;return vec3(.05,.08,.15);}if(m==15){g=.3;return vec3(.6,.3,.06);}if(m==16){g=.2;return vec3(.58,.26,.02);}if(m==17){g=.3;return vec3(.85,.83,.78);}if(m==18+2){g=.6;return vec3(.62,.04,.04);}if(m==21){g=1.;return vec3(.75,.45,.08);}
 if(m==7){g=.2;return vec3(.74,.36,.035);}if(m==8)return vec3(.7,.07,.05);
 if(m==9){g=.4;return vec3(.84,.82,.78);}if(m==10)return vec3(.75,.25,.22);if(m==12)return vec3(.035,.008,.008);
 g=1.;if(m==13)return vec3(.95);return vec3(.006);}
