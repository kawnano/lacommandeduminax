/* Recos · maquette à manipuler. Tout se passe dans la page : rien n'est envoyé ni gardé. */
{
const $=(s,d=document)=>d.querySelector(s);
const net=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const simple=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase();
const TRAITS={plus:'M12 5v14M5 12h14',coche:'M5 12.5 10 17.5 19 7',croix:'M6 6l12 12M18 6 6 18',gauche:'M14.5 5 7.5 12l7 7',droite:'M9.5 5l7 7-7 7',recherche:'M10.5 4.5a6 6 0 1 0 .01 0ZM15 15l5 5',crayon:'M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3',photo:'M4 7h4l1.5-2.5h5L16 7h4v12H4ZM12 9.5a3.2 3.2 0 1 0 .01 0Z',
signet:'M7 4h10v16l-5-4-5 4Z',fleche:'M12 19V5M6 11l6-6 6 6',coeur:'M12 20 4.6 12.6a4.7 4.7 0 0 1 6.7-6.6l.7.7.7-.7a4.7 4.7 0 0 1 6.7 6.6Z',film:'M4 5h16v14H4ZM8 5v14M16 5v14M4 9.7h4M4 14.300h4M16 9.700h4M16 14.300h4',tele:'M3.500 7h17v11h-17ZM8.500 21h7M8.500 3.500 12 7l3.500-3.500',note:'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 9 18ZM19 16a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 19 16Z',livre:'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500v13',
manette:'M6 8h12a4 4 0 0 1 3.900 4.900l-1 4A3 3 0 0 1 15.600 18L14 16h-4l-1.600 2a3 3 0 0 1-5.300-1.100l-1-4A4 4 0 0 1 6 8ZM8 11v3M6.500 12.500h3M16.500 12.500h.01',couverts:'M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21v-7h-2.500c0-6 1-10 2.500-11Z',etiquette:'M4 12V4h8l8 8-8 8ZM8 8h.01'};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAITS[n]}"/></svg>`;
const NOMS={nain:'Le Nain',gobelin:'Le Roi gobelin',chat:'Le Chat',parrain:'Le Parrain',randonneur:'Le Randonneur',coureur:'Le Roi du mercato',gorille:'Le Gorille',ours:"L'Ours",durag:'Le Dealer'};
const COURT={gobelin:'Gobelin',chat:'Chat',parrain:'Parrain',randonneur:'Randonneur',coureur:'Mercato',gorille:'Gorille',ours:'Ours',durag:'Dealer'};
const MOI='nain',nom=f=>f===MOI?'Toi':NOMS[f];
const TYPES={film:['Film','film'],serie:['Série','tele'],anime:['Animé','tele'],musique:['Musique','note'],playlist:['Playlist','note'],livre:['Livre','livre'],jeu:['Jeu','manette'],resto:['Resto','couverts'],bonplan:['Bon plan','etiquette']};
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
 {id:93,o:'casque',de:'coureur',quand:'hier',dit:'Moitié prix jusqu\'à dimanche.',reac:{chat:'note',gorille:'aime'},mots:[['chat','Merci, le mien a lâché.']]},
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
/* Tout ce qui a été conseillé avant, sans date limite. [œuvre, qui, quand, sa phrase, j'aime, nul, je note] */
const MUR=[
 ['lahaine','parrain','en octobre','Le film que tout le monde cite et que personne n\'a vu.'],
 ['dune2','randonneur','en novembre','Prends la plus grande salle.','ours chat'],['parasite','chat','en octobre','Ne regarde pas la bande-annonce.','gorille durag'],['gladiator','gorille','en septembre','Je pleure à chaque fois.','ours'],
 ['heat','durag','cet été','La fusillade, volume à fond.','parrain'],['montecristo','ours','en novembre','Trois heures, zéro pipi.','chat randonneur parrain'],['spiderverse','coureur','en octobre','Chaque image est un poster.','','gobelin'],
 ['shogun','randonneur','en novembre','Accroche-toi deux épisodes.','parrain'],['andor','chat','en octobre','Même si tu détestes Star Wars.'],['adolescence','ours','en septembre','Quatre épisodes, quatre plans.','gorille chat'],['peaky','durag','cet été','Pour la démarche.','parrain','chat'],['breakingbad','gobelin','cet été','Oui, encore.','ours durag coureur'],['arcane','nain','en novembre','La saison 2 m\'a cassé.','chat'],
 ['soprano','parrain','en septembre','On ne discute pas.','ours'],['truedetective','gorille','en octobre','La saison 1. Que la 1.','','','durag'],['fargo','parrain','cet été','Il neige et ça tire.'],['bref','coureur','en novembre','Tu te reconnais dans dix minutes.','gorille ours'],
 ['frieren','randonneur','en octobre','Il ne se passe rien et je pleure.','chat gobelin'],['vinland','gorille','en novembre','Je n\'ai pas d\'ennemis.','ours'],['hxh','gobelin','cet été','L\'arc des fourmis.','coureur'],['monster','durag','en septembre','Tu vas fermer ta porte à clé.'],['bebop','chat','cet été','Rien que pour le générique.','parrain'],
 ['discovery','gobelin','cet été','Le ménage passe tout seul.','chat ours'],['deuxfreres','coureur','en septembre','La 4. Merci.','durag'],['butterfly','chat','en octobre','Lis les paroles en même temps.'],['chromakopia','gorille','en novembre','Mieux à la troisième écoute.','','coureur'],['ipseite','durag','cet été','Dans la voiture, la nuit.','coureur'],['jvlivs','parrain','en septembre','Du cinéma sans image.','durag ours'],['gnx','coureur','en novembre','Pour courir.','gorille'],['civilisation','ours','en octobre','Jusqu\'au bout, le dernier titre.'],['ram','randonneur','cet été','Avec de vraies enceintes.','chat'],['graduation','gorille','en octobre','Avant chaque séance.','coureur'],
 ['etranger','chat','en septembre','Cent pages, deux heures.','randonneur'],['alchimiste','coureur','cet été','Ma mère me l\'a offert.','','parrain'],['hobbit','gobelin','en octobre','Mes cousins sont mal décrits.','randonneur'],['shoedog','coureur','en novembre','L\'histoire de Nike, par son patron.'],
 ['expedition33','nain','en novembre','La musique, déjà.','chat randonneur'],['silksong','chat','en octobre','J\'ai cassé une manette.','','ours'],['eldenring','gobelin','cet été','Demande-moi de l\'aide.','chat'],['hades2','durag','en octobre','Une partie, vingt minutes.'],['ittakestwo','ours','en septembre','À deux, sur le canapé.','coureur'],['rdr2','ours','cet été','Je n\'ai fait que pêcher.','parrain randonneur'],
 ['sushi','randonneur','en novembre','Prenez le menu du midi.','chat'],['veste','coureur','en octobre','Friperie, au fond à gauche.'],['cafetiere','ours','en octobre','Trois cafés dehors et elle est remboursée.','parrain']];
