#!/usr/bin/env bash
# sohoptac2 - ham dung chung cho enable-domain.sh / cutover.sh (source, khong chay truc tiep).

# s2_names <chat|admin|hub|app> <base> <test|both>  -> danh sach host cho server_name
s2_names() {
  local p t
  case "$1" in
    chat) p=ai; t=ai-test ;;
    admin) p=ai-admin; t=ai-test-admin ;;
    hub) p=ai-hub; t=ai-test-hub ;;
    app) p=app; t=app-test ;;   # CR-119: host DUY NHAT cua web gop (SHT o goc, Community o /community); host sohoptac[-test] da bo (quyet dinh 2026-11-05)
    *) return 2 ;;
  esac
  case "$3" in
    test) echo "$t.$2" ;;
    both) echo "$p.$2 $t.$2" ;;
    *) return 2 ;;
  esac
}

# s2_render <src> <base> <test|both> <listen>  -> conf ra stdout
# CR-119 (quyet dinh 2026-11-05): app[-test].<d> la host web gop DUY NHAT; sohoptac[-test].<d> khong con duoc dung (khong server_name, khong 301).
# community[-test].<d> cung BO (2026-11-05): khong server_name, khong 301; DNS + cert go sau deploy.
s2_render() {
  sed -e "s/__N_CHAT__/$(s2_names chat "$2" "$3")/" \
      -e "s/__N_APP__/$(s2_names app "$2" "$3")/" \
      -e "s/__N_ADMIN__/$(s2_names admin "$2" "$3")/" \
      -e "s/__N_HUB__/$(s2_names hub "$2" "$3")/" \
      -e "s/__BASE__/$2/g" -e "s/listen 80;/listen $4;/" "$1" | s2_stitch_filter
}

# CR-202 · Stitch (app ngoai, cung host app): 3 bien, doc tu env hoac dong trong .env (chi TEN o repo, gia tri dat tay tren server):
#   S2_STITCH_UPSTREAM = https://<host|ip>[:cong] (CHI https, khong duong dan); S2_STITCH_CA_FILE = duong dan file CA/chung chi cua Stitch TRONG container
#   edge-proxy (mount chi-doc); S2_STITCH_SSL_NAME = ten trong chung chi (CN/SAN). Upstream trong => GO khoi STITCH-BEGIN..STITCH-END. Co upstream ma thieu
#   CA/ten hoac sai dang => LOI (khong bao gio ket noi khong xac minh; set -e/pipefail cua script goi se dung).
s2_stitch_kv() {
  local v="${!1-}"
  [ -n "$v" ] || v="$(grep -m1 "^$1=" .env 2>/dev/null | cut -d= -f2- || true)"
  echo "$v"
}
s2_stitch_filter() {
  local up ca nm; up="$(s2_stitch_kv S2_STITCH_UPSTREAM)"; ca="$(s2_stitch_kv S2_STITCH_CA_FILE)"; nm="$(s2_stitch_kv S2_STITCH_SSL_NAME)"
  if [ -z "$up" ]; then sed -e '/# STITCH-BEGIN/,/# STITCH-END/d'; return; fi
  [[ "$up" =~ ^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?$ ]] || { echo "S2_STITCH_UPSTREAM khong hop le (chi https://host[:cong], khong duong dan)" >&2; return 2; }
  [[ "$ca" =~ ^/[A-Za-z0-9._/-]+$ ]] || { echo "S2_STITCH_CA_FILE bat buoc (duong dan tuyet doi trong container edge) - khong render conf khong xac minh chung chi" >&2; return 2; }
  [[ "$nm" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "S2_STITCH_SSL_NAME bat buoc (ten trong chung chi cua Stitch)" >&2; return 2; }
  sed -e "s|__STITCH_UPSTREAM__|$up|g" -e "s|__STITCH_CA_FILE__|$ca|g" -e "s|__STITCH_SSL_NAME__|$nm|g"
}
# s2_restore_confd <backup_dir> <confd>: dua noi dung conf.d ve dung ban sao luu (giu inode thu muc: co the la bind mount).
s2_restore_confd() {
  local bak="$1" dst="$2" f
  cp -pf "$bak"/* "$dst"/ 2>/dev/null || true
  for f in "$dst"/*; do
    [ -e "$f" ] || continue
    [ -e "$bak/$(basename "$f")" ] || rm -f "$f"
  done
}
