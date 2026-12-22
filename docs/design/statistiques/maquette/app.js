{
const $=(s,e=document)=>e.querySelector(s),racine=document.documentElement,loge=$('.loge');
const IC={gauche:'M14.500 5 7.500 12l7 7',crayon:'M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const img=(src,c='')=>`<img src="${src}" alt="" class="${c}" draggable="false">`;
const ballon='<svg class="st-ico" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="#ffd75e"/><path fill="#d08a1c" opacity=".55" d="M88 26A45 45 0 1 1 20 84 52 52 0 0 0 88 26Z"/><path fill="#a9650a" d="M48 30l18 12-6 20H38l-6-20zM22 15Q37 3 61 7L48 16 33 14zM6 43l9-11 5 17L8 61zM81 25l9 5 5 23-12-5-5-15zM19 82l4-11 16 8 4 15zM64 92l2-13 15-12 7 7z"/><path fill="none" stroke="#b87a1a" stroke-width="1.5" d="M48 30V16M32 42l-15 3M38 62L27 74M59 60l12 17M66 42l15-8M15 33l9-18M57 8l24 18M86 45l-5 23M39 86l28-1M9 58l14 16"/></svg>';
const ballonBlanc=ballon.replace('#ffd75e','#e9ecee').replace('#d08a1c','#a1adbb').replace('#a9650a','#222932').replace('#b87a1a','#525863');
const cadran='<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M5 43a25 25 0 0 1 50 0z" fill="#3b0c16" stroke="#d6ad57" stroke-width="3" stroke-linejoin="round"/><path d="M13 36l3 1.500M20 26l2.500 2.500M30 22v4M40 26l-2.500 2.500M47 36l-3 1.500" stroke="#f0cf7d" stroke-width="2" stroke-linecap="round"/><path d="M30 42l9-13" stroke="#fff3cf" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="42" r="3.500" fill="#d6ad57"/></svg>';
const couronne='<svg class="st-ico" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 76 7 34l24 17L50 17l19 34 24-17-7 42Z" fill="#f7bf35"/><path d="M50 17l19 34 24-17-7 42H50Z" fill="#e39f1c"/><path d="M14 70h72v14q-36 9-72 0Z" fill="#c9801a"/><path d="M14 70h72v5H14Z" fill="#ffe08a"/><circle cx="7" cy="32" r="7" fill="#ffd75e"/><circle cx="93" cy="32" r="7" fill="#f0ac26"/><circle cx="50" cy="15" r="8" fill="#ffe08a"/><circle cx="50" cy="62" r="7" fill="#d8322a"/><circle cx="48" cy="60" r="2.500" fill="#ff9a90"/></svg>';
const sommet='<svg class="st-ico" viewBox="0 0 100 100" aria-hidden="true"><path d="M5 88 38 34q5-7 10 0l47 54Z" fill="#7d8ea0"/><path d="M43 31q3 0 5 3l47 54H52Z" fill="#5c6d80"/><path d="M38 34q5-7 10 0l15 17-9-2-6 8-8-7-10 5Z" fill="#fff"/><path d="M48 34l15 17-9-2-6 8-3-3Z" fill="#dbe4ec"/><path d="M43 33V6" stroke="#5a3a1d" stroke-width="5" stroke-linecap="round"/><path d="M45 6q12-5 20 1t17 0v20q-9 6-17 0t-20-1Z" fill="#d8322a"/><path d="M45 6q12-5 20 1v20q-8-6-20-1Z" fill="#ee5146"/></svg>';
const reveil='<svg class="st-ico" viewBox="0 0 100 100" aria-hidden="true"><path d="M26 84l-8 10M74 84l8 10" stroke="#8f1f19" stroke-width="8" stroke-linecap="round"/><path d="M10 33A17 17 0 0 1 36 14ZM90 33A17 17 0 0 0 64 14Z" fill="#f7bf35"/><circle cx="50" cy="55" r="39" fill="#d8322a"/><path d="M79 29A39 39 0 1 1 24 83 44 44 0 0 0 79 29Z" fill="#a8231d"/><circle cx="50" cy="55" r="28" fill="#fff8e8"/><path d="M50 37v18l12 8" fill="none" stroke="#262014" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const lunettes='<svg viewBox="0 0 150 63" aria-hidden="true"><path d="M2 8Q40-3 75 9Q111-3 148 8V20L142 23Q137 61 108 59Q85 59 80 31Q75 21 70 31Q64 59 42 59Q12 60 8 23L2 19Z" fill="#151923" stroke="#080d15" stroke-width="2"/><path fill="#354355" d="M15 15Q38 8 62 16Q62 49 40 51Q20 51 15 15M88 16Q112 8 135 15Q130 51 110 51Q88 49 88 16"/><path stroke="#8191a3" stroke-width="4" stroke-linecap="round" d="M27 21L40 17M99 22L112 17"/></svg>';

const tete=f=>img(`bande/tetes/${f}.webp`);
const JEUX={
  course:['La course du rat','#f2c4b4',tete('coureur')],lucarne:['La lucarne','#b3deca',ballonBlanc],plus:['Plus ou moins','#b9e4dc',tete('gorille')],
  etage:['Dernier étage','#d6c5ed',cadran],balance:['La balance','#f8e5aa',tete('chat')],nain:['Le nain','#c5d7f2',tete('nain')],
  contrat:['Le contrat','#b9c4dc',tete('parrain')],file:['La file','#f4cfd8',tete('ours')]};
const ZONES={jeux:['Jeux','#c5d7f2',img('menu/manette.webp','jouet')],jungles:['The Jungles','#f8e5aa',img('menu/trophee.webp','jouet')],tierlist:['Tierlist','#d6c5ed',tete('gobelin')],accueil:['Accueil','#f2c4b4',img('menu/maison.webp','jouet')],contrat:['Le contrat','#b9c4dc',tete('parrain')]};
/* Exemple cohérent : les totaux sont la somme du détail. */
const s=l=>l.reduce((a,x)=>a+x[1],0);
const PARTIES=[['course',42],['lucarne',21],['plus',17],['etage',14],['balance',9],['nain',8],['contrat',6],['file',0]];
const VICTOIRES=[['lucarne',13],['etage',8],['nain',5],['contrat',4],['balance',3],['file',0]];
const RECORDS=[['course','3 240','€'],['plus','285','kg'],['lucarne','1 340','pts'],['etage','11','e'],['nain','5/5','']];
const TEMPS=[['jeux',11],['jungles',4],['tierlist',2],['accueil',1],['contrat',1]];
const VUES={
  medailles:{nom:'Médailles',ico:ballon,teinte:'#f8e5aa'},
  parties:{nom:'Parties',ico:img('menu/manette.webp','st-ico'),teinte:'#c5d7f2',liste:PARTIES,total:[s(PARTIES),''],plaque:'parties',note:'depuis le 18 déc.'},
  victoires:{nom:'Victoires',ico:couronne,teinte:'#e9c0c4',liste:VICTOIRES,total:[s(VICTOIRES),''],plaque:'victoires',note:`sur ${s(PARTIES.filter(([j])=>VICTOIRES.some(([v])=>v===j)))} parties`},
  records:{nom:'Records',ico:sommet,teinte:'#b3deca',liste:RECORDS,note:'le dernier battu'},
  temps:{nom:'Temps',ico:reveil,teinte:'#f2c4b4',liste:TEMPS,unite:'h',total:[s(TEMPS),'h'],plaque:'sur le site',note:'depuis le 18 déc.',noms:ZONES}};
const MEDAILLES=[['buts','Ballon d’or',37,100,'buts','La lucarne',ballon],['contrats','Le grand patron',4,10,'contrats','Le contrat',tete('parrain')],['etage','Tout en haut',11,15,'étages','Dernier étage',cadran]];

let vue=null,place='medailles',choisi=null,nouveau=false;
const larg=t=>[...t].reduce((a,c)=>a+(c===' '||c==='\u202f'?.3:c==='1'||c==='/'?.55:.74),0);
function chiffre(){
  const v=VUES[place];if(!v.liste)return null;
  if(nouveau)return{n:'0',u:v.unite||'',p:place==='records'?'record':v.plaque};
  const c=choisi||(v.total?null:v.liste[0][0]);
  if(!c)return{n:String(v.total[0]),u:v.total[1],p:v.plaque};
  const l=v.liste.find(x=>x[0]===c);return{n:String(l[1]),u:l[2]??v.unite??'',p:(v.noms||JEUX)[c][0]};
}
function estrade(c){
  if(!c)return `<div class="scene"><i class="scene-socle" aria-hidden="true"></i>${figurine()}${img('bande/entiere/ours.webp','scene-ami')}</div>`;
  const n=larg(c.n)+(c.u?larg(c.u)*.5+.08:0);
  return `<div class="scene" style="--n:${n.toFixed(2)}"><p class="st-chiffre"><b>${c.n}${unite(c.u)}</b></p><div class="st-perche">${figurine()}</div><p class="st-plaque">${c.p}</p></div>`;
}
/* Bungee n'a pas le signe euro : il prend la police du site, épaissie. */
const unite=u=>u?`<small ${u==='€'?'data-euro':u==='e'?'data-rang':''}>${u}</small>`:'';
const figurine=()=>`<div class="pf-figurine prete" data-figurine="nain" role="img" aria-label="Ta figurine"><div class="pf-anim"><span class="pf-ombre"></span><div class="pf-corps">${img('bande/entiere/nain.webp')}</div></div></div>`;
const identite=()=>`<div class="loge-identite"><div class="loge-nom"><h1 style="--mot:4">Nain</h1><button type="button" class="rond" aria-label="Modifier mon nom">${ic('crayon')}</button></div><p>${nouveau?'Le nouveau':'L’habitué'}</p><div>
<button type="button" class="loge-palier" data-non><span><b>Niv. ${nouveau?1:9}</b><span>Plus que ${nouveau?100:40} XP</span></span><span class="jauge"><i style="width:${nouveau?3:92}%"></i></span><span class="loge-etape" ${nouveau?'':'data-titre'}>${nouveau?'<span class="piece">M</span>':'<b>Titre</b>'}</span></button>
<div class="loge-portes"><button type="button" data-vue="tenue" data-non>${lunettes}<b>Ma tenue</b></button><button type="button" data-vue="exploits" data-ouvrir>${ballon}<b>Exploits</b></button><button type="button" data-vue="souvenirs" data-non><i class="loge-planchette"><i></i><i></i><i></i></i><b>Souvenirs</b></button></div></div></div>`;
const medailles=()=>`<ul class="loge-exploits">${MEDAILLES.map(([id,nom,n,but,u,jeu,d])=>{const x=nouveau?0:n;return `<li data-exploit="${id}"><span class="loge-medaille" style="--part:${x/but*100}%"><span>${d}</span></span><span><b>${nom}</b><small>${x} / ${but} ${u}</small><small class="loge-jeu">${jeu}</small></span></li>`}).join('')}</ul>`;
function detail(){
  const v=VUES[place];if(!v.liste)return medailles();
  if(nouveau)return `<div class="st-vide"><p>Ta première partie le fera monter.</p><button type="button" class="bouton" data-non>Choisir un jeu</button></div>`;
  const c=choisi||(v.total?null:v.liste[0][0]);
  return `<ul class="loge-casier st-jeux">${v.liste.map(([j,n,u])=>{const [nom,t,d]=(v.noms||JEUX)[j];const un=u??v.unite??'';
    return `<li ${n?'':'data-zero'}><button type="button" class="loge-case" style="--teinte:${t}" aria-pressed="${c===j}" data-jeu="${j}" aria-label="${nom} : ${n||'à essayer'} ${un}">${d}</button><b>${n?n+unite(un):'À essayer'}</b><small>${nom}</small></li>`}).join('')}</ul>`;
}
const tiroir=()=>`<div class="loge-tiroir" data-stats role="region" aria-label="Mes exploits"><header><button type="button" class="rond" aria-label="Retour au profil" data-retour>${ic('gauche')}</button><h1>Mes exploits</h1><span>${nouveau?'':VUES[place].note||''}</span></header>
<div class="loge-places st-places">${Object.entries(VUES).map(([k,v])=>`<button type="button" aria-pressed="${k===place}" data-place="${k}"><span style="--teinte:${v.teinte}">${v.ico}</span><small>${v.nom}</small></button>`).join('')}</div>${detail()}</div>`;

function dessiner(neuf){
  const c=vue?chiffre():null,g=$('.st-jeux')?.scrollLeft;
  if(!vue)delete loge.dataset.ouverte;else loge.dataset.ouverte='exploits';
  loge.toggleAttribute('data-chiffre',!!c);
  loge.innerHTML=`<div class="loge-estrade">${estrade(c)}</div>${vue?tiroir():identite()}`;
  if(!neuf&&vue)$('.loge-tiroir').style.animation='none';
  if(c){loge.classList.remove('st-saute');void loge.offsetWidth;loge.classList.add('st-saute')}
  if(g&&!neuf&&$('.st-jeux'))$('.st-jeux').scrollLeft=g;
}
function dire(t){const m=$('.st-msg');m.textContent=t;m.hidden=false;clearTimeout(dire.t);dire.t=setTimeout(()=>m.hidden=true,1600)}
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a');if(!b)return;e.preventDefault();const d=b.dataset;let sel;
  if('ouvrir' in d){vue='exploits';place='medailles';choisi=null;dessiner(true);sel='[data-retour]'}
  else if('retour' in d){vue=null;dessiner(true);sel='[data-ouvrir]'}
  else if(d.place){if(d.place===place&&!choisi)return;const autre=d.place!==place;place=d.place;choisi=null;dessiner();if(autre&&$('.st-jeux'))$('.st-jeux').scrollLeft=0;sel=`[data-place=${place}]`}
  else if(d.jeu){const l=VUES[place].liste.find(x=>x[0]===d.jeu);if(!l[1])return dire('Ouvre le jeu');choisi=choisi===d.jeu?null:d.jeu;dessiner();sel=`[data-jeu=${d.jeu}]`}
  else if(!b.closest('.loge')||'non' in d)return dire('Comme sur le site');
  if(sel)$(sel)?.focus({preventScroll:true});
});
addEventListener('message',e=>{const d=e.data||{};if('sombre' in d)racine.dataset.theme=d.sombre?'sombre':'clair';if('nouveau' in d){nouveau=d.nouveau;choisi=null;dessiner()}});
const MENU=[['maison','Accueil','<em class="rappel">2/3</em>'],['trophee','The Jungles',''],['manette','Jeux',''],['bazar','Bazar','']];
document.querySelectorAll('.haut nav').forEach(n=>n.innerHTML=MENU.map(([i,t,r])=>`<a href="#">${img(`menu/${i}.webp`,'jouet')}<span>${t}</span>${r}</a>`).join(''));
if(/^#(parties|victoires|records|temps|medailles)$/.test(location.hash)){vue='exploits';place=location.hash.slice(1)}
dessiner(true);
}
