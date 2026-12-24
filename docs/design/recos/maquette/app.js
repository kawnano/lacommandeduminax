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
/* Le mur : tout ce qui a été conseillé avant, sans date limite. [œuvre, qui, quand, sa phrase, j'aime, nul, je note] */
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
 ['sushi','randonneur','en novembre','Prenez le menu du midi.','chat'],['veste','coureur','en octobre','Friperie, au fond à gauche.']];
const VIDE={cinema:'Un film',salon:'Une série',disques:'Un album',biblio:'Un livre',arcade:'Un jeu',resto:'Un resto',cabine:'Un vêtement'};
MUR.forEach(([o,de,quand,dit,aime='',nul='',note=''],i)=>RECOS.push({id:20+i,o,de,quand,dit,vieux:1,mots:[],reac:Object.fromEntries([[aime,'aime'],[nul,'nul'],[note,'note']].flatMap(([l,v])=>l.split(' ').filter(Boolean).map(f=>[f,v])))}));
/* Le fil est court : trois recos choisies pour moi depuis ma dernière visite, puis une ancienne que tout le monde a laissée passer. */
const CHOIX={2:'Pour toi',1:'La plus aimée',4:'Ça divise',20:'Ressortie du mur'};
let filet=[2,1,4,20];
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

let vue='fil',tri=null,neuve=null;const etales=new Set;
const reco=id=>RECOS.find(r=>r.id===+id),oeuvre=r=>O[r.o];
const genre=t=>({musique:'disque',livre:'livre',jeu:'boite',resto:'photo',vetement:'photo'}[t]||'affiche');
const NOMLIEU={cinema:'Le cinéma',salon:'Le salon',disques:'Les disques',biblio:'La biblio',arcade:"L'arcade",resto:'Le resto',cabine:'La cabine'};
const LIEU={film:'cinema',serie:'salon',anime:'salon',musique:'disques',livre:'biblio',jeu:'arcade',resto:'resto',vetement:'cabine'};

/* Les morceaux d'une reco, les mêmes dans les trois présentations. */
const objet=o=>{const g=genre(o.type);return `<span class="objet ${g}">${g==='disque'?'<i class="vinyle"></i>':''}<img class="face${o.dessin?' dessin':''}" src="${net(o.image)}" alt="" loading="lazy"></span>`};
const vitrine=o=>`<div class="vitrine"${o.fond?` style="--f:url(${o.fond})"`:''}>${objet(o)}</div>`;
const quoi=o=>`<div class="quoi"><b>${net(o.titre)}</b>${o.sous?`<small>${net(o.sous)}</small>`:''}</div>`;
const parole=r=>`<div class="parole">${TETE(r.de)}<p class="dit">${phrase(r)}</p></div>`;
const phrase=(r,t=r.dit)=>{const o=oeuvre(r);return `${t?`<b>${net(t)}</b>`:''}<small>${net(nom(r.de))}${r.a?` pour ${r.a===MOI?'toi':net(NOMS[r.a].replace(/^L/,'l'))}`:''} · ${net(r.quand)}</small><small class="titre">${net(o.titre)}${o.sous?', '+net(o.sous):''}</small>`};
const reactions=(r,vif)=>REAC.map(([v,t,i])=>{const g=Object.keys(r.reac).filter(f=>r.reac[f]===v).sort((a,b)=>(b===MOI)-(a===MOI)),fige=r.de===MOI,b=fige?'div':'button';if(fige&&!g.length)return '';
 return `<${b} class="jeton${vif===v?' vif':''}"${fige?'':` data-reagir="${v}" aria-pressed="${r.reac[MOI]===v}"`} aria-label="${net(t)}${g.length?', '+g.length:''}"><img class="jouet3d" src="img/${i}.webp" alt=""><span class="gens">${g.slice(0,3).map(f=>`<img src="img/p-${f}.webp" alt="" title="${net(nom(f))}"${r.frais===f?' class="arrive"':''}>`).join('')}</span><span class="nom">${t}</span></${b}>`}).join('');
