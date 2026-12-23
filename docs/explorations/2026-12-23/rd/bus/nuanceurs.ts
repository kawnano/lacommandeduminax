/**
 * Les programmes de la carte graphique du dernier bus. La ville est dessinée à part, dans une image ; la vitre la montre floue là où il y
 * a de la buée, nette là où un doigt est passé. L'intérieur et les figurines reçoivent le tube du plafond, les réverbères et la rue.
 */
const FIN = `vec3 fin(vec3 c){c=max(c,0.);c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}`;
/** Où la vitre montre la ville : `cadreV` = centre et demi-largeur en x, bas et haut en y. */
const CADRE = `uniform sampler2D ville;uniform vec4 cadreV;vec2 uvVille(vec2 p){return vec2((p.x-cadreV.x)/(2.*cadreV.y)+.5,(p.y-cadreV.z)/(cadreV.w-cadreV.z));}`;

/** Le réverbère d'en face : sa lumière passe par les vitres de l'autre côté du bus et glisse sur les visages. */
const REVERBERE = `uniform vec3 lampe,cLampe;uniform mat4 LVP;uniform highp sampler2DShadow carte;
float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.06,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.002;const float d=1.4/1024.;return (texture(carte,u)*2.+texture(carte,u+vec3(d,d,0))+texture(carte,u+vec3(-d,d,0))+texture(carte,u+vec3(d,-d,0))+texture(carte,u+vec3(-d,-d,0)))/6.;}
float vitres(vec3 W){vec3 d=lampe-W;float t=(5.-W.z)/d.z;vec2 p=W.xy+d.xy*t;p.x=abs(mod(p.x,4.6)-2.3);vec2 q=abs(vec2(p.x,p.y-4.55))-vec2(1.95,1.9);float s=length(max(q,0.))+min(max(q.x,q.y),0.);return smoothstep(.12,-.18,s);}
vec3 reverbere(vec3 W,vec3 n){if(cLampe.r+cLampe.g<.01)return vec3(0);vec3 d=lampe-W;float l=length(d),nl=max(dot(n,d/l),0.);if(nl<=0.)return vec3(0);return cLampe*nl*vitres(W)*aLOmbre(W,n)*(170./(60.+l*l));}`;

export const VS_DECOR = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;out vec3 W,N,O;out vec4 C,E;void main(){vec4 w=M*vec4(p,1);O=p;W=w.xyz;N=mat3(M)*n.xyz;C=c;E=vec4(e.xyz,n.w);gl_Position=VP*w;}`;
export const FS_DECOR = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W,N,O;in vec4 C,E;out vec4 s;
uniform vec3 oeil,cTube,ambiant,cAube;uniform sampler2D tissu;uniform float assis[8];uniform float allume;
${FIN}${CADRE}${REVERBERE}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),a=C.rgb*C.rgb,v=normalize(oeil-W);
 if(E.a>.5){vec2 q=abs(n.y)>.6?vec2(O.x,O.z*1.1+.35):vec2(O.x,O.y);vec3 t=texture(tissu,q*.72).rgb;a=t*t*C.rgb;}
 float ao=E.g;
 // L'ombre douce de ceux qui sont assis, sur leur siège et leur dossier.
 for(int i=0;i<3;i++){int k=int(floor(W.x/1.62+4.))-1+i;if(k<0||k>7)continue;vec3 b=vec3((float(k)-3.5)*1.62,1.75,-.12)-W;float d=dot(b,b);ao*=1.-assis[k]*.75*max(0.,dot(n,b/sqrt(d))*.6+.4)*min(1.,.42/d);}
 vec3 T=vec3(clamp(W.x,-6.4,8.2),8.1,2.1)-W;float dt=length(T);T/=dt;
 vec3 L=ambiant*mix(vec3(.74,.62,.5),vec3(1.),n.y*.5+.5)*ao+cTube*(max(dot(n,T)*.82+.18,0.))*(34./(20.+dt*dt))*mix(1.,ao,.7)+reverbere(W,n);
 vec3 h=normalize(v+T);float f=pow(1.-max(dot(n,v),0.),4.);
 vec3 rue=textureLod(ville,vec2(uvVille(W.xy).x,.55),4.5).rgb;
 L+=(rue*1.1+cAube*.5)*(max(-n.z*.5+.5,0.)*.35+f*.9)*ao;
 vec3 c=a*L+(cTube*pow(max(dot(n,h),0.),mix(14.,110.,C.a))*.5+rue*f*1.4)*C.a*ao;
 c+=a*E.r*2.8*allume;
 s=vec4(fin(c),1);}`;
