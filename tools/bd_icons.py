# Break of Dawn icons from Clint's own pixel art (12/18): pointer hand, horns hand, horns-on-base, window with star flower.
# Writes assets/img/bd-icons.js: one atlas, 4 cells side by side, each square; R = whole-shape field, G = white-fill field
# (.5 = edge, + inside; 1 cell texel = 1/(2*SPREAD)). Fields stay razor sharp at any size (alpha-tested with fwidth AA).
from PIL import Image
import numpy as np, base64, io
from scipy import ndimage as nd
SRC = '/mnt/project-files/reel-engine/breakofdawn/icons/'
NAMES = ['pointer', 'horns', 'horns_base', 'window_star']
C, SPREAD = 512, 10.   # cell size in texels; field reach in texels either side of an edge
def classes(f):
    im = Image.open(SRC + f + '.png'); a = np.array(im.convert('L')).astype(int); dark = a < 110
    if im.mode == 'RGBA':   # transparent backdrop: the alpha is the shape
        shape = np.array(im)[..., 3] >= 128; fill = shape & ~dark
        return nd.binary_opening(shape, iterations=2), nd.binary_opening(fill, iterations=2) & shape
    border = np.concatenate([dark[0], dark[-1], dark[:, 0], dark[:, -1]]).mean() > .5   # black backdrop (window) vs light/checker
    bgc = dark if border else ~dark
    lab, _ = nd.label(bgc); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge)); shape = ~bg; fill = shape & ~dark
    shape = nd.binary_opening(shape, iterations=2); fill = nd.binary_opening(fill, iterations=2) & shape
    return shape, fill
def sdf(m): return nd.distance_transform_edt(~m) - nd.distance_transform_edt(m)
atlas = np.zeros((C, C * len(NAMES), 4), np.uint8); atlas[..., 3] = 255
for i, f in enumerate(NAMES):
    shape, fill = classes(f); ys, xs = np.where(shape); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    side = int(max(y1 - y0, x1 - x0) / .94); cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
    def crop(m):
        out = np.zeros((side, side), bool); oy, ox = cy - side // 2, cx - side // 2
        sy0, sx0 = max(0, oy), max(0, ox); sy1, sx1 = min(m.shape[0], oy + side), min(m.shape[1], ox + side)
        out[sy0 - oy:sy1 - oy, sx0 - ox:sx1 - ox] = m[sy0:sy1, sx0:sx1]; return out
    k = side / C   # source px per atlas texel
    for ch, m in enumerate([crop(shape), crop(fill)]):
        d = sdf(m) / k   # in atlas texels
        e = np.clip(.5 - d / (2 * SPREAD), 0, 1)
        atlas[:, i * C:(i + 1) * C, ch] = np.array(Image.fromarray((e * 65535).astype(np.uint16)).resize((C, C), Image.BILINEAR) if False else Image.fromarray(e.astype(np.float32)).resize((C, C), Image.BOX)).clip(0, 1) * 255
    Image.fromarray(atlas[:, i * C:(i + 1) * C, :3]).save('/tmp/icons/' + f + '_field.png')
b = io.BytesIO(); Image.fromarray(atlas, 'RGBA').save(b, 'PNG', optimize=True)
url = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
open('assets/img/bd-icons.js', 'w').write("// Break of Dawn icons, Clint's own pixel art (12/18). Built by tools/bd_icons.py.\n"
  f"// atlas {C * len(NAMES)}x{C}: cells {NAMES}; R = shape field, G = white-fill field, .5 = edge, spread {SPREAD} texels.\n"
  f"export const BD_ICONS = {{ cells: {NAMES!r}, spread: {SPREAD}, cell: {C}, atlas: \"{url}\" }};\n".replace("'", '"'))
print(len(url) // 1024, 'KB')
