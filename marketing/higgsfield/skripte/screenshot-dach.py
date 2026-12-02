# Echten Scan-Screenshot auf „Dachstuhl / Zimmerei“ umschreiben (gleiche App-Schrift Hanken Grotesk)
import sys
from PIL import Image, ImageDraw, ImageFont
src, ziel, fontdir = sys.argv[1:4]
im = Image.open(src).convert('RGB'); g = ImageDraw.Draw(im)
def groesse(text, breite, w=400):
    for s in range(20, 40):
        if ImageFont.truetype(f'{fontdir}/hg-{w}.ttf', s).getlength(text) >= breite: return s
    return 30
# Schriftgroesse aus dem Original ableiten: „Sanitär Rohinstallation“ ist ~323 px breit
S = groesse('Sanitär Rohinstallation', 323)
F = ImageFont.truetype(f'{fontdir}/hg-500.ttf', S)
def ersetzen(y0, y1, text, x=92):
    bg = im.getpixel((x - 14, (y0 + y1) // 2))
    g.rectangle((x - 4, y0, 650, y1), fill=bg)
    g.text((x, (y0 + y1) // 2), text, font=F, fill=(17, 24, 39), anchor='lm')
ersetzen(556, 600, 'Dachstuhl Abbund & Montage')
ersetzen(706, 750, 'Zimmerei Muster GmbH')
ersetzen(1458, 1488, 'Dach', x=100)
im.save(ziel); print('Schriftgroesse', S)
