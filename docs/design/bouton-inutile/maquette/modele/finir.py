import cv2,numpy as np
from PIL import Image
D='/home/user/lacommandeduminax/docs/design/bouton-inutile/maquette/objets/'
b=[]
for n in('haut','bas'):
    a=cv2.imread(n+'.png',cv2.IMREAD_UNCHANGED);al=a[...,3];c=a[...,:3].copy()
    plein=cv2.inpaint(c,((al<250)*255).astype(np.uint8),3,cv2.INPAINT_TELEA) if False else c
    d=cv2.fastNlMeansDenoisingColored(plein,None,5,8,5,15)
    im=Image.fromarray(np.dstack([d[...,::-1],al]));b.append(im)
x=[i.getbbox() for i in b];box=(min(i[0] for i in x),min(i[1] for i in x),max(i[2] for i in x),max(i[3] for i in x));print(box)
for im,n in zip(b,('haut','bas')):
    im=im.crop(box);im=im.resize((320,round(320*im.height/im.width)),Image.LANCZOS);print(im.size);im.save(D+f'bouton-{n}.webp',quality=88,method=6)
