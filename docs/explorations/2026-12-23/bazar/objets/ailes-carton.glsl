// Ailes d'ange en carton ondulé, découpées au cutter, tenues par des ficelles. Sur le carton, les flèches « haut » du colis d'origine.
const float TOLERANCE=.04; // ondulations très fines : un maillage un peu plus lâche suffit
float plume(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 q=p-a,e=b-a;float t=clamp(dot(q,e)/dot(e,e),0.,1.);return length(q-e*t)-mix(r1,r2,t);}
// Une épaisseur de carton : deux feuilles lisses, et entre elles l'ondulation, en retrait.
void carton(inout H h,float d,vec3 w,float e,int lisse,int onde){float z=abs(w.z),u=(w.x*.8+w.y)*50.;
 float o=abs(w.z-(e-.012)*sin(u))-.0085,creux=max(max(z-e+.011,-d-.013),-max(o,z-e)*.5);U(h,smax(plaque(d,z,e+.011,.008),-creux,.003)*.7,lisse);
 U(h,max(max(d+.0125,-d-.03),z-e+.004)*.85,onde);}
void aile(inout H h,vec3 w,int n){
 float d=plume(w.xy,vec2(0),vec2(.36,.34),.085,.13);
 d=min(d,plume(w.xy,vec2(.36,.34),vec2(.88,.5),.13,.07));d=min(d,plume(w.xy,vec2(.36,.3),vec2(.9,.27),.13,.075));d=min(d,plume(w.xy,vec2(.3,.22),vec2(.8,.06),.13,.075));d=min(d,plume(w.xy,vec2(.22,.14),vec2(.62,-.11),.12,.075));d=min(d,plume(w.xy,vec2(.08,.02),vec2(.4,-.2),.1,.07));
 carton(h,d,w,.026,n,n+1);
 float k=plume(w.xy,vec2(.02,.02),vec2(.34,.34),.06,.09);k=min(k,plume(w.xy,vec2(.34,.34),vec2(.6,.38),.09,.06));k=min(k,plume(w.xy,vec2(.3,.27),vec2(.57,.23),.09,.06));k=min(k,plume(w.xy,vec2(.2,.17),vec2(.43,.07),.09,.06));k=min(k,plume(w.xy,vec2(.08,.05),vec2(.26,-.06),.07,.055));
 carton(h,k,w,.062,n,n+1);}
H map(vec3 p){H h=H(1e3,0);
 for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 w=vec3(p.x*s,p.yz)-vec3(.09,.78,-.37);w.xz=rot(-.42)*w.xz;w.yz=rot(.08)*w.yz;int n=i==0?11:21;aile(h,w,n);
  // flèches « haut », sur les deux faces
  vec2 f=w.xy-vec2(.335,.3);f.x*=s;f.x=abs(f.x)-.045;float a=min(seg(f,vec2(0,-.045),vec2(0,.05),.011),min(seg(f,vec2(0,.055),vec2(-.024,.025),.011),seg(f,vec2(0,.055),vec2(.024,.025),.011)));a=min(a,seg(f,vec2(-.07,-.085),vec2(.02,-.085),.011));U(h,plaque(a,abs(w.z)-.074,.01,.005),n+2);}
 // plaque du dos, ruban adhésif et nœud
 vec3 b=p-vec3(0,.8,-.315);U(h,box(b,vec3(.13,.16,.024),.02),1);
 // bretelles de ficelle autour des épaules
 vec3 q=vec3(abs(p.x),p.yz);vec3 e=q-vec3(.2-.28*(q.y-.83),.83,-.015);e.xz=rot(-.12)*e.xz;float v=length(e.yz/vec2(.225,.285));float bo=length(vec2((v-1.)*.25,e.x));float tw=.004*sin(atan(e.y,e.z)*30.+atan(e.x,(v-1.)*.25)*2.);U(h,(bo-.021-tw)*.75,2);
 for(int i=0;i<2;i++){vec3 t=p-vec3(0,.83,-.462);t.xy=rot(i==0?.55:-.55)*t.xy;t.z+=.45*(sqrt(p.x*p.x+.003)-.05)+(i==0?.0:.012)-.012;U(h,box(t,vec3(.2,.045,.013),.01)*.8,3);}
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.12;if(m==1||m==11||m==21)return vec3(.52,.31,.145);if(m==12||m==22)return vec3(.2,.105,.045);if(m==13||m==23){g=.2;return vec3(.045,.028,.02);}if(m==2){g=.15;return vec3(.8,.7,.5);}if(m==3){g=1.45;return vec3(.6,.62,.65);}return vec3(1);}
