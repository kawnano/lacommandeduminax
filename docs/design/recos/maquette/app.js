/* Recos · maquette à manipuler. Tout se passe dans la page : rien n'est envoyé ni gardé. */
{
const $=(s,d=document)=>d.querySelector(s);
const net=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const simple=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase();
const TRAITS={plus:'M12 5v14M5 12h14',coche:'M5 12.5 10 17.5 19 7',croix:'M6 6l12 12M18 6 6 18',gauche:'M14.5 5 7.5 12l7 7',droite:'M9.5 5l7 7-7 7',recherche:'M10.5 4.5a6 6 0 1 0 .01 0ZM15 15l5 5',crayon:'M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3',photo:'M4 7h4l1.5-2.5h5L16 7h4v12H4ZM12 9.5a3.2 3.2 0 1 0 .01 0Z',
signet:'M7 4h10v16l-5-4-5 4Z',fleche:'M12 19V5M6 11l6-6 6 6',coeur:'M12 20 4.6 12.6a4.7 4.7 0 0 1 6.7-6.6l.7.7.7-.7a4.7 4.7 0 0 1 6.7 6.6Z',film:'M4 5h16v14H4ZM8 5v14M16 5v14M4 9.7h4M4 14.300h4M16 9.700h4M16 14.300h4',tele:'M3.500 7h17v11h-17ZM8.500 21h7M8.500 3.500 12 7l3.500-3.500',note:'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 9 18ZM19 16a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 19 16Z',livre:'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500v13',
manette:'M6 8h12a4 4 0 0 1 3.900 4.900l-1 4A3 3 0 0 1 15.600 18L14 16h-4l-1.600 2a3 3 0 0 1-5.300-1.100l-1-4A4 4 0 0 1 6 8ZM8 11v3M6.500 12.500h3M16.500 12.500h.01',couverts:'M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21v-7h-2.500c0-6 1-10 2.500-11Z',cintre:'M12 8.500V7.300a2 2 0 1 0-2-2M12 8.500 21 16v1.500H3V16Z'};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAITS[n]}"/></svg>`;
const NOMS={nain:'Le Nain',gobelin:'Le Roi gobelin',chat:'Le Chat',parrain:'Le Parrain',randonneur:'Le Randonneur',coureur:'Le Roi du mercato',gorille:'Le Gorille',ours:"L'Ours",durag:'Le Dealer'};
const COURT={gobelin:'Gobelin',chat:'Chat',parrain:'Parrain',randonneur:'Randonneur',coureur:'Mercato',gorille:'Gorille',ours:'Ours',durag:'Dealer'};
const MOI='nain',nom=f=>f===MOI?'Toi':NOMS[f];
const TYPES={film:['Film','film'],serie:['Série','tele'],anime:['Animé','tele'],musique:['Musique','note'],livre:['Livre','livre'],jeu:['Jeu','manette'],resto:['Resto','couverts'],vetement:['Vêtement','cintre']};
const TETE=f=>`<img class="tete" src="img/p-${f}.webp" alt="${net(nom(f))}">`;
const O=Object.fromEntries(OEUVRES.map(o=>[o.id,{...o,image:`img/${o.id}.webp`}]));

