import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  subtext?: string;
  className?: string;
  valueClassName?: string;
}

export function MetricCard({ 
  title, 
  value, 
  icon, 
  trend, 
  trendValue, 
  subtext,
  className,
  valueClassName
}: MetricCardProps) {
  return (
    <Card className={cn("glass-panel hover:border-primary/50 transition-colors duration-300", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className={cn("text-2xl font-bold font-mono-nums", valueClassName)}>
          {value}
        </div>
        {(trend || subtext) && (
          <div className="flex items-center mt-1 text-xs">
            {trend && (
              <span className={cn(
                "mr-2 font-medium px-1.5 py-0.5 rounded",
                trend === "up" ? "text-success bg-success/10" : 
                trend === "down" ? "text-destructive bg-destructive/10" : 
                "text-muted-foreground bg-muted"
              )}>
                {trend === "up" ? "↑" : trend === "down" ? "↓" : "−"} {trendValue}
              </span>
            )}
            {subtext && <span className="text-muted-foreground">{subtext}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
