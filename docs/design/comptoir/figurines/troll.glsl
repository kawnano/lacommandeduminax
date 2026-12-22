// Troll, le troll du monte-charge de la tour du Roi gobelin (La lucarne). Pas un membre : un personnage du jeu.
// Tenue de machiniste : épaulière de cuir cloutée, bandoulière qui fait le tour du torse, large ceinture à boucle, trousseau de clés, pagne de peau rapiécé, bracelets de force.
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // gros pieds nus, bandes de toile aux chevilles
 float ja=cap(q,vec3(.2,.14,0),vec3(.19,.42,0),.12);float jb=ja;ja=smin(ja,ell(q-vec3(.22,.08,.08),vec3(.16,.09,.23)),.06);for(int i=0;i<3;i++)ja=smin(ja,length(q-vec3(.14+.075*float(i),.07,.3-.025*float(i)))-.055,.03);U(h,smax(ja,-p.y+.004,.02),1);
 for(int i=0;i<3;i++)U(h,ell(q-vec3(.14+.075*float(i),.085,.345-.025*float(i)),vec3(.03,.02,.018)),9);
 float bd=1e3;for(int i=0;i<3;i++){float k=float(i);bd=min(bd,length(vec2(max(jb-.004,0.),p.y-.2-.045*k-.12*(q.x-.2)*(k-1.)))-.027);}U(h,bd,14);
 // pagne de peau, bord déchiqueté, pièce cousue
 float an=atan(p.x,p.z);float pd=.31+.045*abs(fract(an*1.6)-.5)*2.+.02*sin(an*5.);float pa=rc(p,vec3(0,.36,0),vec3(0,.6,0),.385,.36)+.008*sin(an*14.);pa=smax(pa,max(pd-p.y,p.y-.62),.025);U(h,pa,4);
 vec2 pc=p.xy-vec2(-.17,.43);pc=rot(.18)*pc;float pq=max(abs(pc.x)-.075,abs(pc.y)-.06);U(h,smax(pose(pa,pq,.014),.05-p.z,.01),15);
 float cu=1e3;for(int i=0;i<3;i++){float k=float(i)-1.;cu=min(cu,min(max(abs(pc.x-k*.045)-.007,abs(abs(pc.y)-.06)-.02),max(abs(pc.y-k*.036)-.007,abs(abs(pc.x)-.075)-.02)));}U(h,smax(pose(pa,cu,.024),.05-p.z,.01),14);
 // gros ventre
 float ve=smin(rc(p,vec3(0,.62,0),vec3(0,.95,0),.37,.33),ell(p-vec3(0,.68,.1),vec3(.36,.3,.32)),.1);ve=smax(ve,.55-p.y,.03);float to=smin(ve,ell(q-vec3(.36,.95,0),vec3(.2,.17,.2)),.08);U(h,to,1);
 U(h,ell(p-vec3(0,.76,.418),vec3(.026,.03,.012)),16);
 // large ceinture de cuir, boucle dorée
 float ce=min(ve,pa),cy=p.y-.595;U(h,pose(ce,abs(cy)-.06,.045),7);U(h,pose(ce,abs(abs(cy)-.046)-.007,.053),17);
 vec3 bo=p-vec3(0,.595,.455);U(h,smax(length(bo.xy)-.088,abs(bo.z)-.028,.02),10);U(h,length(vec2(length(bo.xy)-.074,bo.z-.026))-.017,10);
 vec3 cr=bo-vec3(0,0,.03);U(h,min(ell(cr-vec3(0,.012,0),vec3(.042,.036,.022)),box(cr-vec3(0,-.026,0),vec3(.022,.018,.014),.008)),17);U(h,length(vec3(abs(cr.x),cr.yz)-vec3(.016,.012,.02))-.011,16);
 // bandoulière : elle passe sur l'épaule et fait tout le tour
 float ob=dot(p.xy-vec2(-.03,.8),normalize(vec2(1,1.15)));U(h,smax(pose(to,abs(ob)-.045,.03),.6-p.y,.02),7);U(h,smax(pose(to,abs(abs(ob)-.034)-.006,.037),.62-p.y,.01),17);
 // épaulière : trois plaques de cuir et des pointes
 vec3 e=p-vec3(-.41,.94,0);e.xy=rot(.62)*e.xy;float eb=ell(e,vec3(.235,.21,.24));U(h,smax(abs(eb)-.016,-e.y+.06,.02),7);U(h,smax(abs(eb-.022)-.016,-e.y+.125,.02),17);U(h,smax(abs(eb)-.026,abs(e.y-.055)-.016,.012),10);
 for(int i=0;i<3;i++){float k=float(i)-1.;vec3 d=normalize(vec3(-.15,1.,.75*k));U(h,rc(e,d*.2,d*.33,.042,.008),9);}
 // trousseau de clés à la ceinture
 vec3 k=p-vec3(.27,.5,.37);k.xz=rot(-.62)*k.xz;U(h,tor(k.xzy,.05,.011),10);for(int i=0;i<2;i++){vec3 c=k-vec3(0,-.045,.012);c.xy=rot(.35-.7*float(i))*c.xy;U(h,min(min(cap(c,vec3(0,-.02,0),vec3(0,-.13,0),.012),tor((c-vec3(0,-.015,0)).xzy,.022,.01)),box(c-vec3(.02,-.12,0),vec3(.022,.016,.009),.004)),10);}
 // longs bras épais, gros poings, bracelets de force
 U(h,os(q,vec3(.4,.93,0),vec3(.58,.66,.04),vec3(.56,.42,.15),.14,.13,.12),1);float pg=ell(q-vec3(.56,.34,.18),vec3(.14,.13,.14));for(int i=0;i<3;i++)pg=smin(pg,ell(q-vec3(.5+.06*float(i),.27,.27),vec3(.04,.06,.045)),.025);U(h,pg,1);
 vec3 a=q-vec3(.58,.66,.04),ad=vec3(-.077,-.905,.42);float al=dot(a,ad),ar=length(a-al*ad)-.125;U(h,smax(ar-.022,abs(al-.15)-.075,.02),7);U(h,smax(ar-.03,abs(abs(al-.15)-.06)-.011,.01),10);
 U(h,smax(length(vec2(ar-.02,mod(al-.15+.02,.04)-.02))-.012,max(abs(al-.15)-.04,.06-dot(a-al*ad,vec3(.3,.3,1.))),.008),17);
 //@tete
 // grosse tête, mâchoire avancée, crocs, gros nez
 float te=ell(p-vec3(0,1.32,0),vec3(.48,.43,.43));te=smin(te,ell(p-vec3(0,1.12,.12),vec3(.4,.2,.32)),.12);U(h,te,1);
 vec3 o=q-vec3(.47,1.36,-.03);o.xy=rot(.25)*o.xy;U(h,ell(o,vec3(.07,.13,.09)),1);
 U(h,rc(p,vec3(0,1.42,.4),vec3(0,1.28,.55),.07,.1),1);U(h,ell(q-vec3(.06,1.26,.56),vec3(.05,.045,.045)),1);
 yeux(h,p,.15,1.42,.39,.75,11,12);U(h,rc(q,vec3(.04,1.53,.43),vec3(.27,1.5,.37),.05,.03),2);
 U(h,sourire(p,te,vec2(0,1.13),.19,.016,.06),13);
 U(h,rc(q,vec3(.15,1.08,.43),vec3(.17,1.2,.43),.032,.01),9);
 // touffe sur le crâne et anneau à l'oreille
 float tf=1e3;for(int i=0;i<5;i++){float a=float(i-2)*.22;tf=min(tf,rc(p,vec3(0,1.72,-.02),vec3(sin(a)*.18,1.92+.03*cos(a*3.),-.05),.05,.012));}U(h,tf,2);
 U(h,tor((q-vec3(.52,1.24,0)).yxz,.04,.011),10);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;
 if(m==1){g=.3;return vec3(.34,.43,.26);}if(m==2){g=.3;return vec3(.12,.08,.06);}if(m==4){g=.15;return vec3(.42,.27,.13);}if(m==7){g=.45;return vec3(.17,.07,.03);}if(m==14){g=.15;return vec3(.72,.62,.44);}if(m==15){g=.15;return vec3(.5,.13,.07);}if(m==16)return vec3(.12,.15,.08);if(m==17){g=.4;return vec3(.42,.2,.075);}
 if(m==9){g=.5;return vec3(.85,.82,.7);}if(m==10){g=1.;return vec3(.7,.5,.12);}
 if(m==13)return vec3(.12,.05,.04);g=1.;if(m==12)return vec3(.95);return vec3(.008);}
