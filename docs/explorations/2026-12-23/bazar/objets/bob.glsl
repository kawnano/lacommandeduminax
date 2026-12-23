// Bob de vacances : toile turquoise, fleurs en relief, surpiqûres et passepoil. Il sent la crème solaire.
float fleur(vec2 p,float r){float a=atan(p.x,p.y);return length(p)-r*(.72+.3*abs(cos(a*2.5)));}
H map(vec3 p){H h=H(1e3,0);vec3 c=p-vec3(0,1.66,-.03);float r=length(c.xz),y=c.y;
 // calotte
 float f=.495-.13*y;float d=smax(r-f,y-.36+.16*r*r,.2);d=smax(d,-y-.02,.02)*.95;U(h,d,1);
 // bord qui tombe, un peu ondulé
 float w=y+.6*(r-.47)-.018*sin(atan(c.x,c.z)*3.+.8);float b=smax(smax(abs(w)-.022,r-.7,.03),.42-r,.01)*.85;U(h,b,1);U(h,(length(vec2(r-.7,w))-.028)*.85,2);
 for(int i=0;i<2;i++)U(h,smax(abs(w)-.0275,abs(r-.55-.07*float(i))-.0085,.004)*.85,3);
 // ruban
 U(h,pose(d,abs(y-.055)-.035,.017),2);
 // fleurs autour de la calotte et sur le dessus
 vec3 n=ronde(c,6.);vec2 u=n.xy-vec2(0,.185);U(h,max(pose(d,fleur(u,.1),.024),.2-n.z),4);U(h,max(pose(d,length(u)-.03,.042),.2-n.z),5);
 vec2 t=vec2(c.x-.05,c.z+.02);U(h,max(pose(d,fleur(rot(.4)*t,.125),.026),.2-y),4);U(h,max(pose(d,length(t)-.037,.044),.2-y),5);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.2;if(m==1)return vec3(.015,.42,.45);if(m==2)return vec3(.9,.86,.72);if(m==3)return vec3(.01,.27,.3);if(m==4){g=.35;return vec3(.9,.09,.2);}if(m==5){g=.4;return vec3(.98,.62,.03);}return vec3(1);}
