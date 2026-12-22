"""Écrit les écrans de la maquette « Qui est en ligne » : python3 generer.py <dossier>. Les images /_blob/ sont dans la maquette en ligne."""
import json,datetime,sys
SORTIE=sys.argv[1]
B={k:'/_blob/'+v for k,v in dict(tl='987a5a955680169f8e034f54fde8158d',td='5ff882336043414fc01e0196797b65ef',ol='51c897f17329e9e5116b8a5e3e4a6f24',od='d12af783e9ff98d174f7479a37347575',reg='46259718c1d335fedb603a3a4a6bd700',gorille='dbe4a4cb00af1b380a0f61fda9b19381',ours='e16d2ff0a163c8013b39ac71cf11189f',chat='b3b7695392823b6d881d09d9a4e43f20',coureur='4d7a295e2ef6bbe75f1b2705c90bc000',randonneur='0268d0f3006a665d54ded1131d1d2420',nain='74ba920c4b3573bfbf9b069c041fecd4',inviter='02fd80a61385a78154caa03cdf9ab8d0',g4='9a919d2758fcb3cb8f60859c436c1734',g6='0606e286ab48e496c7aef55a82c71db4').items()}
C=dict(btn='#fafbfb',carte='#fafbfb',filet='#ffffff',bord='#c9d1d5',texte='#16191b',doux='#525c61',surface='#f6f8f8',creux='#d3dadd',fond='#e4e8ea',vert='#1fa34a',voile='rgba(22,25,27,.48)',ombre='0 12px 35px -14px rgba(25,36,49,.25)',grande='0 24px 60px -12px rgba(26,38,44,.4)',or_='#ad8128',sf='rgba(255,255,255,.25)',sb='#0d0f10')
D=dict(btn='#2f383c',carte='#1f2528',filet='rgba(255,255,255,.08)',bord='#0c0f10',texte='#edf0f0',doux='#a5afb3',surface='#1f2528',creux='#2c3437',fond='#14181a',vert='#3ddc73',voile='rgba(0,0,0,.62)',ombre='0 12px 35px -14px rgba(0,0,0,.6)',grande='0 24px 60px -12px rgba(0,0,0,.7)',or_='#d9ab4a',sf='rgba(255,255,255,.25)',sb='#8e9090')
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
  {{ id: 'ours', nom: "L'Ours", fait: 'Joue à La balance', action: 'Rejoindre', apres: 'Entrée…', tete: '{B['ours']}' }},
  {{ id: 'chat', nom: 'Le Chat', fait: '', action: 'Défier', apres: 'Envoyé', tete: '{B['chat']}' }},
  {{ id: 'coureur', nom: 'Le Roi du mercato', fait: 'Joue à La course du rat', action: '', apres: '', tete: '{B['coureur']}' }},
  {{ id: 'randonneur', nom: 'Le Randonneur', fait: '', action: 'Défier', apres: 'Envoyé', tete: '{B['randonneur']}' }},
];'''
def boutons(c,cible,large=''):
    f=f'min-height: 44px; padding: 0 16px 2px; border-radius: 18px; font-weight: 600; font-size: 14px; {large}'
    return f'''<sc-if value="{{{{ {cible}.rejoindre }}}}" hint-placeholder-val="{{{{ false }}}}"><button type="button" onClick="{{{{ {cible}.agir }}}}" style="{f} background: {c['texte']}; color: {c['fond']}; box-shadow: inset 0 2px {c['sf']}, inset 0 -4px {c['sb']}, {c['ombre']}">{{{{ {cible}.libelle }}}}</button></sc-if><sc-if value="{{{{ {cible}.defier }}}}" hint-placeholder-val="{{{{ false }}}}"><button type="button" onClick="{{{{ {cible}.agir }}}}" style="{f} background: {c['btn']}; color: {c['texte']}; box-shadow: inset 0 2px {c['filet']}, inset 0 -4px {c['bord']}, {c['ombre']}">{{{{ {cible}.libelle }}}}</button></sc-if>'''
COMMUN='''  personne(g) {
    const fait = this.state.fait[g.id];
    return { ...g, rejoindre: g.action === 'Rejoindre', defier: g.action === 'Défier', libelle: fait ? g.apres : g.action,
      agir: () => this.setState({ fait: { ...this.state.fait, [g.id]: true } }) };
  }'''
def tel(titre,c,fond,ouvert):
    corps=f'''<img src="{fond}" alt="L'accueil du site sur téléphone" style="position: absolute; inset: 0; width: 390px; height: 844px">
