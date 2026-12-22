// Ours, l'ours
// La fourrure : de longues mèches douces, qui tiennent sur le modèle léger du site (un grain fin y devenait des facettes).
float pelage(vec3 p){return .008*sin(p.x*25.+3.*sin(p.y*8.)+2.*sin(p.z*9.))*sin(p.z*21.+2.*sin(p.y*9.+p.x*5.));}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float fu=pelage(p);
 // combinaison d'ours : fermeture éclair, empiècement du ventre bordé, poche, coussinets, petite queue
 float co=ell(p-vec3(0,.66,0),vec3(.5,.45,.43));co=smin(co,ell(q-vec3(.22,.14,.07),vec3(.19,.15,.26)),.1);float cn=co;co=smin(co,os(q,vec3(.4,.88,0),vec3(.6,.64,.14),vec3(.5,.58,.34),.15,.14,.12),.05);co=smax(co,-p.y+.004,.03);
 U(h,(co+fu)*.8,3);U(h,ell(q-vec3(.22,.12,.33),vec3(.075,.06,.02)),5);for(int i=0;i<3;i++)U(h,length(q-vec3(.15+.07*float(i),.215,.3))-.028,5);
 vec2 vt=(p.xy-vec2(0,.6))/vec2(.3,.29);float ve=(length(vt)-1.)*.28,av=.08-p.z;U(h,pose(cn,max(ve,av),.022)*.85,4);U(h,pose(cn,max(abs(ve)-.013,av),.036)*.85,14);
 U(h,pose(cn,max(max(abs(p.x)-.022,abs(p.y-.62)-.27),av),.03)*.85,14);float dz=max(abs(p.x)-.013,max(abs(p.y-.62)-.26,abs(fract(p.y*26.)-.5)/26.-.012));U(h,pose(cn,max(dz,av),.038)*.85,15);U(h,box(p-vec3(0,.73,.492),vec3(.02,.034,.012),.008),15);
 U(h,(length(p-vec3(0,.42,-.42))-.105+fu)*.85,4);
 U(h,(length(q-vec3(.5,.585,.33))-.128+fu)*.8,14);
 U(h,ell(p-vec3(-.45,.56,.43),vec3(.12,.11,.11)),1);
 // pot de miel : étiquette à l'alvéole, cuillère
 vec3 m=p-vec3(.34,.62,.56);float po=ell(m,vec3(.19,.19,.19));po=smax(po,abs(m.y)-.15,.03);U(h,po,7);vec2 et=vec2(m.x*.94-m.z*.05-.02,m.y+.045);float hx=max(abs(et.x)*.866+abs(et.y)*.5,abs(et.y))-.062;U(h,smax(pose(po,hx,.014),-m.z,.01),5);U(h,smax(pose(po,hx+.016,.02),-m.z,.01),8);U(h,length(vec2(length(m.xz)-.135,m.y-.16))-.033,7);U(h,max(length(m.xz)-.13,abs(m.y-.16)-.02),8);U(h,smin(cap(m,vec3(-.03,.15,.15),vec3(-.04,.02,.195),.03),cap(m,vec3(.06,.15,.14),vec3(.07,.08,.18),.026),.04),8);
 U(h,ell(p-vec3(.5,.6,.46),vec3(.09,.12,.12)),1);U(h,ell(p-vec3(.25,.5,.7),vec3(.1,.07,.07)),1);
 //@tete
 // capuche et oreilles
 float ca=ell(p-vec3(0,1.43,-.04),vec3(.6,.56,.53));ca=smin(ca,smax(length(q-vec3(.42,1.93,-.06))-.185,abs(p.z+.06)-.09,.06),.06);ca=smax(ca,-ell(p-vec3(0,1.4,.36),vec3(.45,.43,.42)),.06);U(h,(ca+fu)*.75,3);U(h,ell(q-vec3(.42,1.93,.02),vec3(.115,.115,.035)),4);U(h,smax(abs(ell(p-vec3(0,1.4,.36),vec3(.45,.43,.42)))-.03,abs(ell(p-vec3(0,1.43,-.04),vec3(.6,.56,.53)))-.028,.03)*.85,14);
 // visage, barbe, sourcil unique
 float te=ell(p-vec3(0,1.42,.02),vec3(.48,.46,.44));U(h,te,1);
 float ba=ell(p-vec3(0,1.2,.16),vec3(.45,.36,.36));ba=smin(ba,rc(p,vec3(0,1.1,.26),vec3(0,.86,.38),.24,.1),.12);ba=smax(ba,-ell(p-vec3(0,1.53,.42),vec3(.33,.265,.36)),.05);ba=smax(ba,q.x-.4,.05);ba+=.016*sin(atan(p.x,p.z)*19.+3.*sin(p.y*11.))+.008*sin(p.y*38.+p.x*21.);U(h,ba*.65,2);
 vec3 s=q-vec3(0,1.275,.48);float mo=smin(ell(s-vec3(.085,0,0),vec3(.125,.06,.07)),rc(s,vec3(.16,-.01,-.01),vec3(.3,-.05,-.1),.045,.02),.05);U(h,(mo+.006*sin(p.x*70.))*.8,2);
 U(h,ell(p-vec3(0,1.185,.5),vec3(.07,.03,.04)),9);
 yeux(h,p,.17,1.46,.43,.95,11,12);float sc=smin(rc(q,vec3(0,1.56,.455),vec3(.15,1.605,.44),.028,.046),rc(q,vec3(.15,1.605,.44),vec3(.31,1.575,.36),.046,.014),.02);U(h,(sc+.0035*sin(p.x*95.+p.y*60.))*.75,2);U(h,ell(p-vec3(0,1.37,.495),vec3(.075,.062,.065)),1);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1)return vec3(.58,.31,.17);if(m==2){g=.3;return vec3(.024,.012,.008);}if(m==3){g=.12;return vec3(.23,.095,.035);}if(m==4){g=.12;return vec3(.6,.36,.17);}if(m==5){g=.4;return vec3(.07,.03,.015);}
 if(m==14){g=.15;return vec3(.13,.05,.018);}if(m==15){g=1.;return vec3(.75,.42,.08);}
 if(m==7){g=.7;return vec3(.78,.75,.67);}if(m==8){g=1.;return vec3(.8,.34,.015);}if(m==9)return vec3(.5,.16,.12);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
