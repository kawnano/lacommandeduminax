// Nœud papillon : satin rouge à pois en relief, bien trop grand.
H map(vec3 p){H h=H(1e3,0);U(h,(length(max(abs(vec2(length(p.xz)-.236,p.y-.985+.1*p.z))-vec2(.002,.02),0.))-.016),2);
 vec3 c=p-vec3(0,.945,.315);c.yz=rot(-.12)*c.yz;c/=1.18;vec3 q=vec3(abs(c.x),c.yz);q.z+=.35*q.x*q.x;
 float H0=.045+.5*q.x-.55*q.x*q.x;float f=max(abs(q.y)-H0,abs(q.x-.13)-.115);
 float e=.05-.018*cos(q.y*52.)*smoothstep(.2,.03,q.x)+.012*smoothstep(.05,.2,q.x);float d=smax(max(abs(q.y)-H0+.0,q.x-.235),abs(q.z)-e,.045)*.75;U(h,d,1);
 vec2 g=vec2(1e3);float o=min(length(q.xy-vec2(.185,.075)),min(length(q.xy-vec2(.185,-.075)),min(length(q.xy-vec2(.125,0.)),length(q.xy-vec2(.215,0.))+.003)));U(h,max(pose(d,o-.021,.009),-1.),3);
 U(h,box(c-vec3(0,0,.012),vec3(.046,.052,.055),.034),2);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.65;if(m==1)return vec3(.75,.018,.03);if(m==2)return vec3(.5,.008,.02);if(m==3)return vec3(.92,.9,.85);return vec3(1);}
