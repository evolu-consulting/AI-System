#!/usr/bin/env bash
# sohoptac2 · chạy TRÊN máy chủ (deploy.ps1 gọi). Sinh bí mật MỘT lần (không ghi đè, không in giá trị nào), chuẩn bị thư mục dữ
# liệu, bản sao đăng nhập Claude và CLI. Chỉ đụng ~/workspace/sohoptac2.
set -euo pipefail
cd "$(dirname "$0")"
umask 077
rnd() { openssl rand -hex "$1"; }

if [ -f .env ]; then echo "gen-env: .env đã có — giữ nguyên"; else
  OWNER_PW=$(rnd 24); ADMIN_API_PW=$(rnd 24); HUB_API_PW=$(rnd 24); RT_PW=$(rnd 24)
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  openssl genpkey -algorithm ed25519 -out "$tmp/jwt.pem" 2>/dev/null
  openssl pkey -in "$tmp/jwt.pem" -pubout -out "$tmp/jwt.pub"
  oneline() { awk '{printf "%s\\n", $0}' "$1"; }
  P_CONTRACTS=18431; P_ADMIN=18432; P_CHAT=18433; P_HUB=18434
  ORIGINS="http://localhost:$P_CONTRACTS,http://localhost:$P_ADMIN,http://localhost:$P_CHAT,http://localhost:$P_HUB"
  cat > .env <<EOF
S2_UID=$(id -u)
S2_GID=$(id -g)
S2_PORT_CONTRACTS=$P_CONTRACTS
S2_PORT_ADMIN=$P_ADMIN
S2_PORT_CHAT=$P_CHAT
S2_PORT_HUB=$P_HUB
S2_PUBLIC_ADMIN_URL=http://localhost:$P_ADMIN
S2_PUBLIC_CHAT_URL=http://localhost:$P_CHAT
S2_PUBLIC_HUB_URL=http://localhost:$P_HUB
S2_PUBLIC_COMMUNITY_URL=http://localhost:$P_CONTRACTS/community
PG_OWNER_PASSWORD=$OWNER_PW
APP_ENV=production
LOG_LEVEL=info
LOG_FORMAT=json
DATABASE_URL=postgres://s2_owner:$OWNER_PW@pg:5432/ai_system
ADMIN_API_DATABASE_URL=postgres://admin_api:$ADMIN_API_PW@pg:5432/ai_system
HUB_DATABASE_URL=postgres://hub_api:$HUB_API_PW@pg:5432/ai_system
AGENT_RT_DATABASE_URL=postgres://agent_runtime:$RT_PW@pg:5432/ai_system
REDIS_URL=redis://redis:6379
JWT_PRIVATE_KEY="$(oneline "$tmp/jwt.pem")"
JWT_PUBLIC_KEY="$(oneline "$tmp/jwt.pub")"
JWT_KID=s2-$(date +%Y-%m)
SECRET_MASTER_KEY=$(openssl rand -base64 32)
HUB_SECRETS_KEY=$(openssl rand -base64 32)
HUB_INTERNAL_TOKEN=$(openssl rand -base64 36 | tr -d '\n')
SEED_ADMIN_USERNAME=admin
PORT=3001
TRUST_PROXY_HOPS=1
CORS_ORIGINS=$ORIGINS
ADMIN_WEB_URL=http://localhost:$P_ADMIN
ADMIN_HUB_URL=http://hub-api:4000
HUB_PORT=4000
HUB_CORS_ORIGINS=$ORIGINS
HUB_PUBLIC_INTERNAL_URL=http://hub-api:4000
HUB_STUDIO_DIST=/app/apps/studio-web/dist
HUB_ATTACH_DRIVER=local
HUB_ATTACH_DIR=/data/attachments
HUB_SEED_PROFILE=claude-sub-1
HUB_NOTIFY_BASE_URL=http://localhost:$P_CONTRACTS
HUB_NOTIFY_MODE=off
AI_PROVIDER=subscription
AI_SUB_CLI_PATH=/opt/claude/claude
AI_SUB_CLAUDE_CONFIG_DIR=/claude-home/.claude
AI_SUB_MAX_CONCURRENCY=2
EOF
  chmod 600 .env
  echo "gen-env: đã tạo .env (600). SAO LƯU: mất SECRET_MASTER_KEY/HUB_SECRETS_KEY = mất mọi secret đã lưu."
