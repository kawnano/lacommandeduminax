// Objets du comptoir, accessoires et pose « La frime » de la maquette « Navigation et progression ».
// node modeles.cjs [fin] : écrit les listes de rendu dans travail/ (essais rapides sans « fin »).
const fs=require('fs'),path=require('path');const F=path.join(__dirname,'../../comptoir/figurines'),T=path.join(__dirname,'travail');fs.mkdirSync(T,{recursive:true});const nain=fs.readFileSync(F+'/nain.glsl','utf8');
const STAR=`float st(vec2 p,float r,float rf){const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(.587785252,.809016994)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
`;
// accessoires, dans le repère de la tête (centre 0,1.36,0)
const ACC={
 etoiles:`{vec3 s=vec3(abs(t.x),t.yz)-vec3(.2,1.385,.475);s.xz=rot(.22)*s.xz;float a=st(s.xy,.185,.52)-.018;U(k,(max(abs(a)-.024,abs(s.z)-.03)-.008)*.8,20);U(k,max(a,abs(s.z)-.012)*.8,21);U(k,cap(vec3(abs(t.x),t.yz),vec3(0,1.4,.5),vec3(.06,1.4,.495),.018),20);U(k,cap(vec3(abs(t.x),t.yz),vec3(.36,1.4,.43),vec3(.5,1.39,.02),.02),20);}`,
 casque:`{vec3 s=t-vec3(0,1.37,-.03);float a=length(vec2(length(s.xy*vec2(1.,.97))-.615,s.z*.62))-.04;a=max(a,-s.y);U(k,a*.8,22);vec3 c=vec3(abs(s.x),s.yz)-vec3(.585,-.04,.02);U(k,ell(c,vec3(.09,.19,.18)),23);U(k,ell(c-vec3(.075,0,0),vec3(.075,.155,.145)),22);U(k,ell(c-vec3(.145,0,0),vec3(.02,.07,.065)),20);}`,
 chapeau:`{vec3 s=t-vec3(.03,1.79,-.05);s.xy=rot(-.16)*s.xy;s.yz=rot(-.1)*s.yz;vec3 b=s;b.y-=.35*b.x*b.x;float r=.33+.09*s.y;U(k,cyl(b,.56,.022,.02)*.8,24);U(k,cyl(s-vec3(0,.28,0),r,.28,.03)*.85,24);U(k,cyl(s-vec3(0,.075,0),r+.012,.06,.01)*.85,25);}`};
