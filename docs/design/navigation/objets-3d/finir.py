# python3 finir.py travail/<image>.png … : enlève le grain, recadre et range les images dans ../maquette (OpenCV et Pillow).
import cv2,sys,glob,os,numpy as np
from PIL import Image
M=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../maquette/')
def lire(f):
    a=cv2.imread(f,cv2.IMREAD_UNCHANGED); bgr,al=a[...,:3],a[...,3]
    k=(al>40).astype(np.float32); c=bgr.astype(np.float32)*k[...,None]; fond=bgr.astype(np.float32).copy(); reste=k<.5; q=k.copy()
    for t in (1.5,3,8,30,120):
        w=cv2.GaussianBlur(k,(0,0),t); v=cv2.GaussianBlur(c,(0,0),t); ok=reste&(w>.02); fond[ok]=(v/np.maximum(w,1e-4)[...,None])[ok]; reste&=~ok
    fond[reste]=128; fond=np.clip(fond,0,255).astype(np.uint8)
    d=cv2.fastNlMeansDenoisingColored(fond,None,H,H,5,13); fort=cv2.fastNlMeansDenoisingColored(cv2.medianBlur(fond,3),None,16,12,5,15)
    m=cv2.GaussianBlur(np.clip((125-cv2.GaussianBlur(fond,(0,0),3).max(2).astype(np.float32))/40,0,1),(0,0),1.5)[...,None]; d=(d*(1-m)+fort*m).astype(np.uint8)
    obj=((al>=215)|((al>0)&(bgr.max(2)>=45))).astype(np.uint8); obj=cv2.morphologyEx(obj,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); garde=cv2.dilate(obj,np.ones((3,3),np.uint8))>0
    lib=(~garde).astype(np.float32); f=cv2.GaussianBlur(al*lib,(0,0),6)/np.maximum(cv2.GaussianBlur(lib,(0,0),6),1e-3)
    al=np.where(garde,al,np.clip((f-14)*1.15,0,255)).astype(np.uint8)
    return Image.fromarray(np.dstack([d[...,::-1],al]))
H=6
for o in sys.argv[1:]:
    n=os.path.basename(o)[:-4]; im=lire(o)
    if n[0]=='n' and n[1] in '01b':
        nom={'n0':'nu','n1':'frime','nb':'neutre'}[n[:2]]+('' if n[:2]=='nb' else '-'+n[3:].replace('nu','rien'))
        im.resize((480,640),Image.LANCZOS).save(M+f'figurine/{nom}.webp',quality=84,method=6)
    else:
        im=im.crop(im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()); c=max(im.size)
        if n in('canard','cactus'): s=im; s.thumbnail((256,256),Image.LANCZOS)
        else:
            s=Image.new('RGBA',(c,c)); s.paste(im,((c-im.width)//2,(c-im.height)//2)); s=s.resize((224,224),Image.LANCZOS)
        s.save(M+f"objets/{n.replace('s-','')}.webp",quality=86,method=6)