const mots=(r,tout)=>{const l=tout?r.mots:r.mots.slice(-1),n=r.mots.length-l.length;return l.map((m,i)=>`<li${m[2]&&i===l.length-1?' class="arrive"':''}>${TETE(m[0])}<span><b>${net(nom(m[0]))}</b> ${net(m[1])}</span>${n?`<button class="plus-mots" data-tous aria-label="Voir les ${n+1} mots">+${n}</button>`:''}</li>`).join('')};
const prets=r=>PRETS[oeuvre(r).type].map(t=>`<button type="button" class="pret" data-pret aria-pressed="${r.mots.some(m=>m[0]===MOI&&m[1]===t)}">${net(t)}</button>`).join('');
const ecrire_=r=>`<form class="ecrire" data-mot><div class="saisie">${TETE(MOI)}<input aria-label="Écrire un mot sur ${net(oeuvre(r).titre)}" placeholder="Écrire un mot" maxlength="120" autocomplete="off" enterkeyhint="send"><button class="rond" aria-label="Envoyer">${ic('fleche')}</button></div>${r.de===MOI?'':`<div class="pretes">${prets(r)}</div>`}</form>`;

/* L'œuvre en grand, dans un lieu en 3D selon son genre : la fenêtre qui s'ouvre quand on touche l'affiche. */
const lieu=r=>{const o=oeuvre(r),n=LIEU[o.type],d=DECORS[n];return `<article class="lieu seule" data-carte="${r.id}" data-lieu="${n}" style="--sol:${d.sol}" aria-label="${net(o.titre)}">
 <img class="decor" src="img/d-${n}.webp" alt=""><i class="nuit"></i>
 <div class="oeuvre"><img src="${net(o.image)}" alt=""${o.dessin?' class="dessin"':''}></div>
 <button class="rond ferme" data-fermer aria-label="Fermer">${ic('croix')}</button>
 <div class="bande">${parole(r)}<div class="reac" role="group" aria-label="Réagir">${reactions(r)}</div><div class="dire"><ul class="mots">${mots(r)}</ul>${ecrire_(r)}</div></div></article>`};
/* L'œuvre tombe pile dans le cadre du décor ; le décor couvre toujours tout l'écran. */
function caler(s){if(!s)return;const d=DECORS[s.dataset.lieu],L=s.clientWidth,H=s.clientHeight,b=$('.bande',s).offsetTop,haut=16*parseFloat(getComputedStyle(s).getPropertyValue('--haut')),large=L>=880;
 const ratio=1.5*d.l/d.h,carre=ratio>.9,place=b-haut-(large?26:10);
 let h=large?Math.min(place,.58*H)*(carre?.84:1):Math.min(place,(carre?.76:.68)*L/ratio),dh=Math.max(h/d.h,L/1.5);h=dh*d.h;
 const w=h*ratio,x=(L-w)/2,y=Math.min(haut+Math.max(0,place-h)*.5,d.y*dh),k=$('.decor',s).style,o=$('.oeuvre',s).style;
 k.width=dh*1.5+'px';k.height=dh+'px';k.left=x-d.x*dh*1.5+'px';k.top=y-d.y*dh+'px';o.width=w+'px';o.height=h+'px';o.left=x+'px';o.top=y+'px';s.style.setProperty('--fin',Math.min(100,(y-d.y*dh+dh)/H*100)+'%');s.style.setProperty('--milieu',y+h/2+'px')}
/* Le même lieu, dans une vignette de n'importe quelle taille : la pièce autour, l'œuvre dans son cadre. */
const scene=(o,n=LIEU[o.type])=>`<span class="scene" data-lieu="${n}"><img class="decor" src="img/d-${n}.webp" alt=""><span class="oeuvre"><img src="${net(o.image)}" alt=""${o.dessin?' class="dessin"':''}></span></span>`;
function cadrer(s){const d=DECORS[s.dataset.lieu],L=s.clientWidth,H=s.clientHeight;if(!L)return;const ratio=1.5*d.l/d.h,p=+getComputedStyle(s).getPropertyValue('--part')||.78;
 const h=Math.max(Math.min(H*p,L*p/ratio),d.h*H,d.h*L/1.5),dh=h/d.h,w=h*ratio,x=Math.min(d.x*dh*1.5,Math.max((L-w)/2,L-dh*1.5+d.x*dh*1.5)),y=Math.min(d.y*dh,Math.max((H-h)/2,H-dh+d.y*dh)),k=$('.decor',s).style,o=$('.oeuvre',s).style;
 k.width=dh*1.5+'px';k.height=dh+'px';k.left=x-d.x*dh*1.5+'px';k.top=y-d.y*dh+'px';o.width=w+'px';o.height=h+'px';o.left=x+'px';o.top=y+'px'}
const cadrerTout=()=>document.querySelectorAll('.scene').forEach(cadrer);
new ResizeObserver(cadrerTout).observe(document.body);
new ResizeObserver(()=>document.querySelectorAll('.lieu').forEach(caler)).observe(document.body);

