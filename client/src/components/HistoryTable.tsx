import { useHistory } from "@/hooks/use-bot";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { format } from "date-fns";
import type { TradeHistory } from "@shared/schema";

export function HistoryTable() {
  const { data: history, isLoading } = useHistory();

  if (isLoading) return <div className="h-48 flex items-center justify-center text-muted-foreground animate-pulse">Cargando historial de trades...</div>;

  const historyList = Array.isArray(history) ? history : [];

  if (historyList.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-muted-foreground border border-dashed rounded-lg bg-card/50">
        No hay historial de trades disponible
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card max-h-[400px] overflow-auto">
      <Table>
        <TableHeader className="sticky top-0 bg-card z-10">
          <TableRow className="hover:bg-transparent border-b-border">
            <TableHead>Fecha</TableHead>
            <TableHead>Símbolo</TableHead>
            <TableHead>Lado</TableHead>
            <TableHead className="text-right">Tamaño</TableHead>
            <TableHead className="text-right">Entrada</TableHead>
            <TableHead className="text-right">Salida</TableHead>
            <TableHead className="text-right">PnL</TableHead>
            <TableHead className="text-right">Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {historyList.map((trade: TradeHistory) => {
            const isProfit = trade.pnl >= 0;
            return (
              <TableRow key={trade.id} className="hover:bg-muted/30 border-b-border/50">
                <TableCell className="text-xs text-muted-foreground font-mono-nums">
                  {trade.closedAt ? format(new Date(trade.closedAt), "dd/MM HH:mm") : "-"}
                </TableCell>
                <TableCell className="font-medium">{trade.symbol}</TableCell>
                <TableCell className="text-xs">{trade.side === "BUY" ? "COMPRA" : "VENTA"}</TableCell>
                <TableCell className="text-right font-mono-nums">{formatNumber(trade.qty)}</TableCell>
                <TableCell className="text-right font-mono-nums text-xs text-muted-foreground">
                  {formatCurrency(trade.entryPrice)}
                </TableCell>
                <TableCell className="text-right font-mono-nums text-xs text-muted-foreground">
                  {formatCurrency(trade.exitPrice)}
                </TableCell>
                <TableCell className={`text-right font-mono-nums font-bold ${isProfit ? 'text-success' : 'text-destructive'}`}>
                  {isProfit ? "+" : ""}{formatCurrency(trade.pnl)}
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant={trade.isSuccess ? "default" : "destructive"} className="text-[10px] h-5 px-1.5">
                    {trade.isSuccess ? "WIN" : "LOSS"}
                  </Badge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
