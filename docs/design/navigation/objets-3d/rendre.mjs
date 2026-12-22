// node rendre.mjs travail/<liste>.json : calcule chaque image avec le moteur des figurines (1 à 3 min par figurine sans carte graphique).
import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';
(async()=>{const J=JSON.parse(fs.readFileSync(process.argv[2]));const b=await chromium.launch({executablePath:process.env.CHEMIN_CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();p.on('pageerror',e=>console.log(e.message.slice(0,900)));await p.goto('file://'+path.join(import.meta.dirname,'../../comptoir/figurines/moteur.html'));
await p.evaluate(()=>{globalThis.sans=(0,eval)('('+rendre.toString().replace('sh=b[s]>0?','sh=false?')+')')});
for(const j of J){const t=Date.now();const a={...j};delete a.out;delete a.sol;
try{const u=await p.evaluate(([a,s])=>(s===false?sans:rendre)(a),[a,j.sol]);fs.writeFileSync(j.out,Buffer.from(u.split(',')[1],'base64'));console.log(j.out,Date.now()-t,'ms')}catch(e){console.log(j.out,e.message.slice(0,900))}}
await b.close()})()
