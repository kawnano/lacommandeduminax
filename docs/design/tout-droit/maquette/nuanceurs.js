/* Tout droit · les nuanceurs (WebGL 2) : la roche peinte une fois au départ, la lumière de la lanterne, les fissures, les gemmes. */
(function (g) {
  const BRUIT = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+3.7));}
float bruit(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float a=h1(mod(i,per)),b=h1(mod(i+vec2(1,0),per)),c=h1(mod(i+vec2(0,1),per)),d=h1(mod(i+vec2(1,1),per));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*bruit(p,per);p=p*2.+vec2(per*3.,per);per*=2.;a*=.5;}return s;}
/* x : distance au bord des cellules, y : au centre, z : le numéro de la cellule */
vec4 cellules(vec2 p,float per,float jeu){vec2 i=floor(p),f=fract(p);vec2 mr,mg;float md=8.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=.5+(h2(mod(i+g,per))-.5)*jeu;vec2 r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;id=h1(mod(i+g,per)+9.1);}}
 float e=8.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y);vec2 o=.5+(h2(mod(i+g,per))-.5)*jeu;vec2 r=g+o-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}
 return vec4(e,sqrt(md),id,atan(mr.y,mr.x));}`;

  /* Chaque roche : sa couleur, son relief, son brillant, sa lueur. */
  const PEINDRE_FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform int M;uniform int mode;${BRUIT}
vec3 coul;float rug,lueur;
float relief(vec2 u){
 lueur=0.;rug=.9;float h=.5;
 if(M==0){ /* terre : mottes, cailloux pris dedans, racines */
  float a=fbm(u*5.,5.),b=fbm(u*14.+3.,14.);h=.3+.45*a+.25*b;coul=mix(vec3(.2,.1,.055),vec3(.47,.27,.145),smoothstep(.25,.75,a*.65+b*.35));
  vec4 c=cellules(u*4.+a*.7,4.,.95);float s=step(.7,c.z)*smoothstep(.2+.2*fract(c.z*31.),.12+.18*fract(c.z*31.),c.y);h=mix(h,.72+.3*(1.-c.y*2.5)+.1*b,s);coul=mix(coul,mix(vec3(.3,.24,.2),vec3(.5,.42,.34),fract(c.z*17.))*(.6+.7*b),s);
  float r=abs(bruit(u*vec2(3.,2.)+fbm(u*4.,4.)*1.2,3.)-.5);float l=smoothstep(.022,.008,r);h+=l*.16*(1.-s);coul=mix(coul,vec3(.62,.44,.27),l*.75*(1.-s));
 }else if(M==1){ /* grès : couches de sable, chaudes */
  float w=fbm(u*2.,2.)*.35;float y=u.y*4.+w*1.6;float b=bruit(vec2(floor(y)*1.7,2.),4.);float f=fract(y);float k=smoothstep(0.,.09,f);
  float gr=bruit(u*60.,60.),fi=fbm(vec2(u.x*7.+w*3.,u.y*11.+w*12.),7.),gros=fbm(u*5.+3.,5.);h=.4+.22*k+.16*b*k+.1*gr+.16*fi+.25*gros;coul=mix(vec3(.6,.25,.1),vec3(.88,.5,.22),b*.7+gros*.5);coul=mix(coul,vec3(.95,.7,.42),.3*smoothstep(.5,.75,fi));float trou=smoothstep(.2,.1,bruit(u*20.+9.,20.));h-=.16*trou;coul*=(.62+.2*k+.16*gr+.2*gros)*(1.-.22*trou);
 }else if(M==2){ /* granit : grands éclats bleu gris, mouchetés */
  float a=fbm(u*6.,6.);vec4 c=cellules(u*3.+a*.5,3.,1.);vec4 d=cellules(u*7.+a*.8,7.,1.);float t=dot(vec2(cos(c.z*40.),sin(c.z*40.)),vec2(cos(c.w),sin(c.w)))*c.y;float t2=dot(vec2(cos(d.z*40.),sin(d.z*40.)),vec2(cos(d.w),sin(d.w)))*d.y;
  h=.35+.25*c.z+.6*t+.2*t2+.16*fbm(u*20.,20.);coul=mix(vec3(.17,.215,.3),vec3(.4,.47,.59),.2+.5*c.z+t*.5+.2*d.z);coul*=.72+.5*fbm(u*12.+4.,12.);float sp=h1(floor(u*72.));coul+=.1*step(.94,sp);coul*=1.-.3*step(sp,.08);rug=.62;
 }else if(M==3){ /* glace : claire, lisse, avec ses fractures dedans */
  float a=fbm(u*3.,3.);vec4 c=cellules(u*2.+a*.4,2.,.95);vec4 d=cellules(u*5.+a,5.,.9);float l=smoothstep(.035,0.,c.x),l2=smoothstep(.03,0.,d.x)*.4;
  h=.6+.12*a-.22*l;coul=mix(vec3(.16,.5,.74),vec3(.5,.86,.98),a*1.1);coul=mix(coul,vec3(.92,1.,1.),max(l*.85,l2)*.8);coul=mix(coul,vec3(1.),smoothstep(.62,.8,fbm(u*7.+5.,7.))*.35);rug=.16+.4*l;lueur=.05+.07*a;
 }else if(M==4){ /* géode : facettes violettes */
  vec4 c=cellules(u*4.,4.,1.);float t=dot(vec2(cos(c.z*50.),sin(c.z*50.)),vec2(cos(c.w),sin(c.w)))*c.y;float e=smoothstep(0.,.05,c.x);
  h=.35+.3*c.z+.75*t+.1*e;coul=mix(vec3(.2,.07,.42),vec3(.56,.27,.86),.15+.8*c.z+t*.7);coul*=.6+.45*e;rug=.24+.2*c.z;lueur=.05*step(.75,c.z);
 }else if(M==5){ /* lave : basalte noir, veines en feu */
  float a=fbm(u*5.,5.);vec4 c=cellules(u*3.+a*.5,3.,.95);float v=smoothstep(.075,.0,c.x)*smoothstep(.3,.62,fbm(u*2.+7.,2.)+.12);
  h=.35+.45*smoothstep(0.,.2,c.x)+.3*a;coul=mix(vec3(.055,.045,.055),vec3(.2,.15,.16),a*.8+c.z*.3);coul=mix(coul,vec3(1.,.3,.04),v);lueur=v;rug=.7;
 }else if(M==6){ /* bois */
  float x=u.x*3.,p=floor(x);float w=fbm(vec2(u.x*20.+p*7.,u.y*2.),20.);float r=sin((u.x*30.+w*9.+p*3.))*.5+.5;h=.55+.18*r-.5*smoothstep(.06,0.,min(fract(x),1.-fract(x)));coul=mix(vec3(.36,.19,.085),vec3(.62,.38,.19),w*.7+r*.25)*(.86+.2*h1(vec2(p,4.)));rug=.7;
 }else if(M==7){ /* métal */
  float a=fbm(vec2(u.x*3.,u.y*40.),3.);float b=fbm(u*6.,6.);h=.5+.07*a+.12*b;coul=vec3(.86+.14*a);rug=.24+.22*b;
 }else if(M==8){ /* caisse de dynamite */
  vec2 b=min(u,1.-u);float bord=min(b.x,b.y);float cadre=smoothstep(.15,.14,bord);float y=u.y*4.;float w=fbm(vec2(u.x*3.,u.y*30.),3.);
  h=.4+.25*cadre-.25*(1.-cadre)*smoothstep(.06,0.,min(fract(y),1.-fract(y)))+.1*w;coul=mix(vec3(.42,.02,.012),vec3(.66,.045,.02),w);coul=mix(coul,vec3(.5,.28,.09)*(.6+.6*w),cadre);
  vec2 c=u-.5;float r=length(c-vec2(-.02,-.04));float bombe=smoothstep(.17,.16,r);float m=smoothstep(.03,.022,abs(length(c-vec2(.13,.08))-.09))*step(c.y,.2)*step(.03,c.x+c.y);float f=smoothstep(.055,.04,length(c-vec2(.2,.17)));
  coul=mix(coul,vec3(.92,.62,.2),smoothstep(.27,.26,length(c)));coul=mix(coul,vec3(.05),max(bombe,m));coul=mix(coul,vec3(1.,.4,.05),f);lueur=f*.8;rug=.6;
 }else if(M==9){ /* tissu */
  vec2 t=u*26.;float a=sin(t.x*6.28)*.5+.5,b=sin(t.y*6.28)*.5+.5;h=.5+.05*a*b+.1*fbm(u*6.,6.);coul=vec3(.86+.2*a*b);rug=.95;
 }else{float a=fbm(u*6.,6.);h=.5+.1*a;coul=vec3(.94+.08*a);rug=.55;}
 return h;}
void main(){
 float h=relief(q);if(mode==0){o=vec4(pow(clamp(coul,0.,1.),vec3(1./2.2)),rug);return;}
 float l=lueur;float e=1./256.;float k=M==1?2.1:M==0?3.2:M==3?1.6:M==4?5.:M==7||M==10?.8:4.;float dx=relief(fract(q+vec2(e,0)))-h,dy=relief(fract(q+vec2(0,e)))-h;
 vec3 n=normalize(vec3(-dx*k*2.2,-dy*k*2.2,.1));o=vec4(n.xy*.5+.5,h,l);}`;

  /* Les fissures : la valeur d'un point est le moment (0 à 1) où il se fend. */
  const FENDRE_FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;${BRUIT}
