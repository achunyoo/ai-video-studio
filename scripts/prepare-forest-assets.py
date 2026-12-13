"""Prepare transparent character cutouts for the code-drawn forest scenes.

Run from the project root: python scripts/prepare-forest-assets.py
Backgrounds are drawn in SVG by src/kit/forest/Scenery.tsx, not from images.
"""

import os
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, 'public', 'forest-pension')
CAST = os.path.join(PUBLIC, 'cast')
SOURCES = os.path.join(ROOT, 'public', 'characters')

CAST_MAP = {
    'elder': '熊大.png',
    'cub': '栗栗-熊弟弟.png',
    'worker': '光头强.png',
    'boss': '李老板.png',
    'leave-a': '吉吉国王.png',
    'leave-b': '毛毛.png',
    'child': '涂涂.png',
}


def solve(matrix, values):
    n = len(values)
    aug = [row[:] + [values[i]] for i, row in enumerate(matrix)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(aug[r][col]))
        aug[col], aug[pivot] = aug[pivot], aug[col]
        factor = aug[col][col] or 1e-9
        aug[col] = [v / factor for v in aug[col]]
        for r in range(n):
            if r == col:
                continue
            scale = aug[r][col]
            aug[r] = [a - scale * b for a, b in zip(aug[r], aug[col])]
    return [row[-1] for row in aug]


def fit_surface(samples):
    def basis(x, y):
        return [1, x, y, x * y, x * x, y * y]

    keep = samples
    coeffs = None
    for _ in range(3):
        matrix = [[0.0] * 6 for _ in range(6)]
        values = [[0.0] * 6 for _ in range(3)]
        for x, y, color in keep:
            row = basis(x, y)
            for i in range(6):
                for j in range(6):
                    matrix[i][j] += row[i] * row[j]
                for c in range(3):
                    values[c][i] += row[i] * color[c]
        coeffs = [solve(matrix, values[c]) for c in range(3)]
        residual = []
        for sample in samples:
            x, y, color = sample
            pred = [sum(c * b for c, b in zip(coeffs[k], basis(x, y))) for k in range(3)]
            if max(abs(pred[k] - color[k]) for k in range(3)) < 14:
                residual.append(sample)
        if len(residual) > len(keep) * 0.6:
            keep = residual
    return coeffs


def cutout(src, dst):
    image = Image.open(os.path.join(SOURCES, src)).convert('RGB')
    w, h = image.size
    sw, sh = 768, 768
    work = image.resize((sw, sh), Image.LANCZOS)
    px = work.load()
    samples = []
    for x in range(0, sw, 8):
        for y in (0, 1, 2, sh - 3, sh - 2, sh - 1):
            samples.append((x / sw * 2 - 1, y / sh * 2 - 1, px[x, y]))
    for y in range(0, sh, 8):
        for x in (0, 1, 2, sw - 3, sw - 2, sw - 1):
            samples.append((x / sw * 2 - 1, y / sh * 2 - 1, px[x, y]))
    coeffs = fit_surface(samples)

    alpha_small = Image.new('L', (sw, sh))
    ap = alpha_small.load()
    for y in range(sh):
        ny = y / sh * 2 - 1
        for x in range(sw):
            nx = x / sw * 2 - 1
            basis = [1, nx, ny, nx * ny, nx * nx, ny * ny]
            color = px[x, y]
            diff = max(
                abs(color[c] - sum(coeffs[c][i] * basis[i] for i in range(6)))
                for c in range(3)
            )
            ap[x, y] = 0 if diff <= 14 else 255 if diff >= 32 else round((diff - 14) * 255 / 18)
    alpha = alpha_small.resize((w, h), Image.BILINEAR)
    alpha = alpha.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.6))
    # Remove bright floor spill near the feet while keeping dark shoes.
    ap = alpha.load()
    source = image.load()
    for y in range(int(h * 0.70), h):
        for x in range(w):
            r, g, b = source[x, y]
            if r > 160 and g > 145 and b > 125 and r >= g >= b and (r - b) < 70:
                ap[x, y] = min(ap[x, y], 12)
    ImageDraw.Draw(alpha).rectangle((int(w * 0.80), int(h * 0.86), w, h), fill=0)
    image.putalpha(alpha)
    bbox = alpha.getbbox()
    if bbox:
        image = image.crop(bbox)
    image.save(os.path.join(CAST, dst), optimize=True)
    print(f'cast {src} -> {dst} {image.size}')


if __name__ == '__main__':
    os.makedirs(CAST, exist_ok=True)
    for target, source in CAST_MAP.items():
        cutout(source, f'{target}.png')