<button type="button" onClick="{{{{ basculer }}}}" aria-label="4 personnes en ligne" style="position: absolute; left: 280px; top: 10px; width: 44px; height: 44px; padding: 0; border-radius: 50%; background: {c['carte']}; box-shadow: inset 0 2px {c['filet']}, inset 0 -3px {c['bord']}, {c['ombre']}">
<img src="{B['gorille']}" alt="" style="position: absolute; left: -12.5%; top: -12.5%; width: 125%; height: 125%; object-fit: contain">
<span style="position: absolute; right: -1px; bottom: -5px; min-width: 20px; height: 20px; box-sizing: border-box; padding: 0 5px; border-radius: 10px; background: {c['vert']}; color: #06210f; font-size: 13px; font-weight: 600; line-height: 20px; text-align: center; box-shadow: 0 0 0 2px {c['fond']}">4</span>
</button>
<sc-if value="{{{{ ouvert }}}}" hint-placeholder-val="{{{{ {'true' if ouvert else 'false'} }}}}">
<button type="button" onClick="{{{{ basculer }}}}" aria-label="Fermer" tabindex="-1" style="position: absolute; inset: 0; width: 390px; height: 844px; background: {c['voile']}; border-radius: 0"></button>
<section aria-label="En ligne" style="position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; padding: 20px 24px 28px; border-radius: 24px 24px 0 0; background: {c['surface']}; color: {c['texte']}; box-shadow: {c['grande']}; animation: monte .26s cubic-bezier(.2,.8,.3,1)">
<div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px">
<h2 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -.04em">En ligne</h2>
<button type="button" onClick="{{{{ basculer }}}}" aria-label="Fermer" style="width: 44px; height: 44px; padding: 0; border-radius: 50%; background: {c['creux']}; color: {c['texte']}; display: grid; place-items: center"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
</div>
<div style="display: flex; flex-direction: column">
<sc-for list="{{{{ gens }}}}" as="g" hint-placeholder-count="4">
<div style="display: flex; align-items: center; gap: 16px; min-height: 76px">
{tete('{{ g.tete }}',52,15,c['surface'],c)}
<div style="flex: 1; min-width: 0"><div style="font-weight: 600">{{{{ g.nom }}}}</div><sc-if value="{{{{ g.fait }}}}" hint-placeholder-val="{{{{ true }}}}"><div style="font-size: 14px; color: {c['doux']}">{{{{ g.fait }}}}</div></sc-if></div>
{boutons(c,'g')}
</div>
</sc-for>
</div>
<button type="button" style="display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 52px; margin-top: 12px; padding: 0 24px 3px; border-radius: 18px; font-weight: 600; background: {c['btn']}; color: {c['texte']}; box-shadow: inset 0 2px {c['filet']}, inset 0 -4px {c['bord']}, {c['ombre']}"><img src="{B['inviter']}" alt="" style="width: 40px; height: 40px; margin: -6px 0">Inviter des amis</button>
</section>
</sc-if>'''
    s=GENS+f'''
class Component extends DCLogic {{
  constructor(p) {{ super(p); this.state = {{ ouvert: {'true' if ouvert else 'false'}, fait: {{}} }}; }}
{COMMUN}
  renderVals() {{
    return {{ ouvert: this.state.ouvert, basculer: () => this.setState({{ ouvert: !this.state.ouvert }}), gens: GENS.slice(0, 4).map((g) => this.personne(g)) }};
  }}
}}'''
    return page(titre,390,844,corps,s,'@keyframes monte{from{transform:translateY(100%)}}\n').replace('@@R@@',f"background: {c['fond']}; color: {c['texte']}")
def ordi(titre,c,fond,choisi,arrive):
    corps=f'''<img src="{fond}" alt="L'accueil du site sur ordinateur" style="position: absolute; inset: 0; width: 1280px; height: 800px">
