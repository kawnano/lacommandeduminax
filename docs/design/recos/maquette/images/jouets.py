"""Les trois jouets 3D de Recos (menu, resto, vêtement), avec l'atelier des affiches : python3 jouets.py <recos, burger ou tshirt> → /tmp/<nom>.png."""
import sys,math,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../affiches-jeux/atelier'))
from studio import *
quoi=sys.argv[1]
s=scene((.92,.94,1),.55)
def arrondi(w,h,r,n=10):
    p=[]
    for cx,cy,a in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        p+=[(cx+r*math.cos(math.radians(a+90*i/n)),cy+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
    return p
def coeur(t):
    P=[]
    for i in range(64):
        a=2*math.pi*i/64;P.append((t*16*math.sin(a)**3/16,t*(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))/16+.1*t))
    return P[2:31]+P[34:63]
def doux(P,n=3,k=.22):
    for _ in range(n):
        Q=[]
        for i in range(len(P)):
            a,b=P[i],P[(i+1)%len(P)];Q+=[(a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])),(b[0]+k*(a[0]-b[0]),b[1]+k*(a[1]-b[1]))]
        P=Q
    return P
if quoi=='recos':
    p=arrondi(2.5,1.9,.62)
    # la pointe, en bas à gauche
    k=next(i for i,(x,y) in enumerate(p) if y<=-.949 and x>-1.0)
    p=p[:k]+[(-.62,-.95),(-.86,-1.5),(-.02,-.95)]+p[k:]
    p=[q for i,q in enumerate(p) if not(q[1]<=-.949 and -.62<q[0]<-.02)]
    T=(82,0,-24)
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e)
    a=forme(p,.72,matiere('#ffc62e',.3,vernis=.5),tourne=(90,0,0),bord=.17)
    c=forme(doux(coeur(.6),3),.34,matiere('#d92a1c',.25,vernis=.7),ou=(0,-.42,0),tourne=(90,0,0),bord=.1)
    for o in(a,c):o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in(-6,-5,-24)])
    camera((0,-9,1.3),(0,0,-.17),88)
if quoi in('jaime','nul','signet','bulle'):              # les réactions
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e);L=[]
    if quoi=='jaime':
        L.append(forme(doux(coeur(1.25),3),.8,matiere('#e8291f',.22,vernis=.8),tourne=(90,0,0),bord=.24))
    if quoi=='nul':                                          # une tomate, comme au théâtre
        L.append(sphere(1.12,matiere('#e23a1e',.22,vernis=.8),(0,0,-.08),taille=(1.08,1.08,.92)))
        v=matiere('#3f9a3a',.45)
        for k in range(6):
            a=k*math.pi/3+.3;L.append(sphere(.5,v,(.42*math.cos(a),.42*math.sin(a),.93),(18*math.sin(a),-18*math.cos(a),math.degrees(a)),(1,.34,.16)))
        L.append(tube([(0,0,.9),(.03,0,1.15),(.16,0,1.38)],.075,v,lisse=True))
    if quoi=='signet':
        L.append(forme(doux([(-.72,1.2),(.72,1.2),(.72,-1.2),(0,-.62),(-.72,-1.2)],3,.16),.5,matiere('#2f8df0',.25,vernis=.7),tourne=(90,0,0),bord=.14))
        L.append(forme([(.36*math.cos(math.radians(90+36*i))*(1 if i%2==0 else .5),.36*math.sin(math.radians(90+36*i))*(1 if i%2==0 else .5)) for i in range(10)],.16,matiere('#ffd23c',.3,vernis=.5),ou=(0,-.3,.36),tourne=(90,0,0),bord=.05))
    if quoi=='bulle':
        p=arrondi(2.4,1.8,.62);k=next(i for i,(x,y) in enumerate(p) if y<=-.899 and x>-1.0)
        p=p[:k]+[(-.55,-.9),(-.8,-1.42),(0,-.9)]+p[k:]
        L.append(forme([q for i,q in enumerate(p) if not(q[1]<=-.899 and -.55<q[0]<0)],.7,matiere('#fff6e2',.3,vernis=.5),ou=(0,0,.15),tourne=(90,0,0),bord=.17))
        for x in(-.6,0,.6):L.append(sphere(.17,'#3a2f45',(x,-.4,.15)))
    for o in L:o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in((14,0,0) if quoi=='nul' else (-6,-7 if quoi!='bulle' else -4,-20))])
    camera((0,-9,.4),(0,0,0),92)
