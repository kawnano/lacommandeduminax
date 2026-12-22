// Parrain, le parrain : costume croisé à fines rayures, revers de satin, gilet, pochette, guêtres blanches
float rayure(float x){return abs(abs(fract(x*8.)-.5)-.5)/8.;}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // souliers vernis, guêtres boutonnées, pantalon à revers
 float pi=(length((q.xz-vec2(.22,.1))/vec2(.16,.265))-1.)*.16;U(h,smax(pi,abs(p.y-.022)-.02,.012),21);
 float ch=smax(ell(q-vec3(.22,.1,.1),vec3(.155,.115,.255)),.02-p.y,.02);U(h,ch,9);
 float gu=smin(ch,cap(q,vec3(.215,.12,.02),vec3(.21,.26,0),.135),.05);U(h,smax(pose(gu,max(q.z-.17+.5*max(.13-p.y,0.),.055-p.y),.012),p.y-.24,.01),6);for(int i=0;i<3;i++)U(h,length(q-vec3(.335-.004*float(i),.1+.045*float(i),.06))-.017,9);
 float ja=cap(q,vec3(.215,.24,0),vec3(.2,.36,0),.158);ja=smax(ja,.2-p.y,.02);U(h,ja,4);U(h,pose(ja,abs(p.y-.225)-.026,.016),4);U(h,pose(ja,max(rayure(p.x+.02)-.007,.26-p.y),.007),20);
 // gros costume : rayures en relief, le long du corps
 float co=ell(p-vec3(0,.66,.02),vec3(.6,.47,.5));co=smin(co,ell(p-vec3(0,.93,-.02),vec3(.42,.2,.32)),.15);co=smax(co,.22-p.y,.06);
 float vv=abs(p.x)-(p.y-.47)*.42,dv=.12-p.z;U(h,co,4);
 float rx=atan(p.x,abs(p.z)+.02)*.36;U(h,pose(co,max(rayure(rx)-.0075,-max(vv-.05,dv)),.007),20);
 // plastron blanc, gilet bordeaux à boutons, revers de satin
 U(h,pose(co,max(vv+.03,dv),.008),16);U(h,smax(pose(co,max(vv+.02,dv),.016),abs(p.x)*1.1+p.y-.8+.0,.01),17);
 for(int i=0;i<2;i++){float y=.6+.075*float(i);U(h,ell(p-vec3(0,y,.527-.025*float(i)*float(i)),vec3(.018,.018,.014)),7);}
 float rl=.075*smoothstep(.48,.72,p.y)+.012-.035*smoothstep(.012,.0,abs(p.y-.9+.25*(abs(p.x)-.2)));U(h,smax(pose(co,max(abs(vv-rl*.5)-rl*.5-.004,dv),.032),.5-p.y,.01),5+16);
 // cravate, nœud, col cassé, épingle
 vec3 t=p-vec3(0,.78,.0);float cr=max(abs(t.x)-.032-.04*smoothstep(.2,-.1,t.y),abs(t.y-.05)-.16);U(h,smax(pose(co,cr,.03),-p.z,.01)*.8,8);U(h,ell(p-vec3(0,.965,.37),vec3(.05,.036,.035)),8);U(h,smax(pose(co,max(abs(t.x)-.05,abs(p.y-.84)-.008),.04),-p.z,.01),7);
 vec3 cl=q-vec3(.085,.965,.345);cl.xy=rot(.6)*cl.xy;U(h,box(cl,vec3(.055,.032,.018),.014),16);
 // boutons, pochette, rose à la boutonnière
 U(h,ell(q-vec3(.07,.44,.505),vec3(.027,.027,.017)),7);U(h,ell(q-vec3(.08,.35,.45),vec3(.027,.027,.017)),7);
 U(h,pose(co,max(max(abs(p.x-.29)-.062,abs(p.y-.77)-.012),-p.z),.022),5+16);U(h,smax(pose(co,max(max(abs(p.x-.29)-.045,abs(p.y-.795)-.028+.02*abs(sin(p.x*70.))),-p.z),.018),-p.z,.01),16);
 vec3 fl=p-vec3(.255,.92,.375);for(int i=0;i<5;i++){float a=float(i)*1.2566;U(h,length(fl-vec3(.027*cos(a),.027*sin(a),0))-.025,8);}U(h,length(fl-vec3(0,0,.018))-.02,8);U(h,ell(fl-vec3(.035,-.04,-.005),vec3(.03,.014,.012)),22);
 // bras posés sur le ventre
 float b1=os(p,vec3(.45,.92,-.02),vec3(.68,.62,.16),vec3(.3,.6,.5),.16,.15,.115);U(h,b1,4);U(h,pose(b1,max(rayure(p.y*.8+p.x*.25)-.0075,.33-p.x),.007),20);U(h,length(vec2(length((p-vec3(.235,.597,.535)).yz)-.085,(p.x-.235)*.8))-.03,6);U(h,ell(p-vec3(.13,.6,.57),vec3(.12,.09,.085)),1);
 float b2=os(p,vec3(-.45,.92,-.02),vec3(-.72,.68,.06),vec3(-.7,.45,.26),.16,.14,.105);U(h,b2,4);U(h,pose(b2,rayure(p.z+.3*p.y)-.0075,.007),20);U(h,tor(p-vec3(-.695,.4,.29),.06,.04),6);U(h,ell(p-vec3(-.69,.35,.35),vec3(.09,.1,.09)),1);
 U(h,length(vec2(length((p-vec3(.1,.6,.59)).yz)-.083,p.x-.1))-.017,7);U(h,box(p-vec3(.1,.6,.68),vec3(.024,.024,.012),.008),8);
 //@tete
 // tête
 float te=ell(p-vec3(0,1.39,0),vec3(.5,.43,.45));te=smin(te,ell(p-vec3(0,1.18,.08),vec3(.42,.19,.36)),.14);U(h,te,1);U(h,ell(q-vec3(.5,1.36,-.02),vec3(.07,.105,.075)),1);
 yeux(h,p,.18,1.385,.415,1.,11,12);U(h,max(ell(q-vec3(.18,1.395,.405),vec3(.082,.088,.056)),1.405-p.y+.12*(q.x-.18)),1);
 U(h,rc(q,vec3(.09,1.49,.43),vec3(.28,1.51,.35),.032,.022),9);U(h,ell(p-vec3(0,1.31,.475),vec3(.08,.07,.07)),1);
 // barbe pleine et moustache
 float ba=te-.04;ba=smin(ba,ell(p-vec3(0,1.06,.2),vec3(.3,.17,.27)),.1);ba=smax(ba,-ell(p-vec3(0,1.45,.4),vec3(.36,.24,.42)),.04);ba=smax(ba,max(p.y-1.42,-.02-p.z),.04);ba+=.007*sin(atan(p.x,p.z)*42.+4.*sin(p.y*14.));U(h,ba*.75,9);
 vec3 s=q-vec3(0,1.222,.485);float mo=smin(ell(s-vec3(.08,0,0),vec3(.11,.045,.055)),rc(s,vec3(.14,-.005,-.02),vec3(.25,-.03,-.08),.036,.014),.04);U(h,mo*.85,9);U(h,ell(p-vec3(0,1.165,.5),vec3(.07,.022,.035)),10);
 U(h,cap(p,vec3(.05,1.165,.5),vec3(.28,1.13,.66),.012),7);
 //@corps
 // chapeau tenu à la main
 vec3 c=(p-vec3(-.52,.37,.47))/.46;c.yz=rot(1.3)*c.yz;c.xy=rot(.12)*c.xy;float r=length(c.xz*vec2(.95,1.));float by=c.y-.09*smoothstep(.35,.62,abs(c.x));float br=smax(r-.58,abs(by)-.024,.025);U(h,br*.38,14);
 float to=smax(length(c.xz*vec2(1.,1.08))-.37+.09*c.y,abs(c.y-.17)-.18,.08);to=smax(to,-ell(c-vec3(0,.4,0),vec3(.08,.12,.36)),.06);U(h,to*.44,14);U(h,smax(length(c.xz*vec2(1.,1.08))-.385+.09*c.y,abs(c.y-.075)-.05,.01)*.44,8);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){g=p.y>1.55?.95:.5;return vec3(.66,.36,.21);}if(m==10)return vec3(.45,.15,.11);if(m==14){g=.2;return vec3(.022,.032,.085);}
 if(m==4){g=.25;return vec3(.022,.032,.085);}if(m==20){g=.3;return vec3(.2,.24,.38);}if(m==21){g=.7;return vec3(.01,.014,.035);}if(m==16){g=.35;return vec3(.86,.85,.82);}if(m==17){g=.35;return vec3(.2,.014,.025);}if(m==22)return vec3(.04,.16,.05);
 if(m==6)return vec3(.85,.83,.8);if(m==7){g=1.;return vec3(.75,.38,.045);}if(m==8){g=.5;return vec3(.62,.025,.03);}if(m==9){g=.5;return vec3(.016,.012,.011);}g=1.;if(m==12)return vec3(.95);return vec3(.008);}
