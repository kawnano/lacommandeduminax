// Durag, le dealer d'albums : long manteau doublé de bordeaux, pochettes d'albums cousues dedans, chaîne et médaillon vinyle
// Une pochette d'album : un motif simple en relief sur le carton. i = le numéro de la pochette.
float motif(vec2 p,int i,float c){
 if(i==0)return c>0.?abs(length(p)-.04)-.014:max(abs(p.x+p.y)-.018,length(p)-.075);
 if(i==1)return c>0.?max(-p.y-.045,abs(p.x)*1.5+p.y-.05):min(length(p-vec2(.02,.022))-.03,abs(p.y+.04)-.011);
 if(i==2)return c>0.?min(length(p)-.02,abs(length(p)-.052)-.007):max(abs(abs(p.x)-.032)-.014,abs(p.y)-.052);
 return c>0.?abs(abs(p.y)-.032)-.012:max(abs(p.x)+abs(p.y)-.058,.012-abs(p.x));}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // baskets rouges, pantalon à poches et chaînette
 tennis(h,q,vec3(.18,0,.09),8,24,24);
 float pj=cap(q,vec3(.172,.25,0),vec3(.15,.48,0),.13),pa=smin(pj,ell(p-vec3(0,.5,0),vec3(.29,.14,.23)),.07);pa=smax(pa,.215-p.y,.02);U(h,pa+.005*sin(p.y*70.)*smoothstep(.34,.24,p.y),9);U(h,pose(pj,abs(p.y-.243)-.024,.014),25);
 U(h,smax(pose(pj,max(abs(p.y-.37)-.05,abs(q.x-.18)-.038),.018),-p.z,.01),25);
 // tee-shirt blanc : col côtelé, ourlet, vinyle imprimé
 float te0=rc(p,vec3(0,.62,0),vec3(0,.88,0),.285,.235);te0=smax(te0,.45-p.y,.03);U(h,te0,7);U(h,pose(te0,p.y-.485,.01),26);U(h,length(vec2(length(p.xz-vec2(0,.01))-.205,p.y-1.0+.12*max(p.z,0.)))-.026,26);
 float dv=length(p.xy-vec2(0,.625));U(h,smax(pose(te0,dv-.085,.012),-p.z,.01),9);U(h,smax(pose(te0,min(abs(dv-.055)-.004,abs(dv-.07)-.004),.017),-p.z,.01),25);U(h,smax(pose(te0,dv-.034,.019),-p.z,.01),8);U(h,smax(pose(te0,dv-.009,.024),-p.z,.01),7);
 // chaîne à gros maillons, médaillon
 vec3 c=p-vec3(0,.96,.06);c.yz=rot(-.75)*c.yz;float a=atan(c.x,c.z);U(h,(length(vec2(length(c.xz)-.24,c.y))-.018-.008*sin(a*30.))*.8,6);
 vec3 md=p-vec3(0,.765,.325);U(h,smax(length(md.xy)-.052,abs(md.z)-.012,.01),6);U(h,smax(length(md.xy)-.034,abs(md.z)-.018,.006),24+3);U(h,length(vec2(length(md.xy)-.05,md.z-.01))-.009,6);
 // manteau : dos avec martingale et couture, puis deux pans grands ouverts
 float an=atan(p.x,p.z);float do_=abs(length(p.xz*vec2(1.,1.05))-mix(.46,.31,smoothstep(.15,.95,p.y))-.012*sin(an*7.)*smoothstep(.65,.25,p.y))-.026;float db=do_;do_=max(do_,max(p.y-1.02,.17-p.y));do_=smax(do_,p.z-.02,.02);U(h,do_*.8,4);
 float dd=length(p.xz*vec2(1.,1.05))-mix(.46,.31,smoothstep(.15,.95,p.y))-.026;U(h,smax(pose(dd,max(abs(p.y-.62)-.032,abs(p.x)-.2),.026),p.z,.01)*.8,28);U(h,min(length(p-vec3(.165,.62,-.375)),length(p-vec3(-.165,.62,-.375)))-.026,6);U(h,smax(pose(dd,max(abs(p.x)-.006,max(p.y-.56,.18-p.y)),.01),p.z,.01)*.8,28);
 vec3 v=q-vec3(.3,.62,.1);v.xz=rot(.38)*v.xz;v.z-=.035*sin(v.x*9.-.6)+.05*smoothstep(0.,-.45,v.y);float bas=-.4+.04*sin(v.x*11.),la=.4+.1*smoothstep(.3,-.4,v.y);float pa1=smax(smax(abs(v.z)-.022,max(v.x-la,-v.x-.04),.03),max(v.y-.36+.25*smoothstep(.2,.0,v.x)*.2,bas-v.y),.05);U(h,pa1*.75,5);U(h,smax(pa1-.012,-smax(max(v.x-la+.035,-v.x-.0),max(v.y-.33,bas+.035-v.y),.03),.01)*.75,4);
 // col relevé, revers
 U(h,length(vec2(length(p.xz)-.26,(p.y-1.02)*.8))-.05,4);float cl=smax(abs(length(p.xz*vec2(1.,1.))-.3-.25*(p.y-1.))-.022,abs(p.y-1.0)-.085,.025);U(h,smax(cl,p.z-.17,.03)*.85,28);
 // les albums cousus dans la doublure : carton, motif, deux points de couture
 for(int i=0;i<4;i++){vec3 w=v-vec3(.115+.2*float(i%2),.15-.235*float(i/2),.03);w.xy=rot(.06*(float(i%2)*2.-1.))*w.xy;U(h,box(w,vec3(.088,.088,.016),.008),20+i);U(h,smax(max(motif(w.xy,i,p.x),max(abs(w.x),abs(w.y))-.07),abs(w.z)-.024,.004)*.8,29+i%2);U(h,cap(vec3(abs(w.x),w.yz),vec3(.05,.082,.014),vec3(.05,.108,.0),.008),26);}
 // bras : il tient les deux pans ; poignets à bouton
 float br=os(q,vec3(.28,.93,-.02),vec3(.52,.82,-.12),vec3(.67,.95,-.06),.115,.105,.09);U(h,br,4);float ab=dot(q-vec3(.52,.82,-.12),vec3(.717,.621,.287));U(h,pose(br,abs(ab-.17)-.026,.014),28);U(h,ell(q-vec3(.7,.99,-.02),vec3(.1,.09,.1)),1);
 //@tete
 // tête
 float te=ell(p-vec3(0,1.42,0),vec3(.48,.45,.45));te=smin(te,ell(q-vec3(.2,1.26,.18),vec3(.2,.16,.2)),.12);U(h,te,1);U(h,ell(q-vec3(.485,1.38,0),vec3(.065,.1,.07)),1);
 // barbe courte
 float ba=te-.022;ba=smax(ba,-ell(p-vec3(0,1.41,.36),vec3(.33,.235,.4)),.03);ba=smax(ba,max(p.y-1.34,.02-p.z),.03);U(h,ba*.8,2);U(h,rc(q,vec3(.02,1.262,.455),vec3(.12,1.235,.43),.02,.012),2);
 // durag : tissu tendu, bandeau, pans noués
 float du=ell(p-vec3(0,1.435,-.015),vec3(.5,.472,.475));float lg=1.6+.02*cos(p.x*6.)-.36*smoothstep(.2,-.4,p.z);du=smax(du,lg-p.y,.015);du-=.012*smoothstep(.028,.0,abs(p.x));du+=.0045*sin(p.x*36.+p.y*9.)*smoothstep(.12,-.15,p.z);U(h,du*.8,3);
 float bd=abs(ell(p-vec3(0,1.435,-.015),vec3(.508,.48,.483)))-.011;bd=smax(bd,abs(p.y-lg-.035)-.042,.012);U(h,bd*.8,10);
 U(h,ell(p-vec3(.02,1.3,-.5),vec3(.1,.075,.07)),10);vec3 w=p;w.z+=.035*sin(p.y*9.);float pn=min(box(w-vec3(.17,1.02,-.6),vec3(.07,.27,.012),.03),box(vec3(w.x*.95+.3*(w.y-1.3),w.yz)-vec3(.1,1.1,-.58),vec3(.07,.2,.012),.03));pn=min(pn,cap(p,vec3(.46,1.5,-.12),vec3(.5,1.1,-.28),.045));U(h,pn*.7,3);
 // visage et lunettes
 yeux(h,p,.18,1.415,.41,.95,11,12);U(h,anneau(q-vec3(.18,1.415,.475),.122,.0155),6);U(h,cap(q,vec3(0,1.43,.5),vec3(.06,1.425,.49),.013),6);U(h,cap(q,vec3(.3,1.42,.46),vec3(.48,1.43,.06),.012),6);
 U(h,ell(p-vec3(0,1.32,.46),vec3(.06,.05,.055)),1);U(h,sourire(p-vec3(.03,0,0),te,vec2(0,1.285),.095,.014,.05),13);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1)return vec3(.64,.36,.21);if(m==2){g=.3;return vec3(.026,.014,.01);}if(m==3){g=.65;return vec3(.025,.11,.34);}if(m==4){g=.2;return vec3(.028,.035,.06);}if(m==5){g=.5;return vec3(.2,.018,.04);}
 if(m==6){g=1.;return vec3(.75,.38,.045);}if(m==7){g=.2;return vec3(.8,.78,.74);}if(m==8){g=.4;return vec3(.68,.05,.035);}if(m==9){g=.3;return vec3(.02,.022,.03);}if(m==10){g=.65;return vec3(.06,.2,.5);}if(m==13)return vec3(.12,.03,.02);
 if(m==24){g=.4;return vec3(.85,.83,.79);}if(m==25){g=.3;return vec3(.07,.075,.095);}if(m==26){g=.2;return vec3(.62,.6,.57);}if(m==27){g=.7;return vec3(.02,.02,.025);}if(m==28){g=.35;return vec3(.055,.068,.11);}if(m==29){g=.6;return vec3(.03,.03,.045);}if(m==30){g=.6;return vec3(.72,.06,.05);}
 if(m>=20){g=.8;bool d=p.x>0.;vec3 a=m==20?vec3(.75,.42,.04):m==21?vec3(.2,.5,.62):m==22?vec3(.82,.8,.75):vec3(.12,.36,.16);return d?a.bgr*vec3(1.1,.9,1.):a;}
 g=1.;if(m==12)return vec3(.95);return vec3(.008);}
