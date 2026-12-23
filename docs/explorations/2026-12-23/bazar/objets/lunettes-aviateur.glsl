// Lunettes d'aviateur : fine monture dorée à double pont, verres miroir bleutés en goutte.
float branche(vec3 q,vec3 a,float r){return min(cap(q,a,vec3(.515,1.435,.02),r),rc(q,vec3(.515,1.435,.02),vec3(.505,1.33,-.13),r,r*1.25));}
float goutte(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e=b-a,f=c-b,g=a-c,u=p-a,v=p-b,w=p-c;vec2 x=u-e*clamp(dot(u,e)/dot(e,e),0.,1.),y=v-f*clamp(dot(v,f)/dot(f,f),0.,1.),z=w-g*clamp(dot(w,g)/dot(g,g),0.,1.);float s=sign(e.x*g.y-e.y*g.x);
 vec2 d=min(min(vec2(dot(x,x),s*(u.x*e.y-u.y*e.x)),vec2(dot(y,y),s*(v.x*f.y-v.y*f.x))),vec2(dot(z,z),s*(w.x*g.y-w.y*g.x)));return -sqrt(d.x)*sign(d.y);}
H map(vec3 p){H h=H(1e3,0);vec3 q=vec3(abs(p.x),p.yz),s=q-vec3(.19,1.36,.485);s.xz=rot(-.22)*s.xz;
 float d=goutte(s.xy,vec2(-.045,.03),vec2(.055,.035),vec2(.03,-.045))-.108;s.z+=.55*dot(s.xy,s.xy);
 U(h,length(vec2(d,s.z))-.0185,1);U(h,max(d,abs(s.z-.002)-.011)*.8,2);
 U(h,cap(q,vec3(0,1.478,.522),vec3(.15,1.496,.495),.0165),1);U(h,cap(q,vec3(0,1.392,.54),vec3(.05,1.385,.52),.0165),1);
 U(h,length(q-vec3(.345,1.425,.425))-.026,1);U(h,branche(q,vec3(.35,1.43,.42),.0165),1);U(h,rc(q,vec3(.515,1.435,.02),vec3(.505,1.33,-.13),.02,.027),3);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1){g=1.85;return vec3(1.,.68,.22);}if(m==2){g=1.97;return vec3(.24,.5,.78);}if(m==3){g=.7;return vec3(.05,.025,.012);}return vec3(1);}