export const FS_VIDE = `#version 300 es
precision mediump float;void main(){}`;

export const VS_FIGURINE = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform float echelle,portee,pied,cou,hanche,tete,corps,jA,jB,ecrase,taille,larg;uniform vec2 prof;uniform vec3 nuque;
uniform mat4 VP;uniform mat3 rot;uniform vec3 pos,L[9];
out vec3 N,D,W;out vec4 C;out float V,J;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
// La tête tourne (x : hocher, y : regarder de côté, z : pencher) autour du cou.
vec3 hocher(vec3 q){float a=sin(nuque.y),b=cos(nuque.y);q=vec3(q.x*b+q.z*a,q.y,-q.x*a+q.z*b);a=sin(nuque.x);b=cos(nuque.x);q=vec3(q.x,q.y*b-q.z*a,q.y*a+q.z*b);a=sin(nuque.z);b=cos(nuque.z);return vec3(q.x*b-q.y*a,q.x*a+q.y*b,q.z);}
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 q=p*echelle;
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z));
 float wA=wl*smoothstep(-.03,.05,q.x),wB=wl*(1.-smoothstep(-.05,.03,q.x));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 float wt=smoothstep(cou-.07,cou+.07,q.y),nc=pied+(cou-pied)*corps;
 vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 vec3 h=hocher((q-vec3(0,cou,0))*tete)+vec3(0,nc,0);
 q=mix(b,h,wt);o=mix(o,hocher(o),wt);q.y-=pied;
 q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;
 W=pos+rot*(q*taille);N=rot*o;
 C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=VP*vec4(W,1);
}`;
export const FS_FIGURINE = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,D,W;in vec4 C;in float V,J;uniform float ombre,dehors;uniform vec3 teinte,oeil,cAube;out vec4 s;
${FIN}${CADRE}${REVERBERE}
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.35,.95,.6)),vec2(1.3,.3),w);
 c+=vec3(1.)*2.*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}
void main(){if(ombre>0.){s=vec4(1);return;}
 if(J<0.)discard;
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.6*teinte;
 if(dehors<.5){c+=C.rgb*reverbere(W,n)*mix(.55,1.,V);
 float r=pow(1.-max(dot(-v,n),0.),2.6);c+=(textureLod(ville,vec2(uvVille(W.xy).x,.6),4.).rgb*1.5*(1.-.6*step(.01,cAube.r))+cAube*.55)*r*(.25+.75*V)*.75;}
 s=vec4(dehors>.5?c:fin(c),1);}`;

