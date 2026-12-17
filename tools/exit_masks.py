# eXit masks from Clint's own art (cleared 12/16): letter fields for Sortof Yes / Vague Unit, and the concentric figure's silhouette
# as a signed distance field over the whole frame (exSpiral rings ride its offset curves). Writes assets/img/exit-masks.js.
from PIL import Image
import numpy as np, base64, io, json
from scipy import ndimage as nd
R='/mnt/project-files/reel-engine/'
def letters(img, keep):
    """img: bool mask of light ink. Drop the sticker's outer border (largest bbox component) and specks; keep the letters."""
    lab,n=nd.label(img); objs=nd.find_objects(lab); areas=nd.sum(img,lab,range(1,n+1))
    boxes=[(o[0].stop-o[0].start)*(o[1].stop-o[1].start) for o in objs]; big=int(np.argmax(boxes))+1
    out=np.zeros_like(img)
    for i in range(1,n+1):
        if i!=big and areas[i-1]>keep: out|=lab==i
    return out
def fit(m, W, H, pad=.06):
    ys,xs=np.where(m); m=m[ys.min():ys.max()+1, xs.min():xs.max()+1]
    s=min(W*(1-2*pad)/m.shape[1], H*(1-2*pad)/m.shape[0]); w,h=int(m.shape[1]*s),int(m.shape[0]*s)
    im=Image.fromarray((m*255).astype(np.uint8)).resize((w,h),Image.LANCZOS); c=Image.new('L',(W,H),0); c.paste(im,((W-w)//2,(H-h)//2)); return np.array(c)>127
def sdf(m, px):   # signed distance in pixels (+ outside)
    return nd.distance_transform_edt(~m)-nd.distance_transform_edt(m)
def url(im, fmt='PNG'):
    b=io.BytesIO(); im.save(b,fmt,optimize=True); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
# Sortof Yes: the sticker wordmark on his collage cover (cream letters, black line, cream border)
a=np.array(Image.open(R+'exit-refs/r2_src_04.png').convert('RGB')).astype(int)[150:540, 60:890]
cream=(a.min(-1)>150)&((a.max(-1)-a.min(-1))<70)
cream=nd.binary_opening(nd.binary_closing(cream,iterations=2),iterations=1)
soy=letters(cream,1500)
# Vague Unit: the clean sticker (white letters, black line, white border on black)
v=np.array(Image.open(R+'exit-review/refs/logo_vague_unit.png').convert('L'))>128
vu=letters(v,400)
W,H=1024,512; S=fit(soy,W,H); V=fit(vu,W,H)
Image.fromarray((S*255).astype(np.uint8)).save('/tmp/masks/soy.png'); Image.fromarray((V*255).astype(np.uint8)).save('/tmp/masks/vu.png')
# letter fields: R = Sortof Yes, G = Vague Unit; .5 at the edge, 1 px of field = 1/96 (reaches ~48 px either side)
enc=lambda d: np.clip(.5-d/96.,0,1)
logo=np.dstack([enc(sdf(S,1)),enc(sdf(V,1)),np.zeros((H,W)),np.ones((H,W))])
Image.fromarray((logo*255).astype(np.uint8),'RGBA').save('/tmp/masks/logos.png')
# figure: the innermost region of his concentric figure sticker (the white human shape)
f=np.array(Image.open(R+'exit-refs/r2_13.png').convert('RGBA')).astype(int)
wht=(f[...,:3].mean(-1)>128)&(f[...,3]>128); lab,n=nd.label(wht)
cy,cx=int(f.shape[0]*.47),f.shape[1]//2
fig=lab==lab[cy,cx]
if fig.sum()>wht.sum()*.5: raise SystemExit('figure pick failed')
fig=nd.binary_fill_holes(fig)
# place it over the frame (aspect 480:216): figure .62 of the height, centred; field in frame-height units
FW,FH=1024,461; ys,xs=np.where(fig); fig=fig[ys.min():ys.max()+1, xs.min():xs.max()+1]
s=FH*.62/fig.shape[0]; w,h=int(fig.shape[1]*s),int(fig.shape[0]*s)
im=Image.fromarray((fig*255).astype(np.uint8)).resize((w,h),Image.LANCZOS); c=Image.new('L',(FW,FH),0); c.paste(im,((FW-w)//2,(FH-h)//2)); F=np.array(c)>127
Image.fromarray((F*255).astype(np.uint8)).save('/tmp/masks/fig.png')
d=sdf(F,1)/FH            # frame-height units, + outside
e=np.clip((d+.25)/1.75,0,1)*65535; e=e.astype(np.uint32)
fd=np.dstack([e>>8,e&255,np.zeros_like(e),np.full_like(e,255)]).astype(np.uint8)
Image.fromarray(fd,'RGBA').save('/tmp/masks/figsdf.png')
js='// eXit masks from Clint\'s own art (cleared 12/16). Built by tools/exit_masks.py.\n// logos: R = Sortof Yes letters, G = Vague Unit letters, as fields (.5 = edge, +1/96 per px inside). figsdf: his figure\'s signed distance over the frame,\n// d = ((R*256+G)/65535)*1.75-.25 in frame heights (+ outside), frame 1024x461 = 480:216, figure .62 tall, centred.\nexport const MASKS = '+json.dumps({'logos':url(Image.open('/tmp/masks/logos.png')),'figsdf':url(Image.open('/tmp/masks/figsdf.png'))})+';\n'
open('/home/user/reel-generator/assets/img/exit-masks.js','w').write(js); print('ok',len(js))
# letter outlines for the Cycles lazy-susan film (tools/blender/exit.py ex_spin): smooth contours of each wordmark's distance field,
# in units of the logo height (x centred, y up). Even-odd fill gives the counters.
import contourpy
def outlines(m):
    d=nd.gaussian_filter(sdf(m,1),1.2); g=contourpy.contour_generator(z=d, line_type='Separate'); H=m.shape[0]; out=[]
    for ln in g.lines(0.):
        if len(ln)<12: continue
        ln=ln[::2]; out.append([[round((x-m.shape[1]/2)/H*2,4), round((H/2-y)/H*2,4)] for x,y in ln])   # logo box height = 2 units
    return out
json.dump({'soy':outlines(S),'vu':outlines(V)}, open('/home/user/reel-generator/tools/blender/exit_logos.json','w'))
print('outlines ok')
# fighi (round 4, Clint: "the dude is low res"): the same figure as a tight, sharp field for the chrome shading. Built from the soft
# source (upscaled before thresholding, so the edge is smooth), 1024 texels tall over the figure's .62 frame height, +-.02 margin.
# d = ((R*256+G)/65535)*.16-.08 in frame heights (+ outside); box = figure bbox + margin, centred on the frame.
soft=np.where(f[...,3]>128, f[...,:3].mean(-1), 0.).astype(np.float32)
soft=np.where(lab>0, np.where(nd.binary_fill_holes(lab==lab[cy,cx]), soft, 0), 0)
ys,xs=np.where(soft>128); soft=soft[ys.min()-8:ys.max()+9, xs.min()-8:xs.max()+9]
fh=(ys.max()-ys.min()+1); M=4; big=np.array(Image.fromarray(soft).resize((soft.shape[1]*M, soft.shape[0]*M), Image.BICUBIC))
big=nd.gaussian_filter(big, M*.6); Fb=nd.binary_fill_holes(big>128)
px=.62/(fh*M)                                   # frame heights per big pixel
db=nd.gaussian_filter(sdf(Fb,1), M*.5)*px
mh=.02; HH=1024; hb=.62+2*mh; sc=HH/hb          # texels per frame height
cyb,cxb=(np.array(np.where(Fb)).min(1)+np.array(np.where(Fb)).max(1))/2
WW=int(round((Fb.shape[1]*px+0)*sc*0+ (np.where(Fb)[1].max()-np.where(Fb)[1].min())*px*sc + 2*mh*sc)); WW+=WW%2
yy,xx=np.mgrid[0:HH,0:WW]; fy=cyb+((yy+.5)/sc-hb/2)/px; fx=cxb+((xx+.5)/sc-WW/sc/2)/px
dh=nd.map_coordinates(db,[fy,fx],order=1,mode='nearest')
e=(np.clip((dh+.08)/.16,0,1)*65535).astype(np.uint32)
Image.fromarray(np.dstack([e>>8,e&255,np.zeros_like(e),np.full_like(e,255)]).astype(np.uint8),'RGBA').save('/tmp/masks/fighi.png')
print('fighi', WW, HH, 'box w (frame h)', WW/sc, 'h', hb)
js=open('/home/user/reel-generator/assets/img/exit-masks.js').read().rstrip().rstrip(';')
import re
obj=json.loads(js.split('export const MASKS = ',1)[1]); obj['fighi']=url(Image.open('/tmp/masks/fighi.png')); obj['fighiBox']=[WW/sc, hb]
open('/home/user/reel-generator/assets/img/exit-masks.js','w').write(js.split('export const MASKS = ',1)[0]+'// fighi: sharp figure field, box fighiBox=[w,h] frame heights centred, d=((R*256+G)/65535)*.16-.08.\nexport const MASKS = '+json.dumps(obj)+';\n')
print('fighi ok')
# fighgt: a smooth inflated height for the chrome figure (same box as fighi). Normals from the raw distance field ridge-crease
# along each limb's centre line; a blurred pillow height gives clean tube-like chrome. h in 0..1, 16 bits in R/G.
ins=np.clip(-dh/.03,0,1); hg=np.sqrt(ins); hg=nd.gaussian_filter(hg,10)*(dh<.004); hg=hg/hg.max()
e=(np.clip(hg,0,1)*65535).astype(np.uint32)
Image.fromarray(np.dstack([e>>8,e&255,np.zeros_like(e),np.full_like(e,255)]).astype(np.uint8),'RGBA').save('/tmp/masks/fighgt.png')
js=open('/home/user/reel-generator/assets/img/exit-masks.js').read()
head,body=js.split('export const MASKS = ',1); obj=json.loads(body.rstrip().rstrip(';')); obj['fighgt']=url(Image.open('/tmp/masks/fighgt.png'))
open('/home/user/reel-generator/assets/img/exit-masks.js','w').write(head+'// fighgt: smooth pillow height for the chrome figure, same box as fighi, h=(R*256+G)/65535.\nexport const MASKS = '+json.dumps(obj)+';\n'); print('fighgt ok')
