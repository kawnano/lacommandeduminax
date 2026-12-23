/** Les dessins de la carte graphique : la même lumière de studio que les figurines du site, plus les lampes de la pièce. */

export const FIN = `vec3 fin(vec3 c){c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}`;

const ENV = `
float boite(vec3 d,vec3 n,vec2 s,float w){float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d/t-n,u=vec3(0,1,0);vec2 a=abs(vec2(dot(q,normalize(cross(u,n))),dot(q,normalize(cross(n,cross(u,n))))))/s;return smoothstep(1.+w,1.-w,max(a.x,a.y))/(1.+w*w*.6);}
vec3 env(vec3 d,float f){float w=.15+f*1.5;vec3 c=mix(vec3(.50,.52,.55),vec3(.86,.88,.92),smoothstep(-.2,.9,d.y));
 c+=vec3(1.,.95,.88)*5.2*boite(d,normalize(vec3(-.75,.85,.7)),vec2(.55,.5),w);
 c+=vec3(.8,.9,1.)*1.6*boite(d,normalize(vec3(1.,.35,.25)),vec2(.3,.8),w);
 c+=vec3(1.)*2.6*boite(d,normalize(vec3(.5,.7,-1.)),vec2(.7,.35),w);return mix(vec3(.55),c,smoothstep(-.35,.1,d.y));}`;

/** L'éclairage commun au décor et aux figurines : l'heure (teinte à la lumière et à l'ombre), l'ombre portée, et six lampes au plus. */
const AIR = `uniform vec3 oeil,clair,sombre;uniform mat4 LVP;uniform highp sampler2DShadow carte;uniform int nbL;uniform vec4 lp[6];uniform vec3 lc[6];
float aLOmbre(vec3 w,vec3 n){vec4 l=LVP*vec4(w+n*.035,1);vec3 u=l.xyz*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||u.z>1.)return 1.;u.z-=.0014;float d=1.6/float(textureSize(carte,0).x);float r=texture(carte,u);
 r+=texture(carte,u+vec3(d,d*.4,0));r+=texture(carte,u+vec3(-d,-d*.4,0));r+=texture(carte,u+vec3(-d*.4,d,0));r+=texture(carte,u+vec3(d*.4,-d,0));r+=texture(carte,u+vec3(d*1.6,-d*1.6,0));r+=texture(carte,u+vec3(-d*1.6,d*1.6,0));return r/7.;}
vec3 lampes(vec3 W,vec3 n,vec3 v,float brille,vec3 a,vec3 F){vec3 s=vec3(0);for(int i=0;i<nbL;i++){vec3 d=lp[i].xyz-W;float r2=dot(d,d),q=clamp(1.-r2/(lp[i].w*lp[i].w),0.,1.);if(q<=0.)continue;d*=inversesqrt(r2);float k=q*q/(1.+r2*.9);
 float nl=max((dot(n,d)+.35)/1.35,0.);vec3 h=normalize(d-v);s+=lc[i]*k*(a*nl+F*pow(max(dot(n,h),0.),mix(8.,120.,brille))*mix(.2,5.,brille));}return s;}`;