/** Les panneaux dessinés : affiches, autocollants, et l'afficheur à points (mode 1). */
export const VS_PANNEAU = `#version 300 es
uniform mat4 VP,M;out vec2 u;out vec3 W,N;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);u=vec2(q.x,1.-q.y);vec4 w=M*vec4(q-.5,0,1);W=w.xyz;N=normalize(mat3(M)*vec3(0,0,1));gl_Position=VP*w;}`;
export const FS_PANNEAU = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 u;in vec3 W,N;out vec4 s;uniform sampler2D image;uniform vec4 boite;uniform vec3 cTube,ambiant;uniform float mode,decale,lueur;uniform vec2 points;
${FIN}${REVERBERE}
void main(){
 if(mode>.5){vec2 g=u*points,i=floor(g),f=fract(g)-.5;vec2 taille=vec2(textureSize(image,0));float x=i.x+decale;
  float on=x<0.||x>=taille.x?0.:texelFetch(image,ivec2(x,i.y),0).r;float d=length(f);
  vec3 a=vec3(1.,.33,.025);float bord=step(1.,i.x)*step(i.x,points.x-2.);on*=bord;
  vec3 c=vec3(.012,.01,.009)+vec3(.035,.02,.008)*smoothstep(.42,.3,d)+a*on*(smoothstep(.5,.2,d)*1.7+.22);s=vec4(fin(c),1);return;}
 vec4 t=texture(image,boite.xy+u*boite.zw);if(t.a<.02)discard;vec3 a=pow(t.rgb/max(t.a,.001),vec3(2.2));
 vec3 T=vec3(clamp(W.x,-6.4,8.2),8.1,2.1)-W;float dt=length(T);
 vec3 L=ambiant+cTube*max(dot(N,T/dt)*.82+.18,0.)*(34./(20.+dt*dt))+reverbere(W,N);
 s=vec4(fin(a*mix(L,vec3(1.6),lueur)),t.a);}`;

/** La ville, la nuit : fenêtres et enseignes allumées, réverbères tous les PAS, brume de pluie. */
export const FS_VILLE = `#version 300 es
precision highp float;in vec3 W,N,O;in vec4 C,E;out vec4 s;uniform vec3 oeil,ciel,horizon,soleil;uniform float nuit,avance,pas,miroir;
void main(){vec3 n=normalize(N),a=C.rgb*C.rgb;
 float x=W.x+avance;float k=floor(x/pas+.5);vec3 l=vec3(k*pas-avance,6.6,-8.2)-W;float d=dot(l,l);
 vec3 lc=mod(k,3.)<.5?vec3(1.,.42,.12):mod(k,3.)<1.5?vec3(1.,.5,.2):vec3(1.,.36,.3);
 vec3 L=ciel*mix(.55,1.,n.y*.5+.5)*E.g+lc*nuit*max(dot(n,l/sqrt(d))*.75+.25,0.)*60./(9.+d)*E.g;
 L+=soleil*max(n.y*.4+n.x*.5+.25,0.);
 float h=clamp((W.y-1.3)/9.,0.,1.);
 vec3 c=a*L+a*a.r*E.r*mix(.5,1.2,nuit)+a*E.r*mix(.4,1.5,nuit);
 float z=max(0.,-W.z-14.);c=mix(horizon*(1.1-.35*h),c,exp(-z*.03));
 s=vec4(miroir>.5?c*vec3(.5,.52,.6):c,1);}`;
export const VS_PLEIN = `#version 300 es
out vec2 u;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=q;gl_Position=vec4(q*2.-1.,.99999,1);}`;
export const FS_CIEL = `#version 300 es
precision highp float;in vec2 u;out vec4 s;uniform vec3 haut,horizon,soleil;uniform float aube;uniform vec2 pSoleil;uniform float rapport;
void main(){float y=(u.y-.42)/.58;vec3 c=mix(horizon,haut,smoothstep(-.05,.9,y));
 vec2 d=(u-pSoleil)*vec2(rapport,1.);float r=length(d);c+=soleil*(smoothstep(.135,.12,r)*2.6+exp(-r*5.5)*.55+exp(-r*1.8)*.22)*aube;
 vec2 m=(u-vec2(.63,.83))*vec2(rapport,1.);float l=length(m);c+=vec3(.55,.6,.7)*(smoothstep(.055,.048,l)*(1.-.0)+exp(-l*9.)*.12)*(1.-aube);
 s=vec4(c,1);}`;
/** Le sol mouillé : l'asphalte par-dessus la ville renversée, avec les flaques qui la laissent voir. */
export const VS_SOL = `#version 300 es
uniform mat4 VP;uniform vec3 oeil;out vec3 W;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);W=vec3(oeil.x+(q.x-.5)*160.,1.3,mix(-4.,-90.,q.y));gl_Position=VP*vec4(W,1);}`;
export const FS_SOL = `#version 300 es
precision highp float;in vec3 W;out vec4 s;uniform vec3 ciel,horizon;uniform vec3 soleil;uniform float nuit,avance,pas,t,mer;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float x=W.x+avance;float k=floor(x/pas+.5);vec3 l=vec3(k*pas-avance,6.6,-8.2)-W;float d=dot(l,l);
 float route=smoothstep(-9.4,-9.5,W.z)*smoothstep(-15.6,-15.5,W.z);
 vec3 a=mix(vec3(.05,.048,.055),vec3(.022,.023,.03),route);
 float dal=step(.94,fract(x*.5))+step(.94,fract(W.z*.5));a*=1.-.35*min(dal,1.)*(1.-route);
 a+=route*step(abs(W.z+12.5),.09)*step(.5,fract(x*.22))*.3;
 float bord=smoothstep(.16,.05,abs(W.z+9.45))+smoothstep(.16,.05,abs(W.z+15.55));a+=bord*.09;
 vec3 c=a*(ciel*1.2+vec3(1.,.5,.2)*nuit*120./(12.+d));
 float eau=smoothstep(.35,.75,br(vec2(x*.35,W.z*.8)));
 float z=max(0.,-W.z-14.);c=mix(horizon,c,exp(-z*.03));
 float m=smoothstep(mer-.5,mer+.5,x)*smoothstep(-17.,-17.4,W.z);
 // La mer : elle prend la couleur du ciel, avec le soleil brisé dessus.
 float on=br(vec2(x*.5,W.z*1.6+t*.7))*br(vec2(x*1.7+t*.3,W.z*3.1));vec3 e=mix(vec3(.02,.05,.09),horizon*.75,.25+.6*smoothstep(-17.,-70.,W.z))+soleil*smoothstep(.34,.6,on)*exp(-abs(W.x)*.16)*1.4;
 s=mix(vec4(c,mix(.72,.34,max(eau,route*.7))),vec4(e,1),m);}`;
/** Halos (réverbères, phares, enseignes) et traits de pluie : de petits rectangles de lumière qui s'ajoutent. */
export const VS_HALO = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 r;layout(location=2)in vec3 c;layout(location=3)in float f;uniform mat4 VP;uniform float biais;out vec2 u;out vec3 K;out float F;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=q;K=c;F=f;gl_Position=VP*vec4(p+vec3(q.x*r.x+q.y*r.y*biais*f,q.y*r.y,0),1);}`;
export const FS_HALO = `#version 300 es
precision mediump float;in vec2 u;in vec3 K;in float F;out vec4 s;uniform float sorti;${FIN}
void main(){float d=length(u),a=F>.5?(1.-abs(u.x))*(1.-u.y*u.y):max(0.,1.-d);a=F>.5?a:a*a*(.35+.65*a)+smoothstep(.16,.08,d)*.6;vec3 c=K*a;s=vec4(sorti>.5?c:min(c,vec3(1.)),0);}`;

