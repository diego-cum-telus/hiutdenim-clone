#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { createReadStream } = require('fs');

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
  let totalCacheRead = 0;
  let totalCacheWrite = 0;
  const modelUsage = {};
  const channelUsage = {};

  for (const file of files) {
    const filePath = path.join(sessionsPath, file);
    const fileStream = createReadStream(filePath);
    const rl = readline.createInterface({ input: fileStream });

    for await (const line of rl) {
      try {
        const data = JSON.parse(line);
        
        // Buscar mensajes con información de uso
        if (data.message?.usage) {
          const usage = data.message.usage;
          const model = data.message.model || 'unknown';
          const provider = data.message.provider || 'unknown';
          const fullModel = `${provider}/${model}`;
          
          // Extraer datos de uso
          const inputTokens = usage.input || 0;
          const outputTokens = usage.output || 0;
          const cacheRead = usage.cacheRead || 0;
          const cacheWrite = usage.cacheWrite || 0;
          const cost = usage.cost?.total || 0;
          
          totalCost += cost;
          totalInputTokens += inputTokens;
          totalOutputTokens += outputTokens;
          totalCacheRead += cacheRead;
          totalCacheWrite += cacheWrite;
          
          // Agregar al uso por modelo
          if (!modelUsage[fullModel]) {
            modelUsage[fullModel] = { 
              cost: 0, 
              inputTokens: 0,
              outputTokens: 0,
              cacheRead: 0,
              cacheWrite: 0,
              count: 0 
            };
          }
          
          modelUsage[fullModel].cost += cost;
          modelUsage[fullModel].inputTokens += inputTokens;
          modelUsage[fullModel].outputTokens += outputTokens;
          modelUsage[fullModel].cacheRead += cacheRead;
          modelUsage[fullModel].cacheWrite += cacheWrite;
          modelUsage[fullModel].count += 1;
        }
        
        // Detectar canal si es un mensaje de usuario
        if (data.type === 'message' && data.message?.channelType) {
          const channel = data.message.channelType;
          if (!channelUsage[channel]) {
            channelUsage[channel] = 0;
          }
          channelUsage[channel]++;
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
  console.log(`📚 Cache Read: ${totalCacheRead.toLocaleString()}`);
  console.log(`✍️  Cache Write: ${totalCacheWrite.toLocaleString()}`);
  console.log(`📊 Total Tokens: ${(totalInputTokens + totalOutputTokens + totalCacheRead + totalCacheWrite).toLocaleString()}`);
  
  console.log('\n🤖 DESGLOSE POR MODELO:');
  console.log('--------------------------------');
  
  Object.entries(modelUsage)
    .sort((a, b) => b[1].cost - a[1].cost)
    .forEach(([model, data]) => {
      const percentage = totalCost > 0 ? (data.cost / totalCost * 100).toFixed(1) : 0;
      console.log(`\n${model}:`);
      console.log(`  💵 Costo: $${data.cost.toFixed(4)} (${percentage}%)`);
      console.log(`  📥 Input: ${data.inputTokens.toLocaleString()} tokens`);
      console.log(`  📤 Output: ${data.outputTokens.toLocaleString()} tokens`);
      console.log(`  📚 Cache: ${data.cacheRead.toLocaleString()} read / ${data.cacheWrite.toLocaleString()} write`);
      console.log(`  📊 Llamadas: ${data.count}`);
      console.log(`  💸 Costo promedio por llamada: $${(data.cost / data.count).toFixed(4)}`);
    });
    
  if (Object.keys(channelUsage).length > 0) {
    console.log('\n💬 USO POR CANAL:');
    console.log('--------------------------------');
    Object.entries(channelUsage)
      .sort((a, b) => b[1] - a[1])
      .forEach(([channel, count]) => {
        console.log(`${channel}: ${count} mensajes`);
      });
  }
}

analyzeUsage().catch(console.error);