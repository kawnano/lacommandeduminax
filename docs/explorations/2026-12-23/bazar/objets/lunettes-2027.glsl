// Lunettes du Nouvel An : 2027 en gros chiffres dorés, un œil dans le 0, l'autre dans le 2.
float branche(vec3 q,vec3 a,float r){return min(cap(q,a,vec3(.515,1.435,.02),r),rc(q,vec3(.515,1.435,.02),vec3(.505,1.33,-.13),r,r*1.25));}
// Trait rond le long d'un arc : centre c, rayon r, de l'angle a0 à a1 (sens direct).
float arc(vec2 p,vec2 c,float r,float a0,float a1){vec2 q=p-c;float m=(a0+a1)*.5,w=(a1-a0)*.5;float a=atan(q.y,q.x)-m;a=mod(a+3.14159265,6.2831853)-3.14159265;if(abs(a)<w)return abs(length(q)-r);return min(length(q-r*vec2(cos(a0),sin(a0))),length(q-r*vec2(cos(a1),sin(a1))));}
float deux(vec2 p){float d=arc(p,vec2(0,.075),.095,-.55,2.95);d=min(d,seg(p,vec2(.081,.025),vec2(-.095,-.165),0.));return min(d,seg(p,vec2(-.095,-.165),vec2(.1,-.165),0.));}
float zero(vec2 p){p.y-=clamp(p.y,-.06,.06);return abs(length(p)-.11);}
float sept(vec2 p){return min(seg(p,vec2(-.1,.165),vec2(.1,.165),0.),seg(p,vec2(.1,.165),vec2(-.03,-.165),0.));}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz);vec3 s=(p-vec3(0,1.385,.52))/.9;s.z+=.36*s.x*s.x;
 float d=min(min(deux(s.xy-vec2(-.485,0)),zero(s.xy-vec2(-.18,0))),min(deux(s.xy-vec2(.185,0)),sept(s.xy-vec2(.5,0))));
 U(h,plaque(d-.052,s.z+.022,.017,.012)*.68,2);U(h,(length(vec2(max(d-.012,0.),max(abs(s.z-.012)-.012,0.)))-.026)*.68,1);
 U(h,min(cap(s,vec3(-.09,.11,-.035),vec3(.12,.11,-.035),.02),cap(s,vec3(.25,.165,-.03),vec3(.42,.165,-.03),.02))*.68,2);U(h,cap(s,vec3(-.4,-.0,-.03),vec3(-.28,-.0,-.03),.02)*.68,2);
 U(h,branche(q,vec3(.49,1.43,.4),.024),2);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.6;if(m==1){g=1.82;return vec3(1.,.64,.16);}if(m==2)return vec3(.025,.02,.12);return vec3(1);}
