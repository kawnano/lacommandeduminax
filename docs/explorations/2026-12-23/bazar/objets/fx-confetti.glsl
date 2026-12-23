// Effet : un petit ruban qui tirebouchonne, deux couleurs.
const float TOLERANCE=.1;
H map(vec3 p){H h=H(1e3,0);p.y-=1.15;p.xy=rot(.5)*p.xy;float r=length(p.xz),a=atan(p.x,p.z)/6.2831853,P=.44,k=floor(p.y/P-a+.5),y=p.y-(a+k)*P,t=(a+k);
 vec2 w=abs(vec2(r-.2,y*.95))-vec2(.012,.1);float d=length(max(w,0.))+min(max(w.x,w.y),0.)-.018;d=smax(d,abs(t)*P-.42,.02)*.6;
 U(h,d,r>.2?1:2);return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;if(m==1){return vec3(.95,.06,.3);}if(m==2){return vec3(1.,.6,.05);}return vec3(1);}
