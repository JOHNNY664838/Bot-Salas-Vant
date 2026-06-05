#!/data/data/com.termux/files/usr/bin/bash

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║  Bot Salas Vortex — Modo Reinício Auto   ║"
echo "║  (Ctrl+C para parar)                     ║"
echo "╚══════════════════════════════════════════╝"
echo ""

while true; do
  echo "[$(date '+%H:%M:%S')] ▶ Iniciando bot..."
  node bot.mjs
  echo ""
  echo "[$(date '+%H:%M:%S')] ⚠️  Bot parou. Reiniciando em 5 segundos..."
  sleep 5
done
