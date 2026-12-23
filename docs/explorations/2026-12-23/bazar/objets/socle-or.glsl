// Socle : un podium doré à gradins, une étoile en façade.
H map(vec3 p){H h=H(1e3,0);float r=length(p.xz);
 // gradins : or, velours rouge, or
 U(h,plaque(r-.95,p.y-.06,.06,.03),1);
 U(h,plaque(r-.8,p.y-.16,.12,.02),2);
 U(h,plaque(r-.85,p.y-.27,.05,.03),1);
 // le dessus : un tapis rouge cerné d'un jonc
 U(h,plaque(r-.7,p.y-.31,.03,.015),3);U(h,length(vec2(r-.725,p.y-.322))-.024,4);
 U(h,length(vec2(r-.9,p.y-.12))-.018,4);
 // perles d'or tout autour
 vec3 q=ronde(p,20.);if(q.y<.3)U(h,length(q-vec3(0,.175,.805))-.046,4);
 // l'étoile en façade
 vec3 s=p-vec3(0,.235,.93);s.yz=rot(-.15)*s.yz;float e=etoile(s.xy,.235,.54);U(h,plaque(e-.035,s.z,.05,.025),3);U(h,(length(vec2(max(e+.06,0.),(s.z-.03)*.8))-.085)*.85,5);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.6;
 if(m==1){g=1.72;return vec3(1.,.52,.1);}if(m==2){g=.5;return vec3(.55,.02,.04);}if(m==3){g=.35;return vec3(.7,.025,.045);}
 if(m==4){g=1.85;return vec3(1.,.62,.18);}if(m==5){g=1.;return vec3(1.,.44,.012);}return vec3(1);}
