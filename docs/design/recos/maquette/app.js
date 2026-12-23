/* Recos · maquette à manipuler. Tout se passe dans la page : rien n'est envoyé ni gardé. */
{
const $=(s,d=document)=>d.querySelector(s);
const net=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const simple=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase();
const TRAITS={plus:'M12 5v14M5 12h14',coche:'M5 12.5 10 17.5 19 7',croix:'M6 6l12 12M18 6 6 18',gauche:'M14.5 5 7.5 12l7 7',droite:'M9.5 5l7 7-7 7',recherche:'M10.5 4.5a6 6 0 1 0 .01 0ZM15 15l5 5',crayon:'M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3',photo:'M4 7h4l1.5-2.5h5L16 7h4v12H4ZM12 9.5a3.2 3.2 0 1 0 .01 0Z',
signet:'M7 4h10v16l-5-4-5 4Z',coeur:'M12 20 4.6 12.6a4.7 4.7 0 0 1 6.7-6.6l.7.7.7-.7a4.7 4.7 0 0 1 6.7 6.6Z',film:'M4 5h16v14H4ZM8 5v14M16 5v14M4 9.7h4M4 14.300h4M16 9.700h4M16 14.300h4',tele:'M3.500 7h17v11h-17ZM8.500 21h7M8.500 3.500 12 7l3.500-3.500',note:'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 9 18ZM19 16a2.500 2.500 0 1 1-2.500-2.500A2.500 2.500 0 0 1 19 16Z',livre:'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500v13',
manette:'M6 8h12a4 4 0 0 1 3.900 4.900l-1 4A3 3 0 0 1 15.600 18L14 16h-4l-1.600 2a3 3 0 0 1-5.300-1.100l-1-4A4 4 0 0 1 6 8ZM8 11v3M6.500 12.500h3M16.500 12.500h.01',couverts:'M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21v-7h-2.500c0-6 1-10 2.500-11Z',cintre:'M12 8.500V7.300a2 2 0 1 0-2-2M12 8.500 21 16v1.500H3V16Z'};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAITS[n]}"/></svg>`;
const NOMS={nain:'Le Nain',gobelin:'Le Roi gobelin',chat:'Le Chat',parrain:'Le Parrain',randonneur:'Le Randonneur',coureur:'Le Roi du mercato',gorille:'Le Gorille',ours:"L'Ours",durag:'Le Dealer'};
const COURT={gobelin:'Gobelin',chat:'Chat',parrain:'Parrain',randonneur:'Randonneur',coureur:'Mercato',gorille:'Gorille',ours:'Ours',durag:'Dealer'};
const MOI='nain',nom=f=>f===MOI?'Toi':NOMS[f];
const TYPES={film:['Film','film'],serie:['Série','tele'],anime:['Animé','tele'],musique:['Musique','note'],livre:['Livre','livre'],jeu:['Jeu','manette'],resto:['Resto','couverts'],vetement:['Vêtement','cintre']};
const FILTRES=[['tout','Tout'],['film','Films',['film']],['serie','Séries',['serie','anime']],['musique','Musique',['musique']],['jeu','Jeux',['jeu']],['livre','Livres',['livre']],['resto','Restos',['resto']],['vetement','Vêtements',['vetement']]];
const O=Object.fromEntries(OEUVRES.map(o=>[o.id,{...o,image:`img/${o.id}.webp`}]));

