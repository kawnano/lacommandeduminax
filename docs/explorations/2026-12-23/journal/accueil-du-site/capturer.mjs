// Les images de l accueil : le site construit, lancé sur une base locale, un compte inventé. Aucune donnée réelle.
import { createRequire } from "node:module";
const rq=createRequire("/home/user/lacommandeduminax/");const { chromium } = rq("playwright");const sharp=rq("sharp");
const S="/home/user/lacommandeduminax/docs/explorations/2026-12-23/journal/images/accueil";
import { mkdirSync } from "node:fs";mkdirSync(S,{recursive:true});
const b=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
for(const [n,w,h] of [["ordi",1440,900],["tel",390,844]])for(const theme of ["clair","sombre"]){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:n==="tel"?2:1.5,locale:"fr-FR",storageState:"/tmp/journal/etat.json",reducedMotion:"reduce",colorScheme:theme==="sombre"?"dark":"light"});
 const p=await c.newPage();await p.goto("http://localhost:3100/");await p.waitForTimeout(2500);
 const devant=n==="tel"?"nav.barre.onglets":".ticket-ordinateur";
 const r=await p.locator(devant).boundingBox();
 await p.addStyleTag({content:`.gs-voix,.gs-voix *{visibility:hidden!important}${devant}{visibility:hidden!important}`});await p.waitForTimeout(200);
 const f=await p.screenshot();await sharp(f).webp({quality:82}).toFile(`${S}/${n}-${theme}.webp`);
 await p.addStyleTag({content:`html,body,body *{background:transparent;visibility:hidden!important}html,body{background:transparent!important}`});
 await p.addStyleTag({content:`body ${devant},body ${devant} *{visibility:visible!important}`});
 // les fonds de la carte elle-meme reviennent
 await p.evaluate(()=>[...document.querySelectorAll("style")].at(-2).textContent=`html,body,body *{visibility:hidden!important}html,body,main,#__next,body>div{background:transparent!important}`);
 await p.waitForTimeout(200);
 const M=24,clip={x:Math.max(0,r.x-M),y:Math.max(0,r.y-M),width:Math.min(w,r.x+r.width+M)-Math.max(0,r.x-M),height:Math.min(h,r.y+r.height+M)-Math.max(0,r.y-M)};
 const g=await p.screenshot({clip,omitBackground:true});await sharp(g).webp({quality:88}).toFile(`${S}/${n}-${theme}-devant.webp`);
 console.log(n,theme,JSON.stringify(clip));
 await c.close()}
await b.close();