<section aria-label="En ligne" style="position: absolute; left: 32px; bottom: 176px; width: 200px">
<h2 style="margin: 0 0 10px; font-size: 14px; font-weight: 600; color: {c['doux']}">En ligne</h2>
<div style="display: grid; grid-template-columns: repeat(4, 44px); gap: 12px 8px">
<sc-for list="{{{{ gens }}}}" as="g" hint-placeholder-count="4">
<button type="button" onClick="{{{{ g.choisir }}}}" aria-label="{{{{ g.nom }}}}" aria-expanded="{{{{ g.ouvert }}}}" style="width: 44px; height: 44px; padding: 0; border-radius: 50%; background: none; box-shadow: {{{{ g.anneau }}}}; animation: {{{{ g.entree }}}}">{tete('{{ g.tete }}',44,13,c['carte'],c)}</button>
</sc-for>
</div>
</section>
<sc-if value="{{{{ ouvert }}}}" hint-placeholder-val="{{{{ {'true' if choisi else 'false'} }}}}">
<section aria-label="{{{{ p.nom }}}}" style="position: absolute; left: 262px; bottom: 164px; width: 312px; box-sizing: border-box; padding: 20px; border-radius: 24px; background: {c['surface']}; color: {c['texte']}; box-shadow: {c['grande']}; display: flex; flex-direction: column; gap: 16px">
<div style="display: flex; align-items: center; gap: 16px">
{tete('{{ p.tete }}',64,18,c['surface'],c)}
<div style="flex: 1; min-width: 0"><div style="font-size: 17px; font-weight: 600; letter-spacing: -.015em">{{{{ p.nom }}}}</div><sc-if value="{{{{ p.fait }}}}" hint-placeholder-val="{{{{ true }}}}"><div style="font-size: 14px; color: {c['doux']}">{{{{ p.fait }}}}</div></sc-if></div>
<button type="button" onClick="{{{{ fermer }}}}" aria-label="Fermer" style="align-self: flex-start; flex: none; width: 44px; height: 44px; margin: -8px -8px 0 0; padding: 0; border-radius: 50%; background: none; color: {c['doux']}; display: grid; place-items: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>
</div>
{boutons(c,'p','width: 100%;')}
</section>
</sc-if>'''
    s=GENS+f'''