fi

# --- Domain (S2_DOMAIN) -------------------------------------------------------------------------------------------------
# S2_DOMAIN=evoluconsulting.com bash gen-env.sh  => URL cong khai = https://{app-test,ai-test-admin,ai-test,ai-test-hub}.<domain>; CORS gom CA https
# lan localhost (tunnel van chay); TRUST_PROXY_HOPS=3 (host nginx -> edge-proxy -> web). S2_DOMAIN=none => ve che do tunnel. Khong dat
# bien => giu che do da ghi trong .env (S2_DOMAIN=...). Chi sua cac khoa URL/CORS/hops, idempotent; sao luu .env.bak-domain MOT lan.
# Cookie refresh da Secure (APP_ENV=production; Chrome van nhan Secure tren http://localhost) va nginx `web` giu X-Forwarded-Proto.
# Sau khi doi: build lai web (PUBLIC_* nhung luc build) + `up -d` (deploy.ps1 -Domain lam het) + s2-app-urls.ts cho app_catalog.
envget() { grep -m1 "^$1=" .env | cut -d= -f2- || true; }
setkv() { local tmp; tmp=$(mktemp); awk -v k="$1" -v v="$2" 'BEGIN{FS=OFS="="} $1==k{print k "=" v; d=1; next} {print} END{if(!d) print k "=" v}' .env > "$tmp"; cat "$tmp" > .env; rm -f "$tmp"; }
D_IN="${S2_DOMAIN-}"; D_OLD="$(envget S2_DOMAIN)"
if [ "$D_IN" = "none" ]; then MODE=tunnel; D=""; elif [ -n "$D_IN" ]; then MODE=domain; D="$D_IN"; elif [ -n "$D_OLD" ]; then MODE=domain; D="$D_OLD"; else MODE=keep; D=""; fi
# S2_HOSTS=prod|test (cutover): prod = app./ai-admin./ai./ai-hub.<domain>; test = ...-test hosts (mac dinh, hoac giu gia tri da ghi trong .env).
# CORS luon gom CA HAI bo host https + origin localhost (tunnel). Nho: doi S2_HOSTS can build lai web (PUBLIC_* nhung luc build).
H_IN="${S2_HOSTS-}"; H_OLD="$(envget S2_HOSTS)"; H="${H_IN:-${H_OLD:-test}}"
[[ "$H" == prod || "$H" == test ]] || { echo "gen-env: S2_HOSTS phai la prod|test"; exit 2; }
[ -z "$H_IN" ] || [ "$MODE" = domain ] || { echo "gen-env: S2_HOSTS can che do domain (dat S2_DOMAIN)"; exit 2; }
# CR-119 (2026-11-05): app[-test].<d> la host web gop DUY NHAT (SHT o goc, Community o /community); sohoptac[-test] bo. S2_APP_HOST_LIVE cu trong .env => xoa.
sed -i '/^S2_APP_HOST_LIVE=/d' .env
LOCAL=""
# CR-119: bo cong/host community cu => xoa khoa S2_PORT_COMMUNITY trong .env cu.
sed -i '/^S2_PORT_COMMUNITY=/d' .env
for k in CONTRACTS ADMIN CHAT HUB; do LOCAL="$LOCAL${LOCAL:+,}http://localhost:$(envget S2_PORT_$k)"; done
if [ "$MODE" != keep ]; then
  [ -f .env.bak-domain ] || { cp -p .env .env.bak-domain; chmod 600 .env.bak-domain; }
  if [ "$MODE" = domain ]; then
    [[ "$D" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || { echo "gen-env: S2_DOMAIN khong hop le"; exit 2; }
    T_C="https://app-test.$D"; T_A="https://ai-test-admin.$D"; T_H="https://ai-test-hub.$D"; T_CH="https://ai-test.$D"
    P_C="https://app.$D"; P_A="https://ai-admin.$D"; P_H="https://ai-hub.$D"; P_CH="https://ai.$D"
    # CR-119 (2026-11-05): bo host community[-test].<d> (khong con trong CORS/edge); Community = <host app>/community.
    if [ "$H" = prod ]; then U_C="$P_C"; U_A="$P_A"; U_H="$P_H"; U_CH="$P_CH"; else U_C="$T_C"; U_A="$T_A"; U_H="$T_H"; U_CH="$T_CH"; fi
    U_CM="$U_C/community"
    setkv S2_DOMAIN "$D"; setkv S2_HOSTS "$H"; setkv TRUST_PROXY_HOPS 3
    ORIG="$P_C,$P_A,$P_CH,$P_H,$T_C,$T_A,$T_CH,$T_H,$LOCAL"
  else
    U_C="http://localhost:$(envget S2_PORT_CONTRACTS)"; U_A="http://localhost:$(envget S2_PORT_ADMIN)"
    U_CH="http://localhost:$(envget S2_PORT_CHAT)"; U_H="http://localhost:$(envget S2_PORT_HUB)"; U_CM="$U_C/community"
    setkv S2_DOMAIN ""; setkv S2_HOSTS ""; setkv TRUST_PROXY_HOPS 1
    ORIG="$LOCAL"
  fi
  setkv S2_PUBLIC_CONTRACTS_URL "$U_C"; setkv S2_PUBLIC_ADMIN_URL "$U_A"; setkv S2_PUBLIC_CHAT_URL "$U_CH"; setkv S2_PUBLIC_HUB_URL "$U_H"; setkv S2_PUBLIC_COMMUNITY_URL "$U_CM"
  # CR-202: Stitch (app ngoai) = <host app>/stitch, CHI khi da dat S2_STITCH_UPSTREAM (tay, trong .env) va o che do domain; khong thi de trong.
  grep -q '^S2_STITCH_UPSTREAM=' .env || setkv S2_STITCH_UPSTREAM ""
  grep -q '^S2_STITCH_CA_FILE=' .env || setkv S2_STITCH_CA_FILE ""; grep -q '^S2_STITCH_SSL_NAME=' .env || setkv S2_STITCH_SSL_NAME ""
  if [ "$MODE" = domain ] && [ -n "$(envget S2_STITCH_UPSTREAM)" ]; then setkv S2_PUBLIC_STITCH_URL "$U_C/stitch"; else setkv S2_PUBLIC_STITCH_URL ""; fi
  # CR-104: hub tu kiem URL cong khai CHI o che do domain (tunnel/localhost la chinh container hub => khong kiem; de trong = "chua cau hinh").
  if [ "$MODE" = domain ]; then setkv OPS_PUBLIC_URLS "$U_C,$U_CH,$U_A,$U_H,$U_CM"; else setkv OPS_PUBLIC_URLS ""; fi
  setkv CORS_ORIGINS "$ORIG"; setkv HUB_CORS_ORIGINS "$ORIG"; setkv ADMIN_WEB_URL "$U_A"; setkv HUB_NOTIFY_BASE_URL "$U_C"
  echo "gen-env: che do $MODE ${D:+($D, hosts=$H)} - da cap nhat URL/CORS/TRUST_PROXY_HOPS trong .env; can build lai web + up -d"
elif ! grep -q '^S2_PUBLIC_CONTRACTS_URL=' .env; then
  setkv S2_PUBLIC_CONTRACTS_URL "http://localhost:$(envget S2_PORT_CONTRACTS)"
fi
# CR-118: .env cu (host rieng community / localhost:18435) => doi sang <contracts>/community (idempotent; ket thuc bang /community thi giu).
CUR_CM="$(envget S2_PUBLIC_COMMUNITY_URL)"
case "$CUR_CM" in */community) ;; *) setkv S2_PUBLIC_COMMUNITY_URL "$(envget S2_PUBLIC_CONTRACTS_URL)/community" ;; esac
chmod 600 .env
# dify-demo-flow: gốc Dify console ⇒ Admin → Workflows hiện "Mở trong Dify" (chỉ đặt khi chưa có; sửa tay giữ nguyên).
grep -q '^DIFY_CONSOLE_URL=' .env || setkv DIFY_CONSOLE_URL "http://149.202.83.5:4203" # web Dify gọi API qua http IP ⇒ mở bằng https bị chặn mixed content
# engine quy trình: thiếu ⇒ Cài đặt › Quy trình duyệt 404 (smoke staging 2026-11-02). Chỉ đặt khi chưa có; giá trị sửa tay giữ nguyên.
grep -q '^HUB_PROCESS_ENGINE=' .env || setkv HUB_PROCESS_ENGINE on
# CR-125/126: «Yêu cầu», «Việc của tôi», duyệt/ký theo quy trình cho MỌI người dùng. Vắng ⇒ module quy trình `off` ⇒ 404 (staging 2026-11-09).
grep -q '^HUB_PROCESS_ROUTES=' .env || setkv HUB_PROCESS_ROUTES all
# Mail: tắt tường minh (mặc định code cũng là off). Bật thật = người dùng cấp SMTP rồi đặt HUB_NOTIFY_MODE=live tay; giá trị đã có giữ nguyên.
grep -q '^HUB_NOTIFY_MODE=' .env || setkv HUB_NOTIFY_MODE off
# Ký số: chỉ «Ký thử» (selfsign) như bản test — DocuSign đang là sandbox, ký số thật chưa bật. Người dùng 2026-11-16: test và prod
# phải đồng bộ ⇒ ép giá trị (không chỉ đặt khi vắng). Bật ký số thật = đổi cả hai môi trường cùng lúc.
setkv ESIGN_PROVIDERS selfsign
# FileBox riêng của sohoptac2: token + khoá MinIO riêng, đặt HUB_ATTACH_DRIVER=filebox (idempotent).
bash ./filebox-env.sh

