// le PO, le nain : petit et trapu, grosse tête, joues rondes et fossettes, cheveux bouclés. Il porte le mégaphone, garde son casque sous le bras, et soigne sa tenue : foulard rose noué, fleur à la boutonnière.
// Un sourire en boudin fin, posé dans la peau, aux bouts ronds.
float risette(vec3 p,float peau){vec2 s=(p.xy-vec2(0,1.235))*vec2(.92,1.);s.x=abs(s.x);float d=s.x*.047<-s.y*.105?abs(length(s)-.115):length(s-vec2(.105,-.047));return max(length(vec2(d,peau))-.0145,.1-p.z)*.8;}
H map(vec3 p){const float E=.75;p/=E;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // grosses bottes, jambes très courtes
 float bo=smin(ell(q-vec3(.19,.12,.08),vec3(.17,.13,.26)),cap(q,vec3(.18,.15,0),vec3(.17,.24,0),.115),.07);bo=smax(bo,-p.y+.004,.03);U(h,bo,5);U(h,smax(pose(bo,abs(p.y-.026)-.024,.018),-1.,.01),9);U(h,pose(bo,max(abs(p.y-.17-.12*(q.z-.1))-.02,-1.),.014),20);U(h,box(q-vec3(.3,.175,.1),vec3(.016,.03,.03),.01),7);U(h,tor(q-vec3(.172,.255,0),.112,.045),10);U(h,cap(q,vec3(.165,.27,0),vec3(.15,.34,0),.115),9);
 // tunique en tonneau, broderie d'or au bas, ceinture, boutons
 float tu=smin(rc(p,vec3(0,.36,0),vec3(0,.62,0),.31,.25),ell(p-vec3(0,.43,.03),vec3(.33,.21,.31)),.08);tu=smax(tu,.27-p.y+.012*sin(atan(p.x,p.z)*10.),.04);U(h,tu,4);
 U(h,smax(tu-.011,abs(p.y-.315)-.034,.008),14);float zg=p.y-.315-.02*(abs(fract(atan(p.x,p.z)*2.8648)-.5)*4.-1.);U(h,pose(tu,abs(zg)-.008,.02),7);U(h,pose(tu,max(abs(p.x)-.034,.45-p.y),.007),21);U(h,smax(tu-.02,abs(p.y-.43)-.036,.01),5);U(h,box(p-vec3(0,.43,.35),vec3(.07,.055,.025),.02),7);
 for(int i=0;i<3;i++)U(h,length(p-vec3(0,.52+.055*float(i),.268-.012*float(i)))-.02,7);
 // bourse de cuir à la ceinture
 vec3 b=p-vec3(.25,.35,.2);b.xz=rot(-.7)*b.xz;U(h,smin(box(b,vec3(.06,.06,.03),.03),ell(b-vec3(0,.065,0),vec3(.045,.02,.035)),.02),5);
 // foulard rose noué au cou, et fleur à la boutonnière
 U(h,length(vec2(length(p.xz)-.205,(p.y-.73)*.8))-.058,15);U(h,ell(p-vec3(0,.685,.255),vec3(.06,.05,.045)),15);
 U(h,rc(p,vec3(-.02,.66,.27),vec3(-.075,.55,.285),.042,.018),15);U(h,rc(p,vec3(.02,.66,.27),vec3(.055,.565,.29),.038,.018),15);
 vec3 f=p-vec3(-.155,.555,.262);for(int i=0;i<5;i++){float a=float(i)*1.2566;U(h,ell(f-vec3(cos(a),sin(a),0.)*.028,vec3(.024,.024,.012)),15);}U(h,length(f-vec3(0,0,.01))-.016,16);
 // bras courts, mégaphone
 U(h,os(p,vec3(.24,.62,.02),vec3(.43,.52,.12),vec3(.47,.68,.28),.095,.085,.075),4);U(h,length(vec2(length(cross(p-vec3(.43,.52,.12),vec3(.195,.78,.594)))-.07,dot(p-vec3(.43,.52,.12),vec3(.195,.78,.594))-.17))-.026,14);U(h,length(p-vec3(.49,.74,.33))-.095,1);
 vec3 m=(p-vec3(.5,.84,.4))/.72;m.xz=rot(-.35)*m.xz;m.yz=rot(.32)*m.yz;
 float co=length(m.xy)-mix(.055,.21,smoothstep(-.12,.34,m.z));co=max(abs(co)-.016,abs(m.z-.11)-.23)*.8;U(h,(co-.008)*.72,8);U(h,(length(vec2(length(m.xy)-.215,m.z-.34))-.024)*.72,10);U(h,cap(m,vec3(0,0,-.14),vec3(0,0,-.1),.065)*.72,10);
 // casque de nain sous l'autre bras
 U(h,os(p,vec3(-.24,.62,0),vec3(-.48,.55,-.02),vec3(-.53,.5,.22),.095,.085,.075),4);U(h,length(vec2(length(p.xy-vec2(-.52,.508))-.072,p.z-.17))-.026,14);U(h,ell(p-vec3(-.53,.49,.29),vec3(.085,.09,.09)),1);
 vec3 c=p-vec3(-.42,.52,.22);c.xy=rot(-.5)*c.xy;c.yz=rot(.35)*c.yz;float ca=smax(ell(c,vec3(.235,.25,.235)),-c.y-.06,.02);U(h,ca,6);U(h,length(vec2(length(c.xz)-.232,(c.y+.05)*.8))-.028,7);U(h,smax(max(abs(c.x)-.03,ell(c,vec3(.25,.268,.25))),-c.y-.05,.01),7);
 //@tete
 // grosse tête posée bas sur les épaules : joues rondes et roses, fossettes creusées dans la peau, ombre de barbe très légère
 const float HS=1.08;vec3 t=(p-vec3(0,1.13,0))/HS+vec3(0,1.36,0),tq=vec3(abs(t.x),t.yz);H k=H(1e3,0);
 float te=ell(t-vec3(0,1.36,0),vec3(.47,.43,.43));te=smin(te,ell(t-vec3(0,1.17,.12),vec3(.3,.15,.25)),.12);te=smin(te,ell(tq-vec3(.215,1.235,.275),vec3(.16,.13,.14)),.08);
 te=smax(te,-ell(tq-vec3(.262,1.222,0.4095),vec3(0.022,0.042,0.026)),0.03);U(k,te,2);U(k,ell(tq-vec3(.465,1.32,-.01),vec3(.065,.1,.07)),1);
 yeux(k,t,.17,1.37,.395,1.12,11,12);U(k,rc(tq,vec3(.1,1.485,.405),vec3(.25,1.49,.35),.027,.018),3);U(k,ell(t-vec3(0,1.29,.45),vec3(.065,.055,.06)),1);U(k,risette(t,te),13);
 U(k,boucles(t)*.8,3);U(h,k.d*HS,k.m);h.d*=E;return h;}