const MAT="if(m==20){g=.95;return vec3(.85,.5,.05);}if(m==21){g=1.;return vec3(.32,.02,.1);}if(m==22){g=.8;return vec3(.02,.3,.3);}if(m==23){g=.3;return vec3(.8,.74,.62);}if(m==24){g=.45;return vec3(.022,.024,.035);}if(m==25){g=.7;return vec3(.62,.05,.035);}";
function perso(acc,frime){let s=nain;
 if(frime){s=s.replace('vec3(.43,.52,.12),vec3(.47,.68,.28),.095,.085,.075),4);U(h,length(p-vec3(.49,.74,.33))-.095,1);','vec3(.52,.66,.1),vec3(.7,.95,.16),.095,.085,.075),4);U(h,length(p-vec3(.74,1.03,.18))-.095,1);')
  .replace('vec3 m=(p-vec3(.5,.84,.4))/.72;m.xz=rot(-.35)*m.xz;m.yz=rot(.32)*m.yz;','vec3 m=(p-vec3(.78,1.2,.22))/.72;m.xy=rot(-.25)*m.xy;m.yz=rot(-1.0)*m.yz;')
  .replace('yeux(k,t,.17,1.37,.395,1.05,11,12);','U(k,ell(t-vec3(.17,1.37,.395),vec3(.055,.074,.04)),11);U(k,length(t-vec3(.191,1.402,.43))-.014,12);{vec2 w=t.xy-vec2(-.18,1.335);U(k,max(max(abs(length(w*vec2(.9,1.))-.06)-.013,-w.y),max(abs(te)-.014,.1-t.z))*.8,11);}')
  .replace('sourire(t,te,vec2(.0,1.235),.115,.015,.045)','sourire(t,te,vec2(.02,1.25),.15,.02,.05)');
  if(s.split('1.2,.22').length<2||!s.includes('vec2 w=')||!s.includes('.15,.02,.05'))throw 1}
 if(acc)s=s.replace('U(h,k.d*HS,k.m);',ACC[acc]+'U(h,k.d*HS,k.m);');
 return STAR+s.replace(/vec3 mat\(int m,vec3 p,out float g\)\{/,x=>x+MAT)}
const seul=a=>STAR+`H map(vec3 p){H h=H(1e3,0),k=H(1e3,0);vec3 t=(p-vec3(0,1.15,0))/1.25+vec3(0,${a==='chapeau'?2.02:a==='casque'?1.42:1.385},${a==='etoiles'?.45:0});${ACC[a]}U(h,k.d*1.25,k.m);return h;}
vec3 mat(int m,vec3 p,out float g){${MAT}g=.5;return vec3(.5);}`;
const O={
 trophee:STAR+`H map(vec3 p){H h=H(1e3,0);p=(p-vec3(0,1.2,0))/1.05;float o=ell(p-vec3(0,.2,0),vec3(.42,.52,.42)),d=smax(o,p.y-.38,.03);d=smax(d,-ell(p-vec3(0,.26,0),vec3(.35,.46,.35)),.02);U(h,d*.8,1);U(h,tor(p-vec3(0,.385,0),.385,.04),1);
 vec3 q=vec3(abs(p.x),p.yz)-vec3(.43,.15,0);U(h,(length(vec2(length(q.xy*vec2(1.,.88))-.175,q.z))-.05)*.8,1);
 U(h,max(st(p.xy-vec2(0,.14),.17,.45)-.012,abs(o-.012)-.03+(p.z<0.?1.:0.))*.6,2);
 float s=smin(rc(p,vec3(0,-.3,0),vec3(0,-.42,0),.09,.06),cyl(p-vec3(0,-.54,0),.23,.035,.03),.12);U(h,s,1);U(h,ell(p-vec3(0,-.4,0),vec3(.115,.06,.115)),1);
 U(h,cyl(p-vec3(0,-.71,0),.31,.13,.035),3);U(h,cyl(p-vec3(0,-.71,0),.316,.05,.01),1);h.d*=1.05;return h;}
 vec3 mat(int m,vec3 p,out float g){g=.95;if(m==1)return vec3(.84,.37,.025);if(m==2)return vec3(.95,.86,.6);g=.7;return vec3(.05,.035,.03);}`,
 manette:`H map(vec3 p){H h=H(1e3,0);p=(p-vec3(0,1.15,0))/1.05;p.yz=rot(-.55)*p.yz;p.xy=rot(.1)*p.xy;vec3 q=vec3(abs(p.x),p.yz);
 float d=box(p-vec3(0,.08,0),vec3(.5,.26,.15),.13);d=smin(d,rc(q,vec3(.42,.06,0),vec3(.58,-.36,.0),.25,.17),.14);d=smax(d,abs(p.z)-.17,.1);U(h,d*.8,1);
 U(h,box(q-vec3(.38,.34,-.03),vec3(.15,.06,.09),.05),2);
 vec3 c=p-vec3(-.36,.12,.17);U(h,min(box(c,vec3(.13,.043,.05),.02),box(c,vec3(.043,.13,.05),.02)),2);
 vec3 b=p-vec3(.37,.12,.17);U(h,ell(b-vec3(0,.095,0),vec3(.055,.055,.05)),3);U(h,ell(b-vec3(.1,0,0),vec3(.055,.055,.05)),4);U(h,ell(b-vec3(0,-.095,0),vec3(.055,.055,.05)),5);U(h,ell(b-vec3(-.1,0,0),vec3(.055,.055,.05)),6);
 vec3 s=q-vec3(.17,-.13,.17);U(h,cap(s,vec3(0),vec3(0,0,.05),.05),2);U(h,ell(s-vec3(0,0,.1),vec3(.1,.1,.04)),2);
 U(h,box(p-vec3(0,.16,.16),vec3(.07,.035,.03),.02),7);h.d*=1.05;return h;}
 vec3 mat(int m,vec3 p,out float g){g=.75;if(m==1)return vec3(.025,.13,.42);if(m==2){g=.5;return vec3(.02,.022,.03);}if(m==3)return vec3(.85,.52,.04);if(m==4)return vec3(.74,.05,.03);if(m==5)return vec3(.05,.42,.2);if(m==6)return vec3(.85,.82,.76);return vec3(.85,.82,.76);}`,
 minax:STAR+`H map(vec3 p){H h=H(1e3,0);p=(p-vec3(0,1.15,0))/1.15;vec3 q=vec3(p.x,p.z,p.y);U(h,cyl(q,.6,.1,.04),1);U(h,length(vec2(length(p.xy)-.55,abs(p.z)-.095))-.055,2);
 vec3 a=vec3(abs(p.x),p.y,abs(p.z)-.1);float d=min(box(a-vec3(.24,0,0),vec3(.062,.25,.045),.02),max(abs(dot(a.xy-vec2(0,-.02),normalize(vec2(-.27,.2)))-.0)-.06,max(max(a.x-.26,abs(a.z)-.045),abs(a.y-.09)-.16))*.8);U(h,d,3);h.d*=1.15;return h;}
 vec3 mat(int m,vec3 p,out float g){g=.95;if(m==1)return vec3(.84,.37,.025);if(m==2)return vec3(.92,.44,.04);return vec3(.4,.11,.01);}`,
 ticket:`H map(vec3 p){H h=H(1e3,0);p=(p-vec3(0,1.15,0))/1.1;p.xy=rot(.1)*p.xy;p.z+=.28*p.y*p.y-.1*p.y;float z=.045*abs(fract(p.x*6.2+.5)-.5)*2.;vec2 e=vec2(abs(p.x)-.42,abs(p.y)-.58+z);U(h,(max(max(e.x,e.y),abs(p.z)-.018)-.012)*.7,1);h.d*=1.1;return h;}
 vec3 mat(int m,vec3 p,out float g){g=.4;p=(p-vec3(0,1.15,0))/1.1;p.xy=rot(.1)*p.xy;vec3 b=vec3(.9,.88,.82);if(p.z<0.&&false)return b;if(p.y>.27&&p.y<.42&&abs(p.x)<.3)return vec3(.74,.055,.03);
 for(int i=0;i<3;i++){float y=.13-.2*float(i);if(abs(p.y-y)<.032&&p.x>-.08&&p.x<.31)return vec3(.2,.23,.26);vec2 c=p.xy-vec2(-.24,y);float k=min(length(c-vec2(-.06,0.)-vec2(.05,-.05)*clamp(dot(c-vec2(-.06,0.),vec2(.05,-.05))/.005,0.,1.)),length(c-vec2(-.01,-.05)-vec2(.09,.12)*clamp(dot(c-vec2(-.01,-.05),vec2(.09,.12))/.0225,0.,1.)));if(k<.026)return vec3(.04,.36,.16);}return b;}`,
 canard:`H map(vec3 p){H h=H(1e3,0);p/=1.25;vec3 q=vec3(abs(p.x),p.yz);float b=ell(p-vec3(0,.3,-.02),vec3(.37,.27,.44));b=smin(b,rc(p,vec3(0,.42,-.36),vec3(0,.56,-.5),.12,.05),.12);b=smax(b,.04-p.y,.05);b=smin(b,length(p-vec3(0,.76,.17))-.265,.1);b=smin(b,ell(p-vec3(0,1.03,.08),vec3(.05,.07,.09)),.06);U(h,b,1);
 U(h,smin(ell(q-vec3(.35,.34,-.05),vec3(.07,.13,.23)),ell(q-vec3(.37,.4,-.24),vec3(.05,.07,.12)),.08),1);
 float k=ell(p-vec3(0,.71,.45),vec3(.15,.045,.13));k=smin(k,ell(p-vec3(0,.675,.42),vec3(.11,.035,.1)),.02);U(h,k,2);
 yeux(h,p,.115,.82,.395,.85,3,4);h.d*=1.25;return h;}
 vec3 mat(int m,vec3 p,out float g){g=.85;if(m==1)return vec3(.9,.58,.03);if(m==2)return vec3(.82,.2,.02);g=1.;if(m==4)return vec3(.95);return vec3(.008);}`,
 cactus:STAR+`float cote(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a;float an=abs(b.y-a.y)>abs(b.x-a.x)?atan(q.x,q.z):atan(q.y,q.z);return (cap(p,a,b,r)-.012*cos(an*11.))*.8;}
 H map(vec3 p){H h=H(1e3,0);p/=1.15;U(h,cyl(p-vec3(0,.2,0),.23+.12*p.y,.19,.03)*.85,2);U(h,cyl(p-vec3(0,.4,0),.31,.055,.03),2);U(h,cyl(p-vec3(0,.43,0),.26,.03,.02),3);
 U(h,cote(p,vec3(0,.5,0),vec3(0,1.18,0),.2),1);U(h,smin(cote(p,vec3(.15,.75,0),vec3(.38,.76,0),.1),cote(p,vec3(.4,.78,0),vec3(.4,1.04,0),.1),.05),1);U(h,smin(cote(p,vec3(-.15,.92,0),vec3(-.34,.93,0),.085),cote(p,vec3(-.36,.95,0),vec3(-.36,1.14,0),.085),.05),1);
 vec3 f=p-vec3(.05,1.4,.05);for(int i=0;i<6;i++){float a=float(i)*1.047;U(h,ell(f-vec3(cos(a)*.08,.0,sin(a)*.08),vec3(.065,.045,.065)),4);}U(h,length(f-vec3(0,.035,0))-.05,5);
 yeux(h,p,.075,.98,.19,.62,6,7);{vec2 s=p.xy-vec2(0,.9);U(h,max(max(abs(length(s)-.05)-.01,s.y+.01),abs(p.z-.2)-.02),6);}h.d*=1.15;return h;}
 vec3 mat(int m,vec3 p,out float g){g=.6;if(m==1){return vec3(.05,.33,.14);}if(m==2){g=.5;return vec3(.62,.2,.09);}if(m==3){g=.1;return vec3(.09,.05,.03);}if(m==4)return vec3(.85,.2,.36);if(m==5)return vec3(.92,.6,.07);g=1.;if(m==7)return vec3(.95);return vec3(.008);}`};
const mode=process.argv[2],out=[[],[],[]];const N=mode==='fin';
const ic=(nom,src,o={})=>({nom,src,w:N?384:200,h:N?384:200,n:N?90:14,angle:.3,zoom:4.4,vue:[1.1,7.5,1.15],sol:false,out:`${T}/${nom}${N?'':'-t'}.png`,...o});
const son=fs.readFileSync(F+'/sonnette.glsl','utf8');
const A=[ic('sonnette',son,{vue:[2.6,7.5,.62],zoom:3.5}),ic('trophee',O.trophee,{zoom:3.75,angle:.25}),ic('manette',O.manette,{angle:.25,zoom:4.6}),ic('minax',O.minax,{angle:.5,zoom:4.7}),ic('ticket',O.ticket,{angle:.45,zoom:4.6}),
 ic('canard',O.canard,{angle:.5,zoom:4.1,vue:[1.3,7.5,.66]}),ic('cactus',O.cactus,{angle:.25,zoom:3.6,vue:[1.1,7.5,.84]}),ic('s-etoiles',seul('etoiles'),{angle:.35,zoom:4.9}),ic('s-casque',seul('casque'),{angle:.6,zoom:3.9}),ic('s-chapeau',seul('chapeau'),{angle:.3,zoom:4,vue:[1.6,7.5,1.15]})];
const P=[];for(const f of [0,1])for(const a of ['','etoiles','casque','chapeau'])P.push({nom:'n'+f+a,src:perso(a,f),w:N?540:150,h:N?720:200,n:N?32:8,angle:.28,zoom:3.95,vue:[.55,7.5,.87],out:`${T}/n${f}-${a||'nu'}${N?'':'-t'}.png`});
fs.writeFileSync(T+'/j-ic.json',JSON.stringify(A));if(N){fs.writeFileSync(T+'/j-p1.json',JSON.stringify(P.filter((_,i)=>i%2==0)));fs.writeFileSync(T+'/j-p2.json',JSON.stringify(P.filter((_,i)=>i%2)))}else fs.writeFileSync(T+'/j-p.json',JSON.stringify(P));
