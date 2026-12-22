// Le Gorille du jeu Plus ou moins (force). Même personnage que docs/design/comptoir/figurines/gorille.glsl.
#define LEVE 1
#define HUMEUR 1
#define INCLINE .12
H map(vec3 p){p/=.84;H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);float fu=poil(p)*.8;
 // petites jambes fléchies
 vec3 f=vec3(.27,.13,.05);U(h,basket(q,f),8);U(h,semelle(q,f),9);U(h,(os(q,vec3(.19,.6,-.08),vec3(.31,.42,.06),vec3(.26,.22,-.02),.18,.15,.11)+fu)*.75,3);U(h,smin(rc(q,vec3(.19,.6,-.08),vec3(.27,.47,.02),.2,.185),ell(p-vec3(0,.62,-.08),vec3(.34,.17,.28)),.06),4);
 // torse penché
 vec3 t=p;t.z-=INCLINE*(p.y-.65);float to=smin(rc(t,vec3(0,.74,-.06),vec3(0,1.06,-.04),.29,.38),ell(t-vec3(0,1.16,-.06),vec3(.6,.32,.35)),.18);to=smin(to,ell(vec3(abs(t.x),t.yz)-vec3(.19,1.12,.18),vec3(.23,.18,.16)),.07);to=smax(to,.62-p.y,.04);U(h,to*.85,7);
 U(h,(smin(ell(q-vec3(.27,1.4,.1),vec3(.28,.15,.22)),ell(p-vec3(0,1.38,-.02),vec3(.34,.2,.26)),.1)+fu)*.75,3);
#if LEVE
 // bras levés, les poings ferment sur la barre (y=2.36)
 float br=smin(ell(q-vec3(.64,1.24,.0),vec3(.28,.27,.27)),rc(q,vec3(.7,1.26,.0),vec3(1.0,1.54,.06),.225,.185),.08);br=smin(br,rc(q,vec3(1.0,1.54,.06),vec3(.86,2.12,.04),.2,.14),.06);U(h,(br+fu*1.3)*.75,3);
 float po=ell(q-vec3(.84,2.33,.05),vec3(.165,.135,.13));for(int i=0;i<4;i++)po=smin(po,ell(q-vec3(.725+.074*float(i),2.35,.155),vec3(.042,.095,.062)),.018);po=smin(po,ell(q-vec3(.69,2.27,.13),vec3(.075,.05,.06)),.02);U(h,po,5);
 {vec3 w=q-vec3(.865,2.13,.04);w.xy=rot(-.22)*w.xy;U(h,tor(w,.145,.042),9);}
#else
 // très longs bras, poings au sol
 float br=smin(ell(q-vec3(.68,1.2,.1),vec3(.28,.27,.27)),rc(q,vec3(.74,1.1,.12),vec3(.9,.74,.2),.215,.175),.08);br=smin(br,rc(q,vec3(.9,.74,.2),vec3(.78,.28,.42),.2,.145),.06);U(h,(br+fu*1.3)*.75,3);
 float po=smin(ell(q-vec3(.755,.15,.47),vec3(.17,.145,.16)),ell(q-vec3(.6,.15,.5),vec3(.06,.085,.07)),.03);for(int i=0;i<3;i++)po=smin(po,ell(q-vec3(.67+.085*float(i),.1,.585),vec3(.05,.085,.06)),.02);U(h,smax(po,-p.y+.004,.02),5);U(h,tor(q-vec3(.785,.31,.405),.15,.042),9);
#endif
 //@tete
 // tête : capuche de gorille, arcade, petites oreilles
 vec3 c=p-vec3(0,1.66,LEVE==1?.12:.24);vec3 d=vec3(abs(c.x),c.yz);
 float ca=ell(c-vec3(0,.04,-.06),vec3(.45,.43,.42));ca=smin(ca,ell(c-vec3(0,.34,-.12),vec3(.2,.2,.27)),.16);ca=smax(ca,-ell(c-vec3(0,-.06,.34),vec3(.335,.3,.4)),.05);U(h,(ca+fu)*.75,3);
 U(h,smin(rc(d,vec3(0,.205,.35),vec3(.22,.215,.28),.062,.055),rc(d,vec3(.22,.215,.28),vec3(.32,.1,.16),.055,.04),.04),5);U(h,smax(ell(d-vec3(.45,.02,-.06),vec3(.075,.12,.1)),-ell(d-vec3(.5,.02,.0),vec3(.05,.07,.07)),.02),5);
 float te=ell(c-vec3(0,-.04,0),vec3(.37,.36,.36));te=smin(te,box(c-vec3(0,-.19,.07),vec3(.24,.12,.23),.1),.1);U(h,te,1);

#if HUMEUR==1
 // il force : paupières serrées, sourcils bas
 U(h,cap(d,vec3(.075,-.01,.352),vec3(.185,.035,.322),.017),11);U(h,cap(d,vec3(.075,-.01,.352),vec3(.185,-.05,.322),.017),11);U(h,rc(d,vec3(.05,.06,.37),vec3(.225,.13,.31),.036,.022),2);
#elif HUMEUR==2
 // il a tout lâché : sourcils en accent, bouche à l'envers
 yeux(h,c,.135,-.025,.33,.82,11,12);U(h,rc(d,vec3(.06,.135,.355),vec3(.22,.075,.32),.03,.02),2);
#else
 yeux(h,c,.135,-.005,.33,.82,11,12);U(h,rc(d,vec3(.055,.085,.365),vec3(.22,.135,.31),.032,.02),2);
#endif
U(h,ell(c-vec3(0,-.07,.39),vec3(.052,.042,.045)),1);

#if HUMEUR==2
 {vec2 s=c.xy-vec2(0,-.245);float b=max(abs(length(s*vec2(.9,1.))-.085)-.015,.02-s.y);b=smax(b,abs(te)-.012,.012);U(h,max(b,.1-c.z)*.8,2);}
#else
 vec2 s=c.xy-vec2(.01,-.175);float bo=smax(length(s*vec2(1.,1.75))-.125,s.y-.015,.012);bo=smax(bo,abs(te)-.014,.01);bo=max(bo,-c.z);U(h,bo*.7,10);
#endif
 h.d*=.84;return h;}
vec3 mat(int m,vec3 p,out float g){g=.55;p/=.84;
 if(m==1)return vec3(.56,.28,.14);if(m==2){g=.2;return vec3(.016,.01,.008);}if(m==3){g=.2;return mix(vec3(.04,.042,.052),vec3(.3,.31,.34),smoothstep(-.05,-.22,p.z)*smoothstep(1.,1.25,p.y)*smoothstep(1.6,1.45,p.y));}if(m==4){g=.25;return vec3(.02,.035,.085);}if(m==5){g=.45;return vec3(.1,.1,.115);}
 if(m==7){float x=abs(p.x),c=length((p.xy-vec2(0,1.47))*vec2(1.,.85));if(p.z>0.&&c<.25){g=.45;return vec3(.1,.1,.115);}g=.25;return p.z>0.&&c<.285?vec3(.85,.83,.8):vec3(.62,.035,.035);}
 if(m==8){g=.4;return vec3(.68,.05,.035);}if(m==9){g=.4;return vec3(.85,.83,.8);}if(m==10){g=.8;float l=abs(fract(p.x*22.)-.5);return l<.06?vec3(.45,.42,.4):vec3(.88,.87,.84);}g=1.;if(m==12)return vec3(.95);return vec3(.008);}