class Component extends DCLogic {{
  constructor(p) {{ super(p); this.state = {{ choisi: {json.dumps(choisi)}, fait: {{}}, n: {4 if arrive else 5} }}; }}
  componentDidMount() {{ if (this.state.n < 5) this.minuterie = setTimeout(() => this.setState({{ n: 5 }}), 2500); }}
  componentWillUnmount() {{ clearTimeout(this.minuterie); }}
{COMMUN}
  renderVals() {{
    const c = this.state.choisi;
    const p = GENS.find((g) => g.id === c) || GENS[0];
    return {{ ouvert: !!c, p: this.personne(p), fermer: () => this.setState({{ choisi: null }}),
      gens: GENS.slice(0, this.state.n).map((g, i) => ({{ ...g, ouvert: g.id === c, anneau: g.id === c ? '0 0 0 3px {c['or_']}' : 'none',
        entree: i === 4 ? 'arrive .5s cubic-bezier(.3,1.6,.5,1)' : 'none', choisir: () => this.setState({{ choisi: g.id === c ? null : g.id }}) }})) }};
  }}
}}'''
    return page(titre,1280,800,corps,s,'@keyframes arrive{from{transform:translateY(14px) scale(.2)}}\n').replace('@@R@@',f"background: {c['fond']}; color: {c['texte']}")
VIDE='class Component extends DCLogic {\n  renderVals() { return {}; }\n}'
def rond(img,plus,leg):
    c=C
    return f'''<div style="display: flex; flex-direction: column; align-items: center; gap: 18px; width: 128px"><div style="position: relative; width: 88px; height: 88px; border-radius: 50%; background: {c['carte']}; box-shadow: inset 0 3px #fff, inset 0 -5px {c['bord']}, {c['ombre']}">{img}{plus}</div><div style="font-size: 16px; text-align: center">{leg}</div></div>'''
def pt(s): return f'<img src="{s}" alt="" style="position: absolute; left: -12.5%; top: -12.5%; width: 125%; height: 125%; object-fit: contain">'
V=C['vert']
det=f'''<div style="display: grid; grid-template-columns: 500px 640px; gap: 40px; padding: 40px; box-sizing: border-box; height: 100%">
<section style="display: flex; flex-direction: column; justify-content: space-between">
<h2 style="margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -.04em">Le bouton du téléphone</h2>
<div style="display: flex; justify-content: space-between; padding: 0 8px 8px">
{rond(f'<img src="{B["inviter"]}" alt="" style="position: absolute; left: 14px; top: 14px; width: 60px; height: 60px">','','Personne')}
{rond(pt(B['gorille']),f'<span style="position: absolute; right: -2px; bottom: -2px; width: 26px; height: 26px; border-radius: 50%; background: {V}; box-shadow: 0 0 0 5px {C["fond"]}"></span>','Une personne')}
{rond(pt(B['gorille']),f'<span style="position: absolute; right: -4px; bottom: -8px; min-width: 38px; height: 38px; border-radius: 19px; background: {V}; color: #06210f; font-size: 24px; font-weight: 600; line-height: 38px; text-align: center; box-shadow: 0 0 0 4px {C["fond"]}">4</span>','Plusieurs')}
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
'Ordi':ordi('Accueil, ordinateur',C,B['ol'],None,True),'Ordi-fiche':ordi('Une tête touchée, ordinateur',C,B['ol'],'gorille',False),'Ordi-sombre':ordi('Une tête touchée, ordinateur, sombre',D,B['od'],'chat',False),
'De-pres':page('De près',1260,320,det,VIDE).replace('@@R@@',f"background: {C['fond']}; color: {C['texte']}")}
for k,v in F.items(): open(f'{SORTIE}/{k}.dc.html','w').write(v)
b={}
def pos(k,x,y,w,h,t,i=False): b[k+'.dc.html']={'x':x,'y':y,'w':w,'h':h,'title':t,**({'is_interactive':True} if i else {})}
pos('Main',0,0,390,844,'Accueil : touche la tête du Gorille',True);pos('Tel-liste',470,0,390,844,'La liste',True);pos('Tel-sombre',940,0,390,844,'La liste, en sombre',True);pos('Reglages',1410,0,390,844,'Réglages : se cacher')
y=844+120+280
pos('Ordi',0,y,1280,800,'Accueil : touche une tête',True);pos('Ordi-fiche',1360,y,1280,800,'Une tête touchée',True);pos('Ordi-sombre',2720,y,1280,800,'En sombre',True)
y2=y+800+400
pos('De-pres',0,y2,1260,320,'De près')
json.dump({'v':3,'createdOnFiles':{'v':1,'at':datetime.datetime.now(datetime.UTC).strftime('%Y-%m-%dT%H:%M:%SZ')},'title':'Qui est en ligne','launch':{'view':'canvas'},'pages':[],'boards':b,'order':list(b),'notes':{'t1':{'x':0,'y':-240,'text':'Téléphone','kind':'title1','maxW':1800},'t2':{'x':0,'y':y-240,'text':'Ordinateur','kind':'title1','maxW':3900},'t3':{'x':0,'y':y2-240,'text':'De près','kind':'title1','maxW':1260}},'designSystems':[]},open(f'{SORTIE}/canvas.json','w'),ensure_ascii=False,indent=1)