/** Bruits partagés par la vitre et la buée. */
const BRUIT = `float h1(float n){return fract(sin(n*127.1)*43758.5453);}vec3 h3(vec2 p){vec3 q=vec3(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9)));return fract(sin(q)*43758.5453);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i).x,h3(i+vec2(1,0)).x,f.x),mix(h3(i+vec2(0,1)).x,h3(i+vec2(1,1)).x,f.x),f.y);}`;
/** La vitre : `u` parcourt la vitre de 0 à 1, `P` est en unités de scène. */
export const VS_VITRE = `#version 300 es
uniform mat4 VP;uniform vec4 cadre;uniform float prof;out vec2 u,P;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);u=q;P=mix(cadre.xz,cadre.yw,q);gl_Position=VP*vec4(P,prof,1);}`;
export const FS_VITRE = `#version 300 es
precision highp float;in vec2 u,P;out vec4 s;uniform sampler2D buee;uniform vec4 cadre;uniform float t,pluie,aube,nette,tube,porte;uniform vec3 cAube;
${FIN}${CADRE}${BRUIT}
// Les gouttes posées dehors : elles tournent la ville à l'envers, naissent et sèchent.
vec3 posees(vec2 p,float e){vec2 g=p*e,i=floor(g);vec3 h=h3(i);vec2 c=fract(g)-.5-(h.xy-.5)*.55;c.y*=.85;float vie=fract(t*.05*(.5+h.y)+h.z),r=(.06+.24*h.x*h.x)*smoothstep(0.,.08,vie)*smoothstep(1.,.75,vie)*step(.38,h.z);r=max(r,.004);float d=length(c);return vec3(c/r,1.)*smoothstep(r,r*.72,d);}
// Celles qui coulent, par à-coups, et la traînée qu'elles laissent.
vec4 coulent(vec2 p,float e){vec2 g=p*vec2(2.1,.42)*e;float col=floor(g.x);float v=.09+.12*h1(col+3.7);g.y+=h1(col)*9.+t*v;vec2 i=vec2(col,floor(g.y));vec3 h=h3(i);vec2 f=vec2(fract(g.x)-.5,fract(g.y));
 float x=(h.x-.5)*.55;x+=sin(P.y*7.+h.y*20.+sin(P.y*3.))*.07;float ti=fract(t*(.13+.1*h.z)+h.y);float y=1.-(ti<.8?ti*.25:.2+(ti-.8)*3.9);y=clamp(y,.06,.96);
 vec2 c=vec2(f.x-x,(f.y-y)*4.6);float r=.085+.05*h.z,d=length(c);float m=smoothstep(r,r*.6,d)*step(.35,h.x);
 float tr=smoothstep(.055,.02,abs(f.x-x))*step(y,f.y)*smoothstep(1.,y,f.y)*step(.35,h.x);
 float pt=fract(P.y*5.)-.5;float gt=smoothstep(.06,.03,length(vec2(f.x-x,pt*.45)))*tr;return vec4(c/r*m+vec2(f.x-x,pt*.45)*16.*gt,max(m,gt),tr);}
void main(){
 vec2 q=abs((u-.5)*vec2(cadre.y-cadre.x,cadre.w-cadre.z)),demi=.5*vec2(cadre.y-cadre.x,cadre.w-cadre.z);vec2 k=q-demi+.42;float bord=length(max(k,0.))+min(max(k.x,k.y),0.)-.42;
 if(porte<.5&&bord>-.075){float g=smoothstep(-.075,0.,bord);vec3 c=mix(vec3(.018,.02,.024),vec3(.05,.052,.056),smoothstep(.5,.0,abs(g-.45)))*(.6+tube);s=vec4(fin(c+cAube*.05),1);return;}
 vec4 b=porte>.5?vec4(.5,0,0,0):texture(buee,u);float px=1.6/1536.;
 vec2 pente=porte>.5?vec2(0):vec2(texture(buee,u+vec2(px,0)).r-texture(buee,u-vec2(px,0)).r,texture(buee,u+vec2(0,px*3.4)).r-texture(buee,u-vec2(0,px*3.4)).r);
 // La buée est plus épaisse en bas et dans les coins, avec le grain des gouttelettes.
 float ep=mix(.86,1.,br(P*.9+3.))*mix(1.,.9,smoothstep(.2,.9,u.y));// Au matin, la buée n'est plus qu'une brume dorée, percée seulement là où l'on a dessiné.
 float f=mix(b.r,1.-b.a,porte>.5?0.:nette)*ep*(1.-nette*(porte>.5?1.:.62));pente*=1.-nette;
 float grain=br(P*34.)*.6+br(P*71.)*.4,tour=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 g=posees(P,2.3)+posees(P+7.3,4.7)*.8;vec4 w=coulent(P,1.)+coulent(P+vec2(3.3,1.7),1.6)*.7;
 float eau=clamp((g.z+w.z)*pluie,0.,1.);vec2 dev=(g.xy+w.xy)*pluie*.16;
 vec2 p0=P-dev-pente*.07;float R=f*.42;float lod=f*3.3;
 vec3 v=vec3(0);float poids=0.;
 if(f<.03)v=textureLod(ville,uvVille(p0),0.).rgb;
 else{for(int i=0;i<12;i++){float a=float(i)*2.39996+tour*1.1,r=sqrt((float(i)+.25+tour*.5)/12.)*R*(.86+.28*grain);vec3 e=textureLod(ville,uvVille(p0+vec2(cos(a),sin(a))*r),lod).rgb;float w=1.+dot(e,vec3(.7));v+=e*w;poids+=w;}v/=poids;v=max(vec3(0),mix(vec3(dot(v,vec3(.3,.55,.15))),v,1.+.55*f));}
 // Le voile : la buée prend la lumière du tube et la couleur de la rue.
 vec3 rue=textureLod(ville,vec2(uvVille(P).x,.5),5.5).rgb;
 vec3 voile=(vec3(.036,.045,.074)*(.25+.75*tube)*(1.+.45*(1.-u.y))+rue*.3+cAube*.12)*(.86+.28*grain);
 vec3 c=mix(v*(1.+.12*eau),v*.8+voile,f);
 // Le bord d'un trait : l'eau poussée par le doigt brille.
 float arete=clamp(dot(pente,vec2(-.35,-.94))*1.6,0.,1.)*(1.-smoothstep(.5,.95,f));c+=arete*(vec3(.1,.095,.085)*tube+rue*.35);
 c+=vec3(.5,.52,.55)*tube*smoothstep(.35,.0,length(g.xy/max(g.z,.01)-vec2(-.35,.5)))*g.z*pluie*.35*(1.-f);
 // À l'aube, tout ce que des doigts ont dessiné dans la nuit reparaît dans le soleil.
 if(porte<.5)c*=1.-.34*aube*max(texture(buee,u+vec2(-.0016,.011)).a-b.a,0.);
 float mem=b.a*aube;c=mix(c,mix(c*.6+vec3(1.7,.95,.4),vec3(.95,.34,.05),smoothstep(.75,1.5,dot(c,vec3(.33)))),mem*.92);
 // Le reflet du tube dans la vitre.
 c+=vec3(1.,.86,.62)*tube*.035*smoothstep(.5,0.,abs(P.y-6.05-.05*sin(P.x*.8)))*(1.-f*.6);
 c*=mix(.55,1.,smoothstep(0.,-.5,bord));
 s=vec4(fin(c),1);}`;