if quoi=='de':                                               # le tirage au sort
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e)
    L=[boite((1.9,1.9,1.9),matiere('#fff3dc',.25,vernis=.7),(0,0,0),(0,0,0),.34)];n=matiere('#d92a1c',.3,vernis=.5)
    k=.5
    for x,z in((-k,k),(k,k),(0,0),(-k,-k),(k,-k)):L.append(sphere(.2,n,(x,-.93,z),(0,0,0),(1,.45,1)))
    for y,z in((-k,k),(0,0),(k,-k)):L.append(sphere(.2,n,(.93,y,z),(0,0,0),(.45,1,1)))
    for x,y in((-k,-k),(k,k)):L.append(sphere(.2,n,(x,y,.93),(0,0,0),(1,1,.45)))
    for o in L:o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in(24,-12,-32)])
    camera((0,-9,.6),(0,0,0),88)
if quoi in('film','tele','disque','livre'):                # les genres, pour trier
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e);L=[]
    if quoi=='film':                                         # un cornet de pop-corn
        import random;random.seed(3)
        r=matiere('#e2281c',.35,vernis=.4);b=matiere('#fff4e0',.4,vernis=.3);n=16
        for i in range(n):                                   # le cornet, bande par bande
            a0,a1=2*math.pi*i/n,2*math.pi*(i+1)/n
            P=[(q*math.cos(a),q*math.sin(a),z) for q,z in((.72,-1.25),(1.02,.35)) for a in(a0,a1)]
            m=bpy.data.meshes.new('b');m.from_pydata(P,[],[(0,1,3,2)]);o=bpy.data.objects.new('b',m);bpy.context.scene.collection.objects.link(o)
            o.data.materials.append(r if i%2 else b);d=o.modifiers.new('e','SOLIDIFY');d.thickness=.09;L.append(o)
        L.append(cylindre(.95,.1,b,(0,0,.2)))
        for i in range(46):
            a=random.random()*6.28;q=.95*math.sqrt(random.random());z=.42+.62*(1-(q/1.05)**2)+random.random()*.08
            c=matiere(random.choice(['#fff0c0','#ffe08a','#fff7de']),.5)
            for k in range(3):L.append(sphere(.17+.05*random.random(),c,(q*math.cos(a)+random.uniform(-.1,.1),q*math.sin(a)+random.uniform(-.1,.1),z+random.uniform(-.07,.07))))
        T=(16,0,-14)
    if quoi=='tele':                                         # le poste du salon
        o_=matiere('#ee7a24',.3,vernis=.6)
        L.append(forme(arrondi(2.6,2.0,.42),.95,o_,ou=(0,0,-.1),tourne=(90,0,0),bord=.14))
        L.append(forme(arrondi(1.75,1.42,.3),.16,matiere('#fff0d8',.3),ou=(-.27,-.52,-.1),tourne=(90,0,0),bord=.05))
        L.append(forme(arrondi(1.5,1.18,.24),.16,matiere('#4a35c9',.12,vernis=1),ou=(-.27,-.6,-.1),tourne=(90,0,0),bord=.06))
        for z in(.35,-.12):L.append(sphere(.17,matiere('#fff0d8',.3),(.95,-.55,z)))
        for x in(-1,1):L.append(tube([(0,0,.85),(x*.62,0,1.55)],.045,matiere('#c9ced6',.25)));L.append(sphere(.11,matiere('#e2281c',.3),(x*.62,0,1.55)));L.append(tube([(x*.75,0,-1.0),(x*.9,0,-1.42)],.09,matiere('#7a4322',.5)))
        T=(-4,-3,-24)
    if quoi=='disque':
        noir=matiere('#1d2230',.22,vernis=.8)
        L.append(cylindre(1.4,.14,noir,(0,0,0),bord=.05))
        for q in(1.22,1.05,.88,.71):L.append(tube([(q*math.cos(2*math.pi*i/90),q*math.sin(2*math.pi*i/90),.07) for i in range(90)],.02,matiere('#4a5268',.3),ferme=True))
        L.append(cylindre(.52,.18,matiere('#ffc62e',.35,vernis=.4),(0,0,.01),bord=.03));L.append(cylindre(.1,.24,matiere('#fff6e2',.4),(0,0,.01)))
        T=(68,0,-26)
    if quoi=='livre':
        L.append(forme(arrondi(1.75,2.4,.16),.62,matiere('#2f9d6b',.35,vernis=.5),tourne=(90,0,0),bord=.07))
        L.append(boite((1.7,.46,2.2),matiere('#fff4dc',.6),(.1,0,0),(0,0,0),.03))
        L.append(forme([(.34*math.cos(math.radians(90+36*i))*(1 if i%2==0 else .5),.34*math.sin(math.radians(90+36*i))*(1 if i%2==0 else .5)) for i in range(10)],.1,matiere('#ffd23c',.3,vernis=.5),ou=(.06,-.34,.3),tourne=(90,0,0),bord=.03))
        L.append(forme(arrondi(1.0,.16,.07),.1,matiere('#ffd23c',.3),ou=(.06,-.34,-.45),tourne=(90,0,0),bord=.03))
        L.append(boite((.13,.66,2.4),matiere('#227a52',.4),(-.8,0,0),(0,0,0),.05))
        T=(-6,-6,-28)
    for o in L:o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in T])
    if quoi=='tele':e.scale=(.93,)*3;e.location.z=-.12
    camera((0,-9,.5),(0,0,-.03),96)
