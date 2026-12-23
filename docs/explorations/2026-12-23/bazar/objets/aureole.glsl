// Auréole : un anneau d'or qui flotte au-dessus du crâne (pièce 1), et trois étoiles qui tournent autour (pièce 2).
float astre(vec3 p,float r){vec2 a=abs(p.xy);float d=length(max(a-vec2(0),0.))-r;d=max(d,(pow(a.x+.0001,.62)+pow(a.y+.0001,.62)-pow(r,.62))*.28);return max(d-.004,abs(p.z)-.034+.16*length(a))*.6;}
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,2.17,-.03),k=c;k.xy=rot(-.1)*k.xy;k.yz=rot(.08)*k.yz;
 float r=length(k.xz);U(h,length(vec2(r-.36,k.y))-.052,11);U(h,length(vec2(r-.36,k.y-.045))-.02,12);
 vec3 u=k;u.xz=rot(.5)*u.xz;u=ronde(u,3.);U(h,astre(u-vec3(0,.02,.57),.14),21);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==11){g=1.1;return vec3(.95,.5,.06);}if(m==12){g=.9;return vec3(1.,.72,.24);}if(m==21){g=1.;return vec3(.95,.52,.06);}return vec3(1);}
