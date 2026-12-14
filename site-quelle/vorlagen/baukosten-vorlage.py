# Erzeugt vorlagen/Baukosten-Vorlage-Planory.xlsx (Excel/Numbers/Google Tabellen)
# Aufruf: python3 site-quelle/vorlagen/baukosten-vorlage.py
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
ZIEL = os.path.join(os.path.dirname(__file__), '..', '..', 'vorlagen', 'Baukosten-Vorlage-Planory.xlsx')
DUNKEL, AKZENT, HELL, LINIE = '16191F', 'C96F00', 'F6F3EC', 'D6D0C2'
EUR = '#,##0.00 "€"'
kopf_font = Font(bold=True, color='FFFFFF'); kopf_fill = PatternFill('solid', fgColor=DUNKEL)
rand = Border(bottom=Side(style='thin', color=LINIE))
KAT = ['Grundstück & Aufschließung', 'Planung & Behörden', 'Rohbau', 'Dach', 'Fenster & Türen', 'Elektro',
       'Sanitär & Heizung', 'Innenausbau', 'Außenanlagen', 'Einrichtung & Küche', 'Reserve']
N_AUS = 300

wb = Workbook()
# ── Budget ──
b = wb.active; b.title = 'Budget'
b['A1'] = 'Baukosten-Übersicht'; b['A1'].font = Font(bold=True, size=16, color=DUNKEL)
b['A2'] = 'Trage dein Budget je Kategorie in Spalte B ein. „Ausgegeben“ rechnet sich aus dem Blatt „Ausgaben“.'
b['A2'].font = Font(italic=True, color='6E7480')
kopf = ['Kategorie', 'Budget (geplant)', 'Ausgegeben', 'Rest', 'Verbraucht']
for i, t in enumerate(kopf, 1):
    c = b.cell(row=4, column=i, value=t); c.font = kopf_font; c.fill = kopf_fill; c.alignment = Alignment(horizontal='center')
for r, k in enumerate(KAT, 5):
    b.cell(row=r, column=1, value=k)
    b.cell(row=r, column=2).number_format = EUR
    if k == 'Planung & Behörden': b.cell(row=r, column=2, value=8000)   # Beispiel, passt zur Beispielzeile
    b.cell(row=r, column=3, value=f"=SUMIFS(Ausgaben!$E$5:$E${4+N_AUS},Ausgaben!$B$5:$B${4+N_AUS},A{r},Ausgaben!$G$5:$G${4+N_AUS},\"<>Storniert\")").number_format = EUR
    b.cell(row=r, column=4, value=f'=B{r}-C{r}').number_format = EUR
    b.cell(row=r, column=5, value=f'=IF(B{r}>0,C{r}/B{r},"")').number_format = '0%'
    for col in range(1, 6): b.cell(row=r, column=col).border = rand
s = 5 + len(KAT)
b.cell(row=s, column=1, value='Summe').font = Font(bold=True)
for col, f in [(2, f'=SUM(B5:B{s-1})'), (3, f'=SUM(C5:C{s-1})'), (4, f'=B{s}-C{s}')]:
    c = b.cell(row=s, column=col, value=f); c.number_format = EUR; c.font = Font(bold=True)
b.cell(row=s, column=5, value=f'=IF(B{s}>0,C{s}/B{s},"")').number_format = '0%'
for col in range(1, 6): b.cell(row=s, column=col).fill = PatternFill('solid', fgColor=HELL)
b.conditional_formatting.add(f'D5:D{s}', CellIsRule(operator='lessThan', formula=['0'], font=Font(color='DC2626', bold=True)))
b.cell(row=s + 2, column=1, value='Tipp: 10–15 % Reserve einplanen. Rechnungen gleich nach Erhalt eintragen.').font = Font(italic=True, color='6E7480')
b.cell(row=s + 3, column=1, value='Bequemer: In der App Planory Rechnung fotografieren statt abtippen – planory.at').font = Font(color=AKZENT, bold=True)
b.cell(row=s + 3, column=1).hyperlink = 'https://planory.at/?utm_source=vorlage&utm_campaign=baukosten-excel'
for col, w in zip('ABCDE', [30, 18, 16, 16, 12]): b.column_dimensions[col].width = w
b.freeze_panes = 'A5'

