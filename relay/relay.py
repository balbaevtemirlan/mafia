#!/usr/bin/env python3
"""Relay для «Вечера игр»: пересылает сообщения между телефонами и хранит последнее состояние партии.
Протокол (JSON-кадры):
  клиент -> сервер: {op:'reg',id}  {op:'conn',id,cid}  {op:'d',cid,d}  {op:'cx',cid}  {op:'get',id}  {op:'ping'}
  сервер -> клиент: {op:'open'}  {op:'copen',cid}  {op:'cin',cid}  {op:'d',cid,d}  {op:'cx',cid}  {op:'err',type,cid?}  {op:'saved',S}  {op:'pong'}
"""
import asyncio, json, os, re, sys, time
import websockets

PORT = int(os.environ.get('RELAY_PORT', '8787'))
DATA = os.environ.get('RELAY_DATA', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data'))
ORIGINS = [o for o in os.environ.get('RELAY_ORIGINS', 'https://balbaevtemirlan.github.io').split(',') if o]
MAX_SIZE = 8 * 1024 * 1024
KEEP_SECONDS = 3 * 24 * 3600
ID_RE = re.compile(r'^[A-Za-z0-9_\-]{3,64}$')

DEBUG = bool(os.environ.get('RELAY_DEBUG'))


def dbg(*a):
    if DEBUG:
        print(time.strftime('%H:%M:%S'), *a, flush=True)


rooms = {}      # id -> {'ws': host ws, 'conns': {cid: client ws}, 'last': dict|None, 'ts': float, 'dirty': bool}
os.makedirs(DATA, exist_ok=True)


def path_of(rid):
    return os.path.join(DATA, rid + '.json')


def load_saved(rid):
    try:
        with open(path_of(rid), encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return None


async def send(ws, obj):
    try:
        await ws.send(json.dumps(obj, ensure_ascii=False, separators=(',', ':')))
    except Exception:
        pass


async def drop_host(rid, ws):
    r = rooms.get(rid)
    if not r or r['ws'] is not ws:
        return
    r['ws'] = None
    for cid, cws in list(r['conns'].items()):
        await send(cws, {'op': 'cx', 'cid': cid})
    r['conns'].clear()


async def handler(ws):
    origin = ws.request.headers.get('Origin') if getattr(ws, 'request', None) else None
    if ORIGINS and origin and origin not in ORIGINS and not re.match(r'^https?://(localhost|127\.0\.0\.1)(:\d+)?$', origin):
        await ws.close(4003, 'origin')
        return
    my_room = None           # комната, где этот сокет — создатель
    my_conns = {}            # cid -> id комнаты, где этот сокет — клиент
    try:
        async for raw in ws:
            try:
                m = json.loads(raw)
            except Exception:
                continue
            if not isinstance(m, dict):
                continue
            op = m.get('op')
            if op == 'ping':
                await send(ws, {'op': 'pong'})
            elif op == 'reg':
                rid = m.get('id')
                if not isinstance(rid, str) or not ID_RE.match(rid):
                    await send(ws, {'op': 'err', 'type': 'invalid-id'})
                    continue
                r = rooms.get(rid)
                if r and r['ws'] is not None and r['ws'] is not ws:
                    await send(ws, {'op': 'err', 'type': 'unavailable-id'})
                    continue
                if not r:
                    r = rooms[rid] = {'ws': None, 'conns': {}, 'last': load_saved(rid), 'ts': time.time(), 'dirty': False}
                r['ws'] = ws
                r['ts'] = time.time()
                my_room = rid
                dbg('reg', rid)
                await send(ws, {'op': 'open'})
            elif op == 'conn':
                rid, cid = m.get('id'), m.get('cid')
                r = rooms.get(rid) if isinstance(rid, str) else None
                if not r or r['ws'] is None or not isinstance(cid, str) or len(cid) > 40:
                    await send(ws, {'op': 'err', 'type': 'peer-unavailable', 'cid': cid})
                    continue
                r['conns'][cid] = ws
                dbg('conn', rid, cid)
                my_conns[cid] = rid
                await send(r['ws'], {'op': 'cin', 'cid': cid})
                await send(ws, {'op': 'copen', 'cid': cid})
            elif op == 'd':
                cid = m.get('cid')
                if my_room and my_room in rooms and rooms[my_room]['ws'] is ws:
                    r = rooms[my_room]
                    cws = r['conns'].get(cid)
                    d = m.get('d')
                    if isinstance(d, dict) and d.get('t') == 's' and isinstance(d.get('S'), dict):
                        r['last'] = d['S']
                        r['ts'] = time.time()
                        r['dirty'] = True
                    if cws is not None:
                        await send(cws, {'op': 'd', 'cid': cid, 'd': d})
                elif cid in my_conns:
                    r = rooms.get(my_conns[cid])
                    if r and r['ws'] is not None:
                        await send(r['ws'], {'op': 'd', 'cid': cid, 'd': m.get('d')})
            elif op == 'cx':
                cid = m.get('cid')
                if my_room and my_room in rooms and rooms[my_room]['ws'] is ws:
                    cws = rooms[my_room]['conns'].pop(cid, None)
                    if cws is not None:
                        await send(cws, {'op': 'cx', 'cid': cid})
                elif cid in my_conns:
                    rid = my_conns.pop(cid)
                    r = rooms.get(rid)
                    if r:
                        r['conns'].pop(cid, None)
                        if r['ws'] is not None:
                            await send(r['ws'], {'op': 'cx', 'cid': cid})
            elif op == 'get':
                rid = m.get('id')
                r = rooms.get(rid) if isinstance(rid, str) else None
                S = (r or {}).get('last') or (load_saved(rid) if isinstance(rid, str) and ID_RE.match(rid) else None)
                await send(ws, {'op': 'saved', 'S': S})
    except websockets.ConnectionClosed:
        pass
    finally:
        dbg('closed', 'host' if my_room else 'client', my_room or list(my_conns.values()))
        if my_room:
            await drop_host(my_room, ws)
        for cid, rid in my_conns.items():
            r = rooms.get(rid)
            if r:
                r['conns'].pop(cid, None)
                if r['ws'] is not None:
                    await send(r['ws'], {'op': 'cx', 'cid': cid})


async def janitor():
    while True:
        await asyncio.sleep(2)
        now = time.time()
        for rid, r in list(rooms.items()):
            if r['dirty'] and r['last'] is not None:
                r['dirty'] = False
                try:
                    tmp = path_of(rid) + '.tmp'
                    with open(tmp, 'w', encoding='utf-8') as f:
                        json.dump(r['last'], f, ensure_ascii=False, separators=(',', ':'))
                    os.replace(tmp, path_of(rid))
                except Exception as e:
                    print('save error', e, file=sys.stderr)
            if r['ws'] is None and now - r['ts'] > KEEP_SECONDS:
                rooms.pop(rid, None)
                try:
                    os.remove(path_of(rid))
                except Exception:
                    pass
        # чистка старых файлов
        try:
            for fn in os.listdir(DATA):
                p = os.path.join(DATA, fn)
                if fn.endswith('.json') and now - os.path.getmtime(p) > KEEP_SECONDS and fn[:-5] not in rooms:
                    os.remove(p)
        except Exception:
            pass


async def main():
    async with websockets.serve(handler, '127.0.0.1', PORT, max_size=MAX_SIZE, ping_interval=5, ping_timeout=10, compression=None):
        print('relay on', PORT, flush=True)
        await janitor()


if __name__ == '__main__':
    asyncio.run(main())