/* Qui conseille quoi, du plus récent au plus ancien. `reac` : une réaction par personne ; `mots` : les commentaires. */
let suite=100;
const RECOS=[
 {id:1,o:'severance',de:'ours',quand:'12 min',dit:"Regardez ça, c'est une dinguerie.",reac:{chat:'aime',gorille:'note',parrain:'aime'},mots:[['parrain','Le générique, déjà.'],['chat','Trois épisodes et je dors plus.']]},
 {id:2,o:'whiplash',de:'gorille',a:'nain',quand:'1 h',dit:'Tu regardes ça ce soir.',reac:{randonneur:'aime'},mots:[['randonneur','La dernière scène !']]},
 {id:3,o:'pizza',de:'parrain',quand:'3 h',dit:'Demandez la table du fond.',reac:{ours:'aime',coureur:'note',durag:'note'},mots:[['ours',"J'en ai pris deux."]]},
 {id:4,o:'lux',de:'chat',quand:'hier',dit:'Au casque, dans le noir.',reac:{durag:'aime',gobelin:'nul'},mots:[['gobelin','Ça manque de basses.']]},
 {id:5,o:'baskets',de:'durag',quand:'hier',dit:'Prenez une pointure au-dessus.',reac:{coureur:'note'},mots:[]},
 {id:6,o:'thebear',de:'nain',quand:'hier',dit:'Oui, chef.',reac:{parrain:'aime',ours:'aime',durag:'nul'},mots:[['durag','Ça crie trop.'],['parrain',"Ça m'a donné faim."]]},
 {id:7,o:'fm',de:'coureur',quand:'lundi',dit:'Adieu ma vie sociale.',reac:{gorille:'nul'},mots:[['gorille','Va courir.']]},
 {id:8,o:'dunelivre',de:'randonneur',quand:'lundi',dit:'Lisez-le avant de revoir le film.',reac:{chat:'note'},mots:[]},
 {id:9,o:'onepiece',de:'gobelin',quand:'dimanche',dit:'Commence ce soir, tu finis dans trois ans.',reac:{coureur:'aime',randonneur:'nul'},mots:[['randonneur','Trop long.']]},
 {id:10,o:'burger-resto',de:'ours',quand:'dimanche',dit:'Double, sinon rien.',reac:{parrain:'aime'},mots:[['parrain','On y retourne vendredi.']]},
 {id:11,o:'balatro',de:'chat',quand:'samedi',dit:'Une dernière partie. Il est 4 h.',reac:{durag:'aime'},mots:[]},
 {id:12,o:'affranchis',de:'parrain',quand:'samedi',dit:'Un film de famille.',reac:{ours:'aime',gobelin:'aime'},mots:[]},
 {id:13,o:'anderson',de:'durag',quand:'vendredi',dit:"D'une traite, sans sauter un son.",reac:{},mots:[]},
 {id:14,o:'interstellar',de:'randonneur',quand:'vendredi',dit:'Mets le son à fond.',reac:{gorille:'aime'},mots:[]},
];
const LISTE=[14,11,8,13];for(const i of LISTE)RECOS.find(r=>r.id===i).reac.nain='note';
const REAC=[['aime',"J'aime",'jaime'],['nul','Nul','nul'],['note','Je note','signet']];
/* Des mots tout prêts, envoyés d'un toucher ; le même toucher les retire. */
const PRETS={film:['Je lance ça ce soir','Vu deux fois','Surcoté'],serie:['Je lance ça ce soir','Déjà finie','Surcotée'],anime:['Je commence ce soir','Déjà fini','Trop long'],musique:['En boucle','Pas mon truc','La 3 !'],livre:['Tu me le prêtes ?','Déjà lu','J\'ai abandonné'],jeu:['On y joue à deux ?','J\'y passe mes nuits','J\'ai lâché'],resto:['On y va quand ?','J\'y suis allé','Trop cher'],vetement:['Il me le faut','Trop cher','Tu n\'oseras jamais']};
const MOMENTS={
 nain:{regarde:'arcane',ecoute:'gnx',joue:'expedition33'},
 ours:{regarde:'severance',joue:'rdr2'},chat:{ecoute:'lux',joue:'balatro',lit:'etranger'},gorille:{regarde:'vinland',ecoute:'graduation'},
 parrain:{regarde:'soprano',ecoute:'jvlivs'},gobelin:{regarde:'onepiece',joue:'eldenring'},coureur:{joue:'fm',ecoute:'deuxfreres'},randonneur:{lit:'dunelivre',regarde:'frieren'},durag:{ecoute:'anderson',regarde:'peaky'}};
const VERBES={regarde:['Regarde',['film','serie','anime']],ecoute:['Écoute',['musique']],lit:['Lit',['livre']],joue:['Joue à',['jeu']]};
const REAGIT={
 aime:{ours:'Je le savais !',gorille:'Voilà.',parrain:'Tu as du goût, petit.',chat:'Enfin quelqu\'un.',durag:'De rien.',coureur:'Bonne recrue.',randonneur:'Ravi.',gobelin:'Le roi a toujours raison.'},
 nul:{ours:'Tu me fais de la peine.',gorille:'Refais une série.',parrain:'On en reparlera.',chat:'Tu n\'as rien compris.',durag:'Pas remboursé.',coureur:'Je te vends.',randonneur:'Dommage.',gobelin:'Au cachot.'}};

let vue='fil',style='lieu',ici=0,neuve=null;
const reco=id=>RECOS.find(r=>r.id===+id),oeuvre=r=>O[r.o];
const fil=()=>RECOS.filter(r=>!r.muet);
const genre=t=>({musique:'disque',livre:'livre',jeu:'boite',resto:'photo',vetement:'photo'}[t]||'affiche');
const LIEU={film:'cinema',serie:'salon',anime:'salon',musique:'disques',livre:'biblio',jeu:'arcade',resto:'resto',vetement:'cabine'};

