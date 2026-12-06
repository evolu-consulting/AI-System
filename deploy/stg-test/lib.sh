# Dung chung cho build.sh / up.sh / down.sh / edge.sh (source). Project + tag co dinh: KHONG doc tu env de khong the tro nham sang prod.
PROJECT=sohoptac2-staging
IMG_APP=sohoptac2-app:staging
IMG_WEB=sohoptac2-web:staging
NET="${PROJECT}_default"
EDGE_DIR="${EDGE_DIR:-$HOME/workspace/github/edge-proxy}"
EDGE_CTR="${EDGE_CTR:-edge-proxy}"
BASE="${S2_BASE_DOMAIN:-evoluconsulting.com}"
DRY=0
for a in "$@"; do [ "$a" = "--dry-run" ] && DRY=1; done
dc() { docker compose -p "$PROJECT" "$@"; }
# run: --dry-run => chi in lenh se chay (khong goi docker, khong ghi gi).
run() { if [ "$DRY" = 1 ]; then echo "[dry-run] $*"; else "$@"; fi; }
# Chan cung: tag :latest cua image app/web = image PROD. Moi image minh dung/xoa phai la :staging.
guard_tag() { case "$1" in *:latest|*:) echo "${0##*/}: tu choi image '$1' (chi tag staging)"; exit 4;; esac; }
guard_tag "$IMG_APP"; guard_tag "$IMG_WEB"
# CR-202 · Stitch (app ngoai, cung host app): 3 bien, doc tu env hoac dong trong .env (chi TEN o repo, gia tri dat tay tren server):
#   S2_STITCH_UPSTREAM = https://<host|ip>[:cong] (CHI https, khong duong dan); S2_STITCH_CA_FILE = duong dan file CA/chung chi cua Stitch TRONG container
#   edge-proxy (mount chi-doc); S2_STITCH_SSL_NAME = ten trong chung chi (CN/SAN). Upstream trong => GO khoi STITCH-BEGIN..STITCH-END. Co upstream ma thieu
#   CA/ten hoac sai dang => LOI (khong bao gio ket noi khong xac minh; set -e/pipefail cua script goi se dung).
stitch_kv() {
  local v="${!1-}"
  [ -n "$v" ] || v="$(grep -m1 "^$1=" .env 2>/dev/null | cut -d= -f2- || true)"
  echo "$v"
}
stitch_filter() {
  local up ca nm; up="$(stitch_kv S2_STITCH_UPSTREAM)"; ca="$(stitch_kv S2_STITCH_CA_FILE)"; nm="$(stitch_kv S2_STITCH_SSL_NAME)"
  if [ -z "$up" ]; then sed -e '/# STITCH-BEGIN/,/# STITCH-END/d'; return; fi
  [[ "$up" =~ ^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$ ]] || { echo "S2_STITCH_UPSTREAM khong hop le (chi https://host[:cong], khong duong dan)" >&2; return 2; }
  [[ "$ca" =~ ^/[A-Za-z0-9._/-]+$ ]] || { echo "S2_STITCH_CA_FILE bat buoc (duong dan tuyet doi trong container edge) - khong render conf khong xac minh chung chi" >&2; return 2; }
  [[ "$nm" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "S2_STITCH_SSL_NAME bat buoc (ten trong chung chi cua Stitch)" >&2; return 2; }
  sed -e "s|__STITCH_UPSTREAM__|$up|g" -e "s|__STITCH_CA_FILE__|$ca|g" -e "s|__STITCH_SSL_NAME__|$nm|g"
}
