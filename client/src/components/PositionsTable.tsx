import { usePositions, useClosePosition } from "@/hooks/use-bot";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { XCircle, TrendingUp, TrendingDown } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { OpenPosition } from "@shared/schema";

export function PositionsTable() {
  const { data: positions, isLoading } = usePositions();
  const { mutate: closePosition, isPending } = useClosePosition();

  if (isLoading) return <div className="h-48 flex items-center justify-center text-muted-foreground animate-pulse">Cargando datos del mercado...</div>;

  const positionsList = Array.isArray(positions) ? positions : [];

  if (positionsList.length === 0) {
    return (
      <div className="h-48 flex flex-col items-center justify-center text-muted-foreground border border-dashed rounded-lg bg-card/50">
        <div className="mb-2">No hay posiciones abiertas</div>
        <div className="text-xs opacity-50">El bot está buscando señales de entrada...</div>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent border-b-border">
            <TableHead className="w-[100px]">Símbolo</TableHead>
            <TableHead>Lado</TableHead>
            <TableHead className="text-right">Cant</TableHead>
            <TableHead className="text-right">Entrada</TableHead>
            <TableHead className="text-right">TP</TableHead>
            <TableHead className="text-right">SL</TableHead>
            <TableHead className="text-right">Acción</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {positionsList.map((pos: OpenPosition) => {
            const isLong = pos.side === "BUY";
            return (
              <TableRow key={pos.id} className="hover:bg-muted/30 border-b-border/50">
                <TableCell className="font-bold">{pos.symbol}</TableCell>
                <TableCell>
                  <Badge 
                    variant="outline" 
                    className={isLong 
                      ? "text-success border-success/30 bg-success/5" 
                      : "text-destructive border-destructive/30 bg-destructive/5"
                    }
                  >
                    {isLong ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                    {isLong ? "COMPRA" : "VENTA"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono-nums">{formatNumber(pos.qty)}</TableCell>
                <TableCell className="text-right font-mono-nums">{formatCurrency(pos.entryPrice)}</TableCell>
                <TableCell className="text-right font-mono-nums text-success">{formatCurrency(pos.takeProfit)}</TableCell>
                <TableCell className="text-right font-mono-nums text-destructive">{formatCurrency(pos.stopLoss)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    onClick={() => closePosition(pos.id)}
                    disabled={isPending}
                  >
                    <XCircle className="h-4 w-4" />
                    <span className="sr-only">Close</span>
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
