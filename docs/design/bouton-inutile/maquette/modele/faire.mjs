// Le bouton inutile en jouet 3D, avec le moteur des figurines : node faire.mjs [essai|fin]. Trois images : socle, dôme levé, dôme enfoncé.
import fs from 'node:fs';import {chromium} from '/opt/node22/lib/node_modules/playwright/index.mjs';
const fin=process.argv[2]==='fin';const F='/home/user/lacommandeduminax/docs/design/comptoir/figurines/';
const glsl=(bas,quoi)=>`
H map(vec3 p){H h=H(1e3,0);p-=vec3(0,1.25,0);p.yz=rot(.62)*p.yz;float r=length(p.xz);
 ${quoi!=='dome'?`vec2 a=abs(vec2(r,p.y+.07))-vec2(.92,.15);U(h,min(max(a.x,a.y),0.)+length(max(a,0.))-.1,1);
 U(h,length(vec2(r-.74,p.y-.2))-.075,2);
 for(int i=0;i<4;i++){float b=float(i)*1.5708+.785;U(h,ell(p-vec3(.9*sin(b),.18,.9*cos(b)),vec3(.055,.04,.055)),2);}`:''}
 ${quoi!=='socle'?`vec3 q=p-vec3(0,${bas},0);float d=ell(q-vec3(0,.16,0),vec3(.66,.5,.66));d=smax(d,-(q.y-.1),.05);d=smin(d,max(r-.655,abs(q.y-.0)-.16),.05);U(h,d*.85,3);`:''}
 return h;}
vec3 mat(int m,vec3 p,out float g){g=.6;if(m==1){g=.7;return vec3(.05,.04,.075);}if(m==2){g=1.3;return vec3(1.,.66,.2);}g=1.;return vec3(.2,.045,.62);}`;
const taille=fin?640:320,n=fin?320:24;
const J=[['haut',.12,'tout'],['bas',-.1,'tout']];
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
await Promise.all(J.map(async([nom,bas,quoi])=>{const p=await b.newPage();p.on('pageerror',e=>console.log(e.message.slice(0,900)));await p.goto('file://'+F+'moteur.html');
await p.evaluate(()=>{globalThis.sans=(0,eval)('('+rendre.toString().replace('sh=b[s]>0?','sh=false?')+')')});const t=Date.now();
try{const u=await p.evaluate(a=>sans(a),{nom,src:glsl(bas<0?bas.toFixed(3):bas.toFixed(3),quoi),w:taille,h:taille,n,angle:0,zoom:3.25,vue:[.6,7.5,1.29]});fs.writeFileSync(nom+'.png',Buffer.from(u.split(',')[1],'base64'));console.log(nom,Date.now()-t)}catch(e){console.log(e.message.slice(0,1500))}}));await b.close();
