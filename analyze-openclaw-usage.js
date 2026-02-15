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
  console.log(`📁 Analizando ${files.length} archivos de sesión...\n`);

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
          const match = data.content.match(/model=([^\s]+)/);
          if (match) currentModel = match[1];
        }

        // Extraer tokens
        if (data.content?.includes('🧮 Tokens:')) {
          const match = data.content.match(/🧮 Tokens: (\d+) in \/ (\d+) out/);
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
  console.log('\n🤖 DESGLOSE POR MODELO:');
  console.log('--------------------------------');
  
  Object.entries(modelUsage)
    .sort((a, b) => b[1].cost - a[1].cost)
    .forEach(([model, data]) => {
      const percentage = (data.cost / totalCost * 100).toFixed(1);
      console.log(`\n${model}:`);
      console.log(`  💵 Costo: $${data.cost.toFixed(4)} (${percentage}%)`);
      console.log(`  🔢 Tokens: ${data.tokens.toLocaleString()}`);
      console.log(`  📊 Llamadas: ${data.count}`);
    });
}

analyzeUsage().catch(console.error);