/** La buée : rouge = épaisseur, alpha = mémoire des traits. Un trait est une capsule qui multiplie le rouge. */
export const VS_TRAIT = `#version 300 es
uniform vec4 cadre,seg;uniform float r;out vec2 P;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 a=min(seg.xy,seg.zw)-r,b=max(seg.xy,seg.zw)+r;P=mix(a,b,q);vec2 u=(P-cadre.xz)/(cadre.yw-cadre.xz);gl_Position=vec4(u*2.-1.,0,1);}`;
export const FS_TRAIT = `#version 300 es
precision highp float;in vec2 P;out vec4 s;uniform vec4 seg;uniform float r,force,garde;${BRUIT}
void main(){vec2 d=seg.zw-seg.xy;float k=clamp(dot(P-seg.xy,d)/max(dot(d,d),1e-6),0.,1.);float l=length(P-seg.xy-d*k)+(br(P*19.)-.5)*r*.16;s=vec4(vec3(smoothstep(r,r*.62,l)*force),smoothstep(r*.72,r*.4,l)*garde);}`;
export const FS_REVIENT = `#version 300 es
precision highp float;in vec2 u;out vec4 s;uniform float n,tirage;${BRUIT}
void main(){float x=h3(floor(gl_FragCoord.xy*.5)+tirage).x;s=vec4(vec3(n>0.?step(.34,x)*n/255.:0.),0);}`;

