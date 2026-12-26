// « 2027 » en ballons de métal, comme les chiffres gonflés des fêtes : des tubes bien ronds, dorés et argentés,
// posés un peu de travers, chacun retenu par un fil à un petit poids.
float trait(vec3 p,vec2 a,vec2 b){return cap(p,vec3(a,0),vec3(b,0),.085);}
float chaine(vec3 p,vec2 q[8],int n){float d=1e3;for(int i=0;i<7;i++){if(i+1>=n)break;d=smin(d,trait(p,q[i],q[i+1]),.03);}return d;}
float deux(vec3 p){vec2 q[8]=vec2[8](vec2(-.24,.5),vec2(-.13,.64),vec2(.05,.68),vec2(.2,.6),vec2(.24,.44),vec2(.14,.27),vec2(-.24,-.02),vec2(.26,-.02));return chaine(p,q,8);}
float zero(vec3 p){vec2 e=p.xy-vec2(0,.33);float k=length(e/vec2(.22,.35));float d2=(k-1.)*.24;return length(vec2(d2,p.z))-.085;}
float sept(vec3 p){vec2 q[8]=vec2[8](vec2(-.24,.66),vec2(.25,.66),vec2(.08,.36),vec2(-.06,-.02),vec2(0),vec2(0),vec2(0),vec2(0));return chaine(p,q,4);}
void chiffre(inout H h,vec3 p,float x,float y,float pen,int c,int m){vec3 q=p-vec3(x,y,0);q.xy=rot(pen)*q.xy;
 float d=c==0?zero(q):c==7?sept(q):deux(q);U(h,d,m);}
H map(vec3 p){H h=H(1e3,0);
 float hy=.95;
 chiffre(h,p,-.84,hy+.06,.08,2,1);chiffre(h,p,-.28,hy+.16,-.05,0,2);chiffre(h,p,.28,hy+.1,.06,2,1);chiffre(h,p,.84,hy,-.09,7,2);
 // les fils, jusqu'au poids
 for(int i=0;i<4;i++){float x=-.84+float(i)*.56;U(h,cap(p,vec3(x*.2,.12,.05),vec3(x,hy+.02,0),.005),9);}
 U(h,smin(box(p-vec3(0,.06,.05),vec3(.1,.06,.1),.035),length(p-vec3(0,.15,.05))-.04,.04),3);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.4;
 if(m==1){g=1.22;return vec3(.98,.76,.3);}
 if(m==2){g=1.2;return vec3(.86,.88,.93);}
 if(m==3){g=1.25;return vec3(.85,.12,.1);}
 if(m==9){g=.3;return vec3(.95);}
 return vec3(.5);}
