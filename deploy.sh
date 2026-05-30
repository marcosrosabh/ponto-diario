#!/bin/bash
echo "🚀 Iniciando deploy do Ponto Diário..."

# 1. Puxa as alterações locais, adiciona e envia para o GitHub
git add .
git commit -m "Auto-deploy: update production"
git push origin main

# 2. Atualiza e reconstrói na VPS
echo "🔄 Atualizando aplicação na VPS..."
ssh -i /home/marcos/.ssh/oracle-crm.key -o StrictHostKeyChecking=no ubuntu@163.176.242.87 "
  if [ ! -d '/home/ubuntu/ponto-diario' ]; then
    echo '📂 Clonando repositório na VPS...'
    git clone https://github.com/marcosrosabh/ponto-diario.git /home/ubuntu/ponto-diario
  fi
  cd /home/ubuntu/ponto-diario
  echo '📥 Puxando atualizações do GitHub...'
  git pull origin main
  echo '🐳 Reconstruindo containers...'
  docker compose -f docker-compose.prod.yml up -d --build
"

echo "✅ Deploy concluído com sucesso!"
