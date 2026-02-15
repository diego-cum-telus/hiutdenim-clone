// Ejemplo de componente Dashboard para OpenClaw Cost Tracker
// app/dashboard/page.tsx

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { DollarSign, TrendingUp, MessageSquare, Zap } from 'lucide-react';

// Tipos
interface UsageStats {
  totalCostToday: number;
  totalCostMonth: number;
  totalTokensToday: number;
  messagesCount: number;
  averageCostPerMessage: number;
}

interface ModelUsage {
  model: string;
  provider: string;
  cost: number;
  percentage: number;
  tokens: number;
}

interface TimeSeriesData {
  date: string;
  cost: number;
  tokens: number;
}

// Colores para los gráficos
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function DashboardPage() {
  const [stats, setStats] = useState<UsageStats>({
    totalCostToday: 0,
    totalCostMonth: 0,
    totalTokensToday: 0,
    messagesCount: 0,
    averageCostPerMessage: 0
  });
  
  const [modelUsage, setModelUsage] = useState<ModelUsage[]>([]);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Aquí llamarías a tu API para obtener los datos reales
    // Por ahora usamos datos de ejemplo
    
    // Datos de ejemplo
    setStats({
      totalCostToday: 12.45,
      totalCostMonth: 234.78,
      totalTokensToday: 45678,
      messagesCount: 123,
      averageCostPerMessage: 0.10
    });

    setModelUsage([
      { model: 'claude-opus-4-0', provider: 'anthropic', cost: 145.23, percentage: 62, tokens: 234567 },
      { model: 'gpt-4o', provider: 'openai', cost: 56.78, percentage: 24, tokens: 123456 },
      { model: 'gemini-2.0-flash-exp', provider: 'google', cost: 0, percentage: 10, tokens: 98765 },
      { model: 'claude-3-5-haiku', provider: 'anthropic', cost: 12.34, percentage: 4, tokens: 45678 }
    ]);

    setTimeSeriesData([
      { date: '2026-02-09', cost: 15.23, tokens: 34567 },
      { date: '2026-02-10', cost: 18.45, tokens: 42345 },
      { date: '2026-02-11', cost: 22.67, tokens: 52345 },
      { date: '2026-02-12', cost: 19.34, tokens: 45678 },
      { date: '2026-02-13', cost: 21.56, tokens: 48901 },
      { date: '2026-02-14', cost: 16.78, tokens: 39876 },
      { date: '2026-02-15', cost: 12.45, tokens: 45678 }
    ]);

    setLoading(false);
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Cargando...</div>;
  }

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">OpenClaw Cost Tracker</h1>
      
      {/* Tarjetas de estadísticas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Costo Hoy</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalCostToday.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {stats.messagesCount} mensajes procesados
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Costo Mensual</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalCostMonth.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              +12% vs mes anterior
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tokens Hoy</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(stats.totalTokensToday / 1000).toFixed(1)}k</div>
            <p className="text-xs text-muted-foreground">
              ~{(stats.totalTokensToday / stats.messagesCount).toFixed(0)} por mensaje
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Costo Promedio</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.averageCostPerMessage.toFixed(3)}</div>
            <p className="text-xs text-muted-foreground">
              por mensaje
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficas */}
      <div className="grid gap-4 md:grid-cols-2 mb-8">
        {/* Gráfica de línea temporal */}
        <Card>
          <CardHeader>
            <CardTitle>Costo por Día</CardTitle>
            <CardDescription>Últimos 7 días</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height="300">
              <LineChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="cost" 
                  stroke="#8884d8" 
                  strokeWidth={2}
                  dot={{ fill: '#8884d8' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gráfica de pastel por modelo */}
        <Card>
          <CardHeader>
            <CardTitle>Costo por Modelo</CardTitle>
            <CardDescription>Distribución del gasto mensual</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height="300">
              <PieChart>
                <Pie
                  data={modelUsage}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ model, percentage }) => `${model.split('-')[0]} ${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="cost"
                >
                  {modelUsage.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabla de desglose por modelo */}
      <Card>
        <CardHeader>
          <CardTitle>Desglose por Modelo</CardTitle>
          <CardDescription>Uso detallado por proveedor y modelo</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-gray-50">
                <tr>
                  <th className="px-6 py-3">Proveedor</th>
                  <th className="px-6 py-3">Modelo</th>
                  <th className="px-6 py-3">Costo Total</th>
                  <th className="px-6 py-3">Tokens</th>
                  <th className="px-6 py-3">% del Total</th>
                </tr>
              </thead>
              <tbody>
                {modelUsage.map((model, index) => (
                  <tr key={index} className="bg-white border-b">
                    <td className="px-6 py-4 font-medium">{model.provider}</td>
                    <td className="px-6 py-4">{model.model}</td>
                    <td className="px-6 py-4">${model.cost.toFixed(2)}</td>
                    <td className="px-6 py-4">{(model.tokens / 1000).toFixed(1)}k</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-full bg-gray-200 rounded-full h-2.5 mr-2">
                          <div 
                            className="bg-blue-600 h-2.5 rounded-full" 
                            style={{ width: `${model.percentage}%` }}
                          ></div>
                        </div>
                        <span>{model.percentage}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}