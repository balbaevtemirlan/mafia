#!/usr/bin/env python3
"""Собирает базу старой части для «Фортуны ФК» из открытого набора sofifa (players_15.csv и такие же).
Запуск: python3 tools/fortuna_era.py players_15.csv 15 > fortuna/players15.json
Легенды берутся из fortuna/players.json и списка EXTRA; кто в той части ещё играл на уровне, выходит обычной карточкой."""
import csv, json, os, re, sys
src, era = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
now = json.load(open(os.path.join(HERE, '../fortuna/players.json'), encoding='utf8'))
known = {r[0]: r for r in now if r[8] != 'Легенды'}
LEAGUE = {'English Premier League': 'АПЛ', 'Spain Primera Division': 'Ла Лига', 'Italian Serie A': 'Серия A', 'German 1. Bundesliga': 'Бундеслига', 'French Ligue 1': 'Лига 1', 'USA Major League Soccer': 'МЛС', 'Saudi Abdul L. Jameel League': 'Саудовская лига'}
TOP = ('АПЛ', 'Ла Лига', 'Серия A', 'Бундеслига', 'Лига 1')
CLUB = dict(q.split('=') for q in '''FC Barcelona=Barcelona|Real Madrid CF=Real Madrid|Atlético de Madrid=Atlético Madrid|FC Bayern München=Bayern|Paris Saint-Germain=PSG|Tottenham Hotspur=Tottenham|Newcastle United=Newcastle|West Ham United=West Ham|West Bromwich Albion=West Bromwich|Queens Park Rangers=QPR|Leicester City=Leicester|Swansea City=Swansea|Sevilla FC=Sevilla|Valencia CF=Valencia|Málaga CF=Málaga|Villarreal CF=Villarreal|Athletic Club de Bilbao=Athletic Club|Deportivo de La Coruña=Deportivo|Levante Unión Deportiva=Levante|RCD Espanyol de Barcelona=Espanyol|Elche CF=Elche|Unión Deportiva Almería=Almería|RC Celta de Vigo=Celta|Granada CF=Granada|Córdoba CF=Córdoba|AC Milan=Milan|Torino F.C.=Torino|Udinese Calcio=Udinese|U.C. Sampdoria=Sampdoria|Hellas Verona=Verona|Chievo Verona=Chievo|U.S. Sassuolo Calcio=Sassuolo|FC Schalke 04=Schalke 04|Eintracht Frankfurt=Eintracht|1. FSV Mainz 05=Mainz 05|Bayer 04 Leverkusen=Bayer Leverkusen|SV Werder Bremen=Werder|FC Augsburg=Augsburg|1. FC Köln=Köln|Sport-Club Freiburg=SC Freiburg|SC Paderborn 07=Paderborn|AS Monaco=Monaco|AS Saint-Étienne=Saint-Étienne|Olympique Lyonnais=Lyon|Stade Rennais FC=Rennes|Olympique de Marseille=Marseille|LOSC Lille=Lille|Montpellier Hérault SC=Montpellier|FC Girondins de Bordeaux=Bordeaux|Stade de Reims=Reims|FC Nantes=Nantes|Toulouse Football Club=Toulouse|OGC Nice=Nice|FC Lorient=Lorient|SC Bastia=Bastia|En Avant de Guingamp=Guingamp|Évian Thonon Gaillard FC=Évian|FC Metz=Metz|Stade Malherbe Caen=Caen|Racing Club de Lens=Lens'''.split('|'))
NATION = {'Netherlands': 'Holland', 'Guinea Bissau': 'Guinea-Bissau'}
# имя целиком для тех, кого набор записал странно
NAME = {41: 'Andrés Iniesta', 10535: 'Xavi', 5479: 'Iker Casillas', 152729: 'Gerard Piqué', 189511: 'Sergio Busquets', 150724: 'Joe Hart', 189358: 'Shinji Kagawa', 16254: 'Tim Howard', 198710: 'James Rodríguez', 146530: 'Dani Alves', 178088: 'Juan Mata', 162895: 'Cesc Fàbregas', 193747: 'Koke', 181783: 'Mario Mandžukić', 49369: 'Fernando Torres', 162131: 'Fernando Llorente', 24630: 'Pepe Reina', 121939: 'Philipp Lahm', 177610: 'Javi Martínez'}
SHORT = {198710: 'James', 121939: 'Lahm', 158023: 'Messi', 49369: 'Torres', 45197: 'Xabi Alonso', 24630: 'Reina', 5479: 'Casillas'}
POS = {158023: ('RW', ['ST', 'CAM']), 20801: ('LW', ['ST', 'LM'])}
FIXP = {'CF': 'ST', 'LWB': 'LB', 'RWB': 'RB'}
# легенды, которых нет в основной базе: закончили до 2014 года
EXTRA = '''Eric Cantona|Cantona|91|ST|CAM|France|80 89 86 90 45 86
Alan Shearer|Shearer|91|ST||England|80 93 76 80 46 88
Michael Laudrup|Laudrup|92|CAM|LW|Denmark|84 86 94 95 42 66
Gheorghe Hagi|Hagi|91|CAM|LW|Romania|82 88 92 92 40 70
Carlos Valderrama|Valderrama|88|CAM|CM|Colombia|68 74 94 90 45 66
Juan Román Riquelme|Riquelme|90|CAM||Argentina|66 85 94 92 38 72
Rui Costa|Rui Costa|90|CAM|CM|Portugal|76 84 93 90 52 70
Michael Ballack|Ballack|89|CM|CAM,CDM|Germany|74 87 86 84 78 87
Deco|Deco|88|CM|CAM|Portugal|74 80 90 90 66 68
Edgar Davids|Davids|89|CDM|CM|Holland|85 72 82 85 88 86
Clarence Seedorf|Seedorf|90|CM|CDM,CAM|Holland|80 84 87 87 78 87
Roy Keane|Keane|90|CDM|CM|Republic of Ireland|77 74 84 80 89 91
Marcel Desailly|Desailly|91|CB|CDM|France|80 50 70 70 93 91
Lilian Thuram|Thuram|91|RB|CB|France|86 48 74 74 93 89
Laurent Blanc|Blanc|90|CB||France|68 66 80 77 92 84
Bixente Lizarazu|Lizarazu|88|LB||France|88 56 78 82 86 80
Fernando Hierro|Hierro|90|CB|CDM|Spain|70 78 84 72 90 86
Ronald Koeman|Koeman|91|CB|CDM|Holland|64 86 88 74 90 84
Jaap Stam|Stam|89|CB||Holland|78 42 62 64 91 93
Sol Campbell|Campbell|88|CB||England|76 42 60 62 90 90
Paul Gascoigne|Gascoigne|88|CAM|CM|England|80 84 88 92 58 80
Gianfranco Zola|Zola|89|ST|CAM|Italy|84 88 88 92 38 60
Christian Vieri|Vieri|90|ST||Italy|82 93 68 80 40 91
Filippo Inzaghi|Inzaghi|87|ST||Italy|83 91 64 78 32 70
Hernán Crespo|Crespo|89|ST||Argentina|83 91 72 83 38 80
David Trezeguet|Trezeguet|88|ST||France|76 92 68 80 36 82
Romário|Romário|93|ST||Brazil|91 96 80 93 34 72
Hugo Sánchez|Sánchez|91|ST||Mexico|87 94 76 88 36 78
Juninho Pernambucano|Juninho|87|CM|CAM|Brazil|72 88 92 85 62 72
Robert Pirès|Pirès|88|LM|LW,CAM|France|83 85 87 89 48 68
Jean-Marie Pfaff|Pfaff|88|GK||Belgium|88 86 74 90 54 87
David Seaman|Seaman|88|GK||England|87 88 78 86 48 89'''
I = lambda r, k: int(float(r[k])) if r[k] not in ('', None) else None
def latin(s): return not re.search(r'[^\u0000-\u024f\u1e00-\u1eff\' .\-’]', s)
def names(r, pid):
    s = r['short_name'].strip(); m = re.match(r'^(\S)\.\s*(.+)$', s); short = m.group(2) if m else s
    if pid in known: nm, sh = known[pid][1], known[pid][2]
    elif m:
        f = next((w for w in r['long_name'].split() if w[0] == m.group(1)), None) if latin(r['long_name']) else None
        nm, sh = (f + ' ' + short if f else short), short
    else: nm = sh = s
    return NAME.get(pid, nm), SHORT.get(pid, sh)