void main(){vec2 u=q;vec2 w=u+(vec2(fbm(u*6.,6.),fbm(u*6.+4.,6.))-.5)*.16;float r=length(u-.5)*1.25;
 vec4 a=cellules(w*3.+.3,64.,.95),b=cellules(w*7.+5.,64.,.95);float ang=atan(w.y-.5,w.x-.5);
 float ray=abs(sin(ang*3.5+fbm(u*3.,3.)*3.))*length(w-.5)*.55;
 float t1=r*.62+min(ray,a.x*.9)*10.;float t2=.42+r*.4+a.x*11.;float t3=.68+r*.22+b.x*9.;
 o=vec4(clamp(min(t1+.02,min(t2,t3)),0.,1.),0.,0.,1.);}`;

  const PLEIN_VS = `#version 300 es
out vec2 q;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);q=p*.5+.5;gl_Position=vec4(p,0,1);}`;

  const POSE = `
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 uv;layout(location=3) in vec3 tg;
layout(location=4) in vec4 r0;layout(location=5) in vec4 r1;layout(location=6) in vec4 r2;layout(location=7) in vec4 a;layout(location=8) in vec4 c;`;
  const SCENE_VS = `#version 300 es
precision highp float;${POSE}
uniform mat4 VP;uniform mat4 VPL;out vec3 w;out vec3 N;out vec3 T;out vec2 u;flat out vec4 A;flat out vec4 C;out vec4 L;
void main(){vec4 q=vec4(p,1);w=vec3(dot(r0,q),dot(r1,q),dot(r2,q));mat3 m=transpose(mat3(r0.xyz,r1.xyz,r2.xyz));
 vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));N=normalize(m*(n/s));T=normalize(m*tg);u=uv;A=a;C=c;L=VPL*vec4(w+N*.03,1);gl_Position=VP*vec4(w,1);}`;
  const OMBRE_VS = `#version 300 es
