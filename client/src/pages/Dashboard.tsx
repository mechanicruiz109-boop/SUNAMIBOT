import { useBotState, useBotSettings } from "@/hooks/use-bot";
import { MetricCard } from "@/components/MetricCard";
import { PositionsTable } from "@/components/PositionsTable";
import { HistoryTable } from "@/components/HistoryTable";
import { SettingsForm } from "@/components/SettingsForm";
import { GenesForm } from "@/components/GenesForm";
import { formatCurrency } from "@/lib/utils";
import { 
  Wallet, 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  Zap, 
  Terminal 
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { 
  Area, 
  AreaChart, 
  CartesianGrid, 
  ResponsiveContainer, 
  Tooltip, 
  XAxis, 
  YAxis 
} from "recharts";

// Mock data for the chart since backend history is just list of trades
const chartData = [
  { time: '00:00', equity: 1000 },
  { time: '04:00', equity: 1020 },
  { time: '08:00', equity: 1015 },
  { time: '12:00', equity: 1045 },
  { time: '16:00', equity: 1060 },
  { time: '20:00', equity: 1055 },
  { time: '24:00', equity: 1080 },
];

export default function Dashboard() {
  const { data: state } = useBotState();
  const { data: settings } = useBotSettings();

  const s = (state || {}) as any;
  const set = (settings || {}) as any;

  const isProfitable = (s.dailyPnl || 0) >= 0;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8 space-y-8 font-sans">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center border border-primary/50">
            <Terminal className="text-primary h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight glow-text">SUNAMI<span className="text-primary">BOT</span></h1>
            <p className="text-xs text-muted-foreground font-mono">V.1.0.4-ESTABLE :: {set.symbol || 'BTCUSDT'}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant={set.mode === "REAL" ? "destructive" : "secondary"} className="text-xs px-3 py-1 font-mono tracking-wider">
            {set.mode === "REAL" ? "REAL" : "PRUEBA"}
          </Badge>
          <Badge variant={set.isActive ? "default" : "outline"} className={`text-xs px-3 py-1 font-mono tracking-wider ${set.isActive ? 'animate-pulse' : 'opacity-50'}`}>
            {set.isActive ? "SISTEMA ACTIVO" : "SISTEMA PAUSADO"}
          </Badge>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Capital Actual"
          value={formatCurrency(s.currentCapital || 0)}
          icon={<Wallet className="h-4 w-4" />}
          subtext={`Pico: ${formatCurrency(s.peakCapital || 0)}`}
        />
        <MetricCard
          title="PnL Diario"
          value={formatCurrency(s.dailyPnl || 0)}
          valueClassName={isProfitable ? "text-success" : "text-destructive"}
          icon={<TrendingUp className="h-4 w-4" />}
          trend={isProfitable ? "up" : "down"}
          trendValue={`${Math.abs(s.dailyPnl || 0).toFixed(2)}`}
        />
        <MetricCard
          title="Racha de Pérdidas"
          value={s.lossStreak || 0}
          icon={<AlertTriangle className="h-4 w-4" />}
          valueClassName={(s.lossStreak || 0) > 3 ? "text-destructive" : "text-foreground"}
          subtext="Pérdidas consecutivas"
        />
        <MetricCard
          title="Salud del Bot"
          value={s.canTrade ? "ÓPTIMO" : "DETENIDO"}
          valueClassName={s.canTrade ? "text-success text-lg" : "text-destructive text-lg"}
          icon={<Activity className="h-4 w-4" />}
          subtext={s.canTrade ? "Trading Habilitado" : "Límite de Riesgo"}
        />
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Charts & Tables */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Chart Section */}
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              Curva de Patrimonio (24H)
            </h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                  <XAxis 
                    dataKey="time" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `$${value}`}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--primary))' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="equity" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorEquity)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Active Positions */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Posiciones Activas</h3>
            <PositionsTable />
          </div>

          {/* Trade History */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Historial de Trades</h3>
            <HistoryTable />
          </div>
        </div>

        {/* Right Column: Settings & Controls */}
        <div className="space-y-8">
          <SettingsForm />
          <GenesForm />
        </div>

      </div>
    </div>
  );
}
