"""Make the pension short's transparent cast and review sheets from local art."""

from pathlib import Path
from runpy import run_path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'public' / 'characters'
FOREST = ROOT / 'public' / 'forest-pension' / 'bg'
CAST = ROOT / 'public' / 'pension-reboot' / 'cast'
OUTPUT = ROOT / 'output'
ROLES = {
    'elder': ('熊大.png', 'Xiong Da'),
    'cub': ('熊二.png', 'Xiong Er'),
    'worker': ('光头强.png', 'Guangtou Qiang'),
    'boss': ('李老板.png', 'Boss Li'),
}
SAMPLE_SIZE = 512
fit_surface = run_path(str(ROOT / 'scripts' / 'prepare-forest-assets.py'))['fit_surface']


def backdrop(image):
    """Estimate the smoothly lit studio background from the outer border."""
    w, h = image.size
    px = image.load()
    samples = []
    for x in range(0, w, 8):
        for y in (0, 2, 4, h - 5, h - 3, h - 1):
            samples.append((2 * x / w - 1, 2 * y / h - 1, px[x, y]))
    for y in range(0, h, 8):
        for x in (0, 2, 4, w - 5, w - 3, w - 1):
            samples.append((2 * x / w - 1, 2 * y / h - 1, px[x, y]))
    k = fit_surface(samples)
    result = Image.new('RGB', (w, h))
    field = result.load()
    nx = [2 * x / w - 1 for x in range(w)]
    for y in range(h):
        v = 2 * y / h - 1
        for x, u in enumerate(nx):
            field[x, y] = tuple(
                max(0, min(255, round(a + b*u + c*v + d*u*v + e*u*u + f*v*v)))
                for a, b, c, d, e, f in k
            )
    return result


def main_shape(strength):
    """Retain the connected pose and close small gaps in the costume mask."""
    w, h = strength.size
    bits = strength.point([0] * 25 + [255] * 231)
    bits = bits.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    px = bits.load()
    lower = int(h * 0.78)
    colors = strength.load()
    for y in range(lower, h):
        cutoff = 25 + round(16 * (y - lower) / max(1, h - lower))
        for x in range(w):
            if colors[x, y] < cutoff:
                px[x, y] = 0

    seeds = [(x, y) for y in range(h // 3, h * 2 // 3, 8) for x in range(w // 3, w * 2 // 3, 8)]
    seed = next((xy for xy in seeds if px[xy]), None)
    if seed is None:
        raise ValueError('No character found near the center of the source')
    ImageDraw.floodfill(bits, seed, 127)
    body = bits.point([255 if v == 127 else 0 for v in range(256)])

    # Flood from a padded edge so light costume and eye detail remains opaque.
    inside = ImageOps.expand(body, border=2)
    ImageDraw.floodfill(inside, (0, 0), 127)
    return inside.crop((2, 2, w + 2, h + 2)).point([0 if v == 127 else 255 for v in range(256)])


def cutout(source, target):
    image = Image.open(source).convert('RGB')
    work = ImageOps.contain(image, (SAMPLE_SIZE, SAMPLE_SIZE), Image.Resampling.LANCZOS)
    difference = ImageChops.difference(work, backdrop(work)).split()
    difference = ImageChops.lighter(ImageChops.lighter(difference[0], difference[1]), difference[2])
    body = main_shape(difference)
    edge = body.filter(ImageFilter.GaussianBlur(0.85))
    alpha = edge.point([0 if v < 10 else 255 if v > 247 else v for v in range(256)])
    image.putalpha(alpha.resize(image.size, Image.Resampling.LANCZOS))
    bbox = image.getchannel('A').getbbox()
    if bbox is None:
        raise ValueError(f'Empty alpha from {source}')
    result = image.crop(bbox)
    result.save(target, optimize=True)
    print(f'{source.name} -> {target.name}: {result.width}x{result.height}, crop={bbox}')


def sheet(entries, target, cols, tile_size, background):
    w, h = tile_size
    pad, caption = 14, 34
    rows = (len(entries) + cols - 1) // cols
    canvas = Image.new('RGB', (cols * (w + pad) + pad, rows * (h + caption + pad) + pad), '#111b21')
    labels = ImageDraw.Draw(canvas)
    font = ImageFont.load_default(size=18)
    for i, (filename, label) in enumerate(entries):
        x = pad + (i % cols) * (w + pad)
        y = pad + (i // cols) * (h + caption + pad)
        matte = Image.new('RGB', tile_size, background)
        image = ImageOps.contain(Image.open(filename).convert('RGBA'), tile_size, Image.Resampling.LANCZOS)
        matte.paste(image, ((w - image.width) // 2, (h - image.height) // 2), image)
        canvas.paste(matte, (x, y))
        labels.text((x, y + h + 7), label, fill='#f1f3e8', font=font)
    canvas.save(target, quality=90, optimize=True)


def main():
    CAST.mkdir(parents=True, exist_ok=True)
    OUTPUT.mkdir(exist_ok=True)
    names = ['open', 'porch', 'path', 'shop', 'scale', 'dusk']
    backgrounds = [(FOREST / f'{name}.jpg', f'{name}.jpg') for name in names]
    backgrounds.append((SOURCE / '松林小屋场景.png', 'Pine cabin'))
    sheet(backgrounds, OUTPUT / 'reboot-assets-contact.jpg', 3, (384, 260), '#233036')

    portraits = []
    for role, (filename, label) in ROLES.items():
        destination = CAST / f'{role}.png'
        cutout(SOURCE / filename, destination)
        portraits.append((destination, f'{role} / {label}'))
    sheet(portraits, OUTPUT / 'reboot-cast-contact.jpg', 4, (275, 390), '#21392e')


if __name__ == '__main__':
    main()
