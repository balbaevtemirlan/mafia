#!/usr/bin/env bash
# Установка релея «Вечера игр» на Linux-сервер (Ubuntu/Debian/Oracle Linux). Запуск: sudo bash install.sh
# Ставит: relay (Python, служба mafia-relay) + Caddy (https с бесплатным сертификатом, адрес вида 1-2-3-4.sslip.io).
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Запустите с sudo: sudo bash install.sh"; exit 1; }
REPO_RAW="${REPO_RAW:-https://raw.githubusercontent.com/balbaevtemirlan/mafia/main/relay}"
DIR=/opt/mafia-relay
say(){ echo; echo "==> $*"; }

say "1/6 Пакеты"
if command -v apt-get >/dev/null; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq && apt-get install -y -qq python3 python3-venv python3-pip curl ca-certificates iptables >/dev/null
elif command -v dnf >/dev/null; then
  dnf install -y -q python3 python3-pip curl ca-certificates iptables >/dev/null
else echo "Не знаю этот дистрибутив (нет apt/dnf)"; exit 1; fi

say "2/6 Проверка портов 80 и 443"
BUSY=""
for p in 80 443; do
  if ss -ltnH "sport = :$p" 2>/dev/null | grep -q .; then
    if ! ss -ltnpH "sport = :$p" 2>/dev/null | grep -q caddy; then BUSY="$BUSY $p"; fi
  fi
done
if [ -n "$BUSY" ]; then
  echo "ПОРТ(Ы) УЖЕ ЗАНЯТЫ:$BUSY. Вот чем:"; ss -ltnpH 2>/dev/null | grep -E ":(80|443)\s" || true
  echo "Скиньте этот вывод Claude, он подберёт другой вариант."; exit 2
fi

say "3/6 Релей"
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
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable --now mafia-relay
sleep 1; systemctl is-active mafia-relay

say "4/6 Адрес"
if [ -z "${DOMAIN:-}" ]; then
  IP="$(curl -4fsS --max-time 8 https://api.ipify.org || curl -4fsS --max-time 8 https://ifconfig.me)"
  DOMAIN="${IP//./-}.sslip.io"
fi
echo "Адрес: $DOMAIN"

say "5/6 Caddy (https)"
if ! command -v caddy >/dev/null; then
  case "$(uname -m)" in x86_64) A=amd64;; aarch64|arm64) A=arm64;; *) echo "архитектура $(uname -m) не поддерживается"; exit 1;; esac
  curl -fsSL "https://caddyserver.com/api/download?os=linux&arch=$A" -o /usr/local/bin/caddy
  chmod +x /usr/local/bin/caddy
fi
id caddy >/dev/null 2>&1 || useradd --system --home /var/lib/caddy --create-home --shell /usr/sbin/nologin caddy
mkdir -p /etc/caddy
cat > /etc/caddy/Caddyfile <<CF
$DOMAIN {
	encode off
	reverse_proxy 127.0.0.1:8787
}
CF
cat > /etc/systemd/system/caddy-mafia.service <<UNIT
[Unit]
Description=Caddy for Vecher igr relay
After=network-online.target
[Service]
User=caddy
ExecStart=/usr/local/bin/caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
AmbientCapabilities=CAP_NET_BIND_SERVICE
Restart=always
RestartSec=2
[Install]
WantedBy=multi-user.target
UNIT

say "6/6 Фаервол сервера и запуск"
if command -v firewall-cmd >/dev/null && systemctl is-active --quiet firewalld; then
  firewall-cmd --permanent --add-port=80/tcp --add-port=443/tcp >/dev/null && firewall-cmd --reload >/dev/null
else
  for p in 80 443; do iptables -C INPUT -p tcp --dport $p -j ACCEPT 2>/dev/null || iptables -I INPUT 1 -p tcp --dport $p -j ACCEPT; done
  command -v netfilter-persistent >/dev/null && netfilter-persistent save >/dev/null 2>&1 || { [ -d /etc/iptables ] && iptables-save > /etc/iptables/rules.v4 || true; }
fi
systemctl daemon-reload && systemctl enable --now caddy-mafia
echo "Жду сертификат (до 60 секунд)…"
OK=0
for i in $(seq 1 20); do
  if curl -fsS --max-time 6 "https://$DOMAIN/" -o /dev/null 2>/dev/null || curl -sS --max-time 6 -o /dev/null -w '%{http_code}' "https://$DOMAIN/" 2>/dev/null | grep -qE '^(4|2)'; then OK=1; break; fi
  sleep 3
done
echo
if [ "$OK" = 1 ]; then
  echo "ГОТОВО. RELAY_URL=wss://$DOMAIN"
else
  echo "Сертификат пока не получен. Скорее всего, в Oracle Cloud закрыты входящие порты 80 и 443."
  echo "Откройте их: Networking → Virtual cloud networks → ваша сеть → Security Lists → Add Ingress Rules:"
  echo "  Source CIDR 0.0.0.0/0, TCP, Destination port 80,443 — и запустите скрипт ещё раз."
  echo "Адрес, который будет работать: wss://$DOMAIN"
fi