# Mật khẩu platform admin: CHỈ ở ADMIN_CREDENTIALS.txt (600); setup.sh đọc khi seed.
if [ ! -f ADMIN_CREDENTIALS.txt ]; then
  pw="$(openssl rand -base64 24 | tr -d '/+=' | cut -c1-24)"
  printf 'sohoptac2 platform admin (tenant: platform)\nusername: admin\npassword: %s\n' "$pw" > ADMIN_CREDENTIALS.txt
  chmod 600 ADMIN_CREDENTIALS.txt; unset pw
  echo "gen-env: đã tạo ADMIN_CREDENTIALS.txt (600)"
fi

mkdir -p data/attachments runtime-data/work runtime-data/logs claude-bin
chmod 700 data runtime-data

# Claude CLI: chép bản đang cài của user (auto-update của host không làm mất file đang gắn vào container).
src_cli="$(readlink -f "$HOME/.local/bin/claude" 2>/dev/null || true)"
if [ -x "$src_cli" ]; then
  if ! cmp -s "$src_cli" claude-bin/claude 2>/dev/null; then cp "$src_cli" claude-bin/claude.new && chmod 755 claude-bin/claude.new && mv claude-bin/claude.new claude-bin/claude; fi
elif [ ! -x claude-bin/claude ]; then echo "gen-env: không tìm thấy ~/.local/bin/claude"; exit 2; fi

# Bản sao đăng nhập gói Claude (ai-sub): chép MỘT lần từ ~/.claude của user, sau đó project tự giữ (CLI tự làm mới token).
# hub-api: CLAUDE_CONFIG_DIR=/claude-home/.claude; agent-runtime: HOME=/claude-home (⇒ ~/.claude). Không /login ở đây.
if [ ! -f claude-home/.claude/.credentials.json ]; then
  [ -f "$HOME/.claude/.credentials.json" ] || { echo "gen-env: ~/.claude/.credentials.json không có — user phải đăng nhập Claude CLI trước"; exit 2; }
  mkdir -p claude-home/.claude; chmod 700 claude-home claude-home/.claude
  cp -p "$HOME/.claude/.credentials.json" claude-home/.claude/.credentials.json
  [ -f "$HOME/.claude.json" ] && { cp -p "$HOME/.claude.json" claude-home/.claude.json; cp -p "$HOME/.claude.json" claude-home/.claude/.claude.json; }
  chmod 600 claude-home/.claude/.credentials.json claude-home/.claude.json claude-home/.claude/.claude.json 2>/dev/null || true
  echo "gen-env: đã chép đăng nhập Claude vào claude-home/ (600)"
fi