out, seen = [], set()
for r in csv.DictReader(open(src, encoding='utf8')):
    pid, ovr, lg = int(r['sofifa_id']), int(r['overall']), LEAGUE.get(r['league_name'], 'Другая лига')
    if not r['club_name'] or ovr < (70 if lg in TOP else 77): continue
    ps = []
    for p in r['player_positions'].split(', '):
        p = FIXP.get(p, p)
        if p not in ps: ps.append(p)
    if r['player_positions'].startswith('CF') and 'CAM' not in ps: ps.append('CAM')
    pos, alt = POS.get(pid, (ps[0], ps[1:])); nm, sh = names(r, pid); g = lambda k: I(r, k)
    com, base = g('mentality_composure') or g('movement_reactions'), dict(lpa=g('skill_long_passing'), cro=g('attacking_crossing'), hea=g('attacking_heading_accuracy'), sta=g('power_stamina'), agg=g('mentality_aggression'), pen=g('mentality_penalties'), fka=g('skill_fk_accuracy'))
    if pos == 'GK':
        d, h, k, po, re_, sp = [g('goalkeeping_' + q) for q in ('diving', 'handling', 'kicking', 'positioning', 'reflexes', 'speed')]; sp = sp or 50
        face = [d, h, k, re_, sp, po]; sk = [sp, max(45, k - 8), 45, 45, g('power_strength'), k, 30, 30, 30, 40, base['sta'], base['agg'], com, base['pen'], base['fka'], round((d + h + re_ + po) / 4 * .6 + ovr * .4)]
    else:
        face = [g(q) for q in ('pace', 'shooting', 'passing', 'dribbling', 'defending', 'physic')]
        sk = [face[0], g('attacking_short_passing'), face[3], face[4], face[5], base['lpa'], g('attacking_finishing'), g('power_long_shots'), base['cro'], base['hea'], base['sta'], base['agg'], com, base['pen'], base['fka'], 12]
    na = r['nationality_name']; out.append([pid, nm, sh, ovr, pos, alt, r['dob'], CLUB.get(r['club_name'], r['club_name']), lg, NATION.get(na, na), face, sk])
