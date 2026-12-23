// Casquette à hélice : six quartiers bombés de trois couleurs, une visière, et l'hélice (pièce 1) qui tourne.
float quartier(vec3 c,float dome,float tour){vec3 r=ronde(vec3(rot(tour)*c.xz,c.y).xzy,2.);return smax(dome,abs(r.x)*.866-r.z*.5+.006,.022);}
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.655,-.03);
 float d=smax(ell(c,vec3(.525,.375,.525)),-c.y-.005,.03);
 U(h,d+.016,4);U(h,quartier(c,d,0.),1);U(h,quartier(c,d,1.0472),2);U(h,quartier(c,d,2.0944),3);
 // bourdalou et visière
 U(h,length(vec2(length(c.xz)-.512,(c.y-.012)*.75))-.03,4);
 vec3 v=c-vec3(0,.012,.4);v.y+=.3*v.x*v.x+.2*v.z*v.z+.16*v.z;float vi=(length(v.xz/vec2(.4,.36))-1.)*.36;U(h,smax(smax(vi,abs(v.y)-.024,.03),-v.z-.05,.02)*.8,2);U(h,smax(length(vec2(vi+.004,v.y))-.03,-v.z-.02,.02)*.8,4);
 // bouton et axe
 U(h,smax(ell(c-vec3(0,.375,0),vec3(.085,.055,.085)),-1.,.01),4);U(h,cap(c,vec3(0,.38,0),vec3(0,.5,0),.022),5);
 // hélice à deux pales vrillées
 vec3 e=c-vec3(0,.5,0);float s=e.x<0.?-1.:1.;vec3 w=vec3(abs(e.x),e.y,e.z*s);w.yz=rot(.62-.5*w.x)*w.yz;
 U(h,smin(ell(w-vec3(.25,0,0),vec3(.2,.026,.095)),cap(w,vec3(0),vec3(.12,0,0),.022),.04)*.8,11);
 U(h,ell(e,vec3(.055,.05,.055)),12);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;
 if(m==1)return vec3(.78,.035,.03);if(m==2)return vec3(.92,.55,.02);if(m==3)return vec3(.02,.2,.68);if(m==4){return vec3(.015,.06,.24);}if(m==5){g=1.7;return vec3(.7,.7,.72);}
 if(m==11){g=.9;return vec3(.8,.03,.03);}if(m==12){g=.9;return vec3(.95,.6,.03);}return vec3(1);}
