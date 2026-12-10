# Instagram-Post „Rechnungen scannen“: Baustelle (unscharf) + Rechnungen + Handy mit Planory-Bildschirm + Text
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
roh, aus = sys.argv[1:3]
FONT = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
F = lambda w, s: ImageFont.truetype(FONT % w, int(s))
ORANGE, TEXT, GRAU, LINIE, BG, GRUEN = (255, 159, 28), (17, 24, 39), (107, 114, 128), (229, 231, 235), (246, 247, 249), (22, 163, 74)

def bildschirm(W=1170, H=2532):
    img = Image.new('RGB', (W, H), BG); g = ImageDraw.Draw(img)
    g.rectangle((0, 0, W, 300), fill=(255, 255, 255)); g.line((0, 300, W, 300), fill=LINIE, width=3)
    g.text((118, 52), '9:41', font=F('SemiBold', 52), fill=TEXT)
    x, y, h = 850, 62, 34
    for i in range(4):
        bh = int(h * (0.4 + 0.2 * i)); g.rounded_rectangle((x + i * 15, y + h - bh, x + i * 15 + 10, y + h), 2, fill=TEXT)
    x += 175; g.rounded_rectangle((x, y, x + 66, y + h), 9, outline=TEXT, width=3); g.rounded_rectangle((x + 6, y + 6, x + 52, y + h - 6), 4, fill=TEXT)
    g.rounded_rectangle((70, 190, 150, 270), 22, fill=ORANGE)
    g.polygon([(84, 232), (110, 208), (136, 232)], fill='white'); g.rectangle((93, 230, 127, 256), fill='white')
    g.text((176, 196), 'Rechnungen', font=F('Bold', 60), fill=TEXT)
    y = 350
    g.rounded_rectangle((60, y, W - 60, y + 150), 36, fill=(220, 252, 231))
    g.ellipse((96, y + 37, 172, y + 113), fill=GRUEN)
    g.line([(116, y + 76), (130, y + 92), (154, y + 60)], fill='white', width=10, joint='curve')
    g.text((200, y + 40), 'Rechnung erkannt', font=F('Bold', 62), fill=(21, 128, 61))
    y = 550
    g.rounded_rectangle((60, y, W - 60, y + 930), 44, fill='white', outline=LINIE, width=3)
    g.text((110, y + 56), 'BETRAG', font=F('SemiBold', 40), fill=GRAU)
    g.text((110, y + 110), '€ 20.000,00', font=F('ExtraBold', 118), fill=TEXT)
    g.line((110, y + 290, W - 110, y + 290), fill=LINIE, width=3)
    for i, (lab, wert) in enumerate((('FIRMA', 'Installateur Muster'), ('DATUM', '11.11.2026'))):
        yy = y + 330 + i * 190; g.text((110, yy), lab, font=F('SemiBold', 40), fill=GRAU); g.text((110, yy + 54), wert, font=F('SemiBold', 66), fill=TEXT)
    g.text((110, y + 710), 'KATEGORIE', font=F('SemiBold', 40), fill=GRAU)
    g.rounded_rectangle((110, y + 770, 470, y + 870), 50, fill=(255, 237, 213)); g.text((150, y + 786), 'Sanitär', font=F('Bold', 58), fill=(194, 108, 0))
    y = 1540
    g.rounded_rectangle((60, y, W - 60, y + 180), 56, fill=ORANGE)
    g.text((W // 2, y + 90), 'Einbuchen', font=F('Bold', 76), fill='white', anchor='mm')
    y = 1800; g.text((70, y), 'Zuletzt erfasst', font=F('Bold', 54), fill=TEXT)
    posten = (('Fenster & Türen', 'Fenster Huber GmbH', '€ 18.450,00', (59, 130, 246)),
              ('Rohbau', 'Baumeister Gruber', '€ 42.300,00', (124, 58, 237)),
              ('Elektro', 'Elektro Steiner', '€ 6.980,00', (16, 185, 129)))
    for i, (kat, firma, betrag, farbe) in enumerate(posten):
        yy = y + 90 + i * 190
        g.rounded_rectangle((60, yy, W - 60, yy + 166), 34, fill='white', outline=LINIE, width=3)
        g.rounded_rectangle((96, yy + 38, 186, yy + 128), 22, fill=farbe + (0,) if False else tuple(int(c * 0.18 + 255 * 0.82) for c in farbe))
        g.rectangle((122, yy + 58, 160, yy + 108), outline=farbe, width=6); g.line((130, yy + 74, 152, yy + 74), fill=farbe, width=5); g.line((130, yy + 90, 146, yy + 90), fill=farbe, width=5)
        g.text((214, yy + 32), firma, font=F('SemiBold', 48), fill=TEXT); g.text((214, yy + 94), kat, font=F('Medium', 38), fill=GRAU)
        g.text((W - 100, yy + 58), betrag, font=F('Bold', 48), fill=TEXT, anchor='ra')
    return img

def echter_bildschirm():
    shot = Image.open(roh + '/../arbeit/scan-dach.png').convert('RGB')
    W = shot.width; H = int(W * 2.164); sb = H - shot.height
    img = Image.new('RGB', (W, H), (255, 255, 255)); img.paste(shot, (0, sb))
    g = ImageDraw.Draw(img); k = W / 1170
    g.text((int(118 * k), int(sb * 0.32)), '9:41', font=F('SemiBold', 50 * k), fill=TEXT)
    x, y, h = int(850 * k), int(sb * 0.38), int(32 * k)
    for i in range(4):
        bh = int(h * (0.4 + 0.2 * i)); g.rounded_rectangle((x + i * int(14 * k), y + h - bh, x + i * int(14 * k) + int(9 * k), y + h), 2, fill=TEXT)
    x += int(175 * k); g.rounded_rectangle((x, y, x + int(62 * k), y + h), 6, outline=TEXT, width=2); g.rounded_rectangle((x + 4, y + 4, x + int(50 * k), y + h - 4), 3, fill=TEXT)
    return img

def handy(screen, breite=520):
    sw = breite - 36; sh = int(sw * screen.height / screen.width); hh = sh + 36
    s = screen.resize((sw, sh), Image.LANCZOS)
    ph = Image.new('RGBA', (breite, hh), (0, 0, 0, 0)); g = ImageDraw.Draw(ph)
    r = int(breite * 0.16)
    g.rounded_rectangle((0, 0, breite - 1, hh - 1), r, fill=(28, 30, 34, 255))
    g.rounded_rectangle((4, 4, breite - 5, hh - 5), r - 4, outline=(78, 82, 90, 255), width=3)
    m = Image.new('L', (sw, sh), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, sw - 1, sh - 1), r - 18, fill=255)
    ph.paste(s, (18, 18), m)
    iw = int(breite * 0.27); g.rounded_rectangle(((breite - iw) // 2, 34, (breite + iw) // 2, 34 + int(iw * 0.3)), 30, fill=(10, 10, 12, 255))
    g.rounded_rectangle((breite // 2 - 70, hh - 34, breite // 2 + 70, hh - 28), 3, fill=(20, 20, 20, 255))
    glanz = Image.new('RGBA', ph.size, (0, 0, 0, 0)); gg = ImageDraw.Draw(glanz)
    gg.polygon([(0, 0), (int(breite * 0.65), 0), (0, int(hh * 0.42))], fill=(255, 255, 255, 22))
    ph = Image.alpha_composite(ph, Image.composite(glanz, Image.new('RGBA', ph.size, (0, 0, 0, 0)), ph.split()[3]))
    return ph

def rechnung(w, h, firma, summe, posten):
    p = Image.new('RGBA', (w, h), (252, 251, 247, 255)); g = ImageDraw.Draw(p)
    g.text((40, 36), 'RECHNUNG', font=F('ExtraBold', 40), fill=(30, 30, 30)); g.text((w - 40, 50), 'Nr. 2026-0418', font=F('Regular', 20), fill=(120, 120, 120), anchor='ra')
    g.text((40, 96), firma + '  ·  8010 Graz', font=F('Medium', 22), fill=(110, 110, 110))
    y = 150; g.line((40, y, w - 40, y), fill=(200, 200, 200), width=2)
    for i, (t, b) in enumerate(posten):
        yy = y + 24 + i * 46; g.text((40, yy), t, font=F('Regular', 22), fill=(60, 60, 60)); g.text((w - 40, yy), b, font=F('Regular', 22), fill=(60, 60, 60), anchor='ra')
    yy = y + 40 + len(posten) * 46; g.line((40, yy, w - 40, yy), fill=(200, 200, 200), width=2)
    g.text((40, yy + 22), 'Summe brutto', font=F('Bold', 26), fill=(30, 30, 30)); g.text((w - 40, yy + 18), summe, font=F('ExtraBold', 34), fill=(30, 30, 30), anchor='ra')
    for i in range(5): g.rectangle((40, h - 160 + i * 22, 40 + int((w - 80) * (0.9 - i * 0.12)), h - 150 + i * 22), fill=(225, 225, 225))
    return p

def schatten(ebene, blur=28, dx=18, dy=30, deckkraft=150):
    sh = Image.new('RGBA', (ebene.width + 200, ebene.height + 200), (0, 0, 0, 0))
    a = ebene.split()[3].point(lambda v: deckkraft if v > 0 else 0)
    sh.paste((0, 0, 0, 255), (100 + dx, 100 + dy), a); return sh.filter(ImageFilter.GaussianBlur(blur))

def setzen(bild, ebene, x, y, winkel, scan=False):
    e = ebene.rotate(winkel, expand=True, resample=Image.BICUBIC)
    s = schatten(e); bild.alpha_composite(s, (max(0, x - 100), max(0, y - 100))) if x >= 100 and y >= 100 else bild.alpha_composite(s.crop((max(0, 100 - x), max(0, 100 - y), s.width, s.height)), (max(0, x - 100), max(0, y - 100)))
    bild.alpha_composite(e, (x, y))

def bauen(W, H, name):
    hg = Image.open(f'{roh}/19f92593.png').convert('RGB').crop((0, 0, 1152, 640))
    s = max(W / hg.width, H / hg.height); hg = hg.resize((int(hg.width * s) + 1, int(hg.height * s) + 1), Image.LANCZOS)
    hg = hg.crop(((hg.width - W) // 2, 0, (hg.width - W) // 2 + W, H)).filter(ImageFilter.GaussianBlur(2.2))
    hg = ImageEnhance.Brightness(hg).enhance(0.85).convert('RGBA')
    verlauf = Image.new('RGBA', (W, H)); gv = ImageDraw.Draw(verlauf)
    for yy in range(H):
        t = yy / H; gv.line((0, yy, W, yy), fill=(14, 18, 28, int(210 * max(0, 1 - t / 0.42) ** 1.3 + 170 * max(0, (t - 0.7) / 0.3) ** 1.5)))
    bild = Image.alpha_composite(hg, verlauf)
    story = H > W * 1.5
    top = 250 if story else 70
    logo = Image.open('/home/user/Planory/appstore-icon-1024.png').convert('RGBA').resize((64, 64), Image.LANCZOS)
    lm = Image.new('L', (64, 64), 0); ImageDraw.Draw(lm).rounded_rectangle((0, 0, 63, 63), 15, fill=255); logo.putalpha(lm)
    bild.alpha_composite(logo, (64, top - 10))
    g = ImageDraw.Draw(bild); g.text((144, top + 22), 'Planory', font=F('Bold', 36), fill='white', anchor='lm')
    top += 82
    g.text((64, top), 'Rechnung fotografiert.', font=F('ExtraBold', 70), fill='white')
    g.text((64, top + 86), 'Budget aktuell.', font=F('ExtraBold', 70), fill=ORANGE)
    g.text((64, top + 186), 'Betrag, Firma & Datum automatisch erkannt.', font=F('Medium', 32), fill=(232, 235, 240))
    # Rechnungen
    basis = top + (330 if story else 300)
    r1 = rechnung(560, 760, 'Fenster Huber GmbH', '€ 18.450,00', [('Holz-Alu-Fenster 3-fach', '€ 14.200,00'), ('Montage', '€ 1.175,00'), ('MwSt 20 %', '€ 3.075,00')])
    r2 = rechnung(560, 760, 'Zimmerei Muster GmbH', '€ 20.000,00', [('Dachstuhl Abbund & Montage', '€ 13.900,00'), ('Holz & Material', '€ 2.766,67'), ('MwSt 20 %', '€ 3.333,33')])
    r1 = r1.resize((int(r1.width * 0.72), int(r1.height * 0.72)), Image.LANCZOS)
    setzen(bild, r1, 50, basis + 40, 10)
    # Scan-Rahmen auf r2
    g2 = ImageDraw.Draw(r2); L = 70
    for (cx, cy, dx, dy) in ((14, 14, 1, 1), (546, 14, -1, 1), (14, 746, 1, -1), (546, 746, -1, -1)):
        g2.line((cx, cy, cx + dx * L, cy), fill=ORANGE, width=10); g2.line((cx, cy, cx, cy + dy * L), fill=ORANGE, width=10)
    glow = Image.new('RGBA', r2.size, (0, 0, 0, 0)); gg = ImageDraw.Draw(glow)
    for i in range(30): gg.line((14, 430 + i - 15, 546, 430 + i - 15), fill=ORANGE + (int(150 * (1 - abs(i - 15) / 15)),))
    r2 = Image.alpha_composite(r2, glow)
    r2 = r2.resize((int(r2.width * 0.78), int(r2.height * 0.78)), Image.LANCZOS)
    setzen(bild, r2, 90, basis + 150, -5)
    ph = handy(echter_bildschirm(), breite=390 if not story else 460)
    px = W - ph.width - (70 if story else 60); py = basis - (10 if story else 40)
    setzen(bild, ph, px - 40, py, -7)
    # Abschluss unten: schlichte Zeile statt Pille
    g = ImageDraw.Draw(bild); yb = H - (290 if story else 118)
    g.line((64, yb, 64 + 120, yb), fill=ORANGE, width=4)
    f1, f2 = F('Medium', 40), F('Bold', 40)
    t1 = 'Jetzt testen auf '; g.text((64, yb + 26), t1, font=f1, fill='white')
    g.text((64 + g.textlength(t1, font=f1), yb + 26), 'planory.at', font=f2, fill=ORANGE)
    t = 'Hintergrund KI-generiert'; fk = F('Medium', 18); kw = g.textlength(t, font=fk)
    g.rounded_rectangle((W - kw - 46, H - 52, W - 18, H - 18), 8, fill=(15, 23, 42, 200)); g.text((W - kw - 32, H - 46), t, font=fk, fill='white')
    bild.convert('RGB').save(f'{aus}/{name}', quality=92)


def quer(W, H, name):
    hg = Image.open(f'{roh}/19f92593.png').convert('RGB').crop((0, 0, 1152, 640))
    s_ = max(W / hg.width, H / hg.height); hg = hg.resize((int(hg.width * s_) + 1, int(hg.height * s_) + 1), Image.LANCZOS)
    hg = hg.crop(((hg.width - W) // 2, (hg.height - H) // 2, (hg.width - W) // 2 + W, (hg.height - H) // 2 + H)).filter(ImageFilter.GaussianBlur(2.5 * W / 1080))
    bild = ImageEnhance.Brightness(hg).enhance(0.9).convert('RGBA')
    k = W / 2048
    r1 = rechnung(560, 760, 'Fenster Huber GmbH', '€ 18.450,00', [('Holz-Alu-Fenster 3-fach', '€ 14.200,00'), ('Montage', '€ 1.175,00'), ('MwSt 20 %', '€ 3.075,00')])
    r2 = rechnung(560, 760, 'Zimmerei Muster GmbH', '€ 20.000,00', [('Dachstuhl Abbund & Montage', '€ 13.900,00'), ('Holz & Material', '€ 2.766,67'), ('MwSt 20 %', '€ 3.333,33')])
    g2 = ImageDraw.Draw(r2); L = 70
    for (cx, cy, dx, dy) in ((14, 14, 1, 1), (546, 14, -1, 1), (14, 746, 1, -1), (546, 746, -1, -1)):
        g2.line((cx, cy, cx + dx * L, cy), fill=ORANGE, width=10); g2.line((cx, cy, cx, cy + dy * L), fill=ORANGE, width=10)
    r1 = r1.resize((int(560 * 1.25 * k), int(760 * 1.25 * k)), Image.LANCZOS); r2 = r2.resize((int(560 * 1.35 * k), int(760 * 1.35 * k)), Image.LANCZOS)
    setzen(bild, r1, int(330 * k), int(150 * k), 9); setzen(bild, r2, int(420 * k), int(260 * k), -5)
    ph = handy(echter_bildschirm(), breite=int(470 * k))
    setzen(bild, ph, int(1240 * k), int(70 * k), -7)
    bild.convert('RGB').save(f'{aus}/{name}', quality=93)
quer(2048, 1152, 'oen-online-2048x1152.jpg')
quer(1024, 576, 'oen-online-1024x576.jpg')
print('ok')