# ── Ausgaben ──
a = wb.create_sheet('Ausgaben')
a['A1'] = 'Ausgaben & Rechnungen'; a['A1'].font = Font(bold=True, size=16, color=DUNKEL)
a['A2'] = 'Eine Zeile pro Rechnung. Kategorie aus der Liste wählen, Betrag brutto (inkl. USt.).'; a['A2'].font = Font(italic=True, color='6E7480')
kopf = ['Datum', 'Kategorie', 'Beschreibung', 'Firma', 'Betrag (brutto)', 'Rechnungs-Nr.', 'Status', 'Bezahlt am', 'Skonto-Frist', 'Notiz']
for i, t in enumerate(kopf, 1):
    c = a.cell(row=4, column=i, value=t); c.font = kopf_font; c.fill = kopf_fill; c.alignment = Alignment(horizontal='center')
dv_kat = DataValidation(type='list', formula1=f'=Budget!$A$5:$A${4+len(KAT)}', allow_blank=True)
dv_st = DataValidation(type='list', formula1='"Offen,Bezahlt,Storniert"', allow_blank=True)
a.add_data_validation(dv_kat); a.add_data_validation(dv_st)
dv_kat.add(f'B5:B{4+N_AUS}'); dv_st.add(f'G5:G{4+N_AUS}')
for r in range(5, 5 + N_AUS):
    for col in (1, 8, 9): a.cell(row=r, column=col).number_format = 'DD.MM.YYYY'
    a.cell(row=r, column=5).number_format = EUR
# Beispielzeile (zum Überschreiben)
from datetime import date
for col, v in enumerate([date(2027, 3, 1), 'Planung & Behörden', 'Beispiel: Einreichplanung (überschreiben)', 'Musterplaner GmbH', 4800, '2027-015', 'Bezahlt', date(2027, 3, 10), None, ''], 1):
    a.cell(row=5, column=col, value=v)
for col, w in zip('ABCDEFGHIJ', [12, 26, 40, 26, 16, 14, 12, 12, 12, 30]): a.column_dimensions[col].width = w
a.freeze_panes = 'A5'
a.auto_filter.ref = f'A4:J{4+N_AUS}'

# ── Zahlungsplan ──
z = wb.create_sheet('Zahlungsplan')
z['A1'] = 'Zahlungsplan (Teil- und Abschlagsrechnungen)'; z['A1'].font = Font(bold=True, size=16, color=DUNKEL)
kopf = ['Fällig am', 'Firma', 'Beschreibung', 'Betrag', 'Status', 'Bezahlt am']
for i, t in enumerate(kopf, 1):
    c = z.cell(row=3, column=i, value=t); c.font = kopf_font; c.fill = kopf_fill
for r in range(4, 104):
    for col in (1, 6): z.cell(row=r, column=col).number_format = 'DD.MM.YYYY'
    z.cell(row=r, column=4).number_format = EUR
dv_z = DataValidation(type='list', formula1='"Offen,Bezahlt"', allow_blank=True); z.add_data_validation(dv_z); dv_z.add('E4:E103')
z['H3'] = 'Noch offen'; z['H3'].font = Font(bold=True)
z['H4'] = '=SUMIFS(D4:D103,E4:E103,"<>Bezahlt")'; z['H4'].number_format = EUR
for col, w in zip('ABCDEFGH', [12, 26, 40, 16, 12, 12, 2, 16]): z.column_dimensions[col].width = w
z.freeze_panes = 'A4'

wb.calculation.fullCalcOnLoad = True
wb.properties.title = 'Baukosten-Vorlage für den Hausbau'; wb.properties.creator = 'Planory (planory.at)'
os.makedirs(os.path.dirname(ZIEL), exist_ok=True)
wb.save(ZIEL); print('geschrieben:', os.path.normpath(ZIEL))