vec3 mat(int m,vec3 p,out float g){g=.55;p/=.75;vec3 pe=vec3(.7,.4,.25);
 if(m==1)return pe;if(m==2){vec3 t=(p-vec3(0,1.13,0))/1.08+vec3(0,1.36,0);float b=smoothstep(1.24,1.12,t.y+.05*smoothstep(.2,.4,abs(t.x))*-1.)*smoothstep(-.05,.15,t.z);float r=smoothstep(.17,.0,length(vec2(abs(t.x)-.275,(t.y-1.245)*1.25)))*smoothstep(.15,.3,t.z);return mix(mix(pe,vec3(.36,.19,.12),b*.16),vec3(.8,.24,.2),r*.42);}
 if(m==3){g=.5;return vec3(.045,.02,.011);}if(m==4){g=.25;return vec3(.028,.12,.29);}if(m==5){g=.5;return vec3(.13,.05,.025);}
 if(m==6){g=.85;return vec3(.36,.41,.46);}if(m==7){g=.9;return vec3(.75,.42,.08);}if(m==8){g=.75;return vec3(.75,.06,.045);}if(m==9){g=.2;return vec3(.1,.06,.04);}if(m==10)return vec3(.86,.83,.76);
 if(m==14){g=.6;return vec3(.5,.26,.045);}if(m==20){g=.5;return vec3(.075,.028,.014);}if(m==21){g=.3;return vec3(.02,.085,.21);}
 if(m==15){g=.7;return vec3(.82,.27,.42);}if(m==16){g=.5;return vec3(.9,.62,.08);}
 if(m==13)return vec3(.17,.042,.03);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