MUR.forEach(([o,de,quand,dit,aime='',nul='',note=''],i)=>RECOS.push({id:20+i,o,de,quand,dit,vieux:1,mots:[],reac:Object.fromEntries([[aime,'aime'],[nul,'nul'],[note,'note']].flatMap(([l,v])=>l.split(' ').filter(Boolean).map(f=>[f,v])))}));
RECOS.splice(4,0,{id:90,o:'pl-nuit',de:'durag',quand:'5 h',dit:'Vitres ouvertes, obligatoire.',reac:{parrain:'aime',chat:'note'},mots:[['parrain','La 6, tous les soirs.']]});
RECOS.splice(9,0,{id:91,o:'pl-seance',de:'gorille',quand:'hier',dit:'Dix-huit titres, zéro excuse.',reac:{coureur:'aime',ours:'nul'},mots:[['ours','J\'ai tenu deux titres.']]});
RECOS.push({id:92,o:'pl-refuge',de:'randonneur',quand:'en août',dit:'Quatre heures de montée.',vieux:1,reac:{ours:'aime'},mots:[]});
const LISTE=[14,11,8,13];for(const i of LISTE)RECOS.find(r=>r.id===i).reac.nain='note';
const REAC=[['aime',"J'aime",'jaime'],['nul','Nul','nul'],['note','Je note','signet']];
/* Des mots tout prêts, envoyés d'un toucher ; le même toucher les retire. */
const PRETS={film:['Je lance ça ce soir','Vu deux fois','Surcoté'],serie:['Je lance ça ce soir','Déjà finie','Surcotée'],anime:['Je commence ce soir','Déjà fini','Trop long'],musique:['En boucle','Pas mon truc','La 3 !'],playlist:['En boucle','Je te la vole','Il manque PNL'],livre:['Tu me le prêtes ?','Déjà lu','J\'ai abandonné'],jeu:['On y joue à deux ?','J\'y passe mes nuits','J\'ai lâché'],resto:['On y va quand ?','J\'y suis allé','Trop cher'],bonplan:['J\'en profite','Il me le faut','Encore valable ?']};
const MOMENTS={
 nain:{regarde:'arcane',ecoute:'gnx',joue:'expedition33'},
 ours:{regarde:'severance',joue:'rdr2'},chat:{regarde:'parasite',ecoute:'lux',joue:'balatro',lit:'etranger'},gorille:{regarde:'vinland',ecoute:'graduation'},
 parrain:{regarde:'soprano',ecoute:'jvlivs'},gobelin:{regarde:'onepiece',joue:'eldenring'},coureur:{regarde:'spiderverse',joue:'fm',ecoute:'deuxfreres'},randonneur:{lit:'dunelivre',regarde:'frieren'},durag:{ecoute:'anderson',regarde:'heat'}};
const VERBES={regarde:['Regarde',['film','serie','anime']],ecoute:['Écoute',['musique']],lit:['Lit',['livre']],joue:['Joue à',['jeu']]};
const REAGIT={
 aime:{ours:'Je le savais !',gorille:'Voilà.',parrain:'Tu as du goût, petit.',chat:'Enfin quelqu\'un.',durag:'De rien.',coureur:'Bonne recrue.',randonneur:'Ravi.',gobelin:'Le roi a toujours raison.'},
 nul:{ours:'Tu me fais de la peine.',gorille:'Refais une série.',parrain:'On en reparlera.',chat:'Tu n\'as rien compris.',durag:'Pas remboursé.',coureur:'Je te vends.',randonneur:'Dommage.',gobelin:'Au cachot.'}};

let tri=null,neuve=null;
const reco=id=>RECOS.find(r=>r.id===+id),oeuvre=r=>O[r.o];
const genre=t=>({musique:'disque',playlist:'disque',livre:'livre',jeu:'boite',resto:'photo',bonplan:'photo'}[t]||'affiche');
const NOMLIEU={cinema:'Le cinéma',salon:'Le salon',disques:'Les disques',biblio:'La biblio',arcade:"L'arcade",resto:'Le resto',affaires:'Les bons plans'};
const LIEU={film:'cinema',serie:'salon',anime:'salon',musique:'disques',playlist:'disques',livre:'biblio',jeu:'arcade',resto:'resto',bonplan:'affaires'};