if quoi in('lieu','lien'):                                 # où trouver un resto ou un vêtement
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e);L=[]
    if quoi=='lieu':                                         # une épingle de carte
        P=[(.98*math.cos(math.radians(a)),.42+.98*math.sin(math.radians(a))) for a in range(-28,209,6)]+[(-.4,-.72),(0,-1.42),(.4,-.72)]
        L.append(forme(doux(P,3,.2),.72,matiere('#12a594',.24,vernis=.8),tourne=(90,0,0),bord=.22))
        L.append(sphere(.43,matiere('#fff6e2',.3,vernis=.5),(0,-.36,.42),taille=(1,.42,1)))
        T=(-6,-6,-20)
    if quoi=='lien':                                         # deux maillons
        def maillon(x,z,m,plat):
            l,r=.42,.52;P=[]
            for i in range(20):a=math.pi*(i/19-.5);P.append((l+r*math.cos(a),r*math.sin(a)))
            for i in range(20):a=math.pi*(i/19+.5);P.append((-l+r*math.cos(a),r*math.sin(a)))
            return tube([(x+u,0,z+v) if plat else (x+u,v,z) for u,v in P],.21,m,ferme=True)
        L+=[maillon(-.62,0,matiere('#7b4df0',.24,vernis=.8),True),maillon(.62,0,matiere('#ffc62e',.26,vernis=.7),False)]
        T=(24,-36,-12)
    for o in L:o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in T])
    camera((0,-9,.4),(0,0,0 if quoi=='lien' else -.02),92)
if quoi=='eclat':                                          # la tomate écrasée sur l'affiche, vue de face
    import random;random.seed(11);r=matiere('#d9240f',.12,vernis=1);n=15;P=[]
    for k in range(n):                                     # des langues de jus, longues et courtes, autour d'une flaque
        a=2*math.pi*(k+random.uniform(-.22,.22))/n;l=random.uniform(1.35,2.15) if k%2 else random.uniform(1.0,1.35);d=2*math.pi/n
        for t,q in((-.42,.78),(-.13,l*.8),(-.1,l),(.1,l),(.13,l*.8)):P.append((q*math.cos(a+t*d),q*math.sin(a+t*d)))
        if k%2:                                            # la goutte partie devant
            q=l+random.uniform(.2,.42);sphere(random.uniform(.08,.17),r,(q*math.cos(a),-.02,q*math.sin(a)),taille=(1,.5,1))
    forme(doux(P,4,.25),.34,r,tourne=(90,0,0),bord=.16)
    forme(doux([(q*.62*math.cos(a),q*.62*math.sin(a)) for a,q in((2*math.pi*i/11,random.uniform(.8,1.15)) for i in range(11))],3,.25),.3,matiere('#f0452a',.16,vernis=1),ou=(-.05,-.14,.03),tourne=(90,0,0),bord=.14)
    for i in range(17):                                    # les pépins
        a,q=random.random()*6.28,random.uniform(.15,.95);sphere(.075,matiere('#ffd98a',.3,vernis=.6),(q*math.cos(a),-.31 if q<.6 else -.2,q*math.sin(a)),(0,math.degrees(a),0),(1.5,.6,.8))
    v=matiere('#3f9a3a',.45)                               # la queue, au milieu
    for k in range(5):
        a=k*2*math.pi/5+.4;sphere(.42,v,(.1+.3*math.cos(a),-.36,.08+.3*math.sin(a)),(0,-math.degrees(a),0),(1,.16,.3))
    camera((0,-9,0),(0,0,0),62)
