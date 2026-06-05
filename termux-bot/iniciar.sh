#!/data/data/com.termux/files/usr/bin/bash

echo ""
echo "╔══════════════════════════════════════╗"
echo "║      Bot Salas Vortex — Iniciando    ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Verifica se .env existe
if [ ! -f ".env" ]; then
  echo "❌ Arquivo .env não encontrado!"
  echo "   Copie o .env.example para .env e preencha os tokens."
  echo "   cp .env.example .env && nano .env"
  exit 1
fi

# Verifica se node_modules existe
if [ ! -d "node_modules" ]; then
  echo "📦 Instalando dependências..."
  npm install
  echo ""
fi

echo "🚀 Iniciando o bot..."
echo ""
node bot.mjs
