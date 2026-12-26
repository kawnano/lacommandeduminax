// Les flûtes du décor du Nouvel An : deux verres de champagne qui trinquent, des bulles.
void flute(inout H h,vec3 p,vec3 c,float pen){vec3 q=p-c;q.xy=rot(pen)*q.xy;
 // pied, jambe, coupe
 U(h,smin(ell(q-vec3(0,.02,0),vec3(.2,.02,.2)),rc(q,vec3(0,.02,0),vec3(0,.62,0),.025,.02),.04),1);
 float coupe=rc(q,vec3(0,.62,0),vec3(0,1.45,0),.07,.15);coupe=smin(coupe,ell(q-vec3(0,.68,0),vec3(.09,.08,.09)),.05);coupe=smax(coupe,q.y-1.45,.01);
 float creux=smax(rc(q,vec3(0,.7,0),vec3(0,1.5,0),.055,.135),q.y-1.6,.01);
 // le verre, plein de champagne jusqu'aux deux tiers : on voit le vin doré à travers
 U(h,smax(coupe,q.y-1.22,.005),2);U(h,smax(smax(coupe,-creux,.005),1.22-q.y,.005),1);U(h,smax(smax(creux+.004,q.y-1.22,.005),1.2-q.y,.005),2);
 // les bulles qui montent
 for(int i=0;i<5;i++){float fi=float(i);U(h,length(q-vec3(.03*sin(fi*2.3),.8+fi*.085,.03*cos(fi*1.7)))-.012,3);}
}
H map(vec3 p){H h=H(1e3,0);
 flute(h,p,vec3(-.4,0,0),-.17);flute(h,p,vec3(.4,0,.02),.17);
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.9;
 if(m==1){g=.75;return vec3(.78,.84,.9);}
 if(m==2){g=.55;return vec3(.93,.58,.1);}
 if(m==3){g=.95;return vec3(1.,.95,.8);}
 return vec3(.5);}