if quoi=='bonplan':                                        # une étiquette de prix
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e);L=[]
    L.append(forme(doux([(-.86,-1.32),(.86,-1.32),(.86,.5),(.3,1.2),(-.3,1.2),(-.86,.5)],3,.16),.6,matiere('#ffc62e',.26,vernis=.7),tourne=(90,0,0),bord=.17))
    r=matiere('#e2281c',.26,vernis=.7)
    L.append(tube([(.2*math.cos(2*math.pi*i/40),-.33,.66+.2*math.sin(2*math.pi*i/40)) for i in range(40)],.075,matiere('#fff6e2',.3,vernis=.5),ferme=True))
    L.append(tube([(0,-.36,.66),(.1,-.5,1.2),(.6,-.1,1.62),(1.05,.1,1.3)],.06,r,lisse=True))
    for x,z in((-.36,-.08),(.36,-.78)):L.append(tube([(x+.17*math.cos(2*math.pi*i/40),-.36,z+.17*math.sin(2*math.pi*i/40)) for i in range(40)],.085,r,ferme=True))
    L.append(tube([(-.4,-.36,-.88),(.4,-.36,.02)],.095,r))
    for o in L:o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in(-6,-14,-20)])
    camera((0,-9,.4),(.03,0,.1),92)
if quoi=='plus':                                           # ajouter une reco
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e)
    def croix(b,l):return doux([(-l,b),(-l,-b),(-b,-b),(-b,-l),(b,-l),(b,-b),(l,-b),(l,b),(b,b),(b,l),(-b,l),(-b,b)],3,.24)
    # un jeton rouge et un plus doré aux branches fines : rouge et blanc, il ferait pharmacie
    L=[forme([(1.34*math.cos(math.pi*k/40),1.34*math.sin(math.pi*k/40)) for k in range(80)],.7,matiere('#e2281c',.24,vernis=.8),tourne=(90,0,0),bord=.24),forme(croix(.17,.9),.36,matiere('#ffd23c',.28,vernis=.6),ou=(0,-.4,0),tourne=(90,0,0),bord=.11)]
    for o in L:o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in(-8,-5,-20)])
    camera((0,-9,.4),(0,0,0),96)
if quoi in('lecture','cassette'):                          # écouter ou regarder ; une playlist à importer
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e);L=[]
    if quoi=='lecture':
        L.append(forme(doux([(-.95,1.22),(1.3,0),(-.95,-1.22)],3,.2),.7,matiere('#7b4df0',.24,vernis=.8),tourne=(90,0,0),bord=.22))
    if quoi=='cassette':
        L.append(forme(arrondi(2.7,1.75,.26),.55,matiere('#1fa8c9',.28,vernis=.7),tourne=(90,0,0),bord=.12))
        L.append(forme(arrondi(2.2,1.02,.2),.14,matiere('#fff6e2',.35,vernis=.4),ou=(0,-.31,.16),tourne=(90,0,0),bord=.05))
        L.append(forme(arrondi(1.55,.56,.27),.14,matiere('#ffc62e',.3,vernis=.5),ou=(0,-.41,.1),tourne=(90,0,0),bord=.05))
        for x in(-.46,.46):L.append(sphere(.2,matiere('#2a2140',.3),(x,-.5,.1),taille=(1,.45,1)))
        L.append(forme([(-.72,-.2),(.72,-.2),(.56,.16),(-.56,.16)],.16,matiere('#15788f',.35),ou=(0,-.32,-.66),tourne=(90,0,0),bord=.05))
    for o in L:o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in(-6,-6,-20)])
    camera((0,-9,.4),(0,0,0),92)
