// Œuf au plat : tombé pile sur le crâne, il coule. Le jaune tremble encore.
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.4,-.03);float d=ell(c,vec3(.52,.49,.49));
 vec3 n=nor0(c);float t=acos(clamp(n.y,-1.,1.)),a=atan(n.x,n.z);
 // le bord du blanc : des lobes, et trois coulures plus longues
 float b=1.+.1*sin(a*3.+.6)+.05*sin(a*5.+2.);
 float k=(t-b)*.45;k=smin(k,rc(c,vec3(.17,.36,.3),vec3(.25,.125,.43),.12,.066),.1);k=smin(k,rc(c,vec3(-.38,.3,.1),vec3(-.53,-.03,.1),.13,.068),.1);k=smin(k,rc(c,vec3(.3,.3,-.25),vec3(.41,-.1,-.32),.13,.072),.1);k=smin(k,rc(c,vec3(-.2,.3,-.32),vec3(-.24,.03,-.46),.13,.07),.1);
 float e=.034+.024*smoothstep(-.09,-.02,k)+.008*sin(n.x*9.+1.)*sin(n.z*8.);
 float w=smax(d-e,k,.05);w=smax(w,-d-.03,.01);U(h,w*.7,1);
 // le jaune, un dôme bien rond, et son reflet
 vec3 y=c-vec3(.02,.5,.1);y.yz=rot(-.17)*y.yz;U(h,smax(ell(y,vec3(.245,.18,.245)),-y.y-.05,.03),2);
 vec3 u=y-vec3(-.095,.125,.085);u.xy=rot(.62)*u.xy;u.yz=rot(-.55)*u.yz;U(h,ell(u,vec3(.05,.014,.03)),3);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=1.;if(m==1)return vec3(.92,.91,.87);if(m==2)return vec3(.98,.47,.008);if(m==3)return vec3(1.,.93,.75);return vec3(1);}
