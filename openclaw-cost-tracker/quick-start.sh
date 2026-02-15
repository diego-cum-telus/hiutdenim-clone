#!/bin/bash

# OpenClaw Cost Tracker - Quick Start Script

echo "🦞 OpenClaw Cost Tracker - Instalación Rápida"
echo "============================================"

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ]; then
    echo "❌ Por favor ejecuta este script desde la raíz del proyecto Next.js"
    exit 1
fi

# 1. Instalar dependencias
echo "📦 Instalando dependencias..."
npm install prisma @prisma/client recharts lucide-react @radix-ui/react-slot class-variance-authority clsx tailwind-merge

# 2. Instalar shadcn/ui
echo "🎨 Configurando shadcn/ui..."
npx shadcn-ui@latest init -y

# 3. Instalar componentes de shadcn/ui
echo "🧩 Instalando componentes UI..."
npx shadcn-ui@latest add card

# 4. Crear estructura de carpetas
echo "📁 Creando estructura de carpetas..."
mkdir -p app/api/usage
mkdir -p app/api/sync  
mkdir -p app/dashboard/components
mkdir -p lib
mkdir -p scripts
mkdir -p prisma

# 5. Crear archivo de configuración de Prisma
echo "🗄️ Configurando Prisma..."
cat > prisma/schema.prisma << 'EOL'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = "file:./openclaw-costs.db"
}

model UsageLog {
  id           String   @id @default(cuid())
  sessionId    String
  timestamp    DateTime @default(now())
  model        String
  provider     String
  inputTokens  Int
  outputTokens Int
  costUsd      Float
  channel      String?
  userId       String?
  metadata     String?
  
  @@index([sessionId])
  @@index([timestamp])
}

model ModelPricing {
  id               String   @id @default(cuid())
  provider         String
  model            String
  inputPricePer1k  Float
  outputPricePer1k Float
  validFrom        DateTime @default(now())
  validUntil       DateTime?
  
  @@unique([provider, model, validFrom])
}
EOL

# 6. Generar cliente de Prisma
echo "🔧 Generando cliente de Prisma..."
npx prisma generate
npx prisma db push

# 7. Crear script de análisis rápido
echo "📊 Creando script de análisis..."
cat > analyze-openclaw-usage.js << 'EOL'
#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { createReadStream } = require('fs');

// Precios por 1M tokens (en USD)
const MODEL_PRICING = {
  'anthropic/claude-opus-4-0': { input: 15, output: 75 },
  'anthropic/claude-3-5-sonnet-20241022': { input: 3, output: 15 },
  'anthropic/claude-3-5-haiku-20241022': { input: 1, output: 5 },
  'openai/gpt-4o': { input: 2.5, output: 10 },
  'openai/gpt-4o-mini': { input: 0.15, output: 0.6 },
  'google/gemini-2.0-flash-exp': { input: 0, output: 0 }
};

async function analyzeUsage() {
  const home = process.env.HOME;
  const sessionsPath = path.join(home, '.openclaw/agents/main/sessions');
  
  if (!fs.existsSync(sessionsPath)) {
    console.error('❌ No se encontró el directorio de sesiones de OpenClaw');
    return;
  }

  const files = fs.readdirSync(sessionsPath).filter(f => f.endsWith('.jsonl'));
  console.log(`📁 Analizando ${files.length} archivos de sesión...\\n`);

  let totalCost = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  const modelUsage = {};

  for (const file of files) {
    const filePath = path.join(sessionsPath, file);
    const fileStream = createReadStream(filePath);
    const rl = readline.createInterface({ input: fileStream });

    let currentModel = null;

    for await (const line of rl) {
      try {
        const data = JSON.parse(line);
        
        // Detectar modelo
        if (data.role === 'system' && data.content?.includes('model=')) {
          const match = data.content.match(/model=([^\\s]+)/);
          if (match) currentModel = match[1];
        }

        // Extraer tokens
        if (data.content?.includes('🧮 Tokens:')) {
          const match = data.content.match(/🧮 Tokens: (\\d+) in \\/ (\\d+) out/);
          if (match && currentModel) {
            const inputTokens = parseInt(match[1]);
            const outputTokens = parseInt(match[2]);
            
            const pricing = MODEL_PRICING[currentModel] || { input: 0, output: 0 };
            const cost = (inputTokens * pricing.input + outputTokens * pricing.output) / 1000000;
            
            totalCost += cost;
            totalInputTokens += inputTokens;
            totalOutputTokens += outputTokens;
            
            if (!modelUsage[currentModel]) {
              modelUsage[currentModel] = { cost: 0, tokens: 0, count: 0 };
            }
            modelUsage[currentModel].cost += cost;
            modelUsage[currentModel].tokens += inputTokens + outputTokens;
            modelUsage[currentModel].count += 1;
          }
        }
      } catch (err) {
        // Ignorar líneas inválidas
      }
    }
  }

  // Mostrar resultados
  console.log('📊 RESUMEN DE USO DE OPENCLAW');
  console.log('================================');
  console.log(`💰 Costo Total: $${totalCost.toFixed(4)}`);
  console.log(`📥 Tokens Input: ${totalInputTokens.toLocaleString()}`);
  console.log(`📤 Tokens Output: ${totalOutputTokens.toLocaleString()}`);
  console.log(`📊 Total Tokens: ${(totalInputTokens + totalOutputTokens).toLocaleString()}`);
  console.log('\\n🤖 DESGLOSE POR MODELO:');
  console.log('--------------------------------');
  
  Object.entries(modelUsage)
    .sort((a, b) => b[1].cost - a[1].cost)
    .forEach(([model, data]) => {
      const percentage = (data.cost / totalCost * 100).toFixed(1);
      console.log(`\\n${model}:`);
      console.log(`  💵 Costo: $${data.cost.toFixed(4)} (${percentage}%)`);
      console.log(`  🔢 Tokens: ${data.tokens.toLocaleString()}`);
      console.log(`  📊 Llamadas: ${data.count}`);
    });
}

analyzeUsage().catch(console.error);
EOL

chmod +x analyze-openclaw-usage.js

# 8. Mostrar instrucciones finales
echo ""
echo "✅ ¡Instalación completada!"
echo ""
echo "🚀 PRÓXIMOS PASOS:"
echo "1. Ejecuta el análisis rápido:"
echo "   node analyze-openclaw-usage.js"
echo ""
echo "2. Inicia el servidor de desarrollo:"
echo "   npm run dev"
echo ""
echo "3. Visita http://localhost:3000/dashboard"
echo ""
echo "📚 Archivos creados:"
echo "- README.md: Documentación completa"
echo "- PROJECT_PLAN.md: Plan de implementación detallado"
echo "- example-dashboard.tsx: Componente de ejemplo"
echo "- analyze-openclaw-usage.js: Script de análisis rápido"