export const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in vec4 e;
uniform mat4 VP,M;out vec3 W,N;out vec4 C;out vec3 E;void main(){vec4 w=M*vec4(p,1);W=w.xyz;N=mat3(M)*n.xyz;C=c;E=vec3(e.xy,n.w);gl_Position=VP*w;}`;

/** Le décor. `piece` : 1 pour les murs et le sol (coins assombris, traces des meubles, grille). `E` : lumière propre, ombre des creux, métal. */
export const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W,N;in vec4 C;in vec3 E;out vec4 s;
uniform vec3 L[9];uniform float piece,opacite,alerte,choisi,allume;uniform vec3 salle;uniform sampler2D traces;uniform vec4 grille,empreinte;uniform vec3 cEmp;uniform vec2 rEmp;
${FIN}${ENV}${AIR}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil),a=C.rgb*C.rgb;float g=C.a,ao=E.g,metal=E.b;
 vec2 dm=salle.xy*.5-abs(W.xz);
 if(piece>.5){if(n.y>.5)ao*=1.-.38*exp(-max(min(dm.x,W.z+salle.y*.5),0.)*2.6);else ao*=1.-.34*exp(-max(W.y,0.)*2.4)-.2*exp(-max(abs(n.x)>.5?W.z+salle.y*.5:dm.x,0.)*2.4);}
 float pres=exp(-max(W.y,0.)*9.);if(W.y<.35){vec2 t=(W.xz/salle.xy)+.5;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)ao*=1.-texture(traces,t).r*pres*(piece>.5?1.:.35);}
 vec3 D=.282095*L[0]+.325735*(n.y*L[1]+n.z*L[2]+n.x*L[3])+.273137*(n.x*n.y*L[4]+n.y*n.z*L[5]+n.x*n.z*L[7])+.0788479*(3.*n.z*n.z-1.)*L[6]+.136568*(n.x*n.x-n.y*n.y)*L[8];
 float fr=pow(clamp(1.+dot(v,n),0.,1.),5.),ru=1.-g;vec3 r=reflect(v,n),F=mix(vec3(.04+.96*fr*mix(.12,.8,g)),a,metal);
 vec3 c=mix(a*max(D,0.)*ao*(1.-F.x),a*env(r,ru)*mix(.35,1.,ao),metal)+(1.-metal)*F*env(r,ru*.6)*ao*mix(.35,1.,g);
 float o=aLOmbre(W,n);c*=.62*mix(sombre,clair,o);
 c+=lampes(W,n,v,g,a*(1.-metal)*ao,mix(vec3(.05+.3*fr)*g,a,metal)*ao);
 c+=a*E.r*(allume*1.7+.1);
 if(grille.w>0.&&n.y>.9&&W.y<.06){vec2 q=abs(fract(W.xz/grille.x+.5)-.5)*grille.x,w=fwidth(W.xz)*1.1;vec2 l=1.-smoothstep(w*.4,w,q);float bord=step(0.,min(dm.x,dm.y));c=mix(c,vec3(1.),max(l.x,l.y)*.22*grille.w*bord);}
 if(empreinte.z>0.&&(n.y>.9||W.y<.02)&&W.y<.09){vec2 q=W.xz-empreinte.xy;q=vec2(q.x*rEmp.x-q.y*rEmp.y,q.x*rEmp.y+q.y*rEmp.x);vec2 k=abs(q)-empreinte.zw+.08;float d=length(max(k,0.))+min(max(k.x,k.y),0.)-.08;c=mix(c,cEmp,.42*(1.-smoothstep(-.01,.01,d)));c=mix(c,cEmp*1.6,(1.-smoothstep(.012,.03,abs(d+.02))));}
 c+=choisi*vec3(1.,.82,.35)*(.10+.9*pow(clamp(1.+dot(v,n),0.,1.),2.5));c=mix(c,vec3(.9,.08,.04)*(.35+dot(c,vec3(.4))),alerte*.65);
 s=vec4(fin(c),1.)*opacite;}`;