/* Trier : sept objets posés sous le titre, les mêmes dans les trois vues. On en prend un, les autres s'effacent ; on le repose pour tout revoir. */
const TRI={tout:['recos','Tout'],cinema:['film','Films','film','Aucun film'],salon:['tele','Séries','série','Aucune série'],disques:['disque','Musique','album','Aucun album'],biblio:['livre','Livres','livre','Aucun livre'],arcade:['manette','Jeux','jeu','Aucun jeu'],resto:['burger','Restos','resto','Aucun resto'],cabine:['tshirt','Habits','vêtement','Aucun vêtement']};
const lieuDe=r=>LIEU[oeuvre(r).type],garde=l=>tri?l.filter(r=>lieuDe(r)===tri):l;
/* Trié, le fil reste court : les plus récentes du genre, puis une ancienne que peu de gens ont essayée. */
const duFil=()=>{if(!tri)return filet.map(reco);const l=RECOS.filter(r=>!r.muet&&r.de!==MOI&&lieuDe(r)===tri),neuves=l.filter(r=>!r.vieux),vieilles=l.filter(r=>r.vieux),oubli=[...vieilles].sort((a,b)=>essais(a)-essais(b))[0],n=[...neuves.slice(0,3)];
 vieilles.filter(r=>r!==oubli).sort((a,b)=>poids(b)-poids(a)).forEach(r=>n.length<3&&n.push(r));if(oubli)n.push(oubli);return n};

/* Une reco dans le fil : l'œuvre d'un côté, qui la conseille et ce qu'on en dit de l'autre, comme un billet. */
const reponses=(r,tout)=>{const l=tout?r.mots:r.mots.slice(-2),n=r.mots.length-l.length;return (n?`<li class="suite"><button data-tous>Voir ${n===1?'le mot précédent':`les ${n} mots précédents`}</button></li>`:'')+l.map((m,i)=>`<li${m[2]&&i===l.length-1?' class="arrive"':''}>${TETE(m[0])}<p><b>${net(nom(m[0]))}</b> ${net(m[1])}</p></li>`).join('')};
const etiquette=r=>{const t=r.a?`Pour ${r.a===MOI?'toi':net(NOMS[r.a].replace(/^L/,'l'))}`:CHOIX[r.id];return t?`<span class="etiquette${r.vieux?' or':''}">${t}</span>`:''};
const precision=o=>o.type==='resto'&&o.sous?net(o.sous):TYPES[o.type][0]+(o.sous?`, ${net(o.sous)}`:'');
const post=r=>{const o=oeuvre(r);return `<article class="post${neuve===r.id?' neuve':''}" data-carte="${r.id}">
 <button class="visuel" data-voir="${r.id}" aria-label="${net(o.titre)}, en grand">${scene(o)}</button>
 <div class="corps-post"><header>${TETE(r.de)}<p><b>${net(nom(r.de))}</b><small>${net(r.quand)}</small></p>${etiquette(r)}</header>
 ${r.dit?`<p class="dit bulle-dit">${net(r.dit)}</p>`:''}
 <div class="nom-oeuvre"><h2>${net(o.titre)}</h2><small>${ic(TYPES[o.type][1])}${precision(o)}</small></div>
 <div class="reac" role="group" aria-label="Réagir">${reactions(r)}</div>
 <div class="echange"><ul class="mots">${reponses(r)}</ul>${ecrire_(r)}</div></div></article>`};

/* La conversation autour du fil : on me dit ce qui m'attend, et je réponds. Ce sont les seules « commandes » de la page. */
const dialogue=(t,b,a,f='gobelin')=>`<div class="dialogue"><p class="d-eux">${TETE(f)}<span>${t}</span></p><p class="d-moi"><button ${a}>${b}</button>${TETE(MOI)}</p></div>`;
const portes=()=>`<ul class="portes-mur">${Object.entries(NOMLIEU).map(([n,t])=>`<li><button data-lieu-mur="${n}">${scene(oeuvre(vedette(n)),n)}<b>${t}</b></button></li>`).join('')}</ul>`;

