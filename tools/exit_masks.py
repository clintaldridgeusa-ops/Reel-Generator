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
