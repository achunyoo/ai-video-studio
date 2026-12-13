from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json

root = Path(__file__).resolve().parents[1]
out = root / 'output' / 'pension-reboot'
timing = json.loads((root / 'public/pension-reboot/timing.json').read_text(encoding='utf-8'))
font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 20)
sheet = Image.new('RGB', (5 * 240, 3 * 465), '#152f28')
draw = ImageDraw.Draw(sheet)
for i, beat in enumerate(timing['beats']):
    img = Image.open(out / (beat['id'] + '.png')).convert('RGB')
    img.thumbnail((234, 416), Image.Resampling.LANCZOS)
    x, y = (i % 5) * 240 + 3, (i // 5) * 465
    sheet.paste(img, (x, y))
    draw.text((x + 3, y + 423), str(i + 1) + ' ' + beat['id'], font=font, fill='#ffe3a1')
sheet.save(out / 'contact.jpg', quality=94)
print(out / 'contact.jpg')