/* Le mur : un pan par lieu, peint de sa couleur. La pièce s'ouvre dans le mur avec une reco que personne n'a encore essayée ; les autres sont collées autour. */
const dans=n=>RECOS.filter(r=>!r.muet&&lieuDe(r)===n&&(tri||!filet.includes(r.id)));
const poids=r=>Object.values(r.reac).reduce((s,v)=>s+(v==='aime'?2:v==='note'?1:0),0);
const essais=r=>Object.keys(r.reac).length;
const vedette=n=>{const l=dans(n);return l.filter(r=>r.vieux&&r.de!==MOI).sort((a,b)=>essais(a)-essais(b))[0]||l[0]};
const affiche=(r,i)=>{const o=oeuvre(r),m=r.reac[MOI],c=Object.values(r.reac).filter(v=>v==='aime').length;return `<li style="--i:${(i*37%7)-3}"><button class="collee ${genre(o.type)}" data-voir="${r.id}" aria-label="${net(o.titre)}, par ${net(nom(r.de))}"><img src="${net(o.image)}" alt="" loading="lazy"${o.dessin?' class="dessin"':''}><img class="tete" src="img/p-${r.de}.webp" alt="">${m||c>1?`<img class="colle" src="img/${{aime:'jaime',nul:'nul',note:'signet'}[m||'aime']}.webp" alt="">`:''}</button></li>`};
const pan=n=>{const v=vedette(n),l=dans(n).filter(r=>r!==v).sort((a,b)=>(b.id===neuve)-(a.id===neuve)||poids(b)-poids(a)),tout=tri||etales.has(n)||l.length<=7,vus=tout?l:l.slice(0,6),reste=l.length-vus.length;
 return `<section class="pan${tri?' seul':''}" id="pan-${n}" style="background-image:url(img/m-${n}.webp)" aria-label="${NOMLIEU[n]}"><h2>${NOMLIEU[n]}</h2>
 <button class="piece-mur" data-voir="${v.id}" aria-label="${net(oeuvre(v).titre)}, en grand">${scene(oeuvre(v),n)}<span class="etiquette or">${essais(v)?'À ressortir':'Personne n\'a répondu'}</span></button>
 <ul class="affiches">${vus.map(affiche).join('')}${reste?`<li><button class="tas" data-etaler="${n}" aria-label="Étaler les ${reste} autres">${l.slice(6,9).reverse().map(r=>`<img src="${net(oeuvre(r).image)}" alt="" loading="lazy">`).join('')}<b>Fouiller</b></button></li>`:''}<li><button class="place" data-poser="${n}"><img src="img/p-nain.webp" alt=""><b>${VIDE[n]} ?</b></button></li></ul></section>`};

/* Les suivantes, en petit : l'œuvre à gauche, l'essentiel à droite. La bulle ouvre la ligne pour écrire, sur place. */
const mince=r=>{const o=oeuvre(r),n=r.mots.length;return `<article class="post mince${neuve===r.id?' neuve':''}" data-carte="${r.id}">
 <button class="visuel" data-voir="${r.id}" aria-label="${net(o.titre)}, en grand"><span class="oeuvre"><img src="${net(o.image)}" alt=""${o.dessin?' class="dessin"':''}></span></button>
 <div class="corps-post"><header>${TETE(r.de)}<p><b>${net(nom(r.de))}</b><small>${net(r.quand)}</small></p></header>${etiquette(r)}
 <div class="nom-oeuvre"><h2>${net(o.titre)}</h2><small>${precision(o)}</small></div>
 ${r.dit?`<p class="dit bulle-dit">${net(r.dit)}</p>`:''}
 <div class="gestes"><div class="reac" role="group" aria-label="Réagir">${reactions(r)}</div><button class="jeton parler" data-parler aria-expanded="false" aria-label="Écrire un mot${n?`, ${n}`:''}"><img class="jouet3d" src="img/bulle.webp" alt=""><b class="nb-mots">${n||''}</b></button></div></div>
 <div class="echange" hidden><ul class="mots">${reponses(r)}</ul>${ecrire_(r)}</div></article>`};
const enCeMoment=()=>`<li><button class="a-moi" ${tri?`data-poser="${tri}"`:'data-ouvrir'}><span class="cadre"><em>Et toi ?</em><img class="tete" src="img/p-${MOI}.webp" alt=""></span><b>Je conseille</b></button></li>`+Object.entries(MOMENTS).sort(([a],[b])=>(a===MOI)-(b===MOI)).map(([f,m])=>{const e=Object.entries(m).find(([,i])=>!tri||LIEU[O[i].type]===tri);if(!e)return '';const [v,i]=e,o=O[i];
 return `<li><button data-moment="${f}" aria-label="${f===MOI?'Toi':net(NOMS[f])}, ${VERBES[v][0].toLowerCase()} ${net(o.titre)}"><span class="cadre"><img src="${net(o.image)}" alt=""><img class="tete" src="img/p-${f}.webp" alt=""></span><b>${f===MOI?'Toi':COURT[f]}</b></button></li>`}).join('');

