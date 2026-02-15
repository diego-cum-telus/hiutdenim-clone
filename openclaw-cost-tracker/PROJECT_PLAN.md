# Plan de Implementación - OpenClaw Cost Tracker

## Fase 1: MVP (1-2 días)

### 1. Setup inicial del proyecto
```bash
npx create-next-app@latest openclaw-cost-tracker --typescript --tailwind --app
cd openclaw-cost-tracker
npm install prisma @prisma/client recharts lucide-react
npm install -D @types/node
npx shadcn-ui@latest init
```

### 2. Estructura de carpetas
```
openclaw-cost-tracker/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── api/
│   │   ├── usage/
│   │   │   └── route.ts
│   │   └── sync/
│   │       └── route.ts
│   └── dashboard/
│       ├── page.tsx
│       └── components/
│           ├── CostChart.tsx
│           ├── UsageStats.tsx
│           └── ModelBreakdown.tsx
├── lib/
│   ├── db.ts
│   ├── openclaw-parser.ts
│   ├── pricing.ts
│   └── utils.ts
├── prisma/
│   └── schema.prisma
├── scripts/
│   └── sync-usage.ts
└── components/
    └── ui/
```

### 3. Schema de Prisma
```prisma
// prisma/schema.prisma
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
  metadata     Json?
  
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

model DailySummary {
  id          String   @id @default(cuid())
  date        DateTime @unique
  totalCost   Float
  totalTokens Int
  sessionCount Int
  metadata    Json?
}
```

### 4. Parser de archivos OpenClaw
```typescript
// lib/openclaw-parser.ts
import fs from 'fs/promises';
import path from 'path';
import readline from 'readline';
import { createReadStream } from 'fs';

export async function parseOpenClawSessions() {
  const baseDir = path.join(process.env.HOME!, '.openclaw/agents');
  const results = [];

  // Buscar todos los archivos de sesión
  const agentDirs = await fs.readdir(baseDir);
  
  for (const agent of agentDirs) {
    const sessionsDir = path.join(baseDir, agent, 'sessions');
    
    try {
      const files = await fs.readdir(sessionsDir);
      const jsonlFiles = files.filter(f => f.endsWith('.jsonl'));
      
      for (const file of jsonlFiles) {
        const usage = await extractUsageFromFile(
          path.join(sessionsDir, file)
        );
        if (usage) results.push(...usage);
      }
    } catch (err) {
      // Directorio no existe, continuar
    }
  }
  
  return results;
}

async function extractUsageFromFile(filePath: string) {
  const usageData = [];
  const fileStream = createReadStream(filePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let currentModel = 'unknown';
  let currentProvider = 'unknown';

  for await (const line of rl) {
    try {
      const data = JSON.parse(line);
      
      // Detectar modelo del mensaje del sistema
      if (data.role === 'system' && data.content?.includes('model=')) {
        const modelMatch = data.content.match(/model=([^\s]+)/);
        if (modelMatch) {
          [currentProvider, currentModel] = modelMatch[1].split('/');
        }
      }
      
      // Extraer tokens del status
      if (data.content?.includes('🧮 Tokens:')) {
        const tokensMatch = data.content.match(/🧮 Tokens: (\d+) in \/ (\d+) out/);
        if (tokensMatch) {
          usageData.push({
            timestamp: new Date(data.timestamp || Date.now()),
            inputTokens: parseInt(tokensMatch[1]),
            outputTokens: parseInt(tokensMatch[2]),
            model: currentModel,
            provider: currentProvider,
            sessionId: path.basename(filePath, '.jsonl')
          });
        }
      }
    } catch (err) {
      // Línea inválida, continuar
    }
  }
  
  return usageData;
}
```

### 5. Calculadora de costos
```typescript
// lib/pricing.ts
export const MODEL_PRICING = {
  anthropic: {
    'claude-3-5-sonnet-20241022': { input: 3, output: 15 },
    'claude-3-5-haiku-20241022': { input: 1, output: 5 },
    'claude-3-opus-20240229': { input: 15, output: 75 },
    'claude-opus-4-0': { input: 15, output: 75 } // Asumiendo mismo precio que opus
  },
  openai: {
    'gpt-4o': { input: 2.5, output: 10 },
    'gpt-4o-mini': { input: 0.15, output: 0.6 },
    'o1': { input: 15, output: 60 },
    'o1-mini': { input: 3, output: 12 }
  },
  google: {
    'gemini-2.0-flash-exp': { input: 0, output: 0 },
    'gemini-1.5-pro': { input: 1.25, output: 5 },
    'gemini-1.5-flash': { input: 0.075, output: 0.3 }
  }
};

export function calculateCost(
  provider: string,
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = MODEL_PRICING[provider]?.[model];
  if (!pricing) return 0;
  
  const inputCost = (inputTokens / 1000) * (pricing.input / 1000);
  const outputCost = (outputTokens / 1000) * (pricing.output / 1000);
  
  return inputCost + outputCost;
}
```

### 6. Script de sincronización
```typescript
// scripts/sync-usage.ts
import { PrismaClient } from '@prisma/client';
import { parseOpenClawSessions } from '../lib/openclaw-parser';
import { calculateCost } from '../lib/pricing';

const prisma = new PrismaClient();

async function syncUsage() {
  console.log('Sincronizando uso de OpenClaw...');
  
  const sessions = await parseOpenClawSessions();
  console.log(`Encontrados ${sessions.length} registros de uso`);
  
  for (const session of sessions) {
    const cost = calculateCost(
      session.provider,
      session.model,
      session.inputTokens,
      session.outputTokens
    );
    
    await prisma.usageLog.create({
      data: {
        sessionId: session.sessionId,
        timestamp: session.timestamp,
        model: session.model,
        provider: session.provider,
        inputTokens: session.inputTokens,
        outputTokens: session.outputTokens,
        costUsd: cost
      }
    });
  }
  
  console.log('Sincronización completada');
}

syncUsage()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

## Fase 2: UI Dashboard (1-2 días)

### 1. Página principal con estadísticas
- Costo total hoy/semana/mes
- Gráfica de línea temporal
- Top 5 modelos por costo
- Resumen por canal

### 2. Componentes de visualización
- Gráfica de costos temporales (Recharts)
- Tabla de sesiones recientes
- Indicadores de gasto vs presupuesto

## Fase 3: Características avanzadas (2-3 días)

### 1. API en tiempo real
- Endpoint webhook para capturar eventos
- WebSocket para actualizaciones live

### 2. Alertas y notificaciones
- Configurar límites de gasto
- Enviar alertas por WhatsApp/Telegram

### 3. Exportación de datos
- CSV/Excel de reportes
- API para integración externa

## Próximos pasos

1. **Crear el proyecto Next.js**
2. **Configurar Prisma y la base de datos**
3. **Implementar el parser de archivos**
4. **Crear script de sincronización**
5. **Desarrollar UI básica del dashboard**

¿Te gustaría que empiece con alguna parte específica?