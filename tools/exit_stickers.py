from PIL import Image, ImageDraw
import base64, io, numpy as np
src='/mnt/project-files/reel-engine/exit-refs/'
out={}
def cut(f, name, mw, bgc=(0,0,0,255)):
    im=Image.open(src+f).convert('RGBA'); bg=Image.new('RGBA',im.size,bgc); bg.alpha_composite(im); im=bg.convert('RGB')
    for c in [(0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)]:
        ImageDraw.floodfill(im,c,(255,0,255),thresh=60)
    a=np.array(im).astype(np.int32); mask=(a[...,0]==255)&(a[...,1]==0)&(a[...,2]==255)
    l=a.mean(-1)/255.
    cream=np.array([244,236,216]); ink=np.array([12,10,12])
    rgb=(ink+(cream-ink)*l[...,None]).astype(np.uint8)
    al=np.where(mask,0,255).astype(np.uint8)
    o=Image.fromarray(np.dstack([rgb,al]),'RGBA'); bb=o.getbbox(); o=o.crop(bb)
    s=min(1,mw/o.width); o=o.resize((int(o.width*s),int(o.height*s)),Image.LANCZOS)
    b=io.BytesIO(); o.save(b,'PNG',optimize=True); out[name]='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode(); print(name,o.size,len(b.getvalue()))
def plain(f,name,mw):
    o=Image.open(src+f).convert('RGB'); s=min(1,mw/o.width); o=o.resize((int(o.width*s),int(o.height*s)),Image.LANCZOS)
    b=io.BytesIO(); o.save(b,'JPEG',quality=88); out[name]='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode(); print(name,o.size,len(b.getvalue()))
cut('r2_11.png','wordUnit',720); cut('r2_12.png','wordApq',640); cut('r2_13.png','figure',420,(255,255,255,255)); cut('r2_14.png','flake',480); cut('r2_15.png','sigil',900,(255,255,255,255))
plain('r2_09.png','flourish',1600); plain('r2_10.png','flourishUnit',1100)
js='// eXit sticker kit: Clint\'s own brand art (Vague Unit / Sortof Yes; his, cleared 12/16). Die-cut, recoloured cream on ink. Built by tools/exit_stickers.py.\nexport const STICKERS = '+__import__('json').dumps(out)+';\n'
open('/home/user/reel-generator/assets/img/exit-stickers.js','w').write(js); print(len(js))
