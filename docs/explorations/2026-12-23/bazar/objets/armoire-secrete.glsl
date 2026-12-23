// L'armoire secrète : la bibliothèque tourne sur elle-même (pièce 1) et cache un trésor ; un livre dépasse (pièce 2).
const float OUV=.6;
// Une rangée de livres entre deux planches, tailles et couleurs variées.
void livres(inout H h,vec3 p,float n){
 float w=.14,i=clamp(floor(p.x/w+.5),-3.,3.),s=fract(sin(i*7.3+n*13.7)*43.7),ha=.17+.05*s;if(n>1.5&&i>1.5)i=1.;if(n>.5&&n<1.5&&i==0.)i=p.x<0.?-1.:1.;s=fract(sin(i*7.3+n*13.7)*43.7);ha=.17+.05*s;
 vec3 q=p-vec3(i*w,ha,.0);float pr=.1+.03*fract(s*7.),d=box(q,vec3(.06,ha,pr),.022);int k=int(mod(i*2.+n*3.+floor(s*3.)+12.,4.));U(h,d*.8,k==0?12:k==1?13:k==2?14:15);
 U(h,max(abs(q.y-ha*.45)-.02,box(q,vec3(.066,ha,pr+.008),.022))*.8,16);}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);
 // le bâti fixe : montants, corniche, socle ; ouvert derrière, pour que la lumière atteigne le verso
 U(h,box(vec3(q.x-.86,p.y-1.05,p.z),vec3(.075,1.,.36),.035),1);U(h,box(p-vec3(0,.075,0),vec3(.98,.075,.45),.035),2);
 U(h,box(p-vec3(0,2.07,0),vec3(.99,.065,.46),.035),2);U(h,box(p-vec3(0,2.17,0),vec3(.78,.06,.34),.04),1);
 // au fronton : un œil doré dans un losange
 vec3 z=p-vec3(0,2.13,.45);U(h,plaque((abs(z.x)*.6+abs(z.y)-.115)*.8,z.z,.035,.02),4);U(h,ell(z-vec3(0,0,.03),vec3(.08,.05,.03)),5);U(h,ell(z-vec3(0,0,.055),vec3(.026,.04,.015)),6);
 // la bibliothèque tournante, autour de son axe central
 vec3 d=p-vec3(0,0,.0);d.xz=rot(OUV)*d.xz;vec3 k=vec3(abs(d.x),d.yz);
 float bo=max(k.x-.7,max(abs(d.y-1.08)-.93,abs(d.z)-.3));if(bo>.25){U(h,bo-.05,11);return h;}{
 U(h,box(vec3(k.x-.62,d.y-1.08,d.z-.04),vec3(.05,.9,.17),.025),11);U(h,box(d-vec3(0,1.08,-.08),vec3(.64,.89,.03),.02),17);
 float y=clamp(floor((d.y-.18)/.6+.5),0.,3.);U(h,box(d-vec3(0,.215+y*.577,.04),vec3(.64,.035,.175),.022),11);
 vec3 s=d-vec3(0,0,.07);if(d.y<.8)livres(h,s-vec3(0,.25,0),0.);else if(d.y<1.4)livres(h,s-vec3(0,.827,0),1.);else livres(h,s-vec3(0,1.404,0),2.);
 // un crâne-bibelot sur la planche du haut
 vec3 b=d-vec3(.4,1.53,.09);U(h,smin(ell(b-vec3(0,.06,0),vec3(.13,.12,.12)),box(b-vec3(0,-.06,.03),vec3(.07,.055,.06),.03),.05),18);U(h,ell(vec3(abs(b.x)-.052,b.y-.04,b.z-.105),vec3(.034,.04,.03)),19);
 // au verso : velours rouge, la grosse pièce Minax et quatre gemmes
 vec3 v=vec3(-d.x,d.y-1.08,-d.z-.11);U(h,box(v,vec3(.56,.8,.03),.02),12);float r=length(v.xy);U(h,plaque(r-.36,v.z-.04,.04,.02),16);U(h,length(vec2(r-.36,v.z-.07))-.035,16);
 vec2 mq=vec2(abs(v.x),v.y);U(h,plaque(min(seg(mq,vec2(.14,-.14),vec2(.14,.14),.045),seg(mq,vec2(.14,.14),vec2(0,-.03),.045)),v.z-.09,.03,.015),12);U(h,ell(vec3(k.x-.36,abs(v.y)-.6,v.z-.04),vec3(.09,.09,.06)),13);}
 // le livre qui dépasse, pièce 2 : doré, une étoile au dos
 vec3 g=d-vec3(0,1.04,.17);U(h,box(g,vec3(.068,.19,.16),.028),21);U(h,plaque(etoile(g.xy-vec2(0,.05),.045,.52)-.01,g.z-.16,.02,.01),22);U(h,box(g-vec3(0,-.11,0),vec3(.075,.02,.167),.018),22);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.6;
 if(m==1){return vec3(.3,.1,.03);}if(m==2){return vec3(.17,.05,.018);}if(m==4){g=1.7;return vec3(1.,.58,.15);}if(m==5){return vec3(1.,.8,.15);}if(m==6){return vec3(.01,.01,.02);}
 if(m==11){return vec3(.42,.15,.045);}if(m==17){return vec3(.14,.04,.016);}
 if(m==12){return vec3(.7,.04,.05);}if(m==13){return vec3(.03,.33,.3);}if(m==14){return vec3(.05,.13,.5);}if(m==15){return vec3(.85,.72,.48);}if(m==16){g=.9;return vec3(1.,.5,.04);}
 if(m==18){return vec3(.9,.86,.74);}if(m==19){return vec3(.02,.015,.02);}if(m==21){g=1.;return vec3(1.,.42,.01);}if(m==22){return vec3(.75,.03,.05);}return vec3(1);}