/** Une perle d'eau : la ville à l'envers dedans, un éclat dessus. Sert aux coulures et à la bulle des dormeurs. */
export const VS_PERLE = `#version 300 es
uniform mat4 VP;uniform vec4 place;uniform vec2 forme;out vec2 u;out vec3 W;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=q;W=place.xyz+vec3(q*place.w*forme,0);gl_Position=VP*vec4(W,1);}`;
export const FS_PERLE = `#version 300 es
precision highp float;in vec2 u;in vec3 W;out vec4 s;uniform float bulle,tube;${FIN}${CADRE}
void main(){float d=dot(u,u);if(d>1.)discard;float z=sqrt(1.-d);vec2 p=W.xy-u*.5*(1.-z*.5);vec3 c=textureLod(ville,uvVille(p),bulle>.5?3.:1.).rgb;
 float f=pow(1.-z,2.2);vec3 e=vec3(1.,.93,.82)*tube;float k=smoothstep(.34,.12,length(u-vec2(-.36,.46)))+.35*smoothstep(.3,.1,length(u-vec2(.42,-.5)));
 if(bulle>.5)s=vec4(fin(vec3(.62,.78,.95)*(.22+f*1.1)*(tube+.3)+c*.3+e*k*1.1),clamp(.26+f*.8+k,0.,1.)*smoothstep(1.,.93,d));
 else s=vec4(fin(c*1.05+e*k*.7+vec3(.03)),smoothstep(1.,.8,d));}`;
export const FS_VOILE = `#version 300 es
precision mediump float;in vec2 u;out vec4 s;uniform float force;uniform float rapport;
void main(){vec2 q=(u-.5)*vec2(min(rapport,1.),min(1./rapport,1.))*2.;float a=smoothstep(.55,1.5,length(vec2((u.x-.5)*1.9,(u.y-.52)*2.)));s=vec4(.02,.012,.03,a*force);}`;
