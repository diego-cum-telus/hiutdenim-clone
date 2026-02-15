# OpenClaw Cost Tracker

Una aplicación Next.js para monitorear y visualizar los costos de uso de OpenClaw.

## Arquitectura Propuesta

### 1. Recolección de Datos
- **Parser de sesiones**: Leer archivos JSONL de sesiones en `~/.openclaw/agents/*/sessions/`
- **Webhook/API**: Capturar eventos en tiempo real desde OpenClaw
- **CLI Monitor**: Script que corre periódicamente para recolectar stats

### 2. Base de Datos (SQLite/PostgreSQL)
```sql
-- Tabla principal de uso
CREATE TABLE usage_logs (
  id INTEGER PRIMARY KEY,
  session_id TEXT,
  timestamp DATETIME,
  model TEXT,
  provider TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  cost_usd DECIMAL(10,6),
  channel TEXT,
  user_id TEXT
);

-- Tabla de precios por modelo
CREATE TABLE model_pricing (
  id INTEGER PRIMARY KEY,
  provider TEXT,
  model TEXT,
  input_price_per_1k DECIMAL(10,6),
  output_price_per_1k DECIMAL(10,6),
  valid_from DATE,
  valid_until DATE
);

-- Tabla de sesiones
CREATE TABLE sessions (
  session_id TEXT PRIMARY KEY,
  start_time DATETIME,
  end_time DATETIME,
  total_messages INTEGER,
  total_cost DECIMAL(10,6)
);
```

### 3. Stack Técnico
- **Frontend**: Next.js 14 con App Router
- **UI**: Tailwind CSS + shadcn/ui
- **Gráficas**: Recharts o Chart.js
- **Base de datos**: SQLite (simple) o PostgreSQL (escalable)
- **ORM**: Prisma
- **API**: tRPC o REST API

### 4. Características Principales

#### Dashboard Principal
- Costo total del día/semana/mes
- Gráfica de uso por tiempo
- Top modelos por costo
- Comparación de costos entre proveedores

#### Análisis Detallado
- Costo por sesión
- Costo por canal (WhatsApp, Telegram, etc.)
- Tokens promedio por conversación
- Tendencias de uso

#### Alertas y Límites
- Alertas cuando se acerca a límite de presupuesto
- Límites diarios/mensuales configurables
- Notificaciones por WhatsApp/Telegram

### 5. Integración con OpenClaw

#### Opción A: Parser de archivos (más simple)
```javascript
// Cron job que corre cada X minutos
const parseSessionFiles = () => {
  // Leer archivos JSONL
  // Extraer info de tokens/modelo
  // Calcular costos según pricing
  // Guardar en DB
};
```

#### Opción B: Hook personalizado (más complejo)
- Modificar OpenClaw para emitir eventos de uso
- Webhook receiver en Next.js
- Procesamiento en tiempo real

### 6. Precios de Modelos (Enero 2026)
```javascript
const MODEL_PRICING = {
  'anthropic': {
    'claude-3-5-sonnet-20241022': { input: 0.003, output: 0.015 },
    'claude-3-5-haiku-20241022': { input: 0.001, output: 0.005 },
    'claude-3-opus-20240229': { input: 0.015, output: 0.075 }
  },
  'openai': {
    'gpt-4o': { input: 0.0025, output: 0.01 },
    'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
    'o1': { input: 0.015, output: 0.06 },
    'o1-mini': { input: 0.003, output: 0.012 }
  },
  'google': {
    'gemini-2.0-flash-exp': { input: 0.0, output: 0.0 }, // Gratis por ahora
    'gemini-1.5-pro': { input: 0.00125, output: 0.005 },
    'gemini-1.5-flash': { input: 0.000075, output: 0.0003 }
  }
};
```