/* Les morceaux d'une reco, les mêmes dans les trois présentations. */
const objet=o=>{const g=genre(o.type);return `<span class="objet ${g}">${g==='disque'?'<i class="vinyle"></i>':''}<img class="face${o.dessin?' dessin':''}" src="${net(o.image)}" alt="" loading="lazy"></span>`};
const vitrine=o=>`<div class="vitrine"${o.fond?` style="--f:url(${o.fond})"`:''}>${objet(o)}</div>`;
const adresse=t=>{t=t.trim();if(!/^https?:\/\//i.test(t)){if(!/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(t))return null;t='https://'+t}try{const u=new URL(t);return u.hostname.includes('.')?u.href:null}catch{return null}};
const site=l=>new URL(l).hostname.replace(/^www\./,'');
const lienOu=(h,i,t)=>`<a href="${net(h)}" target="_blank" rel="noopener noreferrer"><img src="img/${i}.webp" alt="">${net(t)}</a>`;
/* Écouter ou regarder : chacun choisit son service une fois, ensuite un toucher suffit. */
const SERVICES={spotify:['Spotify','#1ed760',q=>`https://open.spotify.com/search/${q}/albums`],youtube:['YouTube Music','#ff3b30',q=>`https://music.youtube.com/search?q=${q}`],apple:['Apple Music','#ff5c8a',q=>`https://music.apple.com/fr/search?term=${q}`]};
const PLAYLIST={spotify:/^https:\/\/open\.spotify\.com\/(intl-\w+\/)?playlist\/\w+/,youtube:/^https:\/\/(music|www)\.youtube\.com\/.*[?&]list=/,apple:/^https:\/\/music\.apple\.com\/.*playlist\//};
const chezQui=l=>Object.keys(PLAYLIST).find(s=>PLAYLIST[s].test(l||''));
let service=null;const importees={};
const VIDEO=['film','serie','anime'],stremio=o=>{const t=o.type==='film'?'movie':'series';return 'https://web.stremio.com/#/'+(o.imdb?`detail/${t}/${o.imdb}${t==='movie'?'/'+o.imdb:''}`:'search?search='+encodeURIComponent(o.titre))};
const album=(o,s)=>SERVICES[s][2](encodeURIComponent(`${o.titre} ${o.sous||''}`.trim()));
const dehors=(h,i,t,s,plus='')=>`<a href="${net(h)}" target="_blank" rel="noopener noreferrer"${plus}><img src="img/${i}.webp" alt=""><span>${net(t)}<small>${net(s)}</small></span></a>`;
const lire=o=>{if(VIDEO.includes(o.type))return dehors(stremio(o),'lecture','Regarder','Stremio');
 if(o.type==='musique')return service&&!o.pas?.includes(service)?dehors(album(o,service),'lecture','Écouter',SERVICES[service][0]):`<button data-ecouter="${o.id}"><img src="img/lecture.webp" alt=""><span>Écouter${service?`<small>Pas sur ${SERVICES[service][0]}</small>`:''}</span></button>`;
 if(o.type==='playlist'){const e=importees[o.id];return (o.source?dehors(o.source,'lecture','Écouter',SERVICES[o.chez][0]):`<button data-exemple><img src="img/lecture.webp" alt=""><span>Écouter<small>${SERVICES[o.chez][0]}</small></span></button>`)+`<button data-importer="${o.id}" class="${e||''}"${e?' disabled':''}><img src="img/cassette.webp" alt=""><span>${e==='fait'?'Importée':e?'Import…':'Importer'}${service?`<small>${SERVICES[service][0]}</small>`:''}</span></button>`}
 return ''};
const majOu=()=>document.querySelectorAll('[data-ou]').forEach(z=>z.outerHTML=ou(O[z.dataset.ou]));
const ou=o=>{const l=lire(o)+(o.lieu||o.plan?lienOu(o.plan||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((o.type==='resto'?o.titre+' ':'')+o.lieu),'lieu',o.lieu||'La carte'):'')+(o.lien?lienOu(o.lien,'lien',site(o.lien)):'');return l?`<div class="ou" data-ou="${o.id}">${l}</div>`:''};
const quoi=o=>`<div class="quoi"><b>${net(o.titre)}</b>${o.sous?`<small>${net(o.sous)}</small>`:''}</div>`;
const parole=r=>`<div class="parole">${TETE(r.de)}<p class="dit">${phrase(r)}</p></div>`;
const phrase=(r,t=r.dit)=>{const o=oeuvre(r);return `${t?`<b>${net(t)}</b>`:''}<small>${net(nom(r.de))}${r.a?` pour ${r.a===MOI?'toi':net(NOMS[r.a].replace(/^L/,'l'))}`:''} · ${net(r.quand)}</small><small class="titre">${net(o.titre)}${o.sous?', '+net(o.sous):''}</small>`};
const reactions=(r,vif)=>REAC.map(([v,t,i])=>{const g=Object.keys(r.reac).filter(f=>r.reac[f]===v).sort((a,b)=>(b===MOI)-(a===MOI)),fige=r.de===MOI,b=fige?'div':'button';if(fige&&!g.length)return '';
 return `<${b} class="jeton${vif===v?' vif':''}"${fige?'':` data-reagir="${v}" aria-pressed="${r.reac[MOI]===v}"`} aria-label="${net(t)}${g.length?', '+g.length:''}"><img class="jouet3d" src="img/${i}.webp" alt=""><span class="gens">${g.slice(0,3).map(f=>`<img src="img/p-${f}.webp" alt="" title="${net(nom(f))}"${r.frais===f?' class="arrive"':''}>`).join('')}</span><span class="nom">${t}</span></${b}>`}).join('');
const mots=(r,tout)=>{const l=tout?r.mots:r.mots.slice(-1),n=r.mots.length-l.length;return l.map((m,i)=>`<li${m[2]&&i===l.length-1?' class="arrive"':''}>${TETE(m[0])}<span><b>${net(nom(m[0]))}</b> ${net(m[1])}</span>${n?`<button class="plus-mots" data-tous aria-label="Voir les ${n+1} mots">+${n}</button>`:''}</li>`).join('')};
const prets=r=>PRETS[oeuvre(r).type].map(t=>`<button type="button" class="pret" data-pret aria-pressed="${r.mots.some(m=>m[0]===MOI&&m[1]===t)}">${net(t)}</button>`).join('');
const ecrire_=r=>`<form class="ecrire" data-mot><div class="saisie">${TETE(MOI)}<input aria-label="Écrire un mot sur ${net(oeuvre(r).titre)}" placeholder="Écrire un mot" maxlength="120" autocomplete="off" enterkeyhint="send"><button class="rond" aria-label="Envoyer">${ic('fleche')}</button></div>${r.de===MOI?'':`<div class="pretes">${prets(r)}</div>`}</form>`;

/* L'œuvre en grand, dans un lieu en 3D selon son genre : la fenêtre qui s'ouvre quand on touche l'affiche. */
const lieu=(r,deListe)=>{const o=oeuvre(r),n=LIEU[o.type],d=DECORS[n];return `<article class="lieu seule" data-carte="${r.id}" data-lieu="${n}" style="--sol:${d.sol}" aria-label="${net(o.titre)}">
 <img class="decor" src="img/d-${n}.webp" alt=""><i class="nuit"></i>
 <div class="oeuvre"><img src="${net(o.image)}" alt=""${o.dessin?' class="dessin"':''}></div>
 <button class="rond ferme" ${deListe?'data-liste aria-label="Retour à ma liste"':'data-fermer aria-label="Fermer"'}>${ic('croix')}</button>
 <div class="bande">${parole(r)}${ou(o)}<div class="reac" role="group" aria-label="Réagir">${reactions(r)}</div><div class="dire"><ul class="mots">${mots(r)}</ul>${ecrire_(r)}</div></div></article>`};
/* L'œuvre tombe pile dans le cadre du décor ; le décor couvre toujours tout l'écran. */
function caler(s){if(!s)return;const d=DECORS[s.dataset.lieu],L=s.clientWidth,H=s.clientHeight,b=$('.bande',s).offsetTop,haut=16*parseFloat(getComputedStyle(s).getPropertyValue('--haut')),large=L>=880;
 const ratio=1.5*d.l/d.h,carre=ratio>.9,place=b-haut-(large?26:24);
 let h=large?Math.min(place,.58*H)*(carre?.84:1):Math.min(place,(carre?.76:.68)*L/ratio),dh=Math.max(h/d.h,L/1.5);h=dh*d.h;
 const w=h*ratio,x=(L-w)/2,y=Math.min(haut+Math.max(0,place-h)*.5,d.y*dh),k=$('.decor',s).style,o=$('.oeuvre',s).style;
 k.width=dh*1.5+'px';k.height=dh+'px';k.left=x-d.x*dh*1.5+'px';k.top=y-d.y*dh+'px';o.width=w+'px';o.height=h+'px';o.left=x+'px';o.top=y+'px';s.style.setProperty('--fin',Math.min(100,(y-d.y*dh+dh)/H*100)+'%');s.style.setProperty('--milieu',y+h/2+'px')}
/* Sur grand écran, l'œuvre est posée dans son lieu en 3D : elle tombe pile dans le cadre du décor, qui remplit toute la place. */
const large=matchMedia('(min-width:46rem)');
function cadrer(s){const k=$('.decor',s).style,o=$('.oeuvre',s).style;if(!large.matches){k.cssText=o.cssText='';return}
 const d=DECORS[s.dataset.lieu],L=s.clientWidth,H=s.clientHeight;if(!L)return;const ratio=1.5*d.l/d.h;
 const h=Math.max(Math.min(H*.84,L*.8/ratio),d.h*H,d.h*L/1.5),dh=h/d.h,w=h*ratio,x=Math.min(d.x*dh*1.5,Math.max((L-w)/2,L-dh*1.5+d.x*dh*1.5)),y=Math.min(d.y*dh,Math.max((H-h)/2,H-dh+d.y*dh));
 k.width=dh*1.5+'px';k.height=dh+'px';k.left=x-d.x*dh*1.5+'px';k.top=y-d.y*dh+'px';o.width=w+'px';o.height=h+'px';o.left=x+'px';o.top=y+'px'}
large.addEventListener('change',()=>document.querySelectorAll('.lieu3d').forEach(cadrer));
const tailles=new ResizeObserver(l=>l.forEach(e=>cadrer(e.target)));

/* Le menu : un objet par thème. Celui qu'on touche filtre toute la page et lui donne son décor. */
const TRI={tout:['recos','Tout'],cinema:['film','Films','film'],salon:['tele','Séries','série'],disques:['disque','Musique','album'],biblio:['livre','Livres','livre'],arcade:['manette','Jeux','jeu'],resto:['burger','Restos','resto'],affaires:['bonplan','Bons plans','bon plan']};
const lieuDe=r=>LIEU[oeuvre(r).type];
/* Toutes les recos, au même format, sans classement : les dernières d'abord, avec une plus ancienne glissée toutes les deux pour qu'aucune ne se perde. */
const melange=l=>{const p={};l.forEach(r=>(p[lieuDe(r)]??=[]).push(r));const s=[];for(let i=0;s.length<l.length;i++)Object.values(p).forEach(q=>q[i]&&s.push(q[i]));return s};
const suiteDe=()=>{const l=RECOS.filter(r=>!r.muet&&(!tri||lieuDe(r)===tri)),n=l.filter(r=>!r.vieux),v=melange(l.filter(r=>r.vieux)),s=[];while(n.length||v.length){s.push(...n.splice(0,2));if(v.length)s.push(v.shift())}return s};

/* Une reco : qui la conseille, l'œuvre en entier, les réactions juste dessous, puis le titre, la phrase et les mots. */
const reponses=(r,tout)=>{const l=tout?r.mots:r.mots.slice(-2),n=r.mots.length-l.length;return (n?`<li class="suite"><button data-tous>Voir ${n===1?'le mot précédent':`les ${n} mots précédents`}</button></li>`:'')+l.map((m,i)=>`<li${m[2]&&i===l.length-1?' class="arrive"':''}>${TETE(m[0])}<p><b>${net(nom(m[0]))}</b> ${net(m[1])}</p></li>`).join('')};
const precision=o=>o.type==='resto'&&o.sous?net(o.sous):TYPES[o.type][0]+(o.sous?`, ${net(o.sous)}`:'');
/* Encore dedans : c'est dit à côté de l'heure, plus besoin d'une rangée à part. */
const encore=r=>{const v=Object.entries(MOMENTS[r.de]||{}).find(([,i])=>i===r.o);return v?` · ${{regarde:'le regarde',ecoute:"l'écoute",lit:'le lit',joue:'y joue'}[v[0]]} en ce moment`:''};
const forme=o=>o.r||{musique:1,playlist:1,resto:.926,bonplan:.926}[o.type]||(o.main?1:.667);
const post=r=>{const o=oeuvre(r),n=r.mots.length;return `<article class="post${neuve===r.id?' neuve':''}" data-carte="${r.id}">
 <header><button class="de-qui" data-moment="${r.de}">${TETE(r.de)}<span><b>${net(nom(r.de))}</b><small>${net(r.quand)}${encore(r)}${r.a?` · pour ${r.a===MOI?'toi':net(NOMS[r.a].replace(/^L/,'l'))}`:''}</small></span></button></header>
 <button class="visuel" data-voir="${r.id}" aria-label="${net(o.titre)}, en grand"><span class="lieu3d" data-lieu="${LIEU[o.type]}" style="--forme:${forme(o)}"><img class="decor" src="img/d-${LIEU[o.type]}.webp" alt="" loading="lazy"><span class="oeuvre"><img src="${net(o.image)}" alt=""${o.dessin?' class="dessin"':''}></span></span></button>
 <div class="gestes"><div class="reac" role="group" aria-label="Réagir">${reactions(r)}</div><button class="jeton parler" data-parler aria-expanded="false" aria-label="Écrire un mot${n?`, ${n}`:''}"><img class="jouet3d" src="img/bulle.webp" alt=""><b class="nb-mots">${n||''}</b></button></div>
 <div class="corps-post"><div class="nom-oeuvre"><h2>${net(o.titre)}</h2><small>${precision(o)}</small>${ou(o)}</div>
 ${r.dit?`<p class="dit bulle-dit">${net(r.dit)}</p>`:''}<ul class="mots">${reponses(r)}</ul><div class="echange" hidden>${ecrire_(r)}</div></div></article>`};

/* Une figurine me dit un mot. */
const dialogue=(t,f='gobelin')=>`<div class="dialogue"><p class="d-eux">${TETE(f)}<span>${t}</span></p></div>`;

/* Où le trouver : une épingle ouvre la carte, un maillon ouvre le lien. */

/* La même reco peut être affichée deux fois (le fil et la fenêtre) : on met à jour ses morceaux partout, sans redessiner. */
const partout=(id,f)=>document.querySelectorAll(`[data-carte="${id}"]:not(.part)`).forEach(f);
const majReac=(r,vif)=>partout(r.id,c=>{const v=document.activeElement?.closest?.('[data-reagir]')?.dataset.reagir,la=c.contains(document.activeElement);$('.reac',c).innerHTML=reactions(r,vif);if(la&&v)$(`[data-reagir="${v}"]`,c)?.focus({preventScroll:true})});
const majMots=(r,tout)=>partout(r.id,c=>{const k=$('.nb-mots',c);if(k)k.textContent=r.mots.length||'';$('.mots',c).innerHTML=(c.matches('.post')?reponses:mots)(r,tout||'tout' in c.dataset);c.querySelectorAll('[data-pret]').forEach(b=>b.setAttribute('aria-pressed',r.mots.some(m=>m[0]===MOI&&m[1]===b.textContent)))});

/* La page. */
const compte=()=>$('#nb').textContent=LISTE.length||'';
function dessiner(){compte();if(tri)document.body.dataset.lieu=tri;else delete document.body.dataset.lieu;
 if(!$('#tri').children.length)$('#tri').innerHTML=Object.entries(TRI).map(([n,[i,t]])=>`<button data-tri="${n}"><img src="img/${i}.webp" alt=""><span>${t}</span></button>`).join('');
 document.querySelectorAll('[data-tri]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tri===(tri||'tout')));
 $('#enseigne').hidden=!tri;$('#enseigne').innerHTML=tri?`<span>${NOMLIEU[tri]}</span>`:'';
 file=suiteDe();montre=8;etaler();neuve=null}

/* Le fil : une affiche à la fois. La suite arrive en descendant. */
let file=[],montre=0;
const poser=l=>{$('#fin').insertAdjacentHTML('beforebegin',l.map(post).join(''));document.querySelectorAll('.lieu3d:not([data-la])').forEach(s=>{s.dataset.la='';cadrer(s);tailles.observe(s)})};
function etaler(){tailles.disconnect();$('#page').innerHTML=`<div class="fin" id="fin"></div>`;poser(file.slice(0,montre));boucler()}
const boucler=()=>{if(montre>=file.length&&$('#fin')&&!$('#fin').children.length)$('#fin').innerHTML=dialogue('Tu as tout vu.')};
function descendre(){while(montre<file.length&&$('#fin').getBoundingClientRect().top<innerHeight*2)poser(file.slice(montre,montre+=6));boucler()}
addEventListener('scroll',descendre,{passive:true});addEventListener('resize',descendre);

/* Ma liste : les affiches gardées, dans une feuille qui s'ouvre par-dessus. */
function liste(){const l=LISTE.map(reco);
 feuille(`<div class="corps"><div class="haut-feuille"><h2>Ma liste</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 ${l.length?`${l.length>1?`<button class="de" data-tirage><img src="img/de.webp" alt=""><b>Le dé choisit pour toi</b></button>`:''}<ul class="affiches liste">${l.map((r,i)=>`<li data-id="${r.id}" style="--i:${(i*37%7)-3}"><button class="collee ${genre(oeuvre(r).type)}" data-voir="${r.id}" aria-label="${net(oeuvre(r).titre)}, en grand"><img src="${net(oeuvre(r).image)}" alt=""${oeuvre(r).dessin?' class="dessin"':''}><img class="tete" src="img/p-${r.de}.webp" alt="${net(NOMS[r.de])}"></button><b>${net(oeuvre(r).titre)}</b><div class="vu"><button data-ranger="aime" aria-label="Vu, j'aime"><img src="img/jaime.webp" alt=""></button><button data-ranger="nul" aria-label="Vu, nul"><img src="img/nul.webp" alt=""></button></div></li>`).join('')}</ul>`:dialogue('Rien pour le moment. Touche un marque-page.')}</div>`,true)}

/* Réagir : un toucher. Le même toucher l'enlève. */
const dite=(c,r,t=r.dit)=>c.matches('.post')?net(t):phrase(r,t);
/* La tomate part d'où on l'a lancée, vole jusqu'à la cible et s'y écrase : la cible tremble, le jus éclabousse et coule, puis tout s'essuie. */
const calme=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,alea=(a,b)=>a+Math.random()*(b-a);
function tomate(depuis,cible,garde){if(!cible)return Promise.resolve();
 const c=cible.getBoundingClientRect(),L=Math.min(c.width,c.height),fx=alea(.42,.58),
 /* au milieu de ce qu'on voit de l'affiche, même quand elle dépasse de l'écran */
 h0=Math.max(c.top,garde?0:70),h1=Math.min(c.bottom,innerHeight),fy=garde?alea(.46,.58):h1-h0>60?((h0+(h1-h0)*alea(.4,.54))-c.top)/c.height:.45;
 const ecraser=()=>{const e=document.createElement('span');e.className='eclat';e.style.cssText=`left:${fx*100}%;top:${fy*100}%;--l:${L*(garde?.92:.86)}px`;
  e.innerHTML=`<img src="img/eclat.webp" alt="" style="rotate:${alea(-180,180)}deg">`+[...Array(5)].map((_,i)=>`<i class="coulure" style="left:${50+(i-2)*13+alea(-4,4)}%;top:${alea(56,68)}%;width:${alea(2.4,4.6)}%;--h:${alea(18,48)}%;animation-delay:${alea(.25,.7)}s"></i>`).join('');cible.append(e);
  if(calme()){if(!garde)setTimeout(()=>e.remove(),1800);return}
  e.firstChild.animate([{scale:.15},{scale:1.16,offset:.3},{scale:.95,offset:.55},{scale:1}],{duration:380,easing:'ease-out'});
  for(let i=0;i<14;i++){const g=document.createElement('i');g.className='giclure';const a=Math.PI*2*i/14+alea(-.2,.2),d=L*alea(.5,.95),t=L*alea(.025,.07);g.style.cssText=`width:${t}px;height:${t}px`;e.append(g);
   g.animate([{translate:'0 0',scale:1},{translate:`${Math.cos(a)*d}px ${Math.sin(a)*d}px`,scale:1,offset:.55},{translate:`${Math.cos(a)*d*1.1}px ${Math.sin(a)*d*1.1+L*.35}px`,scale:.3,opacity:0}],{duration:alea(520,820),easing:'cubic-bezier(.1,.7,.4,1)',fill:'both'}).onfinish=()=>g.remove()}
  cible.animate([{translate:'0 0',rotate:'0deg'},{translate:'2% -2.5%',rotate:'2.2deg'},{translate:'-1.6% 1.4%',rotate:'-1.6deg'},{translate:'.8% -.6%',rotate:'.8deg'},{translate:'0 0',rotate:'0deg'}],{duration:420,easing:'ease-out'});navigator.vibrate?.(35);
  if(!garde)e.animate([{opacity:1,translate:'-50% -50%'},{opacity:0,translate:'-50% -28%'}],{delay:2300,duration:650,easing:'ease-in',fill:'forwards'}).onfinish=()=>e.remove()};
 if(calme()){ecraser();return Promise.resolve()}
 const t=document.createElement('img'),x=c.left+c.width*fx,y=c.top+c.height*fy,px=Math.max(64,L*.34);t.src='img/nul.webp';t.alt='';t.className='tomate';t.style.cssText=`width:${px}px;left:${x}px;top:${y}px`;(cible.closest('dialog')||document.body).append(t);
 const dx=depuis.x-x,dy=depuis.y-y,haut=-Math.max(60,Math.abs(dx)*.3);
 return new Promise(ok=>{t.animate([{translate:`${dx}px ${dy}px`,scale:.45,rotate:'-60deg'},{translate:`${dx*.45}px ${dy*.45+haut}px`,scale:1.5,rotate:'250deg',offset:.55,easing:'ease-in'},{translate:'0 0',scale:.9,rotate:'560deg'}],{duration:460,easing:'cubic-bezier(.3,.1,.6,1)',fill:'both'}).onfinish=()=>{t.remove();ecraser();ok()}})}
/* À sa prochaine visite, celui qui a conseillé reçoit les tomates lancées depuis la dernière fois. */
function recevoir(l){if(!l.length)return;const d=document.createElement('dialog');d.className='tomates';d.setAttribute('aria-label','Tu as reçu une tomate');
 d.innerHTML=`<div class="victime"><img src="img/g-${MOI}.webp" alt=""></div><p class="d-verdict" role="status"></p><button class="essuyer" hidden>M'essuyer</button>`;document.body.append(d);d.showModal();
 const v=$('.victime',d),fin=()=>{v.querySelectorAll('.eclat').forEach(e=>e.animate([{opacity:1},{opacity:0,translate:'-50% 10%'}],{duration:calme()?0:380,fill:'forwards'}));setTimeout(()=>{d.close();d.remove()},calme()?0:380)};
 $('.essuyer',d).onclick=fin;d.addEventListener('cancel',e=>{e.preventDefault();fin()});
 (async()=>{for(let i=0;i<l.length&&d.open;i++){const [f,r]=l[i],k=document.createElement('img');k.src=`img/p-${f}.webp`;k.alt='';k.className='lanceur'+(i%2?' droite':'');d.append(k);await new Promise(ok=>setTimeout(ok,calme()?0:750));if(!d.open)return;const b=k.getBoundingClientRect();k.classList.add('lance');await tomate({x:b.left+b.width/2,y:b.top+b.height/2},v,true);
  $('.d-verdict',d).innerHTML=`<b>${net(NOMS[f])}</b> trouve ${net(oeuvre(r).titre)} nul.`;if(i===l.length-1){$('.essuyer',d).hidden=false}else await new Promise(ok=>setTimeout(ok,1100))}})()}
function reagir(id,v){const r=reco(id),avant=r.reac[MOI],met=avant!==v;if(met)r.reac[MOI]=v;else delete r.reac[MOI];
 const i=LISTE.indexOf(r.id);if(met&&v==='note'){if(i<0)LISTE.unshift(r.id)}else if(i>=0)LISTE.splice(i,1);
 r.frais=MOI;majReac(r,met?v:null);delete r.frais;compte();if(!met)return;
 partout(r.id,c=>{const z=$('.oeuvre',c);z.querySelectorAll('.jete,.eclat').forEach(x=>x.remove());if(v==='nul'){if(!F.open||F.contains(c)){const o=$(`[data-reagir=nul]`,c)?.getBoundingClientRect()||z.getBoundingClientRect();tomate({x:o.left+o.width/2,y:o.top+o.height/2},z)}}else{z.insertAdjacentHTML('beforeend',`<span class="jete ${v}"><img src="img/${{aime:'jaime',nul:'nul',note:'signet'}[v]}.webp" alt=""></span>`);const x=z.lastElementChild;setTimeout(()=>x.remove(),1500)}
  const d=$('.dit',c);clearTimeout(r.t);if(v!=='note'){if(d){d.innerHTML=dite(c,r,REAGIT[v][r.de]);d.classList.add('reagit')}}if(r.vieux&&!r.remonte&&v!=='nul'){r.remonte=1;setTimeout(()=>dire('Elle ressort pour les autres.',r.de),1300)}r.t=setTimeout(()=>partout(r.id,k=>{const d=$('.dit',k);if(!d)return;d.innerHTML=dite(k,r);d.classList.remove('reagit')}),2800)})}
function ecrire(id,t){const r=reco(id);if(!t)return;r.mots.push([MOI,t,1]);majMots(r);r.mots.at(-1).length=2}

/* Les feuilles. */
const F=$('#feuille');
function feuille(html,pleine=false){F.classList.remove('grand');F.classList.toggle('pleine',pleine);F.innerHTML=html;if(!F.open)F.showModal();F.scrollTop=0}
const fermer=()=>F.close();
F.addEventListener('close',()=>{clearTimeout(roule);F.innerHTML=''});
F.addEventListener('click',e=>{if(e.target===F)fermer()});
const croix=`<button class="rond fermer flotte" data-fermer aria-label="Fermer">${ic('croix')}</button>`;
let minuteur;
function dire(t,f){const m=$('#mot');m.innerHTML=(f?`<img src="img/p-${f}.webp" alt="">`:'')+net(t);try{m.hidePopover();m.showPopover()}catch{}clearTimeout(minuteur);minuteur=setTimeout(()=>{try{m.hidePopover()}catch{}},2600)}

function moment(f){const m=MOMENTS[f],moi=f===MOI;
 feuille(`<div class="corps"><div class="haut-feuille">${TETE(f)}<h2>${moi?'Toi, en ce moment':net(NOMS[f])}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <div class="tuiles">${Object.entries(VERBES).filter(([v])=>m[v]||moi).map(([v,[t]])=>{const o=O[m[v]];if(!o)return `<div class="tuile"><div class="vitrine vide-v">${ic({regarde:'tele',ecoute:'note',lit:'livre',joue:'manette'}[v])}</div><span><small>${t}</small><b>Rien</b></span><button class="geste" data-changer="${v}">${ic('plus')}Ajouter</button></div>`;
 const r=RECOS.find(x=>x.o===o.id&&x.de===f),g=r&&LISTE.includes(r.id);
 return `<div class="tuile">${vitrine(o,{nu:1})}<span><small>${t}</small><b>${net(o.titre)}</b></span>${moi?`<button class="geste" data-changer="${v}">${ic('crayon')}Changer</button>`:`<button class="geste signet${g?' ici':''}" data-prendre="${o.id}" data-chez="${f}" aria-pressed="${!!g}"><img src="img/signet.webp" alt="">Je note</button>`}</div>`}).join('')}</div>${moi?`<div><p class="sous">J'écoute sur</p><div class="services regler">${servir(null,'regler')}</div></div>`:''}</div>`)}

/* Recommander : chercher, puis faire parler sa figurine. */
let mode=null,choisi=null,pour=null;
function chercher(verbe=null){mode=verbe;choisi=null;pour=null;
 feuille(`<div class="corps"><div class="haut-feuille"><h2>${{regarde:'Tu regardes quoi ?',ecoute:'Tu écoutes quoi ?',lit:'Tu lis quoi ?',joue:'Tu joues à quoi ?'}[verbe]||'Ajouter une reco'}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <label class="saisie">${ic('recherche')}<input id="q" type="search" placeholder="${{regarde:'Un film, une série',ecoute:'Un album, un artiste',lit:'Un livre',joue:'Un jeu'}[verbe]||'Un film, un album, un jeu, un livre'}" aria-label="Chercher" autocomplete="off" enterkeyhint="search"></label>
 ${verbe?'':`<div class="portes"><button data-main="resto"><img src="img/burger.webp" alt="">Un resto</button><button data-main="bonplan"><img src="img/bonplan.webp" alt="">Un bon plan</button><button data-main="playlist"><img src="img/cassette.webp" alt="">Une playlist</button></div>`}
 <div class="resultats" id="res"></div></div>`,true);resultats('');$('#q').focus({preventScroll:true})}
function resultats(q){const n=simple(q.trim()),ok=mode&&VERBES[mode][1];let l=Object.values(O).filter(o=>!o.main&&!['resto','bonplan','playlist'].includes(o.type)&&(!ok||ok.includes(o.type)));
 if(n)l=l.filter(o=>simple(o.titre+' '+(o.sous||'')).includes(n)).slice(0,8);else if(mode)l=l.slice(0,8);else l=Object.values(MOMENTS[MOI]).map(i=>O[i]);
 $('#res').innerHTML=(!n&&!mode?'<p class="sous">Toi, en ce moment</p>':'')+l.map(o=>`<button data-choisir="${o.id}"><img class="${o.type==='musique'?'carre':''}" src="${net(o.image)}" alt="" loading="lazy"><span><b>${net(o.titre)}</b><small>${net([TYPES[o.type][0],o.sous].filter(Boolean).join(' · '))}</small></span>${ic('droite')}</button>`).join('')+(n&&!mode?`<button data-main="film" data-nom="${net(q.trim())}"><span class="tete grande">${ic('plus')}</span><span><b>Ajouter « ${net(q.trim())} »</b><small>Avec ta photo</small></span></button>`:n&&!l.length?'<p class="sous">Rien trouvé.</p>':'')}
/* Ajouter soi-même : un seul écran. Un resto se trouve avec son nom, l'adresse vient avec ; un lien collé est reconnu tout seul. */
const VILLES=['Paris 11e','Lyon 7e','Lille','Marseille 6e'],ADRESSES=[['Chez Lulu','18 rue des Tanneurs, Lille'],['La Bonne Table','4 place du Marché, Lyon 7e'],['Le Petit Four','27 rue des Oliviers, Marseille 6e'],['Pizza Nonna','9 rue du Canal, Paris 11e'],['Noodle Club','31 rue des Écoles, Paris 13e'],['Le Comptoir du Grill','2 quai des Pêcheurs, Bordeaux'],['Friperie du Coin','15 rue des Lilas, Nantes'],['Seconde Vie','8 rue de la Gare, Rennes'],['Le Vestiaire','40 rue Neuve, Toulouse']];
/* Simulé : sur le site, ces propositions viendront d'une vraie carte. */
function lieux(q){const n=simple(q.trim());if(n.length<2||adresse(q))return [];
 const l=ADRESSES.filter(a=>simple(a.join(' ')).includes(n)).slice(0,3);if(l.length)return l;
 return VILLES.slice(0,3).map(v=>[q.trim(),v])}
function proposer(e){const parNom=e.id==='mn',z=$('#lieux'),l=lieux(e.value);z.innerHTML=l.map(([n,a],i)=>`<button type="button" data-lieu-choisi="${i}"><img src="img/lieu.webp" alt=""><span><b>${net(n)}</b><small>${net(a)}</small></span></button>`).join('');
 z.choix=l.map(([n,a])=>parNom||ADRESSES.some(x=>x[0]===n)?[n,a]:[null,`${n}, ${a}`])}
const signe=()=>{const o=$('#mo');if(o)$('#main .trouver img').src=`img/${adresse(o.value)&&!CARTE.test(adresse(o.value))?'lien':'lieu'}.webp`};
const CARTE=/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.(google|apple)\.)/i;
/* Une playlist : son lien suffit, le nom et la pochette viennent avec. */
function playlist(l=''){pour='';feuille(`<form class="corps" id="main" data-type="playlist"><div class="haut-feuille"><button type="button" class="rond" data-ouvrir aria-label="Retour">${ic('gauche')}</button><h2>Une playlist</h2><button type="button" class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <label class="saisie trouver"><img src="img/lien.webp" alt=""><input id="mp" inputmode="url" required aria-label="Le lien de ta playlist" placeholder="Colle le lien de ta playlist" value="${net(l)}" maxlength="600" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
 <div class="reconnue" id="reconnue" aria-live="polite"></div>${maPhrase('type="submit"')}</form>`,true);qui();reconnaitre();(l?$('#phrase'):$('#mp')).focus({preventScroll:true})}
function reconnaitre(){const i=$('#mp'),s=chezQui(adresse(i.value)),v=i.value.trim();i.setCustomValidity(v&&!s?'Colle un lien de playlist Spotify, YouTube Music ou Apple Music.':'');$('#reconnue').innerHTML=s?`<img src="img/pl-nuit.webp" alt=""><span><b>Ta playlist</b><small>${SERVICES[s][0]} · 24 titres</small></span>`:''}
/* Le choix du service, une seule fois. */
const servir=(o,quoi)=>Object.entries(SERVICES).filter(([s])=>quoi!=='ecouter'||!o.pas?.includes(s)).map(([s,[n,c]])=>quoi==='ecouter'?`<a data-service="${s}" href="${net(album(o,s))}" target="_blank" rel="noopener noreferrer"><i class="galette" style="--c:${c}"></i>${n}</a>`:`<button data-service="${s}"${quoi==='regler'?` aria-pressed="${service===s}"`:` data-pour-importer="${o.id}"`}><i class="galette" style="--c:${c}"></i>${n}</button>`).join('');
function choisirService(o,quoi){const pas=service&&quoi==='ecouter';feuille(`<div class="corps"><div class="haut-feuille"><h2>${pas?`Pas sur ${SERVICES[service][0]}`:'Tu écoutes sur quoi ?'}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <div class="services"${pas?' data-une-fois':''}>${servir(o,quoi)}</div></div>`)}
function importer(o){if(!service)return choisirService(o,'importer');importees[o.id]='encours';majOu();const n=parseInt(o.sous),m=o.id==='pl-refuge'?2:0;setTimeout(()=>{importees[o.id]='fait';majOu();dire(m?`${n-m} titres sur ${n}. Les autres ne sont pas sur ${SERVICES[service][0]}.`:`${n} titres ajoutés sur ${SERVICES[service][0]}.`)},1600)}
function alamain(type,n=''){if(type==='playlist')return playlist(n);pour='';const t={resto:['Un resto','Quel resto ?'],bonplan:['Un bon plan','C\'est quoi ?']}[type]||['Ajouter','Le titre'];
 feuille(`<form class="corps" id="main" data-type="${type}"><div class="haut-feuille"><button type="button" class="rond" data-ouvrir aria-label="Retour">${ic('gauche')}</button><h2>${t[0]}</h2><button type="button" class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <div class="ajout"><label class="prise"><input type="file" accept="image/*" id="ph" aria-label="Ajouter une photo">${ic('photo')}Photo</label><div class="champs"><div class="saisie"><input id="mn" aria-label="${t[1]}" placeholder="${t[1]}" value="${net(n)}" maxlength="40" required autocomplete="off"></div>
 ${t[0]==='Ajouter'?`<div class="saisie"><input id="ms" aria-label="Une précision" placeholder="Une précision" maxlength="60" autocomplete="off"></div>`:`<label class="saisie trouver"><img src="img/lieu.webp" alt=""><input id="mo" aria-label="Une adresse ou un lien" placeholder="Adresse ou lien" maxlength="600" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`}</div></div>
 <div class="resultats lieux" id="lieux" aria-live="polite"></div>${maPhrase('type="submit"')}</form>`,true);$('#mn').focus({preventScroll:true});qui()}
const maPhrase=b=>`<div class="parole">${TETE(MOI)}<textarea class="dit" id="phrase" rows="2" maxlength="80" placeholder="Dis pourquoi…" aria-label="Ta phrase"></textarea><button class="rond envoi" ${b} aria-label="Envoyer">${ic('fleche')}</button></div>
 <div><p class="sous">Pour</p><div class="pour" id="pour"></div></div>`;
function composer(o){choisi=o;pour??='';
 feuille(`${croix}${vitrine(o)}<div class="corps">${quoi(o)}${maPhrase('data-publier')}</div>`);
 qui();$('#phrase').focus({preventScroll:true})}
const qui=()=>{const d=$('#pour').scrollLeft;$('#pour').innerHTML=`<button data-pour="" aria-pressed="${!pour}"><span class="tete tous">Tous</span>Tout le monde</button>`+Object.keys(COURT).map(f=>`<button data-pour="${f}" aria-pressed="${pour===f}"><img class="tete" src="img/p-${f}.webp" alt="">${COURT[f]}</button>`).join('');$('#pour').scrollLeft=d};
function publier(){const id=++suite,r={id,o:choisi.id,de:MOI,a:pour||undefined,quand:"à l'instant",dit:$('#phrase').value.trim(),reac:{},mots:[]};RECOS.unshift(r);neuve=id;tri=null;fermer();dessiner();scrollTo({top:0,behavior:'smooth'});dire("C'est parti.");
 const f=pour||'chat';setTimeout(()=>{r.reac[f]='note';r.frais=f;majReac(r);delete r.frais},3600);setTimeout(()=>{r.mots.push([f,'Je note.',1]);majMots(r);r.mots.at(-1).length=2},5600)}

/* Le tirage au sort dans sa liste. */
let roule;
function tirage(){const l=LISTE.map(reco);let i=Math.floor(Math.random()*l.length),tour=0;const fin=12+Math.floor(Math.random()*l.length);
 const tete=t=>`<div class="haut-feuille"><h2>${t}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>`;
 feuille(`<div class="corps">${tete('Tirage au sort')}<div class="roue"></div></div>`);
 const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const tourner=()=>{if(!F.open)return;const r=l[i%l.length],o=oeuvre(r);
  if(calme||tour>=fin){$('.corps',F).innerHTML=`${tete('Ce sera ça')}<div style="border-radius:24px;overflow:hidden">${vitrine(o)}</div>${quoi(o)}${parole(r)}<div class="deux"><button class="geste" data-tirage><img src="img/de.webp" alt="">Relancer</button><button class="geste" data-va="${r.id}"><img src="img/jaime.webp" alt="">Va pour ça</button></div>`;return}
  $('.roue',F).className='roue';void F.offsetWidth;$('.roue',F).className='roue tourne';$('.roue',F).innerHTML=objet(o);i++;tour++;roule=setTimeout(tourner,70+tour*tour*1.5)};tourner()}

/* Les gestes. */
const id=e=>e.closest('[data-carte]')?.dataset.carte;
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if('hors' in d){e.preventDefault();dire('La maquette montre seulement Recos.')}
 else if(d.tri){tri=d.tri==='tout'||tri===d.tri?null:d.tri;dessiner();scrollTo(0,0);$('#page').animate?.([{opacity:.2,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:260,easing:'cubic-bezier(.2,.8,.3,1)'})}
 else if('liste' in d)liste()
 else if('parler' in d){const c=b.closest('.post'),z=$('.echange',c);z.hidden=!z.hidden;b.setAttribute('aria-expanded',!z.hidden);if(!z.hidden)$('input',z).focus({preventScroll:true})}
 else if(d.reagir)reagir(id(b),d.reagir)
 else if('pret' in d){const r=reco(id(b)),i=r.mots.findIndex(m=>m[0]===MOI&&m[1]===b.textContent);if(i<0)ecrire(r.id,b.textContent);else{r.mots.splice(i,1);majMots(r)}}
 else if('tous' in d){const c=b.closest('[data-carte]');b.closest('.mots').innerHTML=(c.matches('.post')?reponses:mots)(reco(id(b)),1)}
 else if(d.voir){feuille(lieu(reco(d.voir),b.closest('.liste')),true);F.classList.add('grand');caler($('.lieu',F))}
 else if(d.ranger){const i=b.closest('[data-id]').dataset.id;reagir(i,d.ranger);liste();dire(d.ranger==='aime'?'Validé.':'Nul, noté.',reco(i).de)}
 else if('fermer' in d)fermer()
 else if('ouvrir' in d)chercher()
 else if('ajout' in d)tri==='resto'||tri==='affaires'?alamain(tri==='resto'?'resto':'bonplan'):chercher()
 else if(d.moment)moment(d.moment)
 else if(d.changer)chercher(d.changer)
 else if(d.prendre){let r=RECOS.find(x=>x.o===d.prendre&&x.de===d.chez);if(!r){r={id:++suite,o:d.prendre,de:d.chez,quand:'en ce moment',dit:'',reac:{},mots:[],muet:1};RECOS.push(r)}reagir(r.id,'note');const g=LISTE.includes(r.id);b.classList.toggle('ici',g);b.setAttribute('aria-pressed',g)}
 else if(d.main)alamain(d.main,d.nom)
 else if(d.ecouter)choisirService(O[d.ecouter],'ecouter')
 else if('exemple' in d)dire('Un exemple : la vraie playlist s\'ouvrirait ici.')
 else if(d.importer)importer(O[d.importer])
 else if(d.service){if(!b.closest('[data-une-fois]'))service=d.service;majOu();if(d.pourImporter){fermer();importer(O[d.pourImporter])}else if(b.hasAttribute('aria-pressed'))b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));else setTimeout(fermer,60)}
 else if(d.lieuChoisi){const [n,a]=$('#lieux').choix[d.lieuChoisi];if(n&&(F.querySelector('#main').dataset.type==='resto'||!$('#mn').value.trim()))$('#mn').value=n;$('#mo').value=a;$('#lieux').innerHTML='';signe();$('#phrase').focus({preventScroll:true})}
 else if(d.choisir){if(mode){MOMENTS[MOI][mode]=d.choisir;moment(MOI)}else composer(O[d.choisir])}
 else if('pour' in d){pour=d.pour;qui()}
 else if('publier' in d)publier()
 else if('tirage' in d)tirage()
 else if(d.va){const f=reco(d.va).de;fermer();dire('Bon choix. Tu me diras.',f)}
});
/* Les mots tout prêts n'apparaissent que quand on écrit. */
document.addEventListener('focusin',e=>{const f=e.target.closest('.ecrire');if(!f)return;document.querySelectorAll('.ecrire.ouvert').forEach(x=>x!==f&&x.classList.remove('ouvert'));f.classList.add('ouvert')});
/* Envoyer ne ferme pas le clavier. */
document.addEventListener('mousedown',e=>{if(e.target.closest('.ecrire .rond,.pret'))e.preventDefault()});
document.addEventListener('input',e=>{if(e.target.id==='mo'||e.target.id==='mn'&&e.target.form.dataset.type==='resto')proposer(e.target);if(e.target.id==='mo')signe();if(e.target.id==='mp')reconnaitre();if(e.target.id==='q'){if(!mode&&chezQui(adresse(e.target.value))){playlist(e.target.value.trim());return}resultats(e.target.value)}if(e.target.id==='ph'&&e.target.files[0]){const u=URL.createObjectURL(e.target.files[0]);e.target.parentNode.querySelector('img')?.remove();e.target.insertAdjacentHTML('afterend',`<img src="${u}" alt="">`)}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 if(f.id==='main'){const t=f.dataset.type,p=$('.prise img',f)?.src,id='m'+(++suite),ici=$('#mo')?.value.trim()||'',l=ici&&adresse(ici);
  if(t==='playlist'){const l=adresse($('#mp').value);O[id]={id,main:1,type:t,titre:'Ta playlist',sous:'24 titres',chez:chezQui(l),source:l,image:'img/pl-nuit.webp',r:1};choisi=O[id];publier();return}
  O[id]={id,main:1,type:t,titre:$('#mn').value.trim()||'Sans nom',sous:$('#ms')?.value.trim()||'',...(l?{[CARTE.test(l)?'plan':'lien']:l}:ici&&{lieu:ici}),image:p||(t==='resto'?'img/burger.webp':t==='bonplan'?'img/bonplan.webp':'img/recos.webp'),dessin:!p};choisi=O[id];publier()}
 else if('mot' in f.dataset){const i=$('input',f);ecrire(id(f),i.value.trim());i.value=''}});

document.querySelectorAll('[data-nav]').forEach(n=>n.innerHTML=[['maison','Accueil'],['trophee','The Jungles'],['recos','Recos'],['manette','Jeux'],['bazar','Bazar']].map(([i,t])=>`<a href="#" ${i==='recos'?'aria-current="page" data-vue="fil"':'data-hors'}><img class="jouet" src="img/${i}.webp" alt="">${n.classList.contains('menu')?`<span>${t}</span>`:t}</a>`).join(''));
dessiner();
/* La démonstration : Le Dealer n'a pas aimé la série que tu as conseillée. */
setTimeout(()=>F.open||recevoir([['durag',reco(6)]]),1200);
}
