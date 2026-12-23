"""Жеребьёвка «Тайного Санты» по ответам Google Формы.
Вход: CSV ответов формы (колонки: имя, ссылка на подарок, пожелания, секретное слово).
Выход: santa.json — каждая пара зашифрована секретным словом дарящего (PBKDF2-SHA256 + AES-GCM),
так её расшифровывает страница сайта. Секретные слова в файл не попадают.
Запуск: python3 tools/santa_draw.py answers.csv santa.json [--budget "15 000 ₸"] [--date "..."] [--ex "Имя1|Имя2" ...] [--no "Даритель>Получатель" ...]
"""
import csv, json, os, sys, base64, random, re, argparse
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ITER = 150000
ALIASES = [('Помощник Аяз Ата','🎅'),('Снежный Барс','🐆'),('Мандариновый Гном','🍊'),('Пряничный Человечек','🍪'),('Северный Олень','🦌'),('Хрустальная Снежинка','❄️'),('Полярная Сова','🦉'),('Шоколадный Эльф','🍫'),('Ледяной Ёжик','🦔'),('Звёздный Сурок','⭐'),('Тайный Снеговик','☃️'),('Медовый Баурсак','🍩'),('Серебряный Колокольчик','🔔'),('Сонный Пингвин','🐧'),('Огонёк Гирлянды','✨'),('Ворчливый Морж','🦭'),('Корица в Шарфе','🧣'),('Мятный Леденец','🍬'),('Ночная Ёлочка','🎄'),('Пушистый Корсак','🦊')]
b64 = lambda b: base64.b64encode(b).decode()
normw = lambda w: re.sub(r'\s+', '', (w or '').lower().replace('ё', 'е'))
normn = lambda n: re.sub(r'\s+', ' ', (n or '').lower().replace('ё', 'е')).strip()

def short(h):
    l = h.lower()
    return 'Подарки (сумма до 15 000 ₸)' if 'ссылк' in l else 'Пожелания' if 'пожелан' in l else h

def col(head, *keys):
    for i, h in enumerate(head):
        if any(k in h.lower() for k in keys): return i
    return None

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('csv'); ap.add_argument('out')
    ap.add_argument('--budget', default='15 000 ₸'); ap.add_argument('--date', default=''); ap.add_argument('--ex', action='append', default=[]); ap.add_argument('--no', action='append', default=[])
    a = ap.parse_args()
    rows = list(csv.reader(open(a.csv, encoding='utf-8')))
    head, body = rows[0], [r for r in rows[1:] if any(c.strip() for c in r)]
    ni, wi = col(head, 'имя', 'name'), col(head, 'секрет', 'слово', 'пароль')
    skip = {ni, wi} | {i for i, h in enumerate(head) if re.search(r'отметка времени|timestamp|почт|email', h, re.I)}
    people = {}
    for r in body:  # последняя анкета человека перекрывает прошлые
        name = (r[ni] if ni is not None else '').strip()
        if not name: continue
        people[normn(name)] = {'name': name, 'word': normw(r[wi]), 'w': [[short(head[i]), r[i].strip()] for i in range(len(head)) if i not in skip and i < len(r) and r[i].strip()]}
    P = list(people.values()); n = len(P)
    if n < 3: sys.exit(f'Мало участников: {n}')
    words = [p['word'] for p in P]
    if '' in words: sys.exit('У кого-то пустое секретное слово: ' + ', '.join(p['name'] for p in P if not p['word']))
    if len(set(words)) != n: sys.exit('Совпадают секретные слова, попросите сменить: ' + ', '.join(p['name'] for p in P if words.count(p['word']) > 1))
    ex = [tuple(normn(x) for x in e.split('|')) for e in a.ex]
    no = {tuple(normn(x) for x in e.split('>')) for e in a.no}  # одностороннее: первый не дарит второму
    unknown = {x for e in list(ex) + list(no) for x in e} - set(people)
    if unknown: sys.exit('Нет таких участников: ' + ', '.join(sorted(unknown)))
    bad = lambda g, r: g is r or (normn(g['name']), normn(r['name'])) in no or any({normn(g['name']), normn(r['name'])} == set(e) for e in ex)
    rnd = random.SystemRandom()
    for _ in range(100000):  # один большой круг: никто не дарит сам себе и пары «друг другу» не бывает
        order = P[:]; rnd.shuffle(order)
        pairs = [(order[i], order[(i + 1) % n]) for i in range(n)]
        if not any(bad(g, r) for g, r in pairs): break
    else: sys.exit('Не получается распределить с такими исключениями')
    al = ALIASES[:]; rnd.shuffle(al)
    items, reveal = [], []
    for k, (g, r) in enumerate(pairs):
        salt, iv = os.urandom(16), os.urandom(12)
        key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(g['word'].encode())
        data = {'to': r['name'], 'w': r['w'], 'al': al[k % len(al)][0], 'ae': al[k % len(al)][1]}
        items.append({'s': b64(salt), 'iv': b64(iv), 'c': b64(AESGCM(key).encrypt(iv, json.dumps(data, ensure_ascii=False).encode(), None))})
        reveal.append({'from': g['name'], 'to': r['name'], 'al': data['al'], 'ae': data['ae']})
    rnd.shuffle(items)
    old = json.load(open(a.out, encoding='utf-8')) if os.path.exists(a.out) else {}
    out = {**{k: old[k] for k in ('form', 'deadline') if k in old}, 'state': 'drawn', 'budget': a.budget, 'date': a.date, 'iter': ITER, 'n': n, 'items': items}
    json.dump(out, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False)
    # раскрытие хранится отдельно и НЕ публикуется до дня обмена
    json.dump(reveal, open(a.out + '.reveal-private.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(f'Готово: {n} участников')

if __name__ == '__main__': main()