/* Qui conseille quoi, du plus récent au plus ancien. */
let suite=100;
const RECOS=[
 {id:1,o:'severance',de:'ours',quand:'12 min',dit:"Regardez ça, c'est une dinguerie.",avis:[{de:'chat',v:'aime',mot:'Trois épisodes et je dors plus.'},{de:'gorille',v:'note'}]},
 {id:2,o:'whiplash',de:'gorille',a:'nain',quand:'1 h',dit:'Tu regardes ça ce soir.',avis:[{de:'randonneur',v:'aime',mot:'La dernière scène.'}]},
 {id:3,o:'pizza',de:'parrain',quand:'3 h',dit:'Demandez la table du fond.',avis:[{de:'ours',v:'aime',mot:'J\'en ai pris deux.'},{de:'coureur',v:'note'}]},
 {id:4,o:'lux',de:'chat',quand:'hier',dit:'Au casque, dans le noir.',avis:[{de:'durag',v:'aime'},{de:'gobelin',v:'nul',mot:'Ça manque de basses.'}]},
 {id:5,o:'baskets',de:'durag',quand:'hier',dit:"Prenez une pointure au-dessus.",avis:[{de:'coureur',v:'note'}]},
 {id:6,o:'thebear',de:'nain',quand:'hier',dit:'Oui, chef.',avis:[{de:'parrain',v:'aime',mot:'Ça m\'a donné faim.'},{de:'ours',v:'aime'},{de:'durag',v:'nul',mot:'Ça crie trop.'}]},
 {id:7,o:'fm',de:'coureur',quand:'lundi',dit:'Adieu ma vie sociale.',avis:[{de:'gorille',v:'nul'}]},
 {id:8,o:'dunelivre',de:'randonneur',quand:'lundi',dit:'Lisez-le avant de revoir le film.',avis:[{de:'chat',v:'note'}]},
 {id:9,o:'onepiece',de:'gobelin',quand:'dimanche',dit:'Commence ce soir, tu finis dans trois ans.',avis:[{de:'coureur',v:'aime'},{de:'randonneur',v:'nul',mot:'Trop long.'}]},
 {id:10,o:'burger-resto',de:'ours',quand:'dimanche',dit:'Double, sinon rien.',avis:[{de:'parrain',v:'aime'}]},
 {id:11,o:'balatro',de:'chat',quand:'samedi',dit:"Une dernière partie. Il est 4 h.",avis:[{de:'durag',v:'aime'}]},
 {id:12,o:'affranchis',de:'parrain',quand:'samedi',dit:'Un film de famille.',avis:[{de:'ours',v:'aime'},{de:'gobelin',v:'aime'}]},
 {id:13,o:'anderson',de:'durag',quand:'vendredi',dit:"D'une traite, sans sauter un son.",avis:[]},
 {id:14,o:'interstellar',de:'randonneur',quand:'vendredi',dit:'Mets le son à fond.',avis:[{de:'gorille',v:'aime'}]},
];
const LISTE=[14,11,8,13];
const MOMENTS={
 nain:{regarde:'arcane',ecoute:'gnx',joue:'expedition33'},
 ours:{regarde:'severance',joue:'rdr2'},chat:{ecoute:'lux',joue:'balatro',lit:'etranger'},gorille:{regarde:'vinland',ecoute:'graduation'},
 parrain:{regarde:'soprano',ecoute:'jvlivs'},gobelin:{regarde:'onepiece',joue:'eldenring'},coureur:{joue:'fm',ecoute:'deuxfreres'},randonneur:{lit:'dunelivre',regarde:'frieren'},durag:{ecoute:'anderson',regarde:'peaky'}};
const VERBES={regarde:['Regarde',['film','serie','anime']],ecoute:['Écoute',['musique']],lit:['Lit',['livre']],joue:['Joue à',['jeu']]};
const REAGIT={
 aime:{ours:'Je le savais !',gorille:'Voilà.',parrain:'Tu as du goût, petit.',chat:'Enfin quelqu\'un.',durag:'De rien.',coureur:'Bonne recrue.',randonneur:'Ravi.',gobelin:'Le roi a toujours raison.'},
 nul:{ours:'Tu me fais de la peine.',gorille:'Refais une série.',parrain:'On en reparlera.',chat:'Tu n\'as rien compris.',durag:'Pas remboursé.',coureur:'Je te vends.',randonneur:'Dommage.',gobelin:'Au cachot.'}};

let vue='fil',filtre='tout',ouvert=null,neuve=null;const demande=new Set();
const reco=id=>RECOS.find(r=>r.id===+id),oeuvre=r=>O[r.o];
const monAvis=r=>r.avis.find(a=>a.de===MOI&&a.v!=='note')?.v;
const genre=t=>({musique:'disque',livre:'livre',jeu:'boite',resto:'photo',vetement:'photo'}[t]||'affiche');

/* Les morceaux. */
const objet=(o)=>{const g=genre(o.type),im=`<img class="face${o.dessin?' dessin':''}" src="${net(o.image)}" alt="" loading="lazy">`;
 return `<span class="objet ${g}"${g==='disque'?` style="--rond:hsl(${o.h} 60% 45%)"`:''}>${g==='disque'?`<i class="vinyle"></i>${im}`:g==='photo'?`<span class="cadre">${im}<span>${net(o.titre)}</span></span>`:im}</span>`};
