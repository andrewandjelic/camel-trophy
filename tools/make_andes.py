"""The mountains round the Abra del Acay, Salta, Argentina, as one sees them from the last bend below the pass: assets/andes.bin.
Reads AWS terrain tiles (terrarium PNG, zoom 13 near by and 11 far off, named t_<zoom>_<x>_<y>.png) from the folder given and lays a round net over them: AZ directions, RINGS circles from 40 m to 60 km, each 5.9 % larger than the last. int16, decimetres over 4901 m, circle by circle.
Directions count from +x of the game, which points to 230 degrees here (south-west), towards +z, 320 degrees. The middle of the net is the pass, x 200, z 59, y 56 in the game.
python tools/make_andes.py <folder with the tiles>"""
import glob, math, os, re, sys
import numpy as np
from PIL import Image
AZ, RINGS, FIRST, STEP, ZERO = 384, 126, 40.0, 1.0592, 4901.0
LAT, LON, EAST, NORTH, REAL = -24.437, -66.240, 61.0, 27.0, 4953.0      # the summit of the road, metres from that point, and how high the map says it is
tiles = {}
for f in glob.glob(os.path.join(sys.argv[1], 't_*.png')):
    z, x, y = map(int, re.findall(r't_(\d+)_(\d+)_(\d+)', f)[0]); a = np.asarray(Image.open(f).convert('RGB')).astype(float); tiles[z, x, y] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
def height(e, n):
    """Metres above the sea, e east and n north of the point: from the finest map there is, or None."""
    lat = LAT + n / 110770; lon = LON + e / (111320 * math.cos(math.radians(LAT)))
    for z in (13, 12, 11):
        N = 2 ** z * 256; s = math.radians(lat); u = (lon + 180) / 360 * N - 0.5; v = (1 - math.log(math.tan(s) + 1 / math.cos(s)) / math.pi) / 2 * N - 0.5; i, j = math.floor(u), math.floor(v); q = []
        for a, b in ((0, 0), (1, 0), (0, 1), (1, 1)):
            t = tiles.get((z, (i + a) // 256, (j + b) // 256)); q.append(None if t is None else t[(j + b) % 256, (i + a) % 256])
        if None not in q: f, g = u - i, v - j; return (q[0] * (1 - f) + q[1] * f) * (1 - g) + (q[2] * (1 - f) + q[3] * f) * g
    return None
b1, b2 = math.radians(230), math.radians(320); out = np.zeros((RINGS, AZ))
for k in range(RINGS):
    r = FIRST * STEP ** k; w = 0.35 * r * (STEP - 1)
    for i in range(AZ):
        a = 2 * math.pi * i / AZ; best = []
        for t in (-w, 0, w):      # between two circles nothing of a ridge gets lost: the highest of three places counts half
            x, z = (r + t) * math.cos(a), (r + t) * math.sin(a); h = height(EAST + x * math.sin(b1) + z * math.sin(b2), NORTH + x * math.cos(b1) + z * math.cos(b2)); best.append(h)
        if None in best: out[k, i] = np.nan
        else: out[k, i] = 0.5 * max(best) + 0.5 * sum(best) / 3
miss = np.isnan(out)
for i in range(AZ):                                       # where no tile lies the land goes on as high as the high plain, 4,150 m
    last = None
    for k in range(RINGS):
        if miss[k, i]: last = 4150 + 0.90 * ((last if last is not None else 4150) - 4150); out[k, i] = last
        else: last = out[k, i]
y = out - REAL + 56.0
(np.clip(y, -3200, 3200) * 10).round().astype('<i2').tofile(os.path.join(os.path.dirname(__file__), '..', 'assets', 'andes.bin'))
print(out.shape, out.min(), out.max(), f'{100 * miss.mean():.0f} % without a map'); el = np.degrees(np.arctan2(y - 58, FIRST * STEP ** np.arange(RINGS)[:, None])); top = el.max(0); print('horizon, degrees, every 15:', np.round(top[::16], 1))