/* Les morceaux d'une reco, les mêmes dans les trois présentations. */
const objet=o=>{const g=genre(o.type);return `<span class="objet ${g}">${g==='disque'?'<i class="vinyle"></i>':''}<img class="face${o.dessin?' dessin':''}" src="${net(o.image)}" alt="" loading="lazy"></span>`};
const vitrine=o=>`<div class="vitrine"${o.fond?` style="--f:url(${o.fond})"`:''}>${objet(o)}</div>`;
const quoi=o=>`<div class="quoi"><b>${net(o.titre)}</b>${o.sous?`<small>${net(o.sous)}</small>`:''}</div>`;
const parole=r=>`<div class="parole">${TETE(r.de)}<p class="dit">${phrase(r)}</p></div>`;
const phrase=(r,t=r.dit)=>{const o=oeuvre(r);return `${t?`<b>${net(t)}</b>`:''}<small>${net(nom(r.de))}${r.a?` pour ${r.a===MOI?'toi':net(NOMS[r.a].replace(/^L/,'l'))}`:''} · ${net(r.quand)}</small><small class="titre">${net(o.titre)}${o.sous?', '+net(o.sous):''}</small>`};
const reactions=(r,vif)=>REAC.map(([v,t,i])=>{const g=Object.keys(r.reac).filter(f=>r.reac[f]===v).sort((a,b)=>(b===MOI)-(a===MOI)),fige=r.de===MOI,b=fige?'div':'button';
 return `<${b} class="jeton${vif===v?' vif':''}"${fige?'':` data-reagir="${v}" aria-pressed="${r.reac[MOI]===v}"`} aria-label="${net(t)}${g.length?', '+g.length:''}"><img class="jouet3d" src="img/${i}.webp" alt=""><span class="gens">${g.slice(0,3).map(f=>`<img src="img/p-${f}.webp" alt="" title="${net(nom(f))}"${r.frais===f?' class="arrive"':''}>`).join('')}</span><span class="nom">${t}</span></${b}>`}).join('');
const mots=(r,tout)=>{const l=tout?r.mots:r.mots.slice(-1),n=r.mots.length-l.length;return l.map((m,i)=>`<li${m[2]&&i===l.length-1?' class="arrive"':''}>${TETE(m[0])}<span><b>${net(nom(m[0]))}</b> ${net(m[1])}</span>${n?`<button class="plus-mots" data-tous aria-label="Voir les ${n+1} mots">+${n}</button>`:''}</li>`).join('')};
const prets=r=>PRETS[oeuvre(r).type].map(t=>`<button type="button" class="pret" data-pret aria-pressed="${r.mots.some(m=>m[0]===MOI&&m[1]===t)}">${net(t)}</button>`).join('');
const ecrire_=r=>`<form class="ecrire" data-mot><div class="saisie">${TETE(MOI)}<input aria-label="Écrire un mot sur ${net(oeuvre(r).titre)}" placeholder="Écrire un mot" maxlength="120" autocomplete="off" enterkeyhint="send"><button class="rond" aria-label="Envoyer">${ic('fleche')}</button></div>${r.de===MOI?'':`<div class="pretes">${prets(r)}</div>`}</form>`;

/* 1. Un lieu par reco : l'œuvre est posée dans un décor en 3D, une seule à la fois. */
const lieu=(r,seule)=>{const o=oeuvre(r),n=LIEU[o.type],d=DECORS[n];return `<article class="lieu${seule?' seule':''}" data-carte="${r.id}" data-lieu="${n}" style="--sol:${d.sol}" aria-label="${net(o.titre)}">
 <img class="decor" src="img/d-${n}.webp" alt=""><i class="nuit"></i>
 <div class="oeuvre"><img src="${net(o.image)}" alt=""${o.dessin?' class="dessin"':''}></div>
 ${seule?`<button class="rond ferme" data-fermer aria-label="Fermer">${ic('croix')}</button>`:`<button class="rond va avant" data-pas="-1" aria-label="Reco précédente">${ic('gauche')}</button><button class="rond va apres" data-pas="1" aria-label="Reco suivante">${ic('droite')}</button>`}
 <div class="bande">${parole(r)}<div class="reac" role="group" aria-label="Réagir">${reactions(r)}</div><div class="dire"><ul class="mots">${mots(r)}</ul>${ecrire_(r)}</div></div></article>`};
