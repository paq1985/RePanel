#!/bin/sh
set -eu
cd "$(dirname "$0")"

if [ "$#" -gt 0 ] || [ ! -t 0 ]; then
  exec ./app/RePanel "$@"
fi

echo ""
echo "  RePanel — Your PC. Any device. One dashboard."
echo ""
echo "  1) Wi-Fi casa · rapido (HTTP, solo rete fidata) / Quick Home Wi-Fi (HTTP)"
echo "  2) Wi-Fi · HTTPS (certificato configurato) / Secure HTTPS"
echo "  3) Solo questo computer (127.0.0.1) / This computer only"
echo "  4) Configura avvisi IA (Codex / Claude Code / Antigravity)"
echo ""
printf "  Scegli [1-4] (default 1): "
read -r choice || choice=1
case "${choice:-1}" in
  1) exec ./app/RePanel --lan --allow-http --media ;;
  2) exec ./app/RePanel --lan --media ;;
  3) exec ./app/RePanel ;;
  4)
    echo ""
    echo "  Abilitazione hook locali / Enabling local AI hooks:"
    for agent in Codex Claude Antigravity; do
      printf "  Attivare %s? [s/N] / Enable %s? [y/N]: " "$agent" "$agent"
      read -r ans || ans=n
      case "$ans" in
        s|S|y|Y)
          if ./app/RePanel --ai-config "$agent" enable; then
            echo "    ✓ $agent configurato / configured."
          else
            echo "    ! $agent non modificato (controlla il file esistente)."
          fi
          ;;
      esac
    done
    exec ./app/RePanel --lan --allow-http --media
    ;;
  *) exec ./app/RePanel --lan --allow-http --media ;;
esac
