// Le champagne du décor du Nouvel An : un seau à glace en métal, la bouteille penchée, des glaçons.
H map(vec3 p){H h=H(1e3,0);
 // le seau : un cône évidé, un bourrelet en haut, deux anneaux
 float s=rc(p,vec3(0,0,0),vec3(0,.78,0),.36,.46);s=smax(s,-rc(p,vec3(0,.08,0),vec3(0,.9,0),.32,.42),.01);s=smax(s,p.y-.78,.01);s=smax(s,-p.y,.005);
 U(h,s,1);U(h,tor(p-vec3(0,.78,0),.445,.03),1);U(h,tor(p-vec3(0,.12,0),.37,.018),1);
 vec3 q=vec3(abs(p.x),p.yz);U(h,tor((q-vec3(.47,.6,0)).yxz,.06,.014),1);
 // la glace qui dépasse
 for(int i=0;i<6;i++){float a=float(i)*1.05+.3;vec3 c=vec3(sin(a)*.25,.76+.03*sin(a*3.),cos(a)*.25);vec3 g=p-c;g.xz=rot(a)*g.xz;g.xy=rot(.4*sin(a*2.))*g.xy;U(h,box(g,vec3(.07,.06,.07),.025),4);}
 // la bouteille, penchée dans le seau
 vec3 b=p-vec3(-.05,.3,-.02);b.xy=rot(-.32)*b.xy;
 float corps=smin(rc(b,vec3(0,0,0),vec3(0,.95,0),.17,.17),rc(b,vec3(0,.95,0),vec3(0,1.3,0),.17,.065),.12);corps=smin(corps,rc(b,vec3(0,1.25,0),vec3(0,1.62,0),.065,.06),.03);
 U(h,corps,2);
 // la feuille dorée du goulot, l'étiquette
 U(h,smax(rc(b,vec3(0,1.3,0),vec3(0,1.66,0),.078,.07),1.3-b.y,.01),3);U(h,tor(b-vec3(0,1.3,0),.075,.012),3);
 U(h,smax(length(b.xz)-.175,abs(b.y-.75)-.15,.01),5);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;
 if(m==1){g=1.15;return vec3(.86,.87,.9);}
 if(m==2){g=.85;return vec3(.04,.16,.08);}
 if(m==3){g=1.25;return vec3(.97,.76,.3);}
 if(m==4){g=.9;return vec3(.88,.95,1.);}
 if(m==5){g=.3;return mix(vec3(.96,.92,.82),vec3(.75,.12,.1),step(.82,fract(p.y*6.+.4)));}
 return vec3(.5);}
