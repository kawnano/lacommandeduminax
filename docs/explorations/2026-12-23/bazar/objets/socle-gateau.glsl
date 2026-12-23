// Socle : un gâteau d'anniversaire à deux étages, bougies tout autour.
float coulis(vec3 p,float R,float y,float n,float f){float r=length(p.xz),a=atan(p.x,p.z);
 float d=plaque(r-R-.02,p.y-y,.035,.03);vec3 q=ronde(p,n);float k=floor(atan(p.x,p.z)/6.2831853*n+.5),l=.07+.045*sin(k*2.4+f);return smin(d,rc(q,vec3(0,y,R),vec3(0,y-l,R+.012),.055,.05),.05);}
H map(vec3 p){H h=H(1e3,0);float r=length(p.xz);
 U(h,plaque(r-.97,p.y-.025,.025,.015),6);
 U(h,plaque(r-.88,p.y-.14,.12,.03),1);U(h,coulis(p,.87,.25,19.,0.),2);
 U(h,plaque(r-.64,p.y-.36,.12,.03),3);U(h,coulis(p,.62,.465,14.,1.),2);
 // perles de sucre au pied des étages
 vec3 q=ronde(p,32.);U(h,length(q-vec3(0,.065,.9))-.045,3);q=ronde(p,24.);U(h,length(q-vec3(0,.3,.65))-.042,4);
 // les bougies, une couleur sur deux
 float n=10.,k=floor(mod(atan(p.x,p.z)/6.2831853*n+.5,n));vec3 b=p;b.xz=rot(.314)*b.xz;k=floor(mod(atan(b.x,b.z)/6.2831853*n+.5,n));b=ronde(b,n)-vec3(0,.28,.79);
 U(h,plaque(length(b.xz)-.038,b.y-.09,.13,.02)*.9,mod(k,2.)<1.?4:5);U(h,smin(ell(b-vec3(0,.285,0),vec3(.038,.052,.038)),rc(b,vec3(0,.29,0),vec3(0,.37,0),.024,.01),.03),7);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.5;
 if(m==1){return vec3(.95,.25,.36);}if(m==2){g=.8;return vec3(.97,.9,.78);}if(m==3){return vec3(.12,.6,.6);}if(m==4){g=.8;return vec3(1.,.5,.02);}
 if(m==5){g=.8;return vec3(.3,.06,.7);}if(m==6){g=1.75;return vec3(1.,.55,.13);}if(m==7){return vec3(1.,.78,.15);}return vec3(1);}