act, leg = {}, []
for r in out:
    if r[1] not in act or act[r[1]][3] < r[3]: act[r[1]] = r
for i, l in enumerate(EXTRA.split('\n')):
    n, sh, o, po, al, na, f = l.split('|'); f = [int(x) for x in f.split()]; o = int(o); wide = po[0] in 'LR' or 'W' in al
    sk = [50, 68, 45, 45, 80, 76, 30, 30, 30, 40, 60, 45, 88, 40, 30, o] if po == 'GK' else [f[0], f[2], f[3], f[4], f[5], f[2] - 1, f[1], f[1] - 2, f[2] - (3 if wide else 9), {'CB': 88, 'ST': 86}.get(po, 70), 85, 74 if f[4] > 75 else 62, o + 1, max(50, f[1] - 1), max(45, f[2] - 8), 12]
    leg.append([900101 + i, n, sh, o, po, al.split(',') if al else [], '', 'Легенды', 'Легенды', na, f, sk])
gone = []
for r in [q for q in now if q[8] == 'Легенды'] + leg:
    a = act.get(r[1])
    if a and r[3] - a[3] < 11: gone.append(r[1]); continue
    if a: out.remove(a)
    out.append(r)
out.sort(key=lambda r: (-r[3], r[0]))
print('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in out) + '\n]')
print(len(out), 'игроков; легенд', sum(r[8] == 'Легенды' for r in out), '; ещё играли:', ', '.join(gone), file=sys.stderr)
