// Gobelin, le roi des gobelins : tunique brodée, gilet de cuir lacé, cape d'hermine à agrafes, bracelets d'or
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // pieds nus, jambes, bandes croisées aux chevilles
 float jj=cap(q,vec3(.17,.14,0),vec3(.15,.42,0),.085),ja=smin(jj,ell(q-vec3(.19,.08,.1),vec3(.12,.085,.2)),.06);for(int i=0;i<3;i++)ja=smin(ja,length(q-vec3(.115+.07*float(i),.065,.29-.02*float(i)))-.047,.025);U(h,smax(ja,-p.y+.004,.02),1);for(int i=0;i<3;i++)U(h,ell(q-vec3(.115+.07*float(i),.083,.33-.02*float(i)),vec3(.022,.016,.015)),9);
 U(h,length(vec2(max(jj-.002,0.),p.y-.22))-.024,7);
 // tunique à pans, galon d'or, gilet de cuir lacé, ceinture et boucle à pierre
 float an=atan(p.x,p.z);float tu=rc(p,vec3(0,.48,0),vec3(0,.84,0),.325,.24)+.01*sin(an*12.)*smoothstep(.55,.35,p.y);float bt=.32+.035*sin(an*8.);tu=smax(tu,bt-p.y,.02);U(h,tu,4);U(h,pose(tu,p.y-bt-.035,.014),7);
 float gi=pose(tu,.53-p.y,.016),ou=.035+.09*smoothstep(.6,.9,p.y)-abs(p.x);U(h,smax(gi,p.z>0.?ou:-1.,.01),14);
 for(int i=0;i<3;i++){float y=.6+.075*float(i),w=.05+.09*smoothstep(.6,.9,y);U(h,min(cap(p,vec3(-w,y,.32-.03*float(i)),vec3(w,y+.05,.31-.03*float(i)),.011),cap(p,vec3(w,y,.32-.03*float(i)),vec3(-w,y+.05,.31-.03*float(i)),.011)),6);}
 U(h,pose(tu,abs(p.y-.5)-.034,.032),15);U(h,pose(tu,abs(abs(p.y-.5)-.03)-.007,.042),7);
 vec3 bo=p-vec3(0,.5,.375);U(h,box(bo,vec3(.075,.06,.022),.02),7);U(h,ell(bo-vec3(0,0,.02),vec3(.034,.028,.018)),8);
 vec3 bs=p-vec3(-.23,.41,.27);bs.xz=rot(.7)*bs.xz;U(h,smin(box(bs,vec3(.055,.055,.032),.03),ell(bs-vec3(0,.05,.01),vec3(.056,.025,.036)),.01),15);U(h,length(bs-vec3(0,.03,.045))-.015,7);
 // cape de velours : grands plis, bord d'hermine moucheté
 float ra=mix(.6,.31,smoothstep(.02,.95,p.y))+.02*sin(an*11.);float ca=abs(length(p.xz)-ra)-.022;ca=max(ca,max(p.y-.97,.03-p.y));ca=smax(ca,p.z-.08-.1*(1.-p.y),.03);U(h,ca*.7,5);
 float bh=length(vec2(length(p.xz)-.62-.02*sin(an*11.),p.y-.065))-.06;bh=smax(bh,p.z-.17,.03);U(h,bh*.8,6);
 float am=(fract(an*2.2282)-.5)/2.2282*.62;U(h,smax(pose(bh,length(vec2(am,(p.y-.07)*.6+.0))-.017,.012),-.045+abs(p.y-.07),.01)*.8,16);
 float hm=length(vec2(length(p.xz)-.27,(p.y-.94)*.9))-.088;U(h,hm,6);float a2=(fract(an*1.5915)-.5)/1.5915*.36;U(h,smax(pose(hm,length(vec2(a2,(p.y-.93)*.55))-.016,.012),.2-length(p.xz),.01)*.8,16);
 U(h,length(vec2(length((p-vec3(0,.875,.35)).xy)-.05,p.z-.36))-.016,7);U(h,length(p-vec3(0,.875,.36))-.045,8);
 // bras, bracelets et sceptre
 float b1=os(p,vec3(-.27,.82,.05),vec3(-.5,.66,.14),vec3(-.58,.8,.34),.08,.075,.065);U(h,b1,1);float s1=dot(p-vec3(-.5,.66,.14),vec3(-.311,.544,.778));U(h,pose(b1,abs(s1-.15)-.04,.016),7);U(h,pose(b1,abs(s1-.15)-.016,.024),8);U(h,ell(p-vec3(-.6,.86,.4),vec3(.1,.09,.09)),1);
 U(h,cap(p,vec3(-.62,.02,.42),vec3(-.6,1.28,.41),.027),7);U(h,min(min(length(vec2(length(p.xz-vec2(-.612,.415))-.022,p.y-.62)),length(vec2(length(p.xz-vec2(-.606,.412))-.022,p.y-1.12)))-.02,length(p-vec3(-.62,.03,.42))-.042),7);vec3 g=p-vec3(-.6,1.4,.41);U(h,(abs(g.x)+abs(g.y)*.75+abs(g.z)-.12)*.55-.008,8);U(h,length(p-vec3(-.6,1.27,.41))-.05,7);for(int i=0;i<4;i++){float a=float(i)*1.5708+.785;U(h,rc(g,vec3(cos(a)*.05,-.12,sin(a)*.05),vec3(cos(a)*.105,-.02,sin(a)*.105),.018,.008),7);}
 float b2=os(p,vec3(.27,.82,.05),vec3(.5,.62,.1),vec3(.34,.52,.28),.08,.075,.065);U(h,b2,1);float s2=dot(p-vec3(.5,.62,.1),vec3(-.614,-.384,.69));U(h,pose(b2,max(abs(s2-.15)-.04,.3-p.x),.016),7);U(h,ell(p-vec3(.31,.51,.31),vec3(.09,.085,.09)),1);
 //@tete
 // tête et grandes oreilles
 float te=ell(p-vec3(0,1.33,0),vec3(.51,.43,.43));te=smin(te,ell(p-vec3(0,1.14,.12),vec3(.3,.17,.27)),.12);
 vec3 o=q-vec3(.4,1.36,-.04);o.xy=rot(.32)*o.xy;float or=ell(o-vec3(.2,0,0),vec3(.27,.15,.07));or=smin(or,rc(o,vec3(.3,.0,0),vec3(.49,.03,-.02),.08,.012),.08);U(h,smin(te,or,.06),1);U(h,ell(o-vec3(.22,-.005,.062),vec3(.2,.085,.04)),2);
 // visage
 U(h,ell(q-vec3(.18,1.35,.385),vec3(.1,.082,.05)),3);U(h,ell(q-vec3(.17,1.345,.425),vec3(.026,.052,.024)),11);U(h,length(p-vec3(.185,1.372,.447))-.011,12);U(h,length(p-vec3(-.155,1.372,.447))-.011,12);
 float so=rc(q,vec3(.06,1.415,.43),vec3(.3,1.5,.345),.047,.026);U(h,so,9);
 float ne=smin(rc(p,vec3(0,1.32,.4),vec3(0,1.21,.53),.05,.072),ell(q-vec3(.055,1.215,.48),vec3(.045,.04,.045)),.04);U(h,ne,1);
 U(h,sourire(p,te,vec2(0,1.2),.17,.014,.075),10);U(h,rc(q,vec3(.12,1.07,.375),vec3(.125,1.145,.4),.03,.007),6);
 // couronne
 vec3 k=p-vec3(0,1.66,-.02);k.yz=rot(.08)*k.yz;float kr=.335+k.y*.22,a=atan(k.x,k.z),t=abs(fract(a*7./6.2831853+.5)-.5)*2.;float co=max(abs(length(k.xz)-kr)-.022,max(-.02-k.y,(k.y-.3+.19*t)*.7));U(h,co*.6-.006,7);U(h,length(vec2(length(k.xz)-.335,k.y-.01))-.034,7);
 float s=6.2831853/7.,b=(floor(a/s+.5))*s;vec3 c=vec3(sin(b)*.405,.315,cos(b)*.405);U(h,length(k-c)-.036,8);U(h,ell(k-vec3(sin(b)*.365,.09,cos(b)*.365),vec3(.035,.04,.035)),b==0.?8:13);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1)return vec3(.15,.36,.085);if(m==2)return vec3(.36,.33,.12);if(m==3){g=1.;return vec3(.85,.6,.05);}if(m==4){g=.2;return vec3(.24,.1,.04);}
 if(m==5){g=.25;return vec3(.55,.025,.035);}if(m==6){g=.3;return vec3(.85,.82,.76);}if(m==7){g=1.;return vec3(.75,.38,.045);}if(m==8){g=1.;return vec3(.7,.02,.04);}
 if(m==14){g=.4;return vec3(.1,.04,.018);}if(m==15){g=.45;return vec3(.055,.022,.012);}if(m==16){g=.3;return vec3(.02,.016,.016);}
 if(m==9)return vec3(.05,.13,.03);if(m==10)return vec3(.03,.05,.015);if(m==13){g=1.;return vec3(.02,.12,.5);}g=1.;if(m==12)return vec3(.95);return vec3(.008);}
