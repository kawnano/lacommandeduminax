// La statue du Minax : un buste de canard couronné, tout en or, très sérieux, sur sa colonne.
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float r=length(p.xz);
 // la colonne : plinthe, cannelures, chapiteau
 U(h,box(p-vec3(0,.07,0),vec3(.6,.07,.6),.03),1);U(h,length(vec2(r-.42,p.y-.19))-.065,1);
 vec3 c=ronde(p,14.);float fu=smax(r-.4+.05*max(0.,p.y-.2),abs(p.y-.45)-.28,.02);fu=smax(fu,-(length(c.xz-vec2(0,.43))-.075),.02);U(h,fu,1);
 U(h,length(vec2(r-.4,p.y-.71))-.055,3);U(h,box(p-vec3(0,.81,0),vec3(.54,.06,.54),.03),1);
 // la plaque au M
 vec3 e=p-vec3(0,.46,.41);U(h,plaque(length(max(abs(e.xy)-vec2(.13,.1),0.))-.05,e.z,.045,.02),3);vec2 mq=vec2(abs(e.x),e.y);U(h,plaque(min(seg(mq,vec2(.085,-.08),vec2(.085,.08),.024),seg(mq,vec2(.085,.08),vec2(0,-.02),.024)),e.z-.045,.03,.012),4);
 // le buste : poitrail bombé, écharpe, médaille
 float S=1.17;p=(p-vec3(0,.86,0))/S+vec3(0,1.,0);H f=h;h.d=1e3;vec3 b=p-vec3(0,1.,0);U(h,smax(rc(b,vec3(0,.02,0),vec3(0,.1,0),.26,.16),-b.y,.02),2);
 float t=smin(ell(b-vec3(0,.36,.02),vec3(.44,.3,.33)),rc(b,vec3(0,.45,0),vec3(0,.72,.02),.24,.18),.12);t=smax(t,.13-b.y,.06);
 t=smin(t,ell(vec3(q.x-.4,b.y-.38,b.z+.04),vec3(.1,.2,.2)),.03);U(h,t,2);
 float ba=abs(b.x*.75+(b.y-.36)*.66)-.07;U(h,pose(t,ba,.028),5);
 vec3 me=b-vec3(-.17,.4,.345);me.xz=rot(-.35)*me.xz;U(h,plaque(length(me.xy)-.085,me.z,.03,.015),3);U(h,plaque(etoile(me.xy,.05,.52)-.01,me.z-.03,.02,.01),4);
 // la tête : bec boudeur, sourcils froncés, regard au loin
 vec3 d=p-vec3(0,1.77,.05);d.yz=rot(-.1)*d.yz;vec3 k=vec3(abs(d.x),d.yz);
 float he=smin(ell(d,vec3(.32,.29,.3)),ell(k-vec3(.16,-.09,.12),vec3(.16,.13,.15)),.06);U(h,he,2);
 float up=ell(d-vec3(0,-.03,.35),vec3(.21,.055,.19));up=smin(up,ell(d-vec3(0,.03,.27),vec3(.1,.07,.13)),.05);U(h,up,6);U(h,ell(d-vec3(0,-.1,.31),vec3(.16,.045,.15)),6);
 U(h,ell(k-vec3(.135,.075,.25),vec3(.062,.075,.045)),7);U(h,ell(k-vec3(.128,.07,.288),vec3(.028,.036,.02)),8);
 U(h,rc(k,vec3(.05,.13,.315),vec3(.22,.205,.235),.034,.026),4);
 // la couronne, de travers, et ses rubis
 vec3 o=d-vec3(.03,.27,-.03);o.xy=rot(.16)*o.xy;float a=atan(o.x,o.z),ro=length(o.xz),R=.2+.12*o.y;
 float cu=smax(abs(ro-R)-.028,max(-o.y-.03,o.y-.12-.085*cos(a*5.)),.015)*.75;U(h,cu,3);U(h,length(vec2(ro-.2,o.y+.01))-.036,3);
 vec3 w=ronde(o,5.);U(h,length(w-vec3(0,.215,.228))-.036,5);U(h,ell(w-vec3(0,.06,.232),vec3(.034,.034,.024)),5);
 h.d*=S;if(f.d<h.d)h=f;return h;}
vec3 mat(int m,vec3 p,out float g){g=.7;
 if(m==1){return vec3(.86,.84,.8);}if(m==2){g=1.68;return vec3(1.,.52,.1);}if(m==3){g=1.85;return vec3(1.,.66,.22);}if(m==4){return vec3(.18,.055,.01);}
 if(m==5){g=.9;return vec3(.8,.02,.05);}if(m==6){g=1.6;return vec3(1.,.33,.04);}if(m==7){return vec3(.97,.93,.82);}if(m==8){g=1.;return vec3(.015,.01,.015);}return vec3(1);}