const scene=(r,{dit,balise='div',plus=''}={})=>{const o=oeuvre(r),v=monAvis(r);
 return `<${balise} class="scene" data-f="${r.de}" style="--h:${o.h};--s:${o.s}%" ${plus}>
 <span class="etiquettes"><span class="etiquette">${ic(TYPES[o.type][1])}${TYPES[o.type][0]}</span>${r.a===MOI?'<span class="etiquette toi">Pour toi</span>':r.a?`<span class="etiquette toi">Pour ${net(NOMS[r.a].replace(/^L/,'l'))}</span>`:''}</span>
 ${objet(o)}${v?`<span class="tampon ${v}">${v==='aime'?'Validé':'Nul'}</span>`:''}
 ${dit??(r.dit?`<span class="dit">${net(r.dit)}</span>`:'')}<img class="perso" src="img/f-${r.de}.webp" alt="${net(NOMS[r.de])}">
 </${balise}>`};
const quoi=(r,tetes=true)=>{const o=oeuvre(r);return `<div class="quoi"><span><b>${net(o.titre)}</b><small>${net([r.de===MOI?'Toi':NOMS[r.de],r.quand].join(' · '))}</small></span>${tetes?`<span class="tetes">${r.avis.slice(0,4).map(teteAvis).join('')}</span>`:''}</div>`};
const teteAvis=a=>`<span class="avisde${a.neuf?' arrive':''}" title="${net(nom(a.de))}"><img class="tete" src="img/p-${a.de}.webp" alt="${net(nom(a.de))}"><i class="${a.v}">${ic({aime:'coeur',nul:'croix',note:'signet'}[a.v])}</i></span>`;
const actions=r=>{const v=monAvis(r),l=LISTE.includes(r.id);
 if(r.de===MOI)return `<div class="actions" style="grid-template-columns:1fr"><button class="bouton second" data-voir="${r.id}">Voir les avis${r.avis.length?` (${r.avis.length})`:''}</button></div>`;
 if(demande.has(r.id))return `<div class="actions avis" data-actions="${r.id}"><button class="rond" data-retour="${r.id}" aria-label="Retour">${ic('gauche')}</button><button class="bouton second" data-v="aime" data-r="${r.id}">${ic('coeur')}J'ai aimé</button><button class="bouton second" data-v="nul" data-r="${r.id}">${ic('croix')}Nul</button></div>`;
 return `<div class="actions" data-actions="${r.id}">${v?'':`<button class="bouton second${l?' ici':''}" data-garde="${r.id}" aria-pressed="${l}">${ic('signet',l?'plein':'')}${l?'Dans ta liste':'Ça me tente'}</button>`}<button class="bouton second${v?' ici':''}" data-connais="${r.id}"${v?' style="grid-column:1/-1"':''}>${v?ic(v==='aime'?'coeur':'croix',v==='aime'?'plein':''):ic('coche')}${v?(v==='aime'?"J'ai aimé":'Nul'):'Je connais'}</button></div>`};
const carte=r=>`<article class="carte${neuve===r.id?' neuve':''}" data-carte="${r.id}">${scene(r,{balise:'button',plus:`data-voir="${r.id}" aria-label="${net(oeuvre(r).titre)}, conseillé par ${net(NOMS[r.de])}"`})}<div class="bas">${quoi(r)}${actions(r)}</div></article>`;

