from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys,os
p=Path(os.getenv('DIR','.work/stills'))
files=([p/(str(x)+'.'+os.getenv('FORMAT','jpg')) for x in sys.argv[1:]] if len(sys.argv)>1 else sorted([f for f in p.glob('*') if f.suffix in ['.jpg','.png','.webp']],key=lambda f:float(f.stem)))
n=int(os.getenv('COLS','4'));w=int(os.getenv('SZ','448'));h=round(w*9/16);m=(len(files)+n-1)//n
out=Image.new('RGB',(n*(w+2),m*(h+2)),'#14111d');d=ImageDraw.Draw(out);font=ImageFont.truetype('/usr/share/fonts/liberation-mono/LiberationMono-Bold.ttf',15) if Path('/usr/share/fonts/liberation-mono/LiberationMono-Bold.ttf').exists() else ImageFont.load_default(15)
for i,f in enumerate(files):
 x,y=i%n*(w+2),i//n*(h+2)
 im=Image.open(f);im=im.resize((w,h),Image.Resampling.LANCZOS)
 out.paste(im,(x,y));d.text((x+6,y+4),f.stem,fill='white',font=font,stroke_width=2,stroke_fill='black')
out.save(os.getenv('OUT','.work/contact.jpg'),quality=93)
