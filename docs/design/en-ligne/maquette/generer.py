"""Écrit les écrans de la maquette « Qui est en ligne » : python3 generer.py <dossier>. Les images /_blob/ sont dans la maquette en ligne."""
import json,sys
SORTIE=sys.argv[1]
B={k:'/_blob/'+v for k,v in dict(tl='66d4d91721f913617798df4aade56ae5',td='4498a97f29cea33197364fbbc123917b',ol='958f6fa29275324a3da4b986ec2af3e6',od='c67bb8b171a6d32d52e1db15ed357413',reg='8bb83a4a60c1888f7c2e0c60a6584849',gorille='dbe4a4cb00af1b380a0f61fda9b19381',ours='e16d2ff0a163c8013b39ac71cf11189f',chat='b3b7695392823b6d881d09d9a4e43f20',coureur='4d7a295e2ef6bbe75f1b2705c90bc000',randonneur='0268d0f3006a665d54ded1131d1d2420',parrain='4dad9a71f346e62b48fe7c467e8abac6',nain='74ba920c4b3573bfbf9b069c041fecd4',inviter='02fd80a61385a78154caa03cdf9ab8d0',g4='9a919d2758fcb3cb8f60859c436c1734',g6='0606e286ab48e496c7aef55a82c71db4').items()}
C=dict(or2='#f3d37a',btn='#fafbfb',carte='#fafbfb',filet='#ffffff',bord='#c9d1d5',texte='#16191b',doux='#525c61',surface='#f6f8f8',creux='#d3dadd',fond='#e4e8ea',vert='#1fa34a',voile='rgba(22,25,27,.48)',ombre='0 12px 35px -14px rgba(25,36,49,.25)',grande='0 24px 60px -12px rgba(26,38,44,.4)',or_='#ad8128',sf='rgba(255,255,255,.25)',sb='#0d0f10')
D=dict(or2='#33290f',btn='#2f383c',carte='#1f2528',filet='rgba(255,255,255,.08)',bord='#0c0f10',texte='#edf0f0',doux='#a5afb3',surface='#1f2528',creux='#2c3437',fond='#14181a',vert='#3ddc73',voile='rgba(0,0,0,.62)',ombre='0 12px 35px -14px rgba(0,0,0,.6)',grande='0 24px 60px -12px rgba(0,0,0,.7)',or_='#d9ab4a',sf='rgba(255,255,255,.25)',sb='#8e9090')
def page(titre,w,h,corps,script,anim=''):
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>{titre}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
@font-face{{font-family:Geologica;src:url({B['g4']}) format("woff2");font-weight:400}}
@font-face{{font-family:Geologica;src:url({B['g6']}) format("woff2");font-weight:600}}
body{{margin:0}}
button{{font:inherit;color:inherit;border:0;cursor:pointer}}
button:focus-visible{{outline:3px solid #ad8128;outline-offset:3px}}
{anim}@media (prefers-reduced-motion:reduce){{*{{animation:none!important}}}}
</style>
</helmet>
<div style="position: relative; width: {w}px; height: {h}px; overflow: hidden; font-family: Geologica, system-ui, sans-serif; font-size: 16px; line-height: 1.3; @@R@@">
{corps}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
{script}
</script>
</body>
</html>
'''
def tete(src,t,p,anneau,c,creux=None,extra=''):
    return f'''<span style="position: relative; display: block; flex: none; width: {t}px; height: {t}px; border-radius: 50%; background: {creux or c['creux']}; {extra}"><img src="{src}" alt="" style="position: absolute; left: -12.5%; top: -12.5%; width: 125%; height: 125%; object-fit: contain; pointer-events: none"><span style="position: absolute; right: -2px; bottom: -2px; width: {p}px; height: {p}px; border-radius: 50%; background: {c['vert']}; box-shadow: 0 0 0 3px {anneau}"></span></span>'''
GENS=f'''const GENS = [
  {{ id: 'gorille', nom: 'Le Gorille', fait: 'Joue à La balance', action: 'Rejoindre', apres: 'Entrée…', tete: '{B['gorille']}' }},
  {{ id: 'chat', nom: 'Le Chat', fait: '', action: 'Défier', apres: 'Envoyé', tete: '{B['chat']}' }},
  {{ id: 'coureur', nom: 'Le Roi du mercato', fait: 'Joue à La course du rat', action: '', apres: '', tete: '{B['coureur']}' }},
];
const VUS = [
  {{ nom: "L'Ours", quand: 'il y a 20 min', tete: '{B['ours']}' }},
  {{ nom: 'Le Randonneur', quand: 'il y a 3 h', tete: '{B['randonneur']}' }},
  {{ nom: 'Le Parrain', quand: 'hier', tete: '{B['parrain']}' }},
];'''
def boutons(c,cible,large=''):
    f=f'min-height: 44px; padding: 0 16px 2px; border-radius: 18px; font-weight: 600; font-size: 14px; {large}'
    return f'''<sc-if value="{{{{ {cible}.rejoindre }}}}" hint-placeholder-val="{{{{ false }}}}"><button type="button" onClick="{{{{ {cible}.agir }}}}" style="{f} background: {c['texte']}; color: {c['fond']}; box-shadow: inset 0 2px {c['sf']}, inset 0 -4px {c['sb']}, {c['ombre']}">{{{{ {cible}.libelle }}}}</button></sc-if><sc-if value="{{{{ {cible}.defier }}}}" hint-placeholder-val="{{{{ false }}}}"><button type="button" onClick="{{{{ {cible}.agir }}}}" style="{f} background: {c['btn']}; color: {c['texte']}; box-shadow: inset 0 2px {c['filet']}, inset 0 -4px {c['bord']}, {c['ombre']}">{{{{ {cible}.libelle }}}}</button></sc-if>'''
COMMUN='''  personne(g) {
    const fait = this.state.fait[g.id];
    return { ...g, rejoindre: g.action === 'Rejoindre', defier: g.action === 'Défier', libelle: fait ? g.apres : g.action,
      agir: () => this.setState({ fait: { ...this.state.fait, [g.id]: true } }) };
  }'''
def liste(c):
    return f'''<div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px">
<h2 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -.04em">En ligne</h2>
<button type="button" onClick="{{{{ basculer }}}}" aria-label="Fermer" style="width: 44px; height: 44px; padding: 0; border-radius: 50%; background: {c['creux']}; color: {c['texte']}; display: grid; place-items: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
</div>
<div style="display: flex; flex-direction: column">
<sc-for list="{{{{ gens }}}}" as="g" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 16px; min-height: 72px">
{tete('{{ g.tete }}',52,15,c['surface'],c)}
<div style="flex: 1; min-width: 0"><div style="font-weight: 600">{{{{ g.nom }}}}</div><sc-if value="{{{{ g.fait }}}}" hint-placeholder-val="{{{{ true }}}}"><div style="font-size: 14px; color: {c['doux']}">{{{{ g.fait }}}}</div></sc-if></div>
{boutons(c,'g')}
</div>
</sc-for>
</div>
<h3 style="margin: 14px 0 4px; font-size: 14px; font-weight: 600; color: {c['doux']}">Dernière connexion</h3>
<div style="display: flex; flex-direction: column">
<sc-for list="{{{{ vus }}}}" as="v" hint-placeholder-count="3">
<div style="display: flex; align-items: center; gap: 16px; min-height: 52px">
<span style="position: relative; display: block; flex: none; width: 36px; height: 36px; margin: 0 8px; border-radius: 50%; background: {c['creux']}"><img src="{{{{ v.tete }}}}" alt="" style="position: absolute; left: -12.5%; top: -12.5%; width: 125%; height: 125%; object-fit: contain"></span>
<div style="flex: 1; min-width: 0">{{{{ v.nom }}}}</div>
<div style="font-size: 14px; color: {c['doux']}">{{{{ v.quand }}}}</div>
</div>
</sc-for>
</div>
<button type="button" style="display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 52px; margin-top: 14px; padding: 0 24px 3px; border-radius: 18px; font-weight: 600; background: {c['btn']}; color: {c['texte']}; box-shadow: inset 0 2px {c['filet']}, inset 0 -4px {c['bord']}, {c['ombre']}"><img src="{B['inviter']}" alt="" style="width: 40px; height: 40px; margin: -6px 0">Inviter des amis</button>'''
def bouton(c,x,y,fond,ombre,anneau):
    return f'''<button type="button" onClick="{{{{ basculer }}}}" aria-label="{{{{ nombre }}}} personnes en ligne" aria-expanded="{{{{ ouvert }}}}" style="position: absolute; left: {x}px; top: {y}px; width: 44px; height: 44px; padding: 0; border-radius: 50%; background: {fond}; box-shadow: {ombre}">
<img src="{B['gorille']}" alt="" style="position: absolute; left: -12.5%; top: -12.5%; width: 125%; height: 125%; object-fit: contain">
<span style="position: absolute; right: -3px; bottom: -4px; min-width: 20px; height: 20px; box-sizing: border-box; padding: 0 5px; border-radius: 10px; background: {c['vert']}; color: #06210f; font-size: 13px; font-weight: 600; line-height: 20px; text-align: center; box-shadow: 0 0 0 2px {anneau}; animation: {{{{ saut }}}}">{{{{ nombre }}}}</span>
</button>'''
def script(ouvert,arrive):
    return GENS+f'''
class Component extends DCLogic {{
  constructor(p) {{ super(p); this.state = {{ ouvert: {'true' if ouvert else 'false'}, fait: {{}}, n: {2 if arrive else 3} }}; }}
  componentDidMount() {{ if (this.state.n < 3) this.minuterie = setTimeout(() => this.setState({{ n: 3 }}), 2500); }}
  componentWillUnmount() {{ clearTimeout(this.minuterie); }}
{COMMUN}
  renderVals() {{
    const n = this.state.n;
    return {{ ouvert: this.state.ouvert, basculer: () => this.setState({{ ouvert: !this.state.ouvert }}), nombre: n, vus: VUS,
      saut: {json.dumps(arrive)} && n === 3 ? 'saute .5s cubic-bezier(.3,1.6,.5,1)' : 'none', gens: GENS.slice(0, n).map((g) => this.personne(g)) }};
  }}
}}'''
ANIM='@keyframes monte{from{transform:translateY(100%)}}\n@keyframes tombe{from{transform:translateY(12px)}}\n@keyframes saute{from{transform:scale(.3)}}\n'
def ecran(titre,c,w,h,corps,ouvert,arrive):
    return page(titre,w,h,corps,script(ouvert,arrive),ANIM).replace('@@R@@',f"background: {c['fond']}; color: {c['texte']}")
def tel(titre,c,fond,ouvert):
    v='true' if ouvert else 'false'
    return ecran(titre,c,390,844,f'''<img src="{fond}" alt="L'accueil du site sur téléphone, avec le logo seul et les Minax à côté de sa tête" style="position: absolute; inset: 0; width: 390px; height: 844px">
{bouton(c,192,12,c['carte'],f"inset 0 2px {c['filet']}, inset 0 -3px {c['bord']}, {c['ombre']}",c['fond'])}
<sc-if value="{{{{ ouvert }}}}" hint-placeholder-val="{{{{ {v} }}}}">
<button type="button" onClick="{{{{ basculer }}}}" aria-label="Fermer" tabindex="-1" style="position: absolute; inset: 0; width: 390px; height: 844px; background: {c['voile']}; border-radius: 0"></button>
<section aria-label="En ligne" style="position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; padding: 20px 24px 28px; border-radius: 24px 24px 0 0; background: {c['surface']}; color: {c['texte']}; box-shadow: {c['grande']}; animation: monte .26s cubic-bezier(.2,.8,.3,1)">
{liste(c)}
</section>
</sc-if>''',ouvert,not ouvert)
def ordi(titre,c,fond,ouvert):
    v='true' if ouvert else 'false'
    return ecran(titre,c,1280,800,f'''<img src="{fond}" alt="L'accueil du site sur ordinateur" style="position: absolute; inset: 0; width: 1280px; height: 800px">
{bouton(c,132,718,'none','none',c['or2'])}
<sc-if value="{{{{ ouvert }}}}" hint-placeholder-val="{{{{ {v} }}}}">
<section aria-label="En ligne" style="position: absolute; left: 266px; bottom: 16px; width: 368px; box-sizing: border-box; padding: 20px 24px 24px; border-radius: 24px; background: {c['surface']}; color: {c['texte']}; box-shadow: {c['grande']}; animation: tombe .2s cubic-bezier(.2,.8,.3,1)">
{liste(c)}
</section>
</sc-if>''',ouvert,not ouvert)
VIDE='class Component extends DCLogic {\n  renderVals() { return {}; }\n}'
def rond(img,plus,leg):
    c=C
    return f'''<div style="display: flex; flex-direction: column; align-items: center; gap: 18px; width: 128px"><div style="position: relative; width: 88px; height: 88px; border-radius: 50%; background: {c['carte']}; box-shadow: inset 0 3px #fff, inset 0 -5px {c['bord']}, {c['ombre']}">{img}{plus}</div><div style="font-size: 16px; text-align: center">{leg}</div></div>'''
def pt(s): return f'<img src="{s}" alt="" style="position: absolute; left: -12.5%; top: -12.5%; width: 125%; height: 125%; object-fit: contain">'
V=C['vert']
det=f'''<div style="display: grid; grid-template-columns: 500px 640px; gap: 40px; padding: 40px; box-sizing: border-box; height: 100%">
<section style="display: flex; flex-direction: column; justify-content: space-between">
<h2 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -.04em">Le bouton</h2>
<div style="display: flex; justify-content: space-between; padding: 0 8px 8px">
{rond(f'<img src="{B["inviter"]}" alt="" style="position: absolute; left: 14px; top: 14px; width: 60px; height: 60px">','','Personne')}
{rond(pt(B['gorille']),f'<span style="position: absolute; right: -2px; bottom: -2px; width: 26px; height: 26px; border-radius: 50%; background: {V}; box-shadow: 0 0 0 5px {C["fond"]}"></span>','Une personne')}
{rond(pt(B['gorille']),f'<span style="position: absolute; right: -4px; bottom: -8px; min-width: 38px; height: 38px; border-radius: 19px; background: {V}; color: #06210f; font-size: 24px; font-weight: 600; line-height: 38px; text-align: center; box-shadow: 0 0 0 4px {C["fond"]}">3</span>','Plusieurs')}
</div>
</section>
<section style="display: flex; flex-direction: column; justify-content: space-between">
<h2 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -.04em">Le point, à chaque taille</h2>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px">
{''.join(f'<div style="display: flex; align-items: center; justify-content: center; gap: 18px; height: 148px; border-radius: 22px; background: {f}">{tete(B[a],72,20,f,c,cr)}{tete(B[b],48,14,f,c,cr)}{tete(B[d],32,11,f,c,cr)}</div>' for f,c,cr,a,b,d in [('#fafbfb',C,None,'chat','ours','nain'),('#f1d68c',C,'#fcf3d8','randonneur','coureur','gorille'),('#1f2528',D,None,'nain','chat','ours')])}
</div>
</section>
</div>'''
reg=f'''<img src="{B['reg']}" alt="Les réglages du site, avec l'interrupteur Visible en ligne dans la partie Compte. Éteint, tu ne vois plus les autres." style="display: block; width: 390px; height: 844px">'''
F={'Main':tel('Accueil, téléphone',C,B['tl'],False),'Tel-liste':tel('En ligne, téléphone',C,B['tl'],True),'Tel-sombre':tel('En ligne, téléphone, sombre',D,B['td'],True),
'Reglages':page('Réglages',390,844,reg,VIDE).replace('@@R@@','background: #f6f8f8'),
'Ordi':ordi('Accueil, ordinateur',C,B['ol'],False),'Ordi-fiche':ordi('La liste, ordinateur',C,B['ol'],True),'Ordi-sombre':ordi('La liste, ordinateur, sombre',D,B['od'],True),
'De-pres':page('De près',1260,320,det,VIDE).replace('@@R@@',f"background: {C['fond']}; color: {C['texte']}")}
for k,v in F.items(): open(f'{SORTIE}/{k}.dc.html','w').write(v)
b={}
def pos(k,x,y,w,h,t,i=False): b[k+'.dc.html']={'x':x,'y':y,'w':w,'h':h,'title':t,**({'is_interactive':True} if i else {})}
pos('Main',0,0,390,844,'Accueil : touche la tête du Gorille',True);pos('Tel-liste',470,0,390,844,'La liste',True);pos('Tel-sombre',940,0,390,844,'La liste, en sombre',True);pos('Reglages',1410,0,390,844,'Réglages : se cacher')
y=844+120+280
pos('Ordi',0,y,1280,800,'Accueil : clique sur la tête du Gorille',True);pos('Ordi-fiche',1360,y,1280,800,'La liste',True);pos('Ordi-sombre',2720,y,1280,800,'La liste, en sombre',True)
y2=y+800+400
pos('De-pres',0,y2,1260,320,'De près')
json.dump({'v':3,'createdOnFiles':{'v':1,'at':'2026-12-22T08:49:51Z'},'title':'Qui est en ligne','launch':{'view':'canvas'},'pages':[],'boards':b,'order':list(b),'notes':{'t1':{'x':0,'y':-240,'text':'Téléphone','kind':'title1','maxW':1800},'t2':{'x':0,'y':y-240,'text':'Ordinateur','kind':'title1','maxW':3900},'t3':{'x':0,'y':y2-240,'text':'De près','kind':'title1','maxW':1260}},'designSystems':[]},open(f'{SORTIE}/canvas.json','w'),ensure_ascii=False,indent=1)
