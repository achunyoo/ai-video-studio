from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json
root=Path(__file__).resolve().parents[1]
out=root/'output/pension-classical'
timing=json.loads((root/'public/pension-classical/timing.json').read_text(encoding='utf-8'))
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',20)
canvas=Image.new('RGB',(1200,1395),'#102c26')
draw=ImageDraw.Draw(canvas)
for i,b in enumerate(timing['beats']):
    im=Image.open(out/(b['id']+'.png')).convert('RGB');im.thumbnail((234,416),Image.Resampling.LANCZOS)
    x=(i%5)*240+3;y=(i//5)*465
    canvas.paste(im,(x,y));draw.text((x+3,y+423),str(i+1)+' '+b['id'],font=font,fill='#ffe3a1')
canvas.save(out/'contact.jpg',quality=94)
strip=Image.new('RGB',(4*270,480))
for i,f in enumerate([15,19,23,27]):
    im=Image.open(out/('motion-'+str(f)+'.png')).convert('RGB');im.thumbnail((270,480),Image.Resampling.LANCZOS);strip.paste(im,(i*270,0))
strip.save(out/'motion-strip.jpg',quality=94)