if quoi=='burger':
    pain=matiere('#dd8b38',.42,vernis=.25)
    tour([(0,-.85),(.95,-.85),(1.17,-.72),(1.2,-.55),(1.12,-.42),(0,-.42)],pain,bord=.05)
    cylindre(1.2,.3,matiere('#5a2c17',.7,grain=.5),(0,0,-.26),bord=.13)
    f=boite((1.95,1.95,.1),matiere('#ffbe22',.3),(0,0,-.06),(0,0,40),.04)
    salade=[( (1.24+.09*math.sin(9*a))*math.cos(a),(1.24+.09*math.sin(9*a))*math.sin(a),.06+.05*math.sin(9*a+1)) for a in[2*math.pi*i/120 for i in range(120)]]
    tube(salade,.1,matiere('#57ab3a',.45),ferme=True);cylindre(1.2,.12,'#57ab3a',(0,0,.05))
    cylindre(1.12,.15,matiere('#d8321f',.3),(0,0,.17),bord=.06)
    tour([(1.1,.25),(1.22,.32),(1.25,.48),(1.16,.75),(.93,1.0),(.58,1.17),(.25,1.23),(0,1.24)],pain)
    cylindre(1.1,.05,pain,(0,0,.27))
    import random;random.seed(4)
    g=matiere('#fff0cc',.5)
    for i in range(26):
        a=random.random()*6.28;r=.95*math.sqrt(random.random());z=.75+.5*math.sqrt(max(0,1-(r/1.22)**2))-.02*r
        sphere(.07,g,(r*math.cos(a),r*math.sin(a),z-.02),(0,0,random.random()*180),(1.4,.8,.7))
    camera((1.2,-9,3.4),(0,0,.17),86)
if quoi=='tshirt':
    P=[(-.42,1.05),(-.85,.95),(-1.55,.35),(-1.12,-.12),(-.8,.12),(-.8,-1.2),(.8,-1.2),(.8,.12),(1.12,-.12),(1.55,.35),(.85,.95),(.42,1.05)]
    col=[(.42*math.cos(a),1.05+.36*math.sin(a)) for a in[-math.pi*i/14 for i in range(1,14)]]
    e=bpy.data.objects.new('axe',None);bpy.context.scene.collection.objects.link(e)
    a=forme(doux(P+col,3,.25),.6,matiere('#1f86d8',.5),bord=.16)
    b=tube([(.5*math.cos(t),-.27,1.12+.5*math.sin(t)) for t in[-math.pi*i/20 for i in range(21)]],.075,matiere('#f7f2e4',.5))
    c=forme([(.42*math.cos(math.radians(90+36*i))*(1 if i%2==0 else .45),.42*math.sin(math.radians(90+36*i))*(1 if i%2==0 else .45)) for i in range(10)],.18,matiere('#ffc62e',.3,vernis=.4),ou=(0,-.36,-.1),bord=.05)
    for o in(a,b,c):o.parent=e
    e.rotation_euler=Euler([math.radians(v) for v in(-6,0,-22)])
    camera((0,-9,1.2),(0,0,0),84)
zone((-4,-6,6),(0,0,0),520,'#fff6e6',4);zone((5,-4,2),(0,0,0),130,'#dfeaff',4);zone((0,5,5),(0,0,0),260,'#ffffff',3)
r=s.render;r.film_transparent=True;r.resolution_x=r.resolution_y=768 if quoi=='eclat' else 384;r.resolution_percentage=100
bpy.context.scene.camera.data.sensor_width=36
s.cycles.samples=40;s.cycles.use_denoising=True;r.threads_mode='FIXED';r.threads=2
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA'
r.filepath=f'/tmp/{quoi}.png';bpy.ops.render.render(write_still=True)