precision highp float;${POSE}
uniform mat4 VPL;void main(){vec4 q=vec4(p,1);gl_Position=VPL*vec4(dot(r0,q),dot(r1,q),dot(r2,q),1);}`;
  const OMBRE_FS = `#version 300 es
precision mediump float;void main(){}`;

  const SCENE_FS = `#version 300 es
precision highp float;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DShadow;
in vec3 w;in vec3 N;in vec3 T;in vec2 u;flat in vec4 A;flat in vec4 C;in vec4 L;out vec4 o;
uniform sampler2DArray tA,tB;uniform sampler2D tF;uniform sampler3D tV;uniform sampler2DShadow tO;
uniform vec3 cleD,oeil,cleP,cleC,frD,frC,flP,flC,amb,sol,brume,volO,volD;uniform float temps,fond;
vec3 reflet(vec3 d){float h=d.y*.5+.5;vec3 c=mix(sol,amb*2.2,h);float b=smoothstep(.55,.75,sin(d.x*4.+d.y*2.6+1.))*.5+smoothstep(.8,.95,sin(d.y*9.-d.x*2.))*.25;return c+cleC*.05*b;}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r;a*=a;float nh=max(dot(n,h),0.);float d=nh*nh*(a-1.)+1.;float vh=max(dot(v,h),.05);return a/(d*d*4.*vh*vh*(r+.5)*1.2);}
void main(){
 vec3 n=normalize(N),v=normalize(oeil-w);float couche=A.x;vec3 base=C.rgb;float rug=.5,lueur=0.,metal=0.;float fendu=0.;vec3 em=vec3(0.);
 vec3 feu=vec3(2.6,.62,.08)*C.rgb+vec3(.3,.45,2.6)*max(0.,C.b-C.r)+vec3(0.,1.5,.1)*max(0.,C.g-C.r); /* la lave prend la teinte de sa roche */
 if(couche>=0.){
  vec2 q=u;float k=floor(A.y*7.99);if(couche!=1.&&couche!=6.&&couche!=8.&&couche!=9.&&couche!=10.){if(mod(k,2.)>.5)q=q.yx;if(k>3.5)q.x=1.-q.x;if(mod(k,4.)>1.5)q.y=1.-q.y;}else if(couche==1.&&k>3.5)q.x=1.-q.x;
  vec4 a=texture(tA,vec3(q,couche)),b=texture(tB,vec3(q,couche));base*=pow(a.rgb,vec3(2.2));rug=a.a;lueur=b.a;
  vec3 t=normalize(T-n*dot(n,T)+1e-4),bt=cross(n,t);vec2 d=b.xy*2.-1.;if(couche!=1.&&couche!=6.&&couche!=8.&&couche!=9.&&couche!=10.){if(mod(k,4.)>1.5)d.y=-d.y;if(k>3.5)d.x=-d.x;if(mod(k,2.)>.5)d=d.yx;}
  float cav=mix(.62,1.06,b.z);
  if(A.z>.001){float s=A.z*.98;float f=texture(tF,u).r;float fx=texture(tF,u+vec2(.006,0)).r,fy=texture(tF,u+vec2(0,.006)).r;fendu=smoothstep(s,s-.13,f);float f1=smoothstep(s,s-.13,fx),f2=smoothstep(s,s-.13,fy);d+=vec2(f1-fendu,f2-fendu)*1.7;}
  n=normalize(n+(t*d.x+bt*d.y)*.95);metal=couche==7.?1.:0.;base*=cav;
  if(couche==5.){em+=feu*lueur*(.65+.35*sin(temps*1.7+w.x*2.+w.y*1.3+w.z));}
  else if(couche==8.)em+=vec3(2.,.7,.1)*lueur*(.6+.4*sin(temps*9.));
  else em+=base*lueur*1.4;
 }
 vec3 pv=(w+N*.55-volO+.5)/volD;vec4 vol=texture(tV,pv);float ao=1.-vol.a*.86;ao*=ao;
 float ndv=max(dot(n,v),.001);
 vec3 l=cleP-w;float dl=length(l);l/=dl;vec3 pl=L.xyz/L.w*.5+.5;float om=0.;
 if(L.w>0.&&pl.x>0.&&pl.x<1.&&pl.y>0.&&pl.y<1.){for(int i=0;i<4;i++){vec2 z=vec2(i&1,i>>1)-.5;om+=texture(tO,vec3(pl.xy+z*.0024,pl.z-.0014));}om*=.25;}else om=1.;
 float nl=max(dot(n,l),0.);vec3 lc=cleC*om*(.1+.9*smoothstep(.62,.985,dot(-l,cleD)))/(1.+dl*dl*.03);
 vec3 f=oeil+vec3(0.,.25,0.)-w;float df=length(f);f/=df;float cone=smoothstep(.86,.985,dot(-f,frD));vec3 lf=frC*(cone*1.25+.13)/(1.+df*df*.035);float nf=max(dot(n,f),0.);
 vec3 x=flP-w;float dx=length(x);x/=dx;vec3 lx=flC/(.35+dx*dx);float nx=max(dot(n,x)*.75+.25,0.);
 vec3 emVol=vol.rgb*vol.rgb*3.2;
 if(couche==-2.){ /* gemme : sa couleur vient de dedans */
  vec3 r=reflect(-v,n);float fr=pow(1.-ndv,3.);vec3 ref=refract(-v,n,.72);float dedans=.5+.5*sin(dot(ref,vec3(7.,9.,5.))+A.y*20.);
  float eclat=pow(max(0.,sin(temps*1.3+A.y*40.+dot(n,vec3(3.,5.,2.)))),30.);
  vec3 fonce=pow(base,vec3(1.7));float lum=nl*om*min(1.,dot(lc,vec3(.33)));vec3 cg=mix(fonce*.16,base*.72,dedans*dedans)*(.55+.3*lum)+fonce*(.35*lum+.22*nf*min(1.,lf.g));
  cg+=min(vec3(1.1),(ggx(n,v,l,.2)*nl*lc+ggx(n,v,f,.16)*nf*lf)*.3)*mix(vec3(1.),base,.45);cg+=min(reflet(r),vec3(1.2))*(.08+.55*fr)*mix(vec3(1.),base,.45);cg+=mix(base,vec3(1.),.6)*eclat*1.2;
  cg+=C.a*vec3(1.);o=vec4(mix(brume,cg,exp(-max(0.,-w.z+fond-2.)*.3)),1.);return;}
 vec3 F0=mix(vec3(.04),base,metal);vec3 dif=base*(1.-metal*.86);
 vec3 c=dif*(lc*nl+lf*nf+lx*nx)+(ggx(n,v,l,max(rug,.12))*nl*lc+ggx(n,v,f,max(rug,.14))*nf*lf)*mix(F0,vec3(1.),pow(1.-ndv,5.)*.3);
 c+=dif*(mix(sol,amb,n.y*.5+.5)*ao+emVol*(.35+.65*ao));
 c+=reflet(reflect(-v,n))*mix(F0,vec3(1.),pow(1.-ndv,5.)*.4)*(1.-rug)*(1.-rug)*ao*(metal>0.?2.4:1.3);
 if(fendu>0.){c*=1.-.8*fendu;}
 c+=em*(1.-fendu*.5);
 if(couche==5.&&fendu>0.)c+=feu*.92*fendu*A.z*.8;
 if(couche==3.)c+=base*(emVol*1.2+lc*.1);
 float br=pow(1.-ndv,2.5);c+=C.a*(vec3(1.,.93,.8)*(.1+br*.9)*(.4+base));
 c+=A.w*base*2.;
 float d=max(0.,-w.z+fond-1.2);c=mix(brume,c,exp(-d*.42));
 o=vec4(c,1.);}`;

  const POUSSIERE_VS = `#version 300 es
