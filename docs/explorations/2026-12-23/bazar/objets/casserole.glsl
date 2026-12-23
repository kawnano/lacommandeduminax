// La casserole du Chevalier, version adulte : cul en l'air, manche derrière. Il restait des spaghettis au fond.
H map(vec3 p){H h=H(1e3,0);vec3 k=p-vec3(0,1.64,-.03);k.xy=rot(-.08)*k.xy;k.yz=rot(-.06)*k.yz;float r=length(k.xz);
 float d=smax(r-.52,abs(k.y-.18)-.2,.055);d=smax(d,-smax(r-.485,k.y-.08,.03),.012);U(h,d,1);U(h,length(vec2(r-.528,k.y+.012))-.028,1);
 U(h,length(vec2(r-.35,k.y-.386))-.02,5);U(h,smax(r-.12,abs(k.y-.385)-.022,.014),5);
 // manche : l'attache rivetée, puis le bois noir et son œillet
 vec3 e=normalize(vec3(-.93,.16,-.32)),o=vec3(-.47,.2,-.17);float t=dot(k-o,e);
 U(h,rc(k,o,o+e*.17,.052,.04),1);float m=rc(k,o+e*.17,o+e*.6,.05,.068);m=smax(m,-(length(vec2(dot(k-o-e*.57,normalize(cross(e,vec3(0,1,0)))),t-.57))-.026),.012);U(h,m,2);
 U(h,length(k-vec3(-.525,.21,-.09))-.026,3);U(h,length(k-vec3(-.45,.21,-.275))-.026,3);
 // spaghettis oubliés
 float s=1e3;s=min(s,min(cap(k,vec3(.33,.02,.37),vec3(.37,-.1,.4),.019),cap(k,vec3(.37,-.1,.4),vec3(.33,-.2,.42),.019)));
 s=min(s,min(cap(k,vec3(.4,.02,.3),vec3(.42,-.16,.33),.019),min(cap(k,vec3(.42,-.16,.33),vec3(.46,-.3,.27),.019),cap(k,vec3(.46,-.3,.27),vec3(.5,-.34,.22),.019))));
 s=min(s,min(cap(k,vec3(.46,.02,.2),vec3(.49,-.1,.23),.019),cap(k,vec3(.49,-.1,.23),vec3(.47,-.17,.27),.019)));U(h,s,4);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.6;if(m==1){g=1.78;return vec3(.66,.68,.72);}if(m==2){g=.75;return vec3(.022,.022,.026);}if(m==3){g=1.85;return vec3(.85,.86,.9);}if(m==4){g=.65;return vec3(.93,.62,.17);}if(m==5){g=1.7;return vec3(.5,.52,.56);}return vec3(1);}
