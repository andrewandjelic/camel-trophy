"""Crop the AWS terrain tiles (zoom 14, about 9.5 m a pixel) round the Maliau escarpment into assets/dem.bin.
512 x 512 uint16, decimetres. Row 0 is north. Smoothed a little: the source radar saw the tree tops, not the ground."""
import numpy as np, os
from PIL import Image
A = os.path.join(os.path.dirname(__file__), '..', 'assets', 'dem')
rows = []
for y in range(7975, 7984):
    r = []
    for x in range(13513, 13517):
        a = np.asarray(Image.open(f'{A}/{x}_{y}.png').convert('RGB')).astype(float)
        r.append(a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768)
    rows.append(np.hstack(r))
H = np.vstack(rows)
med = np.median(np.stack([np.roll(H, (i, j), (0, 1)) for i in (-2, 0, 2) for j in (-2, 0, 2)]), 0)
H = np.where(abs(H - med) > 60, med, H)                 # one row of missing data
H = H[1000:1512, 300:812]
k = np.exp(-0.5 * (np.arange(-8, 9) / 2.6) ** 2); k /= k.sum()
P = np.pad(H, 8, mode='edge')
P = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 0, P)
P = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), 1, P)
(P * 10).round().astype('<u2').tofile(os.path.join(A, '..', 'dem.bin'))
print(P.shape, P.min(), P.max())