/** Ce qui est transparent : une vitre, de l'eau. Presque rien de face, le reflet sur les bords. */
export const FS_VERRE = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 W,N;in vec4 C;in vec3 E;out vec4 s;uniform float allume;
${FIN}${ENV}${AIR}
void main(){vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil),a=C.rgb*C.rgb;float f=.05+.95*pow(clamp(1.+dot(v,n),0.,1.),4.);vec3 c=f*env(reflect(v,n),.02)*.62*clair+a*(.55*clair+E.r*allume*2.)+lampes(W,n,v,1.,a,vec3(f));
 s=vec4(fin(c),1.)*clamp(E.g*.32+f*.75+E.r*allume*.4,0.,1.);}`;

export const FS_VIDE = `#version 300 es
precision mediump float;void main(){}`;

/** Une image posée : une affiche, un écran, une plaque. */
export const VS_IMAGE = `#version 300 es
uniform mat4 VP,M;out vec2 u;out vec3 W,N;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);u=vec2(q.x,1.-q.y);vec4 w=M*vec4(q-.5,0,1);W=w.xyz;N=normalize(mat3(M)*vec3(0,0,1));gl_Position=VP*w;}`;
export const FS_IMAGE = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec2 u;in vec3 W,N;out vec4 s;uniform sampler2D image;uniform float opacite,lueur;uniform vec4 fenetre;
${FIN}${ENV}${AIR}
void main(){vec4 t=texture(image,fenetre.xy+u*fenetre.zw);if(t.a*opacite<.02)discard;vec3 v=normalize(W-oeil),a=pow(t.rgb/max(t.a,.001),vec3(2.2));
 vec3 c=mix(a*.86*mix(sombre,clair,aLOmbre(W,N))+lampes(W,N,v,.6,a,vec3(.04)),a*1.5,lueur)+.05*env(reflect(v,N),.1)*clair*(1.-lueur*.6);s=vec4(fin(c),1.)*t.a*opacite;}`;