/* L'œuvre tombe pile dans le cadre du décor ; le décor couvre toujours tout l'écran. */
function caler(s){if(!s)return;const d=DECORS[s.dataset.lieu],L=s.clientWidth,H=s.clientHeight,b=$('.bande',s).offsetTop,haut=16*parseFloat(getComputedStyle(s).getPropertyValue('--haut')),large=L>=880;
 const ratio=1.5*d.l/d.h,carre=ratio>.9,place=b-haut-(large?26:10);
 let h=large?Math.min(place,.58*H)*(carre?.84:1):Math.min(place,(carre?.76:.68)*L/ratio),dh=Math.max(h/d.h,L/1.5);h=dh*d.h;
 const w=h*ratio,x=(L-w)/2,y=Math.min(haut+Math.max(0,place-h)*.5,d.y*dh),k=$('.decor',s).style,o=$('.oeuvre',s).style;
 k.width=dh*1.5+'px';k.height=dh+'px';k.left=x-d.x*dh*1.5+'px';k.top=y-d.y*dh+'px';o.width=w+'px';o.height=h+'px';o.left=x+'px';o.top=y+'px';s.style.setProperty('--fin',Math.min(100,(y-d.y*dh+dh)/H*100)+'%');s.style.setProperty('--milieu',y+h/2+'px')}
const calerTout=()=>document.querySelectorAll('.lieu').forEach(caler);
let colonnes=0;const nbCol=()=>Math.max(1,Math.floor(($('#page').clientWidth+36)/350));
new ResizeObserver(()=>{calerTout();if(vue==='fil'&&style==='mur'&&nbCol()!==colonnes)dessiner()}).observe(document.body);
function poser(sens=0){const l=fil();ici=(ici+l.length)%l.length;const p=$('#page'),avant=$('.lieu',p),d=document.createElement('div');d.innerHTML=lieu(l[ici]);const s=d.firstElementChild;
 if(avant){avant.classList.add('part');avant.inert=true;setTimeout(()=>avant.remove(),480);s.classList.add(sens<0?'de-gauche':'de-droite')}else p.innerHTML='';
 p.append(s);caler(s);for(const k of[1,-1]){const o=oeuvre(l[(ici+k+l.length)%l.length]);new Image().src=o.image;new Image().src=`img/d-${LIEU[o.type]}.webp`}}
const pas=n=>{ici+=n;poser(n)};

/* 2. Le mur : des affiches collées, des autocollants, des petits papiers. 3. Le vidéoclub : les objets sur les étagères. */
const PENCHE=[-1.6,1.2,-.6,1.8,-1.1,.7,-2,1.4];
const colle=(r,i)=>{const o=oeuvre(r);return `<article class="colle ${genre(o.type)}${neuve===r.id?' neuve':''}" data-carte="${r.id}" style="--p:${PENCHE[i%8]}deg"><button class="papier" data-voir="${r.id}" aria-label="${net(o.titre)}, en grand"><img src="${net(o.image)}" alt=""${o.dessin?' class="dessin"':''}></button>
 <div class="ticket">${parole(r)}</div><div class="reac" role="group" aria-label="Réagir">${reactions(r)}${bulle(r)}</div><div class="billet" hidden><ul class="mots">${mots(r,1)}</ul>${ecrire_(r)}</div></article>`};
const bulle=r=>`<button class="jeton parler" data-parler aria-expanded="false" aria-label="Commenter"><img class="jouet3d" src="img/bulle.webp" alt=""><span class="nb">${r.mots.length||''}</span><span class="nom">Dire</span></button>`;
const range=r=>{const o=oeuvre(r);return `<article class="range ${genre(o.type)}${neuve===r.id?' neuve':''}" data-carte="${r.id}"><button class="pose" data-voir="${r.id}" aria-label="${net(o.titre)}, en grand">${objet(o)}</button>
 <div class="ticket">${parole(r)}</div><div class="reac" role="group" aria-label="Réagir">${reactions(r)}${bulle(r)}</div><div class="billet" hidden><ul class="mots">${mots(r,1)}</ul>${ecrire_(r)}</div></article>`};

/* La même reco peut être affichée deux fois (le fil et la fenêtre) : on met à jour ses morceaux partout, sans redessiner. */
const partout=(id,f)=>document.querySelectorAll(`[data-carte="${id}"]:not(.part)`).forEach(f);
const majReac=(r,vif)=>partout(r.id,c=>{const v=document.activeElement?.closest?.('.jeton')?.dataset.reagir,la=c.contains(document.activeElement),b=$('.parler',c);$('.reac',c).innerHTML=reactions(r,vif);if(b)$('.reac',c).append(b);if(la&&v)$(`[data-reagir="${v}"]`,c).focus({preventScroll:true})});
const majMots=r=>partout(r.id,c=>{$('.mots',c).innerHTML=mots(r,!!$('.billet',c)||'tout' in c.dataset);const n=$('.nb',c);if(n)n.textContent=r.mots.length||'';c.querySelectorAll('[data-pret]').forEach(b=>b.setAttribute('aria-pressed',r.mots.some(m=>m[0]===MOI&&m[1]===b.textContent)))});

