#!/usr/bin/env bash
# 빌드 결과를 JCloud 인스턴스의 nginx에 배포합니다.
# 사용법: JCLOUD_KEY=~/.ssh/키.pem JCLOUD_PORT=SSH포트 ./deploy/deploy.sh
set -euo pipefail

HOST="${JCLOUD_HOST:-s.jedutools.io}"
PORT="${JCLOUD_PORT:?SSH 포트를 JCLOUD_PORT로 지정하세요 (예: 11199)}"
KEY="${JCLOUD_KEY:?키 파일 경로를 JCLOUD_KEY로 지정하세요}"
SSH=(ssh -i "$KEY" -p "$PORT" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new "ubuntu@$HOST")

cd "$(dirname "$0")/.."
npm run build

# 업로드 후 한 번에 교체해, 배포 중에도 이전 버전이 계속 열리게 합니다.
# 맥 전용 파일 속성은 빼고 묶습니다.
COPYFILE_DISABLE=1 tar --no-xattrs --no-mac-metadata -czf - -C dist . | "${SSH[@]}" 'rm -rf ~/fridge-dig-upload && mkdir -p ~/fridge-dig-upload && tar -xzf - -C ~/fridge-dig-upload'
"${SSH[@]}" 'cat > ~/fridge-dig.nginx.conf' < deploy/nginx.conf
"${SSH[@]}" 'bash -s' <<'REMOTE'
set -euo pipefail
if ! command -v nginx >/dev/null; then
  sudo apt-get update -qq
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nginx
fi
sudo install -m 644 ~/fridge-dig.nginx.conf /etc/nginx/sites-available/fridge-dig
sudo ln -sf /etc/nginx/sites-available/fridge-dig /etc/nginx/sites-enabled/fridge-dig
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo rm -rf /var/www/fridge-dig.new
sudo cp -r ~/fridge-dig-upload /var/www/fridge-dig.new
sudo chmod -R a+rX /var/www/fridge-dig.new
[ -d /var/www/fridge-dig ] && sudo mv /var/www/fridge-dig /var/www/fridge-dig.old
sudo mv /var/www/fridge-dig.new /var/www/fridge-dig
sudo rm -rf /var/www/fridge-dig.old
sudo systemctl enable --now nginx >/dev/null 2>&1
sudo systemctl reload nginx
curl -fsS -o /dev/null -w 'server local check: HTTP %{http_code}\n' http://127.0.0.1/
REMOTE
echo "배포 완료"