/** Les halos : une lampe allumée, une étincelle, un cœur, une note. Un petit carré toujours face à nous. */
export const VS_HALO = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec4 c;layout(location=2)in vec2 g;uniform mat4 VP;uniform vec3 X,Y;out vec2 u;out vec4 C;flat out float G;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=q;C=c;G=g.x;float a=g.y;vec2 r=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));gl_Position=VP*vec4(p.xyz+(X*r.x+Y*r.y)*p.w,1);}`;
export const FS_HALO = `#version 300 es
precision highp float;in vec2 u;in vec4 C;flat in float G;out vec4 s;
float coeur(vec2 p){p.y+=.15;p.x=abs(p.x);p*=1.25;return p.y+p.x>1.?length(p-vec2(.25,.75))-.3535:sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
void main(){float r=length(u),k;
 if(G<.5){k=pow(max(1.-r,0.),2.2);s=vec4(C.rgb*k*C.a,0.);return;}
 float w=.06;
 if(G<1.5)k=1.-smoothstep(-w,w,coeur(u*vec2(.9,.9)+vec2(0,.42)));
 else if(G<2.5){vec2 a=abs(u);k=1.-smoothstep(-w,w,max(a.x*a.y*9.+max(a.x,a.y)-.85,0.));}
 else if(G<3.5){float t=length((u-vec2(-.25,-.55))/vec2(1.25,.9))-.3;float b=max(abs(u.x-.08)-.055,max(-.55-u.y,u.y-.72));float f=max(abs(u.x-.28)-.26,abs(u.y-.58+.35*(u.x-.08))-.11);k=1.-smoothstep(-w,w,min(t,min(b,f)));}
 else if(G<4.5){vec2 q=abs(u);float z=min(min(max(q.x-.55,abs(u.y-.6)-.1),max(q.x-.55,abs(u.y+.6)-.1)),max(abs(u.x-u.y*.92)*.72-.1,q.y-.66));k=1.-smoothstep(-w,w,z);}
 else k=1.-smoothstep(1.-w*2.,1.,r);
 s=vec4(C.rgb,1.)*k*C.a;}`;

/** L'ombre de toute la maison de poupée sur la page. */
export const FS_POSE = `#version 300 es
precision highp float;in vec2 u;out vec4 s;uniform vec4 teinte;uniform vec2 dem;void main(){vec2 q=abs((u-.5)*2.)*(dem+2.2)-dem;float d=length(max(q,0.))+min(max(q.x,q.y),0.);float k=pow(1.-clamp((d+.5)/2.6,0.,1.),2.);s=vec4(teinte.rgb,1.)*teinte.a*k;}`;
export const VS_POSE = `#version 300 es
uniform mat4 VP,M;out vec2 u;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);u=q;gl_Position=VP*M*vec4(q-.5,0,1);}`;

/** Les figurines : la même forme animée que dans les jeux (src/components/jeux/plein-jour/figurines.ts), éclairée par les lampes de la pièce. */
export const VS_FIGURINE = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 n;layout(location=2)in vec4 c;layout(location=3)in vec4 l0;layout(location=4)in vec4 l1;layout(location=5)in vec2 l2;
uniform float echelle,portee,pied,cou,hanche,tete,corps,jA,jB,ecrase,regard,taille,larg;uniform vec2 prof;
uniform mat4 VP;uniform mat3 rot;uniform vec3 pos,L[9];
out vec3 N,D,W;out vec4 C;out float V,J;
vec3 pivot(vec3 q,float a){float y=q.y-hanche,cs=cos(a),sn=sin(a);return vec3(q.x,hanche+q.z*sn+y*cs,q.z*cs-y*sn);}
vec3 pivotN(vec3 q,float a){float cs=cos(a),sn=sin(a);return vec3(q.x,q.z*sn+q.y*cs,q.z*cs-q.y*sn);}
void main(){
 vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);o=normalize(o);
 vec3 q=p*echelle;
 float wl=(1.-smoothstep(hanche-.1,hanche+.02,q.y))*(1.-smoothstep(larg,larg+.1,abs(q.x)))*smoothstep(prof.x-.08,prof.x,q.z)*(1.-smoothstep(prof.y,prof.y+.08,q.z));
 float wA=wl*smoothstep(-.03,.05,q.x),wB=wl*(1.-smoothstep(-.05,.03,q.x));
 q+=(pivot(q,-jA)-q)*wA+(pivot(q,-jB)-q)*wB;o+=(pivotN(o,-jA)-o)*wA+(pivotN(o,-jB)-o)*wB;
 float wt=smoothstep(cou-.05,cou+.05,q.y),nc=pied+(cou-pied)*corps;
 vec3 b=vec3(q.x*corps,pied+(q.y-pied)*corps,q.z*corps);
 float sr=sin(regard),kr=cos(regard);vec3 hq=vec3(q.x*kr+q.z*sr,q.y,-q.x*sr+q.z*kr);
 vec3 h=vec3(hq.x*tete,nc+(hq.y-cou)*tete,hq.z*tete);
 q=mix(b,h,wt);q.y-=pied;
 q.y*=1.+ecrase;q.xz*=1.-ecrase*.5;
 W=pos+rot*(q*taille);N=rot*o;
 C=vec4(c.rgb*c.rgb,c.a*2.);
 float hh[9]=float[9](l0.x,l0.y,l0.z,l0.w,l1.x,l1.y,l1.z,l1.w,l2.x);J=l2.y;D=vec3(0);for(int i=0;i<9;i++)D+=hh[i]*portee*L[i];V=clamp(l0.x*portee*3.5449,0.,1.);
 gl_Position=VP*vec4(W,1);
}`;
export const FS_FIGURINE = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 N,D,W;in vec4 C;in float V,J;uniform float ombre,choisi,fantome;out vec4 s;
${FIN}${ENV}${AIR}
void main(){if(ombre>0.){s=vec4(1);return;}
 if(J<0.)discard;
 vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(W-oeil);float g=C.a,f=.04+.96*pow(clamp(1.+dot(v,n),0.,1.),5.);vec3 c;float m=step(1.0001,g),b=m>0.?g-1.:g;
 if(g>1.)c=C.rgb*env(reflect(v,n),2.-g)*mix(.3,1.,V);
 else{f*=mix(.35,1.,g);c=C.rgb*max(gl_FrontFacing?D:vec3(1.),0.)*(1.-f)+f*env(reflect(v,n),(1.-g)*.55)*V;}
 c*=.64*mix(sombre,clair,aLOmbre(W,n));
 c+=lampes(W,n,v,b,C.rgb*(1.-m)*V,mix(vec3(.05*b),C.rgb,m)*V);
 c+=choisi*vec3(1.,.82,.35)*.9*pow(clamp(1.+dot(v,n),0.,1.),2.5);
 vec3 q=fin(c);if(!gl_FrontFacing)q*=.92;s=vec4(q,1.)*(1.-fantome);}`;