/* La page. */
const compte=()=>$('#nb').textContent=LISTE.length||'';
function dessiner(){compte();document.body.dataset.vue=vue;document.body.dataset.style=style;
 document.querySelectorAll('button[data-vue]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vue===vue));
 document.querySelectorAll('[data-style]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.style===style));
 const p=$('#page');p.innerHTML='';
 if(vue==='moment')p.innerHTML=`<div class="chacun">${Object.entries(MOMENTS).map(([f,m])=>{const [v,i]=Object.entries(m)[0],o=O[i];return `<button data-moment="${f}">${vitrine(o)}<span class="ligne">${TETE(f)}<span><b>${f===MOI?'Toi':net(NOMS[f])}</b><small>${VERBES[v][0]} ${net(o.titre)}</small></span></span></button>`}).join('')}</div>`;
 else if(vue==='liste'){const l=LISTE.map(reco);p.innerHTML=l.length?`${l.length>1?`<div class="tirage"><b>Tu n'arrives pas à choisir ?</b><button class="bouton sombre" data-tirage>Tirer au sort</button></div>`:''}<ul class="etagere">${l.map(r=>`<li data-id="${r.id}"><button class="voir" data-voir="${r.id}" aria-label="${net(oeuvre(r).titre)}, en grand">${objet(oeuvre(r))}</button><div class="texte"><b>${net(oeuvre(r).titre)}</b><small>${TETE(r.de)}${net(NOMS[r.de])}</small></div><div class="vu"><button data-ranger="aime" aria-label="J'aime"><img src="img/jaime.webp" alt=""></button><button data-ranger="nul" aria-label="Nul"><img src="img/nul.webp" alt=""></button></div></li>`).join('')}</ul>`:vide('Ta liste est vide.','Voir le fil','data-vue="fil"')}
 else if(style==='lieu')poser();
 else if(style==='mur'){colonnes=nbCol();const c=Array.from({length:colonnes},()=>'');fil().forEach((r,i)=>c[i%colonnes]+=colle(r,i));p.innerHTML=`<div class="mur">${c.map(x=>`<div>${x}</div>`).join('')}</div>`}
 else p.innerHTML=`<div class="rayon">${fil().map(range).join('')}</div>`;
 neuve=null;
}
const vide=(t,b,a)=>`<div class="rien"><img src="img/recos.webp" alt=""><b>${t}</b><button class="bouton second" ${a}>${b}</button></div>`;

/* Réagir : un toucher. Le même toucher l'enlève. */
function reagir(id,v){const r=reco(id),avant=r.reac[MOI],met=avant!==v;if(met)r.reac[MOI]=v;else delete r.reac[MOI];
 const i=LISTE.indexOf(r.id);if(met&&v==='note'){if(i<0)LISTE.unshift(r.id)}else if(i>=0)LISTE.splice(i,1);
 r.frais=MOI;majReac(r,met?v:null);delete r.frais;compte();if(!met)return;
 partout(r.id,c=>{const z=$('.oeuvre,.papier,.pose',c);z.querySelectorAll('.jete').forEach(x=>x.remove());z.insertAdjacentHTML('beforeend',`<span class="jete ${v}"><img src="img/${{aime:'jaime',nul:'nul',note:'signet'}[v]}.webp" alt=""></span>`);const x=z.lastElementChild;setTimeout(()=>x.remove(),1500);
  const d=$('.dit',c);clearTimeout(r.t);if(v!=='note'){d.innerHTML=phrase(r,REAGIT[v][r.de]);d.classList.add('reagit')}r.t=setTimeout(()=>partout(r.id,k=>{const d=$('.dit',k);d.innerHTML=phrase(r);d.classList.remove('reagit')}),2800)})}
function ecrire(id,t){const r=reco(id);if(!t)return;r.mots.push([MOI,t,1]);majMots(r);r.mots.at(-1).length=2}

/* Les feuilles. */
const F=$('#feuille');
function feuille(html,pleine=false){F.classList.remove('grand');F.classList.toggle('pleine',pleine);F.innerHTML=html;if(!F.open)F.showModal();F.scrollTop=0}
const fermer=()=>F.close();
F.addEventListener('close',()=>{clearTimeout(roule);F.innerHTML='';if(vue!=='fil')dessiner()});
F.addEventListener('click',e=>{if(e.target===F)fermer()});
const croix=`<button class="rond fermer flotte" data-fermer aria-label="Fermer">${ic('croix')}</button>`;
let minuteur;
function dire(t,f){const m=$('#mot');m.innerHTML=(f?`<img src="img/p-${f}.webp" alt="">`:'')+net(t);try{m.hidePopover();m.showPopover()}catch{}clearTimeout(minuteur);minuteur=setTimeout(()=>{try{m.hidePopover()}catch{}},2600)}

function moment(f){const m=MOMENTS[f],moi=f===MOI;
 feuille(`<div class="corps"><div class="haut-feuille">${TETE(f)}<h2>${moi?'Toi, en ce moment':net(NOMS[f])}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <div class="tuiles">${Object.entries(VERBES).filter(([v])=>m[v]||moi).map(([v,[t]])=>{const o=O[m[v]];if(!o)return `<div class="tuile"><div class="vitrine vide-v">${ic({regarde:'tele',ecoute:'note',lit:'livre',joue:'manette'}[v])}</div><span><small>${t}</small><b>Rien</b></span><button class="bouton second petit" data-changer="${v}">${ic('plus')}Ajouter</button></div>`;
 const r=RECOS.find(x=>x.o===o.id&&x.de===f),g=r&&LISTE.includes(r.id);
 return `<div class="tuile">${vitrine(o,{nu:1})}<span><small>${t}</small><b>${net(o.titre)}</b></span>${moi?`<button class="bouton second petit" data-changer="${v}">${ic('crayon')}Changer</button>`:`<button class="bouton second petit${g?' ici':''}" data-prendre="${o.id}" data-chez="${f}" aria-pressed="${!!g}">${ic('signet')}Je note</button>`}</div>`}).join('')}</div></div>`)}

/* Recommander : chercher, puis faire parler sa figurine. */
let mode=null,choisi=null,pour=null;
function chercher(verbe=null){mode=verbe;choisi=null;pour=null;
 feuille(`<div class="corps"><div class="haut-feuille"><h2>${{regarde:'Tu regardes quoi ?',ecoute:'Tu écoutes quoi ?',lit:'Tu lis quoi ?',joue:'Tu joues à quoi ?'}[verbe]||'Recommander'}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <label class="saisie">${ic('recherche')}<input id="q" type="search" placeholder="${{regarde:'Un film, une série',ecoute:'Un album, un artiste',lit:'Un livre',joue:'Un jeu'}[verbe]||'Un film, un album, un jeu, un livre'}" aria-label="Chercher" autocomplete="off" enterkeyhint="search"></label>
 ${verbe?'':`<div class="portes"><button data-main="resto"><img src="img/burger.webp" alt="">Un resto</button><button data-main="vetement"><img src="img/tshirt.webp" alt="">Un vêtement</button></div>`}
 <div class="resultats" id="res"></div></div>`,true);resultats('');$('#q').focus({preventScroll:true})}
function resultats(q){const n=simple(q.trim()),ok=mode&&VERBES[mode][1];let l=Object.values(O).filter(o=>!o.main&&!['resto','vetement'].includes(o.type)&&(!ok||ok.includes(o.type)));
 if(n)l=l.filter(o=>simple(o.titre+' '+(o.sous||'')).includes(n)).slice(0,8);else if(mode)l=l.slice(0,8);else l=Object.values(MOMENTS[MOI]).map(i=>O[i]);
 $('#res').innerHTML=(!n&&!mode?'<p class="sous">Toi, en ce moment</p>':'')+l.map(o=>`<button data-choisir="${o.id}"><img class="${o.type==='musique'?'carre':''}" src="${net(o.image)}" alt="" loading="lazy"><span><b>${net(o.titre)}</b><small>${net([TYPES[o.type][0],o.sous].filter(Boolean).join(' · '))}</small></span>${ic('droite')}</button>`).join('')+(n&&!mode?`<button data-main="film" data-nom="${net(q.trim())}"><span class="tete grande">${ic('plus')}</span><span><b>Ajouter « ${net(q.trim())} »</b><small>Avec ta photo</small></span></button>`:n&&!l.length?'<p class="sous">Rien trouvé.</p>':'')}
function alamain(type,n=''){const t={resto:['Un resto','Le nom','La ville, le quartier'],vetement:['Un vêtement','Ce que c\'est','Le lien ou la boutique']}[type]||['Ajouter','Le titre','Une précision'];
 feuille(`<form class="corps" id="main" data-type="${type}"><div class="haut-feuille"><button type="button" class="rond" data-ouvrir aria-label="Retour">${ic('gauche')}</button><h2>${t[0]}</h2><button type="button" class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <div class="ajout"><label class="prise"><input type="file" accept="image/*" id="ph" aria-label="Ajouter une photo">${ic('photo')}Photo</label><div class="champs"><div class="saisie"><input id="mn" aria-label="${t[1]}" placeholder="${t[1]}" value="${net(n)}" maxlength="40" required autocomplete="off"></div><div class="saisie"><input id="ms" aria-label="${t[2]}" placeholder="${t[2]}" maxlength="60" autocomplete="off"></div></div></div>
 <button class="bouton large">Continuer</button></form>`,true)}
function composer(o){choisi=o;pour??='';
 feuille(`${croix}${vitrine(o)}<div class="corps">${quoi(o)}<div class="parole">${TETE(MOI)}<textarea class="dit" id="phrase" rows="2" maxlength="80" placeholder="Dis pourquoi…" aria-label="Ta phrase"></textarea></div>
 <div><p class="sous">Pour</p><div class="pour" id="pour"></div></div><button class="bouton large" data-publier>Publier</button></div>`);
 qui();$('#phrase').focus({preventScroll:true})}
const qui=()=>{const d=$('#pour').scrollLeft;$('#pour').innerHTML=`<button data-pour="" aria-pressed="${!pour}"><span class="tete tous">Tous</span>Tout le monde</button>`+Object.keys(COURT).map(f=>`<button data-pour="${f}" aria-pressed="${pour===f}"><img class="tete" src="img/p-${f}.webp" alt="">${COURT[f]}</button>`).join('');$('#pour').scrollLeft=d};
function publier(){const id=++suite,r={id,o:choisi.id,de:MOI,a:pour||undefined,quand:"à l'instant",dit:$('#phrase').value.trim(),reac:{},mots:[]};RECOS.unshift(r);neuve=id;vue='fil';ici=0;fermer();dessiner();scrollTo({top:0,behavior:'smooth'});dire("C'est publié.");
 const f=pour||'chat';setTimeout(()=>{r.reac[f]='note';r.frais=f;majReac(r);delete r.frais},3600);setTimeout(()=>{r.mots.push([f,'Je note.',1]);majMots(r);r.mots.at(-1).length=2},5600)}

/* Le tirage au sort dans sa liste. */
let roule;
function tirage(){const l=LISTE.map(reco);let i=Math.floor(Math.random()*l.length),tour=0;const fin=12+Math.floor(Math.random()*l.length);
 const tete=t=>`<div class="haut-feuille"><h2>${t}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>`;
 feuille(`<div class="corps">${tete('Tirage au sort')}<div class="roue"></div></div>`);
 const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const tourner=()=>{if(!F.open)return;const r=l[i%l.length],o=oeuvre(r);
  if(calme||tour>=fin){$('.corps',F).innerHTML=`${tete('Ce sera ça')}<div style="border-radius:24px;overflow:hidden">${vitrine(o)}</div>${quoi(o)}${parole(r)}<div class="deux"><button class="bouton second" data-tirage>Un autre</button><button class="bouton" data-va="${r.id}">Va pour ça</button></div>`;return}
  $('.roue',F).className='roue';void F.offsetWidth;$('.roue',F).className='roue tourne';$('.roue',F).innerHTML=objet(o);i++;tour++;roule=setTimeout(tourner,70+tour*tour*1.5)};tourner()}

/* Les gestes. */
const id=e=>e.closest('[data-carte]')?.dataset.carte;
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if('hors' in d){e.preventDefault();dire('La maquette montre seulement Recos.')}
 else if(d.style){style=d.style;vue='fil';fermer();dessiner();scrollTo(0,0)}
 else if(d.vue){e.preventDefault();vue=d.vue;dessiner();if(scrollY>90)scrollTo(0,0)}
 else if(d.pas)pas(+d.pas)
 else if('parler' in d){const c=b.closest('[data-carte]'),z=$('.billet',c),o=z.hidden;fermerBillets();z.hidden=!o;b.setAttribute('aria-expanded',o);if(o){z.style.translate='';const q=z.getBoundingClientRect(),m=$('#page').getBoundingClientRect(),x=q.right>m.right-8?m.right-8-q.right:q.left<m.left?m.left-q.left:0;if(x)z.style.translate=x+'px 0'}if(o)$('input',z).focus({preventScroll:true})}
 else if(d.reagir)reagir(id(b),d.reagir)
 else if('pret' in d){const r=reco(id(b)),i=r.mots.findIndex(m=>m[0]===MOI&&m[1]===b.textContent);if(i<0)ecrire(r.id,b.textContent);else{r.mots.splice(i,1);majMots(r)}}
 else if('tous' in d){const r=reco(id(b));b.closest('.mots').innerHTML=mots(r,1)}
 else if(d.voir){feuille(lieu(reco(d.voir),1),true);F.classList.add('grand');caler($('.lieu',F))}
 else if(d.ranger){const i=b.closest('[data-id]').dataset.id;reagir(i,d.ranger);dessiner();dire(d.ranger==='aime'?'Validé.':'Nul, noté.',reco(i).de)}
 else if('fermer' in d)fermer()
 else if(b.id==='ouvrir'||'ouvrir' in d)chercher()
 else if(d.moment)moment(d.moment)
 else if(d.changer)chercher(d.changer)
 else if(d.prendre){let r=RECOS.find(x=>x.o===d.prendre&&x.de===d.chez);if(!r){r={id:++suite,o:d.prendre,de:d.chez,quand:'en ce moment',dit:'',reac:{},mots:[],muet:1};RECOS.push(r)}reagir(r.id,'note');const g=LISTE.includes(r.id);b.classList.toggle('ici',g);b.setAttribute('aria-pressed',g)}
 else if(d.main)alamain(d.main,d.nom)
 else if(d.choisir){if(mode){MOMENTS[MOI][mode]=d.choisir;moment(MOI)}else composer(O[d.choisir])}
 else if('pour' in d){pour=d.pour;qui()}
 else if('publier' in d)publier()
 else if('tirage' in d)tirage()
 else if(d.va){const f=reco(d.va).de;fermer();dire('Bon choix. Tu me diras.',f)}
});
const fermerBillets=()=>document.querySelectorAll('.billet:not([hidden])').forEach(z=>{z.hidden=true;$('.parler',z.parentNode)?.setAttribute('aria-expanded',false)});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.billet,.parler'))fermerBillets()});
/* D'une reco à l'autre : glisser, ou les flèches du clavier. */
let depart=null;
document.addEventListener('pointerdown',e=>{depart=e.target.closest('#page .lieu')&&!e.target.closest('.pretes,input')?[e.clientX,e.clientY]:null});
document.addEventListener('pointerup',e=>{if(!depart)return;const x=e.clientX-depart[0],y=e.clientY-depart[1];depart=null;if(Math.abs(x)>50&&Math.abs(x)>1.5*Math.abs(y))pas(x<0?1:-1)});
document.addEventListener('keydown',e=>{if(vue==='fil'&&style==='lieu'&&!F.open&&!e.target.matches('input,textarea')&&/^Arrow(Left|Right)$/.test(e.key))pas(e.key==='ArrowLeft'?-1:1)});
/* Envoyer ne ferme pas le clavier. */
document.addEventListener('mousedown',e=>{if(e.target.closest('.ecrire .rond'))e.preventDefault()});
document.addEventListener('input',e=>{if(e.target.id==='q')resultats(e.target.value);if(e.target.id==='ph'&&e.target.files[0]){const u=URL.createObjectURL(e.target.files[0]);e.target.parentNode.querySelector('img')?.remove();e.target.insertAdjacentHTML('afterend',`<img src="${u}" alt="">`)}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 if(f.id==='main'){const t=f.dataset.type,p=$('.prise img',f)?.src,id='m'+(++suite);O[id]={id,main:1,type:t,titre:$('#mn').value.trim()||'Sans nom',sous:$('#ms').value.trim(),image:p||(t==='resto'?'img/burger.webp':t==='vetement'?'img/tshirt.webp':'img/recos.webp'),dessin:!p};composer(O[id])}
 else if('mot' in f.dataset){const i=$('input',f);ecrire(id(f),i.value.trim());i.value=''}});

document.querySelectorAll('[data-nav]').forEach(n=>n.innerHTML=[['maison','Accueil'],['trophee','The Jungles'],['recos','Recos'],['manette','Jeux'],['bazar','Bazar']].map(([i,t])=>`<a href="#" ${i==='recos'?'aria-current="page" data-vue="fil"':'data-hors'}><img class="jouet" src="img/${i}.webp" alt="">${n.classList.contains('menu')?`<span>${t}</span>`:t}</a>`).join(''));
dessiner();
}