precision highp float;layout(location=0) in vec4 p;layout(location=1) in vec4 c;layout(location=2) in vec4 g;uniform mat4 VP;uniform vec3 X,Y;out vec2 q;out vec4 C;flat out vec4 G;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=k;C=c;G=g;float s=sin(g.y),d=cos(g.y);vec2 r=vec2(k.x*d-k.y*s,k.x*s+k.y*d)*vec2(g.z,1.);gl_Position=VP*vec4(p.xyz+(X*r.x+Y*r.y)*p.w,1);}`;
  const POUSSIERE_FS = `#version 300 es
precision highp float;in vec2 q;in vec4 C;flat in vec4 G;out vec4 o;${BRUIT}
void main(){float r=length(q);float a=0.;vec3 c=C.rgb;
 if(G.x<.5){float n=fbm(q*2.+G.y*9.+20.,64.);a=smoothstep(1.,.15,r+(n-.5)*.9)*C.a;o=vec4(c*a,a);return;}
 if(G.x<1.5){a=pow(max(0.,1.-r),2.4)*C.a;o=vec4(c*a,0.);return;}
 if(G.x<2.5){a=smoothstep(.12,0.,abs(r-.86))*C.a;o=vec4(c*a,0.);return;}
 if(G.x<3.5){float s=max(0.,1.-abs(q.x)*9.)*max(0.,1.-abs(q.y))+max(0.,1.-abs(q.y)*9.)*max(0.,1.-abs(q.x));s+=pow(max(0.,1.-r),6.)*1.6;o=vec4(c*s*C.a,0.);return;}
 float n=fbm(q*2.6+G.y*7.+20.,64.);float f=smoothstep(1.,.2,r+(n-.5)*1.1);float chaud=C.a;vec3 k=mix(vec3(.12,.1,.1),mix(vec3(1.6,.34,.04),vec3(3.2,2.2,.9),smoothstep(.45,1.,chaud*f+n*.2)),smoothstep(.12,.5,chaud));o=vec4(k*f,f*min(1.,.35+chaud))*smoothstep(0.,.12,chaud);}`;

  const FLOU_FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float seuil,monte;
void main(){vec3 s=vec3(0.);if(monte<.5){s=texture(t,q).rgb*4.;s+=texture(t,q+px*vec2(1,1)).rgb+texture(t,q+px*vec2(-1,1)).rgb+texture(t,q+px*vec2(1,-1)).rgb+texture(t,q+px*vec2(-1,-1)).rgb;s/=8.;s=min(s,vec3(12.));if(seuil>0.){float l=max(s.r,max(s.g,s.b));s*=smoothstep(seuil*.6,seuil*1.6,l);}}
 else{s+=texture(t,q+px*vec2(-2,0)).rgb+texture(t,q+px*vec2(2,0)).rgb+texture(t,q+px*vec2(0,2)).rgb+texture(t,q+px*vec2(0,-2)).rgb;s+=2.*(texture(t,q+px*vec2(-1,1)).rgb+texture(t,q+px*vec2(1,1)).rgb+texture(t,q+px*vec2(1,-1)).rgb+texture(t,q+px*vec2(-1,-1)).rgb);s/=12.;}
 o=vec4(s,1.);}`;
  const FINIR_FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D t,b;uniform float expo,iris,temps,rapport,halo,alpha;uniform vec3 voile;uniform vec2 centre;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 s=texture(t,q);vec3 c=s.rgb+texture(b,q).rgb*halo;c*=expo;vec2 d=(q-centre)*vec2(min(rapport,1.),1./max(rapport,1.));float r=length(d);
 c*=1.-.62*smoothstep(.3,.86,r);c*=smoothstep(iris,iris-.22,r);c=aces(c*.92);c=pow(c,vec3(1./2.2));
 float g=fract(sin(dot(gl_FragCoord.xy+temps,vec2(12.9898,78.233)))*43758.5);c+=(g-.5)*.018;c+=voile;o=vec4(c,1.);if(alpha>.5)o=vec4(c*s.a,s.a);}`;
  g.NUANCEURS = { PEINDRE_FS, FENDRE_FS, PLEIN_VS, SCENE_VS, SCENE_FS, OMBRE_VS, OMBRE_FS, POUSSIERE_VS, POUSSIERE_FS, FLOU_FS, FINIR_FS };
})(window);