/* La page. */
function dessiner(){
 const n=LISTE.length;$('#nb').textContent=n||'';
 document.querySelectorAll('[data-vue]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vue===vue));
 const ok=FILTRES.find(f=>f[0]===filtre)[2],base=vue==='fil'?RECOS.filter(r=>!r.muet):LISTE.map(reco),l=base.filter(r=>!ok||ok.includes(oeuvre(r).type));
 $('#moments').hidden=vue!=='fil';
 $('#filtres').innerHTML=FILTRES.filter(f=>vue==='fil'||f[0]==='tout'||f[0]===filtre||base.some(r=>f[2].includes(oeuvre(r).type))).map(f=>`<button class="pastille" data-filtre="${f[0]}" aria-pressed="${f[0]===filtre}">${f[1]}</button>`).join('');
 if(vue==='fil')$('#page').innerHTML=l.length?`<div class="fil">${l.map(carte).join('')}</div>`:vide('Personne n\'en a encore conseillé.','Recommander','data-ouvrir');
 else $('#page').innerHTML=l.length?`${l.length>1?`<div class="tirage"><b>Tu n'arrives pas à choisir ?</b><button class="bouton sombre" data-tirage>Tirer au sort</button></div>`:''}<div class="etagere">${l.map(r=>`<button data-voir="${r.id}">${objet(oeuvre(r))}<span class="texte"><img class="tete" src="img/p-${r.de}.webp" alt=""><span><b>${net(oeuvre(r).titre)}</b><small>${net(NOMS[r.de])}</small></span></span></button>`).join('')}</div>`:vide('Ta liste est vide.','Voir le fil','data-vue="fil"');
 neuve=null;
}
const vide=(t,b,a)=>`<div class="rien"><img src="img/recos.webp" alt=""><b>${t}</b><button class="bouton second" ${a}>${b}</button></div>`;
function moments(){$('#moments').innerHTML=Object.entries(MOMENTS).map(([f,m])=>{const o=O[m.regarde||m.ecoute||m.joue||m.lit];
 return `<button data-moment="${f}"><span class="vue"><img src="${net(o.image)}" alt=""><img class="tete" src="img/p-${f}.webp" alt="">${f===MOI?`<span class="plus">${ic('plus')}</span>`:''}</span><span>${f===MOI?'Toi':COURT[f]}</span></button>`}).join('')}
/* Une carte change : on la redessine seule, là où elle est. */
function maj(id){const r=reco(id);if(vue==='fil'){const c=$(`[data-carte="${id}"]`);if(c){const la=c.contains(document.activeElement),t=document.createElement('template');t.innerHTML=carte(r);c.replaceWith(t.content);if(la)$(`[data-carte="${id}"] .actions button:last-child`)?.focus({preventScroll:true,focusVisible:false})}$('#nb').textContent=LISTE.length||''}else dessiner();if(ouvert===+id)detail(id)}

/* Les feuilles. */
const F=$('#feuille');
function feuille(html,pleine=false){F.classList.toggle('pleine',pleine);F.innerHTML=html;if(!F.open)F.showModal();F.scrollTop=0}
const fermer=()=>F.close();
F.addEventListener('close',()=>{ouvert=null;clearTimeout(roule);F.innerHTML=""});
F.addEventListener('click',e=>{if(e.target===F)fermer()});
const croix=`<button class="rond fermer flotte" data-fermer aria-label="Fermer">${ic('croix')}</button>`;
let minuteur;
function dire(t,f){const m=$('#mot');m.innerHTML=(f?`<img src="img/p-${f}.webp" alt="">`:'')+net(t);try{m.hidePopover();m.showPopover()}catch{}clearTimeout(minuteur);minuteur=setTimeout(()=>{try{m.hidePopover()}catch{}},2800)}

function detail(id){const r=reco(id),deja=ouvert===+id&&F.open,haut=F.scrollTop,o=oeuvre(r);ouvert=+id;
 const connus=r.avis.filter(a=>a.v!=='note'||a.mot),gardes=r.avis.filter(a=>a.v==='note'&&!a.mot).length+(LISTE.includes(r.id)?1:0);
 feuille(`${croix}${scene(r)}<div class="corps">
 <div class="quoi"><span><b>${net(o.titre)}</b><small>${net([o.sous,(r.de===MOI?'Toi':NOMS[r.de])+', '+r.quand].filter(Boolean).join(' · '))}</small></span></div>
 ${r.de===MOI?'':actions(r)}
 ${connus.length?`<ul class="avis-liste">${connus.map(a=>`<li><img class="tete" src="img/p-${a.de}.webp" alt=""><span><b>${net(nom(a.de))}</b>${a.mot?`<p>${net(a.mot)}</p>`:''}</span>${a.v==='note'?'':`<span class="marque ${a.v}">${a.v==='aime'?'Validé':'Nul'}</span>`}</li>`).join('')}</ul>`:''}
 ${gardes?`<p class="sous">${gardes===1?'Une personne le garde':gardes+' personnes le gardent'} pour plus tard</p>`:''}
 <form class="repondre" data-repondre="${r.id}"><div class="saisie"><input id="reponse" aria-label="Ajouter un mot" placeholder="Ajouter un mot" maxlength="120" autocomplete="off"><button class="bouton second">Envoyer</button></div></form></div>`);
 if(deja)F.scrollTop=haut}

function moment(f){ouvert=null;const m=MOMENTS[f],moi=f===MOI;
 feuille(`${croix}<div class="estrade"><img src="img/f-${f}.webp" alt=""></div><div class="corps"><div class="haut-feuille"><h2>${moi?'Toi, en ce moment':net(NOMS[f])}</h2></div>
 <div class="trucs">${Object.entries(VERBES).map(([v,[t]])=>{const o=O[m[v]];if(!o)return moi?`<div class="truc"><span class="vide-ic">${ic({regarde:'tele',ecoute:'note',lit:'livre',joue:'manette'}[v])}</span><span><small>${t}</small><b>Rien pour l'instant</b></span><button class="rond" data-changer="${v}" aria-label="Ajouter">${ic('plus')}</button></div>`:'';
 const r=RECOS.find(x=>x.o===o.id&&x.de===f),g=r&&LISTE.includes(r.id);
 return `<div class="truc"><img src="${net(o.image)}" alt=""><span><small>${t}</small><b>${net(o.titre)}</b></span>${moi?`<button class="rond" data-changer="${v}" aria-label="Changer">${ic('crayon')}</button>`:`<button class="rond${g?' ici':''}" data-prendre="${o.id}" data-chez="${f}" aria-label="${g?'Dans ta liste':'Ça me tente'}">${ic('signet',g?'plein':'')}</button>`}</div>`}).join('')}</div></div>`)}

/* Recommander : chercher, puis faire parler sa figurine. */
let mode=null,choisi=null,pour=null;
function chercher(verbe=null){mode=verbe;choisi=null;pour=null;ouvert=null;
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
 const r={id:0,o:o.id,de:MOI,avis:[]};
 feuille(`${croix}${scene(r,{dit:`<textarea class="dit" id="phrase" rows="2" maxlength="80" placeholder="Dis pourquoi…" aria-label="Ta phrase"></textarea><i class="pointe"></i>`})}
 <div class="corps"><div class="quoi"><span><b>${net(o.titre)}</b><small>${net(o.sous||TYPES[o.type][0])}</small></span></div>
 <div><p class="sous">Pour</p><div class="pour" id="pour"></div></div><button class="bouton large" data-publier>Publier</button></div>`);
 qui();$('#phrase').focus({preventScroll:true})}
const qui=()=>{const d=$('#pour').scrollLeft;$('#pour').innerHTML=`<button data-pour="" aria-pressed="${!pour}"><span class="tete tous">Tous</span>Tout le monde</button>`+Object.keys(COURT).map(f=>`<button data-pour="${f}" aria-pressed="${pour===f}"><img class="tete" src="img/p-${f}.webp" alt="">${COURT[f]}</button>`).join('');$('#pour').scrollLeft=d};
function publier(){const id=++suite,r={id,o:choisi.id,de:MOI,a:pour||undefined,quand:"à l'instant",dit:$('#phrase').value.trim(),avis:[]};RECOS.unshift(r);neuve=id;vue='fil';filtre='tout';fermer();dessiner();scrollTo({top:0,behavior:'smooth'});dire("C'est publié.");
 const f=pour||'chat';setTimeout(()=>{r.avis.push({de:f,v:'note',neuf:1});maj(id);r.avis.forEach(a=>delete a.neuf);dire(`${NOMS[f]} le garde pour plus tard.`,f)},4200)}

/* Le tirage au sort dans sa liste. */
let roule;
function tirage(){const ok=FILTRES.find(f=>f[0]===filtre)[2],l=LISTE.map(reco).filter(r=>!ok||ok.includes(oeuvre(r).type));let i=Math.floor(Math.random()*l.length),tour=0;const fin=14+Math.floor(Math.random()*l.length);ouvert=null;
 feuille(`<div class="corps"><div class="haut-feuille"><h2>Tirage au sort</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div><div class="roue"></div></div>`);
 const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const pas=()=>{if(!F.open)return;const r=l[i%l.length];
  if(calme||tour>=fin){$('.corps',F).innerHTML=`<div class="haut-feuille"><h2>Ce sera ça</h2><button class="rond fermer" data-fermer aria-label="Fermer">${ic('croix')}</button></div><div style="border-radius:24px;overflow:hidden">${scene(r)}</div>${quoi(r,false)}<div class="deux"><button class="bouton second" data-tirage>Un autre</button><button class="bouton" data-va="${r.id}">Va pour ça</button></div>`;return}
  $('.roue',F).className='roue';void F.offsetWidth;$('.roue',F).className='roue tourne';$('.roue',F).innerHTML=objet(oeuvre(r));i++;tour++;roule=setTimeout(pas,70+tour*tour*1.5)};pas()}

function garder(id){const i=LISTE.indexOf(+id);if(i<0){LISTE.unshift(+id);dire('Gardé dans ta liste.')}else LISTE.splice(i,1);maj(id)}
function juger(id,v){const r=reco(id);demande.delete(+id);r.avis=r.avis.filter(a=>a.de!==MOI);r.avis.unshift({de:MOI,v,neuf:1});const i=LISTE.indexOf(+id);if(i>=0)LISTE.splice(i,1);maj(id);delete r.avis[0].neuf;
 for(const z of [$(`[data-carte="${id}"] .scene`),F.open&&ouvert===+id&&$('.scene',F)]){if(!z)continue;$('.tampon',z)?.classList.add('vif');const d=$('.dit',z);if(!d)continue;setTimeout(()=>{d.textContent=REAGIT[v][r.de];d.classList.add('reagit')},380);setTimeout(()=>{d.textContent=r.dit;d.classList.remove('reagit')},3600)}}

/* Les gestes. */
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if('hors' in d){e.preventDefault();dire('La maquette montre seulement Recos.')}
 else if(d.vue){vue=d.vue;filtre='tout';demande.clear();dessiner();if(scrollY>90)scrollTo(0,0)}
 else if(d.filtre){filtre=d.filtre;const x=$('#filtres').scrollLeft;dessiner();$('#filtres').scrollLeft=x}
 else if(d.voir)detail(d.voir)
 else if(d.garde)garder(d.garde)
 else if(d.connais){demande.add(+d.connais);maj(d.connais)}
 else if(d.retour){demande.delete(+d.retour);maj(d.retour)}
 else if(d.v)juger(d.r,d.v)
 else if('fermer' in d)fermer()
 else if(b.id==='ouvrir'||'ouvrir' in d)chercher()
 else if(d.moment)moment(d.moment)
 else if(d.changer)chercher(d.changer)
 else if(d.prendre){let r=RECOS.find(x=>x.o===d.prendre&&x.de===d.chez);if(!r){r={id:++suite,o:d.prendre,de:d.chez,quand:'en ce moment',dit:'',avis:[],muet:1};RECOS.push(r)}const y=F.scrollTop;garder(r.id);moment(d.chez);F.scrollTop=y;if(vue==='fil')dessiner()}
 else if(d.main)alamain(d.main,d.nom)
 else if(d.choisir){if(mode){MOMENTS[MOI][mode]=d.choisir;moments();moment(MOI);dire("C'est noté.")}else composer(O[d.choisir])}
 else if('pour' in d){pour=d.pour;qui()}
 else if('publier' in d)publier()
 else if('tirage' in d)tirage()
 else if(d.va){fermer();dire('Bon choix. Tu nous diras.',reco(d.va).de)}
});
document.addEventListener('input',e=>{if(e.target.id==='q')resultats(e.target.value);if(e.target.id==='ph'&&e.target.files[0]){const u=URL.createObjectURL(e.target.files[0]);e.target.parentNode.querySelector('img')?.remove();e.target.insertAdjacentHTML('afterend',`<img src="${u}" alt="">`)}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;
 if(f.id==='main'){const t=f.dataset.type,p=$('.prise img',f)?.src,id='m'+(++suite);O[id]={id,main:1,type:t,titre:$('#mn').value.trim()||'Sans nom',sous:$('#ms').value.trim(),h:t==='resto'?18:t==='vetement'?210:270,s:48,image:p||(t==='resto'?'img/burger.webp':t==='vetement'?'img/tshirt.webp':'img/recos.webp'),dessin:!p};composer(O[id])}
 else if(f.dataset.repondre){const t=$('#reponse').value.trim();if(!t)return;const r=reco(f.dataset.repondre),a=r.avis.find(x=>x.de===MOI);if(a)a.mot=t;else r.avis.push({de:MOI,v:'note',mot:t});maj(r.id)}});

document.querySelectorAll('[data-nav]').forEach(n=>n.innerHTML=[['maison','Accueil'],['trophee','The Jungles'],['recos','Recos'],['manette','Jeux'],['bazar','Bazar']].map(([i,t])=>`<a href="#" ${i==='recos'?'aria-current="page" data-vue="fil"':'data-hors'}><img class="jouet" src="img/${i}.webp" alt="">${n.classList.contains('menu')?`<span>${t}</span>`:t}</a>`).join(''));
moments();dessiner();
}
