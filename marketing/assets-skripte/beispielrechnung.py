# Fiktive österreichische Handwerkerrechnung (passt zu den App-Screenshots)
# Aufruf: python3 marketing/assets-skripte/beispielrechnung.py <ziel.pdf>
import sys
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os
ZIEL = sys.argv[1]
# Schrift mit Umlauten
for name, datei in [('DV', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'), ('DVB', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name, datei))
W, H = A4
c = canvas.Canvas(ZIEL, pagesize=A4)
c.setTitle('Rechnung 2026-0412 – Elektrotechnik Gruber GmbH (Beispiel)')
c.setAuthor('Beispieldokument – fiktive Daten')
BLAU = HexColor('#1f4e79'); GRAU = HexColor('#5f6368'); HELL = HexColor('#eef2f7')
def eur(v): return f"{v:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.') + ' €'
# Kopf
c.setFillColor(BLAU); c.rect(0, H - 34*mm, W, 34*mm, fill=1, stroke=0)
c.setFillColor(HexColor('#ffffff')); c.setFont('DVB', 15.5); c.drawString(20*mm, H - 17*mm, 'Elektrotechnik Gruber GmbH')
c.setFont('DV', 8.5); c.drawString(20*mm, H - 24*mm, 'Elektroinstallationen · Photovoltaik · Smart Home')
c.setFont('DV', 7.3); c.drawRightString(W - 20*mm, H - 15*mm, 'Industriestraße 14 · 4400 Steyr')
c.drawRightString(W - 20*mm, H - 20*mm, 'Tel. +43 7252 00 00 00 · office@elektro-gruber.example')
c.drawRightString(W - 20*mm, H - 25*mm, 'UID: ATU12345678 · FN 000000a, LG Steyr')
# Empfänger
c.setFillColor(GRAU); c.setFont('DV', 7.5); c.drawString(20*mm, H - 48*mm, 'Elektrotechnik Gruber GmbH · Industriestraße 14 · 4400 Steyr')
c.setFillColor(HexColor('#000000')); c.setFont('DV', 11)
for i, z in enumerate(['Familie Wieser', 'Sonnenhang 7', '4400 Steyr']): c.drawString(20*mm, H - (56 + i*5.5)*mm, z)
# Rechnungsdaten
c.setFont('DV', 9.5)
daten = [('Rechnungsnummer', '2026-0412'), ('Rechnungsdatum', '10.12.2026'), ('Kundennummer', 'K-10388'),
         ('Leistungszeitraum', '17.11.–05.12.2026'), ('Bauvorhaben', 'EFH Wieser, Sonnenhang 7')]
for i, (k, v) in enumerate(daten):
    y = H - (56 + i*5.2)*mm
    c.setFillColor(GRAU); c.drawString(118*mm, y, k); c.setFillColor(HexColor('#000000')); c.drawRightString(W - 20*mm, y, v)
c.setFont('DVB', 16); c.drawString(20*mm, H - 92*mm, 'RECHNUNG')
c.setFont('DV', 10); c.drawString(20*mm, H - 99*mm, 'Elektro-Rohinstallation Einfamilienhaus – Erdgeschoss und Obergeschoss')
# Positionen
pos = [('1', 'Elektro-Rohinstallation EG (Verrohrung, Dosen)', '1 psch', 4850.00),
       ('2', 'Elektro-Rohinstallation OG (Verrohrung, Dosen)', '1 psch', 3920.00),
       ('3', 'Zählerverteiler 4-reihig inkl. Montage und Verdrahtung', '1 Stk', 1680.00),
       ('4', 'Anschluss Fundamenterder, Potentialausgleich', '1 psch', 640.00),
       ('5', 'Netzwerk-Leerverrohrung (Vorbereitung CAT7)', '14 Stk à 45,00 €', 630.00),
       ('6', 'Arbeitszeit Monteur (Zusatzarbeiten)', '16 h à 57,50 €', 920.00)]
y = H - 110*mm
c.setFillColor(HELL); c.rect(20*mm, y - 2*mm, W - 40*mm, 8*mm, fill=1, stroke=0)
c.setFillColor(HexColor('#000000')); c.setFont('DVB', 9)
c.drawString(22*mm, y + 0.5*mm, 'Pos.'); c.drawString(34*mm, y + 0.5*mm, 'Bezeichnung'); c.drawString(131*mm, y + 0.5*mm, 'Menge'); c.drawRightString(W - 22*mm, y + 0.5*mm, 'Betrag netto')
c.setFont('DV', 9)
y -= 10*mm
for p, t, m, b in pos:
    c.drawString(22*mm, y, p); c.drawString(34*mm, y, t); c.drawString(131*mm, y, m); c.drawRightString(W - 22*mm, y, eur(b))
    c.setStrokeColor(HexColor('#dddddd')); c.line(20*mm, y - 3*mm, W - 20*mm, y - 3*mm); y -= 9*mm
netto = sum(p[3] for p in pos); ust = round(netto * 0.2, 2); brutto = netto + ust
y -= 2*mm
for k, v, f in [('Summe netto', netto, 'DV'), ('zzgl. 20 % USt.', ust, 'DV'), ('Rechnungsbetrag brutto', brutto, 'DVB')]:
    c.setFont(f, 10.5 if f == 'DVB' else 9.5); c.drawString(100*mm, y, k); c.drawRightString(W - 22*mm, y, eur(v)); y -= 6.5*mm
c.setStrokeColor(BLAU); c.setLineWidth(1.2); c.line(100*mm, y + 4*mm, W - 20*mm, y + 4*mm)
# Zahlung
y -= 8*mm
c.setFont('DVB', 9.5); c.drawString(20*mm, y, 'Zahlungsbedingungen'); y -= 5.5*mm
c.setFont('DV', 9.2)
sk = round(brutto * 0.02, 2)
for z in [f'Zahlbar innerhalb von 30 Tagen netto. Bei Zahlung bis 24.12.2026 gewähren wir 2 % Skonto ({eur(sk)}),',
          f'Zahlbetrag dann {eur(brutto - sk)}.',
          'Bankverbindung: Raiffeisenbank Steyr · IBAN AT61 1904 3002 3457 3201 · BIC RZOOAT2L',
          'Verwendungszweck: Rechnung 2026-0412']:
    c.drawString(20*mm, y, z); y -= 5*mm
y -= 4*mm
c.setFillColor(GRAU); c.setFont('DV', 8.5)
c.drawString(20*mm, y, 'Vielen Dank für Ihren Auftrag! Die Gewährleistung richtet sich nach den gesetzlichen Bestimmungen.')
# Fuß + Hinweis
c.setFont('DV', 7.5)
c.drawCentredString(W / 2, 14*mm, 'Elektrotechnik Gruber GmbH · Industriestraße 14 · 4400 Steyr · UID ATU12345678 · Geschäftsführer: Ing. Markus Gruber')
c.setFillColor(HexColor('#c0392b')); c.drawCentredString(W / 2, 9*mm, 'BEISPIELDOKUMENT – fiktive Firma und Daten, nur zur Veranschaulichung')
c.save()
print('netto', netto, 'ust', ust, 'brutto', brutto, 'skonto', sk)
