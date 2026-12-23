// Outils communs aux objets du Bazar, en plus de ceux de moteur.html (ell, cap, rc, tor, box, smin, smax, rot, U, pose, os, anneau, yeux, sourire, boule, bottines).
// Le visage d'un compagnon en pièces séparées : les yeux seuls (ils clignent), la bouche et les joues avec la tête.
void minois(inout H h,vec3 p,float peau,int noir,int blanc,int bouche,int joue){yeux(h,p,.2,.985,.415,1.4,noir,blanc);U(h,sourire(p,peau,vec2(0,.9),.075,.015,.02),bouche);vec3 q=vec3(abs(p.x),p.yz);U(h,max(pose(peau,length((q.xy-vec2(.335,.87))/vec2(1.25,1.))-.052,.004),-p.z),joue);}
// Une étoile à cinq branches, à plat (r : pointe, f : creux de 0 à 1).
float etoile(vec2 p,float r,float f){const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=f*vec2(.587785252,.809016994)-vec2(0,1);float t=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*t)*sign(p.y*ba.x-p.x*ba.y);}
// Un cœur à plat, pointe en bas, haut d'environ 1.
float coeur(vec2 p){p.x=abs(p.x);p.y+=.5;if(p.y+p.x>1.)return length(p-vec2(.25,.75))-.35355;vec2 a=p-vec2(0,1.),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
// Une forme plate (distance d dans son plan) qui prend de l'épaisseur, bords ronds.
float plaque(float d,float z,float e,float r){vec2 w=vec2(d+r,abs(z)-e+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
// Répète n fois autour de l'axe vertical ; rend le point ramené devant (z > 0).
vec3 ronde(vec3 p,float n){float s=6.2831853/n,a=atan(p.x,p.z);a=mod(a+s*.5,s)-s*.5;float r=length(p.xz);return vec3(r*sin(a),p.y,r*cos(a));}
