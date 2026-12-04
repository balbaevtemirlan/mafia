#!/usr/bin/env bash
# Установка релея на сервер, где уже работает Caddy (https, порты 80/443 заняты).
# Релей ставится отдельной службой, а в существующий Caddyfile добавляется путь /relay. Остальное не меняется.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Запустите с sudo"; exit 1; }
REPO_RAW="${REPO_RAW:-https://raw.githubusercontent.com/balbaevtemirlan/mafia/main/relay}"
DIR=/opt/mafia-relay
CF=/etc/caddy/Caddyfile
say(){ echo; echo "==> $*"; }

say "1/4 Пакеты"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq && apt-get install -y -qq python3 python3-venv python3-pip curl ca-certificates >/dev/null

say "2/4 Релей"
id mafrelay >/dev/null 2>&1 || useradd --system --home "$DIR" --shell /usr/sbin/nologin mafrelay
mkdir -p "$DIR/data"
curl -fsSL "$REPO_RAW/relay.py" -o "$DIR/relay.py"
python3 -m venv "$DIR/venv"
"$DIR/venv/bin/pip" install -q --upgrade pip websockets
chown -R mafrelay:mafrelay "$DIR"
cat > /etc/systemd/system/mafia-relay.service <<UNIT
[Unit]
Description=Vecher igr relay
After=network-online.target
[Service]
User=mafrelay
Environment=RELAY_PORT=8787
Environment=RELAY_DATA=$DIR/data
ExecStart=$DIR/venv/bin/python $DIR/relay.py
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$DIR/data
PrivateTmp=true
MemoryMax=200M
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable --now mafia-relay
sleep 1; systemctl is-active mafia-relay

say "3/4 Caddy: добавляю путь /relay"
DOMAIN="$(grep -m1 -oE '[A-Za-z0-9.-]+\.sslip\.io' "$CF" || true)"
[ -n "$DOMAIN" ] || { echo "Не нашёл адрес в $CF"; exit 1; }
if grep -q '127.0.0.1:8787' "$CF"; then
  echo "Путь /relay уже добавлен"
else
  cp "$CF" "$CF.bak.$(date +%s)"
  python3 - "$CF" <<'PY'
import sys,re
p=sys.argv[1];s=open(p).read()
m=re.search(r'^([ \t]*)reverse_proxy 127\.0\.0\.1:8000[ \t]*$',s,re.M)
if not m: sys.exit('не нашёл reverse_proxy 127.0.0.1:8000')
i=m.group(1)
new=f"{i}handle /relay {{\n{i}\treverse_proxy 127.0.0.1:8787\n{i}}}\n{i}handle {{\n{i}\treverse_proxy 127.0.0.1:8000\n{i}}}"
open(p,'w').write(s[:m.start()]+new+s[m.end():])
PY
  if ! caddy validate --config "$CF" --adapter caddyfile >/dev/null 2>&1; then
    echo "Конфиг не прошёл проверку, возвращаю прежний"; cp "$(ls -t $CF.bak.* | head -1)" "$CF"; exit 1
  fi
  systemctl reload caddy
fi
sleep 2

say "4/4 Проверка"
"$DIR/venv/bin/python" - "$DOMAIN" <<'PY'
import asyncio,sys,json,websockets
async def t(d):
    async with websockets.connect(f'wss://{d}/relay',origin='https://balbaevtemirlan.github.io',open_timeout=15) as ws:
        await ws.send(json.dumps({'op':'reg','id':'selftest-'+str(id(ws))}))
        print('ответ релея:',await asyncio.wait_for(ws.recv(),5))
asyncio.run(t(sys.argv[1]))
PY
echo "ГОТОВО. RELAY_URL=wss://$DOMAIN/relay"
