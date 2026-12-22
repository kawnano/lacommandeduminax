// Le sapin du décor de Noël : quatre étages de branches, de la neige posée, des boules, une étoile.
float etoile(vec2 p,float r,float rf){const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float etage(vec3 p,float y0,float y1,float r0,float r1){float a=atan(p.x,p.z);float d=smax(rc(p,vec3(0,y0,0),vec3(0,y1,0),r0,r1),y0+.02-p.y-.06*smoothstep(0.,r0,length(p.xz)),.05);float k=clamp((y1-p.y)/(y1-y0),0.,1.);return d+(.025*k+.008)*(.5+.5*sin(a*9.+p.y*7.))-.01*sin(a*37.)*k;}
H map(vec3 p){H h=H(1e3,0);
 // tronc et pot
 U(h,rc(p,vec3(0,0,0),vec3(0,.45,0),.13,.1),1);
 U(h,smax(rc(p,vec3(0,0,0),vec3(0,.3,0),.3,.36),-ell(p-vec3(0,.32,0),vec3(.3,.04,.3)),.02),5);U(h,tor(p-vec3(0,.28,0),.35,.035),6);
 // branches, en quatre étages, et la neige posée dessus
 float b=etage(p,.4,1.05,.82,.16);b=smin(b,etage(p,.82,1.45,.64,.12),.04);b=smin(b,etage(p,1.2,1.82,.47,.08),.04);b=smin(b,etage(p,1.55,2.2,.31,.03),.04);
 U(h,b*.8,2);
 float n=1e3;for(int i=0;i<4;i++){float fi=float(i),y0=.4+fi*.38-fi*fi*.01,y1=y0+.65-fi*.03,r0=.82-fi*.17-fi*fi*.003;
  vec3 c=p-vec3(0,y0+.06,0);float rr=r0*.96;float a=atan(c.x,c.z);
  float bord=length(vec2(length(c.xz)-rr*(1.-c.y*.0),c.y*1.6))-.06-.03*sin(a*7.+fi);n=min(n,smax(bord,-c.y-.01,.02));}
 U(h,n*.8,3);
 // les boules, réparties en spirale
 for(int i=0;i<16;i++){float fi=float(i),y=.55+fi*.098,r=mix(.78,.08,(y-.45)/1.75),a=fi*2.4;vec3 c=vec3(sin(a)*r,y-.05,cos(a)*r);U(h,length(p-c)-.065,7+i%3);}
 // l'étoile
 vec3 e=p-vec3(0,2.32,0);U(h,(max(etoile(e.xy,.17,.45),abs(e.z)-.035)-.025)*.9,10);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;
 if(m==1){g=.25;return vec3(.32,.19,.1);}
 if(m==2){g=.3;return mix(vec3(.04,.2,.09),vec3(.07,.32,.13),.5+.5*sin(p.y*23.+atan(p.x,p.z)*5.));}
 if(m==3){g=.2;return vec3(.95,.96,.98);}
 if(m==5){g=.35;return vec3(.62,.05,.04);}if(m==6){g=1.3;return vec3(.95,.72,.3);}
 if(m==7){g=1.15;return vec3(.85,.08,.06);}if(m==8){g=1.2;return vec3(.98,.75,.25);}if(m==9){g=1.15;return vec3(.15,.35,.9);}
 if(m==10){g=1.25;return vec3(1.,.78,.25);}
 return vec3(.5);}
