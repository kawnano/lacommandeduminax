// Socle : un coin de ring de catch. Tapis turquoise, jupe rouge, trois cordes et leurs poteaux.
H map(vec3 p){H h=H(1e3,0);vec3 q=p;q.xz=rot(.7853982)*q.xz;
 // le coin est derrière : x et z négatifs dans le repère tourné
 float b=box(q-vec3(0,.13,0),vec3(.68,.13,.68),.04);U(h,b,1);
 U(h,box(q-vec3(0,.285,0),vec3(.7,.055,.7),.035),2);
 // le bourrelet clair du bord et le rond rouge au centre
 vec2 e=abs(q.xz)-.64;float ca=length(max(e,0.))+min(max(e.x,e.y),0.);U(h,length(vec2(ca-.03,q.y-.235))-.028,3);
 float r=length(p.xz);U(h,plaque(abs(r-.43)-.035,p.y-.335,.012,.008),3);
 // une étoile sur chaque pan de la jupe
 vec3 s=q.x>q.z?vec3(q.z,q.y,q.x):vec3(-q.x,q.y,q.z);U(h,plaque(etoile(s.xy-vec2(0,.118),.075,.5)-.012,s.z-.685,.022,.012),4);
 // trois poteaux
 for(int i=0;i<3;i++){vec3 c=q-(i==0?vec3(-.6,0,-.6):i==1?vec3(.6,0,-.6):vec3(-.6,0,.6));U(h,cap(c,vec3(0,.3,0),vec3(0,1.02,0),.052),i==0?1:5);U(h,ell(c-vec3(0,1.09,0),vec3(.085,.075,.085)),4);
  }
 // cordes : rouge, blanche, bleue
 for(int i=0;i<3;i++){float y=.5+.2*float(i);vec3 a=vec3(-.6,y,-.6);float co=min(cap(q,a,vec3(.6,y,-.6),.026),cap(q,a,vec3(-.6,y,.6),.026));U(h,co,i==0?6:i==1?3:1);}
 // le coussin du coin
 vec3 k=p-vec3(0,.72,-.76);U(h,box(k,vec3(.13,.27,.06),.05),6);U(h,box(k-vec3(0,0,.045),vec3(.075,.21,.04),.03),4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.6;
 if(m==1){return vec3(.8,.025,.035);}if(m==2){g=.35;return vec3(.08,.5,.5);}if(m==3){return vec3(.92,.9,.84);}if(m==4){g=.9;return vec3(1.,.5,.02);}
 if(m==5){g=.8;return vec3(.03,.035,.06);}if(m==6){return vec3(.02,.11,.62);}return vec3(1);}