/* La même reco peut être affichée deux fois (le fil et la fenêtre) : on met à jour ses morceaux partout, sans redessiner. */
const partout=(id,f)=>document.querySelectorAll(`[data-carte="${id}"]:not(.part)`).forEach(f);
const majReac=(r,vif)=>partout(r.id,c=>{const v=document.activeElement?.closest?.('[data-reagir]')?.dataset.reagir,la=c.contains(document.activeElement);$('.reac',c).innerHTML=reactions(r,vif);if(la&&v)$(`[data-reagir="${v}"]`,c)?.focus({preventScroll:true})});
const majMots=(r,tout)=>partout(r.id,c=>{const k=$('.nb-mots',c);if(k)k.textContent=r.mots.length||'';$('.mots',c).innerHTML=(c.matches('.post')?reponses:mots)(r,tout||'tout' in c.dataset);c.querySelectorAll('[data-pret]').forEach(b=>b.setAttribute('aria-pressed',r.mots.some(m=>m[0]===MOI&&m[1]===b.textContent)))});

/* La page. */
const compte=()=>$('#nb').textContent=LISTE.length||'';
const MAX=6,NOMBRE=['','Un','Deux','Trois','Quatre'];
const accueil=l=>{if(!tri)return DEPUIS;const t=TRI[tri][2],s=l.length>1&&t!=='vêtement'?(t==='jeu'?'x':'s'):l.length>1?'s':'',f=t==='série';return `${l.length===1&&f?'Une':NOMBRE[l.length]} ${t}${s}, pas plus.`};
function trier(){$('#tri').innerHTML=Object.entries(TRI).map(([n,[i,t]])=>`<button data-tri="${n}" aria-pressed="${(tri||'tout')===n}"><img src="img/${i}.webp" alt=""><span>${t}</span></button>`).join('');$('#tri').classList.toggle('pris',!!tri)}
function dessiner(){compte();document.body.dataset.vue=vue;document.body.classList.toggle('trie',!!tri);
 document.querySelectorAll('button[data-vue]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vue===vue));
 if(!$('#tri').children.length)trier();else document.querySelectorAll('[data-tri]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tri===(tri||'tout'))),$('#tri').classList.toggle('pris',!!tri);
 $('#moments').innerHTML=enCeMoment();const l=garde(LISTE.map(reco)),f=duFil(),reste=!tri&&RECOS.some(r=>!r.vieux&&!r.muet&&!filet.includes(r.id));
 $('#page').innerHTML=vue==='fil'?`<div class="dialogue"><p class="d-eux">${TETE('gobelin')}<span>${accueil(f)}</span></p></div>${f.slice(0,1).map(post).join('')}<div class="suivantes">${f.slice(1).map(mince).join('')}</div>
  ${tri?dialogue(`C'est tout. Le reste est sur le mur.`,"J'y vais.",'data-vue="mur"'):(reste&&filet.length<MAX?dialogue("C'est tout. Le reste t'attend sur le mur.","Allez, une dernière.",'data-encore'):dialogue("Va vivre. Le reste ne bouge pas du mur.","Je passe quand même voir.",'data-vue="mur"'))+portes()}`:
 vue==='mur'?(tri?[tri]:Object.keys(NOMLIEU)).map(pan).join(''):
 l.length?`${l.length>1?`<button class="de" data-tirage><img src="img/de.webp" alt=""><b>Le dé choisit pour toi</b></button>`:''}<ul class="affiches liste">${l.map((r,i)=>`<li data-id="${r.id}" style="--i:${(i*37%7)-3}"><button class="collee ${genre(oeuvre(r).type)}" data-voir="${r.id}" aria-label="${net(oeuvre(r).titre)}, en grand"><img src="${net(oeuvre(r).image)}" alt=""${oeuvre(r).dessin?' class="dessin"':''}><img class="tete" src="img/p-${r.de}.webp" alt="${net(NOMS[r.de])}"></button><b>${net(oeuvre(r).titre)}</b><div class="vu"><button data-ranger="aime" aria-label="Vu, j'aime"><img src="img/jaime.webp" alt=""></button><button data-ranger="nul" aria-label="Vu, nul"><img src="img/nul.webp" alt=""></button></div></li>`).join('')}</ul>`:dialogue(tri?`${TRI[tri][3]} dans ta liste.`:'Ta liste est vide.','Je vais fouiller le mur.','data-vue="mur"');
 cadrerTout();neuve=null}
const DEPUIS='Douze jours ! En voici quatre.';

/* Réagir : un toucher. Le même toucher l'enlève. */
const dite=(c,r,t=r.dit)=>c.matches('.post')?net(t):phrase(r,t);
function reagir(id,v){const r=reco(id),avant=r.reac[MOI],met=avant!==v;if(met)r.reac[MOI]=v;else delete r.reac[MOI];
 const i=LISTE.indexOf(r.id);if(met&&v==='note'){if(i<0)LISTE.unshift(r.id)}else if(i>=0)LISTE.splice(i,1);
 r.frais=MOI;majReac(r,met?v:null);delete r.frais;compte();if(!met)return;
 partout(r.id,c=>{const z=$('.oeuvre',c);z.querySelectorAll('.jete').forEach(x=>x.remove());z.insertAdjacentHTML('beforeend',`<span class="jete ${v}"><img src="img/${{aime:'jaime',nul:'nul',note:'signet'}[v]}.webp" alt=""></span>`);const x=z.lastElementChild;setTimeout(()=>x.remove(),1500);
  const d=$('.dit',c);clearTimeout(r.t);if(v!=='note'){if(d){d.innerHTML=dite(c,r,REAGIT[v][r.de]);d.classList.add('reagit')}}if(r.vieux&&!r.remonte&&v!=='nul'){r.remonte=1;setTimeout(()=>dire('Elle ressort pour les autres.',r.de),1300)}r.t=setTimeout(()=>partout(r.id,k=>{const d=$('.dit',k);if(!d)return;d.innerHTML=dite(k,r);d.classList.remove('reagit')}),2800)})}
function ecrire(id,t){const r=reco(id);if(!t)return;r.mots.push([MOI,t,1]);majMots(r);r.mots.at(-1).length=2}

/* Les feuilles. */
const F=$('#feuille');
function feuille(html,pleine=false){F.classList.remove('grand');F.classList.toggle('pleine',pleine);F.innerHTML=html;if(!F.open)F.showModal();F.scrollTop=0}
const fermer=()=>F.close();
F.addEventListener('close',()=>{clearTimeout(roule);F.innerHTML='';if(vue!=='fil'){const y=scrollY;dessiner();scrollTo(0,y)}else $('#moments').innerHTML=enCeMoment()});
F.addEventListener('click',e=>{if(e.target===F)fermer()});
const croix=`<button class="rond fermer flotte" data-fermer aria-label="Fermer">${ic('croix')}</button>`;
let minuteur;
function dire(t,f){const m=$('#mot');m.innerHTML=(f?`<img src="img/p-${f}.webp" alt="">`:'')+net(t);try{m.hidePopover();m.showPopover()}catch{}clearTimeout(minuteur);minuteur=setTimeout(()=>{try{m.hidePopover()}catch{}},2600)}

function moment(f){const m=MOMENTS[f],moi=f===MOI;
 feuille(`<div class="corps"><div class="haut-feuille">${TETE(f)}<h2>${moi?'Toi, en ce moment':net(NOMS[f])}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <div class="tuiles">${Object.entries(VERBES).filter(([v])=>m[v]||moi).map(([v,[t]])=>{const o=O[m[v]];if(!o)return `<div class="tuile"><div class="vitrine vide-v">${ic({regarde:'tele',ecoute:'note',lit:'livre',joue:'manette'}[v])}</div><span><small>${t}</small><b>Rien</b></span><button class="geste" data-changer="${v}">${ic('plus')}Ajouter</button></div>`;
 const r=RECOS.find(x=>x.o===o.id&&x.de===f),g=r&&LISTE.includes(r.id);
 return `<div class="tuile">${vitrine(o,{nu:1})}<span><small>${t}</small><b>${net(o.titre)}</b></span>${moi?`<button class="geste" data-changer="${v}">${ic('crayon')}Changer</button>`:`<button class="geste signet${g?' ici':''}" data-prendre="${o.id}" data-chez="${f}" aria-pressed="${!!g}"><img src="img/signet.webp" alt="">Je note</button>`}</div>`}).join('')}</div></div>`)}

/* Recommander : chercher, puis faire parler sa figurine. */
let mode=null,choisi=null,pour=null;
function chercher(verbe=null){mode=verbe;choisi=null;pour=null;
 feuille(`<div class="corps"><div class="haut-feuille"><h2>${{regarde:'Tu regardes quoi ?',ecoute:'Tu écoutes quoi ?',lit:'Tu lis quoi ?',joue:'Tu joues à quoi ?'}[verbe]||'Tu conseilles quoi ?'}</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <label class="saisie">${ic('recherche')}<input id="q" type="search" placeholder="${{regarde:'Un film, une série',ecoute:'Un album, un artiste',lit:'Un livre',joue:'Un jeu'}[verbe]||'Un film, un album, un jeu, un livre'}" aria-label="Chercher" autocomplete="off" enterkeyhint="search"></label>
 ${verbe?'':`<div class="portes"><button data-main="resto"><img src="img/burger.webp" alt="">Un resto</button><button data-main="vetement"><img src="img/tshirt.webp" alt="">Un vêtement</button></div>`}
 <div class="resultats" id="res"></div></div>`,true);resultats('');$('#q').focus({preventScroll:true})}
function resultats(q){const n=simple(q.trim()),ok=mode&&VERBES[mode][1];let l=Object.values(O).filter(o=>!o.main&&!['resto','vetement'].includes(o.type)&&(!ok||ok.includes(o.type)));
 if(n)l=l.filter(o=>simple(o.titre+' '+(o.sous||'')).includes(n)).slice(0,8);else if(mode)l=l.slice(0,8);else l=Object.values(MOMENTS[MOI]).map(i=>O[i]);
 $('#res').innerHTML=(!n&&!mode?'<p class="sous">Toi, en ce moment</p>':'')+l.map(o=>`<button data-choisir="${o.id}"><img class="${o.type==='musique'?'carre':''}" src="${net(o.image)}" alt="" loading="lazy"><span><b>${net(o.titre)}</b><small>${net([TYPES[o.type][0],o.sous].filter(Boolean).join(' · '))}</small></span>${ic('droite')}</button>`).join('')+(n&&!mode?`<button data-main="film" data-nom="${net(q.trim())}"><span class="tete grande">${ic('plus')}</span><span><b>Ajouter « ${net(q.trim())} »</b><small>Avec ta photo</small></span></button>`:n&&!l.length?'<p class="sous">Rien trouvé.</p>':'')}
function alamain(type,n=''){const t={resto:['Un resto','Le nom','La ville, le quartier'],vetement:['Un vêtement','Ce que c\'est','Le lien ou la boutique']}[type]||['Ajouter','Le titre','Une précision'];
 feuille(`<form class="corps" id="main" data-type="${type}"><div class="haut-feuille"><button type="button" class="rond" data-ouvrir aria-label="Retour">${ic('gauche')}</button><h2>${t[0]}</h2><button type="button" class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div>
 <div class="ajout"><label class="prise"><input type="file" accept="image/*" id="ph" aria-label="Ajouter une photo">${ic('photo')}Photo</label><div class="champs"><div class="saisie"><input id="mn" aria-label="${t[1]}" placeholder="${t[1]}" value="${net(n)}" maxlength="40" required autocomplete="off"></div><div class="saisie"><input id="ms" aria-label="${t[2]}" placeholder="${t[2]}" maxlength="60" autocomplete="off"></div></div></div>
 <button class="geste suite-f">Continuer${ic('droite')}</button></form>`,true)}
function composer(o){choisi=o;pour??='';
 feuille(`${croix}${vitrine(o)}<div class="corps">${quoi(o)}<div class="parole">${TETE(MOI)}<textarea class="dit" id="phrase" rows="2" maxlength="80" placeholder="Dis pourquoi…" aria-label="Ta phrase"></textarea><button class="rond envoi" data-publier aria-label="Envoyer">${ic('fleche')}</button></div>
 <div><p class="sous">Pour</p><div class="pour" id="pour"></div></div></div>`);
 qui();$('#phrase').focus({preventScroll:true})}
const qui=()=>{const d=$('#pour').scrollLeft;$('#pour').innerHTML=`<button data-pour="" aria-pressed="${!pour}"><span class="tete tous">Tous</span>Tout le monde</button>`+Object.keys(COURT).map(f=>`<button data-pour="${f}" aria-pressed="${pour===f}"><img class="tete" src="img/p-${f}.webp" alt="">${COURT[f]}</button>`).join('');$('#pour').scrollLeft=d};
function publier(){const id=++suite,r={id,o:choisi.id,de:MOI,a:pour||undefined,quand:"à l'instant",dit:$('#phrase').value.trim(),reac:{},mots:[]};RECOS.unshift(r);filet.unshift(id);neuve=id;vue='fil';tri=null;fermer();dessiner();scrollTo({top:0,behavior:'smooth'});dire("C'est parti.");
 const f=pour||'chat';setTimeout(()=>{r.reac[f]='note';r.frais=f;majReac(r);delete r.frais},3600);setTimeout(()=>{r.mots.push([f,'Je note.',1]);majMots(r);r.mots.at(-1).length=2},5600)}

/* Le tirage au sort dans sa liste. */
let roule;
function tirage(){const l=garde(LISTE.map(reco));let i=Math.floor(Math.random()*l.length),tour=0;const fin=12+Math.floor(Math.random()*l.length);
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
 else if(d.vue){e.preventDefault();vue=d.vue;dessiner();scrollTo(0,0)}
 else if(d.tri){tri=d.tri==='tout'||tri===d.tri?null:d.tri;const h=$('.titres').getBoundingClientRect().top+scrollY-20;dessiner();if(scrollY>h)scrollTo(0,Math.max(0,h));$('#page').animate?.([{opacity:.2,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:260,easing:'cubic-bezier(.2,.8,.3,1)'})}
 else if('parler' in d){const c=b.closest('.post'),z=$('.echange',c);z.hidden=!z.hidden;b.setAttribute('aria-expanded',!z.hidden);if(!z.hidden)$('input',z).focus({preventScroll:true})}
 else if(d.reagir)reagir(id(b),d.reagir)
 else if('pret' in d){const r=reco(id(b)),i=r.mots.findIndex(m=>m[0]===MOI&&m[1]===b.textContent);if(i<0)ecrire(r.id,b.textContent);else{r.mots.splice(i,1);majMots(r)}}
 else if('tous' in d){const c=b.closest('[data-carte]');b.closest('.mots').innerHTML=(c.matches('.post')?reponses:mots)(reco(id(b)),1)}
 else if(d.voir){feuille(lieu(reco(d.voir)),true);F.classList.add('grand');caler($('.lieu',F))}
 else if(d.ranger){const i=b.closest('[data-id]').dataset.id;reagir(i,d.ranger);dessiner();dire(d.ranger==='aime'?'Validé.':'Nul, noté.',reco(i).de)}
 else if('encore' in d){const r=RECOS.filter(r=>!r.vieux&&!r.muet&&r.de!==MOI&&!filet.includes(r.id)).sort((a,b)=>poids(b)-poids(a))[0];filet.push(r.id);neuve=r.id;const y=scrollY;dessiner();scrollTo(0,y);$(`[data-carte="${r.id}"]`).scrollIntoView({behavior:'smooth',block:'center'})}
 else if(d.lieuMur){vue='mur';dessiner();$('#pan-'+d.lieuMur).scrollIntoView()}
 else if(d.etaler){etales.add(d.etaler);const y=scrollY;dessiner();scrollTo(0,y)}
 else if(d.poser){d.poser==='resto'||d.poser==='cabine'?alamain(d.poser==='resto'?'resto':'vetement'):chercher()}
 else if('fermer' in d)fermer()
 else if('ouvrir' in d)chercher()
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
/* Les mots tout prêts n'apparaissent que quand on écrit. */
document.addEventListener('focusin',e=>{const f=e.target.closest('.ecrire');if(!f)return;document.querySelectorAll('.ecrire.ouvert').forEach(x=>x!==f&&x.classList.remove('ouvert'));f.classList.add('ouvert')});
/* Envoyer ne ferme pas le clavier. */
document.addEventListener('mousedown',e=>{if(e.target.closest('.ecrire .rond,.pret'))e.preventDefault()});
document.addEventListener('input',e=>{if(e.target.id==='q')resultats(e.target.value);if(e.target.id==='ph'&&e.target.files[0]){const u=URL.createObjectURL(e.target.files[0]);e.target.parentNode.querySelector('img')?.remove();e.target.insertAdjacentHTML('afterend',`<img src="${u}" alt="">`)}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 if(f.id==='main'){const t=f.dataset.type,p=$('.prise img',f)?.src,id='m'+(++suite);O[id]={id,main:1,type:t,titre:$('#mn').value.trim()||'Sans nom',sous:$('#ms').value.trim(),image:p||(t==='resto'?'img/burger.webp':t==='vetement'?'img/tshirt.webp':'img/recos.webp'),dessin:!p};composer(O[id])}
 else if('mot' in f.dataset){const i=$('input',f);ecrire(id(f),i.value.trim());i.value=''}});

document.querySelectorAll('[data-nav]').forEach(n=>n.innerHTML=[['maison','Accueil'],['trophee','The Jungles'],['recos','Recos'],['manette','Jeux'],['bazar','Bazar']].map(([i,t])=>`<a href="#" ${i==='recos'?'aria-current="page" data-vue="fil"':'data-hors'}><img class="jouet" src="img/${i}.webp" alt="">${n.classList.contains('menu')?`<span>${t}</span>`:t}</a>`).join(''));
dessiner();